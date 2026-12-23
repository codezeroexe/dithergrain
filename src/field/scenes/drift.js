import { G } from '../glyphs.js';
import { fbm, smooth, hash, mixc, sat } from '../math.js';

// drift's colour schemes: the shadowed fog, then its lit tops
const DRIFT = {
  dusk: [
    [0.34, 0.48, 0.9],
    [1.0, 0.88, 0.74],
  ],
  ember: [
    [0.55, 0.16, 0.1],
    [1.0, 0.78, 0.42],
  ],
  sea: [
    [0.08, 0.36, 0.5],
    [0.7, 1.0, 0.94],
  ],
  moss: [
    [0.18, 0.36, 0.2],
    [0.9, 0.96, 0.62],
  ],
  rose: [
    [0.5, 0.2, 0.45],
    [1.0, 0.82, 0.8],
  ],
  aurora: [
    [0.1, 0.5, 0.42],
    [0.78, 0.6, 1.0],
  ],
};

export default function (F) {
  let motes = [];
  function build() {
    motes = [];
    const n = Math.round((F.W * F.H) / 9000);
    for (let i = 0; i < n; i++)
      motes.push({ x: Math.random() * F.W, y: Math.random() * F.H, z: 0.3 + Math.random() * 0.7 });
  }
  build();
  let buf = null,
    tick = 0;
  return {
    resize: build,
    step(dt, t) {
      const cols = F.cols,
        rows = F.rows,
        U = F.c / 12,
        amt = F.opt.density;
      const fresh = !buf || buf.length !== cols * rows;
      if (fresh) buf = new Float32Array(cols * rows);
      const wind = t * 0.9,
        ent = F.ent,
        th = 0.62 - amt * 0.38,
        pal = DRIFT[F.opt.palette.toLowerCase()] || DRIFT.dusk;
      // a quarter of the rows is worked out each frame: the fog moves less than a cell in four.
      // Previews run fewer, longer frames, so they take bigger shares
      const parts = fresh || dt > 0.07 ? 1 : dt > 0.04 ? 2 : 4;
      tick++;
      for (let j = tick % parts; j < rows; j += parts)
        for (let i = 0; i < cols; i++) {
          const x = i * 0.035 * U,
            y = j * 0.05 * U;
          const qx = fbm(x * 0.7 + wind * 0.05, y * 0.9, t * 0.05, 3),
            qy = fbm(x * 0.7 + 5.2, y * 0.9 + 1.3 + wind * 0.02, t * 0.05, 3);
          const d = 0.5 + 0.5 * fbm(x + 1.6 * qx - wind * 0.12, y + 1.6 * qy, t * 0.07, 4);
          const far = 0.5 + 0.5 * fbm(x * 0.5 - wind * 0.05 + 40, y * 0.6, t * 0.04, 3);
          buf[j * cols + i] = Math.max(d, far * 0.82);
        }
      for (let j = 1; j < rows; j++)
        for (let i = 0; i < cols; i++) {
          const v = buf[j * cols + i],
            vu = buf[(j - 1) * cols + i];
          const e = ent < 1 ? smooth(0, 1, ent * 1.4 - hash(i, j) * 0.4) : 1;
          const dens = smooth(th, th + 0.32, v) * e;
          if (dens < 0.04) continue;
          const rim = Math.max(0, v - vu) * 5; // lit from above: tops of the banks catch light
          const b = dens * 1.05 + rim * 0.9 * dens;
          const col = mixc(pal[0], pal[1], sat(dens * 0.7 + rim * 0.8));
          F.add(i, j, b * col[0], b * col[1], b * col[2]);
        }
      // motes ride the same wind, faster in front
      for (let m = 0; m < motes.length; m++) {
        const mo = motes[m];
        mo.x += (24 + 50 * mo.z) * dt;
        mo.y += Math.sin(t * 0.7 + mo.z * 9) * 6 * dt;
        if (mo.x > F.W) {
          mo.x -= F.W;
          mo.y = Math.random() * F.H;
        }
        const bb = 0.42 * mo.z * F.seg(0.4, 1);
        F.fadd(((mo.x / F.c) * 2) | 0, ((mo.y / F.c) * 2) | 0, bb, bb, bb * 1.05, G['.']);
      }
    },
  };
}
