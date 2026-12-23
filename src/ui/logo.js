import { createElement as h, useRef, useEffect } from 'react';
import { reduce } from '../lib/env.js';
import { CHROME, CHROME_WORD, HELIUM, HELIUM_WORD } from './logo-paths.js';

// width over height of each lockup, for laying out its box
export const LOGO_RATIO = { helium: 1123 / 256, chrome: 160 / 44 };

const path = (d, i) => h('path', { key: i, d });

export function LogoArt({ kind, lockup, w, h: tall }) {
  const box = { width: w, height: tall, fill: 'currentColor', 'aria-hidden': true };
  if (kind === 'helium')
    return h(
      'svg',
      { ...box, viewBox: lockup ? '0 0 1123 256' : '0 0 256 256' },
      path(HELIUM),
      lockup ? path(HELIUM_WORD, 'w') : null,
    );
  const holes = CHROME.filter((q) => q[1] === 'clear');
  const dot = CHROME.filter((q) => q[1] === '#ffffff');
  const petals = CHROME.filter((q) => !holes.includes(q) && !dot.includes(q));
  return h(
    'svg',
    { ...box, viewBox: lockup ? '0 0 160 44' : '0 0 43.06 43.06' },
    h(
      'mask',
      { id: 'dg-chm' },
      h('rect', { width: 44, height: 44, fill: '#fff' }),
      holes.map((q, i) => h('path', { key: i, d: q[0], fill: '#000' })),
    ),
    h(
      'g',
      { mask: 'url(#dg-chm)' },
      petals.map((q, i) => h('path', { key: i, d: q[0], fill: q[1] })),
    ),
    dot.map((q, i) => path(q[0], i)),
    lockup ? CHROME_WORD.map((d, i) => path(d, `w${i}`)) : null,
  );
}

// your own picture, in the background's characters: brightness picks the character
const CELL = 6;
const RAMP = ' .:-=+*#%@';

export function ImageMark({ src, w, h: tall }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current;
    const img = new Image();
    let live = true;
    Promise.all([
      img.decode ? ((img.src = src), img.decode()) : null,
      document.fonts?.load('600 12px "Geist Mono"'),
    ]).then(
      () => {
        if (!live) return;
        const cols = Math.ceil(w / CELL);
        const rows = Math.ceil(tall / CELL);
        const small = document.createElement('canvas');
        small.width = cols;
        small.height = rows;
        const sg = small.getContext('2d', { willReadFrequently: true });
        sg.imageSmoothingQuality = 'high';
        const k = Math.min(cols / img.naturalWidth, rows / img.naturalHeight);
        const [iw, ih] = [img.naturalWidth * k, img.naturalHeight * k];
        sg.drawImage(img, (cols - iw) / 2, (rows - ih) / 2, iw, ih);
        const px = sg.getImageData(0, 0, cols, rows).data;
        const d = Math.min(2, devicePixelRatio || 1);
        cv.width = w * d;
        cv.height = tall * d;
        const g = cv.getContext('2d');
        g.scale(d, d);
        g.font = `600 ${CELL * 1.05}px "Geist Mono", monospace`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillStyle = getComputedStyle(cv).color;
        for (let i = 0; i < cols * rows; i++) {
          const o = i * 4;
          const v = ((px[o] * 0.3 + px[o + 1] * 0.59 + px[o + 2] * 0.11) * px[o + 3]) / 65025;
          const ink = 1 - (1 - v) ** 1.6;
          if (ink < 0.06) continue;
          g.globalAlpha = 0.35 + 0.65 * ink;
          g.fillText(
            RAMP[Math.min(9, 1 + ((ink * 9) | 0))],
            ((i % cols) + 0.5) * CELL,
            (((i / cols) | 0) + 0.5) * CELL,
          );
        }
      },
      () => {},
    );
    return () => {
      live = false;
    };
  }, [src, w, tall]);
  return h('canvas', { ref, style: { width: w, height: tall, display: 'block' } });
}

// 2.8: the Dithergrain logo. A Bayer-dithered ball beside a Bayer-dithered serif wordmark; the word sweeps in
// from the left and the light circles the ball. Drawn on its own canvas in ink cells.
function DGLockup(p) {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    let raf = 0;
    const t0 = performance.now();
    let mask = null;
    let mw = 0;
    let mh = 0;
    const still = reduce.matches;
    function ink() {
      return getComputedStyle(c).color || '#ededed';
    }
    // the light moves slowly: 20 pictures a second are plenty once the word is in
    let drawn = 0;
    function draw(now) {
      if (now - t0 > 1600 && now - drawn < 50) {
        raf = requestAnimationFrame(draw);
        return;
      }
      drawn = now;
      const d = Math.min(2, devicePixelRatio || 1),
        W = Math.round(c.clientWidth * d),
        H = Math.round(c.clientHeight * d);
      if (!W || !H) {
        raf = requestAnimationFrame(draw);
        return;
      }
      if (c.width !== W || c.height !== H) {
        c.width = W;
        c.height = H;
        mask = null;
      }
      const g = c.getContext('2d'),
        cell = Math.max(2, Math.round(H / 70)),
        gw = Math.floor(W / cell),
        gh = Math.floor(H / cell);
      if (!mask || mw !== gw || mh !== gh) {
        const o = document.createElement('canvas');
        o.width = gw;
        o.height = gh;
        const og = o.getContext('2d');
        og.fillStyle = '#fff';
        og.textBaseline = 'middle';
        let fs = gh * 0.78;
        og.font = `400 ${fs}px "Geist Serif", Georgia, serif`;
        const avail = gw - Math.round(gh * 1.15);
        while (og.measureText('Dithergrain').width > avail && fs > 4) {
          fs *= 0.95;
          og.font = `400 ${fs}px "Geist Serif", Georgia, serif`;
        }
        og.fillText('Dithergrain', Math.round(gh * 1.15), gh / 2 + gh * 0.04);
        const dd = og.getImageData(0, 0, gw, gh).data;
        mask = new Float32Array(gw * gh);
        for (let k = 0; k < gw * gh; k++) mask[k] = dd[k * 4] / 255;
        mw = gw;
        mh = gh;
      }
      const t = still ? 4000 : now - t0,
        sweep = Math.min(gw * 1.2, (t / 1400) * gw * 1.2),
        la = t * 0.0004;
      const lx = -0.6 + 0.35 * Math.cos(la),
        ly = -0.5 + 0.2 * Math.sin(la * 1.3),
        lz = 0.8,
        ln = Math.hypot(lx, ly, lz);
      const R = gh * 0.42,
        cx = gh * 0.5,
        cy = gh / 2;
      g.clearRect(0, 0, W, H);
      g.fillStyle = ink();
      for (let y = 0; y < gh; y++)
        for (let x = 0; x < gw; x++) {
          let v = 0;
          const dx = (x + 0.5 - cx) / R;
          const dy = (y + 0.5 - cy) / R;
          const r2 = dx * dx + dy * dy;
          if (r2 <= 1) {
            const z = Math.sqrt(1 - r2);
            v = 0.04 + 0.96 * Math.max(0, (dx * lx + dy * ly + z * lz) / ln);
          } else {
            const m = mask[y * gw + x];
            if (m) v = m * Math.max(0.3, 1 - Math.max(0, x - sweep) / 30);
          }
          if (v * 16 > B[(y & 3) * 4 + (x & 3)] + 0.5) g.fillRect(x * cell, y * cell, cell, cell);
        }
      if (!still) raf = requestAnimationFrame(draw);
    }
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
    };
  }, []);
  return h('canvas', {
    ref,
    className: 'dglock',
    role: 'img',
    'aria-label': 'Dithergrain',
    style: { width: p.w, height: p.h },
  });
}

export { DGLockup };
