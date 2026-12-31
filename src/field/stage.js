// What every field has, however it is drawn: its settings, the parts of the page it makes room for,
// the pointer, the rings of a click and the grains a digit breaks into. Nothing here touches the
// page, so it runs the same in a worker.
import { sat, smooth } from './math.js';

export const OPTIONS = {
  style: 'night',
  cell: 12,
  speed: 5,
  density: 0.5,
  color: false,
  pointer: true,
  motion: 1,
  cap: 1000,
  ripple: false,
  clear: 12,
  glass: true,
  frost: 0.6,
  tint: 0.5,
  noise: 0.25,
  align: 'left',
  press: false,
  palette: '',
  ink: '', // one colour for everything, '#rrggbb'
  own: '', // three colours in place of the palette, '#rrggbb,#rrggbb,#rrggbb'
  glow: 0.5,
  bloom: 0.5,
  knob: null, // the scene's own control, 0..1; null is where it starts
  phase: null, // of the moon, 0..1; null is today's
  picture: '', // your image: which one, how it fills the page, light and dark swapped
  fit: 'fill',
  invert: false,
};

const PANE_MS = 160; // a pane arrives and leaves with the part it sits under

export class Stage {
  constructor(canvas) {
    this.canvas = canvas;
    this.opt = { ...OPTIONS };
    this.shot = undefined; // your image: { bitmap, lo, hi }, or null when there is none
    this.dpr = 1;
    this.W = this.H = 0; // css px
    this.c = 12; // coarse cell, css px
    this.t = 0;
    this.dt = 0;
    this.ent = 1; // entrance progress
    this.entT0 = 0;
    this.entDur = 0;
    this.scene = null;
    // pointer
    this.px = this.py = this.sx = this.sy = -9999;
    this.pon = this.ptarget = 0;
    this.rings = [];
    // the empty column of the page, for scenes with one big subject
    this.fx = null;
    this.fxTo = null;
    this.panes = new Map();
    this.bits = [];
  }

  // where a scene's one big subject belongs: the widest empty column, or the side away from the text
  focusX() {
    if (this.fx != null) return this.fx;
    return this.opt.align === 'right' ? 0.3 : this.opt.align === 'center' ? 0.5 : 0.7;
  }

  // entrance progress between a and b
  seg(a, b) {
    return smooth(a, b, this.ent);
  }

  stepFocus(dt) {
    if (this.fxTo == null) return;
    this.fx = this.fx == null || !dt ? this.fxTo : this.fx + (this.fxTo - this.fx) * (1 - Math.exp(-dt * 3));
  }

  stepPointer(now) {
    this.sx = this.sx < -999 ? this.px : this.sx + (this.px - this.sx) * 0.3;
    this.sy = this.sy < -999 ? this.py : this.sy + (this.py - this.sy) * 0.3;
    this.pon += (this.ptarget - this.pon) * 0.1;
    this.rings = this.rings.filter((r) => (now - r.t0) / 1000 < r.life);
  }

  pulse(x, y, s, now) {
    this.rings.push({ x, y, t0: now, v: 480 + 360 * s, life: 1 + 0.5 * s, s: 0.5 + 0.5 * s });
    if (this.rings.length > 12) this.rings.shift();
  }

  // ---- panes: [id, x0, y0, x1, y1, snap], css px ---------------------------------
  setPanes(list, now) {
    const seen = new Set();
    for (const [id, x0, y0, x1, y1, snap] of list) {
      seen.add(id);
      let p = this.panes.get(id);
      if (!p) this.panes.set(id, (p = { x0, y0, x1, y1, on: 0 }));
      p.to = [x0, y0, x1, y1];
      p.gone = false;
      if (snap || p.on === 0) [p.x0, p.y0, p.x1, p.y1] = p.to;
    }
    for (const [id, p] of this.panes) if (!seen.has(id)) p.gone = true;
    this.panesAt = now;
  }

  stepPanes(ms, still) {
    const k = still ? 1 : 1 - Math.exp(-ms / 70);
    for (const [id, p] of this.panes) {
      p.on = still ? (p.gone ? 0 : 1) : sat(p.on + ((p.gone ? -1 : 1) * ms) / PANE_MS);
      if (p.gone && p.on <= 0) {
        this.panes.delete(id);
        continue;
      }
      p.x0 += (p.to[0] - p.x0) * k;
      p.y0 += (p.to[1] - p.y0) * k;
      p.x1 += (p.to[2] - p.x1) * k;
      p.y1 += (p.to[3] - p.y1) * k;
    }
  }

  // ---- the clock's grains: a digit that leaves breaks into characters --------------------
  // ink: coverage 0..1 on a grid of fine cells, its top left at (x, y)
  scatter(x, y, cols, ink, now) {
    const sc = this.c / 2;
    const rows = ink.length / cols;
    for (let q = 0; q < ink.length; q++) {
      if (ink[q] < 0.25) continue;
      const i = q % cols;
      const j = (q / cols) | 0;
      // they fall away like sand: the top of the digit goes last, each with a little sideways drift
      this.bits.push({
        x: x + i * sc,
        y: y + j * sc,
        vx: (Math.random() - 0.5) * 50,
        vy: -10 - Math.random() * 30,
        ink: ink[q],
        t0: now + (1 - j / rows) * 160 + Math.random() * 90,
        life: 520 + Math.random() * 380,
      });
    }
    if (this.bits.length > 6000) this.bits.splice(0, this.bits.length - 6000);
  }

  // moves them on, and calls draw(grain, light) for each one still lit
  stepBits(now, dt, draw) {
    let kept = 0;
    for (const b of this.bits) {
      const age = (now - b.t0) / b.life;
      if (age >= 1) continue;
      this.bits[kept++] = b;
      if (age > 0) {
        b.vy += 520 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
      }
      const v = b.ink * (1 - Math.max(0, age) ** 2);
      if (v >= 0.05) draw(b, v);
    }
    this.bits.length = kept;
  }
}
