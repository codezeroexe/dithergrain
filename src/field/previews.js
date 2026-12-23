// Small live fields for the settings sheet: the whole page, drawn at thumbnail size. They share
// one renderer and take turns, a few milliseconds at a time.
import { Field } from './engine.js';
import { makeCanvas } from './glyphs.js';
import { createGLRenderer } from './render-gl.js';
import { create2DRenderer } from './render-2d.js';

const SLICE = 7; // ms of work per display frame, over all previews
const EVERY = 1000 / 15;
const WARM = 30; // frames run before the first picture: snow lands, curtains unfold

export function createPreviews() {
  const list = new Map();
  let stage = null;
  let renderer = null;
  let raf = 0;

  function step(p, now) {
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
    p.at = now;
    p.ctx.drawImage(stage, 0, 0, f.pw, f.ph, 0, 0, p.canvas.width, p.canvas.height);
    p.drawn = true;
  }

  function loop(now) {
    raf = list.size ? requestAnimationFrame(loop) : 0;
    const t0 = performance.now();
    const due = [...list.values()].filter((p) => p.visible && !(p.still && p.drawn) && (p.warm || now - p.at >= EVERY));
    due.sort((a, b) => a.at - b.at);
    for (const p of due) {
      do step(p, now);
      while (p.warm && performance.now() - t0 < SLICE);
      if (performance.now() - t0 > SLICE) break;
    }
  }

  return {
    add({ id, canvas, opt, w, h, width, height, still }) {
      if (!stage) {
        stage = makeCanvas(8, 8);
        renderer = createGLRenderer(stage) || create2DRenderer(stage);
      }
      canvas.width = width;
      canvas.height = height;
      const field = new Field(stage);
      Object.assign(field.opt, opt, { pointer: false, glass: false });
      field.resize(w, h, width / w);
      field.useScene(field.opt.style);
      field.t = 40 + Math.random() * 20;
      list.set(id, {
        field,
        canvas,
        ctx: canvas.getContext('2d'),
        warm: WARM,
        at: 0,
        visible: true,
        still,
        drawn: false,
      });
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
