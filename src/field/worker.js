// The field's own thread. The page never waits for a frame, and a frame never waits for the page.
import { createController } from './controller.js';
import { resetAtlases } from './glyphs.js';
import { createPreviews } from './previews.js';

const FONTS = [
  ['Geist Mono', '../fonts/GeistMono-Variable.woff2', '100 900'],
  ['Geist Serif', '../fonts/GeistSerif-Regular.woff2', '400'],
];

const loaded = Promise.all(
  FONTS.map(([name, url, weight]) => {
    const f = new FontFace(name, `url(${new URL(url, self.location.href)})`, { weight });
    self.fonts.add(f);
    return f.load();
  }),
).catch(() => {}); // the system's own monospace will do

let main = null;
let previews = null;

async function handle(m) {
  if (m.type === 'preview') {
    if (!previews) resetAtlases();
    previews ||= createPreviews(m.anyway);
    (await previews)[m.do](m);
    return;
  }
  if (m.type === 'start') main = await createController(m.canvas, m);
  await main?.handle(m, (r) => self.postMessage(r));
}

// one after another, in the order they came
let turn = loaded;
self.onmessage = ({ data }) => {
  turn = turn.then(() => handle(data)).catch((e) => console.error(e));
};
