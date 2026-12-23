import { BANGS } from './data.js';

// Bang anywhere in the text: "!yt cats" or "cats !yt"
function parse(q) {
  const m = q.match(/(^|\s)!(\w+)(?=\s|$)/);
  let bang = null;
  let text = q;
  if (m) {
    bang = BANGS.find((b) => b.key === m[2].toLowerCase()) || null;
    if (bang) text = `${q.slice(0, m.index)} ${q.slice(m.index + m[0].length)}`.trim();
  }
  return { bang, text };
}

export { parse };
