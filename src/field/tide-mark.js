// The Nihilum mark that the Ripple background repeats: its outline, and how far places are from it.
// Units are the design system's own: the shape sits on a 204 x 204 square, its middle at (102, 102).
export const MID = 102;
const STEPS = 12; // to a curve
// a point, the way in and the way out; the other half is the same, turned about the middle
const NODES = [
  [-8, 152, 42, -14, 38, -15],
  [61, 78, -16, 28, 14, -24],
  [108, 44, -19, 0, 5, 0],
  [122, 44, -5, 0, 17, 0],
  [142, 68, 4, -14, -6, 20],
  [125, 120, 5, -16, -3, 10],
  [134, 126, -7, 7, 21, -24],
];

// [x0, y0, x1, y1, ...], closed
export function outline() {
  const all = [...NODES, ...NODES.map(([x, y, ...h]) => [2 * MID - x, 2 * MID - y, ...h.map((v) => -v)])];
  const line = [];
  all.forEach(([x, y, , , ox, oy], i) => {
    const [x2, y2, ix, iy] = all[(i + 1) % all.length];
    for (let k = 0; k < STEPS; k++) {
      const t = k / STEPS;
      const u = 1 - t;
      const [a, b, c, d] = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
      line.push(a * x + b * (x + ox) + c * (x2 + ix) + d * x2, a * y + b * (y + oy) + c * (y2 + iy) + d * y2);
    }
  });
  return line;
}

const FINE = 2; // samples to a unit
const TILE = 12;
export const MAP = { x: -150, y: -60, w: 1009, h: 649, fine: FINE };

// how far (x, y) is from the piece of line that ends at i, squared
function away(line, i, x, y) {
  const j = i ? i - 2 : line.length - 2;
  const ex = line[i] - line[j];
  const ey = line[i + 1] - line[j + 1];
  const px = x - line[j];
  const py = y - line[j + 1];
  let t = (px * ex + py * ey) / (ex * ex + ey * ey);
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return (px - ex * t) ** 2 + (py - ey * t) ** 2;
}

function inside(line, x, y) {
  let is = false;
  for (let i = 0, j = line.length - 2; i < line.length; j = i, i += 2) {
    const [ay, by] = [line[j + 1], line[i + 1]];
    if (ay > y !== by > y && x < line[j] + ((y - ay) / (by - ay)) * (line[i] - line[j])) is = !is;
  }
  return is;
}

// The distance to the outline, less than 0 inside, on a grid that covers the shape and some way
// round it. Worked out tile by tile: only the pieces of line that can be nearest there are tried.
export function distances() {
  const line = outline();
  const { x, y, w, h } = MAP;
  const out = new Float32Array(w * h);
  const all = Array.from({ length: line.length / 2 }, (_, i) => i * 2);
  const half = TILE / FINE / 2;
  // turned about its middle the shape is itself, and so is the grid: half of it is enough
  const last = (h + 1) / 2;
  for (let tj = 0; tj < last; tj += TILE)
    for (let ti = 0; ti < w; ti += TILE) {
      const from = all.map((i) => Math.sqrt(away(line, i, x + ti / FINE + half, y + tj / FINE + half)));
      const reach = Math.min(...from) + half * 2.9;
      const near = all.filter((i, k) => from[k] <= reach);
      for (let j = tj; j < Math.min(last, tj + TILE); j++)
        for (let i = ti; i < Math.min(w, ti + TILE); i++) {
          const px = x + i / FINE;
          const py = y + j / FINE;
          let best = 1e9;
          for (const n of near) best = Math.min(best, away(line, n, px, py));
          const could = px > -12 && px < 216 && py > 40 && py < 164;
          const k = j * w + i;
          out[k] = out[w * h - 1 - k] = (could && inside(line, px, py) ? -1 : 1) * Math.sqrt(best);
        }
    }
  return out;
}
