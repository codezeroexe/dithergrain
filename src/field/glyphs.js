// The characters the field is made of, and the atlases they are stamped from.
// 1..9 is the ramp from faint to full. The rest are drawn on purpose by the scenes.
export const GLYPHS = ' .:-=+*#%@|/\\_~\'`,;!<>()oO0123456789ABCDEFHKLMNPRSTXZ^v"\u0001\u0002\u0003\u0004';
export const RAMP = 9;

export const G = {};
for (let i = 0; i < GLYPHS.length; i++) G[GLYPHS[i]] = i;
export const SQ = G['\u0001'];
export const DOT = G['\u0002'];
export const SQS = G['\u0003'];
export const FULL = G['\u0004'];

// a koi's scales, and the Matrix rain's alphabet
export const BODY = [...'@%#0@%O8'].map((c) => G[c]);
export const MX = [...'0123456789ABCDEFHKLMNPRSTXZ<>:=+*'].map((c) => G[c]);

export function makeCanvas(w, h) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  return cv;
}

const atlases = new Map();

// white glyphs in one row, one square tile each, `size` device pixels across
export function atlas(size) {
  size = Math.max(3, Math.round(size));
  const known = atlases.get(size);
  if (known) return known;
  const n = GLYPHS.length;
  const cv = makeCanvas(size * n, size);
  const g = cv.getContext('2d');
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const weight = size < 10 ? 700 : size < 16 ? 600 : 500;
  g.font = `${weight} ${Math.round(size * 0.94)}px "Geist Mono", ui-monospace, monospace`;
  const square = (x, k) => {
    const s = Math.max(1, Math.round(size * k));
    const o = Math.floor((size - s) / 2);
    g.fillRect(x + o, o, s, s);
  };
  for (let i = 1; i < n; i++) {
    const x = i * size;
    if (i === SQ) square(x, 0.78);
    else if (i === SQS) square(x, 0.46);
    else if (i === FULL) g.fillRect(x, 0, size, size);
    else if (i === DOT) {
      g.beginPath();
      g.arc(x + size / 2, size / 2, size * 0.3, 0, 7);
      g.fill();
    } else g.fillText(GLYPHS[i], x + size / 2, size / 2 + size * 0.04);
  }
  atlases.set(size, cv);
  return cv;
}

// how much of its cell each character covers (0..255): the glass blurs light, not letters,
// so it needs to know how much light a cell gives off
export const COVER = new Uint8Array(GLYPHS.length);
export function measureCover() {
  const size = 24;
  const cv = atlas(size);
  const px = cv.getContext('2d').getImageData(0, 0, cv.width, size).data;
  for (let i = 0; i < GLYPHS.length; i++) {
    let sum = 0;
    for (let y = 0; y < size; y++)
      for (let x = i * size; x < (i + 1) * size; x++) sum += px[(y * cv.width + x) * 4 + 3];
    COVER[i] = Math.round(sum / (size * size));
  }
}

// the font arrived after the first frame: draw every atlas again
export function resetAtlases() {
  atlases.clear();
  measureCover();
}
