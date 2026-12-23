import { G } from '../glyphs.js';
import { noise, hash } from '../math.js';

// ---- Snow: flakes at three depths, settling on the ground -----------
export default function (F) {
  let flakes = [],
    ground = null;
  function build() {
    flakes = [];
    ground = new Float32Array(F.fc);
    bank(1);
  }
  function bank(k) {
    for (let i = 0; i < F.fc; i++)
      ground[i] = k * F.fr * (0.03 + 0.025 * (0.5 + 0.5 * noise(i * 0.025, 1.3)) + 0.01 * noise(i * 0.1, 7.7));
  }
  function spawn(top) {
    const z = Math.random(); // 0 far .. 1 near
    return {
      x: Math.random() * F.W * 1.2 - F.W * 0.1,
      y: top ? -Math.random() * 40 : Math.random() * F.H,
      z,
      ph: Math.random() * 10,
      rot: 0.5 + Math.random(),
    };
  }
  build();
  return {
    resize: build,
    prep() {
      flakes = [];
      bank(0.35);
    },
    press(x, y) {
      for (let n = 0; n < 30; n++) {
        const f = spawn(false);
        f.x = x + (Math.random() - 0.5) * 60;
        f.y = y + (Math.random() - 0.5) * 40;
        flakes.push(f);
      }
    },
    step(dt, t) {
      const target = Math.round(((F.W * F.H) / 1500) * (0.2 + F.opt.density * 1.4) * Math.min(1, F.ent * 1.4 + 0.05));
      while (flakes.length < target) {
        const f = spawn(false);
        // during the entrance it starts to fall from above; after that it is already falling
        if (F.ent < 1) f.y -= F.H;
        flakes.push(f);
      }
      const gust = noise(t * 0.25, 1.3) * 70 + noise(t * 1.1, 4.4) * 25;
      const fcell = F.c / 2;
      for (let q = flakes.length - 1; q >= 0; q--) {
        const f = flakes[q];
        const v = 22 + f.z * 60;
        f.x += (gust * (0.4 + f.z * 0.8) + Math.sin(t * 1.6 * f.rot + f.ph) * 14 * (0.4 + f.z)) * dt;
        f.y += v * dt;
        const fi = (f.x / fcell) | 0,
          fj = (f.y / fcell) | 0;
        if (fi >= 0 && fi < F.fc && f.y >= F.H - ground[fi] * fcell) {
          if (f.z > 0.3) ground[fi] = Math.min(F.fr * 0.1, ground[fi] + 0.2);
          flakes.splice(q, 1);
          continue;
        }
        if (f.y > F.H + 10 || f.x > F.W * 1.2 || f.x < -F.W * 0.2) {
          flakes.splice(q, 1);
          continue;
        }
        const b = 0.35 + f.z * 1.0;
        if (f.z > 0.78) {
          const hb = b * 0.28;
          F.add((f.x / F.c) | 0, (f.y / F.c) | 0, b * 0.9, b * 0.95, b, G['*']);
          F.fadd(fi - 1, fj, hb, hb, hb * 1.08, G['.']);
          F.fadd(fi + 1, fj, hb, hb, hb * 1.08, G['.']);
          F.fadd(fi, fj - 1, hb, hb, hb * 1.08, G['.']);
          F.fadd(fi, fj + 1, hb, hb, hb * 1.08, G['.']);
        } else F.fadd(fi, fj, b * 0.85, b * 0.92, b, f.z > 0.5 ? G['*'] : f.z > 0.25 ? G['+'] : G['.']);
      }
      // ground: smooth, melt a little, draw
      for (var i = 1; i < F.fc - 1; i++) ground[i] = ground[i] * 0.96 + (ground[i - 1] + ground[i + 1]) * 0.02;
      for (i = 0; i < F.fc; i++) {
        ground[i] = Math.max(0, ground[i] - dt * 0.012);
        const hgt = ground[i] + 0.4 * noise(i * 0.08, 3);
        for (let k = 0; k < hgt; k++) {
          const y2 = F.fr - 1 - k,
            top = k + 1 >= hgt,
            sb = top ? 0.95 : 0.45 + 0.2 * hash(i, y2);
          F.fput(i, y2, sb * 0.86, sb * 0.92, sb, top ? G['_'] : hash(i, k) < 0.5 ? G[':'] : G['.']);
        }
      }
    },
  };
}
