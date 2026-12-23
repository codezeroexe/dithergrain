import { G } from '../glyphs.js';
import { rng, fbm, smooth, noise, hash } from '../math.js';

// ---- Night: a dark sky turning slowly over a ridge ----------------------------
export default function (F) {
  let stars = [],
    meteors = [],
    band = null,
    nextMeteor = 3,
    ridge = [];
  const STAR_COL = [
    [0.75, 0.85, 1.25],
    [0.95, 0.97, 1.1],
    [1.1, 1.05, 0.95],
    [1.2, 0.98, 0.78],
    [1.25, 0.85, 0.65],
  ];
  function build() {
    const r = rng(7),
      area = F.W * F.H,
      n = Math.round((area / 2600) * (0.35 + F.opt.density * 1.3));
    stars = [];
    for (let i = 0; i < n; i++) {
      const m = Math.pow(r(), 3.2); // most stars are faint
      stars.push({
        x: r() * F.W * 1.3 - F.W * 0.15,
        y: r() * F.H * 1.3 - F.H * 0.15,
        m,
        c: STAR_COL[(r() * r() * 5) | 0],
        ph: r() * 100,
        sp: 0.6 + r() * 2.2,
      });
    }
    // the dust band: diagonal, stippled, with dark lanes
    band = new Float32Array(F.cols * F.rows);
    const ax = F.W * 0.1,
      ay = F.H * 1.05,
      bx = F.W * 0.95,
      by = -F.H * 0.1,
      lx = bx - ax,
      ly = by - ay,
      ll = Math.sqrt(lx * lx + ly * ly);
    for (let j = 0; j < F.rows; j++)
      for (let k = 0; k < F.cols; k++) {
        const x = k * F.c,
          y = j * F.c,
          d = ((x - ax) * ly - (y - ay) * lx) / ll,
          w = F.H * 0.16;
        const core = Math.exp(-(d * d) / (w * w)),
          lane = Math.max(0, fbm(k * 0.06 * (F.c / 12), j * 0.06 * (F.c / 12), 3.3, 4));
        band[j * F.cols + k] =
          core *
          (0.55 + 0.6 * fbm(k * 0.03 * (F.c / 12), j * 0.03 * (F.c / 12), 9.1, 4)) *
          (1 - smooth(0.05, 0.3, lane) * 0.85 * Math.exp(-(d * d) / (w * w * 0.15)));
      }
    ridge = [];
    for (let i2 = 0; i2 < F.cols; i2++) {
      const u = i2 / F.cols;
      ridge.push(
        F.rows *
          (0.9 -
            0.06 * (0.5 + 0.5 * noise(u * 3.1, 1.7)) -
            0.05 * Math.max(0, noise(u * 9, 4.2)) -
            0.012 * noise(u * 40, 2)),
      );
    }
  }
  function meteor(x, y, big) {
    const dir = x == null ? (Math.random() < 0.5 ? 1 : -1) : x < F.W / 2 ? 1 : -1;
    const ang = dir > 0 ? 0.35 + Math.random() * 0.35 : Math.PI - 0.35 - Math.random() * 0.35;
    meteors.push({
      x: x == null ? F.W * (0.15 + Math.random() * 0.7) : x,
      y: y == null ? F.H * (0.05 + Math.random() * 0.3) : y,
      a: ang,
      v: (700 + Math.random() * 500) * (big ? 1.2 : 1),
      life: 0.7 + Math.random() * 0.6 + (big ? 0.4 : 0),
      t: 0,
      b: big ? 1.6 : 1,
    });
    if (meteors.length > 6) meteors.shift();
  }
  build();
  return {
    resize: build,
    prep() {
      meteors = [];
    },
    press(x, y) {
      meteor(x, y, true);
    },
    step(dt, t) {
      const ent = F.ent,
        cx = F.W / 2,
        cy = F.H * 0.45,
        maxd = Math.sqrt(cx * cx + cy * cy);
      // the sky turns about a pole above the top left corner, very slowly
      const rot = t * 0.004,
        pc = Math.cos(rot),
        ps = Math.sin(rot),
        polx = -F.W * 0.3,
        poly = -F.H * 0.6;
      // band
      const bandOn = F.seg(0.25, 0.8);
      if (bandOn > 0)
        for (let j = 0; j < F.rows; j++)
          for (let i = 0; i < F.cols; i++) {
            if (j > ridge[i]) continue;
            const bv = band[j * F.cols + i] * bandOn;
            if (bv < 0.08) continue;
            if (hash(i, j) < bv * 0.7) {
              const tw = 0.85 + 0.15 * noise(i * 0.7, j * 0.7, t * 0.6);
              const wm = Math.max(0, bv - 0.5) * 2;
              F.add(
                i,
                j,
                (0.6 + 0.5 * wm) * bv * tw,
                (0.58 + 0.24 * wm) * bv * tw,
                (0.9 - 0.15 * wm) * bv * tw,
                bv > 0.7 ? G['+'] : bv > 0.45 ? G[':'] : G['.'],
              );
            }
          }
      // stars
      for (let s = 0; s < stars.length; s++) {
        const st = stars[s],
          rx = st.x - polx,
          ry = st.y - poly,
          x = polx + rx * pc - ry * ps,
          y = poly + rx * ps + ry * pc;
        if (x < 0 || y < 0 || x >= F.W || y >= F.H) continue;
        const fi = ((x / F.c) * 2) | 0,
          fj = ((y / F.c) * 2) | 0,
          ci = fi >> 1;
        if (ci >= 0 && ci < F.cols && fj / 2 > ridge[ci] - 0.5) continue;
        let on = 1;
        if (ent < 1) {
          const dd = Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy)) / maxd,
            lt = (ent - dd * 0.6) / 0.15;
          if (lt < 0) continue;
          on = lt < 1 ? lt * (1 + 2 * (1 - lt)) : 1;
        }
        // scintillation: faster and deeper nearer the horizon
        const hz = y / F.H,
          sc = 1 + (0.18 + 0.3 * hz) * noise(st.ph, t * st.sp * 2.4);
        const b = (0.6 + st.m * 2) * sc * on,
          c = st.c;
        const ch = st.m > 0.55 ? G['*'] : st.m > 0.25 ? G['+'] : st.m > 0.08 ? G[':'] : G['.'];
        F.fadd(fi, fj, b * c[0], b * c[1], b * c[2], ch);
        if (st.m > 0.6) {
          const hb = b * 0.22;
          F.fadd(fi - 1, fj, hb * c[0], hb * c[1], hb * c[2], G['-']);
          F.fadd(fi + 1, fj, hb * c[0], hb * c[1], hb * c[2], G['-']);
          F.fadd(fi, fj - 1, hb * c[0], hb * c[1], hb * c[2], G['|']);
          F.fadd(fi, fj + 1, hb * c[0], hb * c[1], hb * c[2], G['|']);
        }
      }
      // airglow above the ridge, and the ridge's own faint rim
      for (let i3 = 0; i3 < F.cols; i3++) {
        const top = Math.floor(ridge[i3]);
        const gOn = F.seg(0, 0.4);
        for (let k = 1; k < 9; k++) {
          const gl = 0.34 * Math.pow(1 - k / 9, 1.5) * gOn;
          if (hash(i3, top - k + 99) < 0.75 - k * 0.07)
            F.add(
              i3,
              top - k,
              gl * (k < 3 ? 1.1 : 0.35),
              gl * (k < 3 ? 0.55 : 0.75),
              gl * (k < 3 ? 0.35 : 1.15),
              k < 3 ? G[':'] : G['.'],
            );
        }
        const slope = ridge[Math.min(F.cols - 1, i3 + 1)] - ridge[Math.max(0, i3 - 1)];
        F.add(i3, top, 0.42 * gOn, 0.46 * gOn, 0.6 * gOn, slope < -0.4 ? G['/'] : slope > 0.4 ? G['\\'] : G['_']);
        for (let jj = top + 1; jj < F.rows; jj++)
          if (hash(i3 * 3, jj * 7) < 0.22) F.add(i3, jj, 0.06 * gOn, 0.07 * gOn, 0.1 * gOn, G['.']);
      }
      // meteors
      nextMeteor -= dt;
      if (nextMeteor < 0 && ent >= 1) {
        meteor();
        nextMeteor = 4 + (Math.random() * 9) / (0.5 + F.opt.density);
      }
      if (ent > 0.55 && ent < 0.6 && !meteors.length) meteor();
      for (let q = meteors.length - 1; q >= 0; q--) {
        const me = meteors[q];
        me.t += dt;
        const u = me.t / me.life;
        if (u > 1.6) {
          meteors.splice(q, 1);
          continue;
        }
        const ca = Math.cos(me.a),
          sa = Math.sin(me.a),
          hx = me.x + ca * me.v * Math.min(u, 1) * me.life,
          hy = me.y + sa * me.v * Math.min(u, 1) * me.life;
        const flare = u < 1 ? Math.sin(Math.PI * Math.pow(u, 0.7)) : 0,
          len = 140 * me.b,
          fcell = F.c / 2;
        const tch = Math.abs(ca) > 0.85 ? G['-'] : ca * sa > 0 ? G['\\'] : G['/'];
        for (let dsl = 0; dsl < len; dsl += fcell * 0.7) {
          const w = 1 - dsl / len,
            px = hx - ca * dsl,
            py = hy - sa * dsl;
          const fade = u < 1 ? flare : Math.max(0, 1 - (u - 1) / 0.6) * 0.25 * w;
          const bb = (u < 1 ? flare * Math.pow(w, 2.2) * 1.3 : fade * 0.6) * me.b;
          if (bb < 0.02) continue;
          F.fadd(
            (px / fcell) | 0,
            (py / fcell) | 0,
            bb * (0.75 + 0.25 * w),
            bb,
            bb * (0.85 + 0.3 * (1 - w)),
            dsl < fcell ? G['*'] : tch,
          );
        }
      }
    },
  };
}
