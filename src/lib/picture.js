// A person's own picture, for the "Your image" background and the logo. The background's is kept
// beside the settings, not in them, so that moving a slider does not write it again.
import { store } from './store.js';

const SRC = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
const MAX_CHARS = 4e6;

// at most `max` px on its long side. Read without an <img>, which the extension's policy keeps to
// its own files.
export async function shrink(file, max, type = 'image/png', quality) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(bmp.width * k));
  cv.height = Math.max(1, Math.round(bmp.height * k));
  const g = cv.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(bmp, 0, 0, cv.width, cv.height);
  bmp.close();
  return { src: cv.toDataURL(type, quality), w: cv.width, h: cv.height };
}

let last = null; // [id, src]: the one in use

// keeps a picture and answers with its id, which goes in the settings
export async function keepPicture(src) {
  if (typeof src !== 'string' || src.length > MAX_CHARS || !SRC.test(src)) throw new Error('not a picture');
  const id = `p${Date.now().toString(36)}`;
  await store.set({ id, src }, 'picture');
  last = [id, src];
  return id;
}

// finer than any screen's characters: 1600 px is two samples for each of 800 across
export const addPicture = async (file) => keepPicture((await shrink(file, 1600, 'image/webp', 0.86)).src);

export async function pictureSrc(id) {
  if (last?.[0] === id) return last[1];
  const p = await store.get('picture');
  if (!p || p.id !== id || !SRC.test(p.src)) return null;
  last = [id, p.src];
  return p.src;
}

export async function pictureBlob(id) {
  const src = await pictureSrc(id);
  if (!src) return null;
  const [head, body] = src.split(',');
  const bytes = Uint8Array.from(atob(body), (c) => c.charCodeAt(0));
  return new Blob([bytes], { type: head.slice(5, head.indexOf(';')) });
}

export function dropPicture() {
  last = null;
  return store.set(null, 'picture');
}
