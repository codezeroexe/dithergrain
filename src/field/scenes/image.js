import { hash, noise } from '../math.js';

// ---- Your image, in characters: the picture is read once for each size of the grid, and drawn
// rippling slowly while light drifts across it -----------------------------------------------------
export default function (F) {
  let px = null; // r, g, b of each fine cell, 0..1
  let from = '';
  let dy = null; // how far each column has moved

  function read() {
    const p = F.shot;
    const key = p && [p.id, F.fc, F.fr, F.opt.fit, F.opt.invert].join();
    if (key === from) return;
    from = key;
    px = null;
    if (!p) return;
    const g = F.paint();
    const [w, h] = [p.bitmap.width, p.bitmap.height];
    // filling the page, a little over, so that the ripples never uncover an edge
    const over = F.c * 7;
    const k = F.opt.fit === 'fit' ? Math.min(F.W / w, F.H / h) : Math.max((F.W + over) / w, (F.H + over) / h);
    g.imageSmoothingQuality = 'high';
    g.drawImage(p.bitmap, (F.W - w * k) / 2, (F.H - h * k) / 2, w * k, h * k);
    const d = F.pctx.getImageData(0, 0, F.fc, F.fr).data;
    F.painted = false;
    dy = new Int16Array(F.fc);
    px = new Float32Array(F.fc * F.fr * 3);
    for (let i = 0; i < F.fc * F.fr; i++)
      for (let c = 0; c < 3; c++) {
        const v = Math.max(0, Math.min(1, (d[i * 4 + c] / 255 - p.lo) / (p.hi - p.lo)));
        px[i * 3 + c] = (F.opt.invert ? 1 - v : v) * (d[i * 4 + 3] / 255);
      }
  }

  return {
    step(dt, t) {
      read();
      if (!px) return;
      const { fc, fr, FL } = F;
      const m = (F.opt.knob ?? 0.5) * 2;
      const coming = 1 - F.seg(0.15, 0.92);
      const beat = Math.floor(F.ent * 40);
      const gain = 0.25 + 1.3 * F.opt.density;
      for (let i = 0; i < fc; i++)
        dy[i] = Math.round(m * (1.2 * Math.sin(i * 0.05 - t * 0.6) + noise(i * 0.04, t * 0.2)));
      for (let j = 0, o = 0; j < fr; j++) {
        let dx = m * (1.4 * Math.sin(j * 0.06 + t * 0.7) + 1.6 * noise(j * 0.03, t * 0.2, 5));
        if (coming && hash((j / 9) | 0, beat >> 1) < 0.2 + 0.45 * coming)
          dx += (hash((j / 9) | 0, beat + 77) - 0.5) * fc * 0.22 * coming;
        dx = Math.round(dx);
        if (coming && hash(j, 5) < coming) {
          o += fc * 3;
          continue;
        }
        let sun = 0;
        for (let i = 0; i < fc; i++, o += 3) {
          if (!(i & 7)) sun = gain * (1 + 0.4 * m * noise(i * 0.015 - t * 0.1, j * 0.015, t * 0.07));
          const x = i + dx;
          const y = j + dy[i];
          if (x < 0 || x >= fc || y < 0 || y >= fr) continue;
          const q = (y * fc + x) * 3;
          const l = 0.3 * px[q] + 0.59 * px[q + 1] + 0.11 * px[q + 2];
          if (l < 0.02) continue;
          const k = Math.sqrt(l) * sun;
          FL[o] += px[q] * k;
          FL[o + 1] += px[q + 1] * k;
          FL[o + 2] += px[q + 2] * k;
        }
      }
    },
  };
}
