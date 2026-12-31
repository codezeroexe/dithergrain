// The built extension in a real Chromium: what a person does on the page, start to finish.
// CHROME=/path/to/chrome npm test
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ext = fileURLToPath(new URL('../extension', import.meta.url));
let ctx, url;

before(async () => {
  ctx = await chromium.launchPersistentContext('', {
    executablePath: process.env.CHROME || undefined,
    channel: process.env.CHROME ? undefined : 'chromium',
    viewport: { width: 1440, height: 900 },
    args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`, '--enable-unsafe-swiftshader'],
  });
  const p = await ctx.newPage();
  await p.goto('chrome://extensions');
  const id = await p.evaluate(async () => {
    const all = await chrome.developerPrivate.getExtensionsInfo();
    return all.find((e) => /Dithergrain/.test(e.name)).id;
  });
  url = `chrome-extension://${id}/newtab.html`;
  await p.close();
});
after(() => ctx?.close());

const stored = (p) => p.evaluate(async () => (await chrome.storage.local.get('dt')).dt);

async function open(settings = {}, raw = false) {
  const p = await ctx.newPage();
  p.errors = [];
  p.setDefaultTimeout(6000);
  p.on('pageerror', (e) => p.errors.push(e.message));
  await p.goto(url);
  await p.evaluate((dt) => chrome.storage.local.set({ dt }), raw ? settings : { v: 2, intro: 'None', ...settings });
  await p.reload();
  await p.locator('.search input').waitFor();
  await p.waitForTimeout(1100);
  return p;
}
async function done(p) {
  assert.deepEqual(p.errors, []);
  await p.close();
}
const settings = (p) => p.locator('.pb[aria-label=Settings]').click();
const section = (p, name) => p.locator('.sidx button', { hasText: name }).click();

test('a change in settings is saved and survives a reload', async () => {
  const p = await open();
  await settings(p);
  await p.locator('.thumb', { hasText: 'Koi pond' }).click();
  await p.waitForTimeout(400);
  assert.equal((await stored(p)).field, 'koi');
  await p.reload();
  await settings(p);
  await p.locator('.thumb.on', { hasText: 'Koi pond' }).waitFor();
  await done(p);
});

test('settings from 3.1 open without loss', async () => {
  const old = {
    v: 2,
    field: 'tide',
    align: 'right',
    links: [{ name: 'A', url: 'https://a.example/' }],
    widgets: [{ id: 'x', k: 'todo', d: 'B', z: 'M' }],
    todos: [{ t: 'one', d: true }],
    theme: 'dark',
    notes: 'gone',
    intro: 'None',
  };
  const p = await open(old, true);
  assert.equal(await p.locator('.main.a-right').count(), 1);
  assert.equal(await p.locator('.wg').count(), 1);
  assert.match(await p.locator('.wg').innerText(), /\[x\]\s*one/);
  assert.match(await p.locator('.tb-row:not(.tb-ruler)').innerText(), /A/);
  await done(p);
});

test('the plain looks replace the old defaults once, and nothing that was chosen', async () => {
  const old = { v: 2, intro: 'None', searchStyle: 'Brackets', tileLook: 'cells', clockStyle: 'flap', infoFace: 'mono' };
  const p = await open(old, true);
  await settings(p);
  await p.locator('.sfind').fill('hours');
  await p.getByRole('radio', { name: '12 h' }).first().click();
  await p.waitForTimeout(300);
  const { searchStyle, tileLook, clockStyle, infoFace, v } = await stored(p);
  assert.deepEqual([searchStyle, tileLook, clockStyle, infoFace, v], ['Box', 'cells', 'flap', 'sans', 3]);
  // chosen again, the old look stays
  await p.evaluate((dt) => chrome.storage.local.set({ dt }), { ...old, v: 3 });
  await p.reload();
  await p.locator('.s-brackets').waitFor();
  await done(p);
});

test('menus, the settings and dialogs are there at once, and work from the keyboard', async () => {
  const p = await open({ widgets: [] });
  const shown = (sel) =>
    p.evaluate(
      (q) =>
        new Promise((r) =>
          setTimeout(() => {
            const el = document.querySelector(q);
            const s = el && getComputedStyle(el.closest('.gone') || el);
            r(!!el && +s.opacity === 1 && s.clipPath === 'none' && s.maskImage === 'none');
          }, 250),
        ),
      sel,
    );
  await p.locator('.tb-end button').click();
  assert.ok(await shown('.tb-menu'), 'More');
  await p.keyboard.press('Escape');
  await settings(p);
  assert.ok(await shown('.sheet'), 'settings');
  await p.keyboard.press('Escape');
  await p.locator('.sheet').waitFor({ state: 'detached' });
  await p.keyboard.press('Control+k');
  assert.ok(await shown('.cmd'), 'commands');
  await p.keyboard.type('add a sh');
  await p.keyboard.press('Enter');
  assert.ok(await shown('.dlg'), 'the dialog');
  await p.keyboard.type('Example');
  await p.keyboard.press('Tab');
  await p.keyboard.type('example.com');
  await p.keyboard.press('Enter');
  await p.locator('.dlg').waitFor({ state: 'detached' });
  await p.waitForTimeout(300);
  assert.equal((await stored(p)).links.at(-1).name, 'Example');
  await done(p);
});

test('Ripple is drawn in the three colours that were picked, in characters, and moves', async () => {
  const p = await open({ field: 'ripple', widgets: [], pointer: false, pane: 'plain' });
  await p.evaluate(() => localStorage.setItem('dg-gpu', 'anyway'));
  await p.reload();
  await settings(p);
  await p.locator('.pal', { hasText: 'Your colors' }).click();
  const picked = { Lines: '#00ff00', Ground: '#0000ff', Shape: '#ff0000' };
  for (const [name, hex] of Object.entries(picked)) await p.locator(`input[aria-label=${name}]`).fill(hex);
  await p.waitForTimeout(300);
  assert.deepEqual((await stored(p)).trios.ripple, Object.values(picked));
  await p.keyboard.press('Escape');
  await p.locator('.sheet').waitFor({ state: 'detached' });
  await p.waitForTimeout(3500);
  const clip = { x: 700, y: 100, width: 700, height: 600 };
  const shots = [await p.screenshot({ clip })];
  await p.waitForTimeout(700);
  shots.push(await p.screenshot({ clip }));
  assert.ok(!shots[0].equals(shots[1]), 'the lines travel');
  const share = await p.evaluate(async (b64) => {
    const img = await createImageBitmap(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))]));
    const g = new OffscreenCanvas(img.width, img.height).getContext('2d');
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, img.width, img.height).data;
    const n = [0, 0, 0];
    for (let i = 0; i < d.length; i += 4)
      for (let c = 0; c < 3; c++)
        n[c] += d[i + c] > 130 && d[i + c] > 1.5 * Math.max(d[i + ((c + 1) % 3)], d[i + ((c + 2) % 3)]);
    return n.map((v) => v / (d.length / 4));
  }, shots[1].toString('base64'));
  assert.ok(
    share.every((v) => v > 0.04 && v < 0.5),
    `red shape, green lines, blue ground, got ${share}`,
  );
  await p.evaluate(() => localStorage.removeItem('dg-gpu'));
  await done(p);
});

test('"," opens settings from the empty search, Escape closes them', async () => {
  const p = await open();
  await p.locator('.search input').focus();
  await p.keyboard.press(',');
  await p.locator('.sheet').waitFor();
  assert.equal(await p.locator('.search input').inputValue(), '');
  await p.keyboard.press('Escape');
  await p.locator('.sheet').waitFor({ state: 'detached' });
  await p.locator('.search input').fill('a');
  await p.keyboard.press(',');
  assert.equal(await p.locator('.search input').inputValue(), 'a,');
  await done(p);
});

test('Reset, pressed twice, restores the defaults, and Undo brings the settings back', async () => {
  const p = await open({ field: 'koi' });
  await settings(p);
  await section(p, 'Data');
  await p.getByRole('button', { name: 'Reset', exact: true }).click();
  assert.notEqual((await stored(p)).field, 'night', 'the first press only asks');
  await p.getByRole('button', { name: 'Reset everything' }).click();
  await p.waitForTimeout(300);
  assert.equal((await stored(p)).field, 'night');
  await p.locator('.undo button').click();
  await p.waitForTimeout(300);
  assert.equal((await stored(p)).field, 'koi');
  await done(p);
});

test('opening settings moves nothing on the page', async () => {
  const p = await open();
  const where = () =>
    p.evaluate(() =>
      [...document.querySelectorAll('.wg, .clock, .search, .tb')].map((e) => {
        const r = e.getBoundingClientRect();
        return [r.x, r.y, r.width].map(Math.round).join();
      }),
    );
  const a = await where();
  await settings(p);
  await p.waitForTimeout(1000);
  assert.deepEqual(await where(), a);
  await done(p);
});

test('the to-do widget adds, ticks and removes', async () => {
  const p = await open();
  await p.locator('.tadd').fill('milk');
  await p.keyboard.press('Enter');
  await p.locator('.td li', { hasText: 'milk' }).click();
  await p.locator('.td li.d', { hasText: 'milk' }).waitFor();
  await p.locator('.td li.d em').click({ force: true });
  await p.waitForTimeout(300);
  assert.equal((await stored(p)).todos.length, 0);
  await done(p);
});

test('the timer runs down', async () => {
  const p = await open();
  await p.locator('[data-act="t:go"]').click();
  await p.waitForTimeout(2300);
  assert.match(await p.locator('.k-timer .big').innerText(), /24:5\d/);
  await done(p);
});

test('a widget is added in the layout editor and kept on save', async () => {
  const p = await open();
  await p.evaluate(() => dispatchEvent(new Event('dg-wedit')));
  await p.locator('.wcard').first().click();
  await p.getByRole('button', { name: 'Save layout' }).click();
  await p.waitForTimeout(400);
  assert.equal((await stored(p)).widgets.length, 7);
  await done(p);
});

test('a shortcut is removed from its menu and undone', async () => {
  const p = await open();
  const n = await p.locator('.tb-row:not(.tb-ruler) .bi').count();
  await p.locator('.tb-row:not(.tb-ruler) .bi').first().click({ button: 'right' });
  await p.locator('.danger .mi').click();
  await p.waitForTimeout(500);
  assert.equal(await p.locator('.tb-row:not(.tb-ruler) .bi').count(), n - 1);
  await p.locator('.undo button').click();
  await p.waitForTimeout(500);
  assert.equal(await p.locator('.tb-row:not(.tb-ruler) .bi').count(), n);
  await done(p);
});

for (const [w, h] of [
  [800, 600],
  [1024, 1366],
  [1280, 720],
  [2560, 1080],
])
  test(`everything stays inside a ${w} x ${h} window`, async () => {
    for (const align of ['left', 'center', 'right']) {
      const p = await ctx.newPage();
      await p.setViewportSize({ width: w, height: h });
      await p.goto(url);
      await p.evaluate((dt) => chrome.storage.local.set({ dt }), { v: 2, intro: 'None', align });
      await p.reload();
      await p.waitForTimeout(1500);
      const bad = await p.evaluate(() => {
        const box = (e) => e.getBoundingClientRect();
        const parts = [...document.querySelectorAll('.wg, .clock, .search, .tb, .meta, .pill')];
        const out = parts.filter((e) => {
          const r = box(e);
          return r.left < -12 || r.top < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1;
        });
        const hero = [...document.querySelectorAll('.clock, .search')].map(box);
        const hit = [...document.querySelectorAll('.wg')].filter((e) => {
          const a = box(e);
          return hero.some((b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom);
        });
        return [...out.map((e) => `outside ${e.className}`), ...hit.map((e) => `on the clock ${e.className}`)];
      });
      assert.deepEqual(bad, [], align);
      await p.close();
    }
  });

// a small picture: a dark half and a light half
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAAAAADhZOFXAAAAFklEQVR4nGMUYWBguMTAwMDEAAXkMQA/CgD2lFXUBwAAAABJRU5ErkJggg==',
  'base64',
);
const stats = (p) =>
  p.evaluate(async () => {
    const all = await chrome.storage.local.get();
    return { ...all.dt, src: all.picture?.src };
  });

test("Drift's scheme from 4.0 becomes its palette, and other colours stay", async () => {
  const p = await open({ field: 'drift', driftScheme: 'sea', colors: { koi: 'mono' }, amount: { drift: 70 } });
  await settings(p);
  await p.locator('.pal.on', { hasText: 'Sea' }).waitFor();
  assert.equal(await p.locator('.r', { hasText: 'Amount' }).locator('output').innerText(), '70%');
  await p.locator('.thumb', { hasText: 'Koi pond' }).click();
  await p.locator('.pal.on', { hasText: 'Mono' }).waitFor();
  await p.waitForTimeout(300);
  const dt = await stored(p);
  assert.deepEqual(dt.palettes, { drift: 'Sea' });
  assert.equal(dt.driftScheme, undefined);
  await done(p);
});

test('a palette, a tint and a control are kept for each background', async () => {
  const p = await open({ field: 'hole' });
  await settings(p);
  await p.locator('.pal', { hasText: 'Violet' }).click();
  await p.locator('[role=slider][aria-label=Tilt]').press('End');
  await p.locator('.thumb', { hasText: 'Lantern' }).click();
  await p.locator('.pal', { hasText: 'Your tint' }).click();
  await p.locator('input[type=color]').fill('#336699');
  await p.waitForTimeout(300);
  const { palettes, knobs, colors, tints } = await stored(p);
  assert.deepEqual(palettes, { hole: 'Violet' });
  assert.deepEqual(knobs, { hole: 100 });
  assert.deepEqual(colors, { hole: 'color', 'ball-lantern': 'tint' });
  assert.deepEqual(tints, { 'ball-lantern': '#336699' });
  await done(p);
});

test('your image is added, kept over a reload, and removed', async () => {
  const p = await open();
  await settings(p);
  const input = p.locator('input[aria-label="Your image"]');
  await input.setInputFiles({ name: 'a.txt', mimeType: 'image/png', buffer: Buffer.from('not a picture') });
  await p.getByText('not a picture this browser can read').waitFor();
  assert.notEqual((await stats(p)).field, 'image');
  await input.setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: PNG });
  await p.locator('.thumb.on', { hasText: 'Your image' }).waitFor();
  await p.waitForTimeout(300);
  let now = await stats(p);
  assert.equal(now.field, 'image');
  assert.match(now.src, /^data:image\/webp/);
  assert.ok(now.picture);
  await p.reload();
  await settings(p);
  await p.locator('.thumb.on', { hasText: 'Your image' }).waitFor();
  await p.getByRole('button', { name: 'Remove', exact: true }).click();
  await p.waitForTimeout(300);
  now = await stats(p);
  assert.equal(now.field, 'night');
  assert.equal(now.picture, '');
  assert.equal(now.src, undefined);
  await done(p);
});

test('the previews in settings are drawn, and hold still', async () => {
  const p = await open();
  await settings(p);
  const shot = () => p.locator('.thumb', { hasText: 'Matrix rain' }).locator('.tp').screenshot();
  await p.waitForTimeout(4000);
  const a = await shot();
  await p.waitForTimeout(700);
  assert.ok(a.equals(await shot()));
  assert.ok(a.length > 1500, 'the picture is not empty');
  await done(p);
});

for (const chip of [false, true])
  test(`the background is drawn ${chip ? 'by the graphics chip' : 'without a graphics chip'}`, async () => {
    const p = await open({ field: 'tide', align: 'left', widgets: [] });
    if (chip) {
      await p.evaluate(() => localStorage.setItem('dg-gpu', 'anyway'));
      await p.reload();
      await p.waitForTimeout(4000);
    }
    const clip = { x: 760, y: 80, width: 600, height: 500 };
    const a = await p.screenshot({ clip });
    await p.waitForTimeout(500);
    const b = await p.screenshot({ clip });
    assert.ok(a.length > 20000, 'the moon and the sea are there');
    assert.ok(!a.equals(b), 'and they move');
    await p.evaluate(() => localStorage.removeItem('dg-gpu'));
    await done(p);
  });

const NAMES =
  'Mail Calendar GitHub YouTube Drive Claude Reddit Wikipedia Figma Notion Maps Weather Spotify Linear Bandcamp Letterboxd Translate Podcasts Newsletter Documents Dictionary Timetable Bookshop Photos';
const MANY = NAMES.split(' ').map((name) => ({ name, url: `https://${name.toLowerCase()}.example/` }));
const inBar = (p) => p.locator('.tb-row:not(.tb-ruler) .bi:not(.tb-end)').count();

test('the Scale slider scales the page, and holds still while it is dragged', async () => {
  const p = await open();
  await settings(p);
  await section(p, 'Layout');
  await p.waitForTimeout(900);
  const slider = p.locator('[role=slider][aria-label=Scale]');
  const a = await slider.boundingBox();
  const clock = await p.locator('.clock').boundingBox();
  await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await p.mouse.down();
  for (const f of [0.7, 0.9, 1]) await p.mouse.move(a.x + a.width * f - 1, a.y + a.height / 2);
  assert.deepEqual(await slider.boundingBox(), a);
  assert.equal(await slider.getAttribute('aria-valuenow'), '140');
  await p.mouse.move(a.x + 1, a.y + a.height / 2);
  await p.mouse.up();
  assert.deepEqual(await slider.boundingBox(), a);
  assert.equal(await slider.getAttribute('aria-valuenow'), '60');
  await p.waitForTimeout(300);
  assert.equal((await stored(p)).uiScale, 60);
  assert.ok((await p.locator('.clock').boundingBox()).height < clock.height * 0.7);
  await done(p);
});

test('Blur changes the glass over its whole range, and the glass ends in a hard edge', async () => {
  const p = await open({ field: 'koi', widgets: [], effects: 'Still', glassGrain: 0 });
  await p.evaluate(() => localStorage.setItem('dg-gpu', 'anyway'));
  const shot = async (frost, tint) => {
    await p.evaluate(
      async (o) => chrome.storage.local.set({ dt: { ...(await chrome.storage.local.get('dt')).dt, ...o } }),
      { frost, tint },
    );
    await p.reload();
    await p.waitForTimeout(2500);
    const b = await p.locator('.search .sbox').boundingBox();
    const clip = { x: b.x + 40, y: b.y - 40, width: 300, height: 60 };
    const png = (await p.screenshot({ clip })).toString('base64');
    return p.evaluate(async (data) => {
      const c = new OffscreenCanvas(300, 60).getContext('2d');
      const img = new Image();
      img.src = `data:image/png;base64,${data}`;
      await img.decode();
      c.drawImage(img, 0, 0);
      return [...c.getImageData(0, 0, 300, 60).data];
    }, png);
  };
  const [a, b, c] = [await shot(0, 0), await shot(50, 0), await shot(100, 0)];
  const apart = (x, y) => x.reduce((n, v, i) => n + (Math.abs(v - y[i]) > 6), 0) / x.length;
  assert.ok(apart(a, b) > 0.05, '0 and 50 differ');
  assert.ok(apart(b, c) > 0.05, '50 and 100 differ');
  // the brightness of each line of pixels, down over the top edge of the search box's glass
  const rows = Array.from({ length: 60 }, (_, y) => {
    let sum = 0;
    for (let x = 0; x < 300; x++) sum += c[(y * 300 + x) * 4 + 2];
    return sum / 300;
  });
  const inside = rows[36];
  const first = rows.findIndex((v, y) => y > 10 && rows.slice(y, 40).every((w) => Math.abs(w - inside) < 1.5));
  assert.ok(
    first > 10 && first < 34 && Math.abs(rows[first - 2] - inside) > 1.5,
    'full strength within two pixels of the edge',
  );
  await p.evaluate(() => localStorage.removeItem('dg-gpu'));
  await done(p);
});

test('the corners of the glass are round or square, drawn with or without a graphics chip', async () => {
  const p = await open({ field: 'koi', widgets: [], effects: 'Still', frost: 100 });
  for (const chip of [false, true]) {
    if (chip) {
      await p.evaluate(() => localStorage.setItem('dg-gpu', 'anyway'));
      await p.reload();
      await p.waitForTimeout(2500);
    }
    // the top left corner of the search box's glass, and a part of its edge further along
    const b = await p.locator('.search').boundingBox();
    const shot = (dx) => p.screenshot({ clip: { x: b.x - 13 + dx, y: b.y - 13, width: 8, height: 8 } });
    const before = [await shot(0), await shot(200)];
    await settings(p);
    await p.locator('.sfind').fill('rounded');
    await p.locator('[role=switch][aria-label="Rounded corners"]').click();
    await p.waitForTimeout(300);
    assert.equal((await stored(p)).glassRound, chip);
    await p.keyboard.press('Escape');
    await p.keyboard.press('Escape');
    await p.locator('.sheet').waitFor({ state: 'detached' });
    await p.waitForTimeout(500);
    assert.ok(!before[0].equals(await shot(0)), 'the corner changes');
    assert.ok(before[1].equals(await shot(200)), 'the rest of the edge does not');
  }
  await p.evaluate(() => localStorage.removeItem('dg-gpu'));
  await done(p);
});

test('what does not fit in the bar goes into More, and comes back up from there', async () => {
  const p = await open({ links: MANY });
  const n = await inBar(p);
  assert.ok(n > 3 && n < MANY.length);
  assert.match(await p.locator('.tb-end').innerText(), new RegExp(`More ${MANY.length - n}`));
  await p.locator('.tb-end button').click();
  await p.getByRole('button', { name: 'Show: Photos' }).click();
  await p.waitForTimeout(400);
  assert.equal((await stored(p)).links[n - 1].name, 'Photos');
  await p.setViewportSize({ width: 900, height: 700 });
  await p.waitForTimeout(500);
  const bar = await p.locator('.tb').boundingBox();
  const date = await p.locator('.meta').boundingBox();
  assert.ok(bar.x + bar.width < date.x);
  await done(p);
});

test('the bar keeps to its limit and rows, and More can hide while all of them show', async () => {
  const p = await open({ links: MANY.slice(0, 6), hideMore: true });
  assert.equal(await inBar(p), 6);
  assert.equal(await p.locator('.tb-end').count(), 0);
  await settings(p);
  await section(p, 'Shortcuts');
  const most = p.locator('[role=slider][aria-label="Show at most"]');
  await most.focus();
  for (let i = 0; i < 4; i++) await p.keyboard.press('ArrowRight');
  await p.getByText('4 of 6 show now').waitFor();
  assert.equal(await inBar(p), 4);
  await p.getByText('2 in More').waitFor();
  await p.locator('.lk-grip').first().press('ArrowDown');
  await p.locator('.lk-name').nth(2).fill('Code');
  await p.keyboard.press('Enter');
  await p.locator('[aria-label="Web address"]').fill('javascript:alert(1)');
  await p.keyboard.press('Enter');
  await p.locator('[aria-label="Web address"]').fill('news.example');
  await p.keyboard.press('Enter');
  await p.waitForTimeout(300);
  assert.deepEqual(
    (await stored(p)).links.map((l) => l.name),
    ['Calendar', 'Mail', 'Code', 'YouTube', 'Drive', 'Claude', 'news.example'],
  );
  await done(p);
  const q = await open({ links: MANY, linksPlace: 'center' });
  assert.equal(await inBar(q), MANY.length, 'a block from before 4.6 keeps its rows');
  await done(q);
});

test('a setting is found by name from any section', async () => {
  const p = await open();
  await settings(p);
  await p.locator('.sfind').fill('frost');
  await p.locator('[role=slider][aria-label=Blur]').press('End');
  await p.locator('.sfind').fill('seconds');
  await p.locator('[role=switch][aria-label=Seconds]').click();
  await p.locator('.sfind').fill('zzz');
  await p.getByText('No setting by that name').waitFor();
  await p.keyboard.press('Escape');
  assert.equal(await p.locator('.sfind').inputValue(), '');
  assert.equal(await p.locator('.sheet').count(), 1);
  await p.waitForTimeout(300);
  const dt = await stored(p);
  assert.equal(dt.frost, 100);
  assert.equal(dt.seconds, true);
  await done(p);
});

test('a section is reset on its own, and Undo brings it back', async () => {
  const p = await open({ field: 'koi', frost: 90, seconds: true });
  await settings(p);
  await p.getByRole('button', { name: 'Reset section' }).click();
  await p.waitForTimeout(300);
  let dt = await stored(p);
  assert.deepEqual([dt.field, dt.frost, dt.seconds], ['night', 60, true]);
  await p.locator('.undo button').click();
  await p.waitForTimeout(300);
  dt = await stored(p);
  assert.deepEqual([dt.field, dt.frost], ['koi', 90]);
  await done(p);
});

test('two open tabs do not undo each other', async () => {
  const a = await open();
  const b = await ctx.newPage();
  await b.goto(url);
  await b.locator('.search input').waitFor();
  await b.waitForTimeout(800);
  await a.bringToFront();
  await settings(a);
  await a.locator('.thumb', { hasText: 'Koi pond' }).click();
  await a.waitForTimeout(400);
  await b.bringToFront();
  await settings(b);
  await section(b, 'Center');
  await b.locator('[role=switch][aria-label=Seconds]').click();
  await b.waitForTimeout(400);
  const dt = await stored(b);
  assert.deepEqual([dt.field, dt.seconds], ['koi', true]);
  await b.close();
  await done(a);
});

test('every section of the settings opens, with everything switched on and off', async () => {
  for (const on of [true, false]) {
    const flags = { shortcuts: on, showSearch: true, widgetsOn: on, infoPlace: on ? 'corner' : 'off' };
    const p = await open({ ...flags, searchPlace: 'center', field: on ? 'ball-moon' : 'bare' });
    await settings(p);
    for (const name of await p.locator('.sidx button').allInnerTexts()) {
      await section(p, name);
      await p.locator('.sbody .grp').first().waitFor();
    }
    await done(p);
  }
});
