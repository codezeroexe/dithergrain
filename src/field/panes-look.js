// how round the corners of the glass are, in px of the page
export const cornerOf = (opt) => (opt.round === false ? 0 : 14);

// The steps of the blur behind the glass, in cells. Up to a third of the way the characters only
// give way to their light; from there on the blur widens, until just a wash of color is left.
export function blurs(amount) {
  const t = Math.max(0, (amount - 0.34) / 0.66);
  return [0.5 + t * 0.5, t * 2.6, (t - 0.5) * 16].filter((r) => r > 0.1);
}
