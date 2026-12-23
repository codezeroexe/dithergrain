import { createElement as h, useRef, useLayoutEffect, useState, useEffect } from 'react';
import { background } from '../field/background.js';
import { reduce } from '../lib/env.js';
import { widestDigit } from '../lib/type.js';

function DitherDigits(p) {
  const chars = p.text.split(''),
    w = `${widestDigit(p.face.font, p.face.weight)}em`;
  return h(
    'span',
    { className: 'ddig', 'aria-hidden': true },
    chars.map((c, i) => {
      const key = chars.length - i;
      if (!/\d/.test(c)) return h('span', { key: `c${key}`, className: 'sepc' }, c);
      const digit = h('span', { className: 'dg', style: { width: w } }, c),
        fast = p.fast && i >= chars.length - 2;
      const box = (x) => h('span', { key: `d${key}`, className: 'dgw', style: { width: w } }, x);
      if (p.mode === 'plain' || reduce.matches) return box(digit);
      if (p.mode === 'scramble') return box(h(ScrDigit, { c, ms: fast ? 260 : 520 }));
      if (p.mode === 'dissolve') return box(h(DzDigit, { c }));
      if (p.mode === 'flap') return box(h(FlapDigit, { c, ms: fast ? 300 : 560 }));
      return box(h(DitherDigit, { c, ms: fast ? 240 : 560 }));
    }),
  );
}

// dither: the old digit gives way to the new one cell by cell, in an ordered-dither sweep from
// the top, with a band of square grain where they cross. Drawn on a transparent canvas over
// the digit, so it never paints a ground of its own over the glass.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

function DitherDigit(p) {
  const ref = useRef(null),
    cvs = useRef(null),
    prev = useRef(p.c);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (prev.current === p.c) return;
    const old = prev.current;
    prev.current = p.c;
    const r = el.getBoundingClientRect();
    if (!r.width) return;
    const cs = getComputedStyle(el),
      d = Math.min(2, window.devicePixelRatio || 1),
      W = Math.ceil(r.width * d),
      H = Math.ceil(r.height * d);
    const font = `${cs.fontStyle} ${cs.fontWeight} ${parseFloat(cs.fontSize) * d}px ${cs.fontFamily}`;
    function glyph(t) {
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const g = c.getContext('2d');
      g.font = font;
      g.fillStyle = cs.color;
      g.textAlign = 'center';
      g.textBaseline = 'alphabetic';
      const m = g.measureText(t);
      const asc = m.fontBoundingBoxAscent || parseFloat(cs.fontSize) * d * 0.8,
        desc = m.fontBoundingBoxDescent || parseFloat(cs.fontSize) * d * 0.2;
      g.fillText(t, W / 2, (H - (asc + desc)) / 2 + asc);
      return c;
    }
    const A = glyph(old),
      B = glyph(p.c);
    const cv = cvs.current;
    cv.width = W;
    cv.height = H;
    cv.style.display = 'block';
    el.style.color = 'transparent';
    const g = cv.getContext('2d');
    const s = Math.max(3, Math.round(parseFloat(cs.fontSize) * d * 0.05));
    const cols = Math.ceil(W / s);
    const rows = Math.ceil(H / s);
    const t0 = performance.now();
    let id = 0;
    function frame() {
      const t = Math.min(1, (performance.now() - t0) / p.ms),
        e = t * t * (3 - 2 * t);
      g.clearRect(0, 0, W, H);
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < cols; i++) {
          const ph = 0.5 * (BAYER[(i & 3) + (j & 3) * 4] / 16) + 0.5 * (j / rows),
            k = e * 1.3 - ph * 1.0;
          const x = i * s,
            y = j * s;
          if (k > 0.15) g.drawImage(B, x, y, s, s, x, y, s, s);
          else if (k < -0.15) g.drawImage(A, x, y, s, s, x, y, s, s);
          else {
            g.drawImage(k > 0 ? B : A, x, y, s, s, x, y, s, s);
            g.fillStyle = cs.color;
            const q = s * (0.35 + 0.65 * (1 - Math.abs(k) / 0.15));
            if (((i * 7 + j * 13) & 3) === 0) g.fillRect(x + (s - q) / 2, y + (s - q) / 2, q * 0.6, q * 0.6);
          }
        }
      if (t < 1) id = requestAnimationFrame(frame);
      else done();
    }
    function done() {
      cancelAnimationFrame(id);
      el.style.color = '';
      cv.style.display = 'none';
    }
    frame(); // first frame now, so the digit is never blank for a frame
    return done;
  }, [p.c]);
  return h(
    'span',
    { className: 'dgd' },
    h('span', { ref, className: 'dg' }, p.c),
    h('canvas', { ref: cvs, className: 'dgc', 'aria-hidden': true, style: { display: 'none' } }),
  );
}

// scramble: the digit shuffles through other digits and grain, then settles
const SCR = '0123456789#%=+*';

function ScrDigit(p) {
  const ref = useRef(null),
    prev = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (prev.current === null || prev.current === p.c) {
      prev.current = p.c;
      el.textContent = p.c;
      return;
    }
    prev.current = p.c;

    // a slot reel: fast shuffle through grain, slowing, then the last few digits count into place
    const target = +p.c;

    const n = 9;
    const seq = [];
    let w = 0;
    const waits = [];
    let id = 0;
    let k = 0;
    for (var q = 0; q < n; q++)
      seq.push(q < n - 3 ? SCR[(Math.random() * SCR.length) | 0] : String((target - (n - 1 - q) + 10) % 10));
    seq.push(p.c);
    for (q = 0; q <= n; q++) {
      waits.push(1 + q * q * 0.18);
      w += waits[q];
    }
    const unit = p.ms / w;
    el.classList.add('scr');
    function next() {
      if (k > n) {
        el.textContent = p.c;
        el.classList.remove('scr');
        return;
      }
      el.textContent = seq[k];
      el.style.opacity = k < n - 3 ? 0.55 + 0.45 * (k / n) : 1;
      id = setTimeout(next, unit * waits[k++]);
    }
    next();
    return () => {
      clearTimeout(id);
      el.textContent = p.c;
      el.style.opacity = '';
      el.classList.remove('scr');
    };
  }, [p.c]);
  return h('span', { ref, className: 'dg' });
}

// dissolve: the old digit breaks up into the background's characters, which scatter and fade,
// while the new digit comes in under them
function DzDigit(p) {
  const ref = useRef(null),
    prev = useRef(p.c);
  useLayoutEffect(() => {
    if (prev.current === p.c) return;
    const old = prev.current,
      el = ref.current;
    prev.current = p.c;
    if (!el) return;
    const cs = getComputedStyle(el),
      r = el.getBoundingClientRect();
    background.dissolve(r, old, cs);
  }, [p.c]);
  return h('span', { ref, key: p.c, className: 'dg dz' }, p.c);
}

// split-flap: the top half of the old digit falls, and the bottom half of the new one lands
function FlapDigit(p) {
  const prev = useRef(p.c),
    st = useState(null),
    anim = st[0],
    setAnim = st[1];
  useLayoutEffect(() => {
    if (prev.current === p.c) return;
    const old = prev.current;
    prev.current = p.c;
    setAnim({ from: old, to: p.c, id: Math.random() });
  }, [p.c]);
  useEffect(() => {
    if (!anim) return;
    const t = setTimeout(() => {
      setAnim(null);
    }, p.ms + 60);
    return () => {
      clearTimeout(t);
    };
  }, [anim]);
  if (!anim || anim.to !== p.c) return h('span', { className: 'flap' }, h('span', { className: 'dg' }, p.c));
  return h(
    'span',
    { className: 'flap go', key: anim.id, style: { '--fd': `${p.ms}ms` } },
    h('span', { className: 'dg fl top' }, anim.to),
    h('span', { className: 'dg fl bot' }, anim.from),
    h('span', { className: 'dg fl top a' }, anim.from),
    h('span', { className: 'dg fl bot b' }, anim.to),
  );
}

export { DitherDigits };
