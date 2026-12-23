// The field: a grid of light turned into characters. A scene adds light to coarse cells, or to
// fine ones half their size, and the engine picks a character for each and hands two small
// buffers to a renderer. Nothing here touches the page, so it runs the same in a worker.
import { BODY, COVER, G, SQ, SQS, atlas, makeCanvas, measureCover } from './glyphs.js';
import { fbm, hash, noise, sat, smooth, TH, TONE } from './math.js';
import { INTRO, sceneOf } from './meta.js';
import { createGLRenderer } from './render-gl.js';
import { create2DRenderer } from './render-2d.js';
import { SCENES } from './scenes/index.js';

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
  scheme: 'dusk',
};

const PANE_MS = 820; // a pane arrives and leaves with the part it sits under
const POINTER_R = 140;

// luminance (0..4) to one of the nine ramp characters
const rampChar = (lum) => 1 + Math.min(8, ((TONE[Math.min(2047, (lum * 512) | 0)] / 255) * 9) | 0);

export class Field {
  constructor(canvas) {
    this.canvas = canvas;
    this.opt = { ...OPTIONS };
    this.renderer = null;
    this.dpr = 1;
    this.W = this.H = this.cols = this.rows = this.fc = this.fr = 0;
    this.c = 12; // coarse cell, css px
    this.U = 1;
    this.t = 0;
    this.dt = 0;
    this.ent = 1; // entrance progress
    this.entT0 = 0;
    this.entDur = 0;
    this.scene = null;
    this.sceneName = '';
    this.noise = noise;
    this.fbm = fbm;
    this.hash = hash;
    // pointer
    this.px = this.py = this.sx = this.sy = -9999;
    this.pon = this.ptarget = 0;
    this.rings = [];
    // the empty column of the page, for scenes with one big subject
    this.fx = null;
    this.fxTo = null;
    this.panes = new Map();
    this.bits = [];
    this.painted = false;
    this.paintCv = makeCanvas(1, 1);
    this.pctx = this.paintCv.getContext('2d', { willReadFrequently: true });
  }

  // ---- writing light -------------------------------------------------------
  // coarse cell (i, j): add light; ch (optional) picks the character
  add(i, j, r, g, b, ch) {
    if (i < 0 || j < 0 || i >= this.cols || j >= this.rows) return;
    const k = j * this.cols + i;
    const o = k * 3;
    this.CL[o] += r;
    this.CL[o + 1] += g;
    this.CL[o + 2] += b;
    if (ch) this.CC[k] = ch;
  }

  put(i, j, r, g, b, ch) {
    if (i < 0 || j < 0 || i >= this.cols || j >= this.rows) return;
    const k = j * this.cols + i;
    const o = k * 3;
    this.CL[o] = r;
    this.CL[o + 1] = g;
    this.CL[o + 2] = b;
    this.CC[k] = ch || 0;
  }

  dim(i, j, f) {
    if (i < 0 || j < 0 || i >= this.cols || j >= this.rows) return;
    const o = (j * this.cols + i) * 3;
    this.CL[o] *= f;
    this.CL[o + 1] *= f;
    this.CL[o + 2] *= f;
  }

  // fine cell (i, j), half the size
  fadd(i, j, r, g, b, ch) {
    if (i < 0 || j < 0 || i >= this.fc || j >= this.fr) return;
    const k = j * this.fc + i;
    const o = k * 3;
    this.FL[o] += r;
    this.FL[o + 1] += g;
    this.FL[o + 2] += b;
    if (ch) this.FCH[k] = ch;
  }

  fput(i, j, r, g, b, ch) {
    if (i < 0 || j < 0 || i >= this.fc || j >= this.fr) return;
    const k = j * this.fc + i;
    const o = k * 3;
    this.FL[o] = r;
    this.FL[o + 1] = g;
    this.FL[o + 2] = b;
    this.FCH[k] = ch || 0;
  }

  // Scenes can also draw with ordinary canvas paths, one pixel per fine cell. It is read back and
  // added to the fine light, so shapes get smooth, exact edges in characters.
  paint() {
    if (!this.painted) {
      this.pctx.setTransform(1, 0, 0, 1, 0, 0);
      this.pctx.clearRect(0, 0, this.fc, this.fr);
      this.pctx.setTransform(2 / this.c, 0, 0, 2 / this.c, 0, 0);
      this.painted = true;
    }
    return this.pctx;
  }

  readPaint(gain, strokes) {
    this.painted = false;
    const { FL, FCH, fc, fr } = this;
    const d = this.pctx.getImageData(0, 0, fc, fr).data;
    for (let i = 0, o = 0, n = fc * fr; i < n; i++, o += 4) {
      const a = d[o + 3];
      if (a < 8) continue;
      const k = (a / 65025) * gain;
      const f = i * 3;
      FL[f] += d[o] * k;
      FL[f + 1] += d[o + 1] * k;
      FL[f + 2] += d[o + 2] * k;
      if (!strokes) continue;
      if (a >= 215) {
        FCH[i] = BODY[(hash(i, 7) * BODY.length) | 0];
        continue;
      }
      // see-through paint (fins, veils) is drawn in strokes that run along its edges
      const gx = (d[o + 7] || 0) - (d[o - 1] || 0);
      const gy = (d[o + fc * 4 + 3] || 0) - (d[o - fc * 4 + 3] || 0);
      if (Math.abs(gx) + Math.abs(gy) > 30) {
        const q = (((Math.atan2(gy, gx) / Math.PI) * 4 + 8.5) | 0) % 4;
        FCH[i] = q === 0 ? G['|'] : q === 1 ? G['/'] : q === 2 ? G['-'] : G['\\'];
      } else FCH[i] = G[':'];
    }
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

  // ---- set up ----------------------------------------------------------------
  resize(w, h, dpr) {
    this.dpr = dpr;
    this.W = w;
    this.H = h;
    this.c = this.opt.cell;
    this.U = 12 / this.c;
    this.pw = Math.max(1, Math.round(w * dpr));
    this.ph = Math.max(1, Math.round(h * dpr));
    this.cols = Math.ceil(w / this.c);
    this.rows = Math.ceil(h / this.c);
    this.fc = this.cols * 2;
    this.fr = this.rows * 2;
    const n = this.cols * this.rows;
    this.CL = new Float32Array(n * 3);
    this.CC = new Uint8Array(n);
    this.FL = new Float32Array(n * 12);
    this.FCH = new Uint8Array(n * 4);
    this.LUM = new Float32Array(n * 4);
    this.OVER = new Uint8Array(n * 4);
    this.light = new Uint8Array(n * 16);
    this.meta = new Uint8Array(n * 16);
    this.light32 = new Uint32Array(this.light.buffer);
    this.meta32 = new Uint32Array(this.meta.buffer);
    this.paintCv.width = this.fc;
    this.paintCv.height = this.fr;
    this.scene?.resize?.();
  }

  useScene(style) {
    const { name, ball } = sceneOf(style);
    this.opt.ball = ball;
    this.sceneName = name;
    this.scene = SCENES[name](this);
  }

  intro(k, now) {
    this.entDur = INTRO[this.sceneName] * this.opt.motion * k;
    this.entT0 = now;
    this.ent = this.entDur ? 0 : 1;
    this.scene.prep?.();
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

  // plain (no glass): the field keeps clear of each part and thickens along its edge, instead of a
  // box being painted over it
  flowAround() {
    const { FL, FCH, CL, CC, fc, fr, cols, rows } = this;
    const sc = this.c / 2;
    const ring = 2.2;
    const gap = 1.5;
    for (const p of this.panes.values()) {
      const R = Math.min(10, (p.y1 - p.y0) / 2, (p.x1 - p.x0) / 2);
      const cx = (p.x0 + p.x1) / 2;
      const cy = (p.y0 + p.y1) / 2;
      const hx = (p.x1 - p.x0) / 2 - R;
      const hy = (p.y1 - p.y0) / 2 - R;
      const far = (x, y) => Math.hypot(Math.max(Math.abs(x - cx) - hx, 0), Math.max(Math.abs(y - cy) - hy, 0)) - R;
      const each = (size, w, h, fn) => {
        const j1 = Math.min(h - 1, Math.ceil(p.y1 / size) + 3);
        const i1 = Math.min(w - 1, Math.ceil(p.x1 / size) + 3);
        for (let j = Math.max(0, Math.floor(p.y0 / size) - 3); j <= j1; j++)
          for (let i = Math.max(0, Math.floor(p.x0 / size) - 3); i <= i1; i++)
            if (hash(i, j) < p.on) fn(j * w + i, far((i + 0.5) * size, (j + 0.5) * size) / sc);
      };
      each(this.c, cols, rows, (k, d) => {
        if (d >= gap + 1) return;
        CL[k * 3] = CL[k * 3 + 1] = CL[k * 3 + 2] = 0;
        CC[k] = 0;
      });
      each(sc, fc, fr, (k, d) => {
        const o = k * 3;
        if (d < gap) {
          FL[o] = FL[o + 1] = FL[o + 2] = 0;
          FCH[k] = 0;
        } else if (d < gap + ring) {
          const t = 1 - (d - gap) / ring;
          for (let q = o; q < o + 3; q++) FL[q] = FL[q] * (1 + 0.6 * t) + 0.12 * t * t;
        }
      });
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

  stepBits(now, dt) {
    const sc = this.c / 2;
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
      const i = Math.round(b.x / sc);
      const j = Math.round(b.y / sc);
      if (v < 0.05 || i < 0 || j < 0 || i >= this.fc || j >= this.fr) continue;
      this.fput(i, j, v, v, v);
      this.OVER[j * this.fc + i] = 1; // drawn over the glass, not under it
    }
    this.bits.length = kept;
  }

  // ---- a frame ----------------------------------------------------------------
  frame(now, dt) {
    if (!this.cols || !this.scene) return;
    if (!this.renderer) {
      this.renderer = createGLRenderer(this.canvas) || create2DRenderer(this.canvas);
      measureCover();
    }
    if (this.ent < 1) this.ent = Math.min(1, (now - this.entT0) / this.entDur);
    const k = 0.2 + this.opt.speed * 0.16; // speed 5 is 1x
    this.t += dt * k;
    this.dt = dt * k;
    this.now = now;
    this.CL.fill(0);
    this.CC.fill(0);
    this.FL.fill(0);
    this.FCH.fill(0);
    if (this.fxTo != null)
      this.fx = this.fx == null || !dt ? this.fxTo : this.fx + (this.fxTo - this.fx) * (1 - Math.exp(-dt * 3));
    this.scene.step(this.dt, this.t);
    if (this.painted) this.readPaint(this.scene.gain || 1.25, this.scene.strokes);
    this.stepPanes(dt * 1000, !dt);
    if (!this.opt.glass && this.panes.size) this.flowAround();
    const falling = this.bits.length > 0;
    if (falling) {
      this.OVER.fill(0);
      this.stepBits(now, dt);
    }
    this.shade(now, falling);
    const { opt } = this;
    this.renderer.draw(
      {
        w: this.pw,
        h: this.ph,
        fc: this.fc,
        fr: this.fr,
        light: this.light,
        meta: this.meta,
        coarse: atlas(this.c * this.dpr),
        fine: atlas((this.c * this.dpr) / 2),
        cd: this.c * this.dpr,
        fd: (this.c * this.dpr) / 2,
      },
      opt.glass && this.panes.size
        ? {
            panes: [...this.panes.values()],
            dpr: this.dpr,
            radius: 14,
            frost: sat(opt.frost),
            tint: sat(opt.tint),
            noise: opt.noise,
          }
        : null,
    );
  }

  // light near the pointer and on the rings of a click: how much each coarse cell is lifted
  boost(now) {
    const { opt, cols, rows, c } = this;
    this.sx = this.sx < -999 ? this.px : this.sx + (this.px - this.sx) * 0.3;
    this.sy = this.sy < -999 ? this.py : this.sy + (this.py - this.sy) * 0.3;
    this.pon += (this.ptarget - this.pon) * 0.1;
    this.rings = this.rings.filter((r) => (now - r.t0) / 1000 < r.life);
    const ptr = opt.pointer && this.pon > 0.01;
    if (!ptr && !this.rings.length) return null;
    const B = this.BST?.length === cols * rows ? this.BST.fill(0) : (this.BST = new Float32Array(cols * rows));
    if (ptr) {
      const R = POINTER_R;
      const j1 = Math.min(rows - 1, Math.floor((this.sy + R) / c));
      const i1 = Math.min(cols - 1, Math.floor((this.sx + R) / c));
      for (let j = Math.max(0, Math.floor((this.sy - R) / c)); j <= j1; j++)
        for (let i = Math.max(0, Math.floor((this.sx - R) / c)); i <= i1; i++) {
          const dx = (i + 0.5) * c - this.sx;
          const dy = (j + 0.5) * c - this.sy;
          const f = 1 - (dx * dx + dy * dy) / (R * R);
          if (f > 0) B[j * cols + i] = f * f * this.pon * 0.55;
        }
    }
    for (const r of this.rings) {
      const age = (now - r.t0) / 1000;
      const rad = age * r.v;
      const band = 24 * r.s;
      const fade = (1 - age / r.life) * 0.9;
      for (let j = 0, k = 0; j < rows; j++)
        for (let i = 0; i < cols; i++, k++) {
          const dx = (i + 0.5) * c - r.x;
          const dy = (j + 0.5) * c - r.y;
          const d = Math.abs(Math.sqrt(dx * dx + dy * dy) - rad);
          if (d < band) B[k] += (1 - d / band) * fade;
        }
    }
    return B;
  }

  // light to characters: fills `light` (colour, and how much of the cell is lit) and `meta`
  // (character, fill behind it, coarse or fine, under or over the glass)
  shade(now, falling) {
    const { CL, CC, FL, FCH, LUM, OVER, light32, meta32, cols, rows, fc } = this;
    const mono = !this.opt.color && !this.scene.alwaysColor;
    const solid = !this.scene.noFill;
    const B = this.boost(now);
    for (let i = 0, o = 0, n = LUM.length; i < n; i++, o += 3)
      LUM[i] = 0.3 * FL[o] + 0.59 * FL[o + 1] + 0.11 * FL[o + 2];
    light32.fill(0);
    meta32.fill(0);

    // write one cell; returns nothing, fills L and M
    let L = 0;
    let M = 0;
    const cell = (r, g, b, ch, fillable, coarse, over) => {
      if (mono) r = g = b = 0.3 * r + 0.59 * g + 0.11 * b;
      // tone the brightest channel and scale the others with it, so colours keep their hue
      const mx = r > g ? (r > b ? r : b) : g > b ? g : b;
      const k = mx > 1e-4 ? TONE[Math.min(2047, (mx * 512) | 0)] / mx : 0;
      // bright cells get a soft fill behind the character, so a sun or a lit body reads as solid
      let fill = fillable && mx > 0.55 ? (mx - 0.55) * 0.45 : 0;
      fill = fill <= 0.02 ? 0 : ((fill > 0.32 ? 0.32 : fill) * 255) | 0;
      const cover = COVER[ch] + ((fill * (255 - COVER[ch])) >> 8);
      L = ((cover << 24) | ((b * k) << 16) | ((g * k) << 8) | (r * k)) >>> 0;
      M = (((over ? 0 : 255) << 24) | ((coarse ? 255 : 0) << 16) | (fill << 8) | ch) >>> 0;
    };

    for (let j = 0, k = 0; j < rows; j++)
      for (let i = 0; i < cols; i++, k++) {
        const o = k * 3;
        let r = CL[o];
        let g = CL[o + 1];
        let b = CL[o + 2];
        const up = B ? B[k] : 0;
        if (up > 0) {
          if (0.3 * r + 0.59 * g + 0.11 * b > 0.01) {
            r *= 1 + up * 2.2;
            g *= 1 + up * 2.2;
            b *= 1 + up * 2.2;
          } else {
            r += up * 0.22;
            g += up * 0.22;
            b += up * 0.22;
          }
        }
        const lum = 0.3 * r + 0.59 * g + 0.11 * b;
        const f = j * 2 * fc + i * 2;
        if (!(LUM[f] > TH || LUM[f + 1] > TH || LUM[f + fc] > TH || LUM[f + fc + 1] > TH)) {
          if (lum <= TH) continue;
          cell(r, g, b, CC[k] || rampChar(lum), solid, true, false);
          light32[f] = light32[f + 1] = light32[f + fc] = light32[f + fc + 1] = L;
          meta32[f] = meta32[f + 1] = meta32[f + fc] = meta32[f + fc + 1] = M;
          continue;
        }
        // the fine grid takes over this cell; the coarse light fills in around it, finely
        for (let s = 0; s < 4; s++) {
          const q = f + (s & 1) + (s >> 1) * fc;
          const lf = LUM[q];
          if (lf > TH) {
            const e = q * 3;
            const m = 1 + up * 1.6;
            const ch = FCH[q] || rampChar(lf);
            cell(
              FL[e] * m,
              FL[e + 1] * m,
              FL[e + 2] * m,
              ch,
              solid && ch !== SQ && ch !== SQS,
              false,
              falling && OVER[q],
            );
          } else if (lum > TH) cell(r, g, b, rampChar(lum), solid, false, false);
          else continue;
          light32[q] = L;
          meta32[q] = M;
        }
      }
  }
}
