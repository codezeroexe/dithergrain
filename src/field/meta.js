// What the page needs to know about the scenes without loading them.

// how long each scene takes to build itself, in ms
export const INTRO = {
  night: 2800,
  rain: 2300,
  drift: 2400,
  tide: 2600,
  contour: 2800,
  snow: 2800,
  koi: 3000,
  embers: 2800,
  orbit: 3600,
  aurora: 3200,
  bare: 0,
  hole: 3400,
  ball: 2600,
};

// "ball-moon" is the ball scene in its moon version
export function sceneOf(style) {
  const m = /^ball-(\w+)$/.exec(style || '');
  if (m) return { name: 'ball', ball: m[1] };
  return { name: style in INTRO ? style : 'night', ball: 'bayer' };
}
