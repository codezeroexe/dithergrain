/* Grain field: a full-screen field of characters, drawn at up to 60 fps.
   Styles: drift, night, rain, tide, contour, snow, koi.
   Every page element ([data-object] boxes and [data-hug] text) sits on a plate of plain ground
   with the same clear space on every side, so the field stops at one even distance from
   everything. The pointer brightens the field, and a press sends a ring outwards. */
(function () {
  'use strict';
  var RAMP = ' .:-=+*#%@';
  var LEVELS = 4; // ink steps: idle grain -> full ink

  var canvas = document.createElement('canvas');
  canvas.className = 'grain';
  canvas.setAttribute('aria-hidden', 'true');
  var ctx = canvas.getContext('2d', { alpha: false });

  var opt = { color: false, cell: 12, speed: 5, pointer: true, density: 0.5, style: 'drift', motion: 1, cap: 60, bloom: 0, ripple: false, clear: 12 };
  var darkGround = true;
  var dpr = 1, W = 0, H = 0, cols = 0, rows = 0;
  var atlas = null, ground = '#000', inks = [];
  var px = -9999, py = -9999, sx = -9999, sy = -9999, pointerOn = 0, pointerTarget = 0;
  var rings = [];
  var start = performance.now(), last = 0, lastFrame = 0, running = false, raf = 0;
  var reduced = matchMedia('(prefers-reduced-motion: reduce)');
  var fps = { n: 0, t0: 0, value: 0, slow: 0 };
  var onSlow = null;

  // ---- entrances -----------------------------------------------------------
  // An entrance is the background's own world starting up, not a mask over it: each style reads
  // `ent` (0 at the start, 1 once settled) and plays its own opening.
  //   night:   stars light up from the middle outwards, each with a flare, the dust band comes
  //            up, then two shooting stars cross.
  //   rain:    a few drops, then the shower builds column by column and splashes on the ground.
  //   tide:    the sea rises from below the page to its line, waves settling as it comes.
  //   contour: the map is drawn line by line, lowest ground first, each line with a bright pen.
  //   snow:    the first flakes fall from the top into an empty sky; the drift builds up.
  //   drift:   fog condenses out of nothing, its edges glinting as it forms.
  //   koi:     a drop rings out on still water, the light on the water comes up, the fish swim in.
  //   embers:  one spark lands in the middle, catches, and the fire spreads to both sides.
  //   orbit:   the sun ignites, each orbit is traced from the inside out, each planet set on it.
  //   aurora:  the stars come out, then the lights unfurl across the sky from the left.
  var ent = 1, entT0 = 0, entDur = 0, fired = {};
  var ENT_DUR = { drift: 2200, night: 2600, rain: 2300, tide: 2600, contour: 2800, snow: 2800, koi: 2800, embers: 2800, orbit: 3200, aurora: 3200 };
  function ease(x) { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }
  function seg(a, b) { return ease((ent - a) / (b - a)); }
  function startIntro(kind) {
    var k = opt.motion || 1;
    entDur = (ENT_DUR[opt.style] || 2400) * k * (kind === 'quick' ? 0.5 : 1);
    entT0 = performance.now(); ent = 0; fired = {};
    if (PREP[opt.style]) PREP[opt.style]();
    return entDur;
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
    var pd = glow ? Math.ceil(c * 0.6) : 0, T = c + pd * 2, nh = opt.color && !glow ? NH : 1;
    var cv = document.createElement('canvas'); cv.width = T * RAMP.length; cv.height = T * LEVELS * nh;
    var g = cv.getContext('2d');
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = (darkGround ? '400 ' : '600 ') + Math.round(c * 0.92) + 'px "Geist Mono", ui-monospace, monospace';
    for (var l = 0; l < LEVELS * nh; l++) {
      g.fillStyle = l < LEVELS ? inks[l] : tinted((l / LEVELS) | 0, l % LEVELS);
      for (var k = 1; k < RAMP.length; k++) {
        var x = k * T + T / 2, y = l * T + T / 2 + c * 0.04;
        if (glow) {
          g.shadowColor = g.fillStyle;
          g.shadowBlur = c * 0.9 * glow; g.globalAlpha = 0.6 + 0.3 * glow; g.fillText(RAMP[k], x, y); g.fillText(RAMP[k], x, y);
          g.shadowBlur = c * 0.25 * glow; g.globalAlpha = 1; g.fillText(RAMP[k], x, y);
          g.shadowBlur = 0;
        }
        g.fillText(RAMP[k], x, y);
      }
    }
    return [cv, pd, T];
  }
  // Color mode: each cell can carry a hue. Hue 0 is the plain ink; the rest are tinted inks at the
  // same four steps, lighter on dark ground and darker on light ground, so contrast stays the same.
  //            1 deep water, 2 cyan, 3 orange, 4 red, 5 green, 6 gold, 7 pink, 8 violet, 9 teal, 10 ice, 11 cream
  var HUES = [null, [250, 0.13], [205, 0.12], [55, 0.17], [27, 0.19], [150, 0.15], [85, 0.15], [355, 0.15], [305, 0.15], [178, 0.11], [230, 0.05], [90, 0.05]];
  var NH = HUES.length;
  function tinted(h, l) {
    var Ld = [0.5, 0.68, 0.76, 0.9], Ll = [0.56, 0.48, 0.41, 0.33], C = [0.6, 0.85, 1, 0.8];
    return 'oklch(' + (darkGround ? Ld : Ll)[l] + ' ' + (HUES[h][1] * C[l]).toFixed(3) + ' ' + HUES[h][0] + ')';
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
    cols = Math.ceil(W / opt.cell); rows = Math.ceil(H / opt.cell); U = 12 / opt.cell;
    V = new Float32Array(cols * rows); L = new Uint8Array(cols * rows); HC = new Uint8Array(cols * rows);
    drops = []; flakes = []; fish = []; pads = []; sparks = [];
    buildAtlas(); plateSig = ''; scanObjects(); if (!running) frame(performance.now());
  }

  // ---- plates: the clear space around everything on the page ----------------
  // Boxes ([data-object]) and text ([data-hug], line by line) each get a plate of plain ground,
  // `opt.clear` px larger on every side, drawn over the field. The field ends exactly there.
  var plates = [], plateSig = '', range = document.createRange();
  function shown(el) {
    for (var e = el; e && e !== document.body; e = e.parentElement) {
      var cs = getComputedStyle(e);
      if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity < 0.05) return false;
    }
    return true;
  }
  function scanObjects() {
    if (document.hidden) return;
    var P = opt.clear, next = [], i, r;
    var boxes = document.querySelectorAll('[data-object]');
    for (i = 0; i < boxes.length; i++) {
      r = boxes[i].getBoundingClientRect();
      if (r.width && r.height && shown(boxes[i])) next.push([r.left - P, r.top - P, r.right + P, r.bottom + P]);
    }
    var texts = document.querySelectorAll('[data-hug]');
    for (i = 0; i < texts.length; i++) {
      if (!shown(texts[i])) continue;
      range.selectNodeContents(texts[i]);
      var rs = range.getClientRects(), lines = [];
      for (var q = 0; q < rs.length; q++) {
        r = rs[q]; if (r.width < 2 || r.height < 2) continue; // screen-reader copies are clipped to 1px
        var hit = null;
        for (var n = 0; n < lines.length; n++) { var l = lines[n]; if (Math.min(l[3], r.bottom) - Math.max(l[1], r.top) > Math.min(l[3] - l[1], r.height) * 0.5) { hit = l; break; } }
        if (hit) { hit[0] = Math.min(hit[0], r.left); hit[1] = Math.min(hit[1], r.top); hit[2] = Math.max(hit[2], r.right); hit[3] = Math.max(hit[3], r.bottom); }
        else lines.push([r.left, r.top, r.right, r.bottom]);
      }
      lines.forEach(function (l) { next.push([l[0] - P, l[1] - P, l[2] + P, l[3] + P]); });
    }
    var sig = next.map(function (p) { return p.map(Math.round).join(','); }).join(';');
    var moved = sig !== plateSig; plateSig = sig; plates = next;
    scanMarks();
    // a still field (reduced motion, or effects off) is drawn once, so draw again when the page moves
    if (moved && !running && cols) frame(performance.now());
  }
  // a cell is skipped only when it sits wholly inside a plate; the plate itself cuts the rest
  function underPlate(x0, y0, x1, y1) {
    for (var i = 0; i < plates.length; i++) { var p = plates[i]; if (x0 >= p[0] && y0 >= p[1] && x1 <= p[2] && y1 <= p[3]) return true; }
    return false;
  }
  function drawPlates() {
    if (!plates.length) return;
    ctx.save(); ctx.fillStyle = ground; ctx.beginPath();
    for (var i = 0; i < plates.length; i++) {
      var p = plates[i], x = p[0] * dpr, y = p[1] * dpr, w = (p[2] - p[0]) * dpr, hh = (p[3] - p[1]) * dpr, rr = Math.min(10 * dpr, w / 2, hh / 2);
      if (ctx.roundRect) ctx.roundRect(x, y, w, hh, rr); else ctx.rect(x, y, w, hh);
    }
    ctx.fill(); ctx.restore();
  }
  function insidePlate(x, y) {
    for (var i = 0; i < plates.length; i++) { var p = plates[i]; if (x >= p[0] && x <= p[2] && y >= p[1] && y <= p[3]) return true; }
    return false;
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
  // ---- styles ------------------------------------------------------------
  // Each style fills V (how dense a cell is, 0..1+) and L (ink step 0..3) for the whole grid.
  var V = new Float32Array(0), L = new Uint8Array(0), HC = new Uint8Array(0), brush = 0;
  // Cell size sets the detail, not the size of things: every shape, distance and speed below is
  // given for 12 px cells and multiplied by U, so smaller cells draw the same fish, waves and planets
  // with more characters. Scattered points (stars) keep the same count per area of the page.
  var U = 1;
  function sparse(th) { return 1 - (1 - th) / (U * U); }
  var shooters = [], flakes = [], drops = [], splashes = [], nextShot = 0;
  var fish = [], pads = [], drips = [], food = null, nextDrip = 0;
  function put(i, j, v, l, hu) {
    i = Math.round(i); j = Math.round(j);
    if (i < 0 || j < 0 || i >= cols || j >= rows) return;
    var k = j * cols + i; if (v > V[k]) { V[k] = v; HC[k] = hu == null ? brush : hu; } if (l > L[k]) L[k] = l;
  }
  function setCell(i, j, v, l, hu) {
    i = Math.round(i); j = Math.round(j);
    if (i < 0 || j < 0 || i >= cols || j >= rows) return;
    var k = j * cols + i; V[k] = v; L[k] = l; HC[k] = hu == null ? brush : hu;
  }
  function angTo(from, to) { var d = to - from; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; }
  function spawnShooter(x, y) {
    var right = x == null ? Math.random() < 0.5 : x < W / 2; // travels right when it starts on the left
    var ang = 0.3 + Math.random() * 0.35;
    shooters.push({
      i: x == null ? (right ? Math.random() * cols * 0.6 : cols * 0.4 + Math.random() * cols * 0.6) : x / opt.cell,
      j: y == null ? Math.random() * rows * 0.35 : y / opt.cell,
      dx: Math.cos(ang) * (right ? 1 : -1), dy: Math.sin(ang),
      sp: (55 + Math.random() * 45) * U, len: (9 + Math.random() * 12) * U
    });
  }
  function newDrop(i, top) {
    var near = hash(i, 3) > 0.62; // near drops are long, fast and bright; far ones short and dim
    return { y: top ? -Math.random() * rows * 0.25 - 2 : Math.random() * rows * 2 - rows, sp: (near ? 26 + Math.random() * 14 : 10 + Math.random() * 10) * U, len: (near ? 10 + Math.random() * 12 : 4 + Math.random() * 6) * U, near: near };
  }
  function newFish(edge) {
    var a, x, y;
    if (edge) { // somewhere just off the page, heading in
      var side = Math.random() * 4 | 0;
      x = side === 0 ? -12 * U : side === 1 ? cols + 12 * U : Math.random() * cols;
      y = side === 2 ? -12 * U : side === 3 ? rows + 12 * U : Math.random() * rows;
      a = Math.atan2(rows / 2 - y, cols / 2 - x) + (Math.random() - 0.5) * 0.8;
    } else { x = Math.random() * cols; y = Math.random() * rows; a = Math.random() * 6.28; }
    return { x: x, y: y, a: a, sp: (2.4 + Math.random() * 2.2) * U, len: (13 + Math.random() * 7) * U, w: (1.9 + Math.random() * 0.8) * U, ph: Math.random() * 6.3, seed: Math.random() * 500, wd: Math.random() * 100, kind: Math.random() * 4 | 0 };
  }
  // what each style resets when its entrance starts
  var PREP = {
    night: function () { shooters = []; },
    rain: function () { drops = []; for (var c = 0; c < cols; c++) drops.push(newDrop(c, true)); splashes = []; },
    snow: function () { flakes.forEach(function (f) { f.y = -Math.random() * rows * 0.3 - 1 + (Math.random() < 0.4 ? Math.random() * rows * 0.35 : 0); }); },
    koi: function () { fish = []; drips = []; food = null; },
    embers: function () { sparks = []; },
    orbit: function () { comets = []; },
    aurora: function () { surges = []; }
  };
  var sparks = [], comets = [], surges = [], nextSurge = 0;
  function newSpark(x, y, kick) {
    return { x: x, y: y, vx: (Math.random() - 0.5) * (kick ? 14 : 3) * U, vy: -(6 + Math.random() * 14) * (kick ? 1.4 : 1) * U, life: 1.2 + Math.random() * 2.2, age: 0, ph: Math.random() * 9 };
  }
  // the planets: distance (share of the system's size), size in cells, hue, ring, moon
  var PLANETS = [[0.17, 0.9, 3], [0.3, 1.5, 2], [0.45, 1.3, 4], [0.66, 2.6, 6, 1], [0.86, 1.8, 1, 0, 1]];
  function orbitFrame() {
    var wide = cols > rows * 1.4, R = Math.min(cols * (wide ? 0.3 : 0.44), rows * 0.86), cx = cols * (wide ? 0.7 : 0.5), cy = rows * 0.5;
    return { R: R, cx: cx, cy: cy, k: 0.5 };
  }
  var STYLES = {
    // fog: banks that drift sideways and thin out; during the entrance it condenses from nothing
    drift: function (t) {
      var thr = 0.62 - opt.density * 0.5, e = ent < 1 ? ease(ent) : 1, th = thr + (1.12 - thr) * (1 - e);
      for (var j = 0, k = 0; j < rows; j++) for (var i = 0; i < cols; i++, k++) {
        var x = i / U, y = j / U;
        var n = noise3(x * 0.05 + t * 0.5, y * 0.075, t) * 0.62 + noise3(x * 0.14 + 31 - t * 0.3, y * 0.19 + 7, t * 1.7) * 0.3 + noise3(x * 0.4, y * 0.5, t * 3) * 0.08;
        var v = (n - th) / (1 - th);
        V[k] = v; L[k] = v > 0.9 ? 2 : v > 0.6 ? 1 : 0;
        if (v > 0) { var hn = noise3(x * 0.018 + 50, y * 0.03, t * 0.4); HC[k] = hn < 0.42 ? 8 : hn < 0.56 ? 7 : 1; }
        if (e < 1 && v > 0 && v < 0.16) { V[k] = 0.4; L[k] = 2; } // the forming edge glints
      }
    },
    night: function (t, now, dt) {
      var many = sparse(0.988 - opt.density * 0.03), bright = sparse(0.9975);
      var bandC = rows * 0.15, bandW = rows * 0.2, band0 = ent < 1 ? seg(0.35, 0.95) : 1;
      var far = Math.hypot(cols / 2, rows / 2) || 1;
      V.fill(0); L.fill(0);
      for (var j = 0, k = 0; j < rows; j++) for (var i = 0; i < cols; i++, k++) {
        var h = hash(i, j), v = 0, l = 0;
        // a faint band of dust across the sky
        var b = (j - (bandC + i * rows / cols * 0.6)) / bandW, band = Math.exp(-b * b) * band0;
        if (band > 0.05) { var n = noise3(i / U * 0.09, j / U * 0.12, t * 0.25); v = Math.max(0, (n - 0.5) * 1.4) * band * 0.45; HC[k] = n > 0.62 ? 7 : 8; }
        if (h > many) {
          var tw = 0.5 + 0.5 * Math.sin(t * (6 + h * 40) + h * 999), sv = 0.12 + tw * 0.35, sl = 1;
          if (h > bright) { sv = 0.55 + tw * 0.45; sl = tw > 0.6 ? 3 : 2; if (tw > 0.9) { put(i - 1, j, 0.2, 1); put(i + 1, j, 0.2, 1); } }
          if (ent < 1) { // lit from the middle outwards, each star with a short flare
            var ti = 0.06 + 0.6 * (Math.hypot(i - cols / 2, j - rows / 2) / far * 0.7 + hash(j, i) * 0.3), age = ent - ti;
            if (age < 0) sv = 0; else if (age < 0.1) { sv = 1 - age * 4; sl = 3; }
          }
          if (sv > v) { v = sv; l = sl; HC[k] = h > bright ? (hash(j, i) > 0.5 ? 6 : 10) : hash(j, i) > 0.7 ? 10 : 0; }
        }
        if (v > V[k]) V[k] = v; if (l > L[k]) L[k] = l;
      }
      if (ent < 1) {
        if (ent > 0.55 && !fired.a) { fired.a = 1; spawnShooter(); spawnShooter(); }
        if (ent > 0.8 && !fired.b) { fired.b = 1; spawnShooter(); }
        nextShot = now + 2500;
      } else if (now > nextShot) { spawnShooter(); nextShot = now + 900 + Math.random() * (5200 - opt.density * 3000); }
      for (var s = shooters.length - 1; s >= 0; s--) {
        var o = shooters[s]; o.i += o.dx * o.sp * dt; o.j += o.dy * o.sp * dt;
        for (var q = 0; q < o.len; q++) {
          var f = 1 - q / o.len;
          put(o.i - o.dx * q, o.j - o.dy * q, 0.25 + f * 0.9, q === 0 ? 3 : f > 0.6 ? 2 : 1, q < 2 ? 11 : 6);
        }
        if (o.j - o.len > rows || o.i < -o.len || o.i > cols + o.len) shooters.splice(s, 1);
      }
    },
    rain: function (t, now, dt) {
      if (drops.length !== cols) { drops = []; for (var c = 0; c < cols; c++) drops.push(newDrop(c, false)); }
      V.fill(0); L.fill(0);
      var gate = 0.05 + (1 - opt.density) * 0.5; // share of columns left dry
      var on = ent < 1 ? seg(0, 0.75) : 1, sp = 0.4 + opt.speed * 0.12;
      for (var i = 0; i < cols; i++) {
        if (hash(i, 7) > (1 - gate) / U) continue; // finer columns: fewer of them wet, so the rain stays as heavy
        if (hash(i, 11) > on) continue; // the shower builds column by column
        var d = drops[i]; d.y += d.sp * dt * sp;
        if (d.y - d.len > rows) { drops[i] = d = newDrop(i, true); }
        if (d.y >= rows && !d.hit) { d.hit = 1; if (d.near || hash(i, (now / 97) | 0) > 0.6) splashes.push({ i: i, t0: now }); }
        if (d.y < rows) d.hit = 0;
        for (var q = 0; q < d.len; q++) {
          var f = 1 - q / d.len, jj = Math.floor(d.y) - q;
          put(i, jj, (d.near ? 0.25 : 0.12) + f * (d.near ? 0.75 : 0.35), q === 0 ? (d.near ? 3 : 1) : q < 3 && d.near ? 2 : 0, d.near ? 2 : 1);
        }
      }
      // splashes where drops land
      for (var s = splashes.length - 1; s >= 0; s--) {
        var a = (now - splashes[s].t0) / 320; if (a > 1) { splashes.splice(s, 1); continue; }
        var x = splashes[s].i, r = (1 + a * 2.5) * U, y = rows - 1 - Math.sin(a * Math.PI) * 1.2 * U;
        put(x - r, y, 0.5 * (1 - a), 1, 2); put(x + r, y, 0.5 * (1 - a), 1, 2);
        if (a < 0.4) put(x, rows - 1, 0.6, 2, 2);
      }
      if (splashes.length > 120) splashes.splice(0, splashes.length - 120);
    },
    tide: function (t) {
      var e = ent < 1 ? ease(ent) : 1;
      var amp = (2 + opt.density * 5) * (1 + (1 - e) * 0.8) * U, level = rows * (1.08 - 0.58 * e);
      for (var i = 0; i < cols; i++) {
        var x = i / U, w1 = Math.sin(x * 0.07 + t * 4), surf = level + amp * w1 + amp * 0.6 * Math.sin(x * 0.023 - t * 2.6) + 1.2 * U * noise3(x * 0.2, 0, t * 3);
        var crest = w1 > 0.82; // spray flies off the tops of the waves
        for (var j = 0; j < rows; j++) {
          var k = j * cols + i, depth = j - surf, v = 0, l = 0;
          if (depth > -0.6 && depth < 0.8) { v = 0.95; l = 3; }
          else if (depth > 0) {
            var n = noise3(x * 0.08 - t * 0.6, j / U * 0.25, t * 0.8);
            v = Math.max(0, n - 0.18 - depth / U * 0.008) * 1.6; l = depth < 3 * U ? 2 : depth < 8 * U ? 1 : 0;
          } else if (depth > -2.5 * U && noise3(x * 0.5, t * 6, 3) > 0.72) { v = 0.25; l = 1; }
          else if (crest && depth > -4 * U && hash(i, j + ((t * 20) | 0)) > 0.86) { v = 0.3; l = 1; }
          V[k] = v; L[k] = l; HC[k] = depth > -0.6 && depth < 0.8 ? 11 : depth > 3 * U ? 1 : depth > 0 ? 9 : 0;
        }
      }
    },
    contour: function (t) {
      var steps = 6 + opt.density * 10, e = ent < 1 ? ent * 1.15 : 9;
      for (var j = 0, k = 0; j < rows; j++) for (var i = 0; i < cols; i++, k++) {
        var x = i / U, y = j / U, n = noise3(x * 0.028, y * 0.04, t * 0.35) * 0.75 + noise3(x * 0.07, y * 0.1, t * 0.5 + 9) * 0.25;
        var f = n * steps, fr = f - Math.floor(f), dd = Math.min(fr, 1 - fr);
        var idx = Math.floor(f + 0.5), major = (idx % 4) === 0;
        V[k] = 0; L[k] = 0;
        if (dd < 0.11 / U) { // thin lines at any cell size
          var lv = idx / steps; // lowest ground first; the newest line is drawn with a bright pen
          if (lv > e) continue;
          V[k] = (major ? 0.75 : 0.35) + (0.11 / U - dd) * 2 * U; L[k] = major ? 2 : 0; HC[k] = lv < 0.4 ? 5 : lv < 0.62 ? 6 : 3;
          if (e - lv < 0.07) { V[k] = 1; L[k] = 3; HC[k] = 0; }
        } else if (major && dd < 0.2 / U && hash(i, j) > 0.93) { V[k] = 0.12; } // a dotted shoulder beside the main lines
      }
    },
    snow: function (t, now, dt) {
      var want = Math.round(cols * rows * (0.007 + opt.density * 0.026) / (U * U));
      while (flakes.length < want) flakes.push({ x: Math.random() * cols, y: ent < 1 ? -Math.random() * rows * 0.3 : Math.random() * rows, sp: (1.5 + Math.random() * 5) * U, ph: Math.random() * 6.3, big: Math.random() < 0.2 });
      if (flakes.length > want) flakes.length = want;
      V.fill(0); L.fill(0);
      var live = ent < 1 ? Math.round(flakes.length * (0.25 + 0.75 * seg(0, 0.5))) : flakes.length, sp = (0.4 + opt.speed * 0.12) * (ent < 1 ? 1 + 2.2 * (1 - ease(ent)) : 1); // a flurry that settles into a slow fall
      for (var s = 0; s < live; s++) {
        var f = flakes[s], g = f.big ? 1.5 : 1; f.y += f.sp * g * dt * sp; f.x += Math.sin(t * 3 + f.ph) * dt * 1.5 * g * U;
        if (f.y > rows) { f.y = -1; f.x = Math.random() * cols; }
        if (f.big) { put(f.x, f.y, 0.75, 3, 0); put(f.x - 1, f.y, 0.22, 1, 10); put(f.x + 1, f.y, 0.22, 1, 10); } else put(f.x, f.y, f.sp > 4 * U ? 0.35 : 0.18, f.sp > 4 * U ? 1 : 0, 10);
      }
      // the drift along the bottom, with the odd glint
      var hgt0 = ent < 1 ? seg(0.3, 1) : 1;
      for (var i = 0; i < cols; i++) {
        var hgt = (1.5 + 2 * noise3(i / U * 0.05, 0, 5)) * hgt0 * U;
        for (var q = 0; q < hgt; q++) put(i, rows - 1 - q, 0.55 - q / U * 0.1, q < hgt - 1 ? 1 : 0, 10);
        if (hgt0 > 0.5 && hash(i, (t * 6) | 0) > 0.985) put(i, rows - Math.ceil(hgt), 0.8, 3, 0);
      }
    },
    // a pond seen from above: light on the water, lily pads, koi, and rings where things touch
    koi: function (t, now, dt) {
      var e = ent < 1 ? ent : 1, sp = 0.35 + opt.speed * 0.13;
      var water = ent < 1 ? seg(0.12, 0.7) : 1;
      for (var j = 0, k = 0; j < rows; j++) for (var i = 0; i < cols; i++, k++) {
        var n = noise3(i / U * 0.06 + t * 0.25, j / U * 0.08 - t * 0.15, t * 0.5), m = Math.abs(n - 0.5), mw = 0.022 / U;
        V[k] = m < mw && water > hash(i, j) ? 0.16 + (mw - m) * 6 * U : 0; L[k] = 0; HC[k] = 2; // the net of light on moving water
      }
      // rings on the water
      if (ent < 1 && !fired.drop) { fired.drop = 1; drips.push({ x: cols / 2, y: rows / 2, t0: now, big: 1 }); }
      if (ent >= 1 && now > nextDrip) { drips.push({ x: Math.random() * cols, y: Math.random() * rows, t0: now }); nextDrip = now + 2500 + Math.random() * 4000; }
      for (var d = drips.length - 1; d >= 0; d--) {
        var dr = drips[d], age = (now - dr.t0) / 1000, life = dr.big ? 2.4 : 1.6;
        if (age > life) { drips.splice(d, 1); continue; }
        for (var rn = 0; rn < (dr.big ? 3 : 2); rn++) {
          var rad = (age - rn * 0.28) * (dr.big ? 16 : 7) * U; if (rad <= 0) continue;
          var fade = 1 - age / life, stepA = 0.9 / rad;
          for (var a = 0; a < 6.283; a += stepA) put(dr.x + Math.cos(a) * rad, dr.y + Math.sin(a) * rad, 0.2 + fade * 0.5, fade > 0.5 ? 2 : 1, 2);
        }
      }
      // fish
      var want = Math.round(3 + opt.density * 6);
      if (ent < 1) { if (e > 0.2) while (fish.length < want) fish.push(newFish(true)); }
      else { var init = !fish.length; while (fish.length < want) fish.push(newFish(!init)); if (fish.length > want) fish.length = want; }
      if (food && now - food.t0 > 5000) food = null;
      var cx = cols / 2, cy = rows / 2;
      for (var fi = 0; fi < fish.length; fi++) {
        var o = fish[fi], boost = 1;
        o.wd += dt * 0.5;
        var steer = (noise3(o.wd, o.seed, 0.5) - 0.5) * 2.4;
        var mx = cols * 0.12 + 4 * U, my = rows * 0.14 + 4 * U;
        if (o.x < mx || o.x > cols - mx || o.y < my || o.y > rows - my) steer += angTo(o.a, Math.atan2(cy - o.y, cx - o.x)) * 1.4;
        if (food) { var fd = Math.hypot(food.x - o.x, food.y - o.y); if (fd < 40 * U) { steer += angTo(o.a, Math.atan2(food.y - o.y, food.x - o.x)) * 2.6; boost = fd > 3 * U ? 2 : 0.5; } }
        else if (opt.pointer && pointerOn > 0.5) { var pxc = sx / opt.cell, pyc = sy / opt.cell, pd = Math.hypot(pxc - o.x, pyc - o.y); if (pd < 18 * U) steer += angTo(o.a, Math.atan2(pyc - o.y, pxc - o.x)) * 0.6; }
        for (var oj = 0; oj < fish.length; oj++) if (oj !== fi) { var q2 = fish[oj], dd2 = Math.hypot(q2.x - o.x, q2.y - o.y); if (dd2 < o.len * 0.7) steer -= angTo(o.a, Math.atan2(q2.y - o.y, q2.x - o.x)) * 0.9; }
        o.a += Math.max(-2.2, Math.min(2.2, steer)) * dt;
        var v0 = o.sp * sp * boost; o.x += Math.cos(o.a) * v0 * dt; o.y += Math.sin(o.a) * v0 * dt;
        o.ph += dt * (3 + v0 * 0.9);
        drawFish(o);
      }
      // lily pads float over the fish
      brush = 5;
      if (!pads.length && cols) { var np = 2 + Math.round(opt.density * 3); for (var pi = 0; pi < np; pi++) pads.push({ x: Math.random() * cols, y: Math.random() * rows, r: (3 + Math.random() * 3.5) * U, a: Math.random() * 6.3, s: hash(pi, 9) }); }
      var pin = ent < 1 ? seg(0.3, 0.8) : 1;
      for (var p2 = 0; p2 < pads.length; p2++) {
        var pd2 = pads[p2], R = pd2.r * pin; if (R < 0.6 * U) continue;
        pd2.x += Math.sin(t * 0.7 + pd2.s * 9) * dt * 0.15 * U; pd2.y += Math.cos(t * 0.5 + pd2.s * 7) * dt * 0.1 * U; pd2.a += dt * 0.03;
        for (var yy = -Math.ceil(R); yy <= R; yy++) for (var xx = -Math.ceil(R); xx <= R; xx++) {
          var dist = Math.hypot(xx, yy); if (dist > R) continue;
          var ang = angTo(pd2.a, Math.atan2(yy, xx)); if (Math.abs(ang) < 0.32 && dist > R * 0.15) continue; // the notch
          var rim = dist > R - 1;
          setCell(pd2.x + xx, pd2.y + yy, rim ? 0.7 : 0.32 + 0.12 * hash(xx + 50, yy + 50), rim ? 2 : 1);
        }
      }
    }
  };
  // ---- three more worlds ----------------------------------------------------
  // embers: a low fire along the bottom of the page, coals glowing under it, sparks rising and
  // cooling as they climb, and a heat shimmer above. A press throws a handful of sparks.
  STYLES.embers = function (t, now, dt) {
    V.fill(0); L.fill(0);
    var e = ent < 1 ? ent : 1, spread = ent < 1 ? seg(0.08, 0.75) : 1, mid = cols / 2;
    var tall = (7 + opt.density * 14) * U, sp = 0.5 + opt.speed * 0.1;
    // the shimmer of hot air: a faint, slow ripple in the upper page
    if (e > 0.6) for (var j0 = 0; j0 < rows * 0.75; j0 += 1) for (var i0 = 0; i0 < cols; i0 += 1) {
      var hn = noise3(i0 / U * 0.08, j0 / U * 0.12 + t * 1.6, t * 0.6);
      if (hn > 0.72 && hash(i0, j0) > 0.55) { var k0 = j0 * cols + i0; V[k0] = (hn - 0.72) * 0.6 * (1 - j0 / rows); HC[k0] = 4; }
    }
    for (var i = 0; i < cols; i++) {
      var reach = Math.abs(i - mid) / (mid || 1); if (reach > spread * 1.05) continue;
      var lit = Math.min(1, (spread * 1.05 - reach) * 6);
      var x = i / U, hgt = tall * lit * (0.45 + 0.9 * noise3(x * 0.11, t * 2.2 * sp, 3)) * (0.75 + 0.5 * noise3(x * 0.03, t * 0.5, 9));
      // coals along the bottom
      var coal = noise3(x * 0.3, t * 3, 1);
      put(i, rows - 1, 0.55 + coal * 0.45, coal > 0.6 ? 3 : 2, coal > 0.55 ? 6 : 3);
      for (var q = 1; q < hgt + 2 * U; q++) {
        var y = rows - 1 - q, f = q / (hgt + 0.01);
        var tongue = noise3(x * 0.32, (y / U + t * 14 * sp) * 0.3, t * 0.8) - 0.5;
        var v = (1 - f) * 1.1 + tongue * 0.8;
        if (v < 0.08) continue;
        put(i, y, Math.min(1, v), v > 0.75 ? 3 : v > 0.45 ? 2 : 1, f < 0.3 ? 6 : f < 0.65 ? 3 : 4);
      }
    }
    // sparks
    var want = Math.round((14 + opt.density * 70) * spread);
    if (ent < 1 && !fired.first) { fired.first = 1; sparks.push({ x: mid, y: -2, vx: 0, vy: 22 * U, life: 1.2, age: 0, ph: 0, fall: 1 }); }
    while (sparks.length < want) { var sx0 = mid + (Math.random() - 0.5) * cols * spread; sparks.push(newSpark(sx0, rows - 1 - Math.random() * tall * 0.6)); }
    for (var s = sparks.length - 1; s >= 0; s--) {
      var o = sparks[s]; o.age += dt;
      if (o.fall) { o.y += o.vy * dt; if (o.y >= rows - 2 * U) { sparks.splice(s, 1); continue; } put(o.x, o.y, 1, 3, 6); put(o.x, o.y - 1, 0.5, 2, 3); continue; }
      if (o.age > o.life) { sparks.splice(s, 1); continue; }
      o.vx += (noise3(o.ph, o.age * 1.5, 2) - 0.5) * 30 * U * dt; o.vx *= 0.97; o.vy *= 0.995;
      o.x += o.vx * dt * sp; o.y += o.vy * dt * sp;
      var a = o.age / o.life, hu = a < 0.35 ? 6 : a < 0.7 ? 3 : 4;
      put(o.x, o.y, 1 - a * 0.7, a < 0.5 ? 3 : a < 0.8 ? 2 : 1, hu);
      if (a < 0.6) put(o.x - o.vx * 0.04, o.y + 1, 0.3 * (1 - a), 1, 4);
    }
    if (sparks.length > 400) sparks.splice(0, sparks.length - 400);
  };
  // orbit: a sun, five planets on tilted orbits at their own pace (inner ones faster), a ringed
  // giant, a moon, a belt of rocks. Planets pass behind the sun. A press sends in a comet.
  STYLES.orbit = function (t, now, dt) {
    V.fill(0); L.fill(0);
    var F = orbitFrame(), R = F.R, cx = F.cx, cy = F.cy, k = F.k, sp = 0.3 + opt.speed * 0.14;
    var sunIn = ent < 1 ? seg(0, 0.25) : 1;
    // far stars
    var many = sparse(0.992 - opt.density * 0.012);
    for (var j = 0, kk = 0; j < rows; j++) for (var i = 0; i < cols; i++, kk++) {
      var h = hash(i, j); if (h > many) { V[kk] = 0.14 + 0.2 * (0.5 + 0.5 * Math.sin(t * 9 + h * 700)) * sunIn; }
    }
    var tt = (now - start) / 1000 * sp;
    // orbits, traced one by one from the inside during the entrance
    var bodies = [];
    for (var n = 0; n < PLANETS.length; n++) {
      var pl = PLANETS[n], a = pl[0] * R, drawn = ent < 1 ? seg(0.2 + n * 0.1, 0.42 + n * 0.1) : 1;
      if (drawn <= 0) continue;
      var steps = Math.ceil(a * 6.3 / 1.6), start0 = -1.57;
      for (var q = 0; q < steps * drawn; q++) {
        var th = start0 + q / steps * 6.283, ox = cx + Math.cos(th) * a, oy = cy + Math.sin(th) * a * k;
        if (hash(n, q) > 0.2) put(ox, oy, 0.3, 1, 0);
      }
      if (ent < 1 && drawn < 1) { var th2 = start0 + drawn * 6.283; put(cx + Math.cos(th2) * a, cy + Math.sin(th2) * a * k, 1, 3, pl[2]); continue; }
      var w = 0.9 / Math.pow(pl[0] + 0.2, 1.5), ang = start0 + 6.283 + tt * w * 0.25 * (1 + n * 0.05) + n * 1.7;
      bodies.push({ n: n, x: cx + Math.cos(ang) * a, y: cy + Math.sin(ang) * a * k, z: Math.sin(ang), pl: pl, ang: ang });
    }
    // the belt between the third and fourth planet
    if (ent >= 0.75 || ent === 1) for (var b = 0; b < 70 + opt.density * 120; b++) {
      var ba = hash(b, 77) * 6.283 + tt * 0.04, br = R * (0.52 + hash(b, 78) * 0.08);
      put(cx + Math.cos(ba) * br, cy + Math.sin(ba) * br * k + (hash(b, 79) - 0.5) * 1.2 * U, 0.2 + hash(b, 80) * 0.25, hash(b, 81) > 0.8 ? 1 : 0, 0);
    }
    bodies.sort(function (p1, p2) { return p1.z - p2.z; });
    var sunR = (2.6 * U + R * 0.07) * sunIn, drewSun = false;
    function sun() {
      drewSun = true; if (sunR < 0.3) return;
      var C = Math.ceil(sunR * 2.4);
      for (var yy = -C; yy <= C; yy++) for (var xx = -C; xx <= C; xx++) {
        var d = Math.hypot(xx, yy), ang2 = Math.atan2(yy, xx);
        var corona = sunR * (1.35 + 0.55 * noise3(Math.cos(ang2) * 2 + 5, Math.sin(ang2) * 2, t * 2.5));
        if (d <= sunR) setCell(cx + xx, cy + yy, 1 - d / sunR * 0.25, d < sunR * 0.6 ? 3 : 2, d < sunR * 0.55 ? 11 : 6);
        else if (d < corona) put(cx + xx, cy + yy, (1 - (d - sunR) / (corona - sunR)) * 0.6, 1, 3);
      }
      if (ent < 1 && ent < 0.3) { var fl = (1 - ent / 0.3); for (var r2 = 0; r2 < 4; r2++) for (var a2 = 0; a2 < 6.28; a2 += 0.08) put(cx + Math.cos(a2) * (sunR + (2 + r2 * 3 * (1 - fl)) * U), cy + Math.sin(a2) * (sunR + (2 + r2 * 3 * (1 - fl)) * U), fl * 0.6, 2, 6); }
    }
    for (var bi = 0; bi < bodies.length; bi++) {
      var o = bodies[bi];
      if (!drewSun && o.z > 0) sun();
      var pr = o.pl[1] * (0.8 * U + R / 32), lx = cx - o.x, ly = cy - o.y, ll = Math.hypot(lx, ly) || 1; lx /= ll; ly /= ll;
      var pc = Math.ceil(pr * 2.2);
      // clear the sky around the planet so it reads as a disc
      for (var yy2 = -pc; yy2 <= pc; yy2++) for (var xx2 = -pc; xx2 <= pc; xx2++) {
        var d2 = Math.hypot(xx2, yy2); if (d2 > pr + 0.6) continue;
        var lit = (xx2 * lx + yy2 * ly) / (pr || 1);
        var hidden = o.z < 0 && Math.hypot(o.x + xx2 - cx, o.y + yy2 - cy) < sunR;
        if (hidden) continue;
        if (d2 > pr) setCell(o.x + xx2, o.y + yy2, 0, 0, 0);
        else setCell(o.x + xx2, o.y + yy2, 0.35 + Math.max(0, lit) * 0.6, lit > 0.35 ? 3 : lit > -0.2 ? 2 : 1, o.pl[2]);
      }
      if (o.pl[3]) for (var ra = 0; ra < 6.283; ra += 0.06) { // the ring, tipped with the orbit
        var rx = Math.cos(ra) * pr * 2.1, ry = Math.sin(ra) * pr * 0.55;
        if (Math.sin(ra) < 0 && Math.hypot(rx, ry) < pr + 0.5) continue;
        put(o.x + rx, o.y + ry, 0.45, 2, 11);
      }
      if (o.pl[4]) { var ma = tt * 2.2, mx = o.x + Math.cos(ma) * (pr + 2.2 * U), my = o.y + Math.sin(ma) * (pr + 2.2 * U) * 0.6; put(mx, my, 0.7, 2, 0); }
    }
    if (!drewSun) sun();
    // comets fall around the sun and leave
    for (var c = comets.length - 1; c >= 0; c--) {
      var cm = comets[c], dx = cx - cm.x, dy = cy - cm.y, r2 = Math.max(4 * U * U, dx * dx + dy * dy), g = 900 * U * U * U / r2;
      cm.vx += dx / Math.sqrt(r2) * g * dt; cm.vy += dy / Math.sqrt(r2) * g * dt; cm.x += cm.vx * dt; cm.y += cm.vy * dt; cm.age += dt;
      if (cm.age > 12 || cm.x < -40 * U || cm.x > cols + 40 * U || cm.y < -30 * U || cm.y > rows + 30 * U) { comets.splice(c, 1); continue; }
      var tx = -dx, ty = -dy, tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
      var CL = Math.round(12 * U); for (var q2 = 0; q2 < CL; q2++) put(cm.x + tx * q2, cm.y + ty * q2, 1 - q2 / CL, q2 === 0 ? 3 : q2 < 4 * U ? 2 : 1, q2 < 3 * U ? 0 : 2);
    }
  };
  // aurora: curtains of light hanging over a ridge of hills, folding and drifting, brightest along
  // their lower hem, green below and violet at the top. A press sends a surge along them.
  STYLES.aurora = function (t, now, dt) {
    V.fill(0); L.fill(0);
    var starsIn = ent < 1 ? seg(0, 0.25) : 1, unfurl = ent < 1 ? seg(0.15, 0.95) * 1.25 : 9, sp = 0.4 + opt.speed * 0.12;
    var tt = t * sp * 2.2;
    // stars
    for (var j = 0, k = 0; j < rows; j++) for (var i = 0; i < cols; i++, k++) {
      var h = hash(i, j), ms = sparse(0.993); if (h > ms) { V[k] = (0.12 + 0.25 * (0.5 + 0.5 * Math.sin(t * 7 + h * 900))) * starsIn; L[k] = 0; }
    }
    if (ent >= 1 && now > nextSurge) { surges.push({ x: Math.random() < 0.5 ? -10 * U : cols + 10 * U, v: (Math.random() < 0.5 ? 1 : -1) * (18 + Math.random() * 14) * U, t0: now }); nextSurge = now + 6000 + Math.random() * 8000; }
    for (var s = surges.length - 1; s >= 0; s--) { var su = surges[s]; su.x += su.v * dt * (su.x < 0 && su.v < 0 ? -1 : 1); if (now - su.t0 > 14000) surges.splice(s, 1); }
    var ridgeTop = function (i) { return rows - (rows * 0.1 + rows * 0.1 * noise3(i / U * 0.025, 4, 1) + 1.5 * U * noise3(i / U * 0.15, 6, 1)); };
    var bright = 0.7 + opt.density * 0.6;
    for (var i2 = 0; i2 < cols; i2++) {
      var edge = unfurl - i2 / cols; if (edge <= 0) continue;
      var reveal = Math.min(1, edge * 5);
      var x2 = i2 / U, band = noise3(x2 * 0.03 - tt * 0.35, 1, tt * 0.25), I = Math.max(0, band - 0.32) * 2.6;
      for (var s2 = 0; s2 < surges.length; s2++) { var dd = Math.abs(i2 - surges[s2].x); if (dd < 14 * U) I += (1 - dd / (14 * U)) * 0.7; }
      if (I <= 0.02) continue;
      I *= reveal * bright;
      var streak = 0.55 + 0.45 * noise3(x2 * 0.55, tt * 2.4, 5);
      var base = rows * (0.5 + 0.12 * noise3(x2 * 0.018 + tt * 0.15, 2, tt * 0.2)) + Math.sin(x2 * 0.09 + tt * 1.3) * 2.2 * U;
      var top = base - rows * (0.16 + 0.26 * noise3(x2 * 0.04, 3, tt * 0.3));
      var hill = ridgeTop(i2);
      for (var y = Math.max(0, Math.floor(top)); y < Math.min(hill - 1, base + 3 * U); y++) {
        var f = (y - top) / (base - top), v;
        if (y > base) v = I * streak * (1 - (y - base) / (3 * U)) * 0.6;
        else v = I * streak * Math.pow(Math.max(0, f), 1.6);
        if (v < 0.06) continue;
        var hu = y > base - U && I > 0.8 ? 7 : f > 0.62 ? 5 : f > 0.36 ? 9 : 8;
        put(i2, y, Math.min(1, v), v > 0.75 ? 3 : v > 0.45 ? 2 : v > 0.2 ? 1 : 0, hu);
      }
    }
    // the ridge of hills along the bottom, dark and quiet
    var hills = ent < 1 ? seg(0, 0.3) : 1;
    for (var i3 = 0; i3 < cols; i3++) {
      var r = ridgeTop(i3), ri = Math.round(r);
      put(i3, ri, 0.42 * hills, 1, 0);
      for (var y3 = ri + 1; y3 < rows; y3++) if (hash(i3, y3) > 0.86) put(i3, y3, 0.1 * hills, 0, 0);
    }
  };
  // a koi from above: a body that swings in a travelling wave, a fanned tail, two fins, and
  // markings in bright and dim patches
  function drawFish(o) {
    // a koi seen from above: round head, body widest a third of the way back, a thin
    // waist, then a forked tail that sweeps with the swimming wave
    var ca = Math.cos(o.a), sa = Math.sin(o.a), nx = -sa, ny = ca, len = o.len, w = o.w;
    // kinds: white with red patches, orange with gold, gold with cream, white with one red crown
    var BODY = [11, 3, 6, 11][o.kind || 0], SPOT = [4, 6, 11, 4][o.kind || 0];
    var wave = function (u) { return Math.sin(o.ph - u * 3.2) * u * u * 1.5 * U; };
    var radius = function (u) { return u < 0.3 ? w * Math.sqrt(Math.max(0.05, u / 0.3)) * (0.75 + u / 0.3 * 0.25) : w * (1 - Math.pow((u - 0.3) / 0.5, 1.6) * 0.78); };
    // first a thin band of open water around the body, so the shape reads against the light on the water
    for (var s0 = 0; s0 <= len * 0.8; s0 += 0.5) {
      var u1 = s0 / len, o1 = wave(u1), cx1 = o.x - ca * s0 + nx * o1, cy1 = o.y - sa * s0 + ny * o1, r1 = radius(u1) + 1.1 * Math.sqrt(U), ri1 = Math.ceil(r1);
      for (var y1 = -ri1; y1 <= ri1; y1++) for (var x1 = -ri1; x1 <= ri1; x1++) {
        var gx = Math.round(cx1) + x1, gy = Math.round(cy1) + y1;
        if (Math.hypot(gx - cx1, gy - cy1) <= r1) setCell(gx, gy, 0, 0);
      }
    }
    for (var s = 0; s <= len * 0.8; s += 0.4) {
      var u = s / len, off = wave(u);
      var bx = o.x - ca * s + nx * off, by = o.y - sa * s + ny * off;
      var r = radius(u);
      var ri = Math.ceil(r), spot = o.kind === 3 ? u > 0.05 && u < 0.18 : noise3(u * 2.6 + o.seed, o.seed * 0.37, 1.7) > 0.52;
      for (var dy = -ri; dy <= ri; dy++) for (var dx = -ri; dx <= ri; dx++) {
        var cxp = Math.round(bx) + dx, cyp = Math.round(by) + dy, d = Math.hypot(cxp - bx, cyp - by);
        if (d > r + 0.15) continue;
        var edge = d > r - 0.85;
        put(cxp, cyp, edge ? 0.62 : spot ? 0.97 : 0.8, edge ? 2 : spot ? 3 : 2, edge || !spot ? BODY : SPOT);
      }
      if (Math.abs(u - 0.24) < 0.021) { // pectoral fins, sweeping back and flapping
        var fl = w * 1.15 + Math.sin(o.ph * 1.3) * 0.5 * U;
        for (var q = 0.4; q < fl; q += 0.45) {
          var bk = q * 0.7;
          put(bx + nx * (r + q) - ca * bk, by + ny * (r + q) - sa * bk, 0.42, 1, BODY);
          put(bx - nx * (r + q) - ca * bk, by - ny * (r + q) - sa * bk, 0.42, 1, BODY);
        }
      }
    }
    // the tail: two lobes from the waist, opening into a V
    var u0 = 0.78, s0 = len * u0, off0 = wave(u0), tx = o.x - ca * s0 + nx * off0, ty = o.y - sa * s0 + ny * off0;
    var bend = Math.sin(o.ph - 3.0) * 0.35, ta = o.a + bend;
    for (var side = -1; side <= 1; side += 2) {
      var la = ta + Math.PI + side * 0.5, ll = len * 0.3;
      for (var t = 0; t <= ll; t += 0.45) put(tx + Math.cos(la) * t, ty + Math.sin(la) * t, t > ll - 0.7 ? 0.4 : 0.55, 1, BODY);
    }
  }

  // ---- drawing -----------------------------------------------------------
  function frame(now) {
    var dt = lastFrame ? Math.min(0.1, (now - lastFrame) / 1000) : 1 / 60; lastFrame = now;
    var t = (now - start) / 1000 * (0.04 + opt.speed * 0.035);
    var c = opt.cell, cd = c * dpr;
    ctx.fillStyle = ground; ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (!atlas || !cols) return;
    if (V.length !== cols * rows) { V = new Float32Array(cols * rows); L = new Uint8Array(cols * rows); HC = new Uint8Array(cols * rows); }
    HC.fill(0); brush = 0;
    (STYLES[opt.style] || STYLES.drift)(t, now, dt);
    var tint = opt.color;

    sx += (px - sx) * 0.35; sy += (py - sy) * 0.35;
    pointerOn += (pointerTarget - pointerOn) * 0.12;
    var R = 150, R2 = R * R;
    var ringNow = [];
    rings = rings.filter(function (r) { return (now - r.t0) / 1000 < r.life; });
    for (var q = 0; q < rings.length; q++) {
      var age = (now - rings[q].t0) / 1000;
      ringNow.push([rings[q].x, rings[q].y, age * rings[q].v, 1 - age / rings[q].life, rings[q].s]);
    }

    var nr = RAMP.length - 1, np = plates.length;
    for (var j = 0, k = 0; j < rows; j++) {
      var y = j * c + c / 2;
      for (var i = 0; i < cols; i++, k++) {
        var x = i * c + c / 2;
        if (np && underPlate(i * c, j * c, i * c + c, j * c + c)) continue;
        if (marks.length && markCovers(i, j)) continue; // the mark draws its own, finer characters here
        var v = V[k], lvl = L[k];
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
        if (v <= 0.02) continue;
        var ch = Math.min(nr, 1 + ((v * nr) | 0));
        glyph(ch, tint ? lvl + LEVELS * HC[k] : lvl, i * cd, j * cd);
      }
    }
    if (marks.length) drawMarks(now, t);
    glowPass();
    drawPlates();
    if (bits.length) drawBits(now, dt);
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
    if (ent < 1) ent = Math.min(1, (now - entT0) / entDur);
    var c0 = performance.now(); frame(now); fps.cost = performance.now() - c0;
    fps.n++; if (now - fps.t0 >= 1000) { fps.value = Math.round(fps.n * 1000 / (now - fps.t0)); fps.n = 0; fps.t0 = now;
      // a device that can't keep up: three slow seconds in a row, then say so once
      if ((opt.cap || 60) >= 60 && fps.value < 42 && !document.hidden) { if (++fps.slow === 3 && onSlow) onSlow(fps.value); } else fps.slow = 0; }
  }
  function play() {
    if (running || document.hidden) return;
    if (reduced.matches || opt.cap === 0) { ent = 1; frame(performance.now()); return; }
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
    var onPage = e.target.closest && e.target.closest('[data-object], [data-hug], a, button, input');
    if (opt.ripple) pulse(e.clientX, e.clientY, 1);
    if (onPage || insidePlate(e.clientX, e.clientY)) return;
    if (opt.style === 'night') spawnShooter(e.clientX, e.clientY);
    if (opt.style === 'embers') { var ex = e.clientX / opt.cell, ey = e.clientY / opt.cell; for (var n = 0; n < 18; n++) sparks.push(newSpark(ex, ey, 1)); }
    if (opt.style === 'orbit') { var F = orbitFrame(), cx0 = e.clientX / opt.cell, cy0 = e.clientY / opt.cell, ddx = cy0 - F.cy, ddy = -(cx0 - F.cx), dl = Math.hypot(ddx, ddy) || 1; comets.push({ x: cx0, y: cy0, vx: ddx / dl * 9 * U, vy: ddy / dl * 9 * U, age: 0 }); if (comets.length > 4) comets.shift(); }
    if (opt.style === 'aurora') surges.push({ x: e.clientX / opt.cell, v: (Math.random() < 0.5 ? 1 : -1) * 22 * U, t0: performance.now() });
    if (opt.style === 'koi') { // feed the fish: a ring where it lands and they come to it
      var fx = e.clientX / opt.cell, fy = e.clientY / opt.cell;
      food = { x: fx, y: fy, t0: performance.now() }; drips.push({ x: fx, y: fy, t0: performance.now() });
    }
  }, { passive: true });
  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', function () { document.hidden ? pause() : play(); });
  new MutationObserver(function () { readTheme(); if (!running) frame(performance.now()); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  setInterval(scanObjects, 150); // parts move as they load and animate, so look again often but cheaply

  function pulse(x, y, s) {
    if (reduced.matches) return;
    s = s == null ? 1 : s;
    rings.push({ x: x, y: y, t0: performance.now(), v: 520 + 380 * s, life: 0.9 + 0.5 * s, s: 0.5 + 0.5 * s });
    if (rings.length > 12) rings.shift();
  }

  // ---- the clock's dissolve ----------------------------------------------------
  // A digit that changes breaks up into the field's own characters, which scatter and fade
  // above everything, while the new digit comes in under them.
  var bits = [], bitCv = document.createElement('canvas'), bitG = bitCv.getContext('2d', { willReadFrequently: true });
  function dissolve(rect, text, font, color) {
    if (!running || reduced.matches || !rect || !rect.width) return false;
    var sc = opt.cell / 2, cw = Math.ceil(rect.width / sc), ch = Math.ceil(rect.height / sc), S = 4;
    bitCv.width = cw * S; bitCv.height = ch * S;
    bitG.clearRect(0, 0, bitCv.width, bitCv.height);
    bitG.fillStyle = '#fff'; bitG.textAlign = 'center'; bitG.textBaseline = 'alphabetic';
    bitG.font = font.replace(/[\d.]+px/, (parseFloat(font.match(/([\d.]+)px/)[1]) * S / sc) + 'px');
    var m = bitG.measureText(text), asc = m.fontBoundingBoxAscent || m.actualBoundingBoxAscent, desc = m.fontBoundingBoxDescent || m.actualBoundingBoxDescent;
    bitG.fillText(text, bitCv.width / 2, bitCv.height / 2 + (asc - desc) / 2);
    var px = bitG.getImageData(0, 0, bitCv.width, bitCv.height).data, now = performance.now(), cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
    for (var j = 0; j < ch; j++) for (var i = 0; i < cw; i++) {
      var acc = 0; for (var b2 = 0; b2 < S; b2++) for (var a2 = 0; a2 < S; a2++) acc += px[((j * S + b2) * bitCv.width + i * S + a2) * 4 + 3];
      var ink = acc / (S * S * 255); if (ink < 0.25) continue;
      var x = rect.left + i * sc, y = rect.top + j * sc, ang = Math.atan2(y - cy, x - cx), spd = 30 + Math.random() * 90;
      bits.push({ x: x, y: y, vx: Math.cos(ang) * spd + (Math.random() - 0.5) * 40, vy: Math.sin(ang) * spd * 0.6 - 25 - Math.random() * 40, ink: ink, t0: now + (i / cw) * 140 + Math.random() * 60, life: 650 + Math.random() * 450 });
    }
    if (bits.length > 6000) bits.splice(0, bits.length - 6000);
    return true;
  }
  function drawBits(now, dt) {
    var nr = RAMP.length - 1;
    for (var q = bits.length - 1; q >= 0; q--) {
      var b = bits[q], age = (now - b.t0) / b.life;
      if (age >= 1) { bits.splice(q, 1); continue; }
      if (age > 0) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 30 * dt; }
      var a = Math.max(0, age), v = b.ink * (1 - a);
      if (v < 0.05) continue;
      glyphS(Math.min(nr, 1 + ((v * nr) | 0)), a < 0.25 ? 3 : a < 0.55 ? 2 : a < 0.8 ? 1 : 0, b.x * dpr, b.y * dpr);
    }
  }

  window.Grain = {
    dissolve: dissolve,
    mount: function (parent) {
      (parent || document.body).prepend(canvas);
      readTheme(); resize();
      if (document.fonts) document.fonts.ready.then(function () { markCache = {}; buildAtlas(); plateSig = ''; scanObjects(); });
      play();
    },
    set: function (o) {
      var rebuild = o.cell != null && o.cell !== opt.cell;
      var restyle = o.style && o.style !== opt.style && cols;
      var capped = o.cap != null && o.cap !== opt.cap;
      var recolor = o.color != null && !!o.color !== !!opt.color;
      var reclear = o.clear != null && o.clear !== opt.clear;
      for (var k in o) if (o[k] != null) opt[k] = o[k];
      if (rebuild) resize(); else if (recolor) { opt.color = !!o.color; buildAtlas(); }
      if (reclear) { plateSig = ''; scanObjects(); }
      // a new style arrives with its own entrance
      if (restyle) { shooters = []; flakes = []; drops = []; fish = []; pads = []; drips = []; splashes = []; sparks = []; comets = []; surges = []; if (!reduced.matches && opt.cap !== 0) startIntro('field'); }
      if (capped) { pause(); play(); }
      if (!running) frame(performance.now());
    },
    pulse: pulse,
    // kind: 'field' (the background's own entrance), 'quick' (the same at twice the pace)
    intro: function (kind) { if (reduced.matches || opt.cap === 0) { ent = 1; return 0; } var ms = startIntro(kind === 'quick' ? 'quick' : 'field'); play(); return ms; },
    entering: function () { return ent < 1; },
    onSlow: function (f) { onSlow = f; },
    rescan: scanObjects,
    marks: MARKS,
    theme: readTheme,
    styles: Object.keys(STYLES),
    fps: function () { return { fps: fps.value, ms: +(fps.cost || 0).toFixed(2) }; }
  };
})();
