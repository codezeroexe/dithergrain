// The field, drawn on the graphics chip. A scene's shader fills a small picture of light (two
// samples to a character each way); a pick pass turns it into characters; the brightest light is
// blurred into a glow; one last pass stamps the characters over the page, and the glass goes on
// top. The processor only moves what has a mind of its own: fish, planets, a bouncing ball.
import { atlas, makeCanvas } from '../glyphs.js';
import { LOOKS } from '../looks.js';
import { rgb, sat } from '../math.js';
import { introOf } from '../meta.js';
import { blurs, cornerOf } from '../panes-look.js';
import { Stage } from '../stage.js';
import { HEAD, MAIN, RINGS } from './glsl.js';
import { LAND } from './land.js';
import * as PASS from './passes.js';
import { SCENES } from './scenes/index.js';

const LEVELS = 5; // of blur in the glow
const PRESS_S = 14; // how long a click can still matter to a scene
const COMPILED = 0x91b1; // COMPLETION_STATUS_KHR

// some browsers hand out a chip that is really the processor, without saying so when asked
function software(gl) {
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const name = gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
  return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
}

export class GpuField extends Stage {
  // anyway: draw even without a graphics chip, very slowly (for tests and screenshots)
  constructor(canvas, { anyway = false } = {}) {
    super(canvas);
    this.gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'low-power',
      failIfMajorPerformanceCaveat: !anyway,
    });
    if (!this.gl || (!anyway && software(this.gl))) throw new Error('no graphics chip');
    this.renderer = { kind: 'gpu' };
    this.quality = 2; // samples to a character each way; 1 on a chip that cannot keep up
    this.gpuMs = 0;
    this.states = new Map();
    this.presses = [];
    this.pace = 1;
    this.lost = false;
    this.setup();
    canvas.addEventListener?.('webglcontextlost', (e) => {
      e.preventDefault();
      this.lost = true;
    });
    canvas.addEventListener?.('webglcontextrestored', () => {
      this.lost = false;
      this.setup();
    });
  }

  setup() {
    const { gl } = this;
    this.half = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    this.parallel = gl.getExtension('KHR_parallel_shader_compile');
    this.timer = gl.getExtension('EXT_disjoint_timer_query_webgl2');
    this.query = null;
    this.programs = new Map();
    this.targets = new Map();
    this.atlases = new Map();
    this.landTex = this.mapTex = this.pic = this.shotTex = this.keepKey = null;
    this.tri = gl.createVertexArray();
    gl.bindVertexArray(this.tri);
    this.quadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuf);
    // a full-screen triangle, then room for one pane's quad
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3, 0, 0, 0, 0, 0, 0, 0, 0]), gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.bitsVao = gl.createVertexArray();
    gl.bindVertexArray(this.bitsVao);
    this.bitsBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bitsBuf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(this.tri);
    gl.disable(gl.DITHER);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    this.noiseTex = this.makeNoise();
  }

  // ---- gl odds and ends ---------------------------------------------------------
  // starts compiling at once; ready() says when it can be used, without waiting for it
  program(key, frag, vert = PASS.VERT) {
    let p = this.programs.get(key);
    if (p) return p;
    const { gl } = this;
    if (!this.half) frag = frag.replace('#version 300 es', '#version 300 es\n#define PACK');
    p = { key, p: gl.createProgram(), u: null };
    p.shaders = [
      [gl.VERTEX_SHADER, vert],
      [gl.FRAGMENT_SHADER, frag],
    ].map(([type, src]) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(p.p, s);
      return s;
    });
    gl.linkProgram(p.p);
    this.programs.set(key, p);
    return p;
  }

  ready(p) {
    if (p.u) return true;
    const { gl } = this;
    if (this.parallel && !gl.getProgramParameter(p.p, COMPILED)) return false;
    if (!gl.getProgramParameter(p.p, gl.LINK_STATUS)) {
      if (gl.isContextLost()) return false;
      const why = p.shaders.map((s) => gl.getShaderInfoLog(s)).join('\n') || gl.getProgramInfoLog(p.p);
      throw new Error(`${p.key}: ${why}`);
    }
    p.u = {};
    for (let i = 0, n = gl.getProgramParameter(p.p, gl.ACTIVE_UNIFORMS); i < n; i++) {
      const name = gl.getActiveUniform(p.p, i).name.replace('[0]', '');
      p.u[name] = gl.getUniformLocation(p.p, name);
    }
    p.shaders.forEach((s) => gl.deleteShader(s));
    return true;
  }

  // every program this frame needs, started together
  need(S) {
    const lines = S.mode === 'lines';
    const list = [this.program(`scene-${this.key}`, lines ? S.frag : HEAD + S.frag + MAIN)];
    const add = (name, src, vert) => list.push(this.program(name, src, vert));
    if (lines) {
      if (this.panes.size) add('pane', PASS.PANE);
      if (this.panes.size && this.opt.glass) {
        add('gather', PASS.GATHER);
        add('blur', PASS.BLUR);
      }
      if (this.bits.length) add('bits', PASS.BITS, PASS.BITS_VERT);
      return list.map((p) => this.ready(p)).every(Boolean);
    }
    add('bright', PASS.BRIGHT);
    add('down', PASS.DOWN);
    add('up', PASS.UP);
    if (S.mode === 'grain') add('grain', PASS.GRAIN);
    else {
      add('pick', PASS.PICK);
      add('compose', PASS.COMPOSE);
    }
    if (this.panes.size && this.opt.glass) {
      add('gather', PASS.GATHER);
      add('blur', PASS.BLUR);
      add('pane', PASS.PANE);
    } else if (this.panes.size) add('keep', PASS.KEEP);
    if (this.bits.length) add('bits', PASS.BITS, PASS.BITS_VERT);
    return list.map((p) => this.ready(p)).every(Boolean);
  }

  compiled() {
    return !this.scene.frag || this.need(this.scene);
  }

  texture(filter, wrap, target = this.gl.TEXTURE_2D) {
    const { gl } = this;
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE7);
    gl.bindTexture(target, t);
    gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, filter);
    for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(target, w, wrap);
    return t;
  }

  makeNoise() {
    const { gl } = this;
    const n = 64;
    const d = new Uint8Array(n ** 3);
    let s = 20231217;
    for (let i = 0; i < d.length; i++) d[i] = ((s = (s * 48271) % 2147483647) >>> 8) & 255;
    const t = this.texture(gl.LINEAR, gl.REPEAT, gl.TEXTURE_3D);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.R8, n, n, n, 0, gl.RED, gl.UNSIGNED_BYTE, d);
    return t;
  }

  land() {
    if (this.landTex) return this.landTex;
    const { gl } = this;
    const bits = Uint8Array.from(atob(LAND), (c) => c.charCodeAt(0));
    const px = new Uint8Array(512 * 256);
    for (let i = 0; i < px.length; i++) px[i] = (bits[i >> 3] >> (i & 7)) & 1 ? 255 : 0;
    this.landTex = this.texture(gl.LINEAR, gl.REPEAT);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 512, 256, 0, gl.RED, gl.UNSIGNED_BYTE, px);
    return this.landTex;
  }

  // a picture a scene paints once, such as the lantern's word
  picture(key, w, h, draw) {
    if (this.pic?.key === key) return this.pic.t;
    const { gl } = this;
    const cv = makeCanvas(w, h);
    draw(cv.getContext('2d'), w, h);
    const t = this.texture(gl.LINEAR, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
    this.pic = { key, t };
    return t;
  }

  // your image, with smaller copies of itself to read from
  shotTexture() {
    const { gl, shot } = this;
    if (this.shotTex?.of === shot) return this.shotTex.t;
    if (this.shotTex) gl.deleteTexture(this.shotTex.t);
    const t = this.texture(gl.LINEAR, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, shot.bitmap);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    this.shotTex = { of: shot, t };
    return t;
  }

  // where it lies on the page, and its darkest and lightest tones
  shotUniforms(px) {
    const { opt, shot, W, H } = this;
    const { width: w, height: h } = shot.bitmap;
    // filling the page, a little over, so that the swell never uncovers an edge
    const k = opt.fit === 'fit' ? Math.min(W / w, H / h) : Math.max((W + opt.cell * 2) / w, (H + opt.cell * 2) / h);
    const own = !(opt.color && !opt.ink && LOOKS.image.palettes[opt.palette]);
    return {
      FIT: [1 / (w * k), 1 / (h * k), 0.5 - W / (2 * w * k), 0.5 - H / (2 * h * k)],
      LV: [shot.lo, shot.hi, opt.invert ? -1 : 1, own ? 1 : 0],
      CAM: opt.fit === 'fit' ? 0 : 1,
      LOD: Math.max(0, Math.log2(px / k)),
    };
  }

  glyphs(size) {
    const a = atlas(size);
    let t = this.atlases.get(a);
    if (!t) {
      const { gl } = this;
      t = this.texture(gl.LINEAR, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, a);
      this.atlases.set(a, t);
    }
    return { t, size: a.height };
  }

  // a picture to draw into; bytes: exact values, never blended between texels
  target(name, w, h, bytes) {
    const key = `${name}:${w}x${h}`;
    let t = this.targets.get(key);
    if (t) return t;
    const { gl } = this;
    t = { t: this.texture(bytes ? gl.NEAREST : gl.LINEAR, gl.CLAMP_TO_EDGE), f: gl.createFramebuffer(), w, h };
    if (this.half && !bytes) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.t, 0);
    this.targets.set(key, t);
    return t;
  }

  dropTargets() {
    for (const t of this.targets.values()) {
      this.gl.deleteTexture(t.t);
      this.gl.deleteFramebuffer(t.f);
    }
    this.targets.clear();
    this.keepKey = null;
  }

  use(name, tex, set) {
    const { gl } = this;
    const { p, u } = this.programs.get(name);
    gl.useProgram(p);
    let unit = 0;
    for (const [k, t, kind] of tex) {
      if (u[k] === undefined) continue;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(kind || gl.TEXTURE_2D, t);
      gl.uniform1i(u[k], unit++);
    }
    for (const k in set) {
      const at = u[k];
      if (at === undefined) continue;
      const v = set[k];
      if (typeof v === 'number') gl.uniform1f(at, v);
      else if (v.v4) gl.uniform4fv(at, v.v4);
      else if (v.v1) gl.uniform1fv(at, v.v1);
      else gl[`uniform${v.length}fv`](at, v);
    }
    return u;
  }

  aim(to) {
    const { gl } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.f : null);
    gl.viewport(0, 0, to ? to.w : this.pw, to ? to.h : this.ph);
  }

  pass(name, to, tex, set) {
    this.use(name, tex, set);
    this.aim(to);
    this.gl.drawArrays(this.gl.TRIANGLES, 0, 3);
  }

  // ---- settings and events --------------------------------------------------------
  resize(w, h, dpr) {
    this.W = w;
    this.H = h;
    this.dpr = dpr;
    this.c = this.opt.cell;
    this.pw = Math.max(1, Math.round(w * dpr));
    this.ph = Math.max(1, Math.round(h * dpr));
    this.dropTargets();
    for (const s of this.states.values()) s.resize?.(this);
  }

  useScene(style) {
    this.key = style in SCENES ? style : 'night';
    this.states.clear();
    this.presses = [];
    this.quality = 2;
    this.gpuMs = 0;
    this.enter();
    if (SCENES[this.key].frag) this.need(SCENES[this.key]);
  }

  enter() {
    this.scene = SCENES[this.key];
    if (this.scene.make && !this.states.has(this.key)) this.states.set(this.key, this.scene.make(this));
    this.state = this.states.get(this.key);
  }

  intro(k) {
    const full = introOf(this.key);
    this.entDur = full * this.opt.motion * k;
    this.ent = this.entDur ? 0 : 1;
    this.pace = this.entDur ? full / this.entDur : 1;
    this.entT0 = 0; // the clock starts with the first picture, not while its shader compiles
    this.presses = [];
    if (this.entDur) this.state?.prep?.(this);
  }

  press(x, y) {
    this.presses.push({ x, y, t: 0, r: Math.random() });
    if (this.presses.length > 6) this.presses.shift();
    this.state?.press?.(x, y, this);
  }

  rearrange() {} // amount and side are read on every frame

  resetFonts() {
    this.atlases.clear();
    this.pic = null;
  }

  // ---- a frame ---------------------------------------------------------------------
  // false: the shader is not compiled yet, and the last picture stays up
  frame(now, dt) {
    const { gl, opt, scene: S } = this;
    if (!this.W || !S || this.lost) return false;
    if (this.canvas.width !== this.pw || this.canvas.height !== this.ph) {
      this.canvas.width = this.pw;
      this.canvas.height = this.ph;
    }
    if (S.image && this.shot === undefined) return false; // on its way
    if (!S.frag || (S.image && !this.shot)) {
      this.ent = 1;
      this.aim(null);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      this.stepPanes(dt * 1000, !dt);
      this.stepBits(now, dt, () => {});
      return true;
    }
    if (!this.need(S)) return false;
    if (this.ent < 1) {
      this.entT0 ||= now;
      this.ent = Math.min(1, (now - this.entT0) / this.entDur);
      if (this.ent === 1) this.pace = 1;
    }
    this.real = dt * this.pace; // entrances keep their own time, whatever the speed
    this.dt = dt * (0.2 + opt.speed * 0.16); // speed 5 is 1x
    this.t += this.dt;
    this.stepFocus(dt);
    this.stepPointer(now);
    this.stepPanes(dt * 1000, !dt);
    this.presses = this.presses.filter((p) => (p.t += this.dt) < PRESS_S);
    this.state?.step?.(this.dt, this.t, this);

    this.startTimer();
    gl.bindVertexArray(this.tri);
    gl.disable(gl.BLEND);
    if (S.mode === 'lines') {
      this.lines(S, now, dt);
      if (this.timing) gl.endQuery(this.timer.TIME_ELAPSED_EXT);
      return true;
    }
    const grain = S.mode === 'grain';
    const cell = grain ? opt.cell / 3 : opt.cell / 2; // css px
    const ss = grain ? 1 : Math.min(S.ss || 2, this.quality);
    const N = [Math.ceil(this.W / cell), Math.ceil(this.H / cell)];
    const light = this.lightPass(S, cell, ss, N, now);
    const glow = opt.glow * 2 * (S.glow ?? 1);
    const bloom = this.glowPasses(S, light, glow);
    const ink = opt.ink && rgb(opt.ink);
    const common = {
      RES: [this.pw, this.ph],
      N,
      FD: cell * this.dpr,
      GLOW: glow * 0.2,
      LIFT: S.lift ?? 1,
      MONO: ink ? 2 : S.mono || !opt.color ? 1 : 0,
      TINT: ink || [1, 1, 1],
    };
    if (grain)
      this.pass(
        'grain',
        null,
        [
          ['S', light.t],
          ['B', bloom.t],
        ],
        common,
      );
    else this.stamp(S, light, bloom, cell, ss, common);
    if (opt.glass && this.panes.size) this.glass(light, cell, common);
    if (this.bits.length) this.grains(now, dt);
    if (this.timing) gl.endQuery(this.timer.TIME_ELAPSED_EXT);
    return true;
  }

  // a scene that draws the page itself; once more, small, for the glass to blur
  lines(S, now, dt) {
    const { opt } = this;
    const cell = opt.cell / 2;
    const N = [Math.ceil(this.W / cell), Math.ceil(this.H / cell)];
    const common = { RES: [this.pw, this.ph], N, FD: cell * this.dpr, LIFT: 1, MONO: 0, TINT: [1, 1, 1] };
    const set = {
      T: this.t,
      E: this.ent,
      PR: { v4: this.pressed() },
      M: opt.pointer ? [this.sx, this.sy, this.pon] : [0, 0, 0],
      ...S.uniforms(this),
    };
    const tex = [['D', this.map(S.map)]];
    const name = `scene-${this.key}`;
    if (this.panes.size) {
      const light = this.target('light', ...N);
      if (opt.glass) this.pass(name, light, tex, { ...set, PX: cell, FLIP: 0 });
      this.pass(name, null, tex, { ...set, PX: 1 / this.dpr, FLIP: this.H });
      this.glass(light, cell, common, !opt.glass);
    } else this.pass(name, null, tex, { ...set, PX: 1 / this.dpr, FLIP: this.H });
    if (this.bits.length) this.grains(now, dt);
  }

  // exact numbers on a grid, worked out once
  map({ w, h, make }) {
    if (this.mapTex) return this.mapTex;
    const { gl } = this;
    this.mapTex = this.texture(gl.NEAREST, gl.CLAMP_TO_EDGE);
    this.mapData ||= make();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, w, h, 0, gl.RED, gl.FLOAT, this.mapData);
    return this.mapTex;
  }

  pressed() {
    const pr = new Float32Array(24).fill(-1);
    this.presses.forEach((p, i) => pr.set([p.x, p.y, p.t, p.r], i * 4));
    return pr;
  }

  lightPass(S, cell, ss, N, now) {
    const { gl, opt } = this;
    const look = LOOKS[this.key];
    const pal = look.palettes && (look.palettes[opt.palette] || Object.values(look.palettes)[0]);
    const rings = new Float32Array(RINGS * 4);
    this.rings.forEach((r, i) => {
      const age = (now - r.t0) / 1000;
      rings.set([r.x, r.y, age * r.v, (1 - age / r.life) * 0.9 * r.s], i * 4);
    });
    const tex = [['NT', this.noiseTex, gl.TEXTURE_3D]];
    if (S.land) tex.push(['LD', this.land()]);
    if (S.picture) tex.push(['PIC', S.picture(this)]);
    if (S.image) tex.push(['PIC', this.shotTexture()]);
    const plain = !opt.glass && this.panes.size > 0;
    // always something: an unset 2D sampler would share a unit with the 3D noise, which draws nothing
    tex.push(['MK', (plain ? this.keepClear(cell, N) : this.target('none', 1, 1, true)).t]);
    const light = this.target('light', N[0] * ss, N[1] * ss);
    this.pass(`scene-${this.key}`, light, tex, {
      R: [this.W, this.H],
      T: this.t,
      E: this.ent,
      A: opt.density,
      K: opt.knob ?? look.knob.def,
      FX: this.focusX() * this.W,
      SIDE: opt.align === 'right' ? -1 : opt.align === 'center' ? 0 : 1,
      C: opt.cell,
      PX: cell / ss,
      CL: cell,
      PR: { v4: this.pressed() },
      M: opt.pointer ? [this.sx, this.sy, this.pon] : [0, 0, 0],
      RG: { v4: rings },
      RN: this.rings.length,
      PLAIN: plain ? 1 : 0,
      ...(pal && { P0: pal[0], P1: pal[1], P2: pal[2], P3: pal[3] }),
      ...(S.image && this.shotUniforms(cell / ss)),
      ...this.state?.uniforms?.(this),
    });
    return light;
  }

  // plain, no glass: where the parts of the page are; worked out again only when one moves
  keepClear(cell, N) {
    const to = this.target('keep', N[0], N[1], true);
    const list = [...this.panes.values()].slice(0, PASS.MAX_PANES);
    const box = new Float32Array(PASS.MAX_PANES * 4);
    const on = new Float32Array(PASS.MAX_PANES);
    list.forEach((p, i) => {
      box.set([p.x0, p.y0, p.x1, p.y1], i * 4);
      on[i] = p.on;
    });
    const key = `${N}|${box.map((v) => Math.round(v * 4) / 4)}|${on}`;
    if (key !== this.keepKey)
      this.pass('keep', to, [], { BOX: { v4: box }, ON: { v1: on }, COUNT: list.length, CL: cell, C: this.opt.cell });
    this.keepKey = key;
    return to;
  }

  // the brightest light, halved again and again, then added back up
  glowPasses(S, light, glow) {
    const d = [];
    let { w, h } = light;
    for (let i = 0; i < LEVELS; i++) {
      w = Math.max(2, w >> 1);
      h = Math.max(2, h >> 1);
      d.push(this.target(`d${i}`, w, h));
    }
    if (glow <= 0.001) return d[0];
    this.pass('bright', d[0], [['S', light.t]], { N: [d[0].w, d[0].h], TH: S.threshold ?? 0.7 });
    for (let i = 1; i < LEVELS; i++) this.pass('down', d[i], [['S', d[i - 1].t]], { N: [d[i].w, d[i].h] });
    let up = d[LEVELS - 1];
    for (let i = LEVELS - 2; i >= 0; i--) {
      const to = this.target(`u${i}`, d[i].w, d[i].h);
      const tex = [
        ['S', up.t],
        ['B', d[i].t],
      ];
      this.pass('up', to, tex, { N: [to.w, to.h], ND: [up.w, up.h], W: S.spread ?? 0.9 });
      up = to;
    }
    return up;
  }

  stamp(S, light, bloom, cell, ss, common) {
    const code = S.mode === 'code';
    const pick = this.target('pick', ...common.N, true);
    this.pass('pick', pick, [['S', light.t]], {
      N: common.N,
      BODY: S.body ?? 0.5,
      EDGE: S.edge ?? 9,
      CODE: code ? 1 : 0,
      SS: ss,
    });
    const fine = this.glyphs(cell * this.dpr);
    const big = code ? this.glyphs(cell * 2 * this.dpr) : fine;
    const tex = [
      ['S', light.t],
      ['K', pick.t],
      ['B', bloom.t],
      ['AF', fine.t],
      ['AC', big.t],
    ];
    const sizes = { CD: cell * 2 * this.dpr, TF: fine.size, TC: big.size, CODE: code ? 1 : 0 };
    this.pass('compose', null, tex, { ...common, ...sizes });
  }

  // solid: plain dark panes, for a background that text cannot stand on
  glass(light, cell, common, solid) {
    const { gl, opt } = this;
    const d = this.dpr;
    const w = Math.max(8, Math.round(this.W / opt.cell));
    const h = Math.max(8, Math.round(this.H / opt.cell));
    const frost = solid ? 0.34 : sat(opt.frost);
    let a = this.target('frost', w, h);
    let b = this.target('frost2', w, h);
    if (solid) a = this.target('none', 1, 1, true);
    else {
      this.pass('gather', a, [['S', light.t]], { ...common, N: [w, h] });
      for (const r of blurs(frost))
        for (const step of [
          [r / w, 0],
          [0, r / h],
        ]) {
          this.pass('blur', b, [['S', a.t]], { N: [w, h], STEP: step });
          [a, b] = [b, a];
        }
    }
    gl.enable(gl.BLEND);
    const u = this.use('pane', [['S', a.t]], {
      RES: common.RES,
      FULL: [common.N[0] * common.FD, common.N[1] * common.FD],
      RAD: cornerOf(opt) * d,
      FROST: frost,
      TINTED: sat(opt.tint),
      NOISE: opt.noise,
    });
    this.aim(null);
    const e = 1;
    const quad = new Float32Array(8);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuf);
    for (const p of this.panes.values()) {
      const [x0, y0, x1, y1] = [p.x0 * d, p.y0 * d, p.x1 * d, p.y1 * d];
      const l = ((x0 - e) / this.pw) * 2 - 1;
      const r = ((x1 + e) / this.pw) * 2 - 1;
      const t = 1 - ((y0 - e) / this.ph) * 2;
      const m = 1 - ((y1 + e) / this.ph) * 2;
      quad.set([l, m, r, m, l, t, r, t]);
      gl.bufferSubData(gl.ARRAY_BUFFER, 24, quad);
      gl.uniform4f(u.BOX, x0, y0, x1, y1);
      gl.uniform1f(u.ON, p.on);
      gl.drawArrays(gl.TRIANGLE_STRIP, 3, 4);
    }
    gl.disable(gl.BLEND);
  }

  // the grains of a digit that left
  grains(now, dt) {
    const { gl } = this;
    const cell = this.opt.cell / 2;
    const data = new Float32Array(this.bits.length * 3);
    let n = 0;
    this.stepBits(now, dt, (b, v) => data.set([b.x / cell, b.y / cell, v], n++ * 3));
    if (!n || !this.programs.get('bits')?.u) return;
    const fine = this.glyphs(cell * this.dpr);
    this.use('bits', [['AF', fine.t]], { RES: [this.pw, this.ph], FD: cell * this.dpr, TF: fine.size });
    this.aim(null);
    gl.bindVertexArray(this.bitsVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bitsBuf);
    gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, n * 3), gl.STREAM_DRAW);
    gl.enable(gl.BLEND);
    gl.drawArrays(gl.POINTS, 0, n);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(this.tri);
  }

  // how long the chip needs for a frame, where the browser will say
  startTimer() {
    const { gl, timer } = this;
    this.timing = false;
    if (!timer) return;
    if (this.query) {
      if (!gl.getQueryParameter(this.query, gl.QUERY_RESULT_AVAILABLE)) return;
      if (!gl.getParameter(timer.GPU_DISJOINT_EXT)) {
        const ms = gl.getQueryParameter(this.query, gl.QUERY_RESULT) / 1e6;
        this.gpuMs += (ms - this.gpuMs) * (this.gpuMs ? 0.15 : 1);
      }
      gl.deleteQuery(this.query);
    }
    this.query = gl.createQuery();
    gl.beginQuery(timer.TIME_ELAPSED_EXT, this.query);
    this.timing = true;
  }
}
