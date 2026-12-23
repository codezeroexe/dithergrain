// Pictures made of grain. A widget's number is type; everything that has a shape (a day, a forecast,
// a timer running down) is drawn here, on one pitch and through one ordered dither, as the field is.
const B8 = [
  0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54,
  22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29,
  53, 21,
];
const limit = (x, y) => (B8[(y & 7) * 8 + (x & 7)] + 0.5) / 64;

export const hash = (x, y = 0) => {
  const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

// f(x, y, cols, rows) gives how full a cell is, 0 to 1. A negative value is a soft cell, null is empty ground.
// What stays empty shows the grid itself as fine dots, so a picture always has its frame.
export function grain(w, h, f, { cell = 5, cls = '', ground = true } = {}) {
  const cols = Math.round(w / cell);
  const rows = Math.floor(h / cell);
  const on = cell * 0.75;
  const px = cell * 0.3;
  let ink = '';
  let soft = '';
  let dots = '';
  const r = (v) => Math.round(v * 100) / 100;
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const v = f(x, y, cols, rows);
      if (v !== null && Math.abs(v) > limit(x, y)) {
        const d = `M${r(x * cell)} ${r(y * cell)}h${on}v${on}h-${on}z`;
        if (v > 0) ink += d;
        else soft += d;
      } else if (ground && v !== null) dots += `M${r(x * cell)} ${r(y * cell)}h${r(px)}v${r(px)}h-${r(px)}z`;
    }
  return `<svg class="gr ${cls}" viewBox="0 0 ${cols * cell} ${rows * cell}" width="${/floor|over/.test(cls) ? '100%' : cols * cell}" height="${rows * cell}" preserveAspectRatio="none" aria-hidden="true"><path class="g0" d="${dots}"/><path class="g1" d="${soft}"/><path class="g2" d="${ink}"/></svg>`;
}

// how far along something is: the past gathers towards now, what is left is empty ground
export function band(w, h, frac, o = {}) {
  return grain(
    w,
    h,
    (x, y, cols) => {
      const at = frac * cols;
      const d = at - x;
      if (d <= 0) return 0;
      if (d < 1.01) return 1;
      return 0.16 + 0.84 * Math.pow(Math.max(0, 1 - d / Math.max(cols * 0.9, 1)), 1.7);
    },
    o,
  );
}

// the hours ahead: the line of the temperature with what falls from the sky above it
export function forecast(w, h, temps, codes, o = {}) {
  const lo = Math.min(...temps);
  const hi = Math.max(...temps);
  const span = Math.max(3, hi - lo);
  const at = (list, u) => {
    const i = u * (list.length - 1);
    const a = Math.floor(i);
    const k = i - a;
    const s = k * k * (3 - 2 * k);
    return list[a] + ((list[a + 1] ?? list[a]) - list[a]) * s;
  };
  return grain(
    w,
    h,
    (x, y, cols, rows) => {
      const u = x / Math.max(1, cols - 1);
      const top = rows * (0.8 - (0.5 * (at(temps, u) - lo)) / span);
      const code = codes[Math.round(u * (codes.length - 1))];
      if (y >= top) {
        const d = (y - top) / Math.max(1, rows - top);
        return y - top < 1 ? 1 : 0.72 * Math.pow(1 - d, 1.5) + 0.04;
      }
      if (code >= 71 && code <= 77) return hash(x, y) > 0.86 ? -1 : 0;
      if (code >= 51) {
        const n = code >= 95 ? 0.62 : code >= 61 ? 0.45 : 0.25;
        return hash(x) < n && (y + Math.floor(hash(x, 7) * 7)) % 7 < 3 ? -1 : 0;
      }
      if (code >= 45) return y % 2 ? -0.5 : 0;
      if (code === 3) return -0.55 * Math.max(0, 1 - y / (rows * 0.4));
      if (code === 2) return -0.3 * Math.max(0, 1 - y / (rows * 0.34)) * (0.6 + 0.4 * Math.sin(x * 0.7));
      return 0;
    },
    o,
  );
}

// low to high, one row or column of a week
export function span(w, h, a, b, upright, o = {}) {
  return grain(
    w,
    h,
    (x, y, cols, rows) => {
      const u = upright ? 1 - (y + 0.5) / rows : (x + 0.5) / cols;
      if (u < a || u > b) return 0;
      return 0.3 + 0.7 * ((u - a) / Math.max(0.01, b - a));
    },
    o,
  );
}

// a glass with the time left above and the time gone below
export function sand(w, h, left, running, o = {}) {
  return grain(
    w,
    h,
    (x, y, cols, rows) => {
      const mid = (cols - 1) / 2;
      const half = rows / 2;
      const up = y < half;
      const t = up ? (half - y) / half : (y + 1 - half) / half; // 0 at the neck, 1 at the ends
      const wide = 0.6 + (mid - 0.1) * Math.pow(t, 0.8);
      const off = Math.abs(x - mid);
      if (off > wide + 0.5) return null;
      if (up) {
        const level = Math.sqrt(left); // the sand's height in the upper half
        const dip = running ? 0.12 * (1 - off / Math.max(1, wide)) : 0;
        return t <= level - dip && left > 0 ? 0.62 + 0.38 * hash(x, y) : 0;
      }
      const pile = 1 - Math.sqrt(left);
      const heap = pile + (pile > 0 && pile < 1 ? 0.16 * (1 - off / mid) - 0.05 : 0);
      if (1 - t < heap) return 0.62 + 0.38 * hash(x, y);
      return running && off < 0.6 ? 1 : 0;
    },
    o,
  );
}

// the minutes as a sweep from twelve
export function dial(size, frac, o = {}) {
  return grain(
    size,
    size,
    (x, y, cols) => {
      const c = (cols - 1) / 2;
      const dx = x - c;
      const dy = y - c;
      const r = Math.hypot(dx, dy) / (cols / 2);
      if (r > 1 || r < (o.inner ?? 0.7)) return null;
      let a = Math.atan2(dx, -dy) / (Math.PI * 2);
      if (a < 0) a += 1;
      if (a > frac) return 0;
      return 0.2 + 0.8 * Math.pow(a / Math.max(frac, 0.001), 1.6);
    },
    o,
  );
}

// the sky over a city at its hour: the sun crosses from six to six, the moon through the night
export function sky(w, h, hour, o = {}) {
  const day = hour >= 6 && hour < 18;
  const u = day ? (hour - 6) / 12 : ((hour + 6) % 24) / 12;
  return grain(
    w,
    h,
    (x, y, cols, rows) => {
      const R = rows * 0.27;
      const cx = R + u * (cols - 1 - 2 * R);
      const cy = rows * 0.72 - Math.sin(u * Math.PI) * rows * 0.4;
      const d = Math.hypot(x - cx, y - cy);
      if (y >= rows - 1) return -1;
      if (d <= R) {
        if (day) return 1;
        return Math.hypot(x - cx - R * 0.65, y - cy + R * 0.3) > R * 0.95 ? 1 : 0;
      }
      if (day) return -0.34 * Math.max(0, 1 - (d - R) / (rows * 0.9));
      return 0;
    },
    o,
  );
}

// count things out, one block each; the last one that counts can be the one that moves
export function tally(n, done, cols, now = -1) {
  let out = '';
  for (let i = 0; i < n; i++) out += `<i class="${i === now ? 'n' : i < done ? 'f' : ''}"></i>`;
  return `<div class="tally" style="grid-template-columns:repeat(${cols},1fr)">${out}</div>`;
}
