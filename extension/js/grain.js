/* Grain field: a full-screen field of characters, drawn at up to 60 fps.
   Styles: drift, night (stars and shooting stars), rain, tide, contour, snow.
   It keeps clear of anything marked [data-object], brightens under the pointer,
   and a press (or Grain.pulse) sends a ring outwards from where it happened. */
(function () {
  'use strict';
  var RAMP = ' .:-=+*#%@';
  var LEVELS = 4; // ink steps: idle grain -> full ink

  var canvas = document.createElement('canvas');
  canvas.className = 'grain';
  canvas.setAttribute('aria-hidden', 'true');
  var ctx = canvas.getContext('2d', { alpha: false });

  var opt = { cell: 12, speed: 5, pointer: true, density: 0.5, style: 'drift', motion: 1, cap: 60, bloom: 0, ripple: false };
  // bloom: a soft spread of light around the ink, like phosphor on a CRT (no scanlines)
  var darkGround = true;
  var dpr = 1, W = 0, H = 0, cols = 0, rows = 0;
  var atlas = null, ground = '#000', inks = [];
  var objects = [];
  var px = -9999, py = -9999, sx = -9999, sy = -9999, pointerOn = 0, pointerTarget = 0;
  var rings = [];
  var start = performance.now(), last = 0, lastFrame = 0, running = false, raf = 0, reveal = 0;
  var reduced = matchMedia('(prefers-reduced-motion: reduce)');
  var fps = { n: 0, t0: 0, value: 0, slow: 0 };
  var onSlow = null;

  // ---- entrances -----------------------------------------------------------
  // Every entrance is a threshold over a per-cell start value S (0..1): a cell shows once
  // the front passes it, and the cells right at the front draw at full ink, so the field
  // arrives behind a hard, grainy edge instead of a fade.
  //   scatter: cells at random      bloom: noisy blobs from a point (the last press)
  //   drop:    columns fall in bands, from the middle outwards
  //   warp:    streaks fly out of the centre and brake, the field fills in behind them
  // Matched entrances belong to one background each:
  //   stars (night):   the stars light first and a few shoot across, then the dust fills in
  //   pour (rain):     columns pour in from the top, each starting at its own moment
  //   flood (tide):    the sea rises from the bottom behind a wavy front
  //   settle (snow):   flakes settle in from the top, loosely
  //   survey (contour): the map draws itself in, lowest ground first
  //   fog (drift):     fog rolls in from the left in noisy banks
  var MATCH = { night: 'stars', rain: 'pour', tide: 'flood', snow: 'settle', contour: 'survey', drift: 'fog' };
  var DUR = { warp: 900, drop: 1000, bloom: 1100, stars: 1500, pour: 1150, flood: 1300, settle: 1500, survey: 1400, fog: 1400 };
  var EDGE = 0.07;
  var intro = { kind: 'scatter', S: null, t0: 0, dur: 800, x: 0, y: 0, streaks: [], warpDur: 0, w0: 0 };
  var pressX = -1, pressY = -1;
  function buildStarts(kind, x, y) {
    var S = new Float32Array(cols * rows), c = opt.cell;
    var far = Math.hypot(Math.max(x, W - x), Math.max(y, H - y)) || 1, seed = Math.random() * 200;
    var band = 9, nb = Math.ceil(cols / band), mid = (nb - 1) / 2, maxd = Math.max(1, Math.ceil(mid));
    for (var j = 0, k = 0; j < rows; j++) for (var i = 0; i < cols; i++, k++) {
      var d = Math.hypot(i * c + c / 2 - x, j * c + c / 2 - y) / far;
      if (kind === 'bloom') S[k] = 0.5 * noise3(i * 0.09, j * 0.09, seed) + 0.5 * d;
      else if (kind === 'drop') S[k] = Math.abs(Math.floor(i / band) - mid) / maxd * 0.42 + (j / rows) * 0.5 + hash(i, j) * 0.08;
      else if (kind === 'warp') S[k] = d * 0.88 + hash(i, j) * 0.12;
      else if (kind === 'stars') { var hh = hash(i, j); S[k] = hh > 0.97 ? (1 - hh) * 8 : 0.3 + d * 0.45 + hash(j, i) * 0.25; }
      else if (kind === 'pour') S[k] = (j / rows) * 0.72 + hash(i, 7) * 0.26 + hash(i, j) * 0.02;
      else if (kind === 'flood') S[k] = Math.max(0, Math.min(1, (1 - j / rows) * 0.86 + 0.06 * Math.sin(i * 0.11 + seed) + 0.04 * Math.sin(i * 0.031) + hash(i, j) * 0.04));
      else if (kind === 'settle') S[k] = (j / rows) * 0.55 + hash(i, j) * 0.45;
      else if (kind === 'survey') S[k] = Math.max(0, Math.min(1, (noise3(i * 0.028, j * 0.04, seed) - 0.25) * 1.25)) * 0.7 + d * 0.3;
      else if (kind === 'fog') S[k] = Math.max(0, Math.min(1, noise3(i * 0.05, j * 0.07, seed) * 0.6 + (i / cols) * 0.4));
      else S[k] = hash(i, j);
    }
    return S;
  }
  function startIntro(kind, x, y) {
    if (kind === 'match') kind = MATCH[opt.style] || 'bloom';
    if (x == null) { x = W / 2; y = H / 2; }
    var k = opt.motion || 1, now = performance.now();
    intro.kind = kind; intro.x = x; intro.y = y; intro.t0 = now;
    intro.S = cols ? buildStarts(kind, x, y) : null;
    intro.dur = (DUR[kind] || 800) * k;
    intro.streaks = []; intro.warpDur = 0;
    if (kind === 'stars') { shooters = []; for (var sh = 0; sh < 4; sh++) spawnShooter(); nextShot = now + 700; }
    if (kind === 'warp') {
      intro.warpDur = 620 * k; intro.w0 = now;
      intro.t0 = now + 0.3 * intro.warpDur; // the field fills in once the streaks start to brake
      for (var n = 0; n < 150; n++) intro.streaks.push({ a: Math.random() * Math.PI * 2, sp: 0.35 + Math.random() * 0.75, o: Math.random() * 0.25 });
    }
    reveal = 0;
    return intro.dur + (intro.t0 - now);
  }
  function drawStreaks(now) {
    var t = (now - intro.w0) / intro.warpDur;
    if (t >= 1 || t < 0) return;
    var c = opt.cell, cd = c * dpr, far = Math.hypot(W, H) / 2;
    var brake = 1 - Math.pow(1 - t, 3), len = 40 + Math.pow(1 - t, 2) * 260;
    for (var n = 0; n < intro.streaks.length; n++) {
      var st = intro.streaks[n], r = (st.o + brake * st.sp) * far, ca = Math.cos(st.a), sa = Math.sin(st.a);
      var steps = Math.max(1, Math.round(len * st.sp / c));
      for (var q = 0; q < steps; q++) {
        var rr = r - q * c; if (rr < 0) break;
        var i = Math.floor((intro.x + ca * rr) / c), j = Math.floor((intro.y + sa * rr) / c);
        if (i < 0 || j < 0 || i >= cols || j >= rows) continue;
        var f = 1 - q / steps, lvl = f > 0.7 ? 3 : f > 0.4 ? 2 : 1;
        var ch = Math.min(RAMP.length - 1, 1 + ((f * (RAMP.length - 1)) | 0));
        glyph(ch, lvl, i * cd, j * cd);
      }
    }
  }

  // ---- value noise -------------------------------------------------------
  var P = new Uint8Array(512), G = new Float32Array(256);
  (function seed() {
    var s = 1337;
    function r() { s = (s * 16807) % 2147483647; return s / 2147483647; }
    var p = []; for (var i = 0; i < 256; i++) { p[i] = i; G[i] = r(); }
    for (i = 255; i > 0; i--) { var j = (r() * (i + 1)) | 0, t = p[i]; p[i] = p[j]; p[j] = t; }
    for (i = 0; i < 512; i++) P[i] = p[i & 255];
  })();
  function fade(t) { return t * t * (3 - 2 * t); }
  function noise3(x, y, z) {
    var xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    var xf = x - xi, yf = y - yi, zf = z - zi;
    xi &= 255; yi &= 255; zi &= 255;
    var u = fade(xf), v = fade(yf), w = fade(zf);
    var a = P[xi] + yi, aa = P[a] + zi, ab = P[a + 1] + zi;
    var b = P[xi + 1] + yi, ba = P[b] + zi, bb = P[b + 1] + zi;
    var x1 = G[P[aa]] + (G[P[ba]] - G[P[aa]]) * u;
    var x2 = G[P[ab]] + (G[P[bb]] - G[P[ab]]) * u;
    var y1 = x1 + (x2 - x1) * v;
    var x3 = G[P[aa + 1]] + (G[P[ba + 1]] - G[P[aa + 1]]) * u;
    var x4 = G[P[ab + 1]] + (G[P[bb + 1]] - G[P[ab + 1]]) * u;
    var y2 = x3 + (x4 - x3) * v;
    return y1 + (y2 - y1) * w;
  }
  function hash(i, j) { var h = (i * 374761393 + j * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }

  // ---- theme + atlas -----------------------------------------------------
  function readTheme() {
    var cs = getComputedStyle(document.documentElement);
    ground = cs.getPropertyValue('--background-200').trim() || '#000';
    darkGround = document.documentElement.dataset.theme !== 'light';
    inks = [['--ink-0', '--gray-500'], ['--ink-1', '--gray-700'], ['--ink-2', '--gray-900'], ['--ink-3', '--gray-1000']].map(function (n) {
      return cs.getPropertyValue(n[0]).trim() || cs.getPropertyValue(n[1]).trim() || '#888';
    });
    buildAtlas();
  }
  // Glyph atlases: one crisp tile per character and ink level. Glow is a separate pass over the
  // finished frame (see glowPass), so halos add light around the letters and never cover them.
  var pad = 0, tile = 0, atlasS = null, padS = 0, tileS = 0;
  function makeAtlas(c, glow) {
    var pd = glow ? Math.ceil(c * 0.6) : 0, T = c + pd * 2;
    var cv = document.createElement('canvas'); cv.width = T * RAMP.length; cv.height = T * LEVELS;
    var g = cv.getContext('2d');
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = (darkGround ? '400 ' : '600 ') + Math.round(c * 0.92) + 'px "Geist Mono", ui-monospace, monospace';
    for (var l = 0; l < LEVELS; l++) {
      g.fillStyle = inks[l];
      for (var k = 1; k < RAMP.length; k++) {
        var x = k * T + T / 2, y = l * T + T / 2 + c * 0.04;
        if (glow) {
          g.shadowColor = inks[l];
          g.shadowBlur = c * 0.9 * glow; g.globalAlpha = 0.6 + 0.3 * glow; g.fillText(RAMP[k], x, y); g.fillText(RAMP[k], x, y);
          g.shadowBlur = c * 0.25 * glow; g.globalAlpha = 1; g.fillText(RAMP[k], x, y);
          g.shadowBlur = 0;
        }
        g.fillText(RAMP[k], x, y);
      }
    }
    return [cv, pd, T];
  }
  function buildAtlas() {
    var a = makeAtlas(opt.cell * dpr, 0); atlas = a[0]; pad = a[1]; tile = a[2];
    var b = makeAtlas(opt.cell * dpr / 2, 0); atlasS = b[0]; padS = b[1]; tileS = b[2];
  }
  function glyph(ch, lvl, x, y) { ctx.drawImage(atlas, ch * tile, lvl * tile, tile, tile, x - pad, y - pad, tile, tile); }
  function glyphS(ch, lvl, x, y) { ctx.drawImage(atlasS, ch * tileS, lvl * tileS, tileS, tileS, x - padS, y - padS, tileS, tileS); }

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = innerWidth; H = innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    cols = Math.ceil(W / opt.cell); rows = Math.ceil(H / opt.cell);
    buildAtlas(); scanObjects(); if (!running) frame(performance.now());
  }

  // ---- objects the grain keeps clear of ---------------------------------
  function scanObjects() {
    if (document.hidden) return;
    var list = document.querySelectorAll('[data-object]');
    objects = [];
    for (var i = 0; i < list.length; i++) {
      var r = list[i].getBoundingClientRect();
      if (r.width && r.height && getComputedStyle(list[i]).visibility !== 'hidden') objects.push([r.left - 6, r.top - 6, r.right + 6, r.bottom + 6]); // a little room so cells never touch the box
    }
    var sig = objects.join(';'), moved = sig !== objSig; objSig = sig;
    if (scanHug()) moved = true;
    scanMarks();
    // a still field (reduced motion, or effects off) is drawn once, so draw again when the page moves
    if (moved && !running && cols) frame(performance.now());
  }
  var objSig = '';

  // ---- type the grain flows around ---------------------------------------
  // [data-hug] text is drawn into a half-cell mask, glyph by glyph where the page put it, so
  // the field clears only the cells the letters cover and keeps a one-cell lit edge around them.
  var hug = new Uint8Array(0), hugCv = document.createElement('canvas'), hugCtx = hugCv.getContext('2d', { willReadFrequently: true });
  var range = document.createRange(), hugSig = '';
  function scanHug() {
    var c = opt.cell, mw = cols * 2, mh = rows * 2;
    if (!mw || !mh) return;
    if (hugCv.width !== mw || hugCv.height !== mh) { hugCv.width = mw; hugCv.height = mh; }
    hugCtx.clearRect(0, 0, mw, mh); hugCtx.fillStyle = '#fff'; hugCtx.textAlign = 'center'; hugCtx.textBaseline = 'middle';
    var els = document.querySelectorAll('[data-hug]'), k = 2 / c, any = false;
    // most scans find the page unchanged, so compare a cheap signature before redrawing the mask
    var sig = cols + 'x' + rows + (darkGround ? 'd' : 'l');
    for (var e0 = 0; e0 < els.length; e0++) { var r0 = els[e0].getBoundingClientRect(), c0 = getComputedStyle(els[e0]); sig += '|' + c0.visibility + c0.opacity + r0.left + ',' + r0.top + ',' + r0.width + ',' + r0.height + ':' + els[e0].textContent; }
    if (sig === hugSig) return false;
    hugSig = sig;
    for (var e = 0; e < els.length; e++) {
      var walker = document.createTreeWalker(els[e], NodeFilter.SHOW_TEXT), node;
      while ((node = walker.nextNode())) {
        var par = node.parentElement, cs = par && getComputedStyle(par);
        if (!cs || cs.visibility === 'hidden' || cs.opacity === '0' || par.closest('.o-sr')) continue; // screen-reader copies are laid out but clipped
        var fs = parseFloat(cs.fontSize) || 14;
        hugCtx.font = cs.fontWeight + ' ' + (fs * k) + 'px ' + cs.fontFamily;
        var t = node.textContent;
        for (var q = 0; q < t.length; q++) {
          if (t[q] === ' ' || t[q] === '\n') continue;
          range.setStart(node, q); range.setEnd(node, q + 1);
          var r = range.getBoundingClientRect();
          if (r.width < 2 || r.height < 2) continue; // screen-reader copies are clipped to 1px
          hugCtx.fillText(t[q], (r.left + r.width / 2) * k, (r.top + r.height / 2) * k);
          any = true;
        }
      }
    }
    if (hug.length !== cols * rows) hug = new Uint8Array(cols * rows); else hug.fill(0);
    if (!any) return true;
    var px = hugCtx.getImageData(0, 0, mw, mh).data;
    for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++) {
      var a = 0;
      for (var dy = 0; dy < 2; dy++) for (var dx = 0; dx < 2; dx++) a += px[((j * 2 + dy) * mw + i * 2 + dx) * 4 + 3];
      if (a > 120) hug[j * cols + i] = 1;
    }
    // ring 2: one clear cell of breathing room around the letters; ring 3: a quiet lit edge past it
    for (var ring = 2; ring <= 3; ring++) for (j = 0; j < rows; j++) for (i = 0; i < cols; i++) {
      var o = j * cols + i; if (hug[o]) continue;
      for (var n = 0; n < 8; n++) {
        var ii = i + [-1, 0, 1, -1, 1, -1, 0, 1][n], jj = j + [-1, -1, -1, 0, 0, 1, 1, 1][n];
        if (ii >= 0 && jj >= 0 && ii < cols && jj < rows && hug[jj * cols + ii] === ring - 1) { hug[o] = ring; break; }
      }
    }    return true;
  }

  // ---- marks drawn by the field itself ------------------------------------
  // [data-mark] elements are empty boxes; the field fills them with its own characters, so a
  // logo is made of the same grain, lit by the same pointer, crossed by the same rings.
  var MARKS = {}, marks = [], markCache = {};
  function scanMarks() {
    var els = document.querySelectorAll('[data-mark]'), c = opt.cell, next = [];
    for (var e = 0; e < els.length; e++) {
      var el = els[e], r = el.getBoundingClientRect(), kind = el.getAttribute('data-mark');
      if (!r.width || !MARKS[kind]) continue;
      var c0 = Math.floor(r.left / c), r0 = Math.floor(r.top / c), cw = Math.ceil(r.right / c) - c0, ch = Math.ceil(r.bottom / c) - r0;
      var arg = el.getAttribute('data-arg') || '';
      var key = [kind, arg.length > 64 ? arg.length + arg.slice(-32) : arg, Math.round(r.width), Math.round(r.height), (r.left - c0 * c) | 0, (r.top - r0 * c) | 0, c].join('|');
      var m = markCache[key];
      if (!m) {
        // marks get half-size cells: four characters to each field cell, for finer detail
        var S = 4, sc = c / 2, sw = cw * 2, sh = ch * 2, cv = document.createElement('canvas'); cv.width = sw * S; cv.height = sh * S;
        var g = cv.getContext('2d', { willReadFrequently: true }); g.sub = sc;
        g.setTransform(S / sc, 0, 0, S / sc, (r.left - c0 * c) * S / sc, (r.top - r0 * c) * S / sc);
        var ready = MARKS[kind](g, r.width, r.height, arg, function () { delete markCache[key]; });
        if (ready === false) continue;
        var px = g.getImageData(0, 0, cv.width, cv.height).data, ink = new Float32Array(sw * sh), cover = new Uint8Array(cw * ch);
        for (var j = 0; j < sh; j++) for (var i = 0; i < sw; i++) {
          var acc = 0;
          for (var b = 0; b < S; b++) for (var a = 0; a < S; a++) {
            var o = ((j * S + b) * cv.width + i * S + a) * 4;
            acc += px[o + 3] / 255 * (px[o] * 0.3 + px[o + 1] * 0.59 + px[o + 2] * 0.11) / 255;
          }
          var v = acc / (S * S); ink[j * sw + i] = 1 - Math.pow(1 - v, 1.5);
          if (ink[j * sw + i] > 0.04) cover[(j >> 1) * cw + (i >> 1)] = 1;
        }
        m = markCache[key] = { ink: ink, cover: cover, cw: cw, ch: ch, sw: sw, sh: sh };
      }
      var prev = marks.find(function (x) { return x.el === el && x.key === key; });
      next.push({ el: el, key: key, c0: c0, r0: r0, m: m, t0: prev ? prev.t0 : performance.now() });
    }
    marks = next;
  }
  function markCovers(i, j) {
    for (var q = 0; q < marks.length; q++) {
      var k = marks[q], x = i - k.c0, y = j - k.r0;
      if (x >= 0 && y >= 0 && x < k.m.cw && y < k.m.ch && k.m.cover[y * k.m.cw + x]) return true;
    }
    return false;
  }
  // the mark's own characters: they breathe with the field, light under the pointer, and type in
  function drawMarks(now, t) {
    var c = opt.cell, sc = c / 2, sd = sc * dpr, nr = RAMP.length - 1, R2 = 150 * 150;
    for (var q = 0; q < marks.length; q++) {
      var k = marks[q], m = k.m, x0 = k.c0 * c, y0 = k.r0 * c;
      for (var j = 0; j < m.sh; j++) for (var i = 0; i < m.sw; i++) {
        var ink = m.ink[j * m.sw + i]; if (ink < 0.05) continue;
        if ((now - k.t0) / 700 < hash(i + 7, j + 3)) continue;
        var v = ink * (0.86 + 0.14 * noise3(i * 0.16, j * 0.16, t * 3)), lvl = ink > 0.72 ? 3 : ink > 0.42 ? 2 : 1;
        if (opt.pointer && pointerOn > 0.01) {
          var dx = x0 + i * sc - sx, dy = y0 + j * sc - sy, d2 = dx * dx + dy * dy;
          if (d2 < R2) { var f = (1 - d2 / R2) * pointerOn; v = Math.min(1, v + f * 0.3); if (f > 0.4) lvl = Math.min(3, lvl + 1); }
        }
        glyphS(Math.min(nr, 1 + ((v * nr) | 0)), lvl, (x0 + i * sc) * dpr, (y0 + j * sc) * dpr);
      }
    }
  }
  // distance to the nearest object, -1 inside one
  function objectDist(x, y) {
    var best = 1e9;
    for (var i = 0; i < objects.length; i++) {
      var o = objects[i];
      var dx = Math.max(o[0] - x, 0, x - o[2]), dy = Math.max(o[1] - y, 0, y - o[3]);
      if (dx === 0 && dy === 0) return -1;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d < best) best = d;
    }
    return best;
  }

  // ---- styles ------------------------------------------------------------
  // Each style fills V (how dense a cell is, 0..1+) and L (ink step 0..3) for the whole grid.
  var V = new Float32Array(0), L = new Uint8Array(0);
  var shooters = [], flakes = [], drops = [], nextShot = 0;
  function put(i, j, v, l) {
    if (i < 0 || j < 0 || i >= cols || j >= rows) return;
    var k = j * cols + i; if (v > V[k]) V[k] = v; if (l > L[k]) L[k] = l;
  }
  function spawnShooter(x, y) {
    var right = x == null ? Math.random() < 0.5 : x < W / 2; // travels right when it starts on the left
    var ang = 0.3 + Math.random() * 0.35;
    shooters.push({
      i: x == null ? (right ? Math.random() * cols * 0.6 : cols * 0.4 + Math.random() * cols * 0.6) : x / opt.cell,
      j: y == null ? Math.random() * rows * 0.35 : y / opt.cell,
      dx: Math.cos(ang) * (right ? 1 : -1), dy: Math.sin(ang),
      sp: 55 + Math.random() * 45, len: 9 + Math.random() * 12
    });
  }
  var STYLES = {
    drift: function (t) {
      var thr = 0.62 - opt.density * 0.5;
      for (var j = 0, k = 0; j < rows; j++) for (var i = 0; i < cols; i++, k++) {
        var n = noise3(i * 0.055, j * 0.075, t) * 0.65 + noise3(i * 0.16 + 31, j * 0.2 + 7, t * 1.7) * 0.35;
        V[k] = (n - thr) / (1 - thr); L[k] = V[k] > 0.85 ? 1 : 0;
      }
    },
    night: function (t, now, dt) {
      var many = 0.988 - opt.density * 0.03;
      var bandC = rows * 0.15, bandW = rows * 0.2;
      for (var j = 0, k = 0; j < rows; j++) for (var i = 0; i < cols; i++, k++) {
        var h = hash(i, j), v = 0, l = 0;
        // a faint band of dust across the sky
        var b = (j - (bandC + i * rows / cols * 0.6)) / bandW, band = Math.exp(-b * b);
        if (band > 0.05) { var n = noise3(i * 0.09, j * 0.12, t * 0.25); v = Math.max(0, (n - 0.5) * 1.4) * band * 0.45; }
        if (h > many) {
          var tw = 0.5 + 0.5 * Math.sin(t * (6 + h * 40) + h * 999);
          v = Math.max(v, 0.12 + tw * 0.35); l = 1;
          if (h > 0.9975) { v = 0.55 + tw * 0.45; l = tw > 0.6 ? 3 : 2; }
        }
        V[k] = v; L[k] = l;
      }
      if (now > nextShot) { spawnShooter(); nextShot = now + 900 + Math.random() * (5200 - opt.density * 3000); }
      for (var s = shooters.length - 1; s >= 0; s--) {
        var o = shooters[s]; o.i += o.dx * o.sp * dt; o.j += o.dy * o.sp * dt;
        for (var q = 0; q < o.len; q++) {
          var f = 1 - q / o.len;
          put(Math.round(o.i - o.dx * q), Math.round(o.j - o.dy * q), 0.25 + f * 0.9, q === 0 ? 3 : f > 0.6 ? 2 : 1);
        }
        if (o.j - o.len > rows || o.i < -o.len || o.i > cols + o.len) shooters.splice(s, 1);
      }
    },
    rain: function (t, now, dt) {
      if (drops.length !== cols) { drops = []; for (var c = 0; c < cols; c++) drops.push({ y: Math.random() * rows * 2 - rows, sp: 8 + Math.random() * 22, len: 6 + Math.random() * 18 }); }
      V.fill(0); L.fill(0);
      var gate = 0.05 + (1 - opt.density) * 0.5; // share of columns left dry
      for (var i = 0; i < cols; i++) {
        var d = drops[i]; d.y += d.sp * dt * (0.4 + opt.speed * 0.12);
        if (d.y - d.len > rows) { d.y = -Math.random() * rows * 0.6; d.sp = 8 + Math.random() * 22; d.len = 6 + Math.random() * 18; }
        if (hash(i, 7) < gate) continue;
        for (var q = 0; q < d.len; q++) {
          var f = 1 - q / d.len, jj = Math.floor(d.y) - q;
          put(i, jj, 0.15 + f * 0.75 * (0.6 + 0.4 * hash(i, jj + ((t * 8) | 0))), q === 0 ? 3 : q < 3 ? 2 : 0);
        }
      }
    },
    tide: function (t) {
      var amp = 2 + opt.density * 5;
      for (var i = 0; i < cols; i++) {
        var surf = rows * 0.5 + amp * Math.sin(i * 0.07 + t * 4) + amp * 0.6 * Math.sin(i * 0.023 - t * 2.6) + 1.2 * noise3(i * 0.2, 0, t * 3);
        for (var j = 0; j < rows; j++) {
          var k = j * cols + i, depth = j - surf, v = 0, l = 0;
          if (depth > -0.6 && depth < 0.8) { v = 0.95; l = 2; }
          else if (depth > 0) {
            var n = noise3(i * 0.08 - t * 0.6, j * 0.25, t * 0.8);
            v = Math.max(0, n - 0.18 - depth * 0.008) * 1.6; l = depth < 4 ? 1 : 0;
          } else if (depth > -2.5 && noise3(i * 0.5, t * 6, 3) > 0.72) { v = 0.25; }
          V[k] = v; L[k] = l;
        }
      }
    },
    contour: function (t) {
      var steps = 6 + opt.density * 10;
      for (var j = 0, k = 0; j < rows; j++) for (var i = 0; i < cols; i++, k++) {
        var n = noise3(i * 0.028, j * 0.04, t * 0.35) * 0.75 + noise3(i * 0.07, j * 0.1, t * 0.5 + 9) * 0.25;
        var f = n * steps, fr = f - Math.floor(f), dd = Math.min(fr, 1 - fr);
        var major = (Math.floor(f + 0.5) % 4) === 0;
        if (dd < 0.11) { V[k] = (major ? 0.75 : 0.35) + (0.11 - dd) * 2; L[k] = major ? 2 : 0; }
        else { V[k] = 0; L[k] = 0; }
      }
    },
    snow: function (t, now, dt) {
      var want = Math.round(cols * rows * (0.004 + opt.density * 0.02));
      while (flakes.length < want) flakes.push({ x: Math.random() * cols, y: Math.random() * rows, sp: 2 + Math.random() * 5, ph: Math.random() * 6.3, big: Math.random() < 0.2 });
      if (flakes.length > want) flakes.length = want;
      V.fill(0); L.fill(0);
      for (var s = 0; s < flakes.length; s++) {
        var f = flakes[s]; f.y += f.sp * dt * (0.4 + opt.speed * 0.12); f.x += Math.sin(t * 3 + f.ph) * dt * 1.5;
        if (f.y > rows) { f.y = -1; f.x = Math.random() * cols; }
        put(Math.round(f.x), Math.round(f.y), f.big ? 0.75 : 0.3, f.big ? 2 : 1);
      }
      // a quiet drift along the bottom
      for (var i = 0; i < cols; i++) {
        var hgt = 1.5 + 1.5 * noise3(i * 0.06, 0, 5);
        for (var q = 0; q < hgt; q++) put(i, rows - 1 - q, 0.5 - q * 0.12, 0);
      }
    }
  };

  // ---- drawing -----------------------------------------------------------
  function frame(now) {
    var dt = lastFrame ? Math.min(0.1, (now - lastFrame) / 1000) : 1 / 60; lastFrame = now;
    var t = (now - start) / 1000 * (0.04 + opt.speed * 0.035);
    var c = opt.cell, cd = c * dpr;
    ctx.fillStyle = ground; ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (!atlas || !cols) return;
    if (V.length !== cols * rows) { V = new Float32Array(cols * rows); L = new Uint8Array(cols * rows); drops = []; }
    (STYLES[opt.style] || STYLES.drift)(t, now, dt);

    sx += (px - sx) * 0.35; sy += (py - sy) * 0.35;
    pointerOn += (pointerTarget - pointerOn) * 0.12;
    var R = 150, R2 = R * R;
    var ringNow = [];
    rings = rings.filter(function (r) { return (now - r.t0) / 1000 < r.life; });
    for (var q = 0; q < rings.length; q++) {
      var age = (now - rings[q].t0) / 1000;
      ringNow.push([rings[q].x, rings[q].y, age * rings[q].v, 1 - age / rings[q].life, rings[q].s]);
    }

    var nr = RAMP.length - 1;
    for (var j = 0, k = 0; j < rows; j++) {
      var y = j * c + c / 2;
      for (var i = 0; i < cols; i++, k++) {
        var x = i * c + c / 2;
        var edge = false;
        if (reveal < 1) {
          var s0 = intro.S && intro.S.length === cols * rows ? intro.S[k] : hash(i, j);
          if (s0 > reveal && !(intro.kind === 'stars' && L[k] >= 2)) continue;
          edge = reveal - s0 < EDGE;
        }
        var od = objects.length ? objectDist(x, y) : 1e9;
        if (od < 0) continue;
        var hg = hug.length === cols * rows ? hug[k] : 0;
        if (hg === 1 || hg === 2) continue;
        var v = V[k], lvl = L[k];
        if (od < c * 0.5) v = Math.max(v, 0.16); // one quiet cell of edge, so objects sit in the field
        if (hg === 3) { v = Math.max(v, 0.2); } // a quiet edge, one cell away from the letters
        if (marks.length && markCovers(i, j)) continue; // the mark draws its own, finer characters here
        if (opt.pointer && pointerOn > 0.01) {
          var dx = x - sx, dy = y - sy, d2 = dx * dx + dy * dy;
          if (d2 < R2) {
            var f = (1 - d2 / R2) * pointerOn;
            v += f * (v > 0.05 ? 0.75 : 0.35); lvl = Math.max(lvl, f > 0.6 ? 3 : f > 0.3 ? 2 : 1);
          }
        }
        for (var m = 0; m < ringNow.length; m++) {
          var rg = ringNow[m], ex = x - rg[0], ey = y - rg[1];
          var dd = Math.abs(Math.sqrt(ex * ex + ey * ey) - rg[2]), band = 26 * rg[4];
          if (dd < band) { var g2 = (1 - dd / band) * rg[3]; v += g2 * 1.1; lvl = Math.max(lvl, g2 > 0.5 ? 3 : g2 > 0.2 ? 2 : 1); }
        }
        if (edge) { v = Math.max(v, 0.45 + hash(j, i) * 0.5); lvl = 3; }
        if (v <= 0.02) continue;
        var ch = Math.min(nr, 1 + ((v * nr) | 0));
        glyph(ch, lvl, i * cd, j * cd);
      }
    }
    if (intro.streaks.length) { drawStreaks(now); if (now - intro.w0 > intro.warpDur) intro.streaks = []; }
    if (marks.length) drawMarks(now, t);
    glowPass();
  }

  // Bloom: shrink the frame, blur it a little, and add it back on top with 'lighter', twice
  // (a tight halo and a wide one). Cores stay crisp because light is only ever added.
  var g1 = document.createElement('canvas'), g1x = g1.getContext('2d'), g2 = document.createElement('canvas'), g2x = g2.getContext('2d');
  var g3 = document.createElement('canvas'), g3x = g3.getContext('2d');
  function glowPass() {
    var amt = darkGround ? Math.min(1, opt.bloom || 0) : 0;
    if (amt <= 0) return;
    var w = Math.ceil(canvas.width / 4), hh = Math.ceil(canvas.height / 4);
    if (g1.width !== w || g1.height !== hh) { g1.width = g2.width = w; g1.height = g2.height = hh; g3.width = Math.ceil(w / 2); g3.height = Math.ceil(hh / 2); }
    g1x.drawImage(canvas, 0, 0, w, hh);
    g2x.clearRect(0, 0, w, hh); g2x.filter = 'blur(' + (1.5 * dpr) + 'px)'; g2x.drawImage(g1, 0, 0); g2x.filter = 'none';
    g3x.clearRect(0, 0, g3.width, g3.height); g3x.filter = 'blur(' + (2.5 * dpr) + 'px)'; g3x.drawImage(g1, 0, 0, g3.width, g3.height); g3x.filter = 'none';
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.imageSmoothingEnabled = true;
    ctx.globalAlpha = 0.7 * amt; ctx.drawImage(g2, 0, 0, canvas.width, canvas.height);
    ctx.globalAlpha = 0.5 * amt; ctx.drawImage(g3, 0, 0, canvas.width, canvas.height);
    ctx.restore();
  }



  function loop(now) {
    raf = requestAnimationFrame(loop);
    var budget = 1000 / (opt.cap || 60);
    if (now - last < budget - 1.5) return; // hold the cap (60 fps by default) on faster screens
    last = now;
    if (reveal < 1) reveal = now < intro.t0 ? 0 : Math.min(1, (now - intro.t0) / intro.dur * (1 + EDGE));
    var c0 = performance.now(); frame(now); fps.cost = performance.now() - c0;
    fps.n++; if (now - fps.t0 >= 1000) { fps.value = Math.round(fps.n * 1000 / (now - fps.t0)); fps.n = 0; fps.t0 = now;
      // a device that can't keep up: three slow seconds in a row, then say so once
      if ((opt.cap || 60) >= 60 && fps.value < 42 && !document.hidden) { if (++fps.slow === 3 && onSlow) onSlow(fps.value); } else fps.slow = 0; }
  }
  function play() {
    if (running || document.hidden) return;
    if (reduced.matches || opt.cap === 0) { reveal = 1; intro.streaks = []; frame(performance.now()); return; }
    running = true; last = 0; lastFrame = 0; raf = requestAnimationFrame(loop);
  }
  function pause() { running = false; cancelAnimationFrame(raf); }

  // ---- input -------------------------------------------------------------
  addEventListener('pointermove', function (e) {
    px = e.clientX; py = e.clientY; if (sx < -999) { sx = px; sy = py; } pointerTarget = 1;
  }, { passive: true });
  document.addEventListener('pointerleave', function () { pointerTarget = 0; });
  addEventListener('blur', function () { pointerTarget = 0; });
  addEventListener('pointerdown', function (e) {
    pressX = e.clientX; pressY = e.clientY;
    if (opt.ripple) pulse(e.clientX, e.clientY, 1);
    if (opt.style === 'night' && !(e.target.closest && e.target.closest('[data-object]'))) spawnShooter(e.clientX, e.clientY);
  }, { passive: true });
  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', function () { document.hidden ? pause() : play(); });
  new MutationObserver(function () { readTheme(); if (!running) frame(performance.now()); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  setInterval(scanObjects, 200); // parts move as they load, so look again often but cheaply

  function pulse(x, y, s) {
    if (reduced.matches) return;
    s = s == null ? 1 : s;
    rings.push({ x: x, y: y, t0: performance.now(), v: 520 + 380 * s, life: 0.9 + 0.5 * s, s: 0.5 + 0.5 * s });
    if (rings.length > 12) rings.shift();
  }

  window.Grain = {
    mount: function (parent) {
      (parent || document.body).prepend(canvas);
      readTheme(); resize();
      if (document.fonts) document.fonts.ready.then(function () { markCache = {}; buildAtlas(); });
      play();
    },
    set: function (o) {
      var rebuild = o.cell != null && o.cell !== opt.cell;
      var reglow = o.bloom != null && o.bloom !== opt.bloom;
      var restyle = o.style && o.style !== opt.style && cols;
      var capped = o.cap != null && o.cap !== opt.cap;
      for (var k in o) if (o[k] != null) opt[k] = o[k];
      if (rebuild) resize();
      // a new style arrives with its own entrance
      if (restyle) { shooters = []; flakes = []; drops = []; if (!reduced.matches && opt.cap !== 0) startIntro('match'); }
      if (capped) { pause(); play(); }
      if (reglow && !running) frame(performance.now());
      if (!running) frame(performance.now());
    },
    pulse: pulse,
    intro: function (kind, x, y) { if (reduced.matches || opt.cap === 0) { reveal = 1; return 0; } var ms = startIntro(kind || 'scatter', x, y); play(); return ms; },
    onSlow: function (f) { onSlow = f; },
    rescan: scanObjects,
    marks: MARKS,
    theme: readTheme,
    styles: Object.keys(STYLES),
    fps: function () { return { fps: fps.value, ms: +(fps.cost || 0).toFixed(2) }; }
  };
})();
