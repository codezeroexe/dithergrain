import { G } from '../glyphs.js';
import { noise, smooth, sat, ramp, fbm, hash } from '../math.js';

// ---- Embers: a fire bed along the bottom ---------------------------------------------
export default function (F) {
  let heat = null,
    sparks = [],
    acc = 0;
  const FIRE = [
    [0, [0, 0, 0]],
    [0.18, [0.35, 0.03, 0.01]],
    [0.38, [0.85, 0.16, 0.02]],
    [0.58, [1.1, 0.42, 0.06]],
    [0.78, [1.25, 0.78, 0.25]],
    [1, [1.35, 1.2, 0.85]],
  ];
  function build() {
    heat = new Float32Array(F.cols * F.rows);
    sparks = [];
  }
  build();
  function spark(x, y, hot) {
    sparks.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 30,
      vy: -60 - Math.random() * 120,
      T: hot ? 1.2 : 0.8 + Math.random() * 0.4,
      life: 0,
    });
  }
  return {
    resize: build,
    prep() {
      heat.fill(0);
      sparks = [];
    },
    press(x, y) {
      for (let n = 0; n < 30; n++) spark(x, y, true);
    },
    step(dt, t) {
      const cols = F.cols,
        rows = F.rows,
        amt = F.opt.density,
        U = F.c / 12;
      const wind = noise(t * 0.2, 2.2) * 1.2 + noise(t * 0.9, 6.1) * 0.4;
      const ent = F.ent,
        catchX = 0.5,
        spread = ent < 1 ? smooth(0.1, 0.9, ent) * 0.6 : 1;
      // simulate at a fixed rate: fuel at the bottom, heat rises, drifts with the wind, cools
      acc += dt;
      const stepT = 1 / 40;
      while (acc > stepT) {
        acc -= stepT;
        for (var i = 0; i < cols; i++) {
          const u = i / cols;
          let bed = 0.55 + 0.45 * noise(u * 5, t * 0.25);
          const tongues = Math.pow(sat(0.5 + 0.7 * noise(i * 0.16, t * 1.3)), 1.5);
          if (Math.abs(u - catchX) > spread) bed = 0;
          heat[(rows - 1) * cols + i] = sat(bed * (0.35 + tongues * 1.1) * (0.8 + 0.45 * amt));
          heat[(rows - 2) * cols + i] = Math.max(heat[(rows - 2) * cols + i], heat[(rows - 1) * cols + i] * 0.95);
        }
        const cool = (0.03 + (1 - amt) * 0.012) * U;
        if (!F._cc || F._cc.length !== cols) F._cc = new Float32Array(cols);
        for (i = 0; i < cols; i++)
          F._cc[i] = 0.45 + 1.4 * Math.pow(sat(0.5 + 0.9 * noise(i * 0.075 * U, t * 0.8, 1.7)), 1.6);
        for (var j = 0; j < rows - 2; j++)
          for (i = 0; i < cols; i++) {
            const sx = i + Math.round(-wind * 0.6 + (Math.random() - 0.5) * 1.6),
              sxx = sx < 0 ? 0 : sx >= cols ? cols - 1 : sx;
            const below = heat[(j + 1) * cols + sxx] * 0.7 + heat[(j + 1) * cols + i] * 0.3;
            heat[j * cols + i] = Math.max(
              0,
              below - cool * F._cc[i] * Math.pow(Math.random(), 1.5) * 2.6 * (0.6 + 0.6 * (1 - j / rows)),
            );
          }
      }
      // fire, smoke above it
      for (j = 0; j < rows; j++)
        for (i = 0; i < cols; i++) {
          const hv = heat[j * cols + i];
          if (hv > 0.04) {
            const c = ramp(FIRE, hv);
            F.add(i, j, c[0], c[1], c[2]);
          } else if (j > rows * 0.35) {
            const sm = fbm(i * 0.05 * U - t * 0.1 * wind, j * 0.07 * U + t * 0.35, t * 0.1, 3),
              sv = smooth(0.15, 0.6, sm) * 0.06 * smooth(rows * 0.35, rows * 0.8, j);
            if (sv > 0.01 && hash(i, j) < 0.6) F.add(i, j, sv, sv * 0.95, sv * 0.9, G['.']);
          }
        }
      // sparks: lifted by heat, dragged by air, cooling white -> gold -> orange -> red
      if (Math.random() < (0.3 + amt * 1.6) * dt * 10 * spread)
        spark(Math.random() * F.W * spread + F.W * (0.5 - spread / 2), F.H - Math.random() * F.H * 0.12, false);
      for (let q = sparks.length - 1; q >= 0; q--) {
        const s = sparks[q];
        s.life += dt;
        s.T -= dt * (0.28 + Math.random() * 0.1);
        if (s.T <= 0 || s.y < -20) {
          sparks.splice(q, 1);
          continue;
        }
        const lift = 90 * Math.max(0, s.T - 0.25);
        s.vy += (-lift + 40) * dt;
        s.vx += (wind * 60 - s.vx) * dt * 0.8 + (Math.random() - 0.5) * 120 * dt;
        s.vy *= 1 - dt * 0.6;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        const col = ramp(FIRE, sat(s.T)),
          b = 1.3;
        F.fadd(
          ((s.x / F.c) * 2) | 0,
          ((s.y / F.c) * 2) | 0,
          col[0] * b,
          col[1] * b,
          col[2] * b,
          s.T > 0.7 ? G['*'] : G['.'],
        );
      }
      if (sparks.length > 500) sparks.splice(0, sparks.length - 500);
    },
  };
}
