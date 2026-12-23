// The page's side of the field: puts the canvas in place, starts the worker, and tells it where
// the parts of the page, the pointer and the settings are.
import { reduce } from '../lib/env.js';
import { pictureBlob } from '../lib/picture.js';
import { scan, watch, forgetInk } from './panes.js';
import { introOf } from './meta.js';

const RESCAN_MS = 120;

let send = null; // set once the field is mounted
let opt = {};
let rescan = () => {};
let worker = null;
let lastScan = '';

const dpr = () => Math.min(2, devicePixelRatio || 1);
const zoomOf = () => window.DG_Z || 1;
const size = () => ({ w: innerWidth, h: innerHeight, dpr: dpr() });

// localStorage['dg-gpu'] = 'anyway' draws the full field without a graphics chip, very slowly: for tests
const anyway = () => localStorage.getItem('dg-gpu') === 'anyway';

const moves = () => !reduce.matches && opt.cap !== 0;

async function connect(canvas) {
  if (typeof Worker !== 'undefined' && canvas.transferControlToOffscreen) {
    worker = startWorker();
    const off = canvas.transferControlToOffscreen();
    return (m) => (m.type === 'start' ? worker.postMessage({ ...m, canvas: off }, [off]) : worker.postMessage(m));
  }
  // an old browser: the same engine, on the page's own thread
  await document.fonts?.load('500 12px "Geist Mono"').catch(() => {});
  const { createController } = await import('./controller.js');
  const c = await createController(canvas, { anyway: anyway() });
  return (m) => c.handle(m, () => {});
}

const startWorker = () => new Worker(new URL('field.js', import.meta.url), { type: 'module', name: 'field' });

// your image goes to a worker only when it is asked for, and once
async function sendPicture(id, post) {
  const blob = id ? await pictureBlob(id).catch(() => null) : null;
  post({ id, blob });
}
let shown = null;
function bringPicture() {
  if (!send || opt.style !== 'image' || opt.picture === shown) return;
  shown = opt.picture;
  sendPicture(shown, (m) => send({ type: 'picture', ...m }));
}

function measure() {
  if (!send) return;
  const { panes, focus } = scan(opt.clear ?? 12, zoomOf());
  const list = panes.map(([id, x0, y0, x1, y1, snap]) => [
    id,
    ...[x0, y0, x1, y1].map((v) => Math.round(v * 2) / 2),
    snap,
  ]);
  const key = JSON.stringify([list, focus]);
  if (key === lastScan) return;
  lastScan = key;
  send({ type: 'panes', list, focus });
}

function listen() {
  let ev = null;
  const flush = () => {
    send({ type: 'pointer', ...ev });
    ev = null;
  };
  const point = (x, y, on) => {
    if (!opt.pointer && on) return;
    if (!ev) requestAnimationFrame(flush);
    ev = { x, y, on };
  };
  addEventListener('pointermove', (e) => point(e.clientX, e.clientY, true), { passive: true });
  document.addEventListener('pointerleave', () => point(-9999, -9999, false));
  addEventListener('blur', () => point(-9999, -9999, false));
  addEventListener(
    'pointerdown',
    (e) => {
      if (!moves()) return;
      if (opt.ripple) background.pulse(e.clientX, e.clientY, 1);
      const part = e.target.closest?.('[data-object], [data-hug], a, button, input, textarea, [role=dialog], dialog');
      if (opt.press && !part) send({ type: 'press', x: e.clientX, y: e.clientY });
    },
    { passive: true },
  );
  addEventListener('resize', () => {
    send({ type: 'size', ...size() });
    rescan();
  });
  document.addEventListener('visibilitychange', () => {
    send({ type: 'visible', hidden: document.hidden });
    rescan();
  });
  reduce.addEventListener('change', () => send({ type: 'motion', reduced: reduce.matches }));
}

export const background = {
  async mount(root) {
    const canvas = document.createElement('canvas');
    canvas.className = 'field';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.prepend(canvas);
    const link = await connect(canvas);
    link({ type: 'start', opt, reduced: reduce.matches, anyway: anyway(), ...size() });
    send = link;
    bringPicture();
    listen();
    rescan = watch(root, RESCAN_MS, measure);
    document.fonts?.ready.then(() => {
      forgetInk();
      rescan();
    });
    rescan();
  },

  set(o) {
    if (Object.keys(o).every((k) => o[k] === opt[k])) return;
    opt = { ...opt, ...o };
    send?.({ type: 'set', opt });
    bringPicture();
    rescan();
  },

  // plays the scene's entrance; returns how long it takes, 0 when nothing moves
  intro(quick) {
    if (!moves()) return 0;
    const k = quick ? 0.5 : 1;
    send({ type: 'intro', k });
    return introOf(opt.style) * (opt.motion || 1) * k;
  },

  // a ring of light
  pulse(x, y, s = 1) {
    if (moves()) send?.({ type: 'pulse', x, y, s });
  },

  // breaks a character into the field's own; rect in window px
  dissolve(rect, text, cs) {
    if (!moves() || !rect.width) return;
    const cell = (opt.cell || 12) / 2;
    const S = 4;
    const cols = Math.ceil(rect.width / cell);
    const rows = Math.ceil(rect.height / cell);
    const cv = document.createElement('canvas');
    cv.width = cols * S;
    cv.height = rows * S;
    const g = cv.getContext('2d', { willReadFrequently: true });
    g.font = `${cs.fontStyle} ${cs.fontWeight} ${(parseFloat(cs.fontSize) * zoomOf() * S) / cell}px ${cs.fontFamily}`;
    g.textAlign = 'center';
    const m = g.measureText(text);
    g.fillText(text, cv.width / 2, cv.height / 2 + (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2);
    const px = g.getImageData(0, 0, cv.width, cv.height).data;
    const ink = new Float32Array(cols * rows);
    for (let y = 0; y < cv.height; y++)
      for (let x = 0; x < cv.width; x++)
        ink[((y / S) | 0) * cols + ((x / S) | 0)] += px[(y * cv.width + x) * 4 + 3] / (255 * S * S);
    send({ type: 'scatter', x: rect.left, y: rect.top, cols, ink });
  },

  stats() {
    if (!worker) return Promise.resolve(null);
    return new Promise((done) => {
      worker.addEventListener('message', (e) => done(e.data), { once: true });
      send({ type: 'stats' });
    });
  },
};

// ---- previews -------------------------------------------------------------------
// Still pictures. They get a worker of their own, so opening the settings never costs the page a
// frame. It is closed soon after the last one goes.
let studio = null;
let count = 0;
let nextPreview = 1;
let closing = 0;

export function preview(canvas, o) {
  if (!canvas.transferControlToOffscreen || typeof Worker === 'undefined') return { set() {}, stop() {} };
  clearTimeout(closing);
  studio ||= { worker: startWorker(), picture: null };
  const { worker: to } = studio;
  const id = nextPreview++;
  count++;
  const ask = (what, m, move) => to.postMessage({ type: 'preview', do: what, id, ...m }, move);
  const box = canvas.getBoundingClientRect();
  const off = canvas.transferControlToOffscreen();
  ask(
    'add',
    {
      canvas: off,
      anyway: anyway(),
      opt: o,
      w: Math.max(320, innerWidth),
      h: Math.max(240, innerHeight),
      width: Math.max(1, Math.round(box.width * dpr())),
      height: Math.max(1, Math.round(box.height * dpr())),
    },
    [off],
  );
  const bring = (p) => {
    if (p.style !== 'image' || p.picture === studio.picture) return;
    studio.picture = p.picture;
    sendPicture(p.picture, (m) => ask('picture', m));
  };
  bring(o);
  let last = JSON.stringify(o);
  return {
    set(next) {
      const key = JSON.stringify(next);
      if (key === last) return;
      last = key;
      ask('set', { opt: next });
      bring(next);
    },
    stop() {
      ask('remove');
      if (--count) return;
      closing = setTimeout(() => {
        studio?.worker.terminate();
        studio = null;
      }, 2000);
    },
  };
}
