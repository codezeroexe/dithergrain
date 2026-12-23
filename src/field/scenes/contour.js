import { G } from '../glyphs.js';
import { fbm, smooth, sat, ramp, hash } from '../math.js';

// ---- Contour: a topographic map of slowly moving ground ---------------------------
export default function (F) {
  let Hc = null,
    cw = 0,
    chh = 0;
  const HYPS = [
    [0, [0.18, 0.42, 0.36]],
    [0.3, [0.4, 0.62, 0.36]],
    [0.5, [0.78, 0.74, 0.46]],
    [0.7, [0.75, 0.52, 0.34]],
    [0.88, [0.62, 0.48, 0.44]],
    [1, [1, 1, 1]],
  ];
  return {
    n: 0,
    step(dt, t) {
      const U = F.c / 12,
        cols = F.cols,
        rows = F.rows;
      cw = cols + 2;
      chh = rows + 2;
      const fresh = !Hc || Hc.length !== cw * chh;
      if (fresh) Hc = new Float32Array(cw * chh);
      const dr = t * 0.01;
      // the land changes slowly: a third of its rows is worked out each frame
      const all = fresh || F.ent < 1 || dt > 0.04;
      this.n++;
      for (let j = all ? 0 : this.n % 3; j < chh; j += all ? 1 : 3)
        for (let i = 0; i < cw; i++) {
          const x = (i - 1) * 0.018 * U + dr,
            y = (j - 1) * 0.026 * U;
          let e = fbm(x, y, t * 0.012, 5);
          e = e + 0.35 * Math.abs(fbm(x * 0.6 + 3, y * 0.6, t * 0.01, 3)); // ridges
          Hc[j * cw + i] = e;
        }
      const N = Math.round(9 + F.opt.density * 18),
        ent = F.ent;
      const fc = F.fc,
        fr = F.fr;
      // fine lines from the coarse height, interpolated
      for (let fj = 0; fj < fr; fj++) {
        const gy = fj / 2 + 0.75,
          y0 = Math.floor(gy),
          ty = gy - y0;
        for (let fi = 0; fi < fc; fi++) {
          const gx = fi / 2 + 0.75,
            x0 = Math.floor(gx),
            tx = gx - x0,
            o = y0 * cw + x0;
          if (y0 + 1 >= chh || x0 + 1 >= cw) continue;
          const a = Hc[o],
            b = Hc[o + 1],
            c = Hc[o + cw],
            d = Hc[o + cw + 1];
          const h = (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty;
          const hx = ((b - a) * (1 - ty) + (d - c) * ty) * 0.5,
            hy = ((c - a) * (1 - tx) + (d - b) * tx) * 0.5; // per fine cell
          const hn = (h + 0.75) * 0.75; // about 0..1
          const lev = hn * N,
            fl = lev - Math.floor(lev),
            dist = Math.min(fl, 1 - fl) / (Math.sqrt(hx * hx + hy * hy) * N + 1e-4);
          const idx = Math.round(lev),
            major = idx % 5 === 0;
          const reveal = ent < 1 ? smooth(0, 0.08, ent * 1.3 - sat(hn)) : 1;
          if (reveal <= 0) continue;
          const col = F.opt.color ? ramp(HYPS, sat(hn)) : [1, 1, 1];
          if (dist < (major ? 0.75 : 0.5)) {
            const ang = Math.atan2(hy, hx),
              q = (((ang / Math.PI) * 4 + 8.5) | 0) % 4; // gradient direction -> line runs across it
            const ch = q === 0 ? G['|'] : q === 1 ? G['/'] : q === 2 ? G['-'] : G['\\'];
            let lb = (major ? 1.7 : 0.85) * (1 - dist * 0.8) * reveal;
            if (ent < 1 && Math.abs(ent * 1.3 - sat(hn)) < 0.04) lb *= 2.2; // the pen
            F.fadd(fi, fj, lb * col[0], lb * col[1], lb * col[2], ch);
          } else {
            // hillshade between lines: light from the top left, dotted
            const sh = sat(-(hx + hy) * 14) * 0.6;
            if (sh > 0.15 && hash(fi, fj) < sh * 0.3) {
              const sb = 0.4 * sh * reveal;
              F.fadd(fi, fj, sb * col[0], sb * col[1], sb * col[2], G['.']);
            }
          }
        }
      }
    },
  };
}
