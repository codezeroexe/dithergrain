import { G, SQ, SQS, makeCanvas } from '../glyphs.js';
import { smooth, hash, sat, noise } from '../math.js';

const MARIA = [
  [-0.35, -0.38, 0.3, 0.24],
  [-0.1, -0.05, 0.22, 0.2],
  [0.25, -0.3, 0.2, 0.16],
  [0.4, 0.05, 0.16, 0.2],
  [-0.55, 0.15, 0.22, 0.32],
  [0.1, 0.35, 0.18, 0.14],
  [0.5, -0.45, 0.1, 0.1],
];
const CRAT = [
  [0.05, 0.62, 0.09, 1],
  [-0.3, 0.5, 0.06, 0],
  [0.6, 0.35, 0.05, 0],
  [-0.65, -0.2, 0.05, 0],
  [0.3, 0.7, 0.04, 0],
  [-0.15, -0.7, 0.05, 0],
  [0.7, -0.15, 0.04, 0],
  [-0.45, 0.7, 0.04, 0],
  [0.15, -0.55, 0.04, 0],
];
function moonAlb(x, y) {
  let a = 1,
    i,
    d;
  for (i = 0; i < MARIA.length; i++) {
    const M = MARIA[i];
    d = Math.pow((x - M[0]) / M[2], 2) + Math.pow((y - M[1]) / M[3], 2);
    if (d < 1) a -= 0.45 * (1 - d * d);
  }
  for (i = 0; i < CRAT.length; i++) {
    const C = CRAT[i];
    d = Math.hypot(x - C[0], y - C[1]) / C[2];
    if (d < 0.75) a -= 0.25;
    else if (d < 1.05) a += 0.35;
    else if (C[3] && d < 4) {
      if (Math.abs(Math.sin(Math.atan2(y - C[1], x - C[0]) * 7)) > 0.93) a += 0.25 * (1 - d / 4);
    }
  }
  a += 0.08 * Math.sin(x * 23 + y * 7) * Math.sin(y * 19 - x * 5);
  return Math.max(0.2, Math.min(1.25, a));
}
// ---- Dithergrain ball: the system's own picture, a lit ball on a field of dots ------------
// Ordered dither (4 x 4 Bayer) in square grains, like the cover. The light moves slowly round the
// ball, so its shading and its shadow turn; a press makes it hop.

// ---- Dithergrain ball: the system's own picture, a lit ball on a field of dots ------------
// Ordered dither (4 x 4 Bayer) in square grains, like the cover. The light moves slowly round the
// ball, so its shading and its shadow turn; a press makes it hop.
export default function (F) {
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  let hop = 0,
    hv = 0,
    drop = 0,
    spinA = 0;
  function geo() {
    const k = Math.min(F.W, F.H),
      R = k * 0.2,
      cx = F.W * F.focusX(),
      floorY = F.H * 0.5 + R * 0.95;
    return { R, cx, floorY };
  }
  return {
    prep() {
      drop = 1;
      hop = 0;
      hv = 0;
    },
    press() {
      if (hop < 2) hv = -Math.sqrt(2 * 2400 * geo().R * 0.9) / geo().R;
    },
    step(dt, t) {
      const g0 = geo();
      let R = g0.R;
      const fcell = F.c / 2;
      const ent = F.ent;
      // a hop: up, then gravity, a couple of smaller bounces, at rest
      const gacc = 2400 / R;
      if (drop > 0 && ent < 1) {
        hop = (1 - smooth(0, 0.55, ent)) * 5 * 1;
        if (ent >= 0.55) {
          drop = 0;
          hv = -1.6;
          hop = 0.001;
        }
      } else if (hop > 0 || hv < 0) {
        hv += gacc * dt * 0.5;
        hop -= hv * dt;
        if (hop <= 0) {
          hop = 0;
          hv = hv > 0.6 ? -hv * 0.45 : 0;
        }
      }
      let cy = g0.floorY - R - hop * R * 0.9;

      // the light circles slowly, a little above
      const la = t * 0.1;

      let L = [-0.62 + 0.38 * Math.cos(la), -0.55 + 0.2 * Math.sin(la * 1.3), -0.55];
      const ll = Math.sqrt(L[0] * L[0] + L[1] * L[1] + L[2] * L[2]);
      L[0] /= ll;
      L[1] /= ll;
      L[2] /= ll;
      spinA += dt * 0.25;
      const dither = (fi, fj, v) => v * 16 > BAYER[(fj & 3) * 4 + (fi & 3)] + 0.5;
      // 2.9: ball scenes. Drawn in fine cells, 1-bit Bayer; placed on the side away from the text
      const mode = F.opt.ball;
      if (mode === 'horizon' || mode === 'cradle' || mode === 'moon' || mode === 'lantern') {
        const gw = F.fc,
          gh = F.fr,
          fx = F.focusX(),
          mid = F.opt.align === 'center',
          T = t * 1000,
          on = F.seg(0.05, 0.5);
        const px = (x, y) => {
          F.fput(x | 0, y | 0, 1, 1, 1, SQ);
        };
        const thr = (x, y) => (BAYER[((y | 0) & 3) * 4 + ((x | 0) & 3)] + 0.5) / 16 / Math.max(0.05, on);
        const sph = (nx, ny, L) => {
          const r2 = nx * nx + ny * ny;
          if (r2 > 1) return -1;
          const z = Math.sqrt(1 - r2);
          return Math.max(0, nx * L[0] + ny * L[1] + z * L[2]);
        };
        const nrm = (a) => {
          const n = Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]);
          return [a[0] / n, a[1] / n, a[2] / n];
        };
        const Lb = nrm([-0.6 + 0.35 * Math.cos(T * 0.0004), -0.55 + 0.2 * Math.sin(T * 0.00052), 0.8]);
        let x, y;
        for (y = 0; y < gh; y += 1)
          for (x = 0; x < gw; x += 1) if (hash(x, y) < 0.0018) F.fput(x, y, 0.5, 0.5, 0.5, SQ);
        if (mode === 'horizon') {
          let R = Math.min(gw * 0.22, gh * 0.42);
          const cx = gw * fx;
          let hz = gh * 0.66;
          const rise = 0.5 + 0.5 * Math.sin(T * 0.00012);
          let cy = hz + R * 0.15 - rise * R * 0.55;
          let L = nrm([Math.cos(T * 0.00025) * 0.5, -0.8, 0.45]);
          for (y = 0; y < hz; y++)
            for (x = (cx - R - 1) | 0; x < cx + R + 1; x++) {
              let v = sph((x - cx) / R, (y - cy) / R, L);
              if (v < 0) continue;
              let band = Math.floor((y - cy + R) / (R * 0.11)) % 2 === 0 && y > cy + R * 0.25 ? 0.35 : 0;
              if ((0.04 + 0.96 * v) * (1 - band) > thr(x, y)) px(x, y);
            }
          for (y = (hz * 0.86) | 0; y < hz; y += 4) for (x = 0; x < gw; x++) if (0.22 > thr(x, y)) px(x, y);
          for (x = 0; x < gw; x++) px(x, hz);
          for (y = (hz | 0) + 1; y < gh; y++) {
            let k = (y - hz) / (gh - hz);
            const wob = Math.sin(y * 0.9 + T * 0.004) * (2 + k * 6);
            const my = 2 * hz - y;
            for (x = (cx - R * 1.3) | 0; x < cx + R * 1.3; x++) {
              const v2 = sph((x + wob - cx) / R, (my - cy) / R, L);
              let val = v2 >= 0 ? (0.04 + 0.96 * v2) * 0.55 * (1 - k * 0.7) : 0;
              if (((y - hz) | 0) % Math.max(2, (3 + k * 5) | 0) === 0) val *= 0.25;
              if (val > thr(x, y)) px(x, y);
            }
          }
          return;
        }
        if (mode === 'moon') {
          let Rm = Math.min(gh * 0.3, gw * 0.22);
          const mx = gw * fx;
          const mcy = mid ? gh * 0.78 : gh * 0.47;
          if (mid) Rm *= 0.55;
          const now = Date.now(),
            p = (((now - Date.UTC(2000, 0, 6, 18, 14)) / 86400000) % 29.530588) / 29.530588,
            ang = p * Math.PI * 2,
            Lm = nrm([Math.sin(ang), -0.1, -Math.cos(ang)]);
          for (y = (mcy - Rm) | 0; y < mcy + Rm; y++)
            for (x = (mx - Rm) | 0; x < mx + Rm; x++) {
              const nx = (x - mx) / Rm,
                ny = (y - mcy) / Rm,
                r2 = nx * nx + ny * ny;
              if (r2 > 1) continue;
              const z = Math.sqrt(1 - r2),
                lv = Math.max(0, nx * Lm[0] + ny * Lm[1] + z * Lm[2]);
              if (lv * moonAlb(nx, ny) + 0.02 > thr(x, y)) px(x, y);
              else F.fput(x, y, 0, 0, 0, 0);
            }
          return;
        }
        if (mode === 'cradle') {
          const sc = mid ? 0.6 : 1,
            top = mid ? gh * 0.58 : gh * 0.2,
            len = gh * 0.26 * sc,
            Rc = gh * 0.04 * sc,
            floor = top + len + Rc * 2.2,
            sp = Rc * 2.02,
            n = 5,
            base = gw * fx - ((n - 1) * sp) / 2,
            sw = Math.sin(T * 0.0028),
            A = 0.45;
          for (x = (base - sp * 1.4) | 0; x < base + (n - 1) * sp + sp * 1.4; x++) {
            px(x, top);
            px(x, top + 1);
          }
          [base - sp * 1.4, base + (n - 1) * sp + sp * 1.4].forEach((fx2) => {
            for (let yy = top | 0; yy < floor; yy++) if (yy % 3) px(fx2, yy);
          });
          for (x = (base - sp * 1.8) | 0; x < base + (n - 1) * sp + sp * 1.8; x++) px(x, floor);
          for (let b = 0; b < n; b++) {
            const an = b === 0 && sw < 0 ? sw * A : b === n - 1 && sw > 0 ? sw * A : 0,
              ax = base + b * sp,
              bx = ax + Math.sin(an) * len,
              by = top + Math.cos(an) * len;
            [-Rc * 1.5, Rc * 1.5].forEach((side) => {
              for (let q = 0; q < 1; q += 0.6 / len)
                if (((q * len) | 0) % 2) px(ax + side * (1 - q) + (bx - ax) * q, top + (by - Rc * 0.8 - top) * q);
            });
            for (let yy = -Rc; yy < Rc; yy++)
              for (let xx = -Rc; xx < Rc; xx++) {
                const vv = sph(xx / Rc, yy / Rc, Lb);
                if (vv < 0) continue;
                if (0.03 + 0.97 * vv > thr(bx + xx, by + yy)) px(bx + xx, by + yy);
                else F.fput((bx + xx) | 0, (by + yy) | 0, 0, 0, 0, 0);
                const ry = 2 * floor - (by + yy);
                if (ry < gh && (0.03 + 0.97 * vv) * 0.3 > thr(bx + xx, ry)) px(bx + xx, ry);
              }
          }
          return;
        }
        if (mode === 'lantern') {
          const word = 'dithergrain',
            key = `${gw}x${gh}${mid}`;
          if (!F._lw || F._lw.key !== key) {
            const ww = Math.round(gw * (mid ? 0.5 : 0.34)),
              wh = Math.round(gh * (mid ? 0.17 : 0.3)),
              o = makeCanvas(ww, wh);
            const og = o.getContext('2d');
            og.fillStyle = '#fff';
            let fs = wh * 0.8;
            og.font = `400 ${fs}px "Geist Serif", Georgia, serif`;
            while (og.measureText(word).width > ww * 0.98) {
              fs *= 0.96;
              og.font = `400 ${fs}px "Geist Serif", Georgia, serif`;
            }
            og.fillText(word, (ww - og.measureText(word).width) / 2, wh * 0.85);
            const dd = og.getImageData(0, 0, ww, wh).data,
              m = new Uint8Array(ww * wh),
              hg = new Float32Array(ww);
            for (let kk = 0; kk < ww * wh; kk++) m[kk] = dd[kk * 4] > 110;
            for (let cx2 = 0; cx2 < ww; cx2++)
              for (let cy2 = 0; cy2 < wh; cy2++)
                if (m[cy2 * ww + cx2]) {
                  hg[cx2] = wh * 0.85 - cy2;
                  break;
                }
            F._lw = { key, m, hg, w: ww, h: wh };
          }
          const W2 = F._lw,
            ox = Math.round(gw * fx - W2.w / 2),
            oy = Math.round(mid ? gh * 0.68 : gh * 0.36),
            baseY = oy + W2.h * 0.85;
          const a2 = T * 0.0005,
            bx2 = gw * fx + Math.cos(a2) * W2.w * 0.62,
            dep = Math.sin(a2),
            by2 = baseY - W2.h * 1.05 + dep * W2.h * 0.15,
            Rl = W2.h * (0.16 + 0.05 * dep),
            front = dep > 0;
          for (y = 0; y < W2.h; y++)
            for (x = 0; x < W2.w; x++) {
              if (!W2.m[y * W2.w + x]) continue;
              const X = ox + x,
                Y = oy + y,
                dist = Math.hypot(X - bx2, Y - by2) / W2.w,
                lv2 = Math.max(0.28, 1.15 - dist * 1.6) * (front ? 1 : 0.7);
              if (lv2 > thr(X, Y)) px(X, Y);
            }
          for (y = (baseY + 1) | 0; y < Math.min(gh, baseY + W2.h * 1.2); y++) {
            const d = y - baseY;
            for (x = (ox - W2.w * 0.3) | 0; x < ox + W2.w * 1.3; x++) {
              const sx = bx2 + (x - bx2) / (1 + d * 0.02 * (front ? 1 : -0.6)),
                col = W2.hg[(sx - ox) | 0] || 0,
                sh = col > 0 && col * 0.7 > d * (front ? 1.4 : 2.4);
              const lf =
                Math.max(0, 1 - Math.hypot(x - bx2, d * 2.5) / (W2.w * 0.7)) * 0.5 * (1 - d / (W2.h * 1.2)) +
                ((d | 0) % 6 === 0 ? 0.1 : 0);
              if (!sh && lf > thr(x, y)) px(x, y);
            }
          }
          for (y = -Rl; y < Rl; y++)
            for (x = -Rl; x < Rl; x++) {
              const r2b = (x * x + y * y) / (Rl * Rl);
              if (r2b >= 1) continue;
              const X2 = (bx2 + x) | 0,
                Y2 = (by2 + y) | 0;
              if (!front && Y2 >= oy && Y2 < oy + W2.h && W2.m[(Y2 - oy) * W2.w + (X2 - ox)]) continue;
              if (0.55 + 0.45 * Math.sqrt(1 - r2b) > thr(X2, Y2)) px(X2, Y2);
              else F.fput(X2, Y2, 0, 0, 0, 0);
            }
          return;
        }
      }
      // backdrop: a sparse grid of dots, every fourth fine cell; the floor recedes in rows
      const gridOn = F.seg(0, 0.5);
      for (let fj = 0; fj < F.fr; fj += 4) {
        let y = fj * fcell;
        if (y > g0.floorY - R * 0.15) break;
        for (let fi = (fj / 4) % 2 ? 2 : 0; fi < F.fc; fi += 8) {
          if (hash(fi, fj) > gridOn) continue;
          F.fput(fi, fj, 0.32, 0.32, 0.32, SQS);
        }
      }
      let hz = g0.floorY - R * 0.15;
      for (let row = 0; row < 40; row++) {
        const y2 = hz + R * 0.07 * row * (1 + row * 0.12);
        if (y2 > F.H) break;
        const spacing = 4 + row * 0.5,
          fj2 = Math.round(y2 / fcell);
        if (row / 40 > gridOn * 1.4) break;
        for (let x = ((row % 2) * spacing * fcell) / 2; x < F.W; x += spacing * fcell) {
          const fi2 = Math.round(x / fcell);
          // shadow: an ellipse on the floor, away from the light, softer when the ball is up
          const shx = g0.cx - L[0] * R * 1.1,
            shy = g0.floorY + R * 0.05,
            srx = R * (1.05 + hop * 0.2),
            sry = R * 0.22 * (1 + hop * 0.2);
          const ex = (x - shx) / srx,
            ey = (y2 - shy) / sry,
            e2 = ex * ex + ey * ey;
          const keep = e2 > 1 ? 1 : sat((e2 - 0.35) / 0.65 + hop * 0.25);
          if (hash(fi2, fj2) > keep) continue;
          const fb = 0.28 + 0.4 * Math.min(1, row / 10);
          F.fput(fi2, fj2, fb, fb, fb, row > 3 ? SQ : SQS);
        }
      }

      // 2.8: ASCII globe. The ball in coarse character cells: shading picks the glyph, bands spin round it
      if (F.opt.ball === 'globe') {
        const RAMPG = ' .:-=+*#%@',
          cc = F.c,
          rc = R / cc,
          gcx = g0.cx / cc,
          gcy = cy / cc,
          onG = F.seg(0.05, 0.4);
        for (let jj = Math.floor(gcy - rc - 1); jj <= gcy + rc + 1; jj++)
          for (let ii = Math.floor(gcx - rc - 1); ii <= gcx + rc + 1; ii++) {
            const gx = (ii + 0.5 - gcx) / rc,
              gy = (jj + 0.5 - gcy) / rc,
              g2 = gx * gx + gy * gy;
            // clear the fine layer under the globe so only characters show
            for (let q = 0; q < 4; q++) F.fput(ii * 2 + (q & 1), jj * 2 + (q >> 1), 0, 0, 0, 0);
            if (g2 > 1) continue;
            const gz = -Math.sqrt(1 - g2),
              lm = Math.max(0, gx * L[0] + gy * L[1] + gz * L[2]);
            const glon = Math.atan2(gx, -gz) + spinA * 2.4;
            let band = Math.sin(glon * 6) * Math.cos(gy * 3) > 0.3 ? 0.15 : 0;
            const gv = Math.min(0.999, (0.03 + 0.97 * lm + band) * onG);
            let k = Math.floor(gv * 10);
            if (k <= 0) {
              F.put(ii, jj, 0, 0, 0, 0);
              continue;
            }
            const br = 0.45 + 0.55 * gv;
            F.put(ii, jj, br, br, br, G[RAMPG[k]]);
          }
        return;
      }
      // the ball
      const rr = R / fcell,
        cfx = g0.cx / fcell,
        cfy = cy / fcell,
        ballOn = F.seg(0.05, 0.4);
      for (let j = Math.floor(-rr - 1); j <= rr + 1; j++)
        for (let i = Math.floor(-rr - 1); i <= rr + 1; i++) {
          const fi3 = Math.round(cfx + i),
            fj3 = Math.round(cfy + j),
            dx = (fi3 + 0.5 - cfx) / rr,
            dy = (fj3 + 0.5 - cfy) / rr,
            d2 = dx * dx + dy * dy;
          if (d2 > 1) continue;
          const nz = -Math.sqrt(1 - d2),
            lam = Math.max(0, dx * L[0] + dy * L[1] + nz * L[2]);
          const lon = Math.atan2(dx, -nz) + spinA,
            grain = 0.06 * noise(lon * 3, dy * 6, 1.7);
          let v = 0.02 + 0.98 * Math.pow(lam, 1.15) + grain;
          v += 0.05 * Math.pow(1 - Math.abs(nz), 3) * (dy > 0 ? 1 : 0.3); // floor bounce light on the lower rim
          if (ballOn < 1) v *= ballOn;
          if (dither(fi3, fj3, sat(v))) F.fput(fi3, fj3, 1, 1, 1, SQ);
          else F.fput(fi3, fj3, 0, 0, 0, 0);
        }
    },
  };
}
