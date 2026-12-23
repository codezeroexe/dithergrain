// Parts of the Dithergrain design system used here, as an ES module (from its 3.1 bundle).
import * as R0 from 'react';
var ReactNS = { ...R0, default: R0 };
var l = ReactNS;
var y = ReactNS;
var at = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
var ot = (t) => Math.max(0, Math.min(1, t));
var St = (t) => {
  let n = Math.sin(t * 127.1) * 43758.5453;
  return n - Math.floor(n);
};
var qn = '.:-=+*#%';
var Le = '01<>/+*=:';
var Kt = /* @__PURE__ */ new Set();
var ce = /* @__PURE__ */ new Set();
var fe = 0;
var He = (t) => {
  for (let n of Kt) n.step(t) || Kt.delete(n);
  fe = Kt.size ? requestAnimationFrame(He) : 0;
};
var $t = (t) => {
  (Kt.add(t), fe || (fe = requestAnimationFrame(He)));
};
var Zt = /* @__PURE__ */ new Map();
var je = (t, n, o) => {
  let r = t + n + o,
    e = Zt.get(r);
  if (e) return e;
  let i = qn + Le,
    s = Math.ceil(t * o);
  ((e = document.createElement('canvas')), (e.width = s * i.length), (e.height = s));
  let a = e.getContext('2d');
  return (
    (a.fillStyle = n),
    (a.font = `600 ${t * o}px "Geist Mono",monospace`),
    (a.textAlign = 'center'),
    (a.textBaseline = 'middle'),
    [...i].forEach((c, u) => a.fillText(c, (u + 0.5) * s, s / 2)),
    (e.w = s),
    Zt.size > 60 && Zt.clear(),
    Zt.set(r, e),
    e
  );
};
var yt = (t, n, o, r, e = 0) => {
  e = Math.min(e, o / 2, r / 2);
  let i = (s, a) => {
    if (s < t || s > t + o || a < n || a > n + r) return 0;
    let c = Math.max(t + e - s, s - t - o + e, 0),
      u = Math.max(n + e - a, a - n - r + e, 0);
    return c * c + u * u <= e * e + 0.5 ? 1 : 0;
  };
  return ((i.path = (s) => s.roundRect(t, n, o, r, e)), i);
};
var wt = class {
  constructor(n, { u: o = 4, pad: r = 0, cls: e = '', dot: i = 'square' } = {}) {
    ((this.host = n),
      (this.dot = i),
      (this.u = o),
      (this.pad = r),
      (this.c = document.createElement('canvas')),
      (this.c.className = 'fx ' + e),
      this.c.setAttribute('aria-hidden', 'true'),
      (this.c.style.inset = -r + 'px'),
      n.prepend(this.c),
      (this.rings = []),
      (this.bits = []),
      (this.mask = () => 0),
      (this.soft = 0),
      ce.add(this),
      this.size(),
      (this.ro = new ResizeObserver(() => {
        this.size() && (this.on && this.on(), this.set(this.mask, this.final));
      })),
      this.ro.observe(n));
  }
  kill() {
    (ce.delete(this), Kt.delete(this), this.ro.disconnect(), this.c.remove());
  }
  size() {
    let n = this.host.offsetWidth + this.pad * 2,
      o = this.host.offsetHeight + this.pad * 2;
    if (n === this.w && o === this.h) return false;
    ((this.w = n),
      (this.h = o),
      (this.d = Math.min(2, devicePixelRatio || 1)),
      (this.c.width = n * this.d),
      (this.c.height = o * this.d),
      (this.c.style.width = n + 'px'),
      (this.c.style.height = o + 'px'),
      (this.C = Math.ceil(n / this.u)),
      (this.R = Math.ceil(o / this.u)));
    let r = this.C * this.R;
    return (
      (this.a = new Float32Array(r)),
      (this.from = new Float32Array(r)),
      (this.to = new Float32Array(r)),
      (this.at = new Float64Array(r)),
      true
    );
  }
  each(n) {
    let { C: o, R: r, u: e, pad: i } = this;
    for (let s = 0, a = 0; s < r; s++) for (let c = 0; c < o; c++, a++) n(a, (c + 0.5) * e - i, (s + 0.5) * e - i);
  }
  set(n, o) {
    ((this.mask = n),
      (this.final = o),
      this.each((r, e, i) => {
        ((this.a[r] = this.from[r] = this.to[r] = n(e, i)), (this.at[r] = 0));
      }),
      $t(this));
  }
  go(n, { delay: o = () => 0, ms: r = 130, jit: e = 70, final: i } = {}) {
    if (at()) return this.set(n, i);
    (this.size(), (this.mask = n), (this.final = i), (this.ms = r));
    let s = performance.now();
    (this.each((a, c, u) => {
      let d = n(c, u);
      d !== this.to[a] && ((this.from[a] = this.a[a]), (this.to[a] = d), (this.at[a] = s + o(c, u, d > 0) + St(a) * e));
    }),
      $t(this));
  }
  ring(n, o, { speed: r = 0.42, w: e = 14, life: i = 480, k: s = 1 } = {}) {
    at() || (this.rings.push({ x: n, y: o, speed: r, w: e, life: i, k: s, t0: performance.now() }), $t(this));
  }
  near(n, o) {
    at() || ((this.p = [n, o]), (this.hot = performance.now()), $t(this));
  }
  bit(n) {
    at() ||
      (this.bits.push({ t0: performance.now() + (n.wait || 0), ms: 360, n: (Math.random() * 9) | 0, ...n }), $t(this));
  }
  carry(n, o, r = 22, e = 0) {
    for (let i = 0; i < r; i++)
      this.bit({
        x: n.x + Math.random() * n.w,
        y: n.y + Math.random() * n.h,
        x1: o.x + Math.random() * o.w,
        y1: o.y + Math.random() * o.h,
        wait: e + Math.random() * 150,
        ms: 190 + Math.random() * 170,
      });
  }
  burst(n, o, r = 12, e = 26, i = 0) {
    for (let s = 0; s < r; s++) {
      let a = Math.random() * 6.28,
        c = e * (0.4 + Math.random() * 0.6);
      this.bit({
        x: n,
        y: o,
        x1: n + Math.cos(a) * c,
        y1: o + Math.sin(a) * c,
        g: i,
        ms: 240 + Math.random() * 260,
        out: 1,
      });
    }
  }
  step(n) {
    let { c: o, C: r, R: e, u: i, d: s, pad: a, a: c, from: u, to: d, at: f } = this,
      p = o.getContext('2d'),
      m = getComputedStyle(o).color,
      h = i * 2 + 2,
      v = je(h, m, s),
      x = performance.now(),
      w = this.ms || 130,
      M = false,
      A = this.p ? ot(1 - (x - this.hot) / 320) : 0;
    (A > 0 ? (M = true) : (this.p = null),
      (this.rings = this.rings.filter((N) => x - N.t0 < N.life)),
      (this.bits = this.bits.filter((N) => x - N.t0 < N.ms)),
      (this.rings.length || this.bits.length) && (M = true));
    for (let N = 0; N < c.length; N++) {
      let q = f[N] ? ot((x - f[N]) / w) : 1;
      ((c[N] = u[N] + (d[N] - u[N]) * q), q < 1 ? (M = true) : (u[N] = d[N]));
    }
    if ((p.setTransform(s, 0, 0, s, 0, 0), p.clearRect(0, 0, this.w, this.h), (p.fillStyle = m), !M && this.final))
      return (p.translate(a, a), p.beginPath(), this.final(p), p.fill('evenodd'), false);
    let k = (x / 70) | 0,
      P = (N, q, b, g) => {
        ((p.globalAlpha = g), p.drawImage(v, N * v.w, 0, v.w, v.w, q - h / 2, b - h / 2, h, h), (p.globalAlpha = 1));
      },
      F = this.rings.length || A;
    for (let N = 0, q = 0; N < e; N++) {
      let b = -1;
      for (let g = 0; g <= r; g++) {
        let C = 0;
        if (g < r) {
          if (((C = c[q]), F)) {
            let L = (g + 0.5) * i - a,
              S = (N + 0.5) * i - a,
              E = 0;
            if (A) {
              let D = Math.hypot(L - this.p[0], S - this.p[1]);
              E = Math.max(E, ot(1 - D / 24) * 0.8 * A);
            }
            for (let D of this.rings) {
              let $ = Math.abs(Math.hypot(L - D.x, S - D.y) - (x - D.t0) * D.speed);
              E = Math.max(E, ot(1 - $ / D.w) * D.k * ot(1.6 * (1 - (x - D.t0) / D.life)));
            }
            E > 0.05 && (C = C > 0.5 ? C - E * 0.9 : !this.inside || this.inside(L, S) ? Math.max(C, E * 0.5) : C);
          }
          q++;
        }
        if (C > 0.93) {
          b < 0 && (b = g);
          continue;
        }
        if ((b >= 0 && (p.fillRect(b * i, N * i, (g - b) * i, i), (b = -1)), !(C < 0.05)))
          if (C > (this.dot === 'square' ? 0.62 : 0.2)) {
            let L = i * (0.35 + C * 0.6),
              S = (g + 0.5) * i,
              E = (N + 0.5) * i;
            if (this.dot === 'square') p.fillRect(S - L / 2, E - L / 2, L, L);
            else if (this.dot === 'line') p.fillRect(g * i, E - (i * C) / 2, i + 0.5, i * C);
            else {
              if ((p.beginPath(), this.dot === 'circle')) p.arc(S, E, i * C * 0.56, 0, 6.3);
              else {
                let D = i * C;
                (p.moveTo(S - D / 2, E + D / 2), p.lineTo(S + D / 2, E + D / 2), p.lineTo(S - D / 2, E - D / 2));
              }
              p.fill();
            }
          } else
            !(g & 1) &&
              !(N & 1) &&
              P(
                St(g * 7 + N * 31 + k) < 0.3 ? 8 + ((St(g + N * 9 + k) * 9) | 0) : Math.min(7, (C * 13) | 0),
                (g + 1) * i,
                (N + 1) * i,
                0.35 + C,
              );
      }
    }
    for (let N of this.bits) {
      let q = (x - N.t0) / N.ms;
      if (q < 0) continue;
      let b = N.out ? 1 - (1 - q) ** 2 : q * q * (3 - 2 * q);
      P(
        8 + ((N.n + k) % 9),
        N.x + (N.x1 - N.x) * b + a,
        N.y + (N.y1 - N.y) * b + (N.g || 0) * q * q + a,
        N.out ? 1 - q * q : 1,
      );
    }
    return M;
  }
};
var We = () => ce.forEach($t);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', We);
new MutationObserver(We).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
var H = ReactNS;
var G = ReactNS;
var ze = ReactNS;
var Ct = (0, ze.createContext)(false);
var rt = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
var Q = (t) => {
  let n = Math.sin(t * 127.1 + 311.7) * 43758.5453;
  return n - Math.floor(n);
};
var Dn = '01+-*:';
function Pn({ d: t, up: n, i: o }) {
  let r = (0, G.useContext)(Ct),
    e = (0, G.useRef)(true),
    i = (0, G.useRef)(null),
    s = (0, G.useRef)(null),
    a = (0, G.useRef)(null),
    c = (0, G.useRef)({ pos: 0, to: 0, id: 0 }),
    u = () => {
      let d = c.current.pos,
        f = Math.floor(d),
        p = d - f,
        m = (h) => ((h % 10) + 10) % 10;
      s.current &&
        ((s.current.textContent = m(f)),
        (a.current.textContent = m(f + 1)),
        (s.current.style.transform = `translateY(${-p * 100}%)`),
        (a.current.style.transform = `translateY(${(1 - p) * 100}%)`));
    };
  return (
    (0, G.useLayoutEffect)(() => {
      let d = c.current,
        f = ((d.to % 10) + 10) % 10;
      if ((f !== t && (d.to += n ? (t - f + 10) % 10 : -((f - t + 10) % 10)), rt() || (r && e.current))) {
        ((e.current = false), (d.pos = d.to), u());
        return;
      }
      ((e.current = false), cancelAnimationFrame(d.id));
      let p = 0,
        m = (h) => {
          let v = p ? Math.min(40, h - p) : 16;
          p = h;
          let x = d.to - d.pos,
            w = x * (1 - Math.exp(-v / (95 + o * 28)));
          if (((d.pos += w), Math.abs(d.to - d.pos) < 4e-3)) {
            ((d.pos = d.to), i.current && (i.current.style.filter = ''), u());
            return;
          }
          (i.current &&
            (i.current.style.filter = Math.abs(w) > 0.05 ? `blur(${Math.min(2.4, Math.abs(w) * 5)}px)` : ''),
            u(),
            (d.id = requestAnimationFrame(m)));
        };
      return (u(), (d.id = requestAnimationFrame(m)), () => cancelAnimationFrame(d.id));
    }, [t]),
    G.default.createElement(
      'span',
      { ref: i, className: 'o-dg' },
      G.default.createElement('span', null, '0'),
      G.default.createElement('b', { ref: s }),
      G.default.createElement('b', { ref: a }),
    )
  );
}
function vt({ value: t, text: n, wait: o }) {
  let r = o ? String(n ?? t).replace(/\d/g, '0') : String(n ?? t),
    e = parseFloat(r.replace(/[^\d.-]/g, '')) || 0,
    i = (0, G.useRef)(0),
    s = e >= i.current;
  (0, G.useEffect)(() => {
    i.current = e;
  }, [e]);
  let a = [...r];
  return G.default.createElement(
    'span',
    { className: 'o-roll' },
    G.default.createElement('span', { className: 'o-sr' }, String(n ?? t)),
    G.default.createElement(
      'span',
      { 'aria-hidden': 'true' },
      a.map((c, u) => {
        let d = a.length - u;
        return /\d/.test(c)
          ? G.default.createElement(Pn, { key: 'd' + d, d: +c, up: s, i: u })
          : G.default.createElement('span', { key: 'c' + d + c, className: 'o-roll-c' }, c);
      }),
    ),
  );
}
function xt({ text: t, ms: n = 420 }) {
  let o = (0, G.useRef)(null),
    r = (0, G.useRef)(t);
  (0, G.useEffect)(() => {
    if (r.current === t) return;
    if (((r.current = t), rt())) {
      o.current.textContent = t;
      return;
    }
    let i,
      s,
      a = (c) => {
        s ??= c;
        let u = (c - s) / n;
        if (o.current) {
          if (u >= 1) {
            o.current.textContent = t;
            return;
          }
          ((o.current.textContent = [...t]
            .map((d, f) =>
              d === ' ' || u > (f + 1) / (t.length + 2) + 0.12 ? d : Dn[(Q(f * 9 + ((c / 55) | 0)) * 6) | 0],
            )
            .join('')),
            (i = requestAnimationFrame(a)));
        }
      };
    return (
      (i = requestAnimationFrame(a)),
      () => {
        (cancelAnimationFrame(i), o.current && (o.current.textContent = t));
      }
    );
  }, [t]);
  let e = (0, G.useRef)(t);
  return G.default.createElement(
    'span',
    { className: 'o-scr' },
    G.default.createElement('span', { className: 'o-sr' }, t),
    G.default.createElement('span', { ref: o, 'aria-hidden': 'true' }, e.current),
  );
}
function Dt({ on: t, dep: n }) {
  let o = (0, G.useRef)(null),
    r = (0, G.useRef)(true),
    e = () => {
      let i = o.current,
        s = i && i.parentElement,
        a = s && s.querySelector(t);
      if (!i) return;
      if (!a) {
        ((i.style.opacity = 0), (r.current = true));
        return;
      }
      let c = 0,
        u = 0,
        d = a;
      for (; d && d !== s;) ((c += d.offsetLeft), (u += d.offsetTop), (d = d.offsetParent));
      (r.current && (i.style.transition = 'none'),
        Object.assign(i.style, {
          opacity: 1,
          width: a.offsetWidth + 'px',
          height: a.offsetHeight + 'px',
          transform: `translate(${c}px,${u}px)`,
          borderRadius: getComputedStyle(a).borderRadius,
        }),
        r.current && (i.offsetWidth, (i.style.transition = ''), (r.current = false)));
    };
  return (
    (0, G.useLayoutEffect)(e, [n]),
    (0, G.useEffect)(() => {
      let i = new ResizeObserver(() => {
        ((r.current = true), e());
      });
      return (
        i.observe(o.current.parentElement),
        document.fonts.ready.then(() => {
          ((r.current = true), e());
        }),
        () => i.disconnect()
      );
    }, []),
    G.default.createElement('span', { ref: o, 'aria-hidden': 'true', className: 'o-glide' })
  );
}
var zt = '.:-=+*#%@';
var Mt = '01+-*:=/<>';
var ut = (t, n = 0, o = 1) => (t < n ? n : t > o ? o : t);
var Gt = (t) => zt[Math.min(zt.length - 1, (t * zt.length) | 0)];
var Ut = /* @__PURE__ */ new Map();
function Lt(t, n, o) {
  let r = t + n + o;
  if (Ut.has(r)) return Ut.get(r);
  Ut.size > 24 && Ut.clear();
  let e = [...new Set(zt + Mt + '|[]')],
    i = Math.ceil(t * 1.1),
    s = Math.ceil(t * 1.4),
    a = document.createElement('canvas');
  ((a.width = i * o * e.length), (a.height = s * o));
  let c = a.getContext('2d');
  (c.scale(o, o),
    (c.font = `600 ${t}px "Geist Mono",monospace`),
    (c.textAlign = 'center'),
    (c.textBaseline = 'middle'),
    (c.fillStyle = n));
  let u = {};
  e.forEach((f, p) => {
    ((u[f] = p), c.fillText(f, p * i + i / 2, s / 2));
  });
  let d = (f, p, m, h) => {
    let v = u[p];
    v != null && f.drawImage(a, v * i * o, 0, i * o, s * o, m - i / 2, h - s / 2, i, s);
  };
  return (Ut.set(r, d), d);
}
var me = (t) => {
  let n = t.match(/[\d.]+/g);
  return !!n && !(n.length > 3 && +n[3] < 0.5) && t !== 'transparent';
};
var de = /* @__PURE__ */ new Map();
var Ot;
var Vt = (t) => {
  if (de.has(t)) return de.get(t);
  ((Ot =
    Ot ||
    Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', {
      willReadFrequently: true,
    })),
    Ot.clearRect(0, 0, 1, 1),
    (Ot.fillStyle = t),
    Ot.fillRect(0, 0, 1, 1));
  let n = Ot.getImageData(0, 0, 1, 1).data,
    o = (n[0] * 0.3 + n[1] * 0.59 + n[2] * 0.11) / 255;
  return (de.set(t, o), o);
};
var ye = (t) => {
  let n = t.backgroundImage;
  if (n.startsWith('linear-gradient') && /^100% 100%/.test(t.backgroundSize)) {
    let o = n.match(/(rgba?|oklch|oklab|color)\([^)]*\)/);
    if (o && me(o[0])) return o[0];
  }
  return me(t.backgroundColor) ? t.backgroundColor : null;
};
var In = (t) => {
  for (; t;) {
    let n = ye(getComputedStyle(t));
    if (n) return n;
    t = t.parentElement;
  }
  return 'rgba(0,0,0,0)';
};
function Ye(t, n, o) {
  let r = new Float32Array(n * o).fill(-1),
    e = [];
  for (let s = 0; s < n * o; s++) {
    let a = s % n,
      c = (s / n) | 0;
    t[s] > 0.12 &&
      (a === 0 ||
        c === 0 ||
        a === n - 1 ||
        c === o - 1 ||
        t[s - 1] <= 0.12 ||
        t[s + 1] <= 0.12 ||
        t[s - n] <= 0.12 ||
        t[s + n] <= 0.12) &&
      ((r[s] = 0), e.push(s));
  }
  let i = 1;
  for (let s = 0; s < e.length; s++) {
    let a = e[s],
      c = a % n;
    for (let u of [c ? a - 1 : -1, c < n - 1 ? a + 1 : -1, a - n, a + n])
      u >= 0 && u < n * o && r[u] < 0 && t[u] > 0.12 && ((r[u] = r[a] + 1), (i = Math.max(i, r[u])), e.push(u));
  }
  for (let s = 0; s < r.length; s++) r[s] = r[s] < 0 ? 0 : r[s] / i;
  return r;
}
function Bn(t, n, o, r) {
  let e = [],
    i = [],
    s = Vt(r),
    a = t.offsetWidth,
    c = t.offsetHeight,
    u = (b) => ({ x: b.left - n, y: b.top - o, w: b.width, h: b.height }),
    d = (b) => {
      for (; b && b !== t;) {
        let g = ye(getComputedStyle(b));
        if (g) return [g, b];
        b = b.parentElement;
      }
      return [r, null];
    },
    f = /* @__PURE__ */ new Map(),
    p = (b) => {
      if (!b || b === t || !t.contains(b)) return null;
      if (f.has(b)) return f.get(b);
      let g = p(b.parentElement),
        C = getComputedStyle(b),
        L = g;
      if (C.overflowX !== 'visible' || C.overflowY !== 'visible') {
        let S = u(b.getBoundingClientRect());
        L = g
          ? { x: Math.max(g.x, S.x), y: Math.max(g.y, S.y), r: Math.min(g.r, S.x + S.w), b: Math.min(g.b, S.y + S.h) }
          : { x: S.x, y: S.y, r: S.x + S.w, b: S.y + S.h };
      }
      return (f.set(b, L), L);
    },
    m = (b, g, C) => !b || (g >= b.x - 1 && g <= b.r + 1 && C >= b.y - 1 && C <= b.b + 1),
    h = (b, g, C, L, S) => {
      let E = Math.max(1, Math.ceil(g.w / C - 0.05)),
        D = Math.max(1, Math.ceil(g.h / C - 0.05)),
        $ = new Float32Array(E * D);
      (L($, E, D), e.push({ type: b, ...g, u: C, C: E, R: D, v: $, dep: Ye($, E, D), ...S }));
    },
    v = (b, g, C) => (L, S, E) => {
      for (let D = 0; D < E; D++)
        for (let $ = 0; $ < S; $++) {
          let B = Math.min(b.w, ($ + 0.5) * g),
            T = Math.min(b.h, (D + 0.5) * g),
            I = Math.max(C - B, B - (b.w - C), 0),
            X = Math.max(C - T, T - (b.h - C), 0);
          L[D * S + $] = I * I + X * X <= C * C + 1 ? 1 : 0.01;
        }
    },
    x = (b, g, C) => {
      if (!b.length) return;
      let L = parseFloat(g.fontSize),
        [S, E] = d(C),
        D = C.closest && C.closest('.d-x') ? getComputedStyle(t).color : g.color,
        $ = `${g.fontStyle} ${g.fontWeight} ${L}px ${g.fontFamily}`;
      if (L > 34) {
        let B = Math.max(4, Math.round(L / 15));
        b.forEach((T, I) =>
          h(
            'big',
            T,
            B,
            (X, Y, O) => {
              let z = document.createElement('canvas');
              ((z.width = Y * 4), (z.height = O * 4));
              let W = z.getContext('2d', { willReadFrequently: true });
              (W.scale(4 / B, 4 / B), (W.font = $), 'letterSpacing' in W && (W.fontKerning = 'none'));
              let V = W.measureText(T.ch),
                U = V.fontBoundingBoxAscent,
                et = V.fontBoundingBoxDescent;
              W.fillText(T.ch, 0, U + (T.h - U - et) / 2);
              let K = W.getImageData(0, 0, Y * 4, O * 4).data;
              for (let tt = 0; tt < O * 4; tt++)
                for (let nt = 0; nt < Y * 4; nt++)
                  X[((tt / 4) | 0) * Y + ((nt / 4) | 0)] += K[(tt * Y * 4 + nt) * 4 + 3] / 255 / 4 / 4;
            },
            { color: D, bg: S, holder: E, seq: I / b.length },
          ),
        );
      } else
        e.push({ type: 'text', chars: b, color: D, bg: S, holder: E, fs: L, y: b[0].y, x: b[0].x, h: b[0].h, w: 1 });
    },
    w = (b, g, C) => {
      let L = b.tagName === 'SELECT' ? (b.selectedOptions[0] || {}).text || '' : b.value || b.placeholder || '',
        S = b.tagName === 'TEXTAREA';
      if (!L) return;
      let E = document.createElement('canvas').getContext('2d');
      E.font = `${g.fontStyle} ${g.fontWeight} ${g.fontSize} ${g.fontFamily}`;
      let D = C.x + parseFloat(g.paddingLeft),
        $ = C.w - parseFloat(g.paddingLeft) - parseFloat(g.paddingRight),
        B = parseFloat(g.lineHeight) || parseFloat(g.fontSize) * 1.4,
        T = [],
        I = 0,
        X = S ? C.y + parseFloat(g.paddingTop) : C.y + (C.h - B) / 2,
        Y = (O) => {
          for (let _ of O) {
            let z = E.measureText(_).width;
            (_.trim() && I + z <= $ + 2 && X + B <= C.y + C.h + 2 && T.push({ ch: _, x: D + I, y: X, w: z, h: B }),
              (I += z));
          }
        };
      (S
        ? L.split(/(\s+)/).forEach((O) => {
            (O.trim() && I + E.measureText(O).width > $ && ((I = 0), (X += B)),
              O.includes(`
`)
                ? ((I = 0), (X += B))
                : Y(O));
          })
        : Y(L),
        x(
          T,
          b.value
            ? g
            : {
                fontSize: g.fontSize,
                fontStyle: g.fontStyle,
                fontWeight: g.fontWeight,
                fontFamily: g.fontFamily,
                color: getComputedStyle(b, '::placeholder').color || g.color,
              },
          b,
        ));
    },
    M = (b) => {
      if (b.nodeType === 3) return 1;
      if ((b.dataset && b.dataset.skip) || b.matches('.o-sr,option,script,style')) return 2;
      if (b.matches('.o-dg *')) return 1;
      let g = getComputedStyle(b);
      return g.display === 'none' ||
        (g.opacity === '0' && b.type !== 'range') ||
        /circle|inset\([^)]*100%/.test(g.clipPath)
        ? 2
        : 1;
    },
    A = document.createTreeWalker(t, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, (b) => M(b)),
    k;
  for (; (k = A.nextNode());) {
    if (k.nodeType === 3) {
      let T = k.parentElement;
      if (!k.data.trim()) continue;
      let I = T.closest('.o-dg');
      if (I && T !== I.children[1]) continue;
      let X = getComputedStyle(T);
      if (!I && X.visibility === 'hidden') continue;
      let Y = document.createRange(),
        O = [],
        _ = [],
        z = p(T);
      for (let W = 0; W < k.data.length; W++) {
        if (!k.data[W].trim()) continue;
        (Y.setStart(k, W), Y.setEnd(k, W + 1));
        let V = Y.getBoundingClientRect();
        if (V.width < 0.5) continue;
        let U = u(V);
        if (m(z, U.x + U.w / 2, U.y + U.h / 2)) O.push({ ch: k.data[W], ...U });
        else if (z && U.x < z.r && U.x + U.w > z.x && U.y < z.b && U.y + U.h > z.y) {
          let et = Math.max(U.y, z.y),
            K = Math.max(U.x, z.x);
          _.push({ ch: ' ', x: K, y: et, w: Math.min(U.x + U.w, z.r) - K, h: Math.min(U.y + U.h, z.b) - et });
        }
      }
      (x(O, X, T),
        _.length &&
          e.push({
            type: 'text',
            chars: _,
            mute: 1,
            color: X.color,
            bg: d(T)[0],
            fs: 12,
            y: _[0].y,
            x: _[0].x,
            h: 1,
            w: 1,
          }));
      continue;
    }
    if (k.closest('.o-dg')) continue;
    let b = k.getBoundingClientRect();
    if (b.width < 1.5 && b.height < 1.5) continue;
    let g = u(b),
      C = getComputedStyle(k),
      L = p(k.parentElement);
    if (
      C.visibility === 'hidden' ||
      !b.width ||
      !b.height ||
      (L && (g.x > L.r || g.x + g.w < L.x || g.y > L.b || g.y + g.h < L.y))
    )
      continue;
    let S = d(k.parentElement)[0];
    if (k.tagName === 'CANVAS' || k.tagName === 'IMG' || k.tagName === 'VIDEO') {
      let T = +k.dataset.cell || 8;
      h(
        'pic',
        g,
        T,
        (I, X, Y) => {
          let O = document.createElement('canvas');
          ((O.width = X), (O.height = Y));
          let _ = O.getContext('2d', { willReadFrequently: true });
          _.imageSmoothingQuality = 'high';
          try {
            _.drawImage(k, 0, 0, X, Y);
            let z = _.getImageData(0, 0, X, Y).data,
              W = k.tagName !== 'CANVAS';
            for (let V = 0; V < X * Y; V++)
              I[V] = W ? (z[V * 4] + z[V * 4 + 1] + z[V * 4 + 2]) / 765 : Math.min(1, z[V * 4 + 3] / 200);
          } catch {
            I.fill(0.6);
          }
        },
        { color: C.color, bg: S, node: k },
      );
      continue;
    }
    if (k.namespaceURI.includes('svg')) {
      k.tagName === 'svg' &&
        h(
          'pic',
          g,
          g.w > 30 ? 6 : 4,
          (T) => {
            for (let I = 0; I < T.length; I++) T[I] = 0.5;
          },
          { color: C.color, bg: S },
        );
      continue;
    }
    if (k.type === 'range') {
      let T = (k.value - k.min) / (k.max - k.min || 1),
        I = { ...g, y: g.y + g.h / 2 - 9, h: 18 };
      h(
        'fill',
        I,
        6,
        (X, Y) => {
          let O = Math.round(T * (Y - 3)) + 1;
          for (let _ = 0; _ < Y; _++) X[Y + _] = 0.35;
          for (let _ = 0; _ < 3; _++) for (let z = O - 1; z <= O + 1; z++) X[_ * Y + z] != null && (X[_ * Y + z] = 1);
        },
        { color: C.color, bg: S, tiny: 1 },
      );
      continue;
    }
    let E = ye(C),
      D = Math.min(parseFloat(C.borderTopLeftRadius) || 0, g.h / 2, g.w / 2);
    if (
      (E &&
        e.forEach((T) => {
          if (!(
            T.type !== 'pic' ||
            !T.node ||
            T.node.contains(k) ||
            g.x > T.x + T.w ||
            g.x + g.w < T.x ||
            g.y > T.y + T.h ||
            g.y + g.h < T.y
          )) {
            T.hid = T.hid || new Uint8Array(T.C * T.R);
            for (let I = 0; I < T.hid.length; I++) {
              let X = T.x + ((I % T.C) + 0.5) * T.u,
                Y = T.y + (((I / T.C) | 0) + 0.5) * T.u;
              X > g.x && X < g.x + g.w && Y > g.y && Y < g.y + g.h && (T.hid[I] = 1);
            }
          }
        }),
      E && Math.abs(Vt(E) - Vt(S)) > (g.w < 64 && g.h < 64 ? 0.07 : 0.3))
    ) {
      let T = g.h > 120 && g.w > 160,
        I = T ? 11 : Math.min(g.w, g.h) < 8 ? Math.max(2, Math.min(g.w, g.h)) : 6;
      (i.push({ ...g, color: E, n: k }),
        h('fill', g, I, v(g, I, D), { color: E, bg: S, big: T, tiny: Math.min(g.w, g.h) < 30 }));
    } else
      E && E !== S
        ? (k.matches('.o-glide') && i.push({ ...g, color: E, n: k, soft: 1 }),
          h('panel', g, 10, v(g, 10, D), { color: E, bg: S }))
        : C.backgroundImage !== 'none' && h('panel', g, 10, (T) => T.fill(1), { color: S, bg: S, late: 1 });
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(k.tagName)) {
      /checkbox|radio/.test(k.type)
        ? E || h('fill', g, 5, (T) => T.fill(0.7), { color: C.color, bg: S, tiny: 1 })
        : w(k, C, g);
      continue;
    }
    let $ = /0px 0px 0px [12](\.5)?px/.test(C.boxShadow),
      B = ['Top', 'Right', 'Bottom', 'Left'].map(
        (T) => parseFloat(C['border' + T + 'Width']) > 0 && me(C['border' + T + 'Color']),
      );
    if ($ || B.some(Boolean)) {
      let I = [],
        X = (W) => $ || B[W],
        Y = $ && !/inset/.test(C.boxShadow) ? 0.5 : -0.5,
        O = D > 5 ? D : 0,
        _ = (W, V, U) => m(L, W, V) && I.push([W, V, U]),
        z = (W, V, U) => {
          if (!O) return;
          let et = Math.max(2, Math.round((O * 1.57) / 6));
          for (let K = 1; K < et; K++) {
            let tt = U + (1.5708 * K) / et;
            _(W + Math.cos(tt) * (O + Y), V + Math.sin(tt) * (O + Y), ':');
          }
        };
      for (let W = O; W <= g.w - O; W += 7) X(0) && _(g.x + W, g.y - Y, '-');
      z(g.x + g.w - O, g.y + O, -1.5708);
      for (let W = O; W <= g.h - O; W += 7) X(1) && _(g.x + g.w + Y, g.y + W, '|');
      z(g.x + g.w - O, g.y + g.h - O, 0);
      for (let W = g.w - O; W >= O; W -= 7) X(2) && _(g.x + W, g.y + g.h + Y, '-');
      z(g.x + O, g.y + g.h - O, 1.5708);
      for (let W = g.h - O; W >= O; W -= 7) X(3) && _(g.x - Y, g.y + W, '|');
      (z(g.x + O, g.y + O, 3.1416), I.length && e.push({ type: 'edge', ...g, pts: I, color: C.color, bg: S }));
    }
  }
  e.forEach((b) => {
    if (b.type !== 'text' && b.type !== 'big') return;
    let g = b.type === 'text' ? b.chars[0] : b,
      C = g.x + g.w / 2,
      L = g.y + g.h / 2,
      S = i.filter((E) => C >= E.x && C <= E.x + E.w && L >= E.y && L <= E.y + E.h).pop();
    S &&
      (S.soft || S.n === b.holder || Math.abs(Vt(b.color) - Vt(b.bg)) < 0.3) &&
      ((b.bg = S.color), S.soft || (b.on = S.h > 120 && S.w > 160 ? 'big' : 'fill'));
  });
  let P = (b) => b.type === 'text' || b.type === 'big',
    F = e.filter((b) => P(b) && b.on !== 'fill').sort((b, g) => b.y - g.y || b.x - g.x),
    N = Math.max(1, F.length - 1);
  e.forEach((b, g) => {
    b.k = g;
    let C = F.indexOf(b) / N;
    [b.a, b.b] =
      b.type === 'edge'
        ? [0, 0.4]
        : b.type === 'panel'
          ? b.late
            ? [0.15, 0.6]
            : [0, 0.35]
          : b.type === 'pic'
            ? [0.04, 0.84]
            : b.type === 'fill'
              ? b.big
                ? [0.04, 0.62]
                : [0.3 + 0.12 * (b.y / c), 0.78 + 0.1 * (b.y / c)]
              : b.on === 'fill'
                ? [0.66, 1]
                : b.on === 'big'
                  ? [0.46 + 0.14 * C, 0.84 + 0.16 * C]
                  : [0.28 + 0.26 * C, 0.7 + 0.3 * C];
  });
  let q = { text: 0, big: 1, pic: 2, fill: 3, panel: 4, edge: 5 };
  return e.sort((b, g) => q[b.type] - q[g.type] || (b.type === 'fill' ? g.k - b.k : 0));
}
var Xe = 0.62;
function Ln(t, n, o) {
  let r = ut((n - t.a) / (t.b - t.a));
  return ut((r - o * (1 - Xe)) / Xe);
}
var Hn = {
  scan: (t, n) => n,
  rain: (t, n, o) => 0.55 * Q(((t * 60) | 0) + 5) + 0.45 * n,
  print: (t, n) => (((n * 14) | 0) + t) / 14.5,
  burst: (t, n, o, r) =>
    Math.min(
      1,
      Math.hypot(t - r[0], n - r[1]) /
        Math.max(
          Math.hypot(r[0], r[1]),
          Math.hypot(1 - r[0], r[1]),
          Math.hypot(r[0], 1 - r[1]),
          Math.hypot(1 - r[0], 1 - r[1]),
        ),
    ),
};
function jn(t, n, o, r, e, i, s, a, c, u, d) {
  let G2 = (x, y2, w, hh, col) => {
    let H2 = t.__h;
    if (H2) H2.clearRect(x - 0.5, y2 - 0.5, w + 1, hh + 1);
    else {
      ((t.globalAlpha = 1), (t.fillStyle = col), t.fillRect(x, y2, w, hh));
    }
  };
  let f = (r / 70) | 0,
    p = Hn[e],
    m = (h, v, x, w, M) =>
      p ? ut((o - ut(p(ut(v / s), ut(x / a), M, i) + 0.06 * (Q(M + 9) - 0.5)) * 0.72) / 0.28) : Ln(h, o, w);
  for (let h of n) {
    if (h.type === 'text') {
      ((t.textAlign = 'center'), (t.textBaseline = 'middle'));
      let F = h.chars.length;
      ((t.font = `500 ${h.fs * 0.92}px "Geist Mono",monospace`),
        h.chars.forEach((N, q) => {
          let b = m(h, N.x, N.y, F > 1 ? q / (F - 1) : 0, q * 7 + F);
          if (b >= 1 || (G2(N.x - 1, N.y, N.w + 2, N.h, h.bg), h.mute || (b <= 0.02 && !d))) return;
          t.fillStyle = h.color;
          let g = N.x + N.w / 2,
            C = N.y + N.h / 2;
          if (d && b < 0.25) {
            let L = Q(q * 11 + N.y + ((r / 260) | 0)) < 0.16 ? (r / 130) | 0 : 0;
            ((t.globalAlpha = 0.26 + b + 0.1 * Math.sin(r / 420 - N.x / 26)),
              t.fillText(Mt[(Q(q * 5 + (N.y | 0) + L) * 6) | 0], g, C));
          } else
            b < 0.25
              ? ((t.globalAlpha = 0.3 + b), t.fillText(zt[(b * 12) | 0], g, C))
              : ((t.globalAlpha = 0.55 + 0.45 * b),
                t.fillText(b > 0.82 ? N.ch : Mt[(Q(q * 5 + f) * Mt.length) | 0], g, C));
        }));
      continue;
    }
    if (h.type === 'edge') {
      let F = h.pts.length,
        N = Lt(10, h.color, u);
      h.pts.forEach(([q, b, g], C) => {
        let L = C / F,
          S = m(h, q, b, L < 0.5 ? L * 2 : (1 - L) * 2, C);
        S >= 1 ||
          (g === '-'
            ? G2(q - 4, b - 2, 8, 4, h.bg || c)
            : g === '|'
              ? G2(q - 2, b - 4, 4, 8, h.bg || c)
              : G2(q - 4, b - 4, 8, 8, h.bg || c),
          S > 0.05 &&
            ((t.globalAlpha = 0.35 + 0.5 * Math.sin(Math.PI * S)),
            N(t, S < 0.5 ? Mt[(Q(C + f) * 10) | 0] : C % 9 ? g : '+', q, b)));
      });
      continue;
    }
    let { u: v, C: x, R: w, v: M, dep: A } = h,
      k = h.bg || c,
      P = h.type === 'panel' ? null : Lt(Math.max(8, Math.round(v * 1.45)), h.color, u);
    for (let F = 0; F < x * w; F++) {
      if (h.hid && h.hid[F]) continue;
      let N = F % x,
        q = (F / x) | 0,
        b = h.x + N * v,
        g = h.y + q * v,
        C = Q(F + 1),
        L =
          h.type === 'big'
            ? 0.55 * h.seq + 0.25 * (1 - A[F]) + 0.2 * C
            : h.type === 'panel'
              ? 0.5 * (1 - A[F]) + 0.5 * C
              : 0.55 * (1 - A[F]) + 0.2 * (1 - M[F]) + 0.25 * C,
        S = m(h, b, g, L, F);
      if (S >= 1) continue;
      let E = M[F],
        D = E <= 0.12;
      {
        let T = N ? 0 : 0.8,
          I = q ? 0 : 0.8;
        G2(
          b - T,
          g - I,
          (N === x - 1 ? h.x + h.w - b + 0.8 : v + 0.5) + T,
          (q === w - 1 ? h.y + h.h - g + 0.8 : v + 0.5) + I,
          k,
        );
      }
      if (!P || S <= 0) continue;
      let $ = b + v / 2,
        B = g + v / 2;
      if (D) {
        h.type === 'pic' &&
          S < 0.7 &&
          Q(F * 23 + ((r / 160) | 0)) < 0.07 &&
          ((t.globalAlpha = 0.4), P(t, Mt[(Q(F + f) * 10) | 0], $, B));
        continue;
      }
      if (S < 0.16) ((t.globalAlpha = 0.35 + S * 2.4), P(t, Mt[(Q(F * 3 + f) * 10) | 0], $, B));
      else if (S < 0.8)
        ((t.globalAlpha = 0.7 + 0.3 * E),
          P(
            t,
            Q(F * 13 + ((r / 120) | 0)) < 0.05
              ? Mt[(C * 10) | 0]
              : Gt(Math.min(0.999, (0.18 + 0.82 * E) * (0.72 + 0.4 * S))),
            $,
            B,
          ));
      else {
        let T = (S - 0.8) / 0.2,
          I = v * E * (0.45 + 0.55 * T);
        ((t.globalAlpha = 1),
          (t.fillStyle = h.color),
          h.type === 'pic'
            ? (t.beginPath(), t.arc($, B, I / 2, 0, 7), t.fill())
            : t.fillRect($ - I / 2, B - I / 2, I, I));
      }
    }
  }
  t.globalAlpha = 1;
}
var Pt = 12;
var _e = (...t) => t.filter(Boolean).join(' ');
var Ke = (0, H.createContext)(null);
function te({ show: t = true, mode: n, off: o, children: r }) {
  let e = (0, H.useMemo)(() => ({ show: t, mode: n, off: o }), [t, n, o]);
  return H.default.createElement(Ke.Provider, { value: e }, r);
}
var Wn = (t, n) =>
  t.getAnimations({ subtree: true }).forEach((o) => {
    let r = o.effect && o.effect.getComputedTiming();
    r &&
      (r.endTime === 1 / 0 || o.animationName === 'o-fill'
        ? o.playState === 'running' && (o.pause(), n.push(o))
        : o.playState !== 'finished' && o.finish());
  });
var kt = { max: 4, work: 0, peak: 0, frames: 0 };
var Bt = /* @__PURE__ */ new Set();
var At = [];
var be = 0;
var pe = 0;
var Ue = (t) => {
  let n = performance.now();
  for (let i = At.length; i--;) n - At[i].since > 6e3 && At.splice(i, 1)[0].skip();
  let o = 0;
  for (
    Bt.forEach((i) => {
      o += i.free ? 0 : i.cost;
    });
    At.length && (o === 0 || o + At[0].cost <= kt.max);
  ) {
    let i = At.shift();
    ((o += i.cost), Bt.add(i));
  }
  let r = [...Bt];
  for (let i = 0; i < r.length; i++) {
    let s = r[(pe + i) % r.length];
    if (!(!Bt.has(s) || (s.cost > 1 && (s.odd = !s.odd))) && (s.fn(t), performance.now() - n > 6)) {
      pe = (pe + i + 1) % r.length;
      break;
    }
  }
  let e = performance.now() - n;
  ((kt.work += e),
    (kt.peak = Math.max(kt.peak, e)),
    kt.frames++,
    (be = Bt.size || At.length ? requestAnimationFrame(Ue) : 0));
};
var $n = (t, n, o, r) => {
  let e = {
    fn: t,
    skip: n,
    free: r,
    cost: o > 15e4 ? 3 : o > 4e4 ? 2 : 1,
    since: performance.now(),
    stop() {
      Bt.delete(e);
      let i = At.indexOf(e);
      i >= 0 && At.splice(i, 1);
    },
  };
  return (r || kt.max === 1 / 0 ? Bt.add(e) : At.push(e), be || (be = requestAnimationFrame(Ue)), e);
};
function ht({
  show: t = true,
  progress: n,
  appear: o,
  whenSeen: r,
  inline: e,
  mode: i = 'object',
  origin: s,
  children: a,
  duration: c,
  ground: u,
  className: d = '',
  style: f,
  onDone: p,
}) {
  let [m, h] = (0, H.useState)(!r),
    v = n != null,
    x = v ? ut(n) : t && m ? 1 : 0,
    w = e ? 'span' : 'div',
    M = (0, H.useRef)(null),
    A = (0, H.useRef)(null),
    k = (0, H.useRef)({ p: (o || r) && t ? 0 : x, objs: null }),
    [P, F] = (0, H.useState)(false),
    [, N] = (0, H.useState)(0),
    q = (0, H.useRef)(p),
    b = (0, H.useRef)([0.5, 0.5]);
  q.current = p;
  let g = (D) => {
      let $ = M.current.getBoundingClientRect();
      ((b.current = [ut((D.clientX - $.left) / $.width), ut((D.clientY - $.top) / $.height)]), C());
    },
    C = () => {
      P && x === 1 && !v && k.current.p > 0.05 && (k.current.p = 0.999);
    };
  ((0, H.useEffect)(() => {
    if (m) return;
    if (rt()) {
      h(true);
      return;
    }
    let D,
      $ = new IntersectionObserver(
        (B) => {
          let T = B[B.length - 1];
          if (T.intersectionRatio >= 0.15 || T.intersectionRect.height > 140) {
            $.disconnect();
            let I = T.boundingClientRect;
            D = setTimeout(() => h(true), 240 * ut((I.left + Math.max(0, I.top)) / (innerWidth + innerHeight)));
          }
        },
        { threshold: [0, 0.15, 0.3, 0.6] },
      );
    return (
      $.observe(M.current),
      () => {
        ($.disconnect(), clearTimeout(D));
      }
    );
  }, []),
    (0, H.useLayoutEffect)(() => {
      let D = k.current,
        $ = [],
        B = () =>
          $.splice(0).forEach((et) => {
            try {
              et.play();
            } catch {}
          }),
        T = () => {
          (B(),
            M.current &&
              M.current.firstChild &&
              (M.current.firstChild.style.maskImage = M.current.firstChild.style.webkitMaskImage = ''),
            (D.p = x),
            (D.objs = null),
            F(false),
            N((et) => et + 1),
            q.current && q.current(x > 0));
        };
      if (D.p === x && (x === 0 || x === 1)) {
        // turned back before the first frame: it is already where it should be, so say it is done
        F(false);
        P && q.current && q.current(x > 0);
        return;
      }
      let I = M.current.getBoundingClientRect();
      if (rt() || (!v && (I.bottom < 0 || I.top > innerHeight))) {
        T();
        return;
      }
      (F(true), s && (b.current = s));
      let X = I.width * I.height,
        Y,
        O = 0,
        _ = 0,
        z = 0,
        W,
        V = c || 820;
      return (
        v || (D.objs = null),
        (Y = $n(
          (et) => {
            let K = M.current,
              tt = A.current;
            if (!K || !tt) return;
            let nt = O ? Math.min(90, et - O) : 16;
            O = et;
            let ct = K.getBoundingClientRect(),
              Nt = K.offsetWidth,
              Z = K.offsetHeight,
              J = Math.min(kt.max === 1 / 0 ? 2 : X > 15e4 ? 1 : 1.5, window.devicePixelRatio || 1),
              jt = Math.round((Nt + Pt * 2) * J),
              mt = Math.round((Z + Pt * 2) * J),
              lt = tt.getContext('2d');
            if (z++ % 10 === 0) {
              u && (tt.style.outlineColor = u);
              let gt = u ? getComputedStyle(tt).outlineColor : In(K.parentElement);
              (W && gt !== W && ((D.objs = null), (_ = 3)), (W = gt));
            }
            if (
              ((tt.width !== jt || tt.height !== mt) && ((tt.width = jt), (tt.height = mt), (D.objs = null)),
              _ < 6 && Wn(K.firstChild, $),
              D.objs)
            )
              _++;
            else {
              if (_++ < 3) {
                D.p < 0.02 && ((K.dataset.early = ''), lt.setTransform(1, 0, 0, 1, 0, 0), lt.clearRect(0, 0, jt, mt));
                return;
              }
              D.objs = Bn(K.firstChild, ct.left, ct.top, W);
            }
            let ft = x - D.p;
            ((D.p = v ? D.p + ft * (1 - Math.exp(-nt / 180)) : D.p + Math.sign(ft) * Math.min(Math.abs(ft), nt / V)),
              Math.abs(x - D.p) < 2e-3 && (D.p = x),
              lt.setTransform(J, 0, 0, J, Pt * J, Pt * J),
              lt.clearRect(-Pt, -Pt, Nt + Pt * 2, Z + Pt * 2),
              (() => {
                let hc = D.hc || (D.hc = document.createElement('canvas')),
                  hw = Math.ceil(Nt / 2) + 1,
                  hh = Math.ceil(Z / 2) + 1;
                (hc.width !== hw || hc.height !== hh) && ((hc.width = hw), (hc.height = hh));
                let hx = hc.getContext('2d');
                (hx.setTransform(1, 0, 0, 1, 0, 0),
                  (hx.fillStyle = '#000'),
                  hx.fillRect(0, 0, hw, hh),
                  hx.setTransform(0.5, 0, 0, 0.5, 0, 0),
                  (lt.__h = hx),
                  jn(lt, D.objs, D.p, et, i, b.current, Nt, Z, W, J, v),
                  (lt.__h = null));
                let fs = K.firstChild.style,
                  u2 = 'url(' + hc.toDataURL() + ')';
                ((fs.maskImage = fs.webkitMaskImage = u2),
                  (fs.maskSize = fs.webkitMaskSize = hw * 2 + 'px ' + hh * 2 + 'px'),
                  (fs.maskRepeat = fs.webkitMaskRepeat = 'no-repeat'),
                  (fs.maskPosition = fs.webkitMaskPosition = '0 0'));
              })(),
              D.p < 0.56 ? (K.dataset.early = '') : delete K.dataset.early,
              (K.firstChild.style.opacity = 1),
              D.p === x && (x === 0 || x === 1) && (Y.stop(), x === 1 && (K.firstChild.style.opacity = ''), T()));
          },
          () => {
            (M.current && M.current.firstChild && (M.current.firstChild.style.opacity = ''), T());
          },
          X,
          v || !!c,
        )),
        () => {
          (Y.stop(), B(), M.current && delete M.current.dataset.early);
        }
      );
    }, [x, i]));
  let L = k.current.p === 0,
    S = !P && L && !t,
    E = L && !S;
  return H.default.createElement(
    w,
    {
      ref: M,
      className: _e('o-dither', e && 'is-inline', d),
      style: f,
      onPointerDownCapture: g,
      onKeyDownCapture: C,
      onFocusCapture: () => m || h(true),
      'aria-busy': P || void 0,
    },
    H.default.createElement(
      w,
      {
        style: { visibility: S ? 'hidden' : void 0, opacity: E ? 0 : void 0 },
        inert: S || (P && (v || !t)) ? '' : void 0,
      },
      H.default.createElement(Ct.Provider, { value: true }, a),
    ),
    P && H.default.createElement('canvas', { ref: A, 'aria-hidden': 'true', 'data-skip': '1' }),
  );
}
function ee(t, n, o = {}) {
  let r = ({ dither: e, ...i }) => {
    let s = (0, H.useContext)(Ct),
      a = (0, H.useContext)(Ke),
      c = H.default.createElement(t, { ...i });
    if (s || e === false || (e == null && a && a.off))
      return o.cq ? H.default.createElement('div', { className: 'o-cq' }, c) : c;
    let u = typeof e == 'string' ? { mode: e } : e && typeof e == 'object' ? e : {};
    return H.default.createElement(
      ht,
      {
        ...u,
        whenSeen: u.progress == null,
        show: u.show ?? (a ? a.show : true),
        mode: u.mode || (a && a.mode) || 'object',
        inline: typeof o.inline == 'function' ? o.inline(i) : o.inline,
        className: _e(o.cq && 'o-cq', u.className),
      },
      c,
    );
  };
  return ((r.displayName = n), r);
}
function ne({ id: t, children: n, mode: o, ...r }) {
  let [e, i] = (0, H.useState)({ id: t, node: n }),
    [s, a] = (0, H.useState)(true),
    c = (0, H.useRef)(null);
  return (
    (c.current = { id: t, node: n }),
    (0, H.useEffect)(() => {
      t !== e.id ? a(false) : a(true);
    }, [t, e.id]),
    H.default.createElement(
      ht,
      {
        show: s,
        mode: o,
        duration: s ? 1e3 : 620,
        onDone: (u) => {
          u || i(c.current);
        },
        ...r,
      },
      e.id === t ? n : e.node,
    )
  );
}
var Tt = (...t) => t.filter(Boolean).join(' ');
var oe = (t, n) => {
  let o = n.getBoundingClientRect();
  return t.detail || t.pointerType ? [t.clientX - o.left, t.clientY - o.top] : [o.width / 2, o.height / 2];
};
var we = ({ text: t, hold: n = t }) =>
  y.default.createElement(
    'span',
    { className: 'd-fix' },
    y.default.createElement('span', { 'aria-hidden': 'true' }, n),
    y.default.createElement('span', null, y.default.createElement(xt, { text: t, ms: 260 })),
  );
var Gn = (t, n, o = 1300) => {
  let [r, e] = (0, y.useState)(t),
    i = (0, y.useRef)(0);
  return (
    (0, y.useEffect)(() => {
      e(t);
    }, [t]),
    (0, y.useEffect)(() => () => clearTimeout(i.current), []),
    [
      r,
      () => {
        n && (e(n), clearTimeout(i.current), (i.current = setTimeout(() => e(t), o)));
      },
    ]
  );
};
var Xn = [':', '-', '=', '#', '@'];
var Yn = '01<>/*+';
function Et({
  variant: t = 'primary',
  size: n = 'md',
  loading: o,
  icon: r,
  children: e,
  doneText: i,
  className: s,
  onClick: a,
  disabled: c,
  ...u
}) {
  let d = (0, y.useRef)(null),
    f = (0, y.useRef)(null),
    p = (0, y.useRef)(null),
    m = (0, y.useRef)({ k: 0, to: 0 }),
    h = { sm: 2, md: 3, lg: 4, hero: 5 }[n],
    v = typeof e == 'string',
    [x, w] = Gn(v ? e : '', i),
    M = (F) => {
      let { k: N } = m.current,
        q = Xn.slice(5 - h),
        b = (g) => (F ? Yn[(Math.random() * 7) | 0] : g);
      ((f.current.textContent = q.slice(0, N).map(b).join('')),
        (p.current.textContent = q.slice(0, N).reverse().map(b).join('')),
        d.current.style.setProperty('--k', N));
    },
    A = () => {
      let F = m.current;
      if ((clearTimeout(F.id), !!d.current)) {
        if (at()) return ((F.k = F.to), M());
        if (F.k === F.to) return M(F.busy) || (F.busy && (F.id = setTimeout(A, 70)));
        ((F.k += Math.sign(F.to - F.k)), M(1), (F.id = setTimeout(A, 40)));
      }
    },
    k = (F) => {
      m.current.busy || ((m.current.to = F ? h : 0), A());
    };
  return (
    (0, y.useEffect)(() => {
      let F = m.current;
      return ((F.busy = o), (F.to = o || d.current.matches(':hover') ? h : 0), A(), () => clearTimeout(F.id));
    }, [o, h]),
    y.default.createElement(
      'button',
      {
        ref: d,
        type: 'button',
        ...u,
        disabled: c || o,
        'aria-busy': o || void 0,
        onClick: (F) => {
          if ((w(), a && a(F), at() || !d.current)) return;
          let N = 0,
            q = () => {
              d.current && (M(1), N++ < 8 ? (m.current.id = setTimeout(q, 40)) : A());
            };
          (clearTimeout(m.current.id), q());
        },
        onPointerEnter: () => k(true),
        onPointerLeave: () => k(false),
        onFocus: (F) => F.target.matches(':focus-visible') && k(true),
        onBlur: () => k(false),
        className: Tt('d-btn', 'd-btn-' + t, 'd-btn-' + n, s),
        style: { '--n': h, ...u.style },
      },
      y.default.createElement('i', { 'aria-hidden': 'true' }, '['),
      y.default.createElement('s', { 'aria-hidden': 'true', ref: f }),
      y.default.createElement(
        'span',
        null,
        v ? y.default.createElement(xt, { text: x, ms: 260 }) : e,
        r && y.default.createElement(R, { name: r, size: n === 'hero' ? 64 : 16 }),
      ),
      y.default.createElement('s', { 'aria-hidden': 'true', ref: p }),
      y.default.createElement('i', { 'aria-hidden': 'true' }, ']'),
    )
  );
}
function en({ children: t = 'Remove', undoText: n = 'Undo', onRemove: o, onUndo: r }) {
  let e = (0, y.useRef)(null),
    i = (0, y.useRef)(null),
    [s, a] = (0, y.useState)(false),
    c = (0, y.useRef)(false);
  (0, y.useEffect)(() => {
    let d = (i.current = new wt(e.current, { pad: 48, cls: 'red' })),
      f = () => yt(0, 0, e.current.offsetWidth, e.current.offsetHeight, 99);
    return (
      (d.on = () => {
        c.current || ((d.mask = f()), (d.final = d.mask.path));
      }),
      d.set(f(), f().path),
      () => d.kill()
    );
  }, []);
  let u = (d) => {
    let f = i.current,
      [p, m] = oe(d, e.current),
      h = e.current.offsetWidth,
      v = e.current.offsetHeight,
      x = yt(0, 0, h, v, 99),
      w = Math.random;
    if (c.current) {
      for (let M = 0; M < 60; M++) {
        let A = w() * h,
          k = w() * v,
          P = w() * 6.28;
        f.bit({ x: A + Math.cos(P) * 40, y: k + Math.sin(P) * 30, x1: A, y1: k, ms: 260 + w() * 120 });
      }
      (f.go(x, { final: x.path, delay: () => 190, jit: 160 }), r && r());
    } else {
      f.go(() => 0, { delay: (M, A) => Math.hypot(M - p, A - m) * 1.3, jit: 60 });
      for (let M = 4; M < h; M += 8)
        for (let A = 4; A < v; A += 9) {
          let k = Math.atan2(A - m, M - p),
            P = 14 + w() * 26;
          f.bit({
            x: M,
            y: A,
            x1: M + Math.cos(k) * P,
            y1: A + Math.sin(k) * P,
            g: 26,
            out: 1,
            wait: Math.hypot(M - p, A - m) * 1.3,
            ms: 380 + w() * 260,
          });
        }
      o && o();
    }
    ((c.current = !c.current), a(c.current));
  };
  return y.default.createElement(
    'button',
    { ref: e, type: 'button', className: Tt('d-pill d-remove', s && 'is-off'), onClick: u },
    y.default.createElement('span', null, y.default.createElement(we, { text: s ? n : t, hold: t })),
  );
}
function nn({ children: t, ms: n = 1e3, onDone: o, doneText: r = 'Done' }) {
  let e = (0, y.useRef)(null),
    i = (0, y.useRef)(null),
    s = (0, y.useRef)({}),
    [a, c] = (0, y.useState)(false);
  (0, y.useEffect)(() => {
    let m = (i.current = new wt(e.current));
    return () => {
      (clearTimeout(s.current.id), clearTimeout(s.current.t), m.kill());
    };
  }, []);
  let u = () => [e.current.offsetWidth, e.current.offsetHeight],
    d = (m) => {
      let [h, v] = u(),
        x = yt(0, 0, h, v, 99);
      return (w, M) => x(w, M) * (w < m * h ? 1 : w < m * h + 34 ? 0.5 - (w - m * h) / 80 : 0);
    },
    f = () => {
      let m = s.current;
      if (m.t0 || m.done) return;
      m.t0 = performance.now();
      let h = () => {
        let v = ot((performance.now() - m.t0) / n),
          x = i.current,
          [w, M] = u();
        if ((x.go(d(v), { jit: 50, ms: 80 }), v >= 1)) {
          ((m.t0 = 0),
            (m.done = true),
            x.burst(w / 2, M / 2, 16, 60),
            x.ring(w / 2, M / 2),
            c(true),
            o && o(),
            (m.t = setTimeout(() => {
              (x.go(() => 0, { delay: (A) => A * 1.2 }), c(false), (m.done = false));
            }, 1400)));
          return;
        }
        m.id = setTimeout(h, 45);
      };
      h();
    },
    p = () => {
      let m = s.current;
      if (!m.t0) return;
      (clearTimeout(m.id), (m.t0 = 0));
      let [h] = u();
      i.current.go(() => 0, { delay: (v) => (h - v) * 0.9, jit: 90 });
    };
  return y.default.createElement(
    'button',
    {
      ref: e,
      type: 'button',
      className: 'd-pill is-line',
      onPointerDown: f,
      onPointerUp: p,
      onPointerLeave: p,
      onPointerCancel: p,
      onBlur: p,
      onKeyUp: p,
      onKeyDown: (m) => {
        (m.key === ' ' || m.key === 'Enter') && (m.preventDefault(), m.repeat || f());
      },
    },
    y.default.createElement('span', { className: 'd-x' }, y.default.createElement(we, { text: a ? r : t, hold: t })),
  );
}
function on({ type: t = 'checkbox', children: n, on: o, off: r, size: e = 32, onChange: i, ...s }) {
  let a = (0, y.useRef)(null),
    c = (0, y.useRef)(null),
    u = (0, y.useRef)({}),
    d = t === 'switch',
    [f, p] = (0, y.useState)(!!(s.checked ?? s.defaultChecked)),
    m = (v) => {
      let x = a.current.checked,
        { F: w, was: M } = u.current;
      if (!w || (x === M && !v)) return;
      if (((u.current.was = x), p(x), d)) {
        let P = Math.round(e * 1.75),
          F = e,
          N = Math.round(e * 0.6875),
          q = (F - N) / 2,
          b = yt(q, q, N, N, 999),
          g = yt(P - N - q, q, N, N, 999),
          C = yt(0, 0, P, F, 999),
          L = x ? (B, T) => (C(B, T) && !g(B, T) ? 1 : 0) : b,
          S = x
            ? (B) => {
                (C.path(B), g.path(B));
              }
            : b.path,
          E = 32 / e;
        if (v) return w.set(L, S);
        w.go(L, { final: S, jit: 70, ms: 100, delay: (B) => (x ? B : P - B) * 3.4 * E });
        let D = { x: q, y: q, w: N, h: N },
          $ = { x: P - N - q, y: q, w: N, h: N };
        return w.carry(x ? D : $, x ? $ : D, e > 80 ? 90 : 14);
      }
      let A = c.current.offsetWidth,
        k = yt(0, 0, A, c.current.offsetHeight, 8);
      if (v) return w.set(x ? k : () => 0, x ? k.path : null);
      (w.go(x ? k : () => 0, {
        final: x ? k.path : null,
        jit: 90,
        ms: 120,
        delay: (P) => (x ? P : A - P) * Math.min(1.1, 420 / A),
      }),
        x && w.carry({ x: 14, y: 10, w: 24, h: 26 }, { x: A - 70, y: 6, w: 60, h: 34 }, 16));
    };
  ((0, y.useEffect)(() => {
    let v = (u.current.F = new wt(c.current, { u: d ? Math.max(2, Math.round(e / 16)) : 4 }));
    return (
      (v.on = () => m(true)),
      m(true),
      () => {
        (v.kill(), (u.current = {}));
      }
    );
  }, [e, t]),
    (0, y.useEffect)(() => {
      m();
    }));
  let h = y.default.createElement('input', {
    ref: a,
    className: 'o-sr',
    type: 'checkbox',
    role: d ? 'switch' : void 0,
    ...s,
    onChange: (v) => {
      (i && i(v), requestAnimationFrame(() => a.current && m()));
    },
  });
  return d
    ? y.default.createElement(
        'label',
        { className: 'd-sw', style: { '--s': e + 'px' } },
        h,
        y.default.createElement('span', { ref: c, className: 'd-sw-t' }),
        n &&
          y.default.createElement(
            'span',
            null,
            n,
            o && y.default.createElement('small', null, y.default.createElement(xt, { text: f ? o : r })),
          ),
      )
    : y.default.createElement(
        'label',
        { ref: c, className: Tt('d-row', f && 'is-on') },
        h,
        y.default.createElement(
          'span',
          { className: 'd-row-b d-x' },
          y.default.createElement(
            'svg',
            { viewBox: '0 0 24 24', 'aria-hidden': 'true' },
            y.default.createElement('path', { pathLength: '1', d: 'M5.500 12.500L10 17L18.500 7.500' }),
          ),
        ),
        y.default.createElement('span', { className: 'd-x' }, n),
      );
}
var pt = (...t) => t.filter(Boolean).join(' ');
var Qn = {
  down: 'M4 6.5 8 10.5 12 6.5',
  up: 'M4 9.5 8 5.5 12 9.5',
  right: 'M6.5 4 10.5 8 6.5 12',
  left: 'M9.5 4 5.5 8 9.5 12',
  arrow: 'M3 8h10M9 4l4 4-4 4',
  check: 'M3 8.5 6.5 12 13 4.5',
  cross: 'M4 4l8 8M12 4l-8 8',
  plus: 'M8 3v10M3 8h10',
  minus: 'M3 8h10',
  search: 'M7 2.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9M10.5 10.5 14 14',
  menu: 'M2 5h12M2 11h12',
  play: 'M5 3v10l8-5z',
  pause: 'M5 3v10M11 3v10',
  copy: 'M6 6h7v7H6zM10 6V3H3v7h3',
  file: 'M4 2h5l3 3v9H4zM9 2v3h3',
  more: 'M3 8h.01M8 8h.01M13 8h.01',
  info: 'M8 7v5M8 4v.01',
  warn: 'M8 3v6M8 12v.01',
};
var R = ({ name: t, size: n = 16 }) =>
  l.default.createElement(
    'svg',
    {
      className: 'o-icon',
      width: n,
      height: n,
      viewBox: '0 0 16 16',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: t === 'more' || t === 'info' || t === 'warn' ? 2 : 1.5,
      strokeLinecap: 'square',
      'aria-hidden': 'true',
    },
    l.default.createElement('path', { d: Qn[t] }),
  );
var it = (t, n, o) => {
  let [r, e] = (0, l.useState)(n),
    i = t !== void 0 ? t : r;
  return [
    i,
    (s) => {
      let a = typeof s == 'function' ? s(i) : s;
      (t === void 0 && e(a), o && o(a));
    },
  ];
};
function dr({
  label: t,
  hint: n,
  error: o,
  max: r,
  area: e,
  prefix: i,
  suffix: s,
  value: a,
  defaultValue: c = '',
  onChange: u,
  ...d
}) {
  let f = (0, l.useId)(),
    [p, m] = it(a, c, u),
    h = r && p.length > r,
    v = e ? 'textarea' : 'input',
    x = o || h;
  return l.default.createElement(
    'div',
    { className: pt('o-field', x && 'is-bad') },
    l.default.createElement('label', { htmlFor: f }, t),
    l.default.createElement(
      'div',
      { className: 'o-field-box' },
      i && l.default.createElement('span', null, i),
      l.default.createElement(v, {
        id: f,
        value: p,
        onChange: (w) => m(w.target.value),
        'aria-invalid': !!x || void 0,
        'aria-describedby': f + 'h',
        ...d,
      }),
      s && l.default.createElement('span', null, s),
    ),
    r &&
      l.default.createElement(
        'div',
        { className: 'o-field-rule', 'aria-hidden': 'true' },
        l.default.createElement('i', { style: { width: Math.min(100, (p.length / r) * 100) + '%' } }),
        l.default.createElement(
          'b',
          { className: 'o-tag', style: { left: Math.min(100, (p.length / r) * 100) + '%' } },
          l.default.createElement(vt, { value: r - p.length }),
        ),
      ),
    l.default.createElement('p', { id: f + 'h', key: h ? 1 : 0 }, h ? `${p.length - r} over the limit` : o || n),
  );
}
function yr({ onFile: t, accept: n, children: o }) {
  let [r, e] = (0, l.useState)(false),
    i = (0, l.useId)();
  return l.default.createElement(
    'label',
    {
      htmlFor: i,
      className: pt('o-drop', r && 'is-on'),
      onDragOver: (s) => {
        (s.preventDefault(), e(true));
      },
      onDragLeave: () => e(false),
      onDrop: (s) => {
        (s.preventDefault(), e(false), s.dataTransfer.files[0] && t(s.dataTransfer.files[0]));
      },
    },
    l.default.createElement('input', {
      id: i,
      className: 'o-sr',
      type: 'file',
      accept: n,
      onChange: (s) => s.target.files[0] && t(s.target.files[0]),
    }),
    l.default.createElement(R, { name: 'plus' }),
    o,
  );
}
function wn(t, n) {
  let o = (0, l.useRef)(null),
    [r, e] = (0, l.useState)(t);
  return (
    (0, l.useEffect)(() => {
      let s = o.current;
      t ? (e(true), s.open || s.showModal()) : rt() && s.open && (e(false), s.close());
    }, [t]),
    [
      o,
      r,
      () => {
        (o.current && o.current.open && o.current.close(), e(false));
      },
      {
        onClose: () => {
          t && n();
        },
        onCancel: (s) => {
          (s.preventDefault(), n());
        },
        onClick: (s) => {
          s.target === o.current && n();
        },
      },
    ]
  );
}
function Se({ open: t, onClose: n, title: o, children: r, actions: e, side: i }) {
  let s = (0, l.useId)(),
    [a, c, u, d] = wn(t, n);
  return l.default.createElement(
    'dialog',
    { ref: a, 'aria-labelledby': s, className: i ? 'o-drawer' : 'o-dialog', ...d },
    (c || t) &&
      l.default.createElement(
        ht,
        {
          appear: true,
          show: t,
          duration: t ? 820 : 380,
          ground: 'var(--background-100)',
          onDone: (f) => {
            f || u();
          },
        },
        l.default.createElement(
          'div',
          { className: 'o-dialog-in' },
          l.default.createElement(
            'header',
            null,
            l.default.createElement('h4', { id: s }, o),
            l.default.createElement(
              'button',
              { type: 'button', className: 'o-ib', 'aria-label': 'Close', onClick: n },
              l.default.createElement(R, { name: 'cross' }),
            ),
          ),
          l.default.createElement('div', { className: 'o-dialog-body' }, r),
          e && l.default.createElement('footer', null, e),
        ),
      ),
  );
}
function Ce({ open: t, onClose: n, items: o, onPick: r }) {
  let [e, i, s, a] = wn(t, n),
    c = (0, l.useRef)(null),
    [u, d] = (0, l.useState)(''),
    [f, p] = (0, l.useState)(0),
    m = o.filter((v) => v.label.toLowerCase().includes(u.toLowerCase()));
  (0, l.useEffect)(() => {
    t && (d(''), p(0), c.current && c.current.focus());
  }, [t]);
  let h = (v) => {
    let x = { ArrowDown: 1, ArrowUp: -1 }[v.key];
    (x && m.length && (v.preventDefault(), p((f + x + m.length) % m.length)),
      v.key === 'Enter' && m[f] && (v.preventDefault(), r(m[f].label), n()));
  };
  return l.default.createElement(
    'dialog',
    { ref: e, 'aria-label': 'Command menu', className: 'o-command', ...a },
    (i || t) &&
      l.default.createElement(
        ht,
        {
          appear: true,
          show: t,
          duration: t ? 560 : 300,
          ground: 'var(--background-100)',
          onDone: (v) => {
            v || s();
          },
        },
        l.default.createElement(
          'div',
          null,
          l.default.createElement(
            'label',
            null,
            l.default.createElement(R, { name: 'search' }),
            l.default.createElement('input', {
              ref: c,
              autoFocus: true,
              'aria-label': 'Search commands',
              role: 'combobox',
              'aria-expanded': 'true',
              'aria-controls': 'cmd-l',
              'aria-activedescendant': m[f] ? 'cmd-' + f : void 0,
              placeholder: 'Type a command',
              value: u,
              onChange: (v) => {
                (d(v.target.value), p(0));
              },
              onKeyDown: h,
            }),
            l.default.createElement('kbd', null, 'esc'),
          ),
          l.default.createElement(
            'ul',
            { id: 'cmd-l', role: 'listbox' },
            l.default.createElement(Dt, { on: '[aria-selected=true]', dep: f + u + t }),
            m.map((v, x) =>
              l.default.createElement(
                'li',
                {
                  key: v.label,
                  id: 'cmd-' + x,
                  role: 'option',
                  'aria-selected': x === f,
                  onMouseEnter: () => p(x),
                  onClick: () => {
                    (r(v.label), n());
                  },
                },
                v.label,
                l.default.createElement('kbd', null, v.key),
              ),
            ),
            !m.length && l.default.createElement('li', { className: 'is-none' }, 'Nothing matches \u201C', u, '\u201D'),
          ),
        ),
      ),
  );
}
function Ae({ list: t }) {
  return l.default.createElement(
    'div',
    { className: 'o-toasts', role: 'status' },
    t.map((n) =>
      l.default.createElement(
        ht,
        { key: n.id, appear: true, show: n.left > 0, duration: 700, ground: 'var(--background-200)' },
        l.default.createElement(
          'div',
          { className: 'o-toast' },
          l.default.createElement('span', null, n.text),
          l.default.createElement(
            'b',
            { className: 'o-tag' },
            l.default.createElement(vt, { value: Math.max(0, n.left) }),
          ),
        ),
      ),
    ),
  );
}
function Fe(t = 4) {
  let [n, o] = (0, l.useState)([]);
  (0, l.useEffect)(() => {
    if (!n.length) return;
    let e = setTimeout(() => o((i) => i.map((s) => ({ ...s, left: s.left - 1 })).filter((s) => s.left > -1)), 1e3);
    return () => clearTimeout(e);
  }, [n]);
  let r = (0, l.useCallback)((e) => o((i) => [...i.slice(-2), { id: Math.random(), text: e, left: t }]), [t]);
  return [n, r];
}
var st = { inline: true };
var Wr = /* @__PURE__ */ ee(Et, 'Button', st);
var $r = /* @__PURE__ */ ee(nn, 'HoldButton', st);
var zr = /* @__PURE__ */ ee(en, 'RemoveButton', st);
var Zr = /* @__PURE__ */ ee(on, 'Check', { inline: (t) => t.type === 'switch' });
var Rr = /* @__PURE__ */ ee(yr, 'FileDrop', st);
var Po = /* @__PURE__ */ ee(dr, 'Field');
export {
  Wr as Button,
  Zr as Check,
  Ce as Command,
  Se as Dialog,
  ht as Dither,
  te as DitherGroup,
  ne as DitherSwap,
  Po as Field,
  Rr as FileDrop,
  $r as HoldButton,
  zr as RemoveButton,
  vt as Roll,
  xt as Scramble,
  Ae as Toasts,
  Fe as useToasts,
};
