// Still pictures for the settings sheet: the whole page as it would look, drawn at thumbnail size.
// One field draws them all, each once, and again only when one of its own settings changes.
import { createField, readPicture } from './controller.js';
import { makeCanvas } from './glyphs.js';

const SLICE = 12; // ms of work per display frame
const WARM = 30; // steps run before the picture: snow lands, fish spread out
const CHAR = 3; // px; characters are drawn no smaller than this, then scaled down with the picture
const AT = 52; // the moment each is drawn at, so that a picture looks the same every time

export async function createPreviews(anyway) {
  const list = new Map();
  const canvas = makeCanvas(8, 8);
  const field = await createField(canvas, anyway);
  const gpu = field.renderer?.kind === 'gpu';
  let raf = 0;

  // true once it is drawn; false while its shader compiles
  function draw(p) {
    const { opt, w, h } = p;
    const scale = gpu ? Math.max(p.canvas.width / w, (CHAR * 2) / opt.cell) : p.canvas.width / w;
    const size = [w, h, scale, opt.cell].join();
    Object.assign(field.opt, opt);
    if (size !== field.size) field.resize(w, h, scale);
    field.size = size;
    field.useScene(opt.style);
    field.ent = 1;
    field.t = AT;
    if (gpu) {
      if (!field.compiled()) return false;
      for (let i = 0; i < WARM; i++) field.state?.step?.(1 / 12, (field.t += 1 / 12), field);
    } else {
      const { renderer } = field;
      field.renderer = { draw() {} };
      for (let i = 0; i < WARM; i++) field.frame(0, 1 / 12);
      field.renderer = renderer;
    }
    if (!field.frame(0, 0)) return false;
    p.ctx.drawImage(canvas, 0, 0, field.pw, field.ph, 0, 0, p.canvas.width, p.canvas.height);
    return true;
  }

  function work() {
    raf = 0;
    const t0 = performance.now();
    const due = [...list.values()].filter((p) => p.due);
    for (const p of due) {
      if (performance.now() - t0 > SLICE) break;
      try {
        p.due = !draw(p);
      } catch (e) {
        p.due = false;
        console.warn('Dithergrain: no preview.', e);
      }
      // still compiling: let the others start too
    }
    wake();
  }
  function wake() {
    if (!raf && [...list.values()].some((p) => p.due)) raf = requestAnimationFrame(work);
  }

  return {
    add({ id, canvas: cv, opt, w, h, width, height }) {
      cv.width = width;
      cv.height = height;
      const ctx = cv.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      list.set(id, { canvas: cv, ctx, w, h, opt: { ...opt, pointer: false, glass: false }, due: true });
      wake();
    },
    set({ id, opt }) {
      const p = list.get(id);
      if (!p) return;
      Object.assign(p.opt, opt);
      p.due = true;
      wake();
    },
    async picture({ id, blob }) {
      field.shot = await readPicture(id, blob);
      for (const p of list.values()) if (p.opt.style === 'image') p.due = true;
      wake();
    },
    remove: ({ id }) => list.delete(id),
  };
}
