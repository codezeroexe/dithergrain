import { FACES } from './data.js';

// a chosen face, set on a container; CSS hands it on to the buttons and fields inside,
// which otherwise name their own font
function faceStyle(k) {
  const f = FACES[k] || FACES.sans;
  return { fontFamily: f.font, '--face': f.font };
}

// Clean type; a digit that changes passes through ASCII dither on its way to the next.
// Every digit sits in a box as wide as the widest digit of the font, so proportional
// faces keep still and the am/pm beside them never moves.
const digitW = {};

function widestDigit(font, weight) {
  const key = font + weight;
  if (!digitW[key]) {
    const g = document.createElement('canvas').getContext('2d');
    let w = 0;
    g.font = `${weight} 100px ${font}`;
    for (let d = 0; d < 10; d++) w = Math.max(w, g.measureText(String(d)).width);
    digitW[key] = w / 100;
    if (document.fonts && !document.fonts.check(`${weight} 100px ${font}`)) delete digitW[key]; // measure again once it loads
  }
  return digitW[key] || 0.62;
}

// the largest size, up to max, at which one line of text fits in width
function fitLine(text, face, width, max) {
  const g = fitLine.g || (fitLine.g = document.createElement('canvas').getContext('2d'));
  g.font = `${face.weight} 100px ${face.font}`;
  const w = g.measureText(text).width * (1 + Math.max(0, face.ls) * 0.1) + Math.abs(face.ls) * 100 * text.length * 0;
  return Math.max(16, Math.min(max * 1.6, (width / (w / 100)) * 0.98));
}

export { faceStyle, digitW, widestDigit, fitLine };
