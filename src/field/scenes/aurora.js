import { G } from '../glyphs.js';
import { noise, smooth, fbm, sat, mixc, hash, clamp } from '../math.js';

// ---- Aurora: curtains over a mountain lake ----------------------------------------------
export default function (F) {
  let stars = [];
  let ridge = [];
  let shore = 0;
  const surges = [];
  function build() {
    stars = [];
    for (var i = 0; i < (F.W * F.H) / 4200; i++)
      stars.push([Math.random(), Math.random() * 0.75, Math.pow(Math.random(), 3)]);
    ridge = [];
    shore = F.rows * 0.8;
    for (i = 0; i < F.cols; i++) {
      const u = i / F.cols;
      ridge.push(
        shore -
          F.rows *
            (0.06 +
              0.13 * Math.pow(Math.max(0, 0.5 + 0.5 * noise(u * 3.3, 0.4) + 0.4 * noise(u * 8, 2.1)), 1.6) +
              0.015 * noise(u * 30, 5)),
      );
    }
  }
  build();
  let buf = null;
  return {
    resize: build,
    press(x) {
      surges.push({ x: x / F.c, t: 0, dir: Math.random() < 0.5 ? -1 : 1 });
    },
    step(dt, t) {
      const cols = F.cols,
        rows = F.rows,
        U = F.c / 12,
        amt = 1.0 + F.opt.density * 1.6,
        ent = F.ent;
      if (!buf || buf.length !== cols * rows * 3) buf = new Float32Array(cols * rows * 3);
      buf.fill(0);
      const son = F.seg(0, 0.3);
      for (let s = 0; s < stars.length; s++) {
        const st = stars[s],
          fi = (st[0] * F.fc) | 0,
          fj = (st[1] * F.fr) | 0;
        if (fj / 2 >= ridge[fi >> 1]) continue;
        const sb = (0.08 + 0.5 * st[2]) * son * (0.85 + 0.15 * noise(s, t * 2));
        F.fadd(fi, fj, sb, sb, sb * 1.1, st[2] > 0.6 ? G['+'] : G['.']);
      }
      for (let q = surges.length - 1; q >= 0; q--) {
        surges[q].t += dt;
        if (surges[q].t > 4) surges.splice(q, 1);
      }
      // two curtains: a lower hem that folds and travels, rays rising from it
      for (let cN = 0; cN < 2; cN++) {
        const unf = ent < 1 ? smooth(0.15 + cN * 0.15, 0.9, ent) : 1;
        for (let i = 0; i < cols; i++) {
          const u = i / cols;
          if (u > unf * 1.15) continue;
          const x = i * 0.012 * U;
          const hem =
            rows * (0.4 + cN * 0.1) +
            rows * 0.3 * fbm(x * 0.9 + cN * 4 + t * 0.03, cN * 3, t * 0.06, 3) +
            rows * 0.035 * Math.sin(x * 6 - t * 0.7 + cN);
          let I =
            Math.pow(sat(0.45 + 1.8 * fbm(x * 1.1 - t * 0.08, cN * 7 + 2, t * 0.1, 3)), 1.4) * amt * (cN ? 0.65 : 1);
          I *= 0.6 + 0.4 * Math.sin(x * 16 - t * 1.6 + 2 * noise(x * 3, t * 0.2)); // folds running along
          for (let sg = 0; sg < surges.length; sg++) {
            const sp = surges[sg],
              at = sp.x + sp.dir * sp.t * 40,
              dd = (i - at) / 8;
            I += Math.exp(-dd * dd) * 1.2 * (1 - sp.t / 4);
          }
          const ray = 0.45 + 0.55 * Math.pow(0.5 + 0.5 * noise(i * 0.45 * U + t * 0.25, cN * 9, t * 0.6), 2);
          const len = rows * (0.22 + 0.12 * ray);
          const top = Math.max(0, Math.floor(hem - len));
          for (let j = top; j <= hem + 1 && j < rows; j++) {
            const hgt = (hem - j) / len; // 0 at the hem, 1 at the top of the ray
            let a = hgt < 0 ? Math.exp(-(hgt * len) * (hgt * len) * 2.5) : Math.exp(-hgt * 2.4) * (1 - hgt * 0.3);
            a *= I * ray;
            if (a < 0.02) continue;
            const col =
              hgt < 0.12 && I > 0.9
                ? mixc([0.45, 1.15, 0.55], [0.9, 0.4, 0.7], 0.45 * sat((I - 0.9) * 1.2) * (1 - hgt / 0.12))
                : hgt < 0.55
                  ? mixc([0.45, 1.15, 0.55], [0.12, 0.85, 0.45], hgt / 0.55)
                  : mixc([0.12, 0.85, 0.45], [0.55, 0.15, 0.6], sat((hgt - 0.55) / 0.4));
            a *= 2.6;
            const o = (j * cols + i) * 3;
            buf[o] += col[0] * a;
            buf[o + 1] += col[1] * a;
            buf[o + 2] += col[2] * a;
          }
        }
      }
      // sky, mountains with snow on their crests, the lake that mirrors it all
      for (let jj = 0; jj < rows; jj++)
        for (let ii = 0; ii < cols; ii++) {
          const rgv = ridge[ii];
          if (jj < rgv) {
            const o2 = (jj * cols + ii) * 3,
              r = buf[o2],
              g = buf[o2 + 1],
              b = buf[o2 + 2],
              lum = r + g + b;
            if (lum > 0.02) {
              const ach = lum > 0.25 ? G['|'] : lum > 0.1 ? G[':'] : G['.'],
                fx2 = ii * 2,
                fy2 = jj * 2;
              F.fadd(fx2, fy2, r, g, b, ach);
              F.fadd(fx2 + 1, fy2, r * 0.8, g * 0.8, b * 0.8, ach);
              F.fadd(fx2, fy2 + 1, r, g, b, ach);
              F.fadd(fx2 + 1, fy2 + 1, r * 0.8, g * 0.8, b * 0.8, ach);
            }
          } else if (jj < shore) {
            if (jj - rgv < 1.2) {
              const sn = 0.16 * son * (0.6 + 0.4 * noise(ii * 0.2, 3));
              F.add(ii, jj, sn * 0.85, sn * 0.95, sn, G['_']);
            } else {
              const mtn = 0.05 + 0.04 * fbm(ii * 0.15, jj * 0.25, 4, 3);
              if (hash(ii, jj) < 0.45)
                F.add(ii, jj, mtn * 0.7 * son, mtn * 0.8 * son, mtn * 1.1 * son, jj - rgv < 3 ? G[':'] : G['.']);
            }
          } else {
            // reflection: mirrored about the shore, broken by ripples, darker
            const my = Math.floor(ridge[ii] - (jj - shore) * 1.4 - 1),
              wob = Math.round(1.6 * noise(jj * 0.6, t * 0.9) + 0.8 * noise(jj * 1.9, t * 1.6));
            const mx = clamp(ii + wob, 0, cols - 1);
            if (my >= 0 && my < ridge[mx]) {
              const o3 = (my * cols + mx) * 3,
                k = 0.55 * (1 - ((jj - shore) / (rows - shore)) * 0.5);
              const rr = buf[o3] * k,
                gg = buf[o3 + 1] * k,
                bb = buf[o3 + 2] * k;
              if (rr + gg + bb > 0.03) F.add(ii, jj, rr, gg, bb, G['-']);
            }
            if (jj === Math.ceil(shore)) F.add(ii, jj, 0.05 * son, 0.06 * son, 0.07 * son, G['_']);
          }
        }
    },
  };
}
