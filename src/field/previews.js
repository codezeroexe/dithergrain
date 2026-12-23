// Small live fields for the settings sheet: the whole page, drawn at thumbnail size. They share
// one canvas and take turns, a few milliseconds at a time.
import { createField } from './controller.js';
import { makeCanvas } from './glyphs.js';

const SLICE = 7; // ms of work per display frame, over all previews
const EVERY = 1000 / 15;
const WARM = 30; // frames run before the first picture: snow lands, curtains unfold
const CHAR = 3; // px; characters are drawn no smaller than this, then scaled down with the picture

export async function createPreviews(anyway) {
  const list = new Map();
  const stage = makeCanvas(8, 8);
  const shared = await createField(stage, anyway);
  const gpu = shared.renderer?.kind === 'gpu';
  let renderer = null;
  let Field = null;
  let raf = 0;
  if (!gpu) {
    // the processor's fields each keep their own grid, and share what draws them
    ({ Field } = await import('./engine.js'));
    const [{ createGLRenderer }, { create2DRenderer }] = await Promise.all([
      import('./render-gl.js'),
      import('./render-2d.js'),
    ]);
    renderer = createGLRenderer(stage) || create2DRenderer(stage);
  }

  // one field on the graphics chip plays every preview in turn
  function adopt(p) {
    if (shared.W !== p.w || shared.H !== p.h || shared.dpr !== p.scale || shared.c !== p.opt.cell) {
      shared.opt.cell = p.opt.cell;
      shared.states = p.states;
      shared.resize(p.w, p.h, p.scale);
    }
    Object.assign(shared.opt, p.opt);
    shared.quality = 1;
    shared.key = p.opt.style;
    shared.states = p.states;
    shared.presses = [];
    shared.ent = 1;
    shared.t = p.t;
    shared.enter();
    return shared;
  }

  function step(p, now) {
    if (gpu) {
      const f = adopt(p);
      for (; p.warm > 0; p.warm--) f.state?.step?.(1 / 12, (f.t += 1 / 12), f);
      if (!f.frame(now, p.still ? 0 : Math.min(0.1, p.at ? (now - p.at) / 1000 : 1 / 15))) return;
      p.t = f.t;
    } else {
      const f = p.field;
      if (p.warm > 0) {
        p.warm--;
        // simulate only: the picture is not needed yet
        f.renderer = { draw() {} };
        f.frame(now, 1 / 12);
        if (p.warm) return;
        p.at = 0;
      }
      f.renderer = renderer;
      f.frame(now, p.still ? 0 : Math.min(0.1, p.at ? (now - p.at) / 1000 : 1 / 15));
    }
    p.at = now;
    const { pw, ph } = p.field || shared;
    p.ctx.drawImage(stage, 0, 0, pw, ph, 0, 0, p.canvas.width, p.canvas.height);
    p.drawn = true;
  }

  function loop(now) {
    raf = list.size ? requestAnimationFrame(loop) : 0;
    const t0 = performance.now();
    const due = [...list.values()].filter((p) => p.visible && !(p.still && p.drawn) && (p.warm || now - p.at >= EVERY));
    due.sort((a, b) => a.at - b.at);
    for (const p of due) {
      do step(p, now);
      while (!gpu && p.warm && performance.now() - t0 < SLICE);
      if (performance.now() - t0 > SLICE) break;
    }
  }

  return {
    add({ id, canvas, opt, w, h, width, height, still }) {
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      const p = { canvas, ctx, w, h, warm: WARM, at: 0, visible: true, still, drawn: false };
      p.opt = { ...opt, pointer: false, glass: false };
      p.t = 40 + Math.random() * 20;
      if (gpu) {
        p.scale = Math.max(width / w, (CHAR * 2) / opt.cell);
        p.states = new Map();
      } else {
        p.field = new Field(stage);
        Object.assign(p.field.opt, p.opt);
        p.field.resize(w, h, width / w);
        p.field.useScene(opt.style);
        p.field.t = p.t;
      }
      list.set(id, p);
      if (!raf) raf = requestAnimationFrame(loop);
    },
    show({ id, visible }) {
      const p = list.get(id);
      if (p) p.visible = visible;
    },
    remove({ id }) {
      list.delete(id);
    },
  };
}
