// Noise, easing and colour helpers shared by the scenes.
const PERM = new Uint8Array(512);
{
  // a fixed shuffle, so every scene looks the same on every load
  let s = 20231217;
  const next = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const p = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = (next() * (i + 1)) | 0;
    [p[i], p[j]] = [p[j], p[i]];
  }
  for (let i = 0; i < 512; i++) PERM[i] = p[i & 255];
}

function fd(t) {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function gr(h, x, y, z) {
  h &= 15;
  const u = h < 8 ? x : y,
    v = h < 4 ? y : h === 12 || h === 14 ? x : z;
  return (h & 1 ? -u : u) + (h & 2 ? -v : v);
}

function noise(x, y, z) {
  // improved Perlin noise, about -1..1
  z = z || 0;
  let X = Math.floor(x),
    Y = Math.floor(y),
    Z = Math.floor(z);
  x -= X;
  y -= Y;
  z -= Z;
  X &= 255;
  Y &= 255;
  Z &= 255;
  const u = fd(x),
    v = fd(y),
    w = fd(z);
  const A = PERM[X] + Y,
    AA = PERM[A] + Z,
    AB = PERM[A + 1] + Z,
    B = PERM[X + 1] + Y,
    BA = PERM[B] + Z,
    BB = PERM[B + 1] + Z;
  const a = gr(PERM[AA], x, y, z),
    b = gr(PERM[BA], x - 1, y, z),
    c = gr(PERM[AB], x, y - 1, z),
    d = gr(PERM[BB], x - 1, y - 1, z);
  const e = gr(PERM[AA + 1], x, y, z - 1),
    f = gr(PERM[BA + 1], x - 1, y, z - 1),
    g = gr(PERM[AB + 1], x, y - 1, z - 1),
    hh = gr(PERM[BB + 1], x - 1, y - 1, z - 1);
  const l1 = a + u * (b - a),
    l2 = c + u * (d - c),
    l3 = e + u * (f - e),
    l4 = g + u * (hh - g);
  const m1 = l1 + v * (l2 - l1),
    m2 = l3 + v * (l4 - l3);
  return m1 + w * (m2 - m1);
}

function fbm(x, y, z, oct) {
  let s = 0,
    a = 0.5,
    n = 0;
  for (let o = 0; o < (oct || 4); o++) {
    s += a * noise(x, y, z);
    n += a;
    x *= 2.03;
    y *= 2.03;
    z *= 1.7;
    a *= 0.5;
  }
  return s / n;
}

function hash(i, j) {
  let h = (i * 374761393 + j * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function clamp(x, a, b) {
  return x < a ? a : x > b ? b : x;
}

function sat(x) {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

function smooth(a, b, x) {
  x = sat((x - a) / (b - a));
  return x * x * (3 - 2 * x);
}

function mix(a, b, t) {
  return a + (b - a) * t;
}

function mixc(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function ramp(stops, t) {
  // stops: [[t, [r,g,b]], ...]
  if (t <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i++)
    if (t <= stops[i][0])
      return mixc(stops[i - 1][1], stops[i][1], (t - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]));
  return stops[stops.length - 1][1];
}

function angd(a, b) {
  let d = b - a;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
}

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9) | 0;
    s ^= s >>> 13;
    return ((s >>> 0) % 1000003) / 1000003;
  };
}

// tone: light can run past 1 (a sun, a spark); it rolls off instead of clipping
const TONE = new Uint8Array(2048);
for (let i = 0; i < TONE.length; i++)
  TONE[i] = Math.round(255 * Math.min(1, (1 - Math.exp((-2.9 * i) / 512)) / (1 - Math.exp(-2.9))));

// light below this draws nothing
const TH = 0.03;

export { PERM, fd, gr, noise, fbm, hash, clamp, sat, smooth, mix, mixc, ramp, angd, rng, TONE, TH };

// '#rrggbb' as [r, g, b], 0..1
export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
