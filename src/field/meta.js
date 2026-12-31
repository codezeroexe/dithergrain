// What the page needs to know about the scenes without loading them.
const INTRO_MS = 3000;
const LONGER = { hole: 3600, orbit: 3600, aurora: 3600, ripple: 2600, bare: 0 };

// how long a background takes to build itself, in ms
export const introOf = (style) => LONGER[style] ?? INTRO_MS;

const NAMES = 'night rain drift tide contour snow koi embers orbit aurora bare hole ball image ripple'.split(' ');

// "ball-moon" is the ball scene in its moon version
export function sceneOf(style) {
  const m = /^ball-(\w+)$/.exec(style || '');
  if (m) return { name: 'ball', ball: m[1] };
  return { name: NAMES.includes(style) ? style : 'night', ball: 'bayer' };
}
