/* Grain field 2: a full-screen field of characters, lit like a scene.
   Every cell carries light (a colour) and a character. Characters come from a white atlas; a
   small colour buffer, one pixel per fine cell, is laid over them, so each character takes the
   exact colour of the light that falls on it. Two grids share the page: coarse cells for weather
   and water, fine cells (half size) for things that need detail, such as a koi's fins or Saturn's
   rings. Monochrome is the same light, read as grey.
   Page parts ([data-object] boxes and [data-hug] text) sit on panes of frosted glass, or on plain
   ground. API: window.Grain (mount, set, intro, pulse, dissolve, marks, preview, ...). */
(function () {
  'use strict';

  // ---- glyphs ---------------------------------------------------------------
  // 1..9 is the ramp from faint to full. The rest are drawn on purpose by the scenes.
  var GLYPHS = ' .:-=+*#%@|/\\_~\'`,;!<>()oO0123456789ABCDEFHKLMNPRSTXZ^v"' + '\u0001\u0002\u0003\u0004';
  var G = {}; for (var gi = 0; gi < GLYPHS.length; gi++) G[GLYPHS[gi]] = gi;
  var SQ = G['\u0001'], DOT = G['\u0002'], SQS = G['\u0003'], FULL = G['\u0004'];
  var BODY = null;
  var MATRIX = '0123456789ABCDEFHKLMNPRSTXZ<>:=+*';
  BODY = [G['@'], G['%'], G['#'], G['0'], G['@'], G['%'], G['O'], G['8']];
  var MX = []; for (gi = 0; gi < MATRIX.length; gi++) MX.push(G[MATRIX[gi]]);

  var atlases = {};
  function atlas(size) { // white glyphs, one tile each, `size` device pixels square
    size = Math.max(3, Math.round(size));
    if (atlases[size]) return atlases[size];
    var cv = document.createElement('canvas'); cv.width = size * GLYPHS.length; cv.height = size;
    var g = cv.getContext('2d');
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = (size < 10 ? '700 ' : size < 16 ? '600 ' : '500 ') + Math.round(size * 0.94) + 'px "Geist Mono", ui-monospace, monospace';
    for (var i = 1; i < GLYPHS.length; i++) {
      var x = i * size;
      if (i === SQ) { var s = Math.max(1, Math.round(size * 0.78)), o = Math.floor((size - s) / 2); g.fillRect(x + o, o, s, s); continue; }
      if (i === SQS) { var s2 = Math.max(1, Math.round(size * 0.46)), o2 = Math.floor((size - s2) / 2); g.fillRect(x + o2, o2, s2, s2); continue; }
      if (i === FULL) { g.fillRect(x, 0, size, size); continue; }
      if (i === DOT) { g.beginPath(); g.arc(x + size / 2, size / 2, size * 0.3, 0, 7); g.fill(); continue; }
      g.fillText(GLYPHS[i], x + size / 2, size / 2 + size * 0.04);
    }
    atlases[size] = cv;
    return cv;
  }

  // ---- GPU drawing -------------------------------------------------------------
  // One shared WebGL canvas draws every field. The CPU only fills two small textures (colour
  // and glyph per fine cell); a fragment shader stamps the glyphs from the atlases. For the
  // page's own field the glass is drawn here too: the field is rendered to a texture, shrunk
  // and blurred twice, and laid back inside soft-edged rounded panes, so the whole frame costs
  // one copy on the CPU side. Falls back to 2D drawing where WebGL is missing.
  function makeGL(cvIn) {
    var cv = null, gl = null, P = {}, tCol, tMeta, failed = false, texOf = typeof WeakMap === 'function' ? new WeakMap() : null;
    var fbA = null, fbB = null, fbC = null, chain = [], MAXR = 24;
    var VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
    var FIELD = [
      'precision highp float;',
      'uniform sampler2D uCol,uMeta,uAC,uAF;uniform vec2 uRes,uFC;uniform float uCd,uFd,uNG,uFull,uTC,uTF;uniform vec3 uGround;',
      'float glyph(sampler2D at,float g,vec2 l,float T){l=clamp(l,.5/T,1.-.5/T);return texture2D(at,vec2((g+l.x)/uNG,l.y)).a;}',
      'void main(){',
      ' vec2 p=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y);',
      ' vec2 fc=floor(p/uFd);vec2 tuv=(fc+.5)/uFC;',
      ' vec4 m=texture2D(uMeta,tuv);float g=floor(m.r*255.+.5);float fill=m.g;',
      ' if(g<.5&&fill<=0.){gl_FragColor=vec4(uGround,1.);return;}',
      ' float a,fa;',
      ' if(m.b>.5){vec2 cc=floor(p/uCd);vec2 l=(p-cc*uCd)/uCd;a=g>.5?glyph(uAC,g,l,uTC):0.;fa=fill>0.?glyph(uAC,uFull,l,uTC):0.;}',
      ' else{vec2 l=(p-fc*uFd)/uFd;a=g>.5?glyph(uAF,g,l,uTF):0.;fa=fill>0.?glyph(uAF,uFull,l,uTF):0.;}',
      ' float al=a+fill*fa*(1.-a);',
      ' gl_FragColor=vec4(mix(uGround,texture2D(uCol,tuv).rgb,al),1.);',
      '}'].join('\n');
    var BLUR = [
      'precision mediump float;uniform sampler2D uSrc;uniform vec2 uOut,uSrcSize,uScale;uniform float uR;',
      'void main(){vec2 uv=gl_FragCoord.xy/uOut*uScale;vec2 t=uR/uSrcSize;vec3 c=texture2D(uSrc,uv).rgb*.2;',
      ' c+=texture2D(uSrc,uv+vec2(t.x,0.)).rgb*.1+texture2D(uSrc,uv-vec2(t.x,0.)).rgb*.1+texture2D(uSrc,uv+vec2(0.,t.y)).rgb*.1+texture2D(uSrc,uv-vec2(0.,t.y)).rgb*.1;',
      ' c+=texture2D(uSrc,uv+t).rgb*.1+texture2D(uSrc,uv-t).rgb*.1+texture2D(uSrc,uv+vec2(t.x,-t.y)).rgb*.1+texture2D(uSrc,uv+vec2(-t.x,t.y)).rgb*.1;',
      ' gl_FragColor=vec4(c,1.);}'].join('\n');
    var GLASS = [
      'precision highp float;uniform sampler2D uField,uBlur;uniform vec2 uRes,uSize,uBScale;uniform vec4 uR[' + MAXR + '];uniform int uN;uniform float uRad,uFe,uFrost,uTint,uNoise;',
      'float sd(vec2 p,vec4 r){vec2 c=(r.xy+r.zw)*.5;vec2 h=(r.zw-r.xy)*.5;float rad=min(uRad,min(h.x,h.y));vec2 q=abs(p-c)-h+rad;return length(max(q,0.))+min(max(q.x,q.y),0.)-rad;}',
      'void main(){vec2 uv=gl_FragCoord.xy/uRes;vec3 f=texture2D(uField,uv).rgb;vec2 p=vec2(gl_FragCoord.x,uSize.y-gl_FragCoord.y);',
      ' float d=1e5;for(int i=0;i<' + MAXR + ';i++){if(i>=uN)break;d=min(d,sd(p,uR[i]));}',
      ' float m=1.-smoothstep(-uFe,uFe*.35,d);if(m<=0.){gl_FragColor=vec4(f,1.);return;}',
      ' vec3 b=texture2D(uBlur,uv*uBScale).rgb;',
      ' vec3 g=b*(1.+.45*(1.-uTint))+vec3(.03+uFrost*.035);',
      ' g=mix(g,vec3(.031,.035,.043),.12+uTint*.62);',
      ' float n=fract(sin(dot(floor(p),vec2(12.9898,78.233)))*43758.5453)-.5;g+=n*uNoise*.12;',
      ' gl_FragColor=vec4(mix(f,g,m),1.);}'].join('\n');
    function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(o); return o; }
    function program(fs, names) {
      var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw gl.getProgramInfoLog(p);
      var u = {}; names.forEach(function (n) { u[n] = gl.getUniformLocation(p, n); }); return { p: p, u: u };
    }
    function init() {
      if (gl || failed) return !!gl;
      try {
        cv = cvIn || document.createElement('canvas'); if (!cvIn) { cv.width = 64; cv.height = 64; }
        gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
        if (!gl) throw 0;
        P.field = program(FIELD, ['uCol', 'uMeta', 'uAC', 'uAF', 'uRes', 'uFC', 'uCd', 'uFd', 'uNG', 'uFull', 'uTC', 'uTF', 'uGround']);
        P.blur = program(BLUR, ['uSrc', 'uOut', 'uSrcSize', 'uScale', 'uR']);
        P.glass = program(GLASS, ['uField', 'uBlur', 'uRes', 'uSize', 'uBScale', 'uR', 'uN', 'uRad', 'uFe', 'uFrost', 'uTint', 'uNoise']);
        var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        tCol = tex(); tMeta = tex();
        cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); gl = null; failed = true; });
        return true;
      } catch (e) { gl = null; failed = true; return false; }
    }
    function tex(linear) {
      var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      var f = linear ? gl.LINEAR : gl.NEAREST;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    }
    function fbo(old, w, h) { // a render target, grown as needed
      if (old && old.w >= w && old.h >= h) return old;
      gl.activeTexture(gl.TEXTURE7); // never on a unit a program samples from
      var t = old ? old.t : tex(true), f = old ? old.f : gl.createFramebuffer(), W = Math.max(w, old ? old.w : 0), H = Math.max(h, old ? old.h : 0);
      gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      return { t: t, f: f, w: W, h: H };
    }
    function atlasTex(A) {
      var t = texOf && texOf.get(A); if (t) return t;
      var tt = tex(true); gl.bindTexture(gl.TEXTURE_2D, tt);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, A);
      if (texOf) texOf.set(A, tt);
      return tt;
    }
    var RECTS = new Float32Array(MAXR * 4);
    return {
      ok: function () { return init(); },
      // draws one field into the shared canvas; glass (optional) = { rects: [[x0,y0,x1,y1] css px], dpr, frost, tint, noise }
      draw: function (w, h, fc, fr, col8, meta8, A, Af, cd, fd, ground, glass) {
        if (cvIn) { if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } }
        else if (cv.width < w || cv.height < h) { cv.width = Math.max(cv.width, w); cv.height = Math.max(cv.height, h); }
        var useGlass = glass && glass.rects.length;
        var u = P.field.u; gl.useProgram(P.field.p);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tCol); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, fc, fr, 0, gl.RGBA, gl.UNSIGNED_BYTE, col8);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tMeta); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, fc, fr, 0, gl.RGBA, gl.UNSIGNED_BYTE, meta8);
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, atlasTex(A));
        gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, atlasTex(Af));
        gl.uniform1i(u.uCol, 0); gl.uniform1i(u.uMeta, 1); gl.uniform1i(u.uAC, 2); gl.uniform1i(u.uAF, 3);
        gl.uniform2f(u.uRes, w, h); gl.uniform2f(u.uFC, fc, fr); gl.uniform1f(u.uCd, cd); gl.uniform1f(u.uFd, fd);
        gl.uniform1f(u.uNG, GLYPHS.length); gl.uniform1f(u.uFull, FULL); gl.uniform1f(u.uTC, A.height); gl.uniform1f(u.uTF, Af.height);
        gl.uniform3f(u.uGround, ground[0] / 255, ground[1] / 255, ground[2] / 255);
        if (!useGlass) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.drawArrays(gl.TRIANGLES, 0, 3); return cv; }
        // 1. the field into a texture
        fbA = fbo(fbA, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, fbA.f); gl.viewport(0, 0, w, h); gl.drawArrays(gl.TRIANGLES, 0, 3);
        // 2. shrink it by halves (each step averages 4x4 texels, so fine characters never alias
        // into a grid), then blur the small copy twice
        var f = sat(glass.frost), k = 1 / (5 + f * 9), tw = Math.max(2, Math.round(w * k)), th = Math.max(2, Math.round(h * k));
        var ub = P.blur.u; gl.useProgram(P.blur.p); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(ub.uSrc, 0);
        var src = fbA, sw0 = w, sh0 = h, lvl = 0;
        while (sw0 > tw * 1.5 && lvl < 6) {
          var nw = Math.max(tw, Math.ceil(sw0 / 2)), nh = Math.max(th, Math.ceil(sh0 / 2));
          chain[lvl] = fbo(chain[lvl], nw, nh);
          gl.useProgram(P.blur.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src.t); gl.bindFramebuffer(gl.FRAMEBUFFER, chain[lvl].f); gl.viewport(0, 0, nw, nh);
          gl.uniform2f(ub.uOut, nw, nh); gl.uniform2f(ub.uSrcSize, src.w, src.h); gl.uniform2f(ub.uScale, sw0 / src.w, sh0 / src.h); gl.uniform1f(ub.uR, 1.0);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          src = chain[lvl]; sw0 = nw; sh0 = nh; lvl++;
        }
        var sw = sw0, shh = sh0;
        fbB = fbo(fbB, sw, shh); fbC = fbo(fbC, sw, shh);
        gl.useProgram(P.blur.p); gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, src.t); gl.bindFramebuffer(gl.FRAMEBUFFER, fbB.f); gl.viewport(0, 0, sw, shh);
        gl.uniform2f(ub.uOut, sw, shh); gl.uniform2f(ub.uSrcSize, src.w, src.h); gl.uniform2f(ub.uScale, sw / src.w, shh / src.h); gl.uniform1f(ub.uR, 1.5 + f);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.bindTexture(gl.TEXTURE_2D, fbB.t); gl.bindFramebuffer(gl.FRAMEBUFFER, fbC.f);
        gl.uniform2f(ub.uSrcSize, fbB.w, fbB.h); gl.uniform2f(ub.uScale, sw / fbB.w, shh / fbB.h); gl.uniform1f(ub.uR, 1.5 + f);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        // 3. the field, with glass laid in soft-edged panes
        var ug = P.glass.u, d = glass.dpr, n = Math.min(MAXR, glass.rects.length);
        for (var i = 0; i < n; i++) { var r = glass.rects[i]; RECTS[i * 4] = r[0] * d; RECTS[i * 4 + 1] = r[1] * d; RECTS[i * 4 + 2] = r[2] * d; RECTS[i * 4 + 3] = r[3] * d; }
        gl.useProgram(P.glass.p); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, fbA.t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, fbC.t);
        gl.uniform1i(ug.uField, 0); gl.uniform1i(ug.uBlur, 1);
        gl.uniform2f(ug.uRes, fbA.w, fbA.h); gl.uniform2f(ug.uSize, w, h); gl.uniform2f(ug.uBScale, sw / fbC.w * fbA.w / w, shh / fbC.h * fbA.h / h);
        gl.uniform4fv(ug.uR, RECTS); gl.uniform1i(ug.uN, n); gl.uniform1f(ug.uRad, 14 * d); gl.uniform1f(ug.uFe, 7 * d);
        gl.uniform1f(ug.uFrost, f); gl.uniform1f(ug.uTint, glass.tint); gl.uniform1f(ug.uNoise, glass.noise);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        return cv;
      }
    };
  }
  var GLR = makeGL(null); // shared by the settings previews

  // ---- maths ----------------------------------------------------------------
  var PERM = new Uint8Array(512);
  (function () {
    var s = 20231217; function r() { s = (s * 16807) % 2147483647; return s / 2147483647; }
    var p = []; for (var i = 0; i < 256; i++) p[i] = i;
    for (i = 255; i > 0; i--) { var j = (r() * (i + 1)) | 0, t = p[i]; p[i] = p[j]; p[j] = t; }
    for (i = 0; i < 512; i++) PERM[i] = p[i & 255];
  })();
  function fd(t) { return t * t * t * (t * (t * 6 - 15) + 10); }
  function gr(h, x, y, z) { h &= 15; var u = h < 8 ? x : y, v = h < 4 ? y : h === 12 || h === 14 ? x : z; return ((h & 1) ? -u : u) + ((h & 2) ? -v : v); }
  function noise(x, y, z) { // improved Perlin noise, about -1..1
    z = z || 0;
    var X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
    x -= X; y -= Y; z -= Z; X &= 255; Y &= 255; Z &= 255;
    var u = fd(x), v = fd(y), w = fd(z);
    var A = PERM[X] + Y, AA = PERM[A] + Z, AB = PERM[A + 1] + Z, B = PERM[X + 1] + Y, BA = PERM[B] + Z, BB = PERM[B + 1] + Z;
    var a = gr(PERM[AA], x, y, z), b = gr(PERM[BA], x - 1, y, z), c = gr(PERM[AB], x, y - 1, z), d = gr(PERM[BB], x - 1, y - 1, z);
    var e = gr(PERM[AA + 1], x, y, z - 1), f = gr(PERM[BA + 1], x - 1, y, z - 1), g = gr(PERM[AB + 1], x, y - 1, z - 1), hh = gr(PERM[BB + 1], x - 1, y - 1, z - 1);
    var l1 = a + u * (b - a), l2 = c + u * (d - c), l3 = e + u * (f - e), l4 = g + u * (hh - g);
    var m1 = l1 + v * (l2 - l1), m2 = l3 + v * (l4 - l3);
    return m1 + w * (m2 - m1);
  }
  function fbm(x, y, z, oct) { var s = 0, a = 0.5, n = 0; for (var o = 0; o < (oct || 4); o++) { s += a * noise(x, y, z); n += a; x *= 2.03; y *= 2.03; z *= 1.7; a *= 0.5; } return s / n; }
  function hash(i, j) { var h = (i * 374761393 + j * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function sat(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function smooth(a, b, x) { x = sat((x - a) / (b - a)); return x * x * (3 - 2 * x); }
  function mix(a, b, t) { return a + (b - a) * t; }
  function mixc(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function ramp(stops, t) { // stops: [[t, [r,g,b]], ...]
    if (t <= stops[0][0]) return stops[0][1];
    for (var i = 1; i < stops.length; i++) if (t <= stops[i][0]) return mixc(stops[i - 1][1], stops[i][1], (t - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]));
    return stops[stops.length - 1][1];
  }
  function angd(a, b) { var d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; }
  function rng(seed) { var s = (seed >>> 0) || 1; return function () { s = Math.imul(s ^ (s >>> 15), 2246822507) + 0x9E3779B9 | 0; s ^= s >>> 13; return ((s >>> 0) % 1000003) / 1000003; }; }

  // tone: light can run past 1 (a sun, a spark); it rolls off instead of clipping
  var TONE = new Uint8Array(2048);
  for (var ti = 0; ti < 2048; ti++) { var tv = ti / 512; TONE[ti] = Math.round(255 * Math.min(1, (1 - Math.exp(-2.4 * tv)) / (1 - Math.exp(-2.4)))); }
  var TH = 0.03; // light below this draws nothing

  var reduced = matchMedia('(prefers-reduced-motion: reduce)');
  var SCENES = {};

  // =============================================================================
  // A field: one canvas, one scene. The page has one main field; settings show small previews.
  function Field(canvas, main) {
    var F = this;
    F.main = main; F.canvas = canvas;
    var ctx = canvas.getContext('2d', { alpha: !!main });
    var ink = document.createElement('canvas'), ictx = ink.getContext('2d');
    var colCv = document.createElement('canvas'), colCtx = colCv.getContext('2d');
    var colImg = null, col32 = null, meta32 = null, meta8 = null;
    // paint: scenes can draw light with ordinary canvas paths, one pixel per fine cell; it is
    // read back and added to the fine light, so shapes get smooth, exact edges in characters
    var paint = document.createElement('canvas'), pctx = paint.getContext('2d', { willReadFrequently: true }), painted = false;
    F.paint = function () {
      if (!painted) { pctx.setTransform(1, 0, 0, 1, 0, 0); pctx.clearRect(0, 0, paint.width, paint.height); pctx.setTransform(2 / F.c, 0, 0, 2 / F.c, 0, 0); painted = true; }
      return pctx;
    };
    function readPaint(gain, strokes) {
      painted = false;
      var d = pctx.getImageData(0, 0, paint.width, paint.height).data, n = F.fc * F.fr;
      for (var i = 0, o = 0; i < n; i++, o += 4) {
        var a = d[o + 3]; if (a < 8) continue;
        var k = a / 255 / 255 * gain, f3 = i * 3;
        FL[f3] += d[o] * k; FL[f3 + 1] += d[o + 1] * k; FL[f3 + 2] += d[o + 2] * k;
        // see-through paint (fins, veils) is drawn in strokes that run along its edges
        if (strokes && a >= 215) FCH[i] = BODY[(hash(i, 7) * BODY.length) | 0];
        if (strokes && a < 215) {
          var fc = F.fc, gx = (d[o + 7] || 0) - (d[o - 1] || 0), gy = (d[o + fc * 4 + 3] || 0) - (d[o - fc * 4 + 3] || 0);
          if (Math.abs(gx) + Math.abs(gy) > 30) { var an = Math.atan2(gy, gx), q = ((an / Math.PI * 4 + 8.5) | 0) % 4; FCH[i] = q === 0 ? G['|'] : q === 1 ? G['/'] : q === 2 ? G['-'] : G['\\']; }
          else FCH[i] = G[':'];
        }
      }
    }
    F.opt = { style: 'night', cell: 12, speed: 5, density: 0.5, color: false, pointer: true, motion: 1, cap: 60, ripple: false, clear: 12, glass: true, frost: 0.6, tint: 0.5, noise: 0.25, align: 'left', press: false, ball: 'bayer' };
    F.dpr = 1; F.W = 0; F.H = 0; F.cols = 0; F.rows = 0; F.fc = 0; F.fr = 0; F.c = 12; F.U = 1;
    F.t = 0; F.ent = 1; F.plates = []; F.ground = [0, 0, 0];
    var CL = new Float32Array(0), CC = new Uint8Array(0), FL = new Float32Array(0), FCH = new Uint8Array(0), LUMF = new Float32Array(0);
    var scene = null, sceneName = '';
    var entT0 = 0, entDur = 0;

    // ---- writing light -------------------------------------------------------
    // coarse cell (i, j): add light; ch (optional) picks the character
    F.add = function (i, j, r, g, b, ch) {
      if (i < 0 || j < 0 || i >= F.cols || j >= F.rows) return;
      var k = j * F.cols + i, o = k * 3; CL[o] += r; CL[o + 1] += g; CL[o + 2] += b; if (ch) CC[k] = ch;
    };
    F.put = function (i, j, r, g, b, ch) {
      if (i < 0 || j < 0 || i >= F.cols || j >= F.rows) return;
      var k = j * F.cols + i, o = k * 3; CL[o] = r; CL[o + 1] = g; CL[o + 2] = b; CC[k] = ch || 0;
    };
    F.dim = function (i, j, f) { if (i < 0 || j < 0 || i >= F.cols || j >= F.rows) return; var o = (j * F.cols + i) * 3; CL[o] *= f; CL[o + 1] *= f; CL[o + 2] *= f; };
    // fine cell (i, j), half the size
    F.fadd = function (i, j, r, g, b, ch) {
      if (i < 0 || j < 0 || i >= F.fc || j >= F.fr) return;
      var k = j * F.fc + i, o = k * 3; FL[o] += r; FL[o + 1] += g; FL[o + 2] += b; if (ch) FCH[k] = ch;
    };
    F.fput = function (i, j, r, g, b, ch) {
      if (i < 0 || j < 0 || i >= F.fc || j >= F.fr) return;
      var k = j * F.fc + i, o = k * 3; FL[o] = r; FL[o + 1] = g; FL[o + 2] = b; FCH[k] = ch || 0;
    };
    // brighten a fine cell in place, keeping its character (used where the field meets a part)
    F.flift = function (i, j, f, add) {
      if (i < 0 || j < 0 || i >= F.fc || j >= F.fr) return;
      var k = j * F.fc + i, o = k * 3; FL[o] = FL[o] * f + add; FL[o + 1] = FL[o + 1] * f + add; FL[o + 2] = FL[o + 2] * f + add; if (!FCH[k] && add > 0.2) FCH[k] = G['.'];
    };
    F.fget = function (i, j) { if (i < 0 || j < 0 || i >= F.fc || j >= F.fr) return 0; var o = (j * F.fc + i) * 3; return FL[o] + FL[o + 1] + FL[o + 2]; };
    F.get = function (i, j, out) { var o = (j * F.cols + i) * 3; out[0] = CL[o]; out[1] = CL[o + 1]; out[2] = CL[o + 2]; return out; };
    // the side away from the text, for scenes with one big subject (orbit, ball)
    // 3.0: the subject sits in the widest empty column of the page, not under panes or text.
    F._fx = null; F._fxAt = 0;
    F.focusX = function () {
      var a = F.opt.align, def = a === 'right' ? 0.3 : a === 'center' ? 0.5 : 0.7, now = Date.now();
      if (now - F._fxAt < 1000 && F._fx != null) return F._fx;
      F._fxAt = now;
      try {
        var vw = innerWidth, vh = innerHeight, segs = [];
        document.querySelectorAll('.o-dither.gone, .sfloat').forEach(function (el) {
          var r = el.getBoundingClientRect();
          if (r.width < 4 || r.height < 60 || r.bottom < vh * 0.15 || r.top > vh * 0.85 || r.width > vw * 0.9) return;
          segs.push([Math.max(0, r.left - 24), Math.min(vw, r.right + 24)]);
        });
        segs.sort(function (x, y) { return x[0] - y[0]; });
        var best = 0, bx = def * vw, cur = 0;
        segs.concat([[vw, vw]]).forEach(function (g) { if (g[0] - cur > best) { best = g[0] - cur; bx = (cur + g[0]) / 2; } cur = Math.max(cur, g[1]); });
        F._fx = best > vw * 0.3 ? bx / vw : def;
      } catch (_) { F._fx = def; }
      return F._fx;
    };
    F.seg = function (a, b) { return smooth(a, b, F.ent); };
    F.noise = noise; F.fbm = fbm; F.hash = hash;

    // ---- size ------------------------------------------------------------------
    F.resize = function (w, h) {
      F.dpr = F.opt.pdpr || Math.min(2, window.devicePixelRatio || 1);
      F.W = w; F.H = h; F.c = F.opt.cell; F.U = 12 / F.c;
      canvas.width = Math.max(1, Math.round(w * F.dpr)); canvas.height = Math.max(1, Math.round(h * F.dpr));
      if (main) { canvas.style.width = w + 'px'; canvas.style.height = h + 'px'; }
      ink.width = canvas.width; ink.height = canvas.height;
      F.cols = Math.ceil(w / F.c); F.rows = Math.ceil(h / F.c); F.fc = F.cols * 2; F.fr = F.rows * 2;
      CL = new Float32Array(F.cols * F.rows * 3); CC = new Uint8Array(F.cols * F.rows);
      FL = new Float32Array(F.fc * F.fr * 3); FCH = new Uint8Array(F.fc * F.fr); LUMF = new Float32Array(F.fc * F.fr);
      paint.width = F.fc; paint.height = F.fr;
      colCv.width = F.fc; colCv.height = F.fr; colImg = colCtx.createImageData(F.fc, F.fr); col32 = new Uint32Array(colImg.data.buffer); meta8 = new Uint8Array(F.fc * F.fr * 4); meta32 = new Uint32Array(meta8.buffer);
      if (scene && scene.resize) scene.resize();
    };
    F.useScene = function (name) {
      var bm = /^ball-(\w+)$/.exec(name || '');
      if (bm) { F.opt.ball = bm[1]; name = 'ball'; } else if (name === 'ball') F.opt.ball = 'bayer';
      if (!SCENES[name]) name = 'night';
      sceneName = name; scene = SCENES[name](F); F.scene = scene;
    };
    F.intro = function (k) {
      entDur = (scene && scene.intro || 2600) * (F.opt.motion || 1) * (k || 1);
      entT0 = performance.now(); F.ent = 0;
      if (scene && scene.prep) scene.prep();
      return entDur;
    };
    F.press = function (x, y) { if (scene && scene.press) scene.press(x, y); };

    // ---- pointer and rings -----------------------------------------------------
    F.px = -9999; F.py = -9999; var sx = -9999, sy = -9999; F.pon = 0; F.ptarget = 0;
    var rings = [];
    F.pulse = function (x, y, s) {
      s = s == null ? 1 : s;
      rings.push({ x: x, y: y, t0: performance.now(), v: 480 + 360 * s, life: 1 + 0.5 * s, s: 0.5 + 0.5 * s });
      if (rings.length > 12) rings.shift();
    };

    // ---- a frame ----------------------------------------------------------------
    F.extra = null; // main field: marks, glass and the clock's grains draw after the scene
    F.frame = function (now, dt) {
      if (!F.cols || !scene) return;
      if (F.ent < 1 && entDur) F.ent = Math.min(1, (now - entT0) / entDur);
      var k = 0.2 + F.opt.speed * 0.16; // speed 5 is 1x
      F.t += dt * k; F.dt = dt * k; F.now = now;
      CL.fill(0); CC.fill(0); FL.fill(0); FCH.fill(0);
      scene.step(F.dt, F.t);
      if (painted) readPaint(scene.gain || 1.25, scene.strokes);
      if (F.mark) F.mark(now);
      draw(now);
      if (F.extra) F.extra(ctx, now, dt);
    };

    function draw(now) {
      var c = F.c, d = F.dpr, cd = c * d, fdv = cd / 2, cols = F.cols, rows = F.rows, fc = F.fc;
      var A = atlas(cd), Af = atlas(fdv), T = A.height, Tf = Af.height;
      var mono = !F.opt.color && !(scene && scene.alwaysColor), nofill = !!(scene && scene.noFill);
      // pointer light and rings, in coarse cells
      sx += (F.px - sx) * 0.3; sy += (F.py - sy) * 0.3;
      if (sx < -999) { sx = F.px; sy = F.py; }
      F.pon += (F.ptarget - F.pon) * 0.1;
      var usePtr = F.opt.pointer && F.pon > 0.01 && main, R = 140, R2 = R * R;
      var rn = [];
      rings = rings.filter(function (r) { return (now - r.t0) / 1000 < r.life; });
      for (var q = 0; q < rings.length; q++) { var age = (now - rings[q].t0) / 1000; rn.push([rings[q].x, rings[q].y, age * rings[q].v, 1 - age / rings[q].life, rings[q].s]); }
      var pc0 = 0, pc1 = -1, pr0 = 0, pr1 = -1;
      if (usePtr) { pc0 = Math.floor((sx - R) / c); pc1 = Math.floor((sx + R) / c); pr0 = Math.floor((sy - R) / c); pr1 = Math.floor((sy + R) / c); }

      // fine luminance, to know which coarse cells hand over to fine ones
      var nf = F.fc * F.fr, i, j;
      for (i = 0; i < nf; i++) { var o3 = i * 3; LUMF[i] = 0.3 * FL[o3] + 0.59 * FL[o3 + 1] + 0.11 * FL[o3 + 2]; }
      col32.fill(0);
      var useGL = !F.opt.noGL && (F.gl ? F.gl.ok() : GLR.ok());
      F.drewGL = false;
      if (useGL) meta32.fill(0);
      else { ictx.globalCompositeOperation = 'source-over'; ictx.clearRect(0, 0, ink.width, ink.height); }
      var data = colImg.data;
      for (j = 0; j < rows; j++) {
        var y = j * c + c / 2;
        for (i = 0; i < cols; i++) {
          var kk = j * cols + i, o = kk * 3, r = CL[o], g = CL[o + 1], b = CL[o + 2];
          var x = i * c + c / 2, boost = 0;
          if (usePtr && i >= pc0 && i <= pc1 && j >= pr0 && j <= pr1) {
            var dx = x - sx, dy = y - sy, d2 = dx * dx + dy * dy;
            if (d2 < R2) boost += (1 - d2 / R2) * (1 - d2 / R2) * F.pon * 0.55;
          }
          for (var m = 0; m < rn.length; m++) {
            var rg = rn[m], ex = x - rg[0], ey = y - rg[1], dd = Math.abs(Math.sqrt(ex * ex + ey * ey) - rg[2]), band = 24 * rg[4];
            if (dd < band) boost += (1 - dd / band) * rg[3] * 0.9;
          }
          if (boost > 0) { var lumc = 0.3 * r + 0.59 * g + 0.11 * b; if (lumc > 0.01) { var kb = 1 + boost * 2.2; r *= kb; g *= kb; b *= kb; } else { r += boost * 0.22; g += boost * 0.22; b += boost * 0.22; } }
          var f0 = (j * 2) * fc + i * 2, lit = LUMF[f0] > TH || LUMF[f0 + 1] > TH || LUMF[f0 + fc] > TH || LUMF[f0 + fc + 1] > TH;
          if (!lit) {
            var lum = 0.3 * r + 0.59 * g + 0.11 * b;
            if (lum <= TH) continue;
            var ch = CC[kk] || 1 + Math.min(8, (TONE[Math.min(2047, (lum * 512) | 0)] / 255 * 9) | 0);
            var mxc = r > g ? (r > b ? r : b) : (g > b ? g : b);
            if (useGL) { var mv = mpack(ch, nofill ? 0 : mxc, 1); meta32[f0] = mv; meta32[f0 + 1] = mv; meta32[f0 + fc] = mv; meta32[f0 + fc + 1] = mv; }
            else { if (mxc > 0.55 && !nofill) cellFill(A, T, i * cd, j * cd, cd, mxc); ictx.drawImage(A, ch * T, 0, T, T, i * cd, j * cd, cd, cd); }
            var px = pack(r, g, b, mono);
            col32[f0] = px; col32[f0 + 1] = px; col32[f0 + fc] = px; col32[f0 + fc + 1] = px;
          } else {
            // the fine grid takes over this cell; the coarse light fills in around it, finely
            var lumC = 0.3 * r + 0.59 * g + 0.11 * b;
            for (var s = 0; s < 4; s++) {
              var fk = f0 + (s & 1) + (s >> 1) * fc, fo = fk * 3, lf = LUMF[fk], fx = i * 2 + (s & 1), fy = j * 2 + (s >> 1);
              var rr, gg, bb, chf;
              if (lf > TH) {
                rr = FL[fo]; gg = FL[fo + 1]; bb = FL[fo + 2];
                if (boost > 0) { var kb2 = 1 + boost * 1.6; rr *= kb2; gg *= kb2; bb *= kb2; }
                chf = FCH[fk] || 1 + Math.min(8, (TONE[Math.min(2047, (lf * 512) | 0)] / 255 * 9) | 0);
              } else if (lumC > TH) {
                rr = r; gg = g; bb = b; chf = 1 + Math.min(8, (TONE[Math.min(2047, (lumC * 512) | 0)] / 255 * 9) | 0);
              } else continue;
              var mxf = rr > gg ? (rr > bb ? rr : bb) : (gg > bb ? gg : bb);
              if (useGL) meta32[fk] = mpack(chf, chf !== SQ && chf !== SQS && !nofill ? mxf : 0, 0);
              else { if (mxf > 0.55 && chf !== SQ && chf !== SQS && !nofill) cellFill(Af, Tf, fx * fdv, fy * fdv, fdv, mxf); ictx.drawImage(Af, chf * Tf, 0, Tf, Tf, fx * fdv, fy * fdv, fdv, fdv); }
              col32[fk] = pack(rr, gg, bb, mono);
            }
          }
        }
      }
      if (useGL) {
        var R = F.gl || GLR, gcv = R.draw(canvas.width, canvas.height, F.fc, F.fr, colImg.data, meta8, A, Af, cd, fdv, F.ground, F.glassGL ? F.glassGL() : null); F.drewGL = true;
        // the page's field is shown straight from its own GL canvas; only previews copy
        if (F.gl) { if (F.overlay) { ctx.clearRect(0, 0, canvas.width, canvas.height); F.overlay = false; } }
        else ctx.drawImage(gcv, 0, gcv.height - canvas.height, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
        return;
      }
      colCtx.putImageData(colImg, 0, 0);
      ictx.globalCompositeOperation = 'source-in';
      ictx.imageSmoothingEnabled = false;
      ictx.drawImage(colCv, 0, 0, F.fc, F.fr, 0, 0, F.fc * fdv, F.fr * fdv);
      var gr0 = F.ground;
      ctx.fillStyle = 'rgb(' + gr0[0] + ',' + gr0[1] + ',' + gr0[2] + ')';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(ink, 0, 0);
    }
    var little = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;
    function pack(r, g, b, mono) {
      if (mono) { var l = 0.3 * r + 0.59 * g + 0.11 * b; r = g = b = l; }
      // tone the brightest channel and scale the others with it, so colours keep their hue
      var mx = r > g ? (r > b ? r : b) : (g > b ? g : b), k = mx > 1e-4 ? TONE[Math.min(2047, (mx * 512) | 0)] / mx : 0;
      var R = Math.min(255, r * k) | 0, Gg = Math.min(255, g * k) | 0, B = Math.min(255, b * k) | 0;
      return little ? (255 << 24 | B << 16 | Gg << 8 | R) >>> 0 : (R << 24 | Gg << 16 | B << 8 | 255) >>> 0;
    }
    function mpack(ch, mx, coarse) {
      var f = mx > 0.55 ? (mx - 0.55) * 0.45 : 0; f = f <= 0.02 ? 0 : f > 0.32 ? 0.32 : f; f = (f * 255) | 0;
      return little ? (255 << 24 | (coarse ? 255 : 0) << 16 | f << 8 | ch) >>> 0 : (ch << 24 | f << 16 | (coarse ? 255 : 0) << 8 | 255) >>> 0;
    }
    // bright cells get a soft fill behind the character, so a sun or a lit body reads as solid
    function cellFill(A, T, x, y, size, mx) {
      var a = (mx - 0.55) * 0.45; if (a <= 0.02) return;
      ictx.globalAlpha = a > 0.32 ? 0.32 : a; ictx.drawImage(A, FULL * T, 0, T, T, x, y, size, size); ictx.globalAlpha = 1;
    }
    F.ctx = ctx;
  }

  // =============================================================================
  // SCENES. Each is made for one field: F.cols x F.rows coarse cells, twice that in fine cells.
  // Sizes are given for 12 px cells and scaled by U, so a smaller cell draws the same scene finer.
  // ent runs 0 to 1 during the entrance.

  // ---- Night: a dark sky turning slowly over a ridge ----------------------------
  SCENES.night = function (F) {
    var stars = [], meteors = [], band = null, nextMeteor = 3, ridge = [];
    var STAR_COL = [[0.75, 0.85, 1.25], [0.95, 0.97, 1.1], [1.1, 1.05, 0.95], [1.2, 0.98, 0.78], [1.25, 0.85, 0.65]];
    function build() {
      var r = rng(7), area = F.W * F.H, n = Math.round(area / 2600 * (0.35 + F.opt.density * 1.3));
      stars = [];
      for (var i = 0; i < n; i++) {
        var m = Math.pow(r(), 3.2); // most stars are faint
        stars.push({ x: r() * F.W * 1.3 - F.W * 0.15, y: r() * F.H * 1.3 - F.H * 0.15, m: m, c: STAR_COL[(r() * r() * 5) | 0], ph: r() * 100, sp: 0.6 + r() * 2.2 });
      }
      // the dust band: diagonal, stippled, with dark lanes
      band = new Float32Array(F.cols * F.rows);
      var ax = F.W * 0.1, ay = F.H * 1.05, bx = F.W * 0.95, by = -F.H * 0.1, lx = bx - ax, ly = by - ay, ll = Math.sqrt(lx * lx + ly * ly);
      for (var j = 0; j < F.rows; j++) for (var k = 0; k < F.cols; k++) {
        var x = k * F.c, y = j * F.c, d = ((x - ax) * ly - (y - ay) * lx) / ll, w = F.H * 0.16;
        var core = Math.exp(-(d * d) / (w * w)), lane = Math.max(0, fbm(k * 0.06 * (F.c / 12), j * 0.06 * (F.c / 12), 3.3, 4));
        band[j * F.cols + k] = core * (0.55 + 0.6 * fbm(k * 0.03 * (F.c / 12), j * 0.03 * (F.c / 12), 9.1, 4)) * (1 - smooth(0.05, 0.3, lane) * 0.85 * Math.exp(-(d * d) / (w * w * 0.15)));
      }
      ridge = [];
      for (var i2 = 0; i2 < F.cols; i2++) {
        var u = i2 / F.cols;
        ridge.push(F.rows * (0.9 - 0.06 * (0.5 + 0.5 * noise(u * 3.1, 1.7)) - 0.05 * Math.max(0, noise(u * 9, 4.2)) - 0.012 * noise(u * 40, 2)));
      }
    }
    function meteor(x, y, big) {
      var a = Math.PI * (0.12 + Math.random() * 0.22) * (Math.random() < 0.5 ? 1 : -1) + Math.PI / 2 * 0;
      var dir = x == null ? (Math.random() < 0.5 ? 1 : -1) : (x < F.W / 2 ? 1 : -1);
      var ang = dir > 0 ? 0.35 + Math.random() * 0.35 : Math.PI - 0.35 - Math.random() * 0.35;
      meteors.push({ x: x == null ? F.W * (0.15 + Math.random() * 0.7) : x, y: y == null ? F.H * (0.05 + Math.random() * 0.3) : y, a: ang, v: (700 + Math.random() * 500) * (big ? 1.2 : 1), life: 0.7 + Math.random() * 0.6 + (big ? 0.4 : 0), t: 0, b: big ? 1.6 : 1 });
      if (meteors.length > 6) meteors.shift();
    }
    build();
    return {
      intro: 2800,
      resize: build,
      prep: function () { meteors = []; },
      press: function (x, y) { meteor(x, y, true); },
      step: function (dt, t) {
        var ent = F.ent, cx = F.W / 2, cy = F.H * 0.45, maxd = Math.sqrt(cx * cx + cy * cy);
        // the sky turns about a pole above the top left corner, very slowly
        var rot = t * 0.004, pc = Math.cos(rot), ps = Math.sin(rot), polx = -F.W * 0.3, poly = -F.H * 0.6;
        // band
        var bandOn = F.seg(0.25, 0.8);
        if (bandOn > 0) for (var j = 0; j < F.rows; j++) for (var i = 0; i < F.cols; i++) {
          if (j > ridge[i]) continue;
          var bv = band[j * F.cols + i] * bandOn; if (bv < 0.08) continue;
          if (hash(i, j) < bv * 0.7) { var tw = 0.85 + 0.15 * noise(i * 0.7, j * 0.7, t * 0.6); var wm = Math.max(0, bv - 0.5) * 2; F.add(i, j, (0.36 + 0.3 * wm) * bv * tw, (0.36 + 0.12 * wm) * bv * tw, (0.52 - 0.1 * wm) * bv * tw, bv > 0.7 ? G['+'] : bv > 0.45 ? G[':'] : G['.']); }
        }
        // stars
        for (var s = 0; s < stars.length; s++) {
          var st = stars[s], rx = st.x - polx, ry = st.y - poly, x = polx + rx * pc - ry * ps, y = poly + rx * ps + ry * pc;
          if (x < 0 || y < 0 || x >= F.W || y >= F.H) continue;
          var fi = (x / F.c * 2) | 0, fj = (y / F.c * 2) | 0, ci = fi >> 1;
          if (ci >= 0 && ci < F.cols && fj / 2 > ridge[ci] - 0.5) continue;
          var on = 1;
          if (ent < 1) { var dd = Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy)) / maxd, lt = (ent - dd * 0.6) / 0.15; if (lt < 0) continue; on = lt < 1 ? lt * (1 + 2 * (1 - lt)) : 1; }
          // scintillation: faster and deeper nearer the horizon
          var hz = y / F.H, sc = 1 + (0.18 + 0.3 * hz) * noise(st.ph, t * st.sp * 2.4);
          var b = (0.45 + st.m * 1.8) * sc * on, c = st.c;
          var ch = st.m > 0.55 ? G['*'] : st.m > 0.25 ? G['+'] : st.m > 0.08 ? G[':'] : G['.'];
          F.fadd(fi, fj, b * c[0], b * c[1], b * c[2], ch);
          if (st.m > 0.6) { var hb = b * 0.22; F.fadd(fi - 1, fj, hb * c[0], hb * c[1], hb * c[2], G['-']); F.fadd(fi + 1, fj, hb * c[0], hb * c[1], hb * c[2], G['-']); F.fadd(fi, fj - 1, hb * c[0], hb * c[1], hb * c[2], G['|']); F.fadd(fi, fj + 1, hb * c[0], hb * c[1], hb * c[2], G['|']); }
        }
        // airglow above the ridge, and the ridge's own faint rim
        for (var i3 = 0; i3 < F.cols; i3++) {
          var top = Math.floor(ridge[i3]);
          var gOn = F.seg(0, 0.4);
          for (var k = 1; k < 9; k++) { var gl = 0.16 * Math.pow(1 - k / 9, 1.5) * gOn; if (hash(i3, top - k + 99) < 0.75 - k * 0.07) F.add(i3, top - k, gl * (k < 3 ? 1.1 : 0.35), gl * (k < 3 ? 0.55 : 0.75), gl * (k < 3 ? 0.35 : 1.15), k < 3 ? G[':'] : G['.']); }
          var slope = ridge[Math.min(F.cols - 1, i3 + 1)] - ridge[Math.max(0, i3 - 1)];
          F.add(i3, top, 0.22 * gOn, 0.24 * gOn, 0.3 * gOn, slope < -0.4 ? G['/'] : slope > 0.4 ? G['\\'] : G['_']);
          for (var jj = top + 1; jj < F.rows; jj++) if (hash(i3 * 3, jj * 7) < 0.22) F.add(i3, jj, 0.035 * gOn, 0.04 * gOn, 0.055 * gOn, G['.']);
        }
        // meteors
        nextMeteor -= dt;
        if (nextMeteor < 0 && ent >= 1) { meteor(); nextMeteor = 4 + Math.random() * 9 / (0.5 + F.opt.density); }
        if (ent > 0.55 && ent < 0.6 && !meteors.length) meteor();
        for (var q = meteors.length - 1; q >= 0; q--) {
          var me = meteors[q]; me.t += dt;
          var u = me.t / me.life; if (u > 1.6) { meteors.splice(q, 1); continue; }
          var ca = Math.cos(me.a), sa = Math.sin(me.a), hx = me.x + ca * me.v * Math.min(u, 1) * me.life, hy = me.y + sa * me.v * Math.min(u, 1) * me.life;
          var flare = u < 1 ? Math.sin(Math.PI * Math.pow(u, 0.7)) : 0, len = 140 * me.b, fcell = F.c / 2;
          var tch = Math.abs(ca) > 0.85 ? G['-'] : (ca * sa > 0 ? G['\\'] : G['/']);
          for (var dsl = 0; dsl < len; dsl += fcell * 0.7) {
            var w = 1 - dsl / len, px = hx - ca * dsl, py = hy - sa * dsl;
            var fade = u < 1 ? flare : Math.max(0, 1 - (u - 1) / 0.6) * 0.25 * w;
            var bb = (u < 1 ? flare * Math.pow(w, 2.2) * 1.3 : fade * 0.6) * me.b;
            if (bb < 0.02) continue;
            F.fadd((px / fcell) | 0, (py / fcell) | 0, bb * (0.75 + 0.25 * w), bb, bb * (0.85 + 0.3 * (1 - w)), dsl < fcell ? G['*'] : tch);
          }
        }
      }
    };
  };

  // ---- Matrix rain ----------------------------------------------------------------
  SCENES.rain = function (F) {
    var streams = [];
    function build() {
      streams = [];
      var n = Math.round(F.cols * (0.35 + F.opt.density * 1.1));
      for (var i = 0; i < n; i++) streams.push(newStream(true));
    }
    function newStream(any) {
      var far = Math.random() < 0.45;
      return { far: far, col: far ? (Math.random() * F.fc) | 0 : (Math.random() * F.cols) | 0, y: any ? Math.random() * F.rows * (far ? 2 : 1) : -Math.random() * 20, v: (far ? 9 : 13) + Math.random() * (far ? 9 : 16), len: 8 + Math.random() * 22, seed: Math.random() * 1000 | 0, delay: 0 };
    }
    build();
    return {
      intro: 2300,
      resize: build,
      prep: function () { streams.forEach(function (s, i) { s.y = -Math.random() * (s.far ? 30 : 15); s.delay = (s.col / (s.far ? F.fc : F.cols)) * 1.2 + Math.random() * 0.6; }); },
      press: function (x) { for (var k = 0; k < 4; k++) { var s = newStream(false); s.far = false; s.col = Math.max(0, Math.min(F.cols - 1, ((x / F.c) | 0) + k - 2)); s.y = 0; s.v *= 1.4; streams.push(s); } },
      step: function (dt, t) {
        for (var q = streams.length - 1; q >= 0; q--) {
          var s = streams[q];
          if (s.delay > 0) { s.delay -= dt; continue; }
          s.y += s.v * dt * (s.far ? 1 : 0.75) * (s.far ? 1.6 : 1);
          var lim = s.far ? F.fr : F.rows;
          if (s.y - s.len > lim) { if (streams.length > F.cols * (0.35 + F.opt.density * 1.1) + 4) { streams.splice(q, 1); continue; } streams[q] = newStream(false); continue; }
          var head = Math.floor(s.y), dim = s.far ? 0.42 : 1;
          for (var k = 0; k < s.len; k++) {
            var y = head - k; if (y < 0) break; if (y >= lim) continue;
            var u = k / s.len, b = k === 0 ? 1.25 : Math.pow(1 - u, 1.6) * 0.85;
            b *= dim * (0.85 + 0.15 * hash(s.col, y + s.seed));
            var gi = MX[(hash(s.col * 13 + y, Math.floor(t * (0.6 + hash(y, s.col) * 2.5) + hash(s.col, y) * 7)) * MX.length) | 0];
            var r = k === 0 ? 0.75 * b : 0.12 * b, g = b, bl = k === 0 ? 0.8 * b : 0.3 * b;
            if (s.far) F.fadd(s.col, y, r, g, bl, gi); else F.add(s.col, y, r, g, bl, gi);
          }
        }
      }
    };
  };

  // ---- Drift: fog banks carried by one wind ---------------------------------------
  // drift's colour schemes: the shadowed fog, then its lit tops
  var DRIFT = { dusk: [[0.34, 0.48, 0.9], [1.0, 0.88, 0.74]], ember: [[0.55, 0.16, 0.1], [1.0, 0.78, 0.42]], sea: [[0.08, 0.36, 0.5], [0.7, 1.0, 0.94]],
    moss: [[0.18, 0.36, 0.2], [0.9, 0.96, 0.62]], rose: [[0.5, 0.2, 0.45], [1.0, 0.82, 0.8]], aurora: [[0.1, 0.5, 0.42], [0.78, 0.6, 1.0]] };
  SCENES.drift = function (F) {
    var motes = [];
    function build() { motes = []; var n = Math.round(F.W * F.H / 9000); for (var i = 0; i < n; i++) motes.push({ x: Math.random() * F.W, y: Math.random() * F.H, z: 0.3 + Math.random() * 0.7 }); }
    build();
    var buf = null, tick = 0;
    return {
      intro: 2400, resize: build,
      step: function (dt, t) {
        var cols = F.cols, rows = F.rows, U = F.c / 12, amt = F.opt.density;
        var fresh = !buf || buf.length !== cols * rows; if (fresh) buf = new Float32Array(cols * rows);
        var wind = t * 0.9, ent = F.ent, th = 0.62 - amt * 0.38, pal = DRIFT[F.opt.scheme] || DRIFT.dusk;
        // the fog is worked out every other frame; it moves less than a cell between them
        if (fresh || (++tick & 1)) for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++) {
          var x = i * 0.035 * U, y = j * 0.05 * U;
          var qx = fbm(x * 0.7 + wind * 0.05, y * 0.9, t * 0.05, 3), qy = fbm(x * 0.7 + 5.2, y * 0.9 + 1.3 + wind * 0.02, t * 0.05, 3);
          var d = 0.5 + 0.5 * fbm(x + 1.6 * qx - wind * 0.12, y + 1.6 * qy, t * 0.07, 4);
          var far = 0.5 + 0.5 * fbm(x * 0.5 - wind * 0.05 + 40, y * 0.6, t * 0.04, 3);
          buf[j * cols + i] = Math.max(d, far * 0.82);
        }
        for (j = 1; j < rows; j++) for (i = 0; i < cols; i++) {
          var v = buf[j * cols + i], vu = buf[(j - 1) * cols + i];
          var e = ent < 1 ? smooth(0, 1, ent * 1.4 - hash(i, j) * 0.4) : 1;
          var dens = smooth(th, th + 0.32, v) * e; if (dens < 0.04) continue;
          var rim = Math.max(0, (v - vu)) * 5; // lit from above: tops of the banks catch light
          var b = dens * 0.72 + rim * 0.6 * dens;
          var col = mixc(pal[0], pal[1], sat(dens * 0.7 + rim * 0.8));
          F.add(i, j, b * col[0], b * col[1], b * col[2]);
        }
        // motes ride the same wind, faster in front
        for (var m = 0; m < motes.length; m++) {
          var mo = motes[m]; mo.x += (24 + 50 * mo.z) * dt; mo.y += Math.sin(t * 0.7 + mo.z * 9) * 6 * dt;
          if (mo.x > F.W) { mo.x -= F.W; mo.y = Math.random() * F.H; }
          var bb = 0.25 * mo.z * F.seg(0.4, 1);
          F.fadd((mo.x / F.c * 2) | 0, (mo.y / F.c * 2) | 0, bb, bb, bb * 1.05, G['.']);
        }
      }
    };
  };

  // ---- Tide: a moonlit sea, its swell running in to break at your feet ----------------
  SCENES.tide = function (F) {
    var spray = [], stars = [];
    function build() { stars = []; for (var i = 0; i < F.W * F.H / 9000; i++) stars.push([Math.random(), Math.random() * 0.4, Math.random()]); }
    build();
    var WAVES = [[0.9, 0.08, 1.0], [1.7, -0.25, 0.55], [2.9, 0.4, 0.3], [4.6, -0.1, 0.18], [7.3, 0.6, 0.1]];
    function height(X, Z, t, amp) { // sum of wave trains, each at the speed its length gives in deep water
      var h = 0, sx = 0, sz = 0;
      for (var w = 0; w < WAVES.length; w++) {
        var k = WAVES[w][0], dir = WAVES[w][1], a = WAVES[w][2] * amp, dxk = Math.sin(dir) * k, dzk = Math.cos(dir) * k;
        var ph = dxk * X + dzk * Z - Math.sqrt(9.8 * k) * t * 0.5 + w * 1.7;
        var s = Math.sin(ph); h += a * (s > 0 ? Math.pow(s, 1.6) : s * 0.7); var cph = Math.cos(ph) * a;
        sx += cph * dxk; sz += cph * dzk;
      }
      return [h, sx, sz];
    }
    return {
      intro: 2600, resize: build,
      press: function (x, y) { for (var n = 0; n < 40; n++) spray.push({ x: x, y: y, vx: (Math.random() - 0.5) * 160, vy: -80 - Math.random() * 160, life: 0.8 + Math.random() * 0.6, t: 0 }); },
      step: function (dt, t) {
        var cols = F.cols, rows = F.rows, amp = 0.45 + F.opt.density * 1.1, ent = F.ent;
        var rise = F.seg(0, 0.8), hz = rows * (0.46 + (1 - rise) * 0.6);
        var moonX = F.W * F.focusX(), moonY = F.H * 0.2, mfx = moonX / F.c * 2, mfy = moonY / F.c * 2, mr = 5 * F.U * 2;
        // moon: a lit disc with a soft halo
        var mOn = F.seg(0.2, 0.7);
        for (var j = -mr * 3; j <= mr * 3; j++) for (var i = -mr * 3; i <= mr * 3; i++) {
          var d = Math.sqrt(i * i + j * j) / mr, fi = Math.round(mfx + i), fj = Math.round(mfy + j);
          if (d < 1) { var lim = 0.75 + 0.25 * Math.sqrt(1 - d * d), mare = 0.82 + 0.18 * fbm(i * 0.25, j * 0.25, 2, 3); F.fput(fi, fj, 1.1 * lim * mare * mOn, 1.08 * lim * mare * mOn, 1.0 * lim * mare * mOn); }
          else if (d < 3) { var hb = 0.08 * Math.pow((3 - d) / 2, 2.5) * mOn; if (hash(fi, fj) < 0.6) F.fadd(fi, fj, hb, hb, hb * 1.15, G['.']); }
        }
        for (var s = 0; s < stars.length; s++) { var st = stars[s], sxp = (st[0] * F.fc) | 0, syp = (st[1] * F.fr) | 0; if (syp / 2 < hz - 1) { var sb = (0.1 + 0.3 * st[2]) * (0.8 + 0.2 * noise(s, t * 2)) * F.seg(0.1, 0.5); F.fadd(sxp, syp, sb, sb, sb * 1.1, st[2] > 0.8 ? G['+'] : G['.']); } }
        // sea: each row below the horizon is farther or nearer; wave height, slope and the moon's glitter
        var hzi = Math.floor(hz);
        for (var jj = Math.max(0, hzi); jj < rows; jj++) {
          var depth = (jj + 0.5 - hz) / (rows - hz); if (depth <= 0) continue;
          var Z = 1 / (depth + 0.03) * 1.2, near = depth;
          for (var ii = 0; ii < cols; ii++) {
            var X = (ii - cols * 0.5) / cols * Z * 2.2;
            var hh = height(X, Z, t, amp * (0.4 + near)), sl = hh[1] * 0.6 + hh[2];
            var dxm = (ii * F.c - moonX) / F.W, glit = Math.exp(-dxm * dxm / (0.002 + near * 0.012)) * Math.pow(sat(0.5 + sl * 1.4), 6) * (0.6 + 0.4 * noise(ii * 0.9, jj * 0.9, t * 2.5));
            var base = 0.09 + 0.1 * (1 - near) + 0.2 * sat(hh[0] * 0.8 + 0.3) * near;
            var crest = sat((hh[0] - 0.55 * amp * (0.4 + near)) * 4) * near;
            var r = base * 0.45 + glit * 1.1 + crest * 0.6, g = base * 0.7 + glit * 1.05 + crest * 0.7, b = base * 1.0 + glit * 0.9 + crest * 0.75;
            var ch = glit > 0.35 ? G['*'] : crest > 0.25 ? G['~'] : sl > 0.25 ? G['='] : sl < -0.25 ? G['-'] : G['-'];
            if (jj === hzi) { r += 0.12; g += 0.13; b += 0.16; ch = G['_']; }
            F.add(ii, jj, r * rise, g * rise, b * rise, ch);
          }
        }
        // the shore break: a line of foam that runs in, curls and spreads
        var period = 7 / (0.6 + amp * 0.4);
        for (var wv = 0; wv < 2; wv++) {
          var ph = ((t / period) + wv * 0.5) % 1, by = rows * (0.78 + ph * 0.24), str = Math.sin(Math.PI * Math.min(1, ph * 1.3)) * rise;
          if (str < 0.05) continue;
          for (var i2 = 0; i2 < cols; i2++) {
            var wob = by + 1.6 * noise(i2 * 0.09, wv * 7 + t * 0.3) + 0.6 * noise(i2 * 0.5, t * 1.5);
            var j0 = Math.floor(wob);
            for (var k = 0; k < 4; k++) {
              var fb = str * (k === 0 ? 0.95 : (0.5 - k * 0.12)) * (0.6 + 0.4 * noise(i2 * 0.4, j0 * 0.4 + k, t * 1.8));
              if (fb > 0.05) F.add(i2, j0 + k, fb * 0.85, fb * 0.92, fb, k === 0 ? G['~'] : (hash(i2, j0 + k) < 0.5 ? G['.'] : G[':']));
            }
            if (ph > 0.15 && ph < 0.6 && Math.random() < 0.004 * amp) spray.push({ x: i2 * F.c, y: j0 * F.c, vx: (Math.random() - 0.5) * 40, vy: -60 - Math.random() * 90, life: 0.6 + Math.random() * 0.5, t: 0 });
          }
        }
        for (var p = spray.length - 1; p >= 0; p--) {
          var sp = spray[p]; sp.t += dt; if (sp.t > sp.life) { spray.splice(p, 1); continue; }
          sp.vy += 260 * dt; sp.x += sp.vx * dt; sp.y += sp.vy * dt;
          var sb2 = 0.7 * (1 - sp.t / sp.life); F.fadd((sp.x / F.c * 2) | 0, (sp.y / F.c * 2) | 0, sb2 * 0.9, sb2 * 0.95, sb2, G['.']);
        }
        if (spray.length > 600) spray.splice(0, spray.length - 600);
      }
    };
  };

  // ---- Contour: a topographic map of slowly moving ground ---------------------------
  SCENES.contour = function (F) {
    var Hc = null, cw = 0, chh = 0;
    var HYPS = [[0, [0.18, 0.42, 0.36]], [0.3, [0.4, 0.62, 0.36]], [0.5, [0.78, 0.74, 0.46]], [0.7, [0.75, 0.52, 0.34]], [0.88, [0.62, 0.48, 0.44]], [1, [1, 1, 1]]];
    return {
      intro: 2800, n: 0,
      step: function (dt, t) {
        var U = F.c / 12, cols = F.cols, rows = F.rows;
        cw = cols + 2; chh = rows + 2; var fresh = !Hc || Hc.length !== cw * chh; if (fresh) Hc = new Float32Array(cw * chh);
        var dr = t * 0.01;
        // the land changes slowly: its heights are worked out every third frame
        if (fresh || F.ent < 1 || (++this.n | 0) % 3 === 0) for (var j = 0; j < chh; j++) for (var i = 0; i < cw; i++) {
          var x = (i - 1) * 0.018 * U + dr, y = (j - 1) * 0.026 * U;
          var e = fbm(x, y, t * 0.012, 5);
          e = e + 0.35 * Math.abs(fbm(x * 0.6 + 3, y * 0.6, t * 0.01, 3)); // ridges
          Hc[j * cw + i] = e;
        }
        var N = Math.round(9 + F.opt.density * 18), ent = F.ent;
        var fc = F.fc, fr = F.fr;
        // fine lines from the coarse height, interpolated
        for (var fj = 0; fj < fr; fj++) {
          var gy = fj / 2 + 0.75, y0 = Math.floor(gy), ty = gy - y0;
          for (var fi = 0; fi < fc; fi++) {
            var gx = fi / 2 + 0.75, x0 = Math.floor(gx), tx = gx - x0, o = y0 * cw + x0;
            if (y0 + 1 >= chh || x0 + 1 >= cw) continue;
            var a = Hc[o], b = Hc[o + 1], c = Hc[o + cw], d = Hc[o + cw + 1];
            var h = (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty;
            var hx = ((b - a) * (1 - ty) + (d - c) * ty) * 0.5, hy = ((c - a) * (1 - tx) + (d - b) * tx) * 0.5; // per fine cell
            var hn = (h + 0.75) * 0.75; // about 0..1
            var lev = hn * N, fl = lev - Math.floor(lev), dist = Math.min(fl, 1 - fl) / (Math.sqrt(hx * hx + hy * hy) * N + 1e-4);
            var idx = Math.round(lev), major = idx % 5 === 0;
            var reveal = ent < 1 ? smooth(0, 0.08, ent * 1.3 - sat(hn)) : 1;
            if (reveal <= 0) continue;
            var col = F.opt.color ? ramp(HYPS, sat(hn)) : [1, 1, 1];
            if (dist < (major ? 0.75 : 0.5)) {
              var ang = Math.atan2(hy, hx), q = ((ang / Math.PI * 4 + 8.5) | 0) % 4; // gradient direction -> line runs across it
              var ch = q === 0 ? G['|'] : q === 1 ? G['/'] : q === 2 ? G['-'] : G['\\'];
              var lb = (major ? 1.1 : 0.6) * (1 - dist * 0.8) * reveal;
              if (ent < 1 && Math.abs(ent * 1.3 - sat(hn)) < 0.04) lb *= 2.2; // the pen
              F.fadd(fi, fj, lb * col[0], lb * col[1], lb * col[2], ch);
            } else {
              // hillshade between lines: light from the top left, dotted
              var sh = sat(-(hx + hy) * 14) * 0.6;
              if (sh > 0.15 && hash(fi, fj) < sh * 0.22) { var sb = 0.16 * sh * reveal; F.fadd(fi, fj, sb * col[0], sb * col[1], sb * col[2], G['.']); }
            }
          }
        }
      }
    };
  };

  // ---- Snow: flakes at three depths, settling on the ground and on the panes -----------
  SCENES.snow = function (F) {
    var flakes = [], ground = null, ledges = {};
    function build() { flakes = []; ground = new Float32Array(F.fc); bank(1); }
    function bank(k) { for (var i = 0; i < F.fc; i++) ground[i] = k * F.fr * (0.03 + 0.025 * (0.5 + 0.5 * noise(i * 0.025, 1.3)) + 0.01 * noise(i * 0.1, 7.7)); }
    function spawn(top) {
      var z = Math.random(); // 0 far .. 1 near
      return { x: Math.random() * F.W * 1.2 - F.W * 0.1, y: top ? -Math.random() * 40 : Math.random() * F.H, z: z, ph: Math.random() * 10, rot: 0.5 + Math.random() };
    }
    build();
    return {
      intro: 2800, resize: build,
      prep: function () { flakes = []; bank(0.35); ledges = {}; },
      press: function (x, y) { for (var n = 0; n < 30; n++) { var f = spawn(false); f.x = x + (Math.random() - 0.5) * 60; f.y = y + (Math.random() - 0.5) * 40; flakes.push(f); } },
      step: function (dt, t) {
        var target = Math.round(F.W * F.H / 1500 * (0.2 + F.opt.density * 1.4) * Math.min(1, F.ent * 1.4 + 0.05));
        while (flakes.length < target) flakes.push(spawn(F.ent < 1 || flakes.length > target * 0.5));
        var gust = noise(t * 0.25, 1.3) * 70 + noise(t * 1.1, 4.4) * 25;
        var fcell = F.c / 2, plates = F.plates;
        for (var q = flakes.length - 1; q >= 0; q--) {
          var f = flakes[q], v = 22 + f.z * 60;
          f.x += (gust * (0.4 + f.z * 0.8) + Math.sin(t * 1.6 * f.rot + f.ph) * 14 * (0.4 + f.z)) * dt; f.y += v * dt;
          var fi = (f.x / fcell) | 0, fj = (f.y / fcell) | 0;
          // landing: near flakes settle on the panes' tops and on the ground
          if (false) {
            for (var p = 0; p < plates.length; p++) {
              var pl = plates[p]; if (f.x > pl[0] && f.x < pl[2] && f.y >= pl[1] && f.y < pl[1] + 6) {
                var key = Math.round(pl[0]) + ',' + Math.round(pl[1]) + ',' + Math.round(pl[2]), L = ledges[key];
                if (!L) L = ledges[key] = { x0: pl[0], y: pl[1], h: new Float32Array(Math.ceil((pl[2] - pl[0]) / fcell) + 1), seen: 0 };
                var li = ((f.x - pl[0]) / fcell) | 0; if (L.h[li] < 3) L.h[li] += 0.35;
                flakes.splice(q, 1); f = null; break;
              }
            }
            if (!f) continue;
          }
          if (fi >= 0 && fi < F.fc && f.y >= F.H - ground[fi] * fcell) { if (f.z > 0.3) ground[fi] = Math.min(F.fr * 0.1, ground[fi] + 0.2); flakes.splice(q, 1); continue; }
          if (f.y > F.H + 10 || f.x > F.W * 1.2 || f.x < -F.W * 0.2) { flakes.splice(q, 1); continue; }
          var b = 0.35 + f.z * 1.0;
          if (f.z > 0.78) { var hb = b * 0.28; F.add((f.x / F.c) | 0, (f.y / F.c) | 0, b * 0.9, b * 0.95, b, G['*']); F.fadd(fi - 1, fj, hb, hb, hb * 1.08, G['.']); F.fadd(fi + 1, fj, hb, hb, hb * 1.08, G['.']); F.fadd(fi, fj - 1, hb, hb, hb * 1.08, G['.']); F.fadd(fi, fj + 1, hb, hb, hb * 1.08, G['.']); }
          else F.fadd(fi, fj, b * 0.85, b * 0.92, b, f.z > 0.5 ? G['*'] : f.z > 0.25 ? G['+'] : G['.']);
        }
        // ground: smooth, melt a little, draw
        for (var i = 1; i < F.fc - 1; i++) ground[i] = ground[i] * 0.96 + (ground[i - 1] + ground[i + 1]) * 0.02;
        for (i = 0; i < F.fc; i++) {
          ground[i] = Math.max(0, ground[i] - dt * 0.012);
          var hgt = ground[i] + 0.4 * noise(i * 0.08, 3);
          for (var k = 0; k < hgt; k++) { var y2 = F.fr - 1 - k, top = k + 1 >= hgt, sb = top ? 0.95 : 0.45 + 0.2 * hash(i, y2); F.fput(i, y2, sb * 0.86, sb * 0.92, sb, top ? G['_'] : (hash(i, k) < 0.5 ? G[':'] : G['.'])); }
        }
        // ledges on the panes
        for (var key2 in ledges) {
          var L2 = ledges[key2], live = plates.some(function (p) { return Math.round(p[0]) + ',' + Math.round(p[1]) + ',' + Math.round(p[2]) === key2; });
          if (!live) { delete ledges[key2]; continue; }
          for (var m = 1; m < L2.h.length - 1; m++) L2.h[m] = L2.h[m] * 0.98 + (L2.h[m - 1] + L2.h[m + 1]) * 0.01;
          for (m = 0; m < L2.h.length; m++) {
            L2.h[m] = Math.max(0, L2.h[m] - dt * 0.015);
            for (var k2 = 0; k2 < L2.h[m]; k2++) { var top2 = k2 + 1 >= L2.h[m], sb2 = top2 ? 0.9 : 0.55; F.fput(((L2.x0 / fcell) | 0) + m, ((L2.y / fcell) | 0) - 1 - k2, sb2 * 0.86, sb2 * 0.92, sb2, top2 ? G['.'] : G[':']); }
          }
        }
      }
    };
  };

  // ---- Koi pond -------------------------------------------------------------------
  // Top-down, in characters only. Each koi's spine follows the path its head took, with a
  // travelling wave that grows toward the tail, so the whole body swings in an S as it swims.
  // The body is laid down cell by cell along the spine: dense characters that travel with the
  // fish, coloured by its variety's markings. Fins and the long tail are fans of hatched strokes
  // that trail and sway behind the body's motion.
  SCENES.koi = function (F) {
    var fish = [], pads = [], food = [], ripples = [];
    var C = { white: [0.96, 0.94, 0.9], red: [1.0, 0.27, 0.1], orange: [1.0, 0.5, 0.16], black: [0.2, 0.21, 0.24], gold: [1.0, 0.76, 0.3], silver: [0.86, 0.9, 0.96], bronze: [0.78, 0.52, 0.3], blue: [0.48, 0.6, 0.74], cream: [1.0, 0.93, 0.82] };
    var KINDS = ['kohaku', 'showa', 'tancho', 'sanke', 'ogon', 'kohaku', 'asagi', 'chagoi', 'platinum', 'sanke', 'kohaku'];
    var BASE = { kohaku: C.white, tancho: C.white, sanke: C.white, showa: C.black, ogon: C.gold, platinum: C.silver, chagoi: C.bronze, asagi: C.blue };
    var FINC = { kohaku: C.cream, tancho: C.cream, sanke: C.cream, showa: [0.8, 0.78, 0.74], ogon: C.gold, platinum: C.silver, chagoi: C.bronze, asagi: [0.75, 0.82, 0.9] };
    var SCALE = [G['0'], G['%'], G['#'], G['@'], G['0'], G['%'], G['8'], G['O'], G['#'], G['0']];
    function marks(kind, r) { // patches: u along (0 head, 1 tail), v across (-1..1), ragged edges
      var m = [], i, n;
      function patch(u0, u1, col, side, sz) { m.push({ u: u0 + r() * (u1 - u0), v: side == null ? (r() - 0.5) * 0.9 : side, ru: sz * (0.7 + r() * 0.6), rv: 0.6 + r() * 0.6, c: col, s: r() * 40 }); }
      if (kind === 'kohaku') { n = 2 + (r() * 3 | 0); patch(0.03, 0.1, C.red, 0, 0.08); for (i = 1; i < n; i++) patch(0.2, 0.72, C.red, null, 0.1); }
      if (kind === 'tancho') m.push({ u: 0.07, v: 0, ru: 0.05, rv: 0.55, c: C.red, s: 0 });
      if (kind === 'sanke') { patch(0.04, 0.1, C.red, 0, 0.07); for (i = 0; i < 3; i++) patch(0.2, 0.7, C.red, null, 0.09); for (i = 0; i < 5; i++) patch(0.25, 0.8, C.black, null, 0.035); }
      if (kind === 'showa') { for (i = 0; i < 3; i++) patch(0.06, 0.7, C.red, null, 0.1); for (i = 0; i < 3; i++) patch(0.12, 0.75, C.white, (r() < 0.5 ? -1 : 1) * 0.7, 0.07); }
      if (kind === 'asagi') { for (i = 0; i < 6; i++) m.push({ u: 0.14 + i * 0.1, v: (i % 2 ? 1 : -1) * 0.95, ru: 0.07, rv: 0.35, c: C.orange, s: i }); }
      return m;
    }
    function newFish(i) {
      var r = rng(1000 + i * 7919 + (Math.random() * 1e6 | 0)), kind = KINDS[i % KINDS.length];
      var sc = clamp(Math.min(F.W, F.H) / 900, 0.55, 1.3);
      var f = { x: F.W * (0.1 + r() * 0.8), y: F.H * (0.1 + r() * 0.8), a: r() * 6.28, v: 20, L: (230 + r() * 110) * sc, kind: kind, marks: marks(kind, r), seed: r() * 50, trail: [], ph: r() * 6, beat: 0, burst: r() * 2, depth: r(), row: r() * 6, sway: 0, scare: 0 };
      resetTrail(f);
      return f;
    }
    function resetTrail(f) { f.trail = []; for (var k = 0; k < 200; k++) f.trail.push([f.x - Math.cos(f.a) * k * 2, f.y - Math.sin(f.a) * k * 2]); }
    function newPad(i) {
      var r = rng(77 + i * 131);
      return { x: r() * F.W, y: r() * F.H, r: (26 + r() * 34) * clamp(Math.min(F.W, F.H) / 900, 0.6, 1.2), a: r() * 6.28, vx: 0, vy: 0, spin: (r() - 0.5) * 0.05, flower: r() < 0.35 };
    }
    function build() {
      var n = Math.min(3, Math.round(2 + F.opt.density)); fish = []; for (var i = 0; i < n; i++) fish.push(newFish(i));
      pads = []; var np = Math.round(F.W * F.H / 200000) + 3; for (i = 0; i < np; i++) pads.push(newPad(i));
    }
    build();
    var N = 22;
    function spine(f) { // points at equal arc length along the head's path, plus the swimming wave
      var pts = [[f.trail[0][0], f.trail[0][1]]], need = f.L / N, acc = 0, prev = f.trail[0], i;
      for (i = 1; i < f.trail.length && pts.length <= N; i++) {
        var p = f.trail[i], dx = p[0] - prev[0], dy = p[1] - prev[1], d = Math.sqrt(dx * dx + dy * dy);
        while (d > 0 && acc + d >= need && pts.length <= N) { var u = (need - acc) / d, q = [prev[0] + dx * u, prev[1] + dy * u]; pts.push(q); prev = q; dx = p[0] - prev[0]; dy = p[1] - prev[1]; d = Math.sqrt(dx * dx + dy * dy); acc = 0; }
        acc += d; prev = p;
      }
      while (pts.length <= N) { var l = pts[pts.length - 1], l2 = pts[pts.length - 2] || [l[0] + 1, l[1]]; pts.push([2 * l[0] - l2[0], 2 * l[1] - l2[1]]); }
      var tan = [];
      for (i = 0; i <= N; i++) { var a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)], tx = a[0] - b[0], ty = a[1] - b[1], tl = Math.sqrt(tx * tx + ty * ty) || 1; tan.push([tx / tl, ty / tl]); }
      var amp0 = 0.35 + 0.65 * f.beat, out = [];
      for (i = 0; i <= N; i++) {
        var s = i / N, amp = f.L * (0.008 + 0.075 * s * s) * amp0, w = Math.sin(f.ph - s * 5.2);
        out.push([pts[i][0] - tan[i][1] * amp * w, pts[i][1] + tan[i][0] * amp * w]);
      }
      // tangents again, from the swimming body
      var t2 = [];
      for (i = 0; i <= N; i++) { var a2 = out[Math.max(0, i - 1)], b2 = out[Math.min(N, i + 1)], ux = a2[0] - b2[0], uy = a2[1] - b2[1], ul = Math.sqrt(ux * ux + uy * uy) || 1; t2.push([ux / ul, uy / ul]); }
      return { p: out, t: t2 };
    }
    var BODYU = 0.84;
    function width(u, L) { // half width
      var W = L * 0.115;
      if (u < 0.12) return W * (0.5 + 0.5 * Math.sin(u / 0.12 * Math.PI / 2));
      if (u < 0.32) return W;
      var k = (u - 0.32) / (BODYU - 0.32); return W * Math.max(0.2, 1 - 0.8 * Math.pow(k, 1.15));
    }
    function at(sp, u) {
      var x = clamp(u, 0, 1) * N, i = Math.min(N - 1, Math.floor(x)), k = x - i;
      var a = sp.p[i], b = sp.p[i + 1], ta = sp.t[i], tb = sp.t[i + 1];
      var tx = ta[0] + (tb[0] - ta[0]) * k, ty = ta[1] + (tb[1] - ta[1]) * k, tl = Math.sqrt(tx * tx + ty * ty) || 1;
      return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, tx: tx / tl, ty: ty / tl };
    }
    function dirCh(dx, dy) { // a stroke character for a direction on screen
      var an = Math.atan2(dy, dx), q = ((an / Math.PI * 4 + 8.5) | 0) % 4;
      return q === 0 ? G['-'] : q === 1 ? G['\\'] : q === 2 ? G['|'] : G['/'];
    }
    // a fan of hatched strokes from a root: rays between angles a0..a1 (screen radians), each
    // bending sideways by `bend` toward its tip
    function fan(root, a0, a1, rays, len, col, bright, bend, lenOf) {
      var fcell = F.c / 2, step = fcell * 0.55;
      for (var k = 0; k < rays; k++) {
        var s = rays > 1 ? k / (rays - 1) : 0.5, an = a0 + (a1 - a0) * s, ln = len * (lenOf ? lenOf(s) : 1);
        var ca = Math.cos(an), sa = Math.sin(an), px = root[0], py = root[1];
        for (var d = step; d < ln; d += step) {
          var e = d / ln, bx = -sa * bend * e * e, by = ca * bend * e * e;
          var x = root[0] + ca * d + bx, y = root[1] + sa * d + by, b = bright * (1 - 0.55 * e);
          F.fput((x / fcell) | 0, (y / fcell) | 0, col[0] * b, col[1] * b, col[2] * b, dirCh(x - px, y - py));
          px = x; py = y;
        }
      }
    }
    function drawFish(f, t) {
      var sp = spine(f), L = f.L, fcell = F.c / 2, base = BASE[f.kind] || C.white, finc = FINC[f.kind] || C.cream;
      var dim = (0.8 + 0.2 * (1 - f.depth)) * F.seg(0.1, 0.4);
      // its shadow on the pond floor
      var off = 10 * F.U;
      for (var i = 1; i < N - 2; i++) { var sq = sp.p[i]; F.dim(((sq[0] + off) / F.c) | 0, ((sq[1] + off * 1.3) / F.c) | 0, 0.35); }
      // tail: a long two-lobed fan that sways after the body
      var e = at(sp, BODYU), back = Math.atan2(-e.ty, -e.tx), sw = Math.sin(f.ph - 5.9) * 0.5 * (0.4 + 0.6 * f.beat) + f.sway;
      var TL = L * 0.34, bend = Math.sin(f.ph - 7.2) * L * 0.07 * (0.5 + f.beat);
      fan([e.x, e.y], back + sw - 0.48, back + sw + 0.48, 11, TL, finc, 0.55 * dim, bend, function (s) { var c = Math.abs(s - 0.5) * 2; return 0.55 + 0.45 * c * c + 0.12 * (1 - c); });
      // pelvic fins
      var pv = at(sp, 0.52), pw = width(0.52, L), hb = Math.atan2(-pv.ty, -pv.tx);
      for (var sd = -1; sd <= 1; sd += 2) fan([pv.x - pv.ty * sd * pw * 0.7, pv.y + pv.tx * sd * pw * 0.7], hb - sd * 0.5, hb - sd * 0.95, 4, L * 0.1, finc, 0.42 * dim, 0);
      // pectoral fins: big paddles that row slowly and fold in when the fish bursts
      var pc = at(sp, 0.21), pcw = width(0.21, L), hb2 = Math.atan2(-pc.ty, -pc.tx), row = 0.5 + 0.5 * Math.sin(f.row);
      for (sd = -1; sd <= 1; sd += 2) {
        var spread = (0.55 + 0.75 * row) * (1 - 0.55 * f.beat), root = [pc.x - pc.ty * sd * pcw * 0.85, pc.y + pc.tx * sd * pcw * 0.85];
        var pcol = f.kind === 'showa' ? [0.82, 0.8, 0.76] : finc;
        fan(root, hb2 - sd * 0.25, hb2 - sd * (0.25 + spread), 7, L * 0.19, pcol, 0.5 * dim, -sd * L * 0.03 * row);
        if (f.kind === 'showa') fan(root, hb2 - sd * 0.25, hb2 - sd * (0.25 + spread), 7, L * 0.06, C.black, 0.9 * dim, 0);
      }
      // body: laid down cell by cell along the spine, characters fixed to the fish
      var step = fcell * 0.5, nu = Math.ceil(L * BODYU / step);
      for (var a = 0; a <= nu; a++) {
        var u = a / nu * BODYU, q = at(sp, u), w = width(u, L), nv = Math.ceil(w / step);
        // the head is rounded: pull its first cells in
        for (var b2 = -nv; b2 <= nv; b2++) {
          var v = b2 * step; if (Math.abs(v) > w) continue;
          var vn = v / w, x = q.x - q.ty * v, y = q.y + q.tx * v;
          var col = base;
          for (var m = 0; m < f.marks.length; m++) {
            var mk = f.marks[m], du = (u - mk.u) / mk.ru, dv = (vn - mk.v) / mk.rv;
            if (du * du + dv * dv + 0.35 * noise(u * 18 + mk.s, vn * 3 + mk.s) < 1) col = mk.c;
          }
          var round = Math.sqrt(1 - vn * vn), sh = (0.68 + 0.42 * round) * dim * (1 - 0.25 * smooth(0.6, 0.84, u));
          if (Math.abs(vn) < 0.14 && u > 0.12 && u < 0.7) sh *= 1.08; // light down the back
          var edge = Math.abs(vn) > 0.82, ch = edge ? (hash(a, b2 + 50) < 0.5 ? G['o'] : G['%']) : SCALE[(hash(a + (f.seed | 0) * 13, b2 + 31) * SCALE.length) | 0];
          F.fput((x / fcell) | 0, (y / fcell) | 0, col[0] * sh, col[1] * sh, col[2] * sh, ch);
        }
      }
      // eyes
      var ey = at(sp, 0.06), ew = width(0.06, L) * 0.7;
      for (sd = -1; sd <= 1; sd += 2) F.fput(((ey.x - ey.ty * sd * ew) / fcell) | 0, ((ey.y + ey.tx * sd * ew) / fcell) | 0, 0.05, 0.05, 0.06, G['o']);
    }
    function steer(f, dt, t) {
      var tx = 0, ty = 0, margin = Math.min(F.W, F.H) * 0.08;
      var wa = noise(f.seed, t * 0.12) * 2.2; tx += Math.cos(f.a + wa); ty += Math.sin(f.a + wa);
      var ax = f.x + Math.cos(f.a) * f.L * 0.8, ay = f.y + Math.sin(f.a) * f.L * 0.8;
      if (ax < margin) tx += (margin - ax) / margin * 3; if (ax > F.W - margin) tx -= (ax - F.W + margin) / margin * 3;
      if (ay < margin) ty += (margin - ay) / margin * 3; if (ay > F.H - margin) ty -= (ay - F.H + margin) / margin * 3;
      for (var k = 0; k < fish.length; k++) {
        var o = fish[k]; if (o === f) continue; var dx = f.x - o.x, dy = f.y - o.y, d = Math.sqrt(dx * dx + dy * dy) + 1e-3;
        // keep clear of the other fish's whole body, not just its head: look ahead and veer early,
        // and never let the head enter the other body
        var hx = f.x + Math.cos(f.a) * f.L * 0.5, hy = f.y + Math.sin(f.a) * f.L * 0.5;
        for (var tk = 0; tk < o.trail.length; tk += 8) {
          var tp = o.trail[tk], ex = hx - tp[0], ey = hy - tp[1], ed = Math.sqrt(ex * ex + ey * ey) + 1e-3, clear = (f.L + o.L) * 0.22;
          if (ed < clear * 2) { var push = (clear * 2 - ed) / clear; tx += ex / ed * push * 4; ty += ey / ed * push * 4; }
          var hx2 = f.x - tp[0], hy2 = f.y - tp[1], hd = Math.sqrt(hx2 * hx2 + hy2 * hy2) + 1e-3;
          if (hd < clear) { f.x += hx2 / hd * (clear - hd); f.y += hy2 / hd * (clear - hd); f.burst = Math.max(f.burst, 0.3); }
          if (tk * 2 > o.L * 1.2) break;
        }
      }
      // the pointer: a hand over the water makes a koi dart away
      if (F.pon > 0.3 && F.px > 0) {
        var pdx = f.x - F.px, pdy = f.y - F.py, pd = Math.sqrt(pdx * pdx + pdy * pdy) + 1;
        if (pd < 130) { tx += pdx / pd * 4; ty += pdy / pd * 4; if (f.scare <= 0) { f.burst = Math.max(f.burst, 0.9); f.scare = 2.5; } }
      }
      f.scare -= dt;
      var fdist = 1e9, ff = null;
      for (k = 0; k < food.length; k++) { var dx2 = food[k].x - f.x, dy2 = food[k].y - f.y, d2 = Math.sqrt(dx2 * dx2 + dy2 * dy2); if (d2 < fdist) { fdist = d2; ff = food[k]; } }
      if (ff && fdist < 900) { tx += (ff.x - f.x) / fdist * 5; ty += (ff.y - f.y) / fdist * 5; f.burst = Math.max(f.burst, 0.4); if (fdist < f.L * 0.08) { ff.eaten = true; ripples.push({ x: ff.x, y: ff.y, t: 0, s: 0.5 }); } }
      var want = Math.atan2(ty, tx), turn = angd(f.a, want), maxTurn = (0.32 + f.beat * 0.9 + (ff ? 0.5 : 0)) * dt;
      var dTurn = clamp(turn, -maxTurn, maxTurn); f.a += dTurn;
      f.sway += (clamp(-dTurn / Math.max(dt, 1e-3) * 0.5, -0.5, 0.5) - f.sway) * Math.min(1, dt * 2); // the tail swings out of a turn
      f.burst -= dt; if (f.burst < -2.5 - Math.random() * 4) f.burst = 0.6 + Math.random() * 1.2;
      f.beat += ((f.burst > 0 ? 1 : 0) - f.beat) * Math.min(1, dt * 1.6);
      var vt = 16 + 62 * f.beat + (ff ? 26 : 0);
      f.v += (vt - f.v) * Math.min(1, dt * (vt > f.v ? 1.6 : 0.5)); // quick to speed up, slow to glide down
      f.ph += dt * (2.2 + 9 * f.beat) + Math.abs(dTurn) * 1.5;
      f.row += dt * (1.4 + 0.8 * (1 - f.beat));
      f.x += Math.cos(f.a) * f.v * dt; f.y += Math.sin(f.a) * f.v * dt;
      var h = f.trail[0]; if (Math.abs(h[0] - f.x) + Math.abs(h[1] - f.y) > 2) { f.trail.unshift([f.x, f.y]); if (f.trail.length > 240) f.trail.pop(); } else { h[0] = f.x; h[1] = f.y; }
      f.depth = 0.5 + 0.5 * noise(f.seed * 3, t * 0.05);
    }
    return {
      intro: 3000, resize: build, gain: 1.0, strokes: true, noFill: true,
      prep: function () {
        ripples = [{ x: F.W * 0.5, y: F.H * 0.5, t: 0, s: 1.6 }]; food = [];
        fish.forEach(function (f, i) { var a = i / fish.length * 6.28 + Math.random() * 0.5, r = Math.max(F.W, F.H) * 0.55 + f.L; f.x = F.W / 2 + Math.cos(a) * r; f.y = F.H / 2 + Math.sin(a) * r; f.a = a + Math.PI + (Math.random() - 0.5) * 0.6; resetTrail(f); f.burst = 2 + Math.random(); });
      },
      press: function (x, y) { for (var n = 0; n < 5; n++) food.push({ x: x + (Math.random() - 0.5) * 50, y: y + (Math.random() - 0.5) * 50, t: 0 }); ripples.push({ x: x, y: y, t: 0, s: 1 }); },
      step: function (dt, t) {
        var cols = F.cols, rows = F.rows, U = F.c / 12, lightOn = F.seg(0.05, 0.5);
        // water: dark, with caustic light drifting across the bottom
        for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++) {
          var x = i * 0.085 * U, y = j * 0.12 * U;
          var c1 = noise(x + t * 0.07, y - t * 0.045, t * 0.12), ca = Math.pow(1 - Math.abs(c1), 8) * 0.16 * lightOn;
          if (ca > 0.05) F.add(i, j, 0.01 + ca * 0.4, 0.03 + ca * 0.8, 0.03 + ca * 0.72, ca > 0.1 ? G['~'] : G['-']);
          else if (hash(i, j) < 0.05) F.add(i, j, 0.015, 0.05, 0.045, G['.']);
        }
        var order = fish.slice().sort(function (a, b) { return b.depth - a.depth; });
        for (var k = 0; k < order.length; k++) { steer(order[k], dt, t); if (F.ent < 0.1) continue; drawFish(order[k], t); }
        var g2 = F.paint();
        g2.lineWidth = 1.6;
        for (var q = ripples.length - 1; q >= 0; q--) {
          var rp = ripples[q]; rp.t += dt; var life = 2.4 * rp.s, fade = 1 - rp.t / life; if (fade <= 0) { ripples.splice(q, 1); continue; }
          for (var ring = 0; ring < 3; ring++) { var R = rp.t * 110 * rp.s - ring * 16; if (R <= 0) continue; g2.globalAlpha = 0.5 * fade * fade * (1 - ring * 0.3); g2.strokeStyle = '#bfe8e0'; g2.beginPath(); g2.arc(rp.x, rp.y, R, 0, 7); g2.stroke(); }
        }
        g2.globalAlpha = 1;
        for (q = food.length - 1; q >= 0; q--) { var fo = food[q]; fo.t += dt; if (fo.eaten || fo.t > 16) { food.splice(q, 1); continue; } g2.globalAlpha = 1 - fo.t / 16; g2.fillStyle = '#e8a060'; g2.beginPath(); g2.arc(fo.x + Math.sin(fo.t + q) * 3, fo.y, 3, 0, 7); g2.fill(); }
        g2.globalAlpha = 1;
        // lily pads on the surface, over the fish; nudged by fish that pass beneath
        var on = F.seg(0.1, 0.5);
        for (var p = 0; p < pads.length; p++) {
          var pd = pads[p];
          for (k = 0; k < fish.length; k++) { var dx = pd.x - fish[k].x, dy = pd.y - fish[k].y, d = Math.sqrt(dx * dx + dy * dy) + 1; if (d < pd.r + 25) { pd.vx += dx / d * 5 * dt; pd.vy += dy / d * 5 * dt; pd.spin += (Math.random() - 0.5) * 0.03 * dt; } }
          pd.vx = pd.vx * (1 - dt * 0.25) + 0.8 * dt; pd.vy *= 1 - dt * 0.25; pd.x += pd.vx * dt; pd.y += pd.vy * dt; pd.a += pd.spin * dt; pd.spin *= 1 - dt * 0.05;
          if (pd.x - pd.r > F.W) pd.x = -pd.r; if (pd.x + pd.r < 0) pd.x = F.W + pd.r; if (pd.y - pd.r > F.H) pd.y = -pd.r; if (pd.y + pd.r < 0) pd.y = F.H + pd.r;
          g2.globalAlpha = 0.9 * on; g2.fillStyle = '#2c5e2b';
          g2.beginPath(); g2.moveTo(pd.x, pd.y); g2.arc(pd.x, pd.y, pd.r, pd.a + 0.16, pd.a + 6.12); g2.closePath(); g2.fill();
          g2.strokeStyle = '#7ab866'; g2.lineWidth = 2; g2.beginPath(); g2.arc(pd.x, pd.y, pd.r - 1, pd.a + 0.16, pd.a + 6.12); g2.stroke();
          g2.strokeStyle = '#173a19'; g2.lineWidth = 1.2;
          for (var vv = 1; vv < 9; vv++) { var va = pd.a + 0.25 + vv / 9 * 5.78; g2.beginPath(); g2.moveTo(pd.x, pd.y); g2.lineTo(pd.x + Math.cos(va) * pd.r * 0.92, pd.y + Math.sin(va) * pd.r * 0.92); g2.stroke(); }
          if (pd.flower) {
            var fx = pd.x + Math.cos(pd.a + 3) * pd.r * 0.3, fy = pd.y + Math.sin(pd.a + 3) * pd.r * 0.3, pr = pd.r * 0.42;
            for (var pe = 0; pe < 8; pe++) { var pa = pd.a + pe / 8 * 6.28; g2.fillStyle = pe % 2 ? '#ff9fbb' : '#ffd0de'; g2.beginPath(); g2.ellipse(fx + Math.cos(pa) * pr * 0.45, fy + Math.sin(pa) * pr * 0.45, pr * 0.5, pr * 0.2, pa, 0, 7); g2.fill(); }
            g2.fillStyle = '#ffd84a'; g2.beginPath(); g2.arc(fx, fy, pr * 0.2, 0, 7); g2.fill();
          }
          g2.globalAlpha = 1;
        }
      }
    };
  };

  // ---- Embers: a fire bed along the bottom ---------------------------------------------
  SCENES.embers = function (F) {
    var heat = null, sparks = [], acc = 0, logs = [];
    var FIRE = [[0, [0, 0, 0]], [0.18, [0.35, 0.03, 0.01]], [0.38, [0.85, 0.16, 0.02]], [0.58, [1.1, 0.42, 0.06]], [0.78, [1.25, 0.78, 0.25]], [1, [1.35, 1.2, 0.85]]];
    function build() { heat = new Float32Array(F.cols * F.rows); sparks = []; logs = []; for (var i = 0; i < 3; i++) logs.push({ x: Math.random(), w: 0.25 + Math.random() * 0.25 }); }
    build();
    function spark(x, y, hot) { sparks.push({ x: x, y: y, vx: (Math.random() - 0.5) * 30, vy: -60 - Math.random() * 120, T: hot ? 1.2 : 0.8 + Math.random() * 0.4, life: 0 }); }
    return {
      intro: 2800, resize: build,
      prep: function () { heat.fill(0); sparks = []; },
      press: function (x, y) { for (var n = 0; n < 30; n++) spark(x, y, true); },
      step: function (dt, t) {
        var cols = F.cols, rows = F.rows, amt = F.opt.density, U = F.c / 12;
        var wind = noise(t * 0.2, 2.2) * 1.2 + noise(t * 0.9, 6.1) * 0.4;
        var ent = F.ent, catchX = 0.5, spread = ent < 1 ? smooth(0.1, 0.9, ent) * 0.6 : 1;
        // simulate at a fixed rate: fuel at the bottom, heat rises, drifts with the wind, cools
        acc += dt; var stepT = 1 / 40;
        while (acc > stepT) {
          acc -= stepT;
          for (var i = 0; i < cols; i++) {
            var u = i / cols, bed = 0.55 + 0.45 * noise(u * 5, t * 0.25), tongues = Math.pow(sat(0.5 + 0.7 * noise(u * 22 / U * 0 + i * 0.16, t * 1.3)), 1.5);
            if (Math.abs(u - catchX) > spread) bed = 0;
            heat[(rows - 1) * cols + i] = sat(bed * (0.35 + tongues * 1.1) * (0.8 + 0.45 * amt));
            heat[(rows - 2) * cols + i] = Math.max(heat[(rows - 2) * cols + i], heat[(rows - 1) * cols + i] * 0.95);
          }
          var cool = (0.03 + (1 - amt) * 0.012) * U;
          if (!F._cc || F._cc.length !== cols) F._cc = new Float32Array(cols);
          for (i = 0; i < cols; i++) F._cc[i] = 0.45 + 1.4 * Math.pow(sat(0.5 + 0.9 * noise(i * 0.075 * U, t * 0.8, 1.7)), 1.6);
          for (var j = 0; j < rows - 2; j++) for (i = 0; i < cols; i++) {
            var sx = i + Math.round(-wind * 0.6 + (Math.random() - 0.5) * 1.6), sxx = sx < 0 ? 0 : sx >= cols ? cols - 1 : sx;
            var below = heat[(j + 1) * cols + sxx] * 0.7 + heat[(j + 1) * cols + i] * 0.3;
            heat[j * cols + i] = Math.max(0, below - cool * F._cc[i] * Math.pow(Math.random(), 1.5) * 2.6 * (0.6 + 0.6 * (1 - j / rows)));
          }
        }
        // fire, smoke above it
        for (j = 0; j < rows; j++) for (i = 0; i < cols; i++) {
          var hv = heat[j * cols + i];
          if (hv > 0.04) { var c = ramp(FIRE, hv); F.add(i, j, c[0], c[1], c[2]); }
          else if (j > rows * 0.35) {
            var sm = fbm(i * 0.05 * U - t * 0.1 * wind, j * 0.07 * U + t * 0.35, t * 0.1, 3), sv = smooth(0.15, 0.6, sm) * 0.06 * smooth(rows * 0.35, rows * 0.8, j);
            if (sv > 0.01 && hash(i, j) < 0.6) F.add(i, j, sv, sv * 0.95, sv * 0.9, G['.']);
          }
        }
        // logs and coals: dark shapes with glowing cracks, under the flames
        for (var lg = 0; lg < logs.length; lg++) {
          var L = logs[lg], lx = L.x * cols, lw = L.w * cols;
          if (Math.abs(L.x - 0.5) > spread * 0.9) continue;
          for (i = Math.floor(lx - lw / 2); i < lx + lw / 2; i++) {
            var crack = Math.pow(0.5 + 0.5 * noise(i * 0.5, lg * 3, t * 0.8), 3);
            F.put(i, rows - 1 - lg % 2, 0.5 * crack + 0.05, 0.12 * crack + 0.02, 0.02, crack > 0.35 ? G['='] : G['_']);
          }
        }
        // sparks: lifted by heat, dragged by air, cooling white -> gold -> orange -> red
        if (Math.random() < (0.3 + amt * 1.6) * dt * 10 * spread) spark(Math.random() * F.W * spread + F.W * (0.5 - spread / 2), F.H - Math.random() * F.H * 0.12, false);
        for (var q = sparks.length - 1; q >= 0; q--) {
          var s = sparks[q]; s.life += dt;
          s.T -= dt * (0.28 + Math.random() * 0.1);
          if (s.T <= 0 || s.y < -20) { sparks.splice(q, 1); continue; }
          var lift = 90 * Math.max(0, s.T - 0.25);
          s.vy += (-lift + 40) * dt; s.vx += (wind * 60 - s.vx) * dt * 0.8 + (Math.random() - 0.5) * 120 * dt; s.vy *= 1 - dt * 0.6;
          s.x += s.vx * dt; s.y += s.vy * dt;
          var col = ramp(FIRE, sat(s.T)), b = 1.3;
          F.fadd((s.x / F.c * 2) | 0, (s.y / F.c * 2) | 0, col[0] * b, col[1] * b, col[2] * b, s.T > 0.7 ? G['*'] : G['.']);
        }
        if (sparks.length > 500) sparks.splice(0, sparks.length - 500);
      }
    };
  };

  // ---- Orbit: the solar system, seen from just above its plane --------------------------
  SCENES.orbit = function (F) {
    var belt = [], stars = [], comets = [], nextComet = 20;
    // a: orbit as a share of the view; r: radius in px at 900 px tall; P: period in our years; spin: bands per second
    var PLANETS = [
      { n: 'mercury', a: 0.1, r: 8, e: 0.2, ph: 1.2 },
      { n: 'venus', a: 0.145, r: 14, e: 0.01, ph: 4.0 },
      { n: 'earth', a: 0.2, r: 15, e: 0.02, ph: 2.2, moon: true },
      { n: 'mars', a: 0.255, r: 11, e: 0.09, ph: 5.1 },
      { n: 'jupiter', a: 0.38, r: 44, e: 0.05, ph: 0.6 },
      { n: 'saturn', a: 0.5, r: 36, e: 0.05, ph: 3.4, rings: true },
      { n: 'uranus', a: 0.61, r: 23, e: 0.05, ph: 5.8 },
      { n: 'neptune', a: 0.71, r: 22, e: 0.01, ph: 1.9 }
    ];
    var TILT = 0.36; // how open the orbits look: sin of the view's angle above the plane
    function build() {
      belt = []; stars = [];
      var nb = Math.round(140 + F.opt.density * 260); for (var i = 0; i < nb; i++) belt.push({ a: 0.3 + Math.random() * 0.035 + (Math.random() - 0.5) * 0.02, m: Math.random() * 6.28, b: Math.random() });
      var ns = Math.round(F.W * F.H / 5000 * (0.4 + F.opt.density)); for (i = 0; i < ns; i++) stars.push([Math.random(), Math.random(), Math.pow(Math.random(), 3)]);
    }
    build();
    function frame() {
      var sxp = F.W * F.focusX(), syp = F.H * 0.5, scale = Math.max(F.W * 0.52, F.H * 0.98);
      return { x: sxp, y: syp, s: scale, k: Math.min(F.W, F.H) / 760 };
    }
    function pos(Fr, a, M, e) { // Kepler: E from M, then the point; returns screen x, y and depth z (+ is far)
      var E = M; for (var it = 0; it < 5; it++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
      var X = a * (Math.cos(E) - e), Z = a * Math.sqrt(1 - e * e) * Math.sin(E);
      return { x: Fr.x + X * Fr.s, y: Fr.y - Z * Fr.s * TILT, z: Z * Fr.s, X: X, Z: Z };
    }
    function texture(n, lon, lat, t) { // surface colour at longitude, latitude
      var s = Math.sin(lat);
      if (n === 'mercury') { var cr = 0.55 + 0.25 * fbm(lon * 2, lat * 3, 1, 3); return [cr, cr * 0.95, cr * 0.9]; }
      if (n === 'venus') { var v = 0.8 + 0.15 * noise(lon * 1.5 + lat * 2, lat * 5, t * 0.02); return [1.0 * v, 0.86 * v, 0.58 * v]; }
      if (n === 'earth') {
        if (Math.abs(s) > 0.88) return [0.95, 0.97, 1];
        var land = fbm(Math.cos(lon) * 1.3 + 2, Math.sin(lon) * 1.3, lat * 1.8, 4), cloud = fbm(Math.cos(lon - t * 0.02) * 2 + 7, Math.sin(lon - t * 0.02) * 2, lat * 3 + t * 0.01, 4);
        var c = land > 0.06 ? (Math.abs(s) > 0.55 ? [0.65, 0.62, 0.5] : land > 0.22 ? [0.55, 0.48, 0.3] : [0.28, 0.55, 0.25]) : [0.12, 0.32, 0.85];
        if (cloud > 0.1) c = mixc(c, [1, 1, 1], smooth(0.1, 0.35, cloud) * 0.85);
        return c;
      }
      if (n === 'mars') { var m = 0.75 + 0.25 * fbm(lon * 1.6, lat * 2.5, 4, 3); if (Math.abs(s) > 0.9) return [1, 0.95, 0.92]; return [0.95 * m, 0.42 * m, 0.22 * m]; }
      if (n === 'jupiter') {
        var bands = Math.sin(s * 15 + 0.6 * noise(lon * 2, s * 6, t * 0.03)), bb = 0.5 + 0.5 * bands;
        var col = mixc([0.72, 0.52, 0.36], [1.0, 0.92, 0.8], bb);
        var gx = angd(lon, 1.0), gy = s + 0.36, spot = (gx * gx) / 0.12 + (gy * gy) / 0.006;
        if (spot < 1) col = mixc([0.85, 0.35, 0.2], col, spot * spot);
        return col;
      }
      if (n === 'saturn') { var sb = 0.5 + 0.5 * Math.sin(s * 11 + 0.3 * noise(lon, s * 5)); return mixc([0.82, 0.7, 0.45], [1, 0.92, 0.7], sb); }
      if (n === 'uranus') return [0.55, 0.88, 0.92];
      if (n === 'neptune') { var ds = angd(lon, 2.0), dk = (ds * ds) / 0.2 + ((s + 0.25) * (s + 0.25)) / 0.01 < 1 ? 0.6 : 1; return [0.22 * dk, 0.4 * dk, 1.0 * dk]; }
      if (n === 'moon') { var mm = 0.6 + 0.3 * fbm(lon * 2, lat * 2, 8, 3); return [mm, mm, mm * 0.98]; }
      return [1, 1, 1];
    }
    // a lit sphere in fine cells, lit from the sun; behind (z > 0) the sun's disc it stays hidden
    function sphere(Fr, p, R, name, spin, t, sunR) {
      var fcell = F.c / 2, cx = p.x / fcell, cy = p.y / fcell, rr = Math.max(0.8, R / fcell);
      var lx = Fr.x - p.x, ly = (Fr.y - p.y) / TILT, lz = -p.z * 0.9, ll = Math.sqrt(lx * lx + ly * ly + lz * lz) || 1; lx /= ll; ly /= ll; lz /= ll;
      // a painter's light: the sun's direction, lifted a little toward the viewer so no planet goes fully dark
      lz = lz * 0.6 - 0.5; ll = Math.sqrt(lx * lx + ly * ly + lz * lz) || 1; lx /= ll; ly /= ll; lz /= ll;
      for (var j = Math.floor(-rr - 1); j <= rr + 1; j++) for (var i = Math.floor(-rr - 1); i <= rr + 1; i++) {
        var fi = Math.round(cx + i), fj = Math.round(cy + j), dx = (fi + 0.5 - cx) / rr, dy = (fj + 0.5 - cy) / rr, d2 = dx * dx + dy * dy;
        if (d2 > 1) continue;
        if (p.z > 0) { var ox = (fi + 0.5) * fcell - Fr.x, oy = (fj + 0.5) * fcell - Fr.y; if (ox * ox + oy * oy < sunR * sunR) continue; }
        var nz = -Math.sqrt(1 - d2), lam = Math.max(0, dx * lx + dy * ly + nz * lz);
        var lat = Math.asin(clamp(dy, -1, 1)), lon = Math.atan2(dx, -nz) + spin;
        var c = texture(name, lon, lat, t), lit = 0.1 + 1.0 * Math.pow(lam, 0.75);
        var ch = lit < 0.12 ? G['.'] : 0;
        F.fput(fi, fj, c[0] * lit, c[1] * lit, c[2] * lit, ch);
      }
    }
    function ring(Fr, p, R, front, t) {
      var fcell = F.c / 2, cx = p.x / fcell, cy = p.y / fcell, ro = R * 2.25 / fcell, ri = R * 1.25 / fcell, open = TILT * 1.25;
      var lx = Fr.x - p.x, ly = Fr.y - p.y, ll = Math.sqrt(lx * lx + ly * ly) || 1;
      for (var j = Math.floor(-ro * open - 1); j <= ro * open + 1; j++) for (var i = Math.floor(-ro - 1); i <= ro + 1; i++) {
        var fi = Math.round(cx + i), fj = Math.round(cy + j), dx = fi + 0.5 - cx, dy = (fj + 0.5 - cy) / open, r = Math.sqrt(dx * dx + dy * dy);
        if (r < ri || r > ro) continue;
        if ((dy > 0) !== front) continue;
        var u = (r - ri) / (ro - ri); if (u > 0.62 && u < 0.69) continue; // Cassini division
        var inPlanet = (dx * dx + (fj + 0.5 - cy) * (fj + 0.5 - cy)) < (R / fcell) * (R / fcell);
        if (!front && inPlanet) continue;
        // the planet's shadow falls across the rings on the side away from the sun
        var shade = (dx * lx / ll + dy * open * ly / ll) < -R / fcell * 0.6 && Math.abs(dx * -ly / ll + dy * open * lx / ll) < R / fcell ? 0.25 : 1;
        var band = 0.55 + 0.45 * Math.sin(u * 40) * Math.sin(u * 11 + 1);
        var b = (0.35 + 0.4 * band) * shade * (u > 0.69 ? 0.75 : 1);
        F.fput(fi, fj, 0.95 * b, 0.85 * b, 0.62 * b, G[Math.abs(dy) < 0.6 ? '-' : '=']);
      }
    }
    function sun(Fr, t, R, on) {
      var fcell = F.c / 2, cx = Fr.x / fcell, cy = Fr.y / fcell, rr = R / fcell, glow = rr * 4.5;
      for (var j = Math.floor(-glow); j <= glow; j++) for (var i = Math.floor(-glow); i <= glow; i++) {
        var d = Math.sqrt(i * i + j * j) / rr, fi = Math.round(cx + i), fj = Math.round(cy + j);
        if (d < 1) {
          var mu = Math.sqrt(1 - d * d), limb = 0.5 + 0.5 * mu; // limb darkening
          var gran = 0.85 + 0.25 * noise(i * 0.6, j * 0.6, t * 0.5) + 0.1 * noise(i * 1.7, j * 1.7, t * 0.9);
          var b = 0.95 * limb * gran * on;
          F.fput(fi, fj, b * 1.2, b * 0.78, b * 0.3, mu > 0.6 ? G['@'] : G['%']);
        } else {
          // corona: streamers in a few directions, fading out
          var an = Math.atan2(j, i), str = 0.7 + 0.3 * noise(Math.cos(an) * 2, Math.sin(an) * 2, t * 0.1);
          var cb = 0.55 * Math.pow(1 / d, 2.6) * str * on;
          if (cb > 0.03 && hash(fi, fj) < Math.min(1, cb * 5)) F.fadd(fi, fj, cb * 1.15, cb * 0.62, cb * 0.22, cb > 0.2 ? G['*'] : G['.']);
        }
      }
    }
    function orbitLine(Fr, a, e, on, from, sunR, bright) { // dotted path; brighter just behind the planet
      var fcell = F.c / 2, n = Math.round(a * Fr.s * 2 * Math.PI / (fcell * 2.2));
      for (var k = 0; k < n; k++) {
        var u = k / n; if (u > on) break;
        var M = u * Math.PI * 2, p = pos(Fr, a, M, e);
        if (p.z > 0) { var ox = p.x - Fr.x, oy = p.y - Fr.y; if (ox * ox + oy * oy < sunR * sunR * 1.4) continue; }
        var behind = ((from - M) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2), trail = behind < 1.2 ? (1 - behind / 1.2) : 0;
        var b = 0.16 + 0.5 * trail * trail * bright;
        F.fadd((p.x / fcell) | 0, (p.y / fcell) | 0, b * 0.8, b * 0.85, b, G['.']);
      }
    }
    return {
      intro: 3600, resize: build,
      press: function (x, y) { comets.push({ x: x, y: y, vx: 0, vy: 0, life: 0, fresh: true }); if (comets.length > 3) comets.shift(); },
      step: function (dt, t) {
        var Fr = frame(), k = Fr.k, ent = F.ent, sunOn = F.seg(0, 0.25), sunR = 62 * k * (0.4 + 0.6 * sunOn);
        // stars, faint and far
        var son = F.seg(0, 0.3);
        for (var s = 0; s < stars.length; s++) { var st = stars[s], sb = (0.06 + 0.4 * st[2]) * son * (0.85 + 0.15 * noise(s, t * 1.5)); F.fadd((st[0] * F.fc) | 0, (st[1] * F.fr) | 0, sb, sb, sb * 1.12, st[2] > 0.6 ? G['+'] : G['.']); }
        // everything that moves, with its depth, for drawing back to front
        var items = [], year = t * 0.09;
        PLANETS.forEach(function (pl, idx) {
          var appear = F.seg(0.2 + idx * 0.07, 0.35 + idx * 0.07);
          var P = Math.pow(pl.a / 0.215, 1.5), M = pl.ph + year / P * 2 * Math.PI;
          var p = pos(Fr, pl.a, M, pl.e);
          orbitLine(Fr, pl.a, pl.e, appear, ((M % 6.283) + 6.283) % 6.283, sunR, 1);
          if (appear < 1) return;
          var persp = 1 - p.z / Fr.s * 0.25;
          items.push({ z: p.z, draw: function () {
            var R = pl.r * k * persp * 1.25;
            if (pl.rings) ring(Fr, p, R, false, t);
            sphere(Fr, p, R, pl.n, t * (pl.n === 'jupiter' || pl.n === 'saturn' ? 0.35 : 0.15), t, sunR);
            if (pl.rings) ring(Fr, p, R, true, t);
          } });
          if (pl.moon) {
            var ma = t * 0.9, mx = Math.cos(ma) * 34 * k, mz = Math.sin(ma) * 34 * k, mp = { x: p.x + mx, y: p.y - mz * TILT, z: p.z + mz };
            items.push({ z: mp.z, draw: function () { sphere(Fr, mp, 4.5 * k, 'moon', 0, t, sunR); } });
          }
        });
        // the belt between Mars and Jupiter
        var bOn = F.seg(0.45, 0.65);
        if (bOn > 0) for (var b = 0; b < belt.length; b++) {
          var bl = belt[b], M2 = bl.m + year / Math.pow(bl.a / 0.215, 1.5) * 2 * Math.PI, bp = pos(Fr, bl.a, M2, 0.04);
          var bb = (0.12 + 0.25 * bl.b) * bOn; F.fadd((bp.x / F.c * 2) | 0, (bp.y / F.c * 2) | 0, bb * 0.9, bb * 0.85, bb * 0.8, G['.']);
        }
        items.push({ z: 0, draw: function () { sun(Fr, t, sunR, sunOn); } });
        items.sort(function (a, b) { return b.z - a.z; });
        for (var it = 0; it < items.length; it++) items[it].draw();
        // comets: fall toward the sun, swing past it, tails always pointing away from it
        nextComet -= dt; if (nextComet < 0 && ent >= 1) { nextComet = 30 + Math.random() * 40; var ang = Math.random() * 6.28; comets.push({ x: Fr.x + Math.cos(ang) * F.W, y: Fr.y + Math.sin(ang) * F.H * 0.6, vx: 0, vy: 0, life: 0 }); }
        for (var q = comets.length - 1; q >= 0; q--) {
          var cm = comets[q]; cm.life += dt;
          var dx = Fr.x - cm.x, dy = Fr.y - cm.y, d = Math.sqrt(dx * dx + dy * dy) + 1, GM = 2.2e6 * k;
          if (cm.fresh) { var tv = Math.sqrt(GM / d) * 0.75; cm.vx = -dy / d * tv + dx / d * 20; cm.vy = dx / d * tv + dy / d * 20; cm.fresh = false; }
          cm.vx += dx / d * GM / (d * d) * dt; cm.vy += dy / d * GM / (d * d) * dt; cm.x += cm.vx * dt; cm.y += cm.vy * dt;
          if (cm.life > 40 || d < sunR) { comets.splice(q, 1); continue; }
          var fcell = F.c / 2, tl = Math.min(260, 9e3 * k / d * 6), ux = -dx / d, uy = -dy / d;
          F.fput((cm.x / fcell) | 0, (cm.y / fcell) | 0, 1.4, 1.4, 1.5, G['@']);
          for (var dd = 1; dd < tl; dd += fcell * 0.6) { var w = 1 - dd / tl, spread = dd * 0.12 * (Math.random() - 0.5); var tb = 0.8 * w * w; F.fadd(((cm.x + ux * dd - uy * spread) / fcell) | 0, ((cm.y + uy * dd + ux * spread) / fcell) | 0, tb * 0.7, tb * 0.9, tb * 1.2, w > 0.6 ? G['*'] : G['.']); }
        }
      }
    };
  };

  // ---- Aurora: curtains over a mountain lake ----------------------------------------------
  SCENES.aurora = function (F) {
    var stars = [], ridge = [], shore = 0, surges = [];
    function build() {
      stars = []; for (var i = 0; i < F.W * F.H / 4200; i++) stars.push([Math.random(), Math.random() * 0.75, Math.pow(Math.random(), 3)]);
      ridge = []; shore = F.rows * 0.8;
      for (i = 0; i < F.cols; i++) { var u = i / F.cols; ridge.push(shore - F.rows * (0.06 + 0.13 * Math.pow(Math.max(0, 0.5 + 0.5 * noise(u * 3.3, 0.4) + 0.4 * noise(u * 8, 2.1)), 1.6) + 0.015 * noise(u * 30, 5))); }
    }
    build();
    var buf = null;
    return {
      intro: 3200, resize: build,
      press: function (x) { surges.push({ x: x / F.c, t: 0, dir: Math.random() < 0.5 ? -1 : 1 }); },
      step: function (dt, t) {
        var cols = F.cols, rows = F.rows, U = F.c / 12, amt = 1.0 + F.opt.density * 1.6, ent = F.ent;
        if (!buf || buf.length !== cols * rows * 3) buf = new Float32Array(cols * rows * 3);
        buf.fill(0);
        var son = F.seg(0, 0.3);
        for (var s = 0; s < stars.length; s++) { var st = stars[s], fi = (st[0] * F.fc) | 0, fj = (st[1] * F.fr) | 0; if (fj / 2 >= ridge[fi >> 1]) continue; var sb = (0.08 + 0.5 * st[2]) * son * (0.85 + 0.15 * noise(s, t * 2)); F.fadd(fi, fj, sb, sb, sb * 1.1, st[2] > 0.6 ? G['+'] : G['.']); }
        for (var q = surges.length - 1; q >= 0; q--) { surges[q].t += dt; if (surges[q].t > 4) surges.splice(q, 1); }
        // two curtains: a lower hem that folds and travels, rays rising from it
        for (var cN = 0; cN < 2; cN++) {
          var unf = ent < 1 ? smooth(0.15 + cN * 0.15, 0.9, ent) : 1;
          for (var i = 0; i < cols; i++) {
            var u = i / cols; if (u > unf * 1.15) continue;
            var x = i * 0.012 * U;
            var hem = rows * (0.4 + cN * 0.1) + rows * 0.3 * fbm(x * 0.9 + cN * 4 + t * 0.03, cN * 3, t * 0.06, 3) + rows * 0.035 * Math.sin(x * 6 - t * 0.7 + cN);
            var I = Math.pow(sat(0.45 + 1.8 * fbm(x * 1.1 - t * 0.08, cN * 7 + 2, t * 0.1, 3)), 1.4) * amt * (cN ? 0.65 : 1);
            I *= 0.6 + 0.4 * Math.sin(x * 16 - t * 1.6 + 2 * noise(x * 3, t * 0.2)); // folds running along
            for (var sg = 0; sg < surges.length; sg++) { var sp = surges[sg], at = sp.x + sp.dir * sp.t * 40, dd = (i - at) / 8; I += Math.exp(-dd * dd) * 1.2 * (1 - sp.t / 4); }
            var ray = 0.45 + 0.55 * Math.pow(0.5 + 0.5 * noise(i * 0.45 * U + t * 0.25, cN * 9, t * 0.6), 2);
            var len = rows * (0.22 + 0.12 * ray);
            var top = Math.max(0, Math.floor(hem - len));
            for (var j = top; j <= hem + 1 && j < rows; j++) {
              var hgt = (hem - j) / len; // 0 at the hem, 1 at the top of the ray
              var a = hgt < 0 ? Math.exp(-(hgt * len) * (hgt * len) * 2.5) : Math.exp(-hgt * 2.4) * (1 - hgt * 0.3);
              a *= I * ray; if (a < 0.02) continue;
              var col = hgt < 0.12 && I > 0.9 ? mixc([0.45, 1.15, 0.55], [0.9, 0.4, 0.7], 0.45 * sat((I - 0.9) * 1.2) * (1 - hgt / 0.12)) : hgt < 0.55 ? mixc([0.45, 1.15, 0.55], [0.12, 0.85, 0.45], hgt / 0.55) : mixc([0.12, 0.85, 0.45], [0.55, 0.15, 0.6], sat((hgt - 0.55) / 0.4));
              a *= 2.6; var o = (j * cols + i) * 3; buf[o] += col[0] * a; buf[o + 1] += col[1] * a; buf[o + 2] += col[2] * a;
            }
          }
        }
        // sky, mountains with snow on their crests, the lake that mirrors it all
        for (var jj = 0; jj < rows; jj++) for (var ii = 0; ii < cols; ii++) {
          var rgv = ridge[ii];
          if (jj < rgv) {
            var o2 = (jj * cols + ii) * 3, r = buf[o2], g = buf[o2 + 1], b = buf[o2 + 2], lum = r + g + b;
            if (lum > 0.02) { var ach = lum > 0.25 ? G['|'] : lum > 0.1 ? G[':'] : G['.'], fx2 = ii * 2, fy2 = jj * 2; F.fadd(fx2, fy2, r, g, b, ach); F.fadd(fx2 + 1, fy2, r * 0.8, g * 0.8, b * 0.8, ach); F.fadd(fx2, fy2 + 1, r, g, b, ach); F.fadd(fx2 + 1, fy2 + 1, r * 0.8, g * 0.8, b * 0.8, ach); }
          } else if (jj < shore) {
            if (jj - rgv < 1.2) { var sn = 0.16 * son * (0.6 + 0.4 * noise(ii * 0.2, 3)); F.add(ii, jj, sn * 0.85, sn * 0.95, sn, G['_']); }
            else { var mtn = 0.05 + 0.04 * fbm(ii * 0.15, jj * 0.25, 4, 3); if (hash(ii, jj) < 0.45) F.add(ii, jj, mtn * 0.7 * son, mtn * 0.8 * son, mtn * 1.1 * son, (jj - rgv) < 3 ? G[':'] : G['.']); }
          } else {
            // reflection: mirrored about the shore, broken by ripples, darker
            var my = Math.floor(ridge[ii] - (jj - shore) * 1.4 - 1), wob = Math.round(1.6 * noise(jj * 0.6, t * 0.9) + 0.8 * noise(jj * 1.9, t * 1.6));
            var mx = clamp(ii + wob, 0, cols - 1);
            if (my >= 0 && my < ridge[mx]) {
              var o3 = (my * cols + mx) * 3, k = 0.55 * (1 - (jj - shore) / (rows - shore) * 0.5);
              var rr = buf[o3] * k, gg = buf[o3 + 1] * k, bb = buf[o3 + 2] * k;
              if (rr + gg + bb > 0.03) F.add(ii, jj, rr, gg, bb, G['-']);
            }
            if (jj === Math.ceil(shore)) F.add(ii, jj, 0.05 * son, 0.06 * son, 0.07 * son, G['_']);
          }
        }
      }
    };
  };

  // ---- Black hole: a spinning hole with a thin hot disk, bent by its own gravity -------------
  // The disk is seen nearly edge-on. Light from the far side of the disk is bent up over the
  // shadow and down under it, so the disk seems to wrap round the hole. The side turning toward
  // us is brighter and whiter (Doppler beaming); a thin photon ring hugs the shadow. Stars
  // behind the hole are pushed outward by the lens, and each has a faint second image.
  // ---- Bare: nothing drawn, like a terminal; the page's own type does all the work ----------
  SCENES.bare = function () { return { intro: 0, step: function () {} }; };

  SCENES.hole = function (F) {
    var stars = [], blobs = [], sparks = [];
    var HOT = [1.35, 1.2, 0.95], WARM = [1.15, 0.62, 0.22], COOL = [0.75, 0.2, 0.06];
    function build() {
      var r = rng(4242), n = Math.round(F.W * F.H / 3200 * (0.4 + F.opt.density));
      stars = []; for (var i = 0; i < n; i++) stars.push({ x: r() * 1.4 - 0.2, y: r() * 1.2 - 0.1, m: Math.pow(r(), 3) });
    }
    build();
    function geo() {
      // close and big, as if on the disk's own plane; it sits on the side away from the text and
      // leans toward it, so the disk points at what you read
      var al = F.opt.align, side = al === 'right' ? -1 : al === 'center' ? 0 : 1;
      var Rs = Math.min(F.W, F.H) * (al === 'center' ? 0.17 : 0.24);
      return { cx: F.W * (al === 'center' ? 0.5 : F.focusX() + side * 0.04), cy: F.H * (al === 'center' ? 0.3 : 0.47), Rs: Rs, Rin: Rs * 1.22, Rout: Rs * 9, k: 0.1 + 0.012 * Math.sin(F.t * 0.07), tilt: -side * 0.13 + 0.025 * Math.sin(F.t * 0.05) };
    }
    // light given off by the disk at radius r and angle phi (0 = right, PI = left, toward us)
    function emit(Gm, r, phi, t, ent) {
      if (r < Gm.Rin * 0.92 || r > Gm.Rout) return 0;
      var s = (r - Gm.Rin) / (Gm.Rout - Gm.Rin);
      var edge = smooth(Gm.Rin * 0.92, Gm.Rin * 1.05, r) * (1 - smooth(0.7, 1, s));
      var w = 1.4 * Math.pow(Gm.Rin / r, 1.5); // Kepler: inner rings turn faster
      var a = phi + t * w;
      var streak = 0.55 + 0.45 * noise(r / Gm.Rs * 7, Math.cos(a) * 1.6, Math.sin(a) * 1.6) + 0.25 * noise(r / Gm.Rs * 22, Math.cos(a) * 4, Math.sin(a) * 4);
      var form = ent < 1 ? smooth(0, 1, (ent * 1.6 - (1 - s) * 0.6)) : 1; // the disk forms from the outside in
      return edge * streak * Math.pow(Gm.Rin / r, 1.6) * form;
    }
    function colour(s, D) { var c = s < 0.35 ? mixc(HOT, WARM, s / 0.35) : mixc(WARM, COOL, (s - 0.35) / 0.65); return mixc(c, [1.3, 1.25, 1.2], sat((D - 1.2) * 0.8)); }
    function dirCh(dx, dy) { var an = Math.atan2(dy, dx), q = ((an / Math.PI * 4 + 8.5) | 0) % 4; return q === 0 ? G['-'] : q === 1 ? G['\\'] : q === 2 ? G['|'] : G['/']; }
    return {
      intro: 3400, resize: build,
      prep: function () { blobs = []; sparks = []; },
      press: function (x, y) { var Gm = geo(); blobs.push({ r: Gm.Rout * 0.95, phi: Math.atan2((y - Gm.cy) / Gm.k, x - Gm.cx), life: 0 }); if (blobs.length > 6) blobs.shift(); },
      step: function (dt, t) {
        var Gm = geo(), fcell = F.c / 2, ent = F.ent, Rs = Gm.Rs, RE = Rs * 1.25;
        // stars, lensed
        var son = F.seg(0, 0.3), drift = t * 0.004;
        for (var q = 0; q < stars.length; q++) {
          var st = stars[q], sx = ((st.x + drift) % 1.4 + 1.4) % 1.4 - 0.2, bx = sx * F.W - Gm.cx, by = st.y * F.H - Gm.cy, b = Math.sqrt(bx * bx + by * by) + 1e-3;
          var root = Math.sqrt(b * b + 4 * RE * RE), p1 = (b + root) / 2, p2 = (b - root) / 2, sb = (0.12 + 0.9 * st.m) * son;
          var ux = bx / b, uy = by / b;
          for (var im = 0; im < 2; im++) {
            var pr = im ? p2 : p1; if (Math.abs(pr) < Rs * 1.05) continue;
            var mag = im ? sb * Math.min(1, Math.abs(p2 / p1)) * 0.8 : sb * Math.min(1.8, 0.6 + 0.4 * p1 / b);
            if (mag < 0.04) continue;
            var X = Gm.cx + ux * pr, Y = Gm.cy + uy * pr;
            F.fadd((X / fcell) | 0, (Y / fcell) | 0, mag * 0.92, mag * 0.95, mag * 1.1, mag > 0.6 ? G['+'] : G['.']);
          }
        }
        // the disk and its bent image, cell by cell over the region they can reach
        var ca = Math.cos(Gm.tilt), sa = Math.sin(Gm.tilt), reachY = Rs * 2.3 + Math.abs(sa) * Gm.Rout;
        var x0 = Math.max(0, ((Gm.cx - Gm.Rout * 1.02) / fcell) | 0), x1 = Math.min(F.fc - 1, ((Gm.cx + Gm.Rout * 1.02) / fcell) | 0);
        var y0 = Math.max(0, ((Gm.cy - reachY) / fcell) | 0), y1 = Math.min(F.fr - 1, ((Gm.cy + reachY) / fcell) | 0);
        var ringOn = F.seg(0.55, 0.9), lensOn = F.seg(0.35, 0.85);
        for (var j = y0; j <= y1; j++) for (var i = x0; i <= x1; i++) {
          var x0r = (i + 0.5) * fcell - Gm.cx, y0r = (j + 0.5) * fcell - Gm.cy, x = x0r * ca + y0r * sa, y = -x0r * sa + y0r * ca, rho = Math.sqrt(x * x + y * y);
          var r = 0, g = 0, bl = 0, ch = 0;
          // primary image of the disk: a thin ellipse; its far half is hidden by the shadow
          var yd = y / Gm.k, rd = Math.sqrt(x * x + yd * yd);
          if (rd > Gm.Rin * 0.92 && rd < Gm.Rout && (y > 0 || rho > Rs * 1.02)) {
            var phi = Math.atan2(yd, x), e = emit(Gm, rd, phi, t, ent);
            if (e > 0.01) {
              var D = 1 + 0.6 * -Math.cos(phi) * Math.pow(Gm.Rin / rd, 0.5), s = (rd - Gm.Rin) / (Gm.Rout - Gm.Rin), c = colour(s, D), v = e * D * D * 3.6;
              r += c[0] * v; g += c[1] * v; bl += c[2] * v;
            }
          }
          // the far side's light, bent over the top and under the bottom of the shadow
          if (rho > Rs * 1.0 && rho < Rs * 2.1 && lensOn > 0) {
            var th = Math.atan2(y, x), vert = Math.abs(Math.sin(th)), sl = (rho - Rs * 1.04) / (Rs * (y < 0 ? 0.95 : 0.5));
            if (sl > 0 && sl < 1) {
              var rl = Gm.Rin + sl * (Gm.Rout - Gm.Rin) * 0.75, top = y < 0 ? 1 : 0.6;
              var e2 = emit(Gm, rl, th + (y < 0 ? 0 : Math.PI), t * 0.97, ent) * (0.25 + 0.75 * smooth(0.05, 0.55, vert)) * top * lensOn * (1 - sl * 0.5);
              if (e2 > 0.01) {
                var D2 = 1 + 0.5 * -Math.cos(th) * (y < 0 ? 1 : -1) * 0.6, c2 = colour(sl * 0.75, D2), v2 = e2 * D2 * 3.6;
                r += c2[0] * v2; g += c2[1] * v2; bl += c2[2] * v2;
              }
            }
          }
          // photon ring
          var pr2 = (rho - Rs * 1.03) / (Rs * 0.03), ring = Math.exp(-pr2 * pr2) * ringOn * (0.75 + 0.25 * noise(Math.atan2(y, x) * 3, t * 0.5));
          if (ring > 0.02) { var Dr = 1 + 0.35 * -x / rho; r += 1.3 * ring * Dr; g += 1.15 * ring * Dr; bl += 0.95 * ring * Dr; }
          // shadow: nothing but the near disk crosses it
          if (rho < Rs && !(rd > Gm.Rin * 0.92 && rd < Gm.Rout && y > 0)) { F.fput(i, j, 0, 0, 0, 0); continue; }
          if (r + g + bl > 0.03) F.fput(i, j, r, g, bl, ch);
        }
        // streams of hot matter: always circling, slowly sinking, streaked along their path
        var spOn = F.seg(0.5, 1), nS = Math.round(90 + 140 * F.opt.density);
        while (sparks.length < nS) sparks.push({ r: Gm.Rin * (1.3 + Math.random() * 6), phi: Math.random() * 6.283, b: 0.4 + Math.random() * 0.8 });
        for (var sq = 0; sq < sparks.length; sq++) {
          var P = sparks[sq], wv = 1.4 * Math.pow(Gm.Rin / P.r, 1.5);
          P.phi -= dt * wv * 1.25; P.r -= dt * Rs * 0.05 * Math.pow(Gm.Rin / P.r, 1.2);
          if (P.r < Gm.Rin) { P.r = Gm.Rin * (4 + Math.random() * 4); P.phi = Math.random() * 6.283; }
          var cph = Math.cos(P.phi), sph = Math.sin(P.phi), Dp = 1 + 0.6 * -cph * Math.pow(Gm.Rin / P.r, 0.5);
          var lxs = cph * P.r, lys = sph * P.r * Gm.k;
          if (sph < 0 && Math.abs(lxs) < Rs * 1.02 && Math.abs(lys) < Rs) continue; // behind the shadow
          var X2 = Gm.cx + lxs * ca - lys * sa, Y2 = Gm.cy + lxs * sa + lys * ca, wsp = P.b * Dp * Dp * spOn * Math.pow(Gm.Rin / P.r, 0.6) * 0.9;
          var c3 = colour((P.r - Gm.Rin) / (Gm.Rout - Gm.Rin), Dp);
          F.fadd((X2 / fcell) | 0, (Y2 / fcell) | 0, c3[0] * wsp, c3[1] * wsp, c3[2] * wsp, wsp > 0.9 ? G['='] : G['-']);
        }
        // matter dropped in by a press spirals down the disk and flares at the edge
        for (var bq = blobs.length - 1; bq >= 0; bq--) {
          var B = blobs[bq]; B.life += dt; B.phi -= dt * 1.6 * Math.pow(Gm.Rin / B.r, 1.5); B.r -= dt * Rs * 0.35 * (Gm.Rin / B.r);
          if (B.r < Gm.Rin * 0.95) { blobs.splice(bq, 1); continue; }
          for (var tl = 0; tl < 14; tl++) {
            var ph2 = B.phi + tl * 0.05, lx = Math.cos(ph2) * B.r, ly = Math.sin(ph2) * B.r * Gm.k, bx2 = Gm.cx + lx * ca - ly * sa, by2 = Gm.cy + lx * sa + ly * ca, w2 = (1 - tl / 14) * 1.4 * (1 + 2 * smooth(Gm.Rin * 1.4, Gm.Rin, B.r));
            if (Math.sin(ph2) < 0 && Math.abs(lx) < Rs) continue;
            F.fadd((bx2 / fcell) | 0, (by2 / fcell) | 0, w2 * 1.3, w2 * 1.15, w2, tl ? G['-'] : G['*']);
          }
        }
      }
    };
  };

  // moon surface for the Moon scene: maria roughly where they sit on the near side, rimmed craters, one rayed
  var MARIA = [[-.35, -.38, .3, .24], [-.1, -.05, .22, .2], [.25, -.3, .2, .16], [.4, .05, .16, .2], [-.55, .15, .22, .32], [.1, .35, .18, .14], [.5, -.45, .1, .1]];
  var CRAT = [[.05, .62, .09, 1], [-.3, .5, .06, 0], [.6, .35, .05, 0], [-.65, -.2, .05, 0], [.3, .7, .04, 0], [-.15, -.7, .05, 0], [.7, -.15, .04, 0], [-.45, .7, .04, 0], [.15, -.55, .04, 0]];
  function moonAlb(x, y) {
    var a = 1, i, d;
    for (i = 0; i < MARIA.length; i++) { var M = MARIA[i]; d = Math.pow((x - M[0]) / M[2], 2) + Math.pow((y - M[1]) / M[3], 2); if (d < 1) a -= 0.45 * (1 - d * d); }
    for (i = 0; i < CRAT.length; i++) { var C = CRAT[i]; d = Math.hypot(x - C[0], y - C[1]) / C[2]; if (d < 0.75) a -= 0.25; else if (d < 1.05) a += 0.35; else if (C[3] && d < 4) { if (Math.abs(Math.sin(Math.atan2(y - C[1], x - C[0]) * 7)) > 0.93) a += 0.25 * (1 - d / 4); } }
    a += 0.08 * Math.sin(x * 23 + y * 7) * Math.sin(y * 19 - x * 5); return Math.max(0.2, Math.min(1.25, a));
  }
  // ---- Dithergrain ball: the system's own picture, a lit ball on a field of dots ------------
  // Ordered dither (4 x 4 Bayer) in square grains, like the cover. The light moves slowly round the
  // ball, so its shading and its shadow turn; a press makes it hop.
  SCENES.ball = function (F) {
    var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    var hop = 0, hv = 0, drop = 0, spinA = 0;
    function geo() {
      var k = Math.min(F.W, F.H), R = k * 0.2, cx = F.W * F.focusX(), floorY = F.H * 0.5 + R * 0.95;
      return { R: R, cx: cx, floorY: floorY };
    }
    return {
      intro: 2600,
      prep: function () { drop = 1; hop = 0; hv = 0; },
      press: function () { if (hop < 2) hv = -Math.sqrt(2 * 2400 * geo().R * 0.9) / geo().R; },
      step: function (dt, t) {
        var g0 = geo(), R = g0.R, fcell = F.c / 2, ent = F.ent;
        // a hop: up, then gravity, a couple of smaller bounces, at rest
        var gacc = 2400 / R;
        if (drop > 0 && ent < 1) { hop = (1 - smooth(0, 0.55, ent)) * 5 * 1; if (ent >= 0.55) { drop = 0; hv = -1.6; hop = 0.001; } }
        else if (hop > 0 || hv < 0) { hv += gacc * dt * 0.5; hop -= hv * dt; if (hop <= 0) { hop = 0; hv = hv > 0.6 ? -hv * 0.45 : 0; } }
        var cy = g0.floorY - R - hop * R * 0.9;
        // the light circles slowly, a little above
        var la = t * 0.1, L = [-0.62 + 0.38 * Math.cos(la), -0.55 + 0.2 * Math.sin(la * 1.3), -0.55], ll = Math.sqrt(L[0] * L[0] + L[1] * L[1] + L[2] * L[2]); L[0] /= ll; L[1] /= ll; L[2] /= ll;
        spinA += dt * 0.25;
        var dither = function (fi, fj, v) { return v * 16 > BAYER[(fj & 3) * 4 + (fi & 3)] + 0.5; };
        // 2.9: ball scenes. Drawn in fine cells, 1-bit Bayer; placed on the side away from the text
        var mode = F.opt.ball;
        if (mode === 'horizon' || mode === 'cradle' || mode === 'moon' || mode === 'lantern') {
          var gw = F.fc, gh = F.fr, fx = F.focusX(), mid = F.opt.align === 'center', T = t * 1000, on = F.seg(0.05, 0.5);
          var px = function (x, y) { F.fput(x | 0, y | 0, 1, 1, 1, SQ); };
          var thr = function (x, y) { return (BAYER[((y | 0) & 3) * 4 + ((x | 0) & 3)] + 0.5) / 16 / Math.max(0.05, on); };
          var sph = function (nx, ny, L) { var r2 = nx * nx + ny * ny; if (r2 > 1) return -1; var z = Math.sqrt(1 - r2); return Math.max(0, nx * L[0] + ny * L[1] + z * L[2]); };
          var nrm = function (a) { var n = Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]); return [a[0] / n, a[1] / n, a[2] / n]; };
          var Lb = nrm([-0.6 + 0.35 * Math.cos(T * 0.0004), -0.55 + 0.2 * Math.sin(T * 0.00052), 0.8]);
          var x, y;
          for (y = 0; y < gh; y += 1) for (x = 0; x < gw; x += 1) if (hash(x, y) < 0.0018) F.fput(x, y, 0.5, 0.5, 0.5, SQ);
          if (mode === 'horizon') {
            var R = Math.min(gw * 0.22, gh * 0.42), cx = gw * fx, hz = gh * 0.66, rise = 0.5 + 0.5 * Math.sin(T * 0.00012), cy = hz + R * 0.15 - rise * R * 0.55, L = nrm([Math.cos(T * 0.00025) * 0.5, -0.8, 0.45]);
            for (y = 0; y < hz; y++) for (x = cx - R - 1 | 0; x < cx + R + 1; x++) { var v = sph((x - cx) / R, (y - cy) / R, L); if (v < 0) continue; var band = Math.floor((y - cy + R) / (R * 0.11)) % 2 === 0 && y > cy + R * 0.25 ? 0.35 : 0; if ((0.04 + 0.96 * v) * (1 - band) > thr(x, y)) px(x, y); }
            for (y = hz * 0.86 | 0; y < hz; y += 4) for (x = 0; x < gw; x++) if (0.22 > thr(x, y)) px(x, y);
            for (x = 0; x < gw; x++) px(x, hz);
            for (y = (hz | 0) + 1; y < gh; y++) { var k = (y - hz) / (gh - hz), wob = Math.sin(y * 0.9 + T * 0.004) * (2 + k * 6), my = 2 * hz - y; for (x = cx - R * 1.3 | 0; x < cx + R * 1.3; x++) { var v2 = sph((x + wob - cx) / R, (my - cy) / R, L), val = v2 >= 0 ? (0.04 + 0.96 * v2) * 0.55 * (1 - k * 0.7) : 0; if (((y - hz) | 0) % Math.max(2, (3 + k * 5) | 0) === 0) val *= 0.25; if (val > thr(x, y)) px(x, y); } }
            return;
          }
          if (mode === 'moon') {
            var Rm = Math.min(gh * 0.3, gw * 0.22), mx = gw * fx, mcy = mid ? gh * 0.78 : gh * 0.47; if (mid) Rm *= 0.55;
            var now = Date.now(), p = (((now - Date.UTC(2000, 0, 6, 18, 14)) / 86400000) % 29.530588) / 29.530588, ang = p * Math.PI * 2, Lm = nrm([Math.sin(ang), -0.1, -Math.cos(ang)]);
            for (y = mcy - Rm | 0; y < mcy + Rm; y++) for (x = mx - Rm | 0; x < mx + Rm; x++) { var nx = (x - mx) / Rm, ny = (y - mcy) / Rm, r2 = nx * nx + ny * ny; if (r2 > 1) continue; var z = Math.sqrt(1 - r2), lv = Math.max(0, nx * Lm[0] + ny * Lm[1] + z * Lm[2]); if (lv * moonAlb(nx, ny) + 0.02 > thr(x, y)) px(x, y); else F.fput(x, y, 0, 0, 0, 0); }
            return;
          }
          if (mode === 'cradle') {
            var sc = mid ? 0.6 : 1, top = mid ? gh * 0.58 : gh * 0.2, len = gh * 0.26 * sc, Rc = gh * 0.04 * sc, floor = top + len + Rc * 2.2, sp = Rc * 2.02, n = 5, base = gw * fx - (n - 1) * sp / 2, sw = Math.sin(T * 0.0028), A = 0.45;
            for (x = base - sp * 1.4 | 0; x < base + (n - 1) * sp + sp * 1.4; x++) { px(x, top); px(x, top + 1); }
            [base - sp * 1.4, base + (n - 1) * sp + sp * 1.4].forEach(function (fx2) { for (var yy = top | 0; yy < floor; yy++) if (yy % 3) px(fx2, yy); });
            for (x = base - sp * 1.8 | 0; x < base + (n - 1) * sp + sp * 1.8; x++) px(x, floor);
            for (var b = 0; b < n; b++) {
              var an = b === 0 && sw < 0 ? sw * A : b === n - 1 && sw > 0 ? sw * A : 0, ax = base + b * sp, bx = ax + Math.sin(an) * len, by = top + Math.cos(an) * len;
              [-Rc * 1.5, Rc * 1.5].forEach(function (side) { for (var q = 0; q < 1; q += 0.6 / len) if ((q * len | 0) % 2) px(ax + side * (1 - q) + (bx - ax) * q, top + (by - Rc * 0.8 - top) * q); });
              for (var yy = -Rc; yy < Rc; yy++) for (var xx = -Rc; xx < Rc; xx++) { var vv = sph(xx / Rc, yy / Rc, Lb); if (vv < 0) continue; if (0.03 + 0.97 * vv > thr(bx + xx, by + yy)) px(bx + xx, by + yy); else F.fput(bx + xx | 0, by + yy | 0, 0, 0, 0, 0); var ry = 2 * floor - (by + yy); if (ry < gh && (0.03 + 0.97 * vv) * 0.3 > thr(bx + xx, ry)) px(bx + xx, ry); }
            }
            return;
          }
          if (mode === 'lantern') {
            var word = 'dithergrain', key = gw + 'x' + gh + mid;
            if (!F._lw || F._lw.key !== key) {
              var o = document.createElement('canvas'), ww = Math.round(gw * (mid ? 0.5 : 0.34)), wh = Math.round(gh * (mid ? 0.17 : 0.3)); o.width = ww; o.height = wh; var og = o.getContext('2d'); og.fillStyle = '#fff'; var fs = wh * 0.8; og.font = '400 ' + fs + 'px "Geist Serif", Georgia, serif'; while (og.measureText(word).width > ww * 0.98) { fs *= 0.96; og.font = '400 ' + fs + 'px "Geist Serif", Georgia, serif'; } og.fillText(word, (ww - og.measureText(word).width) / 2, wh * 0.85);
              var dd = og.getImageData(0, 0, ww, wh).data, m = new Uint8Array(ww * wh), hg = new Float32Array(ww); for (var kk = 0; kk < ww * wh; kk++) m[kk] = dd[kk * 4] > 110; for (var cx2 = 0; cx2 < ww; cx2++) for (var cy2 = 0; cy2 < wh; cy2++) if (m[cy2 * ww + cx2]) { hg[cx2] = wh * 0.85 - cy2; break; }
              F._lw = { key: key, m: m, hg: hg, w: ww, h: wh };
            }
            var W2 = F._lw, ox = Math.round(gw * fx - W2.w / 2), oy = Math.round(mid ? gh * 0.68 : gh * 0.36), baseY = oy + W2.h * 0.85;
            var a2 = T * 0.0005, bx2 = gw * fx + Math.cos(a2) * W2.w * 0.62, dep = Math.sin(a2), by2 = baseY - W2.h * 1.05 + dep * W2.h * 0.15, Rl = W2.h * (0.16 + 0.05 * dep), front = dep > 0;
            for (y = 0; y < W2.h; y++) for (x = 0; x < W2.w; x++) { if (!W2.m[y * W2.w + x]) continue; var X = ox + x, Y = oy + y, dist = Math.hypot(X - bx2, Y - by2) / W2.w, lv2 = Math.max(0.28, 1.15 - dist * 1.6) * (front ? 1 : 0.7); if (lv2 > thr(X, Y)) px(X, Y); }
            var depthMax = gh - baseY;
            for (y = baseY + 1 | 0; y < Math.min(gh, baseY + W2.h * 1.2); y++) { var d = y - baseY; for (x = ox - W2.w * 0.3 | 0; x < ox + W2.w * 1.3; x++) { var sx = bx2 + (x - bx2) / (1 + d * 0.02 * (front ? 1 : -0.6)), col = W2.hg[(sx - ox) | 0] || 0, sh = col > 0 && col * 0.7 > d * (front ? 1.4 : 2.4); var lf = Math.max(0, 1 - Math.hypot(x - bx2, d * 2.5) / (W2.w * 0.7)) * 0.5 * (1 - d / (W2.h * 1.2)) + ((d | 0) % 6 === 0 ? 0.1 : 0); if (!sh && lf > thr(x, y)) px(x, y); } }
            for (y = -Rl; y < Rl; y++) for (x = -Rl; x < Rl; x++) { var r2b = (x * x + y * y) / (Rl * Rl); if (r2b >= 1) continue; var X2 = bx2 + x | 0, Y2 = by2 + y | 0; if (!front && Y2 >= oy && Y2 < oy + W2.h && W2.m[(Y2 - oy) * W2.w + (X2 - ox)]) continue; if (0.55 + 0.45 * Math.sqrt(1 - r2b) > thr(X2, Y2)) px(X2, Y2); else F.fput(X2, Y2, 0, 0, 0, 0); }
            return;
          }
        }
        // backdrop: a sparse grid of dots, every fourth fine cell; the floor recedes in rows
        var gridOn = F.seg(0, 0.5);
        for (var fj = 0; fj < F.fr; fj += 4) {
          var y = fj * fcell;
          if (y > g0.floorY - R * 0.15) break;
          for (var fi = (fj / 4) % 2 ? 2 : 0; fi < F.fc; fi += 8) { if (hash(fi, fj) > gridOn) continue; F.fput(fi, fj, 0.32, 0.32, 0.32, SQS); }
        }
        var hz = g0.floorY - R * 0.15;
        for (var row = 0; row < 40; row++) {
          var y2 = hz + R * 0.07 * row * (1 + row * 0.12); if (y2 > F.H) break;
          var spacing = 4 + row * 0.5, fj2 = Math.round(y2 / fcell);
          if (row / 40 > gridOn * 1.4) break;
          for (var x = (row % 2) * spacing * fcell / 2; x < F.W; x += spacing * fcell) {
            var fi2 = Math.round(x / fcell);
            // shadow: an ellipse on the floor, away from the light, softer when the ball is up
            var shx = g0.cx - L[0] * R * 1.1, shy = g0.floorY + R * 0.05, srx = R * (1.05 + hop * 0.2), sry = R * 0.22 * (1 + hop * 0.2);
            var ex = (x - shx) / srx, ey = (y2 - shy) / sry, e2 = ex * ex + ey * ey;
            var keep = e2 > 1 ? 1 : sat((e2 - 0.35) / 0.65 + hop * 0.25);
            if (hash(fi2, fj2) > keep) continue;
            var fb = 0.28 + 0.4 * Math.min(1, row / 10);
            F.fput(fi2, fj2, fb, fb, fb, row > 3 ? SQ : SQS);
          }
        }

        // 2.8: ASCII globe. The ball in coarse character cells: shading picks the glyph, bands spin round it
        if (F.opt.ball === 'globe') {
          var RAMPG = ' .:-=+*#%@', cc = F.c, rc = R / cc, gcx = g0.cx / cc, gcy = cy / cc, onG = F.seg(0.05, 0.4);
          var fr2 = Math.ceil(rc * 2) + 2;
          for (var jj = Math.floor(gcy - rc - 1); jj <= gcy + rc + 1; jj++) for (var ii = Math.floor(gcx - rc - 1); ii <= gcx + rc + 1; ii++) {
            var gx = (ii + 0.5 - gcx) / rc, gy = (jj + 0.5 - gcy) / rc, g2 = gx * gx + gy * gy;
            // clear the fine layer under the globe so only characters show
            for (var q = 0; q < 4; q++) F.fput(ii * 2 + (q & 1), jj * 2 + (q >> 1), 0, 0, 0, 0);
            if (g2 > 1) continue;
            var gz = -Math.sqrt(1 - g2), lm = Math.max(0, gx * L[0] + gy * L[1] + gz * L[2]);
            var glon = Math.atan2(gx, -gz) + spinA * 2.4, band = Math.sin(glon * 6) * Math.cos(gy * 3) > 0.3 ? 0.15 : 0;
            var gv = Math.min(0.999, (0.03 + 0.97 * lm + band) * onG), k = Math.floor(gv * 10);
            if (k <= 0) { F.put(ii, jj, 0, 0, 0, 0); continue; }
            var br = 0.45 + 0.55 * gv; F.put(ii, jj, br, br, br, G[RAMPG[k]]);
          }
          return;
        }
        // the ball
        var rr = R / fcell, cfx = g0.cx / fcell, cfy = cy / fcell, ballOn = F.seg(0.05, 0.4);
        for (var j = Math.floor(-rr - 1); j <= rr + 1; j++) for (var i = Math.floor(-rr - 1); i <= rr + 1; i++) {
          var fi3 = Math.round(cfx + i), fj3 = Math.round(cfy + j), dx = (fi3 + 0.5 - cfx) / rr, dy = (fj3 + 0.5 - cfy) / rr, d2 = dx * dx + dy * dy;
          if (d2 > 1) continue;
          var nz = -Math.sqrt(1 - d2), lam = Math.max(0, dx * L[0] + dy * L[1] + nz * L[2]);
          var lon = Math.atan2(dx, -nz) + spinA, grain = 0.06 * noise(lon * 3, dy * 6, 1.7);
          var v = 0.02 + 0.98 * Math.pow(lam, 1.15) + grain;
          v += 0.05 * Math.pow(1 - Math.abs(nz), 3) * (dy > 0 ? 1 : 0.3); // floor bounce light on the lower rim
          if (ballOn < 1) v *= ballOn;
          if (dither(fi3, fj3, sat(v))) F.fput(fi3, fj3, 1, 1, 1, SQ);
          else F.fput(fi3, fj3, 0, 0, 0, 0);
        }
      }
    };
  };

  // =============================================================================
  // MAIN FIELD: the page's background, with glass panes, marks and the clock's grains.
  var canvas = document.createElement('canvas');
  canvas.className = 'grain';
  canvas.setAttribute('aria-hidden', 'true');
  var glc = document.createElement('canvas'); glc.className = 'grain'; glc.setAttribute('aria-hidden', 'true');
  var M = new Field(canvas, true);
  M.gl = makeGL(glc);
  if (M.gl.ok()) { canvas.classList.add('grain-top'); } else M.gl = null;
  var running = false, raf = 0, last = 0, lastFrame = 0, onSlow = null, fps = { n: 0, t0: 0, value: 0, slow: 0, cost: 0 };

  // ---- panes: the space under every part of the page ---------------------------------
  var plates = [], panes = [], plateSig = '', range = document.createRange();
  function shown(el) {
    for (var e = el; e && e !== document.body; e = e.parentElement) {
      var cs = getComputedStyle(e);
      if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity < 0.05) return false;
    }
    return true;
  }
  // a text's rect trimmed to its ink, so a pane sits evenly round what is actually drawn
  // (a "1" in a wide digit box would otherwise leave more glass on one side)
  var inkG = document.createElement('canvas').getContext('2d'), inkCache = {};
  function inkRect(tn, r) {
    var el = tn.parentElement, t = tn.nodeValue; if (!el || !t || t.length > 160) return r;
    var cs = getComputedStyle(el), font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily, key = font + '|' + t, m = inkCache[key];
    if (!m) { inkG.font = font; var mm = inkG.measureText(t); if (mm.actualBoundingBoxRight == null) return r; m = inkCache[key] = [mm.actualBoundingBoxLeft, mm.actualBoundingBoxRight, mm.width, mm.actualBoundingBoxAscent, mm.actualBoundingBoxDescent, mm.fontBoundingBoxAscent || 0, mm.fontBoundingBoxDescent || 0]; }
    var sx = 1; // ink is measured from where the glyph starts; letter-spacing only moves the next one
    var top = r.top, bottom = r.bottom;
    if (m[5]) { var base = r.top + (r.height - (m[5] + m[6])) / 2 + m[5]; top = base - m[3]; bottom = base + m[4]; }
    var lsp = parseFloat(cs.letterSpacing) || 0, rx = r.left + m[1] * sx + lsp * (t.length - 1);
    return { left: r.left - m[0] * sx, right: rx, top: top, bottom: bottom, width: rx - r.left + m[0] * sx, height: bottom - top };
  }
  // a wrapped text node: split it into its lines and trim each to its ink, so a pane is
  // not widened by a line box's trailing space
  function lineInks(tn, out) {
    var t = tn.nodeValue, rg = document.createRange(), cur = null, ls = [];
    for (var i = 0; i < t.length; i++) {
      rg.setStart(tn, i); rg.setEnd(tn, i + 1); var r = rg.getBoundingClientRect(); if (!r.width && !r.height) continue;
      if (!cur || Math.abs(r.top - cur.top) > r.height * 0.5) { cur = { top: r.top, a: -1, b: -1, rect: r }; ls.push(cur); }
      if (/\S/.test(t[i])) { if (cur.a < 0) { cur.a = i; cur.ra = r; } cur.b = i; cur.rb = r; }
    }
    ls.forEach(function (l) {
      if (l.a < 0) return;
      var fa = inkRect({ parentElement: tn.parentElement, nodeValue: t.slice(l.a, l.b + 1) }, { left: l.ra.left, top: l.ra.top, bottom: l.ra.bottom, height: l.ra.height, width: l.rb.right - l.ra.left, right: l.rb.right });
      out.push(fa);
    });
  }
  // clear space round a run of text, from the height of its ink: small text gets a little,
  // big text a little more, never more than the field's clear-space setting allows
  function padFor(inkH, P) { return (P / 12) * Math.max(3, Math.min(12, 2 + inkH * 0.07)); }
  function scanObjects() {
    if (document.hidden) return;
    var P = M.opt.clear, next = [], i, r;
    var boxes = document.querySelectorAll('[data-object]');
    for (i = 0; i < boxes.length; i++) {
      r = boxes[i].getBoundingClientRect();
      var d0 = boxes[i].classList.contains('logo-mark') ? padFor(r.height * 0.7, P) : boxes[i].classList.contains('wg') ? 0 : P;
      if (r.width && r.height && shown(boxes[i])) next.push([r.left - d0, r.top - d0, r.right + d0, r.bottom + d0, boxes[i].hasAttribute('data-own-glass') ? 1 : 0]);
    }
    var texts = document.querySelectorAll('[data-hug]');
    for (i = 0; i < texts.length; i++) {
      if (!shown(texts[i])) continue;
      var rs = [], lines = [], tw = document.createTreeWalker(texts[i], NodeFilter.SHOW_TEXT), tn;
      while ((tn = tw.nextNode())) { if (!/\S/.test(tn.nodeValue) || (tn.parentElement && tn.parentElement.closest('.o-sr, .sr-only, .vh'))) continue; range.selectNodeContents(tn); var cr = range.getClientRects(); if (cr.length === 1) rs.push(inkRect(tn, cr[0])); else lineInks(tn, rs); }
      if (!rs.length) { range.selectNodeContents(texts[i]); rs = range.getClientRects(); }
      for (var q = 0; q < rs.length; q++) {
        r = rs[q]; if (r.width < 2 || r.height < 2) continue;
        var hit = null;
        for (var n = 0; n < lines.length; n++) { var l = lines[n]; if (Math.min(l[3], r.bottom) - Math.max(l[1], r.top) > Math.min(l[3] - l[1], r.height) * 0.5) { hit = l; break; } }
        if (hit) { hit[0] = Math.min(hit[0], r.left); hit[1] = Math.min(hit[1], r.top); hit[2] = Math.max(hit[2], r.right); hit[3] = Math.max(hit[3], r.bottom); }
        else lines.push([r.left, r.top, r.right, r.bottom]);
      }
      lines.forEach(function (l) { var d = padFor(l[3] - l[1], P); next.push([l[0] - d, l[1] - d, l[2] + d, l[3] + d, 0]); });
    }
    var sig = next.map(function (p) { return p.map(Math.round).join(','); }).join(';');
    var moved = sig !== plateSig; plateSig = sig; plates = next;
    // each part keeps its own pane; where panes touch, their soft edges run together into one sheet
    if (moved) panes = next.filter(function (p) { return !p[4]; }).map(function (p) { return p.slice(0, 4); });
    M.plates = panes;
    scanMarks();
    if (moved && !running && M.cols) frameMain(performance.now());
  }
  // touching panes become one pane, so a clock and the search under it share one sheet of glass
  function merge(list) {
    var out = list.filter(function (p) { return !p[4]; }).map(function (p) { return p.slice(0, 4); }), again = true, gap = 2;
    while (again) {
      again = false;
      for (var a = 0; a < out.length && !again; a++) for (var b = a + 1; b < out.length; b++) {
        var A = out[a], B = out[b];
        if (A[0] <= B[2] + gap && B[0] <= A[2] + gap && A[1] <= B[3] + gap && B[1] <= A[3] + gap) {
          out[a] = [Math.min(A[0], B[0]), Math.min(A[1], B[1]), Math.max(A[2], B[2]), Math.max(A[3], B[3])]; out.splice(b, 1); again = true; break;
        }
      }
    }
    return out;
  }
  function insidePlate(x, y) { for (var i = 0; i < plates.length; i++) { var p = plates[i]; if (x >= p[0] && x <= p[2] && y >= p[1] && y <= p[3]) return true; } return false; }

  // glass: the field behind each pane, shrunk to a few pixels and stretched back, so the characters
  // melt into soft light; a breath of white frost and a fine grain on top; a hairline edge.
  // Nothing is darkened to black: the pane is lighter than the page, the way glass is.
  var small = document.createElement('canvas'), sctx = small.getContext('2d'), grainTile = null, grainPat = null;
  function makeGrain() {
    grainTile = document.createElement('canvas'); grainTile.width = grainTile.height = 128;
    var gc = grainTile.getContext('2d'), im = gc.createImageData(128, 128), d = im.data;
    for (var q = 0; q < d.length; q += 4) { var w = Math.random() < 0.5 ? 255 : 0; d[q] = d[q + 1] = d[q + 2] = w; d[q + 3] = (Math.random() * 255) | 0; }
    gc.putImageData(im, 0, 0); grainPat = null;
  }
  function paneRadius() { return 14; }
  function panePath(ctx, d) {
    ctx.beginPath();
    for (var i = 0; i < panes.length; i++) {
      var p = panes[i], x = Math.round(p[0] * d), y = Math.round(p[1] * d), w = Math.round((p[2] - p[0]) * d), h = Math.round((p[3] - p[1]) * d), r = Math.min(paneRadius() * d, w / 2, h / 2);
      if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
    }
  }
  // glass: frameless. The pane is a soft-edged sheet: its frost and tint fade out over the last
  // few pixels, so it melts into the field instead of ending at a line.
  var gcv = document.createElement('canvas'), gctx = gcv.getContext('2d'), maskCv = document.createElement('canvas'), mctx = maskCv.getContext('2d'), maskSig = '';
  function paneMask(W, H, d) {
    var sig = W + 'x' + H + ':' + panes.map(function (p) { return p.map(Math.round).join(','); }).join(';');
    if (sig === maskSig) return maskCv;
    maskSig = sig; maskCv.width = W; maskCv.height = H;
    var fe = 10 * d; // feather
    mctx.clearRect(0, 0, W, H); mctx.filter = 'blur(' + (fe / 2).toFixed(1) + 'px)'; mctx.fillStyle = '#fff';
    mctx.beginPath();
    for (var i = 0; i < panes.length; i++) {
      var p = panes[i], x = p[0] * d + fe * 0.5, y = p[1] * d + fe * 0.5, w = (p[2] - p[0]) * d - fe, h = (p[3] - p[1]) * d - fe, r = Math.max(0, Math.min(paneRadius() * d, w / 2, h / 2));
      if (w <= 0 || h <= 0) continue;
      if (mctx.roundRect) mctx.roundRect(x, y, w, h, r); else mctx.rect(x, y, w, h);
    }
    mctx.fill(); mctx.filter = 'none';
    return maskCv;
  }
  function drawPanes(ctx) {
    if (!panes.length) return;
    var d = M.dpr, W = canvas.width, H = canvas.height, o = M.opt;
    if (!o.glass) { ctx.save(); ctx.fillStyle = 'rgb(' + M.ground.join(',') + ')'; panePath(ctx, d); ctx.fill(); ctx.restore(); return; }
    var f = sat(o.frost), tn = o.tint == null ? 0.3 : sat(o.tint);
    var sc = 1 / (5 + f * 9), sw = Math.max(2, Math.round(W * sc)), sh = Math.max(2, Math.round(H * sc));
    if (small.width !== sw || small.height !== sh) { small.width = sw; small.height = sh; }
    sctx.filter = 'blur(' + (0.8 + f * 1.2).toFixed(2) + 'px)';
    sctx.drawImage(canvas, 0, 0, W, H, 0, 0, sw, sh); sctx.filter = 'none';
    // only the part of the page the panes cover
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (var i = 0; i < panes.length; i++) { var p = panes[i]; x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[2]); y1 = Math.max(y1, p[3]); }
    x0 = Math.max(0, Math.floor(x0 * d)); y0 = Math.max(0, Math.floor(y0 * d)); x1 = Math.min(W, Math.ceil(x1 * d)); y1 = Math.min(H, Math.ceil(y1 * d));
    var bw = x1 - x0, bh = y1 - y0; if (bw <= 0 || bh <= 0) return;
    if (gcv.width < bw || gcv.height < bh) { gcv.width = Math.max(gcv.width, bw); gcv.height = Math.max(gcv.height, bh); }
    var g = gctx;
    g.globalCompositeOperation = 'copy'; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(small, x0 * sc, y0 * sc, bw * sc, bh * sc, 0, 0, bw, bh);
    g.globalCompositeOperation = 'source-over';
    // light passes through the frost, then the tint smokes it: a dark glass, never a black box
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.45 * (1 - tn); g.drawImage(small, x0 * sc, y0 * sc, bw * sc, bh * sc, 0, 0, bw, bh);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    g.fillStyle = 'rgba(255,255,255,' + (0.03 + f * 0.035).toFixed(3) + ')'; g.fillRect(0, 0, bw, bh);
    g.fillStyle = 'rgba(8,9,11,' + (0.12 + tn * 0.62).toFixed(3) + ')'; g.fillRect(0, 0, bw, bh);
    if (o.noise > 0) { if (!grainTile) makeGrain(); if (!grainPat) grainPat = g.createPattern(grainTile, 'repeat'); g.globalAlpha = o.noise * 0.12; g.fillStyle = grainPat; g.fillRect(0, 0, bw, bh); g.globalAlpha = 1; }
    // soft edges
    g.globalCompositeOperation = 'destination-in'; g.drawImage(paneMask(W, H, d), x0, y0, bw, bh, 0, 0, bw, bh);
    g.globalCompositeOperation = 'source-over';
    ctx.drawImage(gcv, 0, 0, bw, bh, x0, y0, bw, bh);
  }

  // ---- marks: logos drawn in the field's own fine characters -----------------------------
  var MARKS = {}, marks = [], markCache = {};
  function scanMarks() {
    var els = document.querySelectorAll('[data-mark]'), c = M.c, next = [];
    for (var e = 0; e < els.length; e++) {
      var el = els[e], r = el.getBoundingClientRect(), kind = el.getAttribute('data-mark');
      if (!r.width || !MARKS[kind]) continue;
      var sc = c / 2, f0 = Math.floor(r.left / sc), g0 = Math.floor(r.top / sc), fw = Math.ceil(r.right / sc) - f0, fh = Math.ceil(r.bottom / sc) - g0;
      var arg = el.getAttribute('data-arg') || '';
      var key = [kind, arg.length > 64 ? arg.length + arg.slice(-32) : arg, Math.round(r.width), Math.round(r.height), (r.left - f0 * sc) | 0, (r.top - g0 * sc) | 0, c].join('|');
      var m = markCache[key];
      if (!m) {
        var S = 4, cv = document.createElement('canvas'); cv.width = fw * S; cv.height = fh * S;
        var g = cv.getContext('2d', { willReadFrequently: true }); g.sub = sc;
        g.setTransform(S / sc, 0, 0, S / sc, (r.left - f0 * sc) * S / sc, (r.top - g0 * sc) * S / sc);
        var ready = MARKS[kind](g, r.width, r.height, arg, function () { delete markCache[key]; });
        if (ready === false) continue;
        var px = g.getImageData(0, 0, cv.width, cv.height).data, ink = new Float32Array(fw * fh);
        for (var j = 0; j < fh; j++) for (var i = 0; i < fw; i++) {
          var acc = 0;
          for (var b = 0; b < S; b++) for (var a = 0; a < S; a++) { var o = ((j * S + b) * cv.width + i * S + a) * 4; acc += px[o + 3] / 255 * (px[o] * 0.3 + px[o + 1] * 0.59 + px[o + 2] * 0.11) / 255; }
          var v = acc / (S * S); ink[j * fw + i] = 1 - Math.pow(1 - v, 1.5);
        }
        m = markCache[key] = { ink: ink, fw: fw, fh: fh };
      }
      var prev = marks.find(function (x) { return x.el === el && x.key === key; });
      next.push({ el: el, key: key, f0: f0, g0: g0, m: m, t0: prev ? prev.t0 : performance.now() });
    }
    marks = next;
  }
  // plain (no glass): the field keeps clear of each part and thickens along its edge, like the
  // design system's AsciiField, instead of a box being painted over it
  function flowAround() {
    if (M.opt.glass || !panes.length) return;
    var sc = M.c / 2, ring = 2.2, gap = 1.5;
    for (var q = 0; q < panes.length; q++) {
      var p = panes[q], R = Math.min(10, (p[3] - p[1]) / 2, (p[2] - p[0]) / 2);
      var i0 = Math.floor(p[0] / sc - ring - 1), i1 = Math.ceil(p[2] / sc + ring + 1), j0 = Math.floor(p[1] / sc - ring - 1), j1 = Math.ceil(p[3] / sc + ring + 1);
      var cx = (p[0] + p[2]) / 2, cy = (p[1] + p[3]) / 2, hx = (p[2] - p[0]) / 2 - R, hy = (p[3] - p[1]) / 2 - R;
      for (var j = j0; j <= j1; j++) for (var i = i0; i <= i1; i++) {
        var x = (i + 0.5) * sc, y = (j + 0.5) * sc, dx = Math.max(Math.abs(x - cx) - hx, 0), dy = Math.max(Math.abs(y - cy) - hy, 0);
        var d = (Math.sqrt(dx * dx + dy * dy) - R) / sc; // in cells, negative inside
        if (d < gap) M.fput(i, j, 0, 0, 0, 0);
        else if (d < gap + ring) { var t = 1 - (d - gap) / ring; M.flift(i, j, 1 + 0.6 * t, 0.12 * t * t); }
      }
      // the coarse layer too: nothing of the field may sit on top of the text, with a clear margin round it
      var C = M.c, ci0 = Math.floor(p[0] / C) - 2, ci1 = Math.ceil(p[2] / C) + 2, cj0 = Math.floor(p[1] / C) - 2, cj1 = Math.ceil(p[3] / C) + 2;
      for (var cj = cj0; cj <= cj1; cj++) for (var ci = ci0; ci <= ci1; ci++) {
        var x2 = (ci + 0.5) * C, y2 = (cj + 0.5) * C, ex = Math.max(Math.abs(x2 - cx) - hx, 0), ey = Math.max(Math.abs(y2 - cy) - hy, 0);
        var d2 = (Math.sqrt(ex * ex + ey * ey) - R) / C;
        if (d2 < 0.5 + gap * sc / C) M.put(ci, cj, 0, 0, 0, 0);
      }
    }
  }
  M.mark = function (now) {
    flowAround();
    for (var q = 0; q < marks.length; q++) {
      var k = marks[q], m = k.m;
      for (var j = 0; j < m.fh; j++) for (var i = 0; i < m.fw; i++) {
        var ink = m.ink[j * m.fw + i];
        if ((now - k.t0) / 700 < hash(i + 7, j + 3)) continue;
        if (ink < 0.05) { M.fput(k.f0 + i, k.g0 + j, 0, 0, 0, 0); continue; }
        var v = ink * (0.86 + 0.14 * noise(i * 0.16, j * 0.16, M.t * 3)) * 1.05;
        M.fput(k.f0 + i, k.g0 + j, v, v, v);
      }
    }
  };

  // ---- the clock's grains: a digit that leaves breaks into characters --------------------
  var bits = [], bitCv = document.createElement('canvas'), bitG = bitCv.getContext('2d', { willReadFrequently: true });
  function dissolve(rect, text, font) {
    if (!running || reduced.matches || !rect || !rect.width) return false;
    var sc = M.c / 2, cw = Math.ceil(rect.width / sc), ch = Math.ceil(rect.height / sc), S = 4;
    bitCv.width = cw * S; bitCv.height = ch * S;
    bitG.clearRect(0, 0, bitCv.width, bitCv.height);
    bitG.fillStyle = '#fff'; bitG.textAlign = 'center'; bitG.textBaseline = 'alphabetic';
    bitG.font = font.replace(/[\d.]+px/, (parseFloat(font.match(/([\d.]+)px/)[1]) * S / sc) + 'px');
    var mm = bitG.measureText(text), asc = mm.fontBoundingBoxAscent || mm.actualBoundingBoxAscent, desc = mm.fontBoundingBoxDescent || mm.actualBoundingBoxDescent;
    bitG.fillText(text, bitCv.width / 2, bitCv.height / 2 + (asc - desc) / 2);
    var px = bitG.getImageData(0, 0, bitCv.width, bitCv.height).data, now = performance.now();
    for (var j = 0; j < ch; j++) for (var i = 0; i < cw; i++) {
      var acc = 0; for (var b2 = 0; b2 < S; b2++) for (var a2 = 0; a2 < S; a2++) acc += px[((j * S + b2) * bitCv.width + i * S + a2) * 4 + 3];
      var ink = acc / (S * S * 255); if (ink < 0.25) continue;
      var x = rect.left + i * sc, y = rect.top + j * sc;
      // grains fall away like sand: the top of the digit goes last, each with a little sideways drift
      bits.push({ x: x, y: y, vx: (Math.random() - 0.5) * 50, vy: -10 - Math.random() * 30, ink: ink, t0: now + (1 - j / ch) * 160 + Math.random() * 90, life: 520 + Math.random() * 380 });
    }
    if (bits.length > 6000) bits.splice(0, bits.length - 6000);
    return true;
  }
  var RAMP_I = [0, G['.'], G[':'], G['-'], G['='], G['+'], G['*'], G['#'], G['%'], G['@']];
  function drawBits(ctx, now, dt) {
    if (!bits.length) return;
    var d = M.dpr, sz = M.c / 2 * d, A = atlas(sz), T = A.height;
    for (var q = bits.length - 1; q >= 0; q--) {
      var b = bits[q], age = (now - b.t0) / b.life;
      if (age >= 1) { bits.splice(q, 1); continue; }
      if (age > 0) { b.vy += 520 * dt; b.x += b.vx * dt; b.y += b.vy * dt; }
      var a = Math.max(0, age), v = b.ink * (1 - a * a);
      if (v < 0.05) continue;
      ctx.globalAlpha = Math.min(1, v * 1.2);
      ctx.drawImage(A, RAMP_I[Math.min(9, 1 + ((v * 8.9) | 0))] * T, 0, T, T, b.x * d, b.y * d, sz, sz);
    }
    ctx.globalAlpha = 1;
  }

  M.glassGL = function () { var o = M.opt; return o.glass && panes.length ? { rects: panes, dpr: M.dpr, frost: o.frost, tint: o.tint == null ? 0.3 : sat(o.tint), noise: o.noise || 0 } : null; };
  M.extra = function (ctx, now, dt) { if (!M.gl) drawPanes(ctx); if (bits.length) { drawBits(ctx, now, dt); M.overlay = true; } };

  // ---- loop -------------------------------------------------------------------------
  function frameMain(now) {
    var dt = lastFrame ? Math.min(0.1, (now - lastFrame) / 1000) : 1 / 60; lastFrame = now;
    M.frame(now, running ? dt : 0);
  }
  function loop(now) {
    raf = requestAnimationFrame(loop);
    var cap = M.opt.cap || 60, budget = cap >= 60 ? 0 : 1000 / cap; // Full follows the display
    if (budget && now - last < budget - 1.5) return;
    last = now;
    var c0 = performance.now(); frameMain(now); fps.cost = performance.now() - c0;
    fps.n++; if (now - fps.t0 >= 1000) {
      fps.value = Math.round(fps.n * 1000 / (now - fps.t0)); fps.n = 0; fps.t0 = now;
      if (cap >= 60 && fps.value < 42 && !document.hidden) { if (++fps.slow === 3 && onSlow) onSlow(fps.value); } else fps.slow = 0;
    }
  }
  function play() {
    if (running || document.hidden) return;
    if (reduced.matches || M.opt.cap === 0) { M.ent = 1; lastFrame = 0; frameMain(performance.now()); return; }
    running = true; last = 0; lastFrame = 0; raf = requestAnimationFrame(loop);
  }
  function pause() { running = false; cancelAnimationFrame(raf); }

  addEventListener('pointermove', function (e) { M.px = e.clientX; M.py = e.clientY; M.ptarget = 1; }, { passive: true });
  document.addEventListener('pointerleave', function () { M.ptarget = 0; });
  addEventListener('blur', function () { M.ptarget = 0; });
  addEventListener('pointerdown', function (e) {
    if (e.target !== document.body && e.target !== document.documentElement && !(e.target.closest && e.target.closest('#root')) && e.target !== canvas && e.target !== glc) return;
    var onPage = e.target.closest && e.target.closest('[data-object], [data-hug], a, button, input, textarea, [role=dialog]');
    if (M.opt.ripple && !reduced.matches) M.pulse(e.clientX, e.clientY, 1);
    if (onPage || insidePlate(e.clientX, e.clientY) || !M.opt.press) return;
    M.press(e.clientX, e.clientY);
  }, { passive: true });
  addEventListener('resize', function () { M.resize(innerWidth, innerHeight); plateSig = ''; scanObjects(); if (!running) frameMain(performance.now()); });
  document.addEventListener('visibilitychange', function () { document.hidden ? pause() : play(); });
  setInterval(scanObjects, 150);

  // ---- previews: a small live field for each background, for the settings panel ------------
  var previews = [];
  function preview(cv, style, o) {
    var P = new Field(cv, false), r = cv.getBoundingClientRect(), alive = true, lastT = 0;
    Object.assign(P.opt, { cell: 6 }, o || {}, { style: style, pointer: false });
    if (o && o.page) {
      // the whole page, drawn at thumbnail size: same cells, same layout, just smaller
      var pw = Math.max(320, innerWidth), ph = Math.max(240, innerHeight), tw = Math.max(40, r.width || cv.width);
      P.opt.pdpr = tw / pw * Math.min(2, window.devicePixelRatio || 1);
      P.resize(pw, ph);
    } else P.resize(Math.max(40, r.width || cv.width), Math.max(30, r.height || cv.height));
    P.useScene(style);
    P.t = 40 + Math.random() * 20; // already under way
    P.ent = 1;
    try { var w0 = performance.now(); for (var wi = 0; wi < 36; wi++) P.frame(w0 + wi * 42, 1 / 24); } catch (_) {} // warm up: snow lands, curtains unfold
    var handle = { stop: function () { alive = false; previews = previews.filter(function (x) { return x !== handle; }); }, field: P, frame: function (now) {
      if (!alive) return;
      if (!cv.isConnected) { handle.stop(); return; }
      if (now - lastT < 1000 / (P.opt.page ? 15 : 24)) return;
      var dt = lastT ? Math.min(0.1, (now - lastT) / 1000) : 1 / 24; lastT = now;
      P.frame(now, reduced.matches ? 0 : dt);
    } };
    previews.push(handle);
    if (!pRaf) pRaf = requestAnimationFrame(pLoop);
    handle.frame(performance.now());
    return handle;
  }
  var pRaf = 0;
  function pLoop(now) { pRaf = previews.length ? requestAnimationFrame(pLoop) : 0; for (var i = 0; i < previews.length; i++) previews[i].frame(now); }

  window.Grain = {
    dissolve: dissolve,
    mount: function (parent) {
      (parent || document.body).prepend(canvas); if (M.gl) (parent || document.body).prepend(glc);
      M.useScene(M.opt.style);
      M.resize(innerWidth, innerHeight);
      if (document.fonts) document.fonts.ready.then(function () { atlases = {}; markCache = {}; plateSig = ''; scanObjects(); });
      scanObjects();
      play();
    },
    set: function (o) {
      var rebuild = o.cell != null && o.cell !== M.opt.cell;
      var restyle = o.style && o.style !== M.opt.style;
      var capped = o.cap != null && o.cap !== M.opt.cap;
      var redensity = o.density != null && o.density !== M.opt.density;
      var realign = o.align != null && o.align !== M.opt.align;
      var reclear = o.clear != null && o.clear !== M.opt.clear;
      for (var k in o) if (o[k] != null) M.opt[k] = o[k];
      M.opt.color = !!M.opt.color;
      if (!M.cols) return;
      if (restyle) { M.useScene(M.opt.style); if (rebuild) M.resize(innerWidth, innerHeight); else if (M.scene.resize) M.scene.resize(); if (!reduced.matches && M.opt.cap !== 0) M.intro(1); }
      else if (rebuild) M.resize(innerWidth, innerHeight);
      else if ((redensity || realign) && M.scene.resize) M.scene.resize();
      if (reclear) { plateSig = ''; scanObjects(); }
      if (capped) { pause(); play(); }
      if (!running) frameMain(performance.now());
    },
    pulse: function (x, y, s) { if (!reduced.matches) M.pulse(x, y, s); },
    intro: function (kind) { if (reduced.matches || M.opt.cap === 0) { M.ent = 1; return 0; } var ms = M.intro(kind === 'quick' ? 0.5 : 1); play(); return ms; },
    entering: function () { return M.ent < 1; },
    onSlow: function (f) { onSlow = f; },
    rescan: scanObjects,
    marks: MARKS,
    theme: function () {},
    styles: Object.keys(SCENES),
    preview: preview,
    fps: function () { return { fps: fps.value, ms: +(fps.cost || 0).toFixed(2) }; }
  };
})();
