import { G } from '../glyphs.js';
import { rng, smooth, noise, mixc, sat } from '../math.js';

// ---- Black hole: a spinning hole with a thin hot disk, bent by its own gravity -------------
// The disk is seen nearly edge-on. Light from the far side of the disk is bent up over the
// shadow and down under it, so the disk seems to wrap round the hole. The side turning toward
// us is brighter and whiter (Doppler beaming); a thin photon ring hugs the shadow. Stars
// behind the hole are pushed outward by the lens, and each has a faint second image.
export default function (F) {
  let stars = [],
    blobs = [],
    sparks = [];
  const HOT = [1.35, 1.2, 0.95],
    WARM = [1.15, 0.62, 0.22],
    COOL = [0.75, 0.2, 0.06];
  function build() {
    const r = rng(4242),
      n = Math.round(((F.W * F.H) / 3200) * (0.4 + F.opt.density));
    stars = [];
    for (let i = 0; i < n; i++) stars.push({ x: r() * 1.4 - 0.2, y: r() * 1.2 - 0.1, m: Math.pow(r(), 3) });
  }
  build();
  function geo() {
    // close and big, as if on the disk's own plane; it sits on the side away from the text and
    // leans toward it, so the disk points at what you read
    const al = F.opt.align,
      side = al === 'right' ? -1 : al === 'center' ? 0 : 1;
    const Rs = Math.min(F.W, F.H) * (al === 'center' ? 0.17 : 0.24);
    return {
      cx: F.W * (al === 'center' ? 0.5 : F.focusX() + side * 0.04),
      cy: F.H * (al === 'center' ? 0.3 : 0.47),
      Rs,
      Rin: Rs * 1.22,
      Rout: Rs * 9,
      k: 0.1 + 0.012 * Math.sin(F.t * 0.07),
      tilt: -side * 0.13 + 0.025 * Math.sin(F.t * 0.05),
    };
  }
  // The disk is worked out once per ring and frame: its light at each radius, and how far that ring
  // has turned. A cell then only needs its direction, so no cell pays for a power or an angle.
  const RINGS = 1024;
  const glow = new Float32Array(RINGS);
  const turn = [new Float32Array(RINGS * 2), new Float32Array(RINGS * 2)]; // cos, sin: disk, bent image
  function spin(Gm, t, ent) {
    for (let i = 0; i < RINGS; i++) {
      const r = Gm.Rin * 0.92 + ((i + 0.5) / RINGS) * (Gm.Rout - Gm.Rin * 0.92);
      const s = (r - Gm.Rin) / (Gm.Rout - Gm.Rin);
      const form = ent < 1 ? smooth(0, 1, ent * 1.6 - (1 - s) * 0.6) : 1; // it forms from the outside in
      const edge = smooth(Gm.Rin * 0.92, Gm.Rin * 1.05, r) * (1 - smooth(0.7, 1, s));
      glow[i] = edge * Math.pow(Gm.Rin / r, 1.45) * form;
      const w = 1.4 * Math.pow(Gm.Rin / r, 1.5); // Kepler: inner rings turn faster
      turn[0][i * 2] = Math.cos(t * w);
      turn[0][i * 2 + 1] = Math.sin(t * w);
      turn[1][i * 2] = Math.cos(t * 0.97 * w);
      turn[1][i * 2 + 1] = Math.sin(t * 0.97 * w);
    }
  }
  // light of the disk at radius r in the direction (cx, cy)
  function emit(Gm, r, cx, cy, image) {
    const i = (((r - Gm.Rin * 0.92) / (Gm.Rout - Gm.Rin * 0.92)) * RINGS) | 0;
    if (i < 0 || i >= RINGS || glow[i] < 0.004) return 0;
    const co = turn[image][i * 2];
    const si = turn[image][i * 2 + 1];
    const u = cx * co - cy * si;
    const v = cy * co + cx * si;
    const q = r / Gm.Rs;
    return glow[i] * (0.55 + 0.45 * noise(q * 7, u * 1.6, v * 1.6) + 0.25 * noise(q * 22, u * 4, v * 4));
  }
  function colour(s, D) {
    const c = s < 0.35 ? mixc(HOT, WARM, s / 0.35) : mixc(WARM, COOL, (s - 0.35) / 0.65);
    return mixc(c, [1.3, 1.25, 1.2], sat((D - 1.2) * 0.8));
  }
  // half the cells are worked out each frame, in a checkerboard; the others keep their light
  let keep = null;
  let odd = 0;
  return {
    resize: build,
    prep() {
      blobs = [];
      sparks = [];
    },
    press(x, y) {
      const Gm = geo();
      blobs.push({ r: Gm.Rout * 0.95, phi: Math.atan2((y - Gm.cy) / Gm.k, x - Gm.cx), life: 0 });
      if (blobs.length > 6) blobs.shift();
    },
    step(dt, t) {
      const Gm = geo(),
        fcell = F.c / 2,
        ent = F.ent,
        Rs = Gm.Rs,
        RE = Rs * 1.25;
      // stars, lensed
      const son = F.seg(0, 0.3),
        drift = t * 0.004;
      for (let q = 0; q < stars.length; q++) {
        const st = stars[q],
          sx = ((((st.x + drift) % 1.4) + 1.4) % 1.4) - 0.2,
          bx = sx * F.W - Gm.cx,
          by = st.y * F.H - Gm.cy,
          b = Math.sqrt(bx * bx + by * by) + 1e-3;
        const root = Math.sqrt(b * b + 4 * RE * RE),
          p1 = (b + root) / 2,
          p2 = (b - root) / 2,
          sb = (0.12 + 0.9 * st.m) * son;
        const ux = bx / b,
          uy = by / b;
        for (let im = 0; im < 2; im++) {
          const pr = im ? p2 : p1;
          if (Math.abs(pr) < Rs * 1.05) continue;
          const mag = im ? sb * Math.min(1, Math.abs(p2 / p1)) * 0.8 : sb * Math.min(1.8, 0.6 + (0.4 * p1) / b);
          if (mag < 0.04) continue;
          const X = Gm.cx + ux * pr,
            Y = Gm.cy + uy * pr;
          F.fadd((X / fcell) | 0, (Y / fcell) | 0, mag * 0.92, mag * 0.95, mag * 1.1, mag > 0.6 ? G['+'] : G['.']);
        }
      }
      // the disk and its bent image, cell by cell over the region they can reach
      const ca = Math.cos(Gm.tilt),
        sa = Math.sin(Gm.tilt),
        reachY = Rs * 2.3 + Math.abs(sa) * Gm.Rout;
      const x0 = Math.max(0, ((Gm.cx - Gm.Rout * 1.02) / fcell) | 0),
        x1 = Math.min(F.fc - 1, ((Gm.cx + Gm.Rout * 1.02) / fcell) | 0);
      const y0 = Math.max(0, ((Gm.cy - reachY) / fcell) | 0),
        y1 = Math.min(F.fr - 1, ((Gm.cy + reachY) / fcell) | 0);
      const ringOn = F.seg(0.55, 0.9),
        lensOn = F.seg(0.35, 0.85);
      spin(Gm, t, ent);
      const all = !keep || keep.length !== F.FL.length || ent < 1 || !dt;
      if (all) keep = new Float32Array(F.FL.length);
      odd ^= 1;
      const reach2 = (Rs * 2.1) ** 2;
      for (let j = y0; j <= y1; j++)
        for (let i = x0; i <= x1; i++) {
          const at = (j * F.fc + i) * 3;
          if (!all && (i + j + odd) & 1) {
            if (keep[at + 1] < 0) F.fput(i, j, 0, 0, 0, 0);
            else if (keep[at] > 0) F.fput(i, j, keep[at], keep[at + 1], keep[at + 2], 0);
            continue;
          }
          keep[at] = keep[at + 1] = keep[at + 2] = 0;
          const x0r = (i + 0.5) * fcell - Gm.cx,
            y0r = (j + 0.5) * fcell - Gm.cy,
            x = x0r * ca + y0r * sa,
            y = -x0r * sa + y0r * ca,
            rho = Math.sqrt(x * x + y * y);
          let r = 0;
          let g = 0;
          let bl = 0;
          // primary image of the disk: a thin ellipse; its far half is hidden by the shadow
          const yd = y / Gm.k,
            rd = Math.sqrt(x * x + yd * yd);
          if (rd > Gm.Rin * 0.92 && rd < Gm.Rout && (y > 0 || rho > Rs * 1.02)) {
            const e = emit(Gm, rd, x / rd, yd / rd, 0);
            if (e > 0.01) {
              const D = 1 + 0.6 * (-x / rd) * Math.sqrt(Gm.Rin / rd),
                s = (rd - Gm.Rin) / (Gm.Rout - Gm.Rin),
                c = colour(s, D),
                v = e * D * D * 3.6;
              r += c[0] * v;
              g += c[1] * v;
              bl += c[2] * v;
            }
          }
          // the far side's light, bent over the top and under the bottom of the shadow
          if (rho > Rs && rho * rho < reach2 && lensOn > 0) {
            const vert = Math.abs(y / rho),
              sl = (rho - Rs * 1.04) / (Rs * (y < 0 ? 0.95 : 0.5));
            if (sl > 0 && sl < 1) {
              const rl = Gm.Rin + sl * (Gm.Rout - Gm.Rin) * 0.75,
                top = y < 0 ? 1 : 0.6;
              const e2 =
                emit(Gm, rl, ((y < 0 ? 1 : -1) * x) / rho, ((y < 0 ? 1 : -1) * y) / rho, 1) *
                (0.25 + 0.75 * smooth(0.05, 0.55, vert)) *
                top *
                lensOn *
                (1 - sl * 0.5);
              if (e2 > 0.01) {
                const D2 = 1 + 0.5 * (-x / rho) * (y < 0 ? 1 : -1) * 0.6,
                  c2 = colour(sl * 0.75, D2),
                  v2 = e2 * D2 * 3.6;
                r += c2[0] * v2;
                g += c2[1] * v2;
                bl += c2[2] * v2;
              }
            }
          }
          // photon ring
          const pr2 = (rho - Rs * 1.03) / (Rs * 0.03),
            ring =
              pr2 * pr2 < 6 ? Math.exp(-pr2 * pr2) * ringOn * (0.75 + 0.25 * noise(Math.atan2(y, x) * 3, t * 0.5)) : 0;
          if (ring > 0.02) {
            const Dr = 1 + (0.35 * -x) / rho;
            r += 1.3 * ring * Dr;
            g += 1.15 * ring * Dr;
            bl += 0.95 * ring * Dr;
          }
          // shadow: nothing but the near disk crosses it
          if (rho < Rs && !(rd > Gm.Rin * 0.92 && rd < Gm.Rout && y > 0)) {
            F.fput(i, j, 0, 0, 0, 0);
            keep[at + 1] = -1;
            continue;
          }
          if (r + g + bl > 0.03) {
            F.fput(i, j, r, g, bl, 0);
            keep[at] = r;
            keep[at + 1] = g;
            keep[at + 2] = bl;
          }
        }
      // streams of hot matter: always circling, slowly sinking, streaked along their path
      const spOn = F.seg(0.5, 1),
        nS = Math.round(90 + 140 * F.opt.density);
      while (sparks.length < nS)
        sparks.push({
          r: Gm.Rin * (1.3 + Math.random() * 6),
          phi: Math.random() * 6.283,
          b: 0.4 + Math.random() * 0.8,
        });
      for (let sq = 0; sq < sparks.length; sq++) {
        const P = sparks[sq],
          wv = 1.4 * Math.pow(Gm.Rin / P.r, 1.5);
        P.phi -= dt * wv * 1.25;
        P.r -= dt * Rs * 0.05 * Math.pow(Gm.Rin / P.r, 1.2);
        if (P.r < Gm.Rin) {
          P.r = Gm.Rin * (4 + Math.random() * 4);
          P.phi = Math.random() * 6.283;
        }
        const cph = Math.cos(P.phi),
          sph = Math.sin(P.phi),
          Dp = 1 + 0.6 * -cph * Math.pow(Gm.Rin / P.r, 0.5);
        const lxs = cph * P.r,
          lys = sph * P.r * Gm.k;
        if (sph < 0 && Math.abs(lxs) < Rs * 1.02 && Math.abs(lys) < Rs) continue; // behind the shadow
        const X2 = Gm.cx + lxs * ca - lys * sa,
          Y2 = Gm.cy + lxs * sa + lys * ca,
          wsp = P.b * Dp * Dp * spOn * Math.pow(Gm.Rin / P.r, 0.6) * 0.9;
        const c3 = colour((P.r - Gm.Rin) / (Gm.Rout - Gm.Rin), Dp);
        F.fadd((X2 / fcell) | 0, (Y2 / fcell) | 0, c3[0] * wsp, c3[1] * wsp, c3[2] * wsp, wsp > 0.9 ? G['='] : G['-']);
      }
      // matter dropped in by a press spirals down the disk and flares at the edge
      for (let bq = blobs.length - 1; bq >= 0; bq--) {
        const B = blobs[bq];
        B.life += dt;
        B.phi -= dt * 1.6 * Math.pow(Gm.Rin / B.r, 1.5);
        B.r -= dt * Rs * 0.35 * (Gm.Rin / B.r);
        if (B.r < Gm.Rin * 0.95) {
          blobs.splice(bq, 1);
          continue;
        }
        for (let tl = 0; tl < 14; tl++) {
          const ph2 = B.phi + tl * 0.05,
            lx = Math.cos(ph2) * B.r,
            ly = Math.sin(ph2) * B.r * Gm.k,
            bx2 = Gm.cx + lx * ca - ly * sa,
            by2 = Gm.cy + lx * sa + ly * ca,
            w2 = (1 - tl / 14) * 1.4 * (1 + 2 * smooth(Gm.Rin * 1.4, Gm.Rin, B.r));
          if (Math.sin(ph2) < 0 && Math.abs(lx) < Rs) continue;
          F.fadd((bx2 / fcell) | 0, (by2 / fcell) | 0, w2 * 1.3, w2 * 1.15, w2, tl ? G['-'] : G['*']);
        }
      }
    },
  };
}
