import aurora from './aurora.js';
import { ball, cradle, globe, horizon, lantern, moon } from './ball.js';
import contour from './contour.js';
import drift from './drift.js';
import embers from './embers.js';
import hole from './hole.js';
import image from './image.js';
import koi from './koi.js';
import night from './night.js';
import orbit from './orbit.js';
import rain from './rain.js';
import ripple from './ripple.js';
import snow from './snow.js';
import tide from './tide.js';

// Each scene: `frag`, a GLSL function that says how much light falls on a place on the page, and how
// that light is drawn. `make` is for what moves on the processor: fish, planets, a bouncing ball.
//   threshold, glow, spread   what glows, how much, how far
//   body, edge, lift          fill behind bright characters, strokes along edges, gain
//   mode                      'code': it picks its own characters; 'grain': one-bit squares; 'lines':
//                             its shader draws the page itself, at full sharpness
export const SCENES = {
  hole,
  orbit,
  koi,
  aurora,
  night,
  tide,
  embers,
  snow,
  drift,
  contour,
  rain,
  ball,
  'ball-globe': globe,
  'ball-horizon': horizon,
  'ball-cradle': cradle,
  'ball-moon': moon,
  'ball-lantern': lantern,
  image,
  ripple,
  bare: {}, // nothing at all
};
