// Finds the parts of the page that need glass under them, and how much of it.
//
//   data-object      a pane round the element's box
//   data-hug         a pane round each line of its text, trimmed to the ink
//   data-own-glass   the element paints its own ground: no pane, but big subjects avoid it
//
// It measures only when something changed (see watch), never on a timer.

const RADIUS_PAD = 24;
let nextId = 1;
const ids = new WeakMap();
const idOf = (el) => ids.get(el) || (ids.set(el, nextId++), nextId - 1);

const pen = document.createElement('canvas').getContext('2d');
const inks = new Map();
const range = document.createRange();

// what a run of text really covers, against its advance box, in px at the font's own size
function measure(cs, text) {
  const font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  const key = `${font}|${cs.letterSpacing}|${text}`;
  let m = inks.get(key);
  if (!m) {
    if (inks.size > 400) inks.clear();
    pen.font = font;
    const t = pen.measureText(text);
    m = {
      width: t.width,
      left: t.actualBoundingBoxLeft,
      right: t.actualBoundingBoxRight + (parseFloat(cs.letterSpacing) || 0) * (text.length - 1),
      up: t.actualBoundingBoxAscent,
      down: t.actualBoundingBoxDescent,
      top: t.fontBoundingBoxAscent,
      bottom: t.fontBoundingBoxDescent,
    };
    inks.set(key, m);
  }
  return m;
}

export function forgetInk() {
  inks.clear();
}

// zoom: css px of the element to px of the window
function inkBox(el, text, r, zoom) {
  const m = measure(getComputedStyle(el), text);
  const base = r.top + (r.height - (m.top + m.bottom) * zoom) / 2 + m.top * zoom;
  // a narrow digit in a tabular slot sits in the middle of it
  const shift = text.length === 1 ? Math.max(0, r.width - m.width * zoom) / 2 : 0;
  return [r.left + shift - m.left * zoom, base - m.up * zoom, r.left + shift + m.right * zoom, base + m.down * zoom];
}

// each line of a wrapped text node, trimmed to its ink
function lineBoxes(node, zoom, out) {
  const text = node.nodeValue;
  const lines = [];
  let cur = null;
  for (let i = 0; i < text.length; i++) {
    range.setStart(node, i);
    range.setEnd(node, i + 1);
    const r = range.getBoundingClientRect();
    if (!r.width && !r.height) continue;
    if (!cur || Math.abs(r.top - cur.box.top) > r.height * 0.5) lines.push((cur = { from: -1, to: -1, box: r }));
    if (!/\s/.test(text[i])) {
      if (cur.from < 0) [cur.from, cur.box] = [i, r];
      cur.to = i;
    }
  }
  for (const l of lines)
    if (l.from >= 0) out.push(inkBox(node.parentElement, text.slice(l.from, l.to + 1), l.box, zoom));
}

function textBoxes(el, zoom) {
  const out = [];
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const text = n.nodeValue;
    if (!/\S/.test(text) || n.parentElement.closest('.o-sr')) continue;
    range.selectNodeContents(n);
    const rects = range.getClientRects();
    if (rects.length === 1) out.push(inkBox(n.parentElement, text, rects[0], zoom));
    else lineBoxes(n, zoom, out);
  }
  if (!out.length) for (const r of el.getClientRects()) out.push([r.left, r.top, r.right, r.bottom]);
  return out;
}

// boxes that share a line become one
function joinLines(boxes) {
  const lines = [];
  for (const b of boxes) {
    if (b[2] - b[0] < 2 || b[3] - b[1] < 2) continue;
    const l = lines.find((q) => Math.min(q[3], b[3]) - Math.max(q[1], b[1]) > Math.min(q[3] - q[1], b[3] - b[1]) * 0.5);
    if (l) {
      l[0] = Math.min(l[0], b[0]);
      l[1] = Math.min(l[1], b[1]);
      l[2] = Math.max(l[2], b[2]);
      l[3] = Math.max(l[3], b[3]);
    } else lines.push(b.slice());
  }
  return lines;
}

// clear space from the height of the ink: small text gets a little, big text a little more
const padFor = (h, clear) => (clear / 12) * Math.min(12, 8.5 + h * 0.04);

export function scan(clear, zoom) {
  const seen = new Map();
  // on the page, and neither hidden nor on its way out
  const shown = (el) => {
    if (!el || el === document.body) return true;
    if (seen.has(el)) return seen.get(el);
    let ok = !el.hasAttribute('inert') && !el.hasAttribute('data-leaving');
    if (ok) {
      const cs = getComputedStyle(el);
      ok = cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity >= 0.05 && shown(el.parentElement);
    }
    seen.set(el, ok);
    return ok;
  };
  const panes = [];
  const blocks = []; // what a big subject should stay clear of
  const push = (id, box, pad, snap) => {
    const p = [box[0] - pad, box[1] - pad, box[2] + pad, box[3] + pad];
    panes.push([id, ...p, snap]);
    blocks.push(p);
  };
  for (const el of document.querySelectorAll('[data-object]')) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || !shown(el)) continue;
    const box = [r.left, r.top, r.right, r.bottom];
    if (el.hasAttribute('data-own-glass')) blocks.push(box);
    else
      push(
        `o${idOf(el)}`,
        box,
        el.dataset.object === 'ink' ? padFor(r.height * 0.7, clear) : el.dataset.object === 'flush' ? 0 : clear,
        el.hasAttribute('data-snap'),
      );
  }
  for (const el of document.querySelectorAll('[data-hug]')) {
    if (!shown(el)) continue;
    joinLines(textBoxes(el, zoom)).forEach((l, i) => push(`t${idOf(el)}.${i}`, l, padFor(l[3] - l[1], clear), false));
  }
  return { panes, focus: openColumn(blocks) };
}

// the middle of the widest empty column, 0..1, or null when the page is full
function openColumn(blocks) {
  const w = innerWidth;
  const h = innerHeight;
  const cols = blocks
    .filter((b) => b[3] - b[1] >= 60 && b[3] > h * 0.15 && b[1] < h * 0.85 && b[2] - b[0] < w * 0.9)
    .map((b) => [Math.max(0, b[0] - RADIUS_PAD), Math.min(w, b[2] + RADIUS_PAD)])
    .sort((a, b) => a[0] - b[0]);
  let best = 0;
  let mid = 0;
  let edge = 0;
  for (const [a, b] of [...cols, [w, w]]) {
    if (a - edge > best) {
      best = a - edge;
      mid = (edge + a) / 2;
    }
    edge = Math.max(edge, b);
  }
  return cols.length && best > w * 0.3 ? mid / w : null;
}

// calls back, at most every `gap` ms, after anything that could move a part
export function watch(root, gap, fn) {
  let timer = 0;
  let last = 0;
  const run = () => {
    timer = 0;
    last = performance.now();
    if (!document.hidden) fn();
  };
  const soon = () => {
    if (!timer) timer = setTimeout(run, Math.max(16, gap - (performance.now() - last)));
  };
  new MutationObserver(soon).observe(root, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['class', 'style', 'inert', 'hidden', 'open', 'data-object', 'data-hug', 'data-leaving'],
  });
  new ResizeObserver(soon).observe(root);
  for (const e of ['transitionend', 'animationend', 'scroll'])
    root.addEventListener(e, soon, { passive: true, capture: true });
  return soon;
}
