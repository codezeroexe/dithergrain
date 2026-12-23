// WebGL renderer. The CPU fills two small textures, one texel per fine cell (light + coverage, and
// character), and a fragment shader stamps the characters from the atlases. Glass is cheap: the
// light texture itself (a few hundred pixels wide) is blurred, never the full-size picture, and
// each pane is drawn as its own small quad.
import { blurs } from './panes-look.js';
import { FULL, GLYPHS } from './glyphs.js';

const VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';

const FIELD = `precision highp float;
uniform sampler2D uCol,uMeta,uAC,uAF;uniform vec2 uRes,uFC;uniform float uCd,uFd,uTC,uTF;
const float N=${GLYPHS.length}.,FULLG=${FULL}.;
float glyph(sampler2D at,float g,vec2 l,float T){l=clamp(l,.5/T,1.-.5/T);return texture2D(at,vec2((g+l.x)/N,l.y)).a;}
void main(){
 vec2 p=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y);
 vec2 fc=floor(p/uFd),tuv=(fc+.5)/uFC;
 vec4 m=texture2D(uMeta,tuv);float g=floor(m.r*255.+.5);
 if(g<.5){gl_FragColor=vec4(0.,0.,0.,1.);return;}
 float a;
 if(m.b>.5)a=glyph(uAC,g,fract(p/uCd),uTC);else a=glyph(uAF,g,fract(p/uFd),uTF);
 a+=m.g*(1.-a);
 gl_FragColor=vec4(texture2D(uCol,tuv).rgb*a,1.);
}`;

// first pass: 4 x 4 cells of light, each weighed by how much of its cell is lit
const GATHER = `precision highp float;uniform sampler2D uCol;uniform vec2 uFC,uOut;
void main(){vec2 c=(vec2(gl_FragCoord.x,gl_FragCoord.y)/uOut)*uFC;vec3 s=vec3(0.);
 for(int j=0;j<4;j++)for(int i=0;i<4;i++){vec4 t=texture2D(uCol,(floor(c)+vec2(float(i)-1.5,float(j)-1.5)+.5)/uFC);s+=t.rgb*t.a;}
 gl_FragColor=vec4(s/16.,1.);}`;

const BLUR = `precision highp float;uniform sampler2D uSrc;uniform vec2 uOut,uStep;
void main(){vec2 uv=gl_FragCoord.xy/uOut;vec3 c=texture2D(uSrc,uv).rgb*.227;
 c+=(texture2D(uSrc,uv+uStep*1.385).rgb+texture2D(uSrc,uv-uStep*1.385).rgb)*.316;
 c+=(texture2D(uSrc,uv+uStep*3.231).rgb+texture2D(uSrc,uv-uStep*3.231).rgb)*.0702;
 gl_FragColor=vec4(c,1.);}`;

// a pane: frameless, tinted, its edge melting into the field; it arrives cell by cell in an
// ordered dither, like everything else on the page
const PANE = `precision highp float;uniform sampler2D uBlur,uMeta;uniform vec2 uRes,uFC;uniform vec4 uR;uniform float uRad,uFrost,uTint,uNoise,uOn,uCd;
float bayer2(vec2 a){a=floor(a);return fract(a.x*.5+a.y*a.y*.75);}
float bayer(vec2 a){return bayer2(a*.5)*.25+bayer2(a);}
void main(){vec2 p=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y);
 vec2 c=(uR.xy+uR.zw)*.5,h=(uR.zw-uR.xy)*.5;float rad=min(uRad,min(h.x,h.y));
 vec2 q=abs(p-c)-h+rad;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-rad;
 float m=clamp(.5-d,0.,1.); // a hard edge, smooth over one pixel only
 if(uOn<1.&&bayer(p/uCd)>=uOn)m=0.;
 if(m<=0.)discard;
 vec4 cell=texture2D(uMeta,(floor(p/uCd)+.5)/uFC);if(cell.a<.5&&cell.r>0.)discard;
 vec2 uv=vec2(p.x,p.y)/uRes;
 vec3 b=texture2D(uBlur,uv).rgb;
 b*=1.9-1.25*uTint;
 float l=max(b.r,max(b.g,b.b));b*=1./(1.+l*(1.6+5.*uTint)); // light under text stays dark enough to read it
 float veil=mix(.42+.4*uTint,1.,smoothstep(0.,.34,uFrost));
 vec3 g=b*smoothstep(0.,.34,uFrost)+vec3(.018,.019,.022)*(1.+uFrost);
 float n=fract(sin(dot(floor(p),vec2(12.9898,78.233)))*43758.5453)-.5;g+=n*uNoise*(.03+.17*uNoise);
 gl_FragColor=vec4(g,m*veil);}`;

export function createGLRenderer(canvas) {
  const look = { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' };
  // the second is a canvas the graphics chip's field already had, and gave up on
  const gl = canvas.getContext('webgl', look) || canvas.getContext('webgl2');
  if (!gl) return null;

  const shader = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const program = (frag, names) => {
    const p = gl.createProgram();
    gl.attachShader(p, shader(gl.VERTEX_SHADER, VERT));
    gl.attachShader(p, shader(gl.FRAGMENT_SHADER, frag));
    gl.bindAttribLocation(p, 0, 'a');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link failed');
    const u = {};
    names.split(' ').forEach((n) => (u[n] = gl.getUniformLocation(p, n)));
    return { p, u };
  };

  let P, buf, tCol, tMeta, atlasTex, targets, size, lost;

  function texture(filter) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  function setup() {
    P = {
      field: program(FIELD, 'uCol uMeta uAC uAF uRes uFC uCd uFd uTC uTF'),
      gather: program(GATHER, 'uCol uFC uOut'),
      blur: program(BLUR, 'uSrc uOut uStep'),
      pane: program(PANE, 'uBlur uMeta uRes uFC uR uRad uFrost uTint uNoise uOn uCd'),
    };
    buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    // a full-screen triangle, then room for one pane's quad
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3, 0, 0, 0, 0, 0, 0, 0, 0]), gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.disable(gl.DITHER);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    tCol = texture(gl.NEAREST);
    tMeta = texture(gl.NEAREST);
    atlasTex = new WeakMap();
    targets = [];
    size = '';
    lost = false;
  }

  function glyphTexture(a) {
    let t = atlasTex.get(a);
    if (!t) {
      t = texture(gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, a);
      atlasTex.set(a, t);
    }
    return t;
  }

  function target(i, w, h) {
    let t = targets[i];
    if (t && t.w === w && t.h === h) return t;
    if (!t) t = targets[i] = { t: texture(gl.LINEAR), f: gl.createFramebuffer() };
    t.w = w;
    t.h = h;
    gl.bindTexture(gl.TEXTURE_2D, t.t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.t, 0);
    return t;
  }

  const bind = (unit, t) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
  };
  const full = () => gl.drawArrays(gl.TRIANGLES, 0, 3);

  // blurs the light into a small picture; more frost, wider blur
  function frost(fc, fr, amount) {
    const w = Math.max(8, Math.round(fc / 2));
    const h = Math.max(8, Math.round(fr / 2));
    const A = target(0, w, h);
    const B = target(1, w, h);
    gl.viewport(0, 0, w, h);
    gl.useProgram(P.gather.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, A.f);
    bind(0, tCol);
    gl.uniform1i(P.gather.u.uCol, 0);
    gl.uniform2f(P.gather.u.uFC, fc, fr);
    gl.uniform2f(P.gather.u.uOut, w, h);
    full();
    gl.useProgram(P.blur.p);
    gl.uniform1i(P.blur.u.uSrc, 0);
    gl.uniform2f(P.blur.u.uOut, w, h);
    for (const r of blurs(amount)) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, B.f);
      bind(0, A.t);
      gl.uniform2f(P.blur.u.uStep, r / w, 0);
      full();
      gl.bindFramebuffer(gl.FRAMEBUFFER, A.f);
      bind(0, B.t);
      gl.uniform2f(P.blur.u.uStep, 0, r / h);
      full();
    }
    return A;
  }

  const quad = new Float32Array(8);

  setup();
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    lost = true;
  });
  canvas.addEventListener('webglcontextrestored', setup);

  return {
    kind: 'webgl',
    // f: { w, h, fc, fr, light, meta, coarse, fine, cd, fd }; glass: { panes, dpr, frost, tint, noise } or null
    draw(f, glass) {
      if (lost) return;
      if (canvas.width !== f.w || canvas.height !== f.h) {
        canvas.width = f.w;
        canvas.height = f.h;
      }
      const fresh = size !== `${f.fc}x${f.fr}`;
      size = `${f.fc}x${f.fr}`;
      const upload = (unit, t, data) => {
        bind(unit, t);
        if (fresh) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, f.fc, f.fr, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
        else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, f.fc, f.fr, gl.RGBA, gl.UNSIGNED_BYTE, data);
      };
      // first: making one takes over whichever texture unit is in use
      const coarse = glyphTexture(f.coarse);
      const fine = glyphTexture(f.fine);
      gl.disable(gl.BLEND);
      upload(1, tMeta, f.meta);
      upload(0, tCol, f.light);
      const panes = glass && glass.panes.length ? glass.panes : null;
      const soft = panes ? frost(f.fc, f.fr, glass.frost) : null;

      const u = P.field.u;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, f.w, f.h);
      gl.useProgram(P.field.p);
      bind(0, tCol);
      bind(1, tMeta);
      bind(2, coarse);
      bind(3, fine);
      gl.uniform1i(u.uCol, 0);
      gl.uniform1i(u.uMeta, 1);
      gl.uniform1i(u.uAC, 2);
      gl.uniform1i(u.uAF, 3);
      gl.uniform2f(u.uRes, f.w, f.h);
      gl.uniform2f(u.uFC, f.fc, f.fr);
      gl.uniform1f(u.uCd, f.cd);
      gl.uniform1f(u.uFd, f.fd);
      gl.uniform1f(u.uTC, f.coarse.height);
      gl.uniform1f(u.uTF, f.fine.height);
      full();
      if (!panes) return;

      const g = P.pane.u;
      const d = glass.dpr;
      gl.enable(gl.BLEND);
      gl.useProgram(P.pane.p);
      bind(0, soft.t);
      gl.uniform1i(g.uBlur, 0);
      gl.uniform1i(g.uMeta, 1);
      gl.uniform2f(g.uFC, f.fc, f.fr);
      gl.uniform2f(g.uRes, f.w, f.h);
      gl.uniform1f(g.uRad, glass.radius * d);
      gl.uniform1f(g.uFrost, glass.frost);
      gl.uniform1f(g.uTint, glass.tint);
      gl.uniform1f(g.uNoise, glass.noise);
      gl.uniform1f(g.uCd, f.fd);
      for (const p of panes) {
        const x0 = p.x0 * d;
        const y0 = p.y0 * d;
        const x1 = p.x1 * d;
        const y1 = p.y1 * d;
        const e = 4 * d;
        const l = ((x0 - e) / f.w) * 2 - 1;
        const r = ((x1 + e) / f.w) * 2 - 1;
        const t = 1 - ((y0 - e) / f.h) * 2;
        const b = 1 - ((y1 + e) / f.h) * 2;
        quad.set([l, b, r, b, l, t, r, t]);
        gl.bufferSubData(gl.ARRAY_BUFFER, 24, quad);
        gl.uniform4f(g.uR, x0, y0, x1, y1);
        gl.uniform1f(g.uOn, p.on);
        gl.drawArrays(gl.TRIANGLE_STRIP, 3, 4);
      }
    },
  };
}
