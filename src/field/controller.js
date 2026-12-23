// Runs a field: takes messages, keeps the frame loop, decides how often to draw. The worker and
// the in-page fallback both use this, so there is one code path to get right.
import { makeCanvas, resetAtlases } from './glyphs.js';
import { GpuField } from './gpu/field.js';

const LIGHT_MS = 1000 / 30;

// The graphics chip draws the field. A machine without one gets the lighter field of 4.0, worked out
// on the processor and loaded only then.
export async function createField(canvas, anyway) {
  try {
    return new GpuField(canvas, { anyway });
  } catch {
    const { Field } = await import('./engine.js');
    return new Field(canvas);
  }
}

// a picture to draw from, with its darkest and lightest tones, a few outliers aside
export async function readPicture(id, blob) {
  if (!blob) return null;
  const bitmap = await createImageBitmap(blob);
  const n = 64;
  const g = makeCanvas(n, n).getContext('2d', { willReadFrequently: true });
  g.drawImage(bitmap, 0, 0, n, n);
  const d = g.getImageData(0, 0, n, n).data;
  const tones = [];
  for (let i = 0; i < d.length; i += 4)
    if (d[i + 3] > 127) tones.push((0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]) / 255);
  tones.sort((a, b) => a - b);
  const at = (f) => tones[Math.floor(f * (tones.length - 1))] ?? f;
  const lo = Math.min(at(0.02), 0.45);
  return { id, bitmap, lo, hi: Math.max(at(0.985), lo + 0.3) };
}

export async function createController(canvas, { anyway } = {}) {
  let field = await createField(canvas, anyway);
  let running = false;
  let still = false;
  let hidden = false;
  let raf = 0;
  let last = 0; // last frame drawn
  let tick = 0; // last display frame
  let queued = false;
  let size = null;

  // The governor. A frame may use about half of a display frame; a scene that needs more is drawn
  // every second, third... display frame instead of missing them unevenly. If the display itself
  // cannot keep up (no GPU), the field steps back to 30 fps and leaves the time to the page.
  const gov = { display: 1000 / 60, cost: 0, late: 0, every: 1, n: 0, lo: Infinity };

  function govern(dt, cost) {
    gov.cost += (cost - gov.cost) * 0.08;
    if (dt > 2) gov.lo = Math.min(gov.lo, dt);
    gov.late += ((dt > gov.display * 1.5 && dt < 500 ? 1 : 0) - gov.late) * 0.03;
    if (++gov.n % 30) return;
    if (gov.lo < 60) gov.display = Math.min(1000 / 50, Math.max(1000 / 240, gov.lo));
    gov.lo = Infinity;
    const room = gov.display * 0.55;
    const want = Math.max(1, Math.ceil(gov.cost / room), gov.late > 0.6 ? Math.round(LIGHT_MS / gov.display) : 1);
    // slow down at once, speed up only with room to spare
    // on a chip that cannot reach 60 fps, sample the scene more coarsely before dropping frames
    if (want > gov.every && field.quality > 1 && gov.display * gov.every > 15) {
      field.quality = 1;
      field.gpuMs = gov.cost = gov.late = 0;
      return;
    }
    if (want > gov.every || gov.cost < room * (gov.every - 1) * 0.8) gov.every = Math.min(want, 8);
  }

  // true once there is a picture
  function draw(now, dt) {
    try {
      if (!field.frame(now, dt)) return false;
    } catch (e) {
      if (field.renderer?.kind !== 'gpu') throw e;
      giveUp(e);
      return false;
    }
    last = now;
    return true;
  }

  // a driver that refuses a shader: carry on with the processor's field, on the same canvas
  async function giveUp(why) {
    console.warn('Dithergrain: drawing without the graphics chip.', why);
    const old = field;
    old.W = 0;
    const { Field } = await import('./engine.js');
    const next = new Field(canvas);
    Object.assign(next.opt, old.opt);
    next.shot = old.shot;
    next.panes = old.panes;
    next.fxTo = old.fxTo;
    next.resize(size.w, size.h, size.dpr);
    next.useScene(next.opt.style);
    field = next;
    play();
    refresh();
  }

  let skip = 0;
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = tick ? now - tick : gov.display;
    tick = now;
    const budget = field.opt.cap < 1000 ? 1000 / field.opt.cap : 0;
    if (budget && now - last < budget - 1.5) return;
    if (++skip < gov.every) return;
    skip = 0;
    const t0 = performance.now();
    const drawn = draw(now, Math.min(0.1, last ? (now - last) / 1000 : 1 / 60));
    if (drawn && !budget) govern(dt, Math.max(performance.now() - t0, field.gpuMs || 0));
  }

  function play() {
    if (hidden || !field.W) return;
    if (still || field.opt.cap === 0) {
      stop();
      field.ent = 1;
      refresh();
      return;
    }
    if (running) return;
    running = true;
    last = tick = 0;
    raf = requestAnimationFrame(loop);
  }

  function stop() {
    running = false;
    cancelAnimationFrame(raf);
  }

  // one frame, for a field that does not move
  function refresh() {
    if (running || queued || hidden || !field.W) return;
    queued = true;
    requestAnimationFrame((now) => {
      queued = false;
      if (!running && !draw(now, 0) && field.W) refresh();
    });
  }

  function set(o) {
    const was = { ...field.opt };
    Object.assign(field.opt, o);
    const { opt } = field;
    if (!field.W) return;
    if (opt.cell !== was.cell) field.resize(field.W, field.H, field.dpr);
    if (opt.style !== was.style) {
      field.useScene(opt.style);
      if (!still && opt.cap) field.intro(1, performance.now());
    } else if (opt.density !== was.density || opt.align !== was.align) field.rearrange();
    if (opt.cap !== was.cap) play();
    refresh();
  }

  const on = {
    start({ opt, w, h, dpr, reduced }) {
      still = reduced;
      size = { w, h, dpr };
      Object.assign(field.opt, opt);
      field.resize(w, h, dpr);
      field.useScene(field.opt.style);
      play();
    },
    set: ({ opt }) => set(opt),
    size({ w, h, dpr }) {
      size = { w, h, dpr };
      field.resize(w, h, dpr);
      refresh();
    },
    motion({ reduced }) {
      still = reduced;
      play();
    },
    async picture({ id, blob }) {
      const was = field.shot;
      const shot = await readPicture(id, blob);
      field.shot = shot;
      if (field.opt.style !== 'image') return;
      if (was && !still && field.opt.cap) field.intro(1, performance.now());
      else if (field.ent < 1) field.entT0 = performance.now();
      refresh();
    },
    panes({ list, focus }) {
      field.setPanes(list, performance.now());
      field.fxTo = focus;
      refresh();
    },
    pointer({ x, y, on: inside }) {
      field.px = x;
      field.py = y;
      field.ptarget = inside ? 1 : 0;
    },
    press: ({ x, y }) => field.press(x, y),
    pulse: ({ x, y, s }) => field.pulse(x, y, s, performance.now()),
    scatter: ({ x, y, cols, ink }) => running && field.scatter(x, y, cols, ink, performance.now()),
    intro({ k }) {
      field.intro(k, performance.now());
      play();
    },
    visible({ hidden: h }) {
      hidden = h;
      if (h) stop();
      else play();
    },
    fonts() {
      resetAtlases();
      field.resetFonts();
      refresh();
    },
    stats: (_, reply) =>
      reply({
        cost: gov.cost,
        gpu: field.gpuMs,
        quality: field.quality,
        every: gov.every,
        display: gov.display,
        running,
        renderer: field.renderer?.kind,
      }),
  };

  return { handle: (m, reply) => on[m.type]?.(m, reply) };
}
