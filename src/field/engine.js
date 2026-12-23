// The field worked out on the processor: what a machine without a graphics chip gets (see gpu/ for
// the other one). A scene adds light to coarse cells, or to fine ones half their size, and the
// engine picks a character for each and hands two small buffers to a renderer.
import { BODY, COVER, G, SQ, SQS, atlas, makeCanvas, measureCover } from './glyphs.js';
import { cornerOf } from './panes-look.js';
import { fbm, hash, noise, rgb, sat, TH, TONE } from './math.js';
import { introOf, sceneOf } from './meta.js';
import { createGLRenderer } from './render-gl.js';
import { create2DRenderer } from './render-2d.js';
import { SCENES } from './scenes/index.js';
import { Stage } from './stage.js';

const POINTER_R = 140;

// luminance (0..4) to one of the nine ramp characters
const rampChar = (lum) => 1 + Math.min(8, ((TONE[Math.min(2047, (lum * 512) | 0)] / 255) * 9) | 0);

export class Field extends Stage {
  constructor(canvas) {
    super(canvas);
    this.renderer = null;
    this.cols = this.rows = this.fc = this.fr = 0;
    this.U = 1;
    this.sceneName = '';
    this.noise = noise;
    this.fbm = fbm;
    this.hash = hash;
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
    this.entDur = introOf(this.opt.style) * this.opt.motion * k;
    this.entT0 = now;
    this.ent = this.entDur ? 0 : 1;
    this.scene.prep?.();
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

  // the grains of a digit that left, drawn over the glass
  drawBits(now, dt) {
    const sc = this.c / 2;
    this.stepBits(now, dt, (b, v) => {
      const i = Math.round(b.x / sc);
      const j = Math.round(b.y / sc);
      if (i < 0 || j < 0 || i >= this.fc || j >= this.fr) return;
      this.fput(i, j, v, v, v);
      this.OVER[j * this.fc + i] = 1;
    });
  }

  press(x, y) {
    this.scene.press?.(x, y);
  }

  rearrange() {
    this.scene.resize?.();
  }

  resetFonts() {
    this.scene?.fonts?.();
  }

  // ---- a frame ----------------------------------------------------------------
  frame(now, dt) {
    if (!this.cols || !this.scene) return false;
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
    this.stepFocus(dt);
    this.scene.step(this.dt, this.t);
    if (this.painted) this.readPaint(this.scene.gain || 1.25, this.scene.strokes);
    this.stepPanes(dt * 1000, !dt);
    if (!this.opt.glass && this.panes.size) this.flowAround();
    const falling = this.bits.length > 0;
    if (falling) {
      this.OVER.fill(0);
      this.drawBits(now, dt);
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
            radius: cornerOf(opt),
            frost: sat(opt.frost),
            tint: sat(opt.tint),
            noise: opt.noise,
          }
        : null,
    );
    return true;
  }

  // light near the pointer and on the rings of a click: how much each coarse cell is lifted
  boost(now) {
    const { opt, cols, rows, c } = this;
    this.stepPointer(now);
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
    const ink = this.opt.ink ? rgb(this.opt.ink) : null;
    const B = this.boost(now);
    for (let i = 0, o = 0, n = LUM.length; i < n; i++, o += 3)
      LUM[i] = 0.3 * FL[o] + 0.59 * FL[o + 1] + 0.11 * FL[o + 2];
    light32.fill(0);
    meta32.fill(0);

    // write one cell; returns nothing, fills L and M
    let L = 0;
    let M = 0;
    const cell = (r, g, b, ch, fillable, coarse, over) => {
      if (mono) {
        r = g = b = 0.3 * r + 0.59 * g + 0.11 * b;
        if (ink) {
          r *= ink[0];
          g *= ink[1];
          b *= ink[2];
        }
      }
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
