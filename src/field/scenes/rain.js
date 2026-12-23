import { MX } from '../glyphs.js';
import { hash } from '../math.js';

// ---- Matrix rain ----------------------------------------------------------------
export default function (F) {
  let streams = [];
  function build() {
    streams = [];
    const n = Math.round(F.cols * (0.35 + F.opt.density * 1.1));
    for (let i = 0; i < n; i++) streams.push(newStream(true));
  }
  function newStream(any) {
    const far = Math.random() < 0.45;
    return {
      far,
      col: far ? (Math.random() * F.fc) | 0 : (Math.random() * F.cols) | 0,
      y: any ? Math.random() * F.rows * (far ? 2 : 1) : -Math.random() * 20,
      v: (far ? 9 : 13) + Math.random() * (far ? 9 : 16),
      len: 8 + Math.random() * 22,
      seed: (Math.random() * 1000) | 0,
      delay: 0,
    };
  }
  build();
  return {
    resize: build,
    prep() {
      streams.forEach((s) => {
        s.y = -Math.random() * (s.far ? 30 : 15);
        s.delay = (s.col / (s.far ? F.fc : F.cols)) * 1.2 + Math.random() * 0.6;
      });
    },
    press(x) {
      for (let k = 0; k < 4; k++) {
        const s = newStream(false);
        s.far = false;
        s.col = Math.max(0, Math.min(F.cols - 1, ((x / F.c) | 0) + k - 2));
        s.y = 0;
        s.v *= 1.4;
        streams.push(s);
      }
    },
    step(dt, t) {
      for (let q = streams.length - 1; q >= 0; q--) {
        const s = streams[q];
        if (s.delay > 0) {
          s.delay -= dt;
          continue;
        }
        s.y += s.v * dt * (s.far ? 1 : 0.75) * (s.far ? 1.6 : 1);
        const lim = s.far ? F.fr : F.rows;
        if (s.y - s.len > lim) {
          if (streams.length > F.cols * (0.35 + F.opt.density * 1.1) + 4) {
            streams.splice(q, 1);
            continue;
          }
          streams[q] = newStream(false);
          continue;
        }
        const head = Math.floor(s.y),
          dim = s.far ? 0.42 : 1;
        for (let k = 0; k < s.len; k++) {
          const y = head - k;
          if (y < 0) break;
          if (y >= lim) continue;
          const u = k / s.len;
          let b = k === 0 ? 1.25 : Math.pow(1 - u, 1.6) * 0.85;
          b *= dim * (0.85 + 0.15 * hash(s.col, y + s.seed));
          const gi =
            MX[
              (hash(s.col * 13 + y, Math.floor(t * (0.6 + hash(y, s.col) * 2.5) + hash(s.col, y) * 7)) * MX.length) | 0
            ];
          const r = k === 0 ? 0.75 * b : 0.12 * b,
            g = b,
            bl = k === 0 ? 0.8 * b : 0.3 * b;
          if (s.far) F.fadd(s.col, y, r, g, bl, gi);
          else F.add(s.col, y, r, g, bl, gi);
        }
      }
    },
  };
}
