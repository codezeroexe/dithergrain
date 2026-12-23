import { G } from '../glyphs.js';
import { fbm, hash, noise, sat } from '../math.js';

// ---- Tide: a moonlit sea, its swell running in to break at your feet ----------------
export default function (F) {
  const spray = [];
  let stars = [];
  function build() {
    stars = [];
    for (let i = 0; i < (F.W * F.H) / 9000; i++) stars.push([Math.random(), Math.random() * 0.4, Math.random()]);
  }
  build();
  const WAVES = [
    [0.9, 0.08, 1.0],
    [1.7, -0.25, 0.55],
    [2.9, 0.4, 0.3],
    [4.6, -0.1, 0.18],
    [7.3, 0.6, 0.1],
  ];
  // Along a row each wave train is a plain sine, so it is turned step by step instead of looked up
  // per cell. w: [cos, sin, cos of a step, sin of a step, across, in depth, height]
  const trains = WAVES.map(() => new Float64Array(7));
  function startRow(X, dX, Z, t, amp) {
    WAVES.forEach(([k, dir, a], n) => {
      const w = trains[n];
      const across = Math.sin(dir) * k;
      const away = Math.cos(dir) * k;
      const ph = across * X + away * Z - Math.sqrt(9.8 * k) * t * 0.5 + n * 1.7;
      w[0] = Math.cos(ph);
      w[1] = Math.sin(ph);
      w[2] = Math.cos(across * dX);
      w[3] = Math.sin(across * dX);
      w[4] = across;
      w[5] = away;
      w[6] = a * amp;
    });
  }
  return {
    resize: build,
    press(x, y) {
      for (let n = 0; n < 40; n++)
        spray.push({
          x,
          y,
          vx: (Math.random() - 0.5) * 160,
          vy: -80 - Math.random() * 160,
          life: 0.8 + Math.random() * 0.6,
          t: 0,
        });
    },
    step(dt, t) {
      const cols = F.cols,
        rows = F.rows,
        amp = 0.45 + F.opt.density * 1.1;
      const rise = F.seg(0, 0.8),
        hz = rows * (0.46 + (1 - rise) * 0.6);
      const moonX = F.W * F.focusX(),
        moonY = F.H * 0.2,
        mfx = (moonX / F.c) * 2,
        mfy = (moonY / F.c) * 2,
        mr = 6.5 * F.U * 2;
      // moon: a lit disc with a soft halo
      const mOn = F.seg(0.2, 0.7);
      for (let j = -mr * 3; j <= mr * 3; j++)
        for (let i = -mr * 3; i <= mr * 3; i++) {
          const d = Math.sqrt(i * i + j * j) / mr,
            fi = Math.round(mfx + i),
            fj = Math.round(mfy + j);
          if (d < 1) {
            const lim = 0.75 + 0.25 * Math.sqrt(1 - d * d),
              mare = 0.82 + 0.18 * fbm(i * 0.25, j * 0.25, 2, 3);
            F.fput(fi, fj, 1.1 * lim * mare * mOn, 1.08 * lim * mare * mOn, 1.0 * lim * mare * mOn);
          } else if (d < 3) {
            const hb = 0.08 * Math.pow((3 - d) / 2, 2.5) * mOn;
            if (hash(fi, fj) < 0.6) F.fadd(fi, fj, hb, hb, hb * 1.15, G['.']);
          }
        }
      for (let s = 0; s < stars.length; s++) {
        const st = stars[s],
          sxp = (st[0] * F.fc) | 0,
          syp = (st[1] * F.fr) | 0;
        if (syp / 2 < hz - 1) {
          const sb = (0.16 + 0.5 * st[2]) * (0.8 + 0.2 * noise(s, t * 2)) * F.seg(0.1, 0.5);
          F.fadd(sxp, syp, sb, sb, sb * 1.1, st[2] > 0.8 ? G['+'] : G['.']);
        }
      }
      // sea: each row below the horizon is farther or nearer; wave height, slope and the moon's glitter
      const hzi = Math.floor(hz);
      for (let jj = Math.max(0, hzi); jj < rows; jj++) {
        const depth = (jj + 0.5 - hz) / (rows - hz);
        if (depth <= 0) continue;
        const Z = (1 / (depth + 0.03)) * 1.2,
          near = depth;
        startRow(-0.5 * Z * 2.2, (Z * 2.2) / cols, Z, t, amp * (0.4 + near));
        const spread = 0.0026 + near * 0.017;
        for (let ii = 0; ii < cols; ii++) {
          let hh = 0;
          let sl = 0;
          for (const w of trains) {
            const c = w[0];
            const s = w[1];
            hh += w[6] * (s > 0 ? s * Math.sqrt(s) : s * 0.7);
            sl += c * w[6] * (w[4] * 0.6 + w[5]);
            w[0] = c * w[2] - s * w[3];
            w[1] = s * w[2] + c * w[3];
          }
          const dxm = (ii * F.c - moonX) / F.W,
            path = (dxm * dxm) / spread,
            face = sat(0.5 + sl * 1.4) ** 3,
            glit = path < 5 ? Math.exp(-path) * face * face * (0.6 + 0.4 * noise(ii * 0.9, jj * 0.9, t * 2.5)) : 0;
          const base = 0.13 + 0.16 * (1 - near) + 0.26 * sat(hh * 0.8 + 0.3) * (0.4 + near);
          const crest = sat((hh - 0.55 * amp * (0.4 + near)) * 3) ** 2 * near * 0.55;
          let r = base * 0.36 + glit * 1.1 + crest * 0.6,
            g = base * 0.7 + glit * 1.05 + crest * 0.7,
            b = base * 1.0 + glit * 0.9 + crest * 0.75;
          let ch = glit > 0.35 ? G['*'] : crest > 0.25 ? G['~'] : sl > 0.25 ? G['='] : G['-'];
          if (jj === hzi) {
            r += 0.12;
            g += 0.13;
            b += 0.16;
            ch = G['_'];
          }
          F.add(ii, jj, r * rise, g * rise, b * rise, ch);
        }
      }
      // the shore break: a line of foam that runs in, curls and spreads
      const period = 7 / (0.6 + amp * 0.4);
      for (let wv = 0; wv < 2; wv++) {
        const ph = (t / period + wv * 0.5) % 1,
          by = rows * (0.78 + ph * 0.24),
          str = Math.sin(Math.PI * Math.min(1, ph * 1.3)) * rise;
        if (str < 0.05) continue;
        for (let i2 = 0; i2 < cols; i2++) {
          const wob = by + 1.6 * noise(i2 * 0.09, wv * 7 + t * 0.3) + 0.6 * noise(i2 * 0.5, t * 1.5);
          const j0 = Math.floor(wob);
          for (let k = 0; k < 4; k++) {
            const fb = str * (k === 0 ? 0.95 : 0.5 - k * 0.12) * (0.6 + 0.4 * noise(i2 * 0.4, j0 * 0.4 + k, t * 1.8));
            if (fb > 0.05)
              F.add(i2, j0 + k, fb * 0.85, fb * 0.92, fb, k === 0 ? G['~'] : hash(i2, j0 + k) < 0.5 ? G['.'] : G[':']);
          }
          if (ph > 0.15 && ph < 0.6 && Math.random() < 0.004 * amp)
            spray.push({
              x: i2 * F.c,
              y: j0 * F.c,
              vx: (Math.random() - 0.5) * 40,
              vy: -60 - Math.random() * 90,
              life: 0.6 + Math.random() * 0.5,
              t: 0,
            });
        }
      }
      for (let p = spray.length - 1; p >= 0; p--) {
        const sp = spray[p];
        sp.t += dt;
        if (sp.t > sp.life) {
          spray.splice(p, 1);
          continue;
        }
        sp.vy += 260 * dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        const sb2 = 0.7 * (1 - sp.t / sp.life);
        F.fadd(((sp.x / F.c) * 2) | 0, ((sp.y / F.c) * 2) | 0, sb2 * 0.9, sb2 * 0.95, sb2, G['.']);
      }
      if (spray.length > 600) spray.splice(0, spray.length - 600);
    },
  };
}
