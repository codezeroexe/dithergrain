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

  var opt = { color: false, cell: 12, speed: 5, pointer: true, density: 0.5, style: 'drift', motion: 1, cap: 60, bloom: 0, ripple: false, clear: 12, glass: true, frost: 0.6, tint: 0.5, noise: 0.25, align: 'left', press: false };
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
  //   rain:    green code starts falling, the streams building column by column.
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
    var pd = glow ? Math.ceil(c * 0.6) : 0, T = c + pd * 2, nh = (opt.color || opt.style === 'rain') && !glow ? NH : 1;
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
      // only the text itself: a block inside the element would report its whole width
      var rs = [], lines = [], tw = document.createTreeWalker(texts[i], NodeFilter.SHOW_TEXT), tn;
      while ((tn = tw.nextNode())) { if (!/\S/.test(tn.nodeValue) || (tn.parentElement && tn.parentElement.closest('.o-sr, .sr-only, .vh'))) continue; range.selectNodeContents(tn); var cr = range.getClientRects(); for (var z = 0; z < cr.length; z++) rs.push(cr[z]); }
      if (!rs.length) { range.selectNodeContents(texts[i]); rs = range.getClientRects(); }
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
  // glass: each plate is a sharp, borderless pane of frosted glass. The field behind it is
  // shrunk to a few pixels and stretched back, so the characters melt into soft light, then
  // washed with the ground (frost) and dusted with fine noise (grain).
  var small = null, sctx = null, grainTile = null, grainPat = null;
  function makeGrain() {
    grainTile = document.createElement('canvas'); grainTile.width = grainTile.height = 128;
    var gc = grainTile.getContext('2d'), im = gc.createImageData(128, 128), d = im.data;
    for (var q = 0; q < d.length; q += 4) { var w = Math.random() < 0.5 ? 255 : 0; d[q] = d[q + 1] = d[q + 2] = w; d[q + 3] = (Math.random() * 255) | 0; }
    gc.putImageData(im, 0, 0); grainPat = null;
  }
  function drawGlass() {
    var W = canvas.width, H = canvas.height, f = Math.max(0, Math.min(1, opt.frost));
    var sc = 1 / (4 + f * 10), sw = Math.max(2, Math.round(W * sc)), sh = Math.max(2, Math.round(H * sc));
    if (!small) { small = document.createElement('canvas'); sctx = small.getContext('2d'); }
    if (small.width !== sw || small.height !== sh) { small.width = sw; small.height = sh; }
    sctx.filter = 'none'; sctx.clearRect(0, 0, sw, sh); sctx.imageSmoothingEnabled = true; sctx.imageSmoothingQuality = 'high';
    sctx.filter = 'blur(' + (0.6 + f * 0.8).toFixed(2) + 'px)';
    sctx.drawImage(canvas, 0, 0, W, H, 0, 0, sw, sh); sctx.filter = 'none';
    ctx.save(); ctx.beginPath();
    for (var i = 0; i < plates.length; i++) { var p = plates[i]; ctx.rect(Math.round(p[0] * dpr), Math.round(p[1] * dpr), Math.round((p[2] - p[0]) * dpr), Math.round((p[3] - p[1]) * dpr)); }
    ctx.clip();
    ctx.fillStyle = ground; ctx.fillRect(0, 0, W, H);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    var tn = opt.tint == null ? 0.5 : Math.max(0, Math.min(1, opt.tint));
    ctx.globalAlpha = Math.max(0, Math.min(1, (0.95 - f * 0.65) * (1.6 - tn * 1.2))); ctx.drawImage(small, 0, 0, sw, sh, 0, 0, W, H);
    if (tn < 0.5) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (0.5 - tn) * 1.6; ctx.drawImage(small, 0, 0, sw, sh, 0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; }
    if (opt.noise > 0) {
      if (!grainTile) makeGrain();
      if (!grainPat) grainPat = ctx.createPattern(grainTile, 'repeat');
      ctx.globalAlpha = opt.noise * 0.14; ctx.fillStyle = grainPat; ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  }
  function drawPlates() {
    if (!plates.length) return;
    if (opt.glass) { drawGlass(); return; }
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
  var V = new Float32Array(0), L = new Uint8Array(0), HC = new Uint8Array(0), NF = new Float32Array(0), brush = 0;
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
      sp: (55 + Math.random() * 45) * U, len: (9 + Math.random() * 12) * U, life: 0.55 + Math.random() * 0.7, age: 0, went: 0
    });
  }
  function newDrop(i, top) {
    var near = hash(i, 3) > 0.62; // near drops are long, fast and bright; far ones short and dim
    return { y: top ? -Math.random() * rows * 0.25 - 2 : Math.random() * rows * 2 - rows, sp: (near ? 26 + Math.random() * 14 : 10 + Math.random() * 10) * U, len: (near ? 16 + Math.random() * 16 : 8 + Math.random() * 10) * U, near: near };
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
    tide: function () { splashes = []; },
    embers: function () { sparks = []; },
    orbit: function () { comets = []; },
    aurora: function () { surges = []; }
  };
  var sparks = [], comets = [], surges = [], nextSurge = 0;
  var STYLES = {
    // fog: banks carried by one wind, nearer layers faster than far ones, and gently warped so they
    // billow and curl instead of sliding as stiff shapes. During the entrance it condenses from nothing.
    drift: function (t) {
      var thr = 0.62 - opt.density * 0.5, e = ent < 1 ? ease(ent) : 1, th = thr + (1.12 - thr) * (1 - e), wx = t * 0.55;
      for (var j = 0, k = 0; j < rows; j++) for (var i = 0; i < cols; i++, k++) {
        var x = i / U, y = j / U;
        var xw = x + (noise3(x * 0.025 - wx * 0.2, y * 0.04, t * 0.25) - 0.5) * 16, yw = y + (noise3(x * 0.025 + 17 - wx * 0.2, y * 0.04, t * 0.25) - 0.5) * 9;
        var n = noise3(xw * 0.05 - wx * 0.45, yw * 0.075, t * 0.3) * 0.62 + noise3(xw * 0.14 - wx * 0.9 + 31, yw * 0.19 + 7, t * 0.8) * 0.3 + noise3(x * 0.4 - wx * 1.8, y * 0.5, t * 1.6) * 0.08;
        var v = (n - th) / (1 - th);
        V[k] = v; L[k] = v > 0.9 ? 2 : v > 0.6 ? 1 : 0;
        if (v > 0) { var hn = noise3(xw * 0.018 + 50 - wx * 0.3, yw * 0.03, t * 0.3); HC[k] = hn < 0.42 ? 8 : hn < 0.56 ? 7 : 1; }
        if (e < 1 && v > 0 && v < 0.16) { V[k] = 0.4; L[k] = 2; } // the forming edge glints
      }
    },
    // a night sky: stars that scintillate gently (bright ones more), a faint band of dust, and
    // meteors that flare and burn out partway across instead of sliding off the page
    night: function (t, now, dt) {
      var many = sparse(0.988 - opt.density * 0.03), bright = sparse(0.9975);
      var bandC = rows * 0.15, bandW = rows * 0.2, band0 = ent < 1 ? seg(0.35, 0.95) : 1;
      var far = Math.hypot(cols / 2, rows / 2) || 1, ts = now / 1000;
      V.fill(0); L.fill(0);
      for (var j = 0, k = 0; j < rows; j++) for (var i = 0; i < cols; i++, k++) {
        var h = hash(i, j), v = 0, l = 0;
        var b = (j - (bandC + i * rows / cols * 0.6)) / bandW, band = Math.exp(-b * b) * band0;
        if (band > 0.05) { var n = noise3(i / U * 0.09 + t * 0.05, j / U * 0.12, t * 0.15); v = hash(i + 3, j + 5) > 0.5 - (n - 0.5) ? Math.max(0, (n - 0.5) * 1.4) * band * 0.5 : 0; HC[k] = n > 0.62 ? 7 : 8; } // stippled, so it reads as dust
        if (h > many) {
          var tw = noise3(h * 400, j * 0.3, ts * (1.5 + h * 3)), sv = 0.14 + tw * 0.3, sl = 1;
          if (h > bright) { sv = 0.6 + tw * 0.4; sl = tw > 0.55 ? 3 : 2; if (tw > 0.72) { put(i - 1, j, 0.18, 1); put(i + 1, j, 0.18, 1); } }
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
      } else if (now > nextShot) { spawnShooter(); nextShot = now + 1500 + Math.random() * (7000 - opt.density * 4000); }
      for (var s = shooters.length - 1; s >= 0; s--) {
        var o = shooters[s]; o.age += Math.min(dt, 0.05);
        var a = o.age / o.life; if (a >= 1) { shooters.splice(s, 1); continue; }
        o.sp *= Math.exp(-Math.min(dt, 0.05) * 0.8); // air slows it a little as it burns
        o.i += o.dx * o.sp * dt; o.j += o.dy * o.sp * dt; o.went += o.sp * dt;
        var glow = Math.pow(Math.sin(Math.PI * Math.min(1, a * 1.15)), 0.6), len = Math.min(o.len, o.went);
        for (var q = 0; q < len; q++) {
          var f = 1 - q / len;
          put(o.i - o.dx * q, o.j - o.dy * q, (0.2 + f * 0.85) * glow, q === 0 && glow > 0.6 ? 3 : f > 0.6 ? 2 : 1, q < 2 ? 11 : 6);
        }
      }
    },
    // matrix rain: green code falling in columns at different speeds, a bright head on each stream
    // and a tail that fades away behind it
    rain: function (t, now, dt) {
      if (drops.length !== cols) { drops = []; for (var c = 0; c < cols; c++) drops.push(newDrop(c, false)); }
      V.fill(0); L.fill(0);
      var gate = 0.05 + (1 - opt.density) * 0.5;
      var on = ent < 1 ? seg(0, 0.75) : 1, sp = 0.4 + opt.speed * 0.12;
      for (var i = 0; i < cols; i++) {
        if (hash(i, 7) > (1 - gate) / U) continue;
        if (hash(i, 11) > on) continue;
        var d = drops[i]; d.y += d.sp * Math.min(dt, 0.05) * sp;
        if (d.y - d.len > rows) { drops[i] = d = newDrop(i, true); }
        for (var q = 0; q < d.len; q++) {
          var f = 1 - q / d.len, jj = Math.floor(d.y) - q, ff = f * f;
          put(i, jj, (d.near ? 0.22 : 0.1) + ff * (d.near ? 0.78 : 0.45), q === 0 ? 3 : q === 1 ? 2 : ff > 0.45 ? 2 : ff > 0.15 ? 1 : 0, q === 0 ? 11 : 5);
        }
      }
    },
    // the sea: a few wave trains of different lengths, each moving at the speed deep water gives
    // its length (longer waves outrun shorter ones), with sharp crests and flat troughs. Foam
    // gathers on the steepest crests and spray is thrown off them and falls back.
    tide: function (t, now, dt) {
      dt = Math.min(dt, 0.05);
      var e = ent < 1 ? ease(ent) : 1, ts = (now - start) / 1000 * (0.35 + opt.speed * 0.1);
      var amp = (1.4 + opt.density * 3.4) * (1 + (1 - e) * 0.8) * U, level = rows * (1.08 - 0.58 * e);
      var WV = [[64, 1, 0.3], [37, 0.55, 2.1], [23, 0.32, 4.4], [14, 0.16, 1.2]], g = 3.8 * U;
      var surf = new Float32Array(cols + 1), crestA = new Float32Array(cols + 1);
      for (var i = 0; i <= cols; i++) {
        var hsum = 0, cr = 0;
        for (var w = 0; w < WV.length; w++) {
          var kk = 6.283 / (WV[w][0] * U), A = amp * WV[w][1], th = kk * i - Math.sqrt(g * kk) * ts + WV[w][2] + (w === 3 ? 0.4 * Math.sin(ts * 0.3) : 0);
          hsum += A * Math.cos(th) + 0.5 * kk * A * A * Math.cos(2 * th);
          if (w === 0) cr = Math.cos(th);
        }
        surf[i] = level - hsum - 0.5 * U * noise3(i / U * 0.2, 0, ts * 0.8); crestA[i] = cr;
      }
      var sea = 0;
      for (var i2 = 0; i2 < cols; i2++) {
        var s0 = surf[i2], s1 = surf[i2 + 1], top = Math.min(s0, s1), slope = s0 - s1;
        var steep = Math.abs(slope) / U, foam = level - s0 > amp * 1.1 || steep > 0.6;
        if (foam && splashes.length < 160 && Math.random() < dt * (steep > 0.6 ? 6 : 2)) splashes.push({ x: i2, y: s0 - 0.5, vx: (2 + Math.random() * 4) * U, vy: -(3 + Math.random() * 6) * U, age: 0 });
        for (var j = 0; j < rows; j++) {
          var k = j * cols + i2, depth = j - s0, v = 0, l = 0, hu = 0;
          if (j >= top - 0.6 && j <= Math.max(s0, s1) + 0.6) { v = 0.95; l = 3; hu = 11; } // the surface line, unbroken on steep faces
          else if (depth > 0) {
            if (foam && depth < 2.5 * U && hash(i2, j + ((ts * 3) | 0)) > 0.45) { v = 0.55 - depth / U * 0.15; l = 2; hu = 11; } // foam just under a breaking crest
            else {
              var n = noise3(i2 / U * 0.08 - ts * 0.35, j / U * 0.25, ts * 0.5);
              v = Math.max(0, n - 0.2 - depth / U * 0.01) * 1.5; l = depth < 3 * U ? 2 : depth < 8 * U ? 1 : 0; hu = depth > 3 * U ? 1 : 9;
            }
          }
          V[k] = v; L[k] = l; HC[k] = hu;
        }
        sea += s0;
      }
      for (var s = splashes.length - 1; s >= 0; s--) {
        var sp2 = splashes[s]; sp2.age += dt; sp2.vy += 14 * U * dt; sp2.x += sp2.vx * dt; sp2.y += sp2.vy * dt;
        var si = Math.round(sp2.x); if (si < 0 || si >= cols || sp2.age > 2 || (sp2.vy > 0 && sp2.y > surf[si])) { splashes.splice(s, 1); continue; }
        put(sp2.x, sp2.y, 0.45, 1, 10);
      }
    },
    // contour lines of a slowly shifting landscape. Lines keep the same thickness on gentle and steep
    // ground (the distance to each line is measured against the slope), every fourth is heavier,
    // with hachures beside it.
    contour: function (t) {
      var steps = 6 + opt.density * 10, e = ent < 1 ? ent * 1.15 : 9, dr = t * 0.12;
      if (NF.length !== cols * rows) NF = new Float32Array(cols * rows);
      for (var j = 0, k = 0; j < rows; j++) for (var i = 0; i < cols; i++, k++) {
        var x = i / U, y = j / U;
        NF[k] = noise3(x * 0.028 + dr, y * 0.04, t * 0.22) * 0.75 + noise3(x * 0.07 + dr * 1.5, y * 0.1, t * 0.32 + 9) * 0.25;
      }
      for (var j2 = 0, k2 = 0; j2 < rows; j2++) for (var i2 = 0; i2 < cols; i2++, k2++) {
        var n = NF[k2], f = n * steps, idx = Math.round(f), lv = idx / steps;
        var gx = (NF[k2 + (i2 < cols - 1 ? 1 : 0)] - NF[k2 - (i2 > 0 ? 1 : 0)]) / (i2 > 0 && i2 < cols - 1 ? 2 : 1);
        var gy = (NF[k2 + (j2 < rows - 1 ? cols : 0)] - NF[k2 - (j2 > 0 ? cols : 0)]) / (j2 > 0 && j2 < rows - 1 ? 2 : 1);
        var gr = Math.hypot(gx, gy * 0.9) * steps, dc = Math.abs(f - idx) / Math.max(gr, 0.08); // distance to the line in cells
        var major = (idx % 4) === 0, wid = major ? 0.62 : 0.5;
        V[k2] = 0; L[k2] = 0;
        if (dc < wid) {
          if (lv > e) continue;
          V[k2] = (major ? 0.72 : 0.34) + (wid - dc) * 0.4; L[k2] = major ? 2 : 0; HC[k2] = lv < 0.4 ? 5 : lv < 0.62 ? 6 : 3;
          if (e - lv < 0.07) { V[k2] = 1; L[k2] = 3; HC[k2] = 0; }
        } else if (major && dc < 1.7 && lv <= e && hash(i2, j2) > 0.9) { V[k2] = 0.12; }
      }
    },
    // snow: flakes at different depths. Near ones are larger and fall faster across the page;
    // all of them flutter as they fall and are carried by a wind that gusts and dies down.
    snow: function (t, now, dt) {
      dt = Math.min(dt, 0.05);
      var want = Math.round(cols * rows * (0.007 + opt.density * 0.026) / (U * U)), ts = now / 1000;
      while (flakes.length < want) { var z = Math.pow(Math.random(), 1.6); flakes.push({ x: Math.random() * cols, y: ent < 1 ? -Math.random() * rows * 0.3 : Math.random() * rows, z: 0.25 + z * 0.75, ph: Math.random() * 6.3, fr: 0.5 + Math.random() * 0.9, vx: 0 }); }
      if (flakes.length > want) flakes.length = want;
      V.fill(0); L.fill(0);
      var live = ent < 1 ? Math.round(flakes.length * (0.25 + 0.75 * seg(0, 0.5))) : flakes.length, sp = (0.4 + opt.speed * 0.12) * (ent < 1 ? 1 + 2.2 * (1 - ease(ent)) : 1);
      var wind = windAt(t * 0.7) * 3.2 * U;
      for (var s = 0; s < live; s++) {
        var f = flakes[s]; if (f.z == null) { f.z = 0.4 + Math.random() * 0.6; f.fr = 1; f.vx = 0; }
        var flut = Math.sin(ts * f.fr * 3.1 + f.ph) * (0.6 + f.z * 0.9) * U;
        f.vx += (wind * f.z - f.vx) * dt * 1.2; // a flake takes a moment to catch the wind
        f.x += (f.vx + flut) * dt * sp; f.y += (0.9 + f.z * 4) * U * dt * sp * (1 + 0.2 * Math.cos(ts * f.fr * 3.1 + f.ph));
        if (f.y > rows) { f.y = -1; f.x = Math.random() * cols; }
        if (f.x < -2) f.x += cols + 4; else if (f.x > cols + 2) f.x -= cols + 4;
        if (f.z > 0.85) { put(f.x, f.y, 0.75, 3, 0); put(f.x - 1, f.y, 0.22, 1, 10); put(f.x + 1, f.y, 0.22, 1, 10); }
        else put(f.x, f.y, 0.12 + f.z * 0.4, f.z > 0.55 ? 1 : 0, 10);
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
          var ra0 = age - rn * 0.28; if (ra0 <= 0) continue; var rad = Math.sqrt(ra0) * (dr.big ? 14 : 6.5) * U; // a ring slows as it spreads
          var fade = (1 - age / life) / Math.sqrt(1 + rad / (4 * U)), stepA = 0.9 / rad;
          for (var a = 0; a < 6.283; a += stepA) put(dr.x + Math.cos(a) * rad, dr.y + Math.sin(a) * rad, 0.2 + fade * 0.5, fade > 0.5 ? 2 : 1, 2);
        }
      }
      // fish
      var want = Math.round(3 + opt.density * 6);
      if (ent < 1) { if (e > 0.2) while (fish.length < want) fish.push(newFish(true)); }
      else { var init = !fish.length; while (fish.length < want) fish.push(newFish(!init)); if (fish.length > want) fish.length = want; }
      if (food && now - food.t0 > 5000) food = null;
      var cx = cols / 2, cy = rows / 2;
      // each fish is a small body in water: the tail beat pushes it forward in pulses, drag
      // slows it between beats (burst and glide), the water resists sideways slip, and it can
      // only turn as fast as its speed allows. Fish keep apart, loosely follow neighbours, and
      // steer away from the edges before they reach them.
      dt = Math.min(dt, 0.05);
      for (var fi = 0; fi < fish.length; fi++) {
        var o = fish[fi];
        if (o.v == null) { o.v = o.sp * 0.6; o.turn = 0; o.mood = 0; o.beat = 0; }
        o.wd += dt * 0.35;
        // where it wants to go: a slow wander, plus edges, neighbours, food and the pointer
        var want0 = o.a + (noise3(o.wd, o.seed, 0.5) - 0.5) * 2.2, wx = Math.cos(want0), wy = Math.sin(want0), urge = 0;
        var mx = cols * 0.1 + 5 * U, my = rows * 0.12 + 5 * U;
        if (o.x < mx) wx += (mx - o.x) / mx * 2.5; if (o.x > cols - mx) wx -= (o.x - cols + mx) / mx * 2.5;
        if (o.y < my) wy += (my - o.y) / my * 2.5; if (o.y > rows - my) wy -= (o.y - rows + my) / my * 2.5;
        var ax = 0, ay = 0, nn = 0;
        for (var oj = 0; oj < fish.length; oj++) if (oj !== fi) {
          var q2 = fish[oj], ddx = q2.x - o.x, ddy = q2.y - o.y, dd2 = Math.hypot(ddx, ddy) || 1;
          if (dd2 < o.len * 0.9) { wx -= ddx / dd2 * (1 - dd2 / (o.len * 0.9)) * 2.2; wy -= ddy / dd2 * (1 - dd2 / (o.len * 0.9)) * 2.2; }
          else if (dd2 < o.len * 2.6) { ax += Math.cos(q2.a); ay += Math.sin(q2.a); nn++; }
        }
        if (nn) { wx += ax / nn * 0.35; wy += ay / nn * 0.35; }
        if (food) { var fd = Math.hypot(food.x - o.x, food.y - o.y); if (fd < 45 * U) { wx += (food.x - o.x) / fd * 3; wy += (food.y - o.y) / fd * 3; urge = fd > 3 * U ? 1 : -0.5; } }
        else if (opt.pointer && pointerOn > 0.5) { var pxc = sx / opt.cell, pyc = sy / opt.cell, pd = Math.hypot(pxc - o.x, pyc - o.y) || 1; if (pd < 16 * U) { wx -= (pxc - o.x) / pd * 1.2; wy -= (pyc - o.y) / pd * 1.2; urge = 0.6; } } // a hand over the water startles them
        var target = Math.atan2(wy, wx), err = angTo(o.a, target);
        // turning: limited by speed, and smoothed, so the body bends into the turn
        var maxTurn = (0.5 + o.v / (o.sp || 1) * 1.6);
        o.turn += (Math.max(-maxTurn, Math.min(maxTurn, err * 2.2)) - o.turn) * Math.min(1, dt * 4);
        o.a += o.turn * dt;
        // thrust in pulses from the tail beat; harder when hungry or startled, and when turning
        var cruise = o.sp * sp * (0.75 + 0.5 * noise3(o.wd * 0.7, o.seed + 3, 2));
        var goal = cruise * (1 + Math.max(0, urge) * 1.3) + Math.abs(o.turn) * 0.3 * U;
        var beat = Math.max(0, Math.sin(o.ph)); // power stroke on half the cycle
        var thrust = o.v < goal ? (goal - o.v) * 3.2 * (0.4 + beat * 1.2) : 0;
        o.v += (thrust - o.v * 0.55 - (urge < 0 ? o.v * 2 : 0)) * dt; // drag; braking by food
        if (o.v < 0.15 * U) o.v = 0.15 * U;
        o.x += Math.cos(o.a) * o.v * dt; o.y += Math.sin(o.a) * o.v * dt;
        // tail beats faster when pushing, slows to a lazy wave when gliding
        o.amp = 0.45 + Math.min(1, thrust / (o.sp * 1.5)) * 0.9;
        o.ph += dt * (2.2 + o.v / U * 1.1 + thrust / U * 0.25);
        // wake: a faint V spreading behind a fast fish
        if (o.v > o.sp * 0.7) { var ca0 = Math.cos(o.a), sa0 = Math.sin(o.a), wl = Math.min(10 * U, o.v * 1.1); for (var wq = 2; wq < wl; wq += 1) { var bx0 = o.x - ca0 * (o.len * 0.9 + wq), by0 = o.y - sa0 * (o.len * 0.9 + wq), spr = wq * 0.45, wv = 0.28 * (1 - wq / wl); put(bx0 - sa0 * spr, by0 + ca0 * spr, wv, 1, 2); put(bx0 + sa0 * spr, by0 - ca0 * spr, wv, 1, 2); } }
        drawFish(o);
      }
      // lily pads float over the fish
      brush = 5;
      if (!pads.length && cols) { var np = 2 + Math.round(opt.density * 3); for (var pi = 0; pi < np; pi++) pads.push({ x: Math.random() * cols, y: Math.random() * rows, r: (3 + Math.random() * 3.5) * U, a: Math.random() * 6.3, s: hash(pi, 9) }); }
      var pin = ent < 1 ? seg(0.3, 0.8) : 1;
      for (var p2 = 0; p2 < pads.length; p2++) {
        var pd2 = pads[p2], R = pd2.r * pin; if (R < 0.6 * U) continue;
        // pads float: a fish passing under pushes them, the water slows them again, and they turn a little as they go
        if (pd2.vx == null) { pd2.vx = 0; pd2.vy = 0; pd2.w = 0; }
        for (var f3 = 0; f3 < fish.length; f3++) { var fo = fish[f3], pdx = pd2.x - fo.x, pdy = pd2.y - fo.y, pdd = Math.hypot(pdx, pdy) || 1, reach2 = pd2.r + fo.w * 2; if (pdd < reach2) { var push = (1 - pdd / reach2) * fo.v * 0.9; pd2.vx += (pdx / pdd * 0.6 + Math.cos(fo.a) * 0.4) * push * dt; pd2.vy += (pdy / pdd * 0.6 + Math.sin(fo.a) * 0.4) * push * dt; pd2.w += (pdx * Math.sin(fo.a) - pdy * Math.cos(fo.a)) / pdd * push * 0.02 * dt; } }
        pd2.vx += (Math.sin(t * 0.7 + pd2.s * 9) * 0.15 * U - pd2.vx) * dt * 0.8; pd2.vy += (Math.cos(t * 0.5 + pd2.s * 7) * 0.1 * U - pd2.vy) * dt * 0.8; pd2.w *= Math.exp(-dt * 0.9);
        pd2.x += pd2.vx * dt; pd2.y += pd2.vy * dt; pd2.a += (0.03 + pd2.w) * dt;
        pd2.x = Math.max(-pd2.r, Math.min(cols + pd2.r, pd2.x)); pd2.y = Math.max(-pd2.r, Math.min(rows + pd2.r, pd2.y));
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
  // embers: a low fire along the bottom of the page. The flames lean with a shared, gusting wind;
  // smoke rises above them and drifts the same way. Each spark carries its own heat: hot air lifts
  // it, the air around drags it along, it cools as it climbs, and its colour follows its heat
  // (white, gold, orange, red) until it goes dark and falls back. Now and then a log pops.
  var nextPop = 0;
  function windAt(t) { return (noise3(t * 0.9, 3.1, 7) - 0.5) * 2 + (noise3(t * 3.2, 8.4, 2) - 0.5) * 0.6; }
  STYLES.embers = function (t, now, dt) {
    V.fill(0); L.fill(0);
    dt = Math.min(dt, 0.05);
    var e = ent < 1 ? ent : 1, spread = ent < 1 ? seg(0.08, 0.75) : 1, mid = cols / 2;
    var tall = (7 + opt.density * 14) * U, sp = 0.5 + opt.speed * 0.1, wind = windAt(t);
    // smoke: soft wisps that rise from the flames, spread and fade, carried by the wind
    if (e > 0.4) for (var j0 = 0; j0 < rows; j0++) {
      var up = rows - 1 - j0, hf = up / (rows || 1); if (up < tall * 0.6) continue;
      for (var i0 = 0; i0 < cols; i0++) {
        var x0 = i0 / U + wind * up / U * 0.5, sm = noise3(x0 * 0.045, (j0 / U + t * 9 * sp) * 0.06, t * 0.4) * 0.7 + noise3(x0 * 0.12, (j0 / U + t * 14 * sp) * 0.14, t) * 0.3;
        var reach0 = Math.abs(i0 - wind * up * 0.5 - mid) / (mid || 1); if (reach0 > spread) continue;
        var sv = (sm - 0.56) * 1.8 * (1 - hf) * (1 - hf);
        if (sv > 0.04 && hash(i0, j0 + ((t * 30) | 0)) < 0.35 + sv * 2) { var k0 = j0 * cols + i0; V[k0] = sv * 0.55 * Math.min(1, (e - 0.4) * 3); HC[k0] = 0; }
      }
    }
    for (var i = 0; i < cols; i++) {
      var reach = Math.abs(i - mid) / (mid || 1); if (reach > spread * 1.05) continue;
      var lit = Math.min(1, (spread * 1.05 - reach) * 6);
      var x = i / U, heat = 0.55 + 0.9 * noise3(x * 0.06, t * 0.7, 9); // a hotter or cooler stretch of the coal bed
      var hgt = tall * lit * heat * (0.6 + 0.6 * noise3(x * 0.11, t * 2.4 * sp, 3));
      // coals: a glowing bed that breathes slowly
      var coal = noise3(x * 0.3, t * 2, 1) * 0.7 + 0.3 * noise3(x * 0.9, t * 5, 4);
      put(i, rows - 1, 0.5 + coal * 0.5, coal > 0.62 ? 3 : 2, coal > 0.6 ? 6 : 3);
      if (coal > 0.5) put(i, rows - 2, (coal - 0.5) * 1.4, 1, 3);
      for (var q = 1; q < hgt + 2 * U; q++) {
        var y = rows - 1 - q, f = q / (hgt + 0.01);
        // the flame leans further with height, and its tongues rise faster than the wind moves
        var lean = wind * f * f * 2.4 * U, xl = (i - lean) / U;
        var tongue = noise3(xl * 0.3, (y / U + t * 16 * sp) * 0.28, t * 0.9) - 0.5;
        var v = (1 - f) * 1.15 + tongue * 0.9;
        if (v < 0.1) continue;
        put(i, y, Math.min(1, v), v > 0.8 ? 3 : v > 0.5 ? 2 : 1, f < 0.25 ? 11 : f < 0.5 ? 6 : f < 0.8 ? 3 : 4);
      }
    }
    // sparks
    var want = Math.round((10 + opt.density * 50) * spread);
    if (ent < 1 && !fired.first) { fired.first = 1; sparks.push({ x: mid, y: -2, vx: 0, vy: 22 * U, T: 1, fall: 1 }); }
    while (sparks.length < want) sparks.push(newSpark(mid + (Math.random() - 0.5) * cols * spread * 0.95, rows - 1 - Math.random() * tall * 0.5));
    if (ent >= 1 && now > nextPop) { // a log pops: a tight burst of hot, fast sparks
      var px0 = mid + (Math.random() - 0.5) * cols * 0.8, n0 = 5 + (Math.random() * 8 | 0);
      for (var pp = 0; pp < n0; pp++) { var sk = newSpark(px0, rows - 2, true); sparks.push(sk); }
      nextPop = now + 2500 + Math.random() * 6000;
    }
    for (var s = sparks.length - 1; s >= 0; s--) {
      var o = sparks[s];
      if (o.fall) { o.y += o.vy * dt; if (o.y >= rows - 2 * U) { sparks.splice(s, 1); continue; } put(o.x, o.y, 1, 3, 11); put(o.x, o.y - 1, 0.5, 2, 6); continue; }
      // the air: an updraft over the fire that weakens with height, the wind, and small eddies
      var hgt0 = (rows - o.y) / U, draft = 9 * U * Math.exp(-hgt0 / 18);
      var axr = wind * 7 * U * Math.min(1, hgt0 / 6) + (noise3(o.x / U * 0.08, o.y / U * 0.08, t * 3 + o.ph) - 0.5) * 16 * U;
      var ayr = -draft;
      var drag = 1.6 + (1 - o.T) * 1.2; // a cooled spark is lighter on lift and follows the air more
      o.vx += ((axr - o.vx) * drag) * dt;
      o.vy += ((ayr - o.vy) * drag - o.T * 18 * U + 5 * U) * dt; // lift from its own heat, against gravity
      o.x += o.vx * dt * sp; o.y += o.vy * dt * sp;
      o.T *= Math.exp(-dt * o.cool * sp);
      if (o.T < 0.08 || o.y < -2 || o.y > rows + 1 || o.x < -4 || o.x > cols + 4) { sparks.splice(s, 1); continue; }
      var T = o.T, hu = T > 0.75 ? 11 : T > 0.5 ? 6 : T > 0.28 ? 3 : 4;
      var flick = 0.85 + 0.15 * Math.sin(now * 0.03 + o.ph * 7);
      put(o.x, o.y, Math.min(1, (0.25 + T) * flick), T > 0.6 ? 3 : T > 0.35 ? 2 : 1, hu);
      // a short streak behind a fast spark
      var spd = Math.hypot(o.vx, o.vy), tl = Math.min(3, spd / U * 0.08);
      for (var tq = 1; tq <= tl; tq++) put(o.x - o.vx / spd * tq, o.y - o.vy / spd * tq, (0.15 + T * 0.5) * (1 - tq / (tl + 1)), 1, T > 0.5 ? 3 : 4);
    }
    if (sparks.length > 300) sparks.splice(0, sparks.length - 300);
  };
  function newSpark(x, y, pop) {
    var a = -Math.PI / 2 + (Math.random() - 0.5) * (pop ? 1.6 : 0.5), v = (pop ? 28 + Math.random() * 26 : 3 + Math.random() * 6) * U;
    return { x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, T: pop ? 1 : 0.6 + Math.random() * 0.4, cool: 0.35 + Math.random() * 0.6, ph: Math.random() * 9 };
  }
  // orbit: a sun and five planets on tilted, slightly elliptical orbits. Each planet follows
  // Kepler's laws: it speeds up near the sun and slows far from it, and the outer ones take
  // longer. Nearer planets draw a little larger. The ringed giant's ring passes in front of and
  // behind it, its moon goes round it, the belt turns at its own pace, and once in a while a
  // comet swings past the sun with its tail pointing away from it.
  var nextComet = 0;
  // distance (share of the system's size), size in cells, hue, ring, moon, eccentricity, perihelion
  var PLANETS = [[0.17, 0.9, 3, 0, 0, 0.12, 0.6], [0.3, 1.5, 2, 0, 0, 0.05, 2.2], [0.45, 1.3, 4, 0, 0, 0.09, 4.1], [0.66, 2.6, 6, 1, 0, 0.05, 1.1], [0.86, 1.8, 1, 0, 1, 0.07, 3.3]];
  function kepler(M, e) { var E = M; for (var it = 0; it < 6; it++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); return E; }
  function orbitFrame() {
    // the system sits across from the text: right of left-aligned text, left of right-aligned,
    // and centered (larger, behind the glass) when the text is centered
    var wide = cols > rows * 1.4, side = opt.align === 'right' ? -1 : opt.align === 'center' ? 0 : 1;
    var R = side && wide ? Math.min(cols * 0.34, rows * 0.95) : Math.min(cols * 0.46, rows * 1.05);
    var cx = wide && side ? cols * (0.5 + side * 0.15) : cols * 0.5, cy = rows * 0.5;
    return { R: R, cx: cx, cy: cy, k: 0.5 };
  }
  function orbitPos(pl, a, M) { // position in the orbit's own plane, sun at one focus
    var e = pl[5], E = kepler(M, e), ox = a * (Math.cos(E) - e), oy = a * Math.sqrt(1 - e * e) * Math.sin(E), w = pl[6];
    return { x: ox * Math.cos(w) - oy * Math.sin(w), y: ox * Math.sin(w) + oy * Math.cos(w) };
  }
  function spawnComet(F, x, y) {
    var from = x == null ? (Math.random() < 0.5 ? -1 : 1) : (x / opt.cell < F.cx ? -1 : 1);
    var cx0 = x == null ? F.cx + from * (F.R * 1.6 + 20 * U) : x / opt.cell, cy0 = y == null ? F.cy + (Math.random() - 0.5) * F.R * 0.9 : y / opt.cell;
    var dx = F.cx - cx0, dy = F.cy - cy0, d = Math.hypot(dx, dy) || 1, miss = (0.12 + Math.random() * 0.18) * F.R, sgn = Math.random() < 0.5 ? 1 : -1;
    // aim a little to one side of the sun, so it swings round instead of falling in
    var ax = F.cx - dy / d * miss * sgn - cx0, ay = F.cy + dx / d * miss * sgn - cy0, al = Math.hypot(ax, ay) || 1, v = (12 + Math.random() * 6) * U;
    comets.push({ x: cx0, y: cy0, vx: ax / al * v, vy: ay / al * v, age: 0 });
  }
  STYLES.orbit = function (t, now, dt) {
    V.fill(0); L.fill(0);
    dt = Math.min(dt, 0.05);
    var F = orbitFrame(), R = F.R, cx = F.cx, cy = F.cy, k = F.k, sp = 0.3 + opt.speed * 0.14;
    var sunIn = ent < 1 ? seg(0, 0.25) : 1;
    // far stars, twinkling softly
    var many = sparse(0.992 - opt.density * 0.012);
    for (var j = 0, kk = 0; j < rows; j++) for (var i = 0; i < cols; i++, kk++) {
      var h = hash(i, j); if (h > many) { V[kk] = (0.12 + 0.16 * noise3(i * 0.7, j * 0.7, t * 2 + h * 40)) * sunIn; }
    }
    var tt = (now - start) / 1000 * sp;
    var bodies = [];
    for (var n = 0; n < PLANETS.length; n++) {
      var pl = PLANETS[n], a = pl[0] * R, drawn = ent < 1 ? seg(0.2 + n * 0.1, 0.42 + n * 0.1) : 1;
      if (drawn <= 0) continue;
      // the path, traced from the top during the entrance
      var steps = Math.ceil(a * 6.3 / 1.5);
      for (var q = 0; q < steps * drawn; q++) {
        var M0 = q / steps * 6.283, p0 = orbitPos(pl, a, M0);
        if (hash(n, q) > 0.25) put(cx + p0.x, cy + p0.y * k, 0.26, 1, 0);
      }
      if (ent < 1 && drawn < 1) { var pe = orbitPos(pl, a, drawn * 6.283); put(cx + pe.x, cy + pe.y * k, 1, 3, pl[2]); continue; }
      // mean motion falls with distance to the power of 3/2 (Kepler's third law)
      var nm = 0.55 / Math.pow(pl[0] + 0.1, 1.5), p = orbitPos(pl, a, tt * nm * 0.2 + n * 1.9);
      bodies.push({ n: n, x: cx + p.x, y: cy + p.y * k, z: p.y / (R * 0.9), pl: pl });
    }
    // the belt: each rock at its own distance moves at its own pace, inner ones faster
    if (ent >= 0.75) for (var b = 0; b < 70 + opt.density * 120; b++) {
      var br = 0.52 + hash(b, 78) * 0.08, ba = hash(b, 77) * 6.283 + tt * 0.2 * 0.55 / Math.pow(br + 0.1, 1.5), rr = R * br;
      put(cx + Math.cos(ba) * rr, cy + Math.sin(ba) * rr * k + (hash(b, 79) - 0.5) * 1.2 * U, 0.18 + hash(b, 80) * 0.22, hash(b, 81) > 0.8 ? 1 : 0, 0);
    }
    bodies.sort(function (p1, p2) { return p1.z - p2.z; });
    var sunR = (2.6 * U + R * 0.07) * sunIn, drewSun = false;
    function sun() {
      drewSun = true; if (sunR < 0.3) return;
      var C = Math.ceil(sunR * 2.4);
      for (var yy = -C; yy <= C; yy++) for (var xx = -C; xx <= C; xx++) {
        var d = Math.hypot(xx, yy), ang2 = Math.atan2(yy, xx);
        var corona = sunR * (1.3 + 0.5 * noise3(Math.cos(ang2) * 2 + 5, Math.sin(ang2) * 2, t * 1.6));
        if (d <= sunR) { var gran = noise3(xx / U * 0.6, yy / U * 0.6, t * 3); setCell(cx + xx, cy + yy, 0.82 + gran * 0.18 - d / sunR * 0.2, d < sunR * 0.6 ? 3 : 2, d < sunR * 0.55 ? 11 : 6); }
        else if (d < corona) put(cx + xx, cy + yy, Math.pow(1 - (d - sunR) / (corona - sunR), 1.5) * 0.6, 1, 3);
      }
      if (ent < 0.3) { var fl = (1 - ent / 0.3); for (var r2 = 0; r2 < 4; r2++) for (var a2 = 0; a2 < 6.28; a2 += 0.08) put(cx + Math.cos(a2) * (sunR + (2 + r2 * 3 * (1 - fl)) * U), cy + Math.sin(a2) * (sunR + (2 + r2 * 3 * (1 - fl)) * U), fl * 0.6, 2, 6); }
    }
    for (var bi = 0; bi < bodies.length; bi++) {
      var o = bodies[bi];
      if (!drewSun && o.z > 0) sun();
      var pr = o.pl[1] * (0.8 * U + R / 32) * (1 + o.z * 0.12), lx = cx - o.x, ly = cy - o.y, ll = Math.hypot(lx, ly) || 1; lx /= ll; ly /= ll;
      var pc = Math.ceil(pr * 2.2);
      // the moon goes behind the planet on the far half of its circuit
      var moon = null;
      if (o.pl[4]) { var ma = tt * 1.6, mr = pr + 2.6 * U; moon = { x: o.x + Math.cos(ma) * mr, y: o.y + Math.sin(ma) * mr * 0.5, z: Math.sin(ma) }; }
      if (moon && moon.z < 0) put(moon.x, moon.y, 0.6, 2, 0);
      if (o.pl[3]) for (var ra = 0; ra < 6.283; ra += 0.05) { // back half of the ring
        if (Math.sin(ra) >= 0) continue; put(o.x + Math.cos(ra) * pr * 2.1, o.y + Math.sin(ra) * pr * 0.55, 0.4, 2, 11);
      }
      for (var yy2 = -pc; yy2 <= pc; yy2++) for (var xx2 = -pc; xx2 <= pc; xx2++) {
        var d2 = Math.hypot(xx2, yy2); if (d2 > pr + 0.6) continue;
        if (o.z < 0 && Math.hypot(o.x + xx2 - cx, o.y + yy2 - cy) < sunR) continue; // behind the sun
        if (d2 > pr) { setCell(o.x + xx2, o.y + yy2, 0, 0, 0); continue; }
        // a sphere lit from the sun: brightness follows the angle to the light, with a soft edge
        var nz = Math.sqrt(Math.max(0, 1 - (d2 / pr) * (d2 / pr))), lit = (xx2 / pr * lx + yy2 / pr * ly) * 0.85 + nz * 0.35;
        setCell(o.x + xx2, o.y + yy2, 0.25 + Math.max(0, lit) * 0.7, lit > 0.55 ? 3 : lit > 0.15 ? 2 : 1, o.pl[2]);
      }
      if (o.pl[3]) for (var ra2 = 0; ra2 < 6.283; ra2 += 0.05) { // front half, over the planet
        if (Math.sin(ra2) < 0) continue; put(o.x + Math.cos(ra2) * pr * 2.1, o.y + Math.sin(ra2) * pr * 0.55, 0.5, 2, 11);
        setCell(o.x + Math.cos(ra2) * pr * 2.1, o.y + Math.sin(ra2) * pr * 0.55, 0.5, 2, 11);
      }
      if (moon && moon.z >= 0) setCell(moon.x, moon.y, 0.8, 3, 0);
    }
    if (!drewSun) sun();
    // comets: pulled by the sun's gravity (inverse square), so they whip round it and leave.
    // The tail grows as the comet nears the sun and always points away from it.
    if (ent >= 1 && now > nextComet) { if (nextComet) spawnComet(F); nextComet = now + 25000 + Math.random() * 35000; }
    for (var c = comets.length - 1; c >= 0; c--) {
      var cm = comets[c], dx = cx - cm.x, dy = cy - cm.y, r2 = Math.max(9 * U * U, dx * dx + dy * dy), rd = Math.sqrt(r2), g = 900 * U * U * U / r2;
      cm.vx += dx / rd * g * dt; cm.vy += dy / rd * g * dt * k; cm.x += cm.vx * dt; cm.y += cm.vy * dt; cm.age += dt;
      if (cm.age > 30 || (cm.age > 3 && (cm.x < -40 * U || cm.x > cols + 40 * U || cm.y < -30 * U || cm.y > rows + 30 * U))) { comets.splice(c, 1); continue; }
      var tx = -dx / rd, ty = -dy / rd, CL = Math.min(26 * U, 5 * U + 160 * U * U / rd), vl = Math.hypot(cm.vx, cm.vy) || 1;
      for (var q2 = 0; q2 < CL; q2++) {
        var fq = q2 / CL, bend = fq * fq * 0.35; // the dust tail curves back along the path
        var ux = tx * (1 - bend) - cm.vx / vl * bend, uy = ty * (1 - bend) - cm.vy / vl * bend;
        put(cm.x + ux * q2, cm.y + uy * q2, (1 - fq) * 0.9, q2 === 0 ? 3 : fq < 0.25 ? 2 : 1, q2 < 2 * U ? 11 : 10);
      }
    }
  };
  // aurora: curtains of light over a ridge of hills. Each curtain has a sharp lower
  // hem and fades upward; folds travel along it, rays flicker and drift, and the light runs from green
  // low down to violet at the top, with a pink fringe on the hem when it is strongest.
  STYLES.aurora = function (t, now, dt) {
    V.fill(0); L.fill(0);
    var starsIn = ent < 1 ? seg(0, 0.25) : 1, unfurl = ent < 1 ? seg(0.15, 0.95) * 1.25 : 9, sp = 0.4 + opt.speed * 0.12;
    var tt = t * sp * 2.2;
    var horizon = rows;
    for (var j = 0, k = 0; j < horizon; j++) for (var i = 0; i < cols; i++, k++) {
      var h = hash(i, j); if (h > sparse(0.993)) { V[k] = (0.12 + 0.18 * noise3(i * 0.6, j * 0.6, t * 1.5 + h * 30)) * starsIn; L[k] = 0; }
    }
    if (ent >= 1 && now > nextSurge) { surges.push({ x: Math.random() < 0.5 ? -10 * U : cols + 10 * U, v: 0, t0: now }); surges[surges.length - 1].v = (surges[surges.length - 1].x < 0 ? 1 : -1) * (14 + Math.random() * 10) * U; nextSurge = now + 7000 + Math.random() * 9000; }
    for (var s = surges.length - 1; s >= 0; s--) { var su = surges[s]; su.x += su.v * dt; if (now - su.t0 > 16000) surges.splice(s, 1); }
    var ridgeTop = function (i) { return horizon - (rows * 0.06 + rows * 0.16 * Math.pow(noise3(i / U * 0.03, 4, 1), 1.6) + 2 * U * noise3(i / U * 0.12, 6, 1)); };
    var bright = 0.85 + opt.density * 0.7;
    // two curtains, the far one higher, dimmer and slower
    var CUR = [[0.42, 0.65, 0.75, 1.7], [0.58, 1, 1, 0]];
    for (var cu = 0; cu < CUR.length; cu++) {
      var C0 = CUR[cu], hemY = rows * C0[0], gain = C0[1], pace = C0[2], off = C0[3] * 40;
      for (var i2 = 0; i2 < cols; i2++) {
        var edge = unfurl - i2 / cols; if (edge <= 0) continue;
        var reveal = Math.min(1, edge * 5), x2 = i2 / U;
        // where the curtain is lit along its length: broad patches that drift and slowly pulse
        var band = noise3(x2 * 0.022 - tt * 0.3 * pace + off, 1 + cu, tt * 0.2), I = Math.max(0, band - 0.3) * 3.2;
        for (var s2 = 0; s2 < surges.length; s2++) { var dd = Math.abs(i2 - surges[s2].x); if (dd < 16 * U) I += Math.pow(1 - dd / (16 * U), 2) * 0.8 * gain; }
        if (I <= 0.02) continue;
        I *= reveal * bright * gain;
        // rays: fine vertical streaks that drift along the curtain and flicker
        var ray = 0.5 + 0.5 * noise3(x2 * 0.6 + tt * 0.8 * pace + off, tt * 1.6, 5 + cu);
        ray = 0.4 + 0.6 * ray * ray;
        // folds: waves travelling along the curtain move the hem up and down
        var hem = hemY + rows * 0.1 * (noise3(x2 * 0.012 + off, tt * 0.12, 2) - 0.5) + Math.sin(x2 * 0.08 - tt * 1.1 * pace + off) * 1.8 * U + Math.sin(x2 * 0.21 + tt * 1.7 * pace) * 0.7 * U;
        var Hs = rows * (0.12 + 0.18 * noise3(x2 * 0.03 + off, 3, tt * 0.25)) * (cu ? 1 : 0.8);
        var hill = ridgeTop(i2), y0 = Math.max(0, Math.floor(hem - Hs * 3.2));
        for (var y = y0; y < Math.min(hill - 1, hem + 2.5 * U); y++) {
          var above = hem - y, v;
          if (above < 0) v = I * ray * Math.max(0, 1 + above / (1.2 * U)) * 0.9; // the hem: a sharp lower edge
          else v = I * Math.pow(ray, 1 + above / Hs) * Math.exp(-above / Hs); // higher up only the rays carry on
          if (v < 0.09) continue;
          var fz = above / Hs, hu = above < 0.6 * U && I > 0.95 ? 7 : fz < 1.1 ? 5 : fz < 1.8 ? 9 : 8;
          put(i2, y, Math.min(1, v), v > 0.75 ? 3 : v > 0.45 ? 2 : v > 0.2 ? 1 : 0, hu);
        }
      }
    }
    // the ridge of hills along the horizon, dark and quiet, and the shoreline
    var hills = ent < 1 ? seg(0, 0.3) : 1;
    for (var i3 = 0; i3 < cols; i3++) {
      var r = ridgeTop(i3), ri = Math.round(r), rn = Math.round(ridgeTop(i3 + 1)); // the skyline, unbroken where it is steep
      for (var y5 = Math.min(ri, rn); y5 <= Math.max(ri, rn); y5++) put(i3, y5, 0.42 * hills, 1, 0);
      for (var y3 = Math.max(ri, rn) + 1; y3 < rows; y3++) { var k3 = y3 * cols + i3; V[k3] = hash(i3, y3) > 0.9 ? 0.08 * hills : 0; L[k3] = 0; }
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
    var amp = o.amp == null ? 1 : o.amp, bend = (o.turn || 0) * 0.55; // the body curves into a turn
    var wave = function (u) { return Math.sin(o.ph - u * 3.2) * u * u * 1.5 * U * amp + bend * u * u * len * 0.35; };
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
    var tint = opt.color || opt.style === 'rain', matrix = opt.style === 'rain';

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
        if (np && !opt.glass && underPlate(i * c, j * c, i * c + c, j * c + c)) continue;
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
        // matrix rain: every lit cell shows its own character, swapped now and then
        var ch = matrix ? 1 + ((hash(i * 7 + j, ((t * 2.2 + hash(j, i) * 9) | 0)) * nr) | 0) % nr : Math.min(nr, 1 + ((v * nr) | 0));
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
    if (onPage || insidePlate(e.clientX, e.clientY) || !opt.press) return;
    if (opt.style === 'night') spawnShooter(e.clientX, e.clientY);
    if (opt.style === 'embers') { var ex = e.clientX / opt.cell, ey = e.clientY / opt.cell; for (var n = 0; n < 18; n++) sparks.push(newSpark(ex, ey, 1)); }
    if (opt.style === 'orbit') { spawnComet(orbitFrame(), e.clientX, e.clientY); if (comets.length > 4) comets.shift(); }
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
      var recolor = (o.color != null && !!o.color !== !!opt.color) || (o.style && (o.style === 'rain') !== (opt.style === 'rain'));
      var reclear = o.clear != null && o.clear !== opt.clear;
      for (var k in o) if (o[k] != null) opt[k] = o[k];
      if (rebuild) resize(); else if (recolor) { opt.color = !!opt.color; buildAtlas(); }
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
