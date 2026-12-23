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
  assert.match(await p.locator('.tb-row').innerText(), /A/);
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

test('holding Reset restores the defaults, and Undo brings the settings back', async () => {
  const p = await open({ field: 'koi' });
  await settings(p);
  await section(p, 'Data');
  const b = await p.locator('.d-pill', { hasText: 'Hold' }).boundingBox();
  await p.waitForTimeout(900);
  await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await p.mouse.down();
  await p.waitForTimeout(1300);
  await p.mouse.up();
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
  const n = await p.locator('.tb-row .bi').count();
  await p.locator('.tb-row .bi').first().click({ button: 'right' });
  await p.locator('.danger .mi').click();
  await p.waitForTimeout(500);
  assert.equal(await p.locator('.tb-row .bi').count(), n - 1);
  await p.locator('.undo button').click();
  await p.waitForTimeout(500);
  assert.equal(await p.locator('.tb-row .bi').count(), n);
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
