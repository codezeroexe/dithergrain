import { G } from '../glyphs.js';
import { fbm, noise, mixc, smooth, angd, clamp, hash } from '../math.js';

// ---- Orbit: the solar system, seen from just above its plane --------------------------
export default function (F) {
  let belt = [];
  let stars = [];
  const comets = [];
  let nextComet = 20;
  // a: orbit as a share of the view; r: radius in px at 900 px tall; P: period in our years; spin: bands per second
  const PLANETS = [
    { n: 'mercury', a: 0.1, r: 8, e: 0.2, ph: 1.2 },
    { n: 'venus', a: 0.145, r: 14, e: 0.01, ph: 4.0 },
    { n: 'earth', a: 0.2, r: 15, e: 0.02, ph: 2.2, moon: true },
    { n: 'mars', a: 0.255, r: 11, e: 0.09, ph: 5.1 },
    { n: 'jupiter', a: 0.38, r: 44, e: 0.05, ph: 0.6 },
    { n: 'saturn', a: 0.5, r: 36, e: 0.05, ph: 3.4, rings: true },
    { n: 'uranus', a: 0.61, r: 23, e: 0.05, ph: 5.8 },
    { n: 'neptune', a: 0.71, r: 22, e: 0.01, ph: 1.9 },
  ];
  const TILT = 0.36; // how open the orbits look: sin of the view's angle above the plane
  function build() {
    belt = [];
    stars = [];
    const nb = Math.round(140 + F.opt.density * 260);
    for (var i = 0; i < nb; i++)
      belt.push({
        a: 0.3 + Math.random() * 0.035 + (Math.random() - 0.5) * 0.02,
        m: Math.random() * 6.28,
        b: Math.random(),
      });
    const ns = Math.round(((F.W * F.H) / 5000) * (0.4 + F.opt.density));
    for (i = 0; i < ns; i++) stars.push([Math.random(), Math.random(), Math.pow(Math.random(), 3)]);
  }
  build();
  function frame() {
    const sxp = F.W * F.focusX(),
      syp = F.H * 0.5,
      scale = Math.max(F.W * 0.52, F.H * 0.98);
    return { x: sxp, y: syp, s: scale, k: Math.min(F.W, F.H) / 760 };
  }
  function pos(Fr, a, M, e) {
    // Kepler: E from M, then the point; returns screen x, y and depth z (+ is far)
    let E = M;
    for (let it = 0; it < 5; it++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    const X = a * (Math.cos(E) - e),
      Z = a * Math.sqrt(1 - e * e) * Math.sin(E);
    return { x: Fr.x + X * Fr.s, y: Fr.y - Z * Fr.s * TILT, z: Z * Fr.s, X, Z };
  }
  function texture(n, lon, lat, t) {
    // surface colour at longitude, latitude
    const s = Math.sin(lat);
    if (n === 'mercury') {
      const cr = 0.55 + 0.25 * fbm(lon * 2, lat * 3, 1, 3);
      return [cr, cr * 0.95, cr * 0.9];
    }
    if (n === 'venus') {
      const v = 0.8 + 0.15 * noise(lon * 1.5 + lat * 2, lat * 5, t * 0.02);
      return [1.0 * v, 0.86 * v, 0.58 * v];
    }
    if (n === 'earth') {
      if (Math.abs(s) > 0.88) return [0.95, 0.97, 1];
      const land = fbm(Math.cos(lon) * 1.3 + 2, Math.sin(lon) * 1.3, lat * 1.8, 4),
        cloud = fbm(Math.cos(lon - t * 0.02) * 2 + 7, Math.sin(lon - t * 0.02) * 2, lat * 3 + t * 0.01, 4);
      let c =
        land > 0.06
          ? Math.abs(s) > 0.55
            ? [0.65, 0.62, 0.5]
            : land > 0.22
              ? [0.55, 0.48, 0.3]
              : [0.28, 0.55, 0.25]
          : [0.12, 0.32, 0.85];
      if (cloud > 0.1) c = mixc(c, [1, 1, 1], smooth(0.1, 0.35, cloud) * 0.85);
      return c;
    }
    if (n === 'mars') {
      const m = 0.75 + 0.25 * fbm(lon * 1.6, lat * 2.5, 4, 3);
      if (Math.abs(s) > 0.9) return [1, 0.95, 0.92];
      return [0.95 * m, 0.42 * m, 0.22 * m];
    }
    if (n === 'jupiter') {
      const bands = Math.sin(s * 15 + 0.6 * noise(lon * 2, s * 6, t * 0.03)),
        bb = 0.5 + 0.5 * bands;
      let col = mixc([0.72, 0.52, 0.36], [1.0, 0.92, 0.8], bb);
      const gx = angd(lon, 1.0),
        gy = s + 0.36,
        spot = (gx * gx) / 0.12 + (gy * gy) / 0.006;
      if (spot < 1) col = mixc([0.85, 0.35, 0.2], col, spot * spot);
      return col;
    }
    if (n === 'saturn') {
      const sb = 0.5 + 0.5 * Math.sin(s * 11 + 0.3 * noise(lon, s * 5));
      return mixc([0.82, 0.7, 0.45], [1, 0.92, 0.7], sb);
    }
    if (n === 'uranus') return [0.55, 0.88, 0.92];
    if (n === 'neptune') {
      const ds = angd(lon, 2.0),
        dk = (ds * ds) / 0.2 + ((s + 0.25) * (s + 0.25)) / 0.01 < 1 ? 0.6 : 1;
      return [0.22 * dk, 0.4 * dk, 1.0 * dk];
    }
    if (n === 'moon') {
      const mm = 0.6 + 0.3 * fbm(lon * 2, lat * 2, 8, 3);
      return [mm, mm, mm * 0.98];
    }
    return [1, 1, 1];
  }
  // a lit sphere in fine cells, lit from the sun; behind (z > 0) the sun's disc it stays hidden
  function sphere(Fr, p, R, name, spin, t, sunR) {
    const fcell = F.c / 2,
      cx = p.x / fcell,
      cy = p.y / fcell,
      rr = Math.max(0.8, R / fcell);
    let lx = Fr.x - p.x,
      ly = (Fr.y - p.y) / TILT,
      lz = -p.z * 0.9,
      ll = Math.sqrt(lx * lx + ly * ly + lz * lz) || 1;
    lx /= ll;
    ly /= ll;
    lz /= ll;
    // a painter's light: the sun's direction, lifted a little toward the viewer so no planet goes fully dark
    lz = lz * 0.6 - 0.5;
    ll = Math.sqrt(lx * lx + ly * ly + lz * lz) || 1;
    lx /= ll;
    ly /= ll;
    lz /= ll;
    for (let j = Math.floor(-rr - 1); j <= rr + 1; j++)
      for (let i = Math.floor(-rr - 1); i <= rr + 1; i++) {
        const fi = Math.round(cx + i),
          fj = Math.round(cy + j),
          dx = (fi + 0.5 - cx) / rr,
          dy = (fj + 0.5 - cy) / rr,
          d2 = dx * dx + dy * dy;
        if (d2 > 1) continue;
        if (p.z > 0) {
          const ox = (fi + 0.5) * fcell - Fr.x,
            oy = (fj + 0.5) * fcell - Fr.y;
          if (ox * ox + oy * oy < sunR * sunR) continue;
        }
        const nz = -Math.sqrt(1 - d2),
          lam = Math.max(0, dx * lx + dy * ly + nz * lz);
        const lat = Math.asin(clamp(dy, -1, 1)),
          lon = Math.atan2(dx, -nz) + spin;
        const c = texture(name, lon, lat, t),
          lit = 0.1 + 1.0 * Math.pow(lam, 0.75);
        const ch = lit < 0.12 ? G['.'] : 0;
        F.fput(fi, fj, c[0] * lit, c[1] * lit, c[2] * lit, ch);
      }
  }
  function ring(Fr, p, R, front) {
    const fcell = F.c / 2,
      cx = p.x / fcell,
      cy = p.y / fcell,
      ro = (R * 2.25) / fcell,
      ri = (R * 1.25) / fcell,
      open = TILT * 1.25;
    const lx = Fr.x - p.x,
      ly = Fr.y - p.y,
      ll = Math.sqrt(lx * lx + ly * ly) || 1;
    for (let j = Math.floor(-ro * open - 1); j <= ro * open + 1; j++)
      for (let i = Math.floor(-ro - 1); i <= ro + 1; i++) {
        const fi = Math.round(cx + i),
          fj = Math.round(cy + j),
          dx = fi + 0.5 - cx,
          dy = (fj + 0.5 - cy) / open,
          r = Math.sqrt(dx * dx + dy * dy);
        if (r < ri || r > ro) continue;
        if (dy > 0 !== front) continue;
        const u = (r - ri) / (ro - ri);
        if (u > 0.62 && u < 0.69) continue; // Cassini division
        const inPlanet = dx * dx + (fj + 0.5 - cy) * (fj + 0.5 - cy) < (R / fcell) * (R / fcell);
        if (!front && inPlanet) continue;
        // the planet's shadow falls across the rings on the side away from the sun
        const shade =
          (dx * lx) / ll + (dy * open * ly) / ll < (-R / fcell) * 0.6 &&
          Math.abs((dx * -ly) / ll + (dy * open * lx) / ll) < R / fcell
            ? 0.25
            : 1;
        const band = 0.55 + 0.45 * Math.sin(u * 40) * Math.sin(u * 11 + 1);
        const b = (0.35 + 0.4 * band) * shade * (u > 0.69 ? 0.75 : 1);
        F.fput(fi, fj, 0.95 * b, 0.85 * b, 0.62 * b, G[Math.abs(dy) < 0.6 ? '-' : '=']);
      }
  }
  function sun(Fr, t, R, on) {
    const fcell = F.c / 2,
      cx = Fr.x / fcell,
      cy = Fr.y / fcell,
      rr = R / fcell,
      glow = rr * 4.5;
    for (let j = Math.floor(-glow); j <= glow; j++)
      for (let i = Math.floor(-glow); i <= glow; i++) {
        const d = Math.sqrt(i * i + j * j) / rr,
          fi = Math.round(cx + i),
          fj = Math.round(cy + j);
        if (d < 1) {
          const mu = Math.sqrt(1 - d * d),
            limb = 0.5 + 0.5 * mu; // limb darkening
          const gran = 0.85 + 0.25 * noise(i * 0.6, j * 0.6, t * 0.5) + 0.1 * noise(i * 1.7, j * 1.7, t * 0.9);
          const b = 0.95 * limb * gran * on;
          F.fput(fi, fj, b * 1.2, b * 0.78, b * 0.3, mu > 0.6 ? G['@'] : G['%']);
        } else {
          // corona: streamers in a few directions, fading out
          const an = Math.atan2(j, i),
            str = 0.7 + 0.3 * noise(Math.cos(an) * 2, Math.sin(an) * 2, t * 0.1);
          const cb = 0.8 * Math.pow(1 / d, 2.6) * str * on;
          if (cb > 0.03 && hash(fi, fj) < Math.min(1, cb * 5))
            F.fadd(fi, fj, cb * 1.15, cb * 0.62, cb * 0.22, cb > 0.2 ? G['*'] : G['.']);
        }
      }
  }
  function orbitLine(Fr, a, e, on, from, sunR, bright) {
    // dotted path; brighter just behind the planet
    const fcell = F.c / 2,
      n = Math.round((a * Fr.s * 2 * Math.PI) / (fcell * 2.2));
    for (let k = 0; k < n; k++) {
      const u = k / n;
      if (u > on) break;
      const M = u * Math.PI * 2,
        p = pos(Fr, a, M, e);
      if (p.z > 0) {
        const ox = p.x - Fr.x,
          oy = p.y - Fr.y;
        if (ox * ox + oy * oy < sunR * sunR * 1.4) continue;
      }
      const behind = (((from - M) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2),
        trail = behind < 1.2 ? 1 - behind / 1.2 : 0;
      const b = 0.3 + 0.7 * trail * trail * bright;
      F.fadd((p.x / fcell) | 0, (p.y / fcell) | 0, b * 0.8, b * 0.85, b, G['.']);
    }
  }
  return {
    resize: build,
    press(x, y) {
      comets.push({ x, y, vx: 0, vy: 0, life: 0, fresh: true });
      if (comets.length > 3) comets.shift();
    },
    step(dt, t) {
      const Fr = frame(),
        k = Fr.k,
        ent = F.ent,
        sunOn = F.seg(0, 0.25),
        sunR = 62 * k * (0.4 + 0.6 * sunOn);
      // stars, faint and far
      const son = F.seg(0, 0.3);
      for (let s = 0; s < stars.length; s++) {
        const st = stars[s],
          sb = (0.14 + 0.6 * st[2]) * son * (0.85 + 0.15 * noise(s, t * 1.5));
        F.fadd((st[0] * F.fc) | 0, (st[1] * F.fr) | 0, sb, sb, sb * 1.12, st[2] > 0.6 ? G['+'] : G['.']);
      }
      // everything that moves, with its depth, for drawing back to front
      const items = [],
        year = t * 0.09;
      PLANETS.forEach((pl, idx) => {
        const appear = F.seg(0.2 + idx * 0.07, 0.35 + idx * 0.07);
        const P = Math.pow(pl.a / 0.215, 1.5),
          M = pl.ph + (year / P) * 2 * Math.PI;
        const p = pos(Fr, pl.a, M, pl.e);
        orbitLine(Fr, pl.a, pl.e, appear, ((M % 6.283) + 6.283) % 6.283, sunR, 1);
        if (appear < 1) return;
        const persp = 1 - (p.z / Fr.s) * 0.25;
        items.push({
          z: p.z,
          draw() {
            const R = pl.r * k * persp * 1.25;
            if (pl.rings) ring(Fr, p, R, false);
            sphere(Fr, p, R, pl.n, t * (pl.n === 'jupiter' || pl.n === 'saturn' ? 0.35 : 0.15), t, sunR);
            if (pl.rings) ring(Fr, p, R, true);
          },
        });
        if (pl.moon) {
          const ma = t * 0.9,
            mx = Math.cos(ma) * 34 * k,
            mz = Math.sin(ma) * 34 * k,
            mp = { x: p.x + mx, y: p.y - mz * TILT, z: p.z + mz };
          items.push({
            z: mp.z,
            draw() {
              sphere(Fr, mp, 4.5 * k, 'moon', 0, t, sunR);
            },
          });
        }
      });
      // the belt between Mars and Jupiter
      const bOn = F.seg(0.45, 0.65);
      if (bOn > 0)
        for (let b = 0; b < belt.length; b++) {
          const bl = belt[b],
            M2 = bl.m + (year / Math.pow(bl.a / 0.215, 1.5)) * 2 * Math.PI,
            bp = pos(Fr, bl.a, M2, 0.04);
          const bb = (0.12 + 0.25 * bl.b) * bOn;
          F.fadd(((bp.x / F.c) * 2) | 0, ((bp.y / F.c) * 2) | 0, bb * 0.9, bb * 0.85, bb * 0.8, G['.']);
        }
      items.push({
        z: 0,
        draw() {
          sun(Fr, t, sunR, sunOn);
        },
      });
      items.sort((a, b) => b.z - a.z);
      for (let it = 0; it < items.length; it++) items[it].draw();
      // comets: fall toward the sun, swing past it, tails always pointing away from it
      nextComet -= dt;
      if (nextComet < 0 && ent >= 1) {
        nextComet = 30 + Math.random() * 40;
        const ang = Math.random() * 6.28;
        comets.push({ x: Fr.x + Math.cos(ang) * F.W, y: Fr.y + Math.sin(ang) * F.H * 0.6, vx: 0, vy: 0, life: 0 });
      }
      for (let q = comets.length - 1; q >= 0; q--) {
        const cm = comets[q];
        cm.life += dt;
        const dx = Fr.x - cm.x,
          dy = Fr.y - cm.y,
          d = Math.sqrt(dx * dx + dy * dy) + 1,
          GM = 2.2e6 * k;
        if (cm.fresh) {
          const tv = Math.sqrt(GM / d) * 0.75;
          cm.vx = (-dy / d) * tv + (dx / d) * 20;
          cm.vy = (dx / d) * tv + (dy / d) * 20;
          cm.fresh = false;
        }
        cm.vx += (((dx / d) * GM) / (d * d)) * dt;
        cm.vy += (((dy / d) * GM) / (d * d)) * dt;
        cm.x += cm.vx * dt;
        cm.y += cm.vy * dt;
        if (cm.life > 40 || d < sunR) {
          comets.splice(q, 1);
          continue;
        }
        const fcell = F.c / 2,
          tl = Math.min(260, ((9e3 * k) / d) * 6),
          ux = -dx / d,
          uy = -dy / d;
        F.fput((cm.x / fcell) | 0, (cm.y / fcell) | 0, 1.4, 1.4, 1.5, G['@']);
        for (let dd = 1; dd < tl; dd += fcell * 0.6) {
          const w = 1 - dd / tl,
            spread = dd * 0.12 * (Math.random() - 0.5);
          const tb = 0.8 * w * w;
          F.fadd(
            ((cm.x + ux * dd - uy * spread) / fcell) | 0,
            ((cm.y + uy * dd + ux * spread) / fcell) | 0,
            tb * 0.7,
            tb * 0.9,
            tb * 1.2,
            w > 0.6 ? G['*'] : G['.'],
          );
        }
      }
    },
  };
}
