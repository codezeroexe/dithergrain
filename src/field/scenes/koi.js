import { G } from '../glyphs.js';
import { rng, clamp, noise, smooth, hash, angd } from '../math.js';

// ---- Koi pond -------------------------------------------------------------------
// Top-down, in characters only. Each koi's spine follows the path its head took, with a
// travelling wave that grows toward the tail, so the whole body swings in an S as it swims.
// The body is laid down cell by cell along the spine: dense characters that travel with the
// fish, coloured by its variety's markings. Fins and the long tail are fans of hatched strokes
// that trail and sway behind the body's motion.
export default function (F) {
  let fish = [],
    pads = [],
    food = [],
    ripples = [];
  const C = {
    white: [0.96, 0.94, 0.9],
    red: [1.0, 0.27, 0.1],
    orange: [1.0, 0.5, 0.16],
    black: [0.2, 0.21, 0.24],
    gold: [1.0, 0.76, 0.3],
    silver: [0.86, 0.9, 0.96],
    bronze: [0.78, 0.52, 0.3],
    blue: [0.48, 0.6, 0.74],
    cream: [1.0, 0.93, 0.82],
  };
  const KINDS = [
    'kohaku',
    'showa',
    'tancho',
    'sanke',
    'ogon',
    'kohaku',
    'asagi',
    'chagoi',
    'platinum',
    'sanke',
    'kohaku',
  ];
  const BASE = {
    kohaku: C.white,
    tancho: C.white,
    sanke: C.white,
    showa: C.black,
    ogon: C.gold,
    platinum: C.silver,
    chagoi: C.bronze,
    asagi: C.blue,
  };
  const FINC = {
    kohaku: C.cream,
    tancho: C.cream,
    sanke: C.cream,
    showa: [0.8, 0.78, 0.74],
    ogon: C.gold,
    platinum: C.silver,
    chagoi: C.bronze,
    asagi: [0.75, 0.82, 0.9],
  };
  const SCALE = [G['0'], G['%'], G['#'], G['@'], G['0'], G['%'], G['8'], G['O'], G['#'], G['0']];
  function marks(kind, r) {
    // patches: u along (0 head, 1 tail), v across (-1..1), ragged edges
    const m = [];

    let i;
    let n;
    function patch(u0, u1, col, side, sz) {
      m.push({
        u: u0 + r() * (u1 - u0),
        v: side == null ? (r() - 0.5) * 0.9 : side,
        ru: sz * (0.7 + r() * 0.6),
        rv: 0.6 + r() * 0.6,
        c: col,
        s: r() * 40,
      });
    }
    if (kind === 'kohaku') {
      n = 2 + ((r() * 3) | 0);
      patch(0.03, 0.1, C.red, 0, 0.08);
      for (i = 1; i < n; i++) patch(0.2, 0.72, C.red, null, 0.1);
    }
    if (kind === 'tancho') m.push({ u: 0.07, v: 0, ru: 0.05, rv: 0.55, c: C.red, s: 0 });
    if (kind === 'sanke') {
      patch(0.04, 0.1, C.red, 0, 0.07);
      for (i = 0; i < 3; i++) patch(0.2, 0.7, C.red, null, 0.09);
      for (i = 0; i < 5; i++) patch(0.25, 0.8, C.black, null, 0.035);
    }
    if (kind === 'showa') {
      for (i = 0; i < 3; i++) patch(0.06, 0.7, C.red, null, 0.1);
      for (i = 0; i < 3; i++) patch(0.12, 0.75, C.white, (r() < 0.5 ? -1 : 1) * 0.7, 0.07);
    }
    if (kind === 'asagi') {
      for (i = 0; i < 6; i++)
        m.push({ u: 0.14 + i * 0.1, v: (i % 2 ? 1 : -1) * 0.95, ru: 0.07, rv: 0.35, c: C.orange, s: i });
    }
    return m;
  }
  function newFish(i) {
    const r = rng(1000 + i * 7919 + ((Math.random() * 1e6) | 0)),
      kind = KINDS[i % KINDS.length];
    const sc = clamp(Math.min(F.W, F.H) / 900, 0.55, 1.3);
    const f = {
      x: F.W * (0.1 + r() * 0.8),
      y: F.H * (0.1 + r() * 0.8),
      a: r() * 6.28,
      v: 20,
      L: (230 + r() * 110) * sc,
      kind,
      marks: marks(kind, r),
      seed: r() * 50,
      trail: [],
      ph: r() * 6,
      beat: 0,
      burst: r() * 2,
      depth: r(),
      row: r() * 6,
      sway: 0,
      scare: 0,
    };
    resetTrail(f);
    return f;
  }
  function resetTrail(f) {
    f.trail = [];
    for (let k = 0; k < 200; k++) f.trail.push([f.x - Math.cos(f.a) * k * 2, f.y - Math.sin(f.a) * k * 2]);
  }
  function newPad(i) {
    const r = rng(77 + i * 131);
    return {
      x: r() * F.W,
      y: r() * F.H,
      r: (26 + r() * 34) * clamp(Math.min(F.W, F.H) / 900, 0.6, 1.2),
      a: r() * 6.28,
      vx: 0,
      vy: 0,
      spin: (r() - 0.5) * 0.05,
      flower: r() < 0.35,
    };
  }
  function build() {
    const n = Math.min(3, Math.round(2 + F.opt.density));
    fish = [];
    for (var i = 0; i < n; i++) fish.push(newFish(i));
    pads = [];
    const np = Math.round((F.W * F.H) / 200000) + 3;
    for (i = 0; i < np; i++) pads.push(newPad(i));
  }
  build();
  const N = 22;
  function spine(f) {
    // points at equal arc length along the head's path, plus the swimming wave
    const pts = [[f.trail[0][0], f.trail[0][1]]];

    const need = f.L / N;
    let acc = 0;
    let prev = f.trail[0];
    let i;
    for (i = 1; i < f.trail.length && pts.length <= N; i++) {
      const p = f.trail[i];
      let dx = p[0] - prev[0];
      let dy = p[1] - prev[1];
      let d = Math.sqrt(dx * dx + dy * dy);
      while (d > 0 && acc + d >= need && pts.length <= N) {
        const u = (need - acc) / d,
          q = [prev[0] + dx * u, prev[1] + dy * u];
        pts.push(q);
        prev = q;
        dx = p[0] - prev[0];
        dy = p[1] - prev[1];
        d = Math.sqrt(dx * dx + dy * dy);
        acc = 0;
      }
      acc += d;
      prev = p;
    }
    while (pts.length <= N) {
      const l = pts[pts.length - 1],
        l2 = pts[pts.length - 2] || [l[0] + 1, l[1]];
      pts.push([2 * l[0] - l2[0], 2 * l[1] - l2[1]]);
    }
    const tan = [];
    for (i = 0; i <= N; i++) {
      const a = pts[Math.max(0, i - 1)],
        b = pts[Math.min(N, i + 1)],
        tx = a[0] - b[0],
        ty = a[1] - b[1],
        tl = Math.sqrt(tx * tx + ty * ty) || 1;
      tan.push([tx / tl, ty / tl]);
    }
    const amp0 = 0.35 + 0.65 * f.beat,
      out = [];
    for (i = 0; i <= N; i++) {
      const s = i / N,
        amp = f.L * (0.008 + 0.075 * s * s) * amp0,
        w = Math.sin(f.ph - s * 5.2);
      out.push([pts[i][0] - tan[i][1] * amp * w, pts[i][1] + tan[i][0] * amp * w]);
    }
    // tangents again, from the swimming body
    const t2 = [];
    for (i = 0; i <= N; i++) {
      const a2 = out[Math.max(0, i - 1)],
        b2 = out[Math.min(N, i + 1)],
        ux = a2[0] - b2[0],
        uy = a2[1] - b2[1],
        ul = Math.sqrt(ux * ux + uy * uy) || 1;
      t2.push([ux / ul, uy / ul]);
    }
    return { p: out, t: t2 };
  }
  const BODYU = 0.84;
  function width(u, L) {
    // half width
    const W = L * 0.115;
    if (u < 0.12) return W * (0.5 + 0.5 * Math.sin(((u / 0.12) * Math.PI) / 2));
    if (u < 0.32) return W;
    const k = (u - 0.32) / (BODYU - 0.32);
    return W * Math.max(0.2, 1 - 0.8 * Math.pow(k, 1.15));
  }
  function at(sp, u) {
    const x = clamp(u, 0, 1) * N,
      i = Math.min(N - 1, Math.floor(x)),
      k = x - i;
    const a = sp.p[i],
      b = sp.p[i + 1],
      ta = sp.t[i],
      tb = sp.t[i + 1];
    const tx = ta[0] + (tb[0] - ta[0]) * k,
      ty = ta[1] + (tb[1] - ta[1]) * k,
      tl = Math.sqrt(tx * tx + ty * ty) || 1;
    return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, tx: tx / tl, ty: ty / tl };
  }
  function dirCh(dx, dy) {
    // a stroke character for a direction on screen
    const an = Math.atan2(dy, dx),
      q = (((an / Math.PI) * 4 + 8.5) | 0) % 4;
    return q === 0 ? G['-'] : q === 1 ? G['\\'] : q === 2 ? G['|'] : G['/'];
  }
  // a fan of hatched strokes from a root: rays between angles a0..a1 (screen radians), each
  // bending sideways by `bend` toward its tip
  function fan(root, a0, a1, rays, len, col, bright, bend, lenOf) {
    const fcell = F.c / 2,
      step = fcell * 0.55;
    for (let k = 0; k < rays; k++) {
      const s = rays > 1 ? k / (rays - 1) : 0.5,
        an = a0 + (a1 - a0) * s,
        ln = len * (lenOf ? lenOf(s) : 1);
      const ca = Math.cos(an);
      const sa = Math.sin(an);
      let px = root[0];
      let py = root[1];
      for (let d = step; d < ln; d += step) {
        const e = d / ln,
          bx = -sa * bend * e * e,
          by = ca * bend * e * e;
        const x = root[0] + ca * d + bx,
          y = root[1] + sa * d + by,
          b = bright * (1 - 0.55 * e);
        F.fput((x / fcell) | 0, (y / fcell) | 0, col[0] * b, col[1] * b, col[2] * b, dirCh(x - px, y - py));
        px = x;
        py = y;
      }
    }
  }
  function drawFish(f) {
    const sp = spine(f),
      L = f.L,
      fcell = F.c / 2,
      base = BASE[f.kind] || C.white,
      finc = FINC[f.kind] || C.cream;
    const dim = (0.8 + 0.2 * (1 - f.depth)) * F.seg(0.1, 0.4);
    // its shadow on the pond floor
    const off = 10 * F.U;
    for (let i = 1; i < N - 2; i++) {
      const sq = sp.p[i];
      F.dim(((sq[0] + off) / F.c) | 0, ((sq[1] + off * 1.3) / F.c) | 0, 0.35);
    }
    // tail: a long two-lobed fan that sways after the body
    const e = at(sp, BODYU),
      back = Math.atan2(-e.ty, -e.tx),
      sw = Math.sin(f.ph - 5.9) * 0.5 * (0.4 + 0.6 * f.beat) + f.sway;
    const TL = L * 0.34,
      bend = Math.sin(f.ph - 7.2) * L * 0.07 * (0.5 + f.beat);
    fan([e.x, e.y], back + sw - 0.48, back + sw + 0.48, 11, TL, finc, 0.55 * dim, bend, (s) => {
      const c = Math.abs(s - 0.5) * 2;
      return 0.55 + 0.45 * c * c + 0.12 * (1 - c);
    });
    // pelvic fins
    const pv = at(sp, 0.52),
      pw = width(0.52, L),
      hb = Math.atan2(-pv.ty, -pv.tx);
    for (var sd = -1; sd <= 1; sd += 2)
      fan(
        [pv.x - pv.ty * sd * pw * 0.7, pv.y + pv.tx * sd * pw * 0.7],
        hb - sd * 0.5,
        hb - sd * 0.95,
        4,
        L * 0.1,
        finc,
        0.42 * dim,
        0,
      );
    // pectoral fins: big paddles that row slowly and fold in when the fish bursts
    const pc = at(sp, 0.21),
      pcw = width(0.21, L),
      hb2 = Math.atan2(-pc.ty, -pc.tx),
      row = 0.5 + 0.5 * Math.sin(f.row);
    for (sd = -1; sd <= 1; sd += 2) {
      const spread = (0.55 + 0.75 * row) * (1 - 0.55 * f.beat),
        root = [pc.x - pc.ty * sd * pcw * 0.85, pc.y + pc.tx * sd * pcw * 0.85];
      const pcol = f.kind === 'showa' ? [0.82, 0.8, 0.76] : finc;
      fan(root, hb2 - sd * 0.25, hb2 - sd * (0.25 + spread), 7, L * 0.19, pcol, 0.5 * dim, -sd * L * 0.03 * row);
      if (f.kind === 'showa')
        fan(root, hb2 - sd * 0.25, hb2 - sd * (0.25 + spread), 7, L * 0.06, C.black, 0.9 * dim, 0);
    }
    // body: laid down cell by cell along the spine, characters fixed to the fish
    const step = fcell * 0.5,
      nu = Math.ceil((L * BODYU) / step);
    for (let a = 0; a <= nu; a++) {
      const u = (a / nu) * BODYU,
        q = at(sp, u),
        w = width(u, L),
        nv = Math.ceil(w / step);
      // the head is rounded: pull its first cells in
      for (let b2 = -nv; b2 <= nv; b2++) {
        const v = b2 * step;
        if (Math.abs(v) > w) continue;
        const vn = v / w,
          x = q.x - q.ty * v,
          y = q.y + q.tx * v;
        let col = base;
        for (let m = 0; m < f.marks.length; m++) {
          const mk = f.marks[m],
            du = (u - mk.u) / mk.ru,
            dv = (vn - mk.v) / mk.rv;
          if (du * du + dv * dv + 0.35 * noise(u * 18 + mk.s, vn * 3 + mk.s) < 1) col = mk.c;
        }
        const round = Math.sqrt(1 - vn * vn);
        let sh = (0.68 + 0.42 * round) * dim * (1 - 0.25 * smooth(0.6, 0.84, u));
        if (Math.abs(vn) < 0.14 && u > 0.12 && u < 0.7) sh *= 1.08; // light down the back
        const edge = Math.abs(vn) > 0.82,
          ch = edge
            ? hash(a, b2 + 50) < 0.5
              ? G['o']
              : G['%']
            : SCALE[(hash(a + (f.seed | 0) * 13, b2 + 31) * SCALE.length) | 0];
        F.fput((x / fcell) | 0, (y / fcell) | 0, col[0] * sh, col[1] * sh, col[2] * sh, ch);
      }
    }
    // eyes
    const ey = at(sp, 0.06),
      ew = width(0.06, L) * 0.7;
    for (sd = -1; sd <= 1; sd += 2)
      F.fput(((ey.x - ey.ty * sd * ew) / fcell) | 0, ((ey.y + ey.tx * sd * ew) / fcell) | 0, 0.05, 0.05, 0.06, G['o']);
  }
  function steer(f, dt, t) {
    let tx = 0;
    let ty = 0;
    const margin = Math.min(F.W, F.H) * 0.08;
    const wa = noise(f.seed, t * 0.12) * 2.2;
    tx += Math.cos(f.a + wa);
    ty += Math.sin(f.a + wa);
    const ax = f.x + Math.cos(f.a) * f.L * 0.8,
      ay = f.y + Math.sin(f.a) * f.L * 0.8;
    if (ax < margin) tx += ((margin - ax) / margin) * 3;
    if (ax > F.W - margin) tx -= ((ax - F.W + margin) / margin) * 3;
    if (ay < margin) ty += ((margin - ay) / margin) * 3;
    if (ay > F.H - margin) ty -= ((ay - F.H + margin) / margin) * 3;
    for (var k = 0; k < fish.length; k++) {
      const o = fish[k];
      if (o === f) continue;
      // keep clear of the other fish's whole body, not just its head: look ahead and veer early,
      // and never let the head enter the other body
      const hx = f.x + Math.cos(f.a) * f.L * 0.5,
        hy = f.y + Math.sin(f.a) * f.L * 0.5;
      for (let tk = 0; tk < o.trail.length; tk += 8) {
        const tp = o.trail[tk],
          ex = hx - tp[0],
          ey = hy - tp[1],
          ed = Math.sqrt(ex * ex + ey * ey) + 1e-3,
          clear = (f.L + o.L) * 0.22;
        if (ed < clear * 2) {
          const push = (clear * 2 - ed) / clear;
          tx += (ex / ed) * push * 4;
          ty += (ey / ed) * push * 4;
        }
        const hx2 = f.x - tp[0],
          hy2 = f.y - tp[1],
          hd = Math.sqrt(hx2 * hx2 + hy2 * hy2) + 1e-3;
        if (hd < clear) {
          f.x += (hx2 / hd) * (clear - hd);
          f.y += (hy2 / hd) * (clear - hd);
          f.burst = Math.max(f.burst, 0.3);
        }
        if (tk * 2 > o.L * 1.2) break;
      }
    }
    // the pointer: a hand over the water makes a koi dart away
    if (F.pon > 0.3 && F.px > 0) {
      const pdx = f.x - F.px,
        pdy = f.y - F.py,
        pd = Math.sqrt(pdx * pdx + pdy * pdy) + 1;
      if (pd < 130) {
        tx += (pdx / pd) * 4;
        ty += (pdy / pd) * 4;
        if (f.scare <= 0) {
          f.burst = Math.max(f.burst, 0.9);
          f.scare = 2.5;
        }
      }
    }
    f.scare -= dt;
    let fdist = 1e9,
      ff = null;
    for (k = 0; k < food.length; k++) {
      const dx2 = food[k].x - f.x,
        dy2 = food[k].y - f.y,
        d2 = Math.sqrt(dx2 * dx2 + dy2 * dy2);
      if (d2 < fdist) {
        fdist = d2;
        ff = food[k];
      }
    }
    if (ff && fdist < 900) {
      tx += ((ff.x - f.x) / fdist) * 5;
      ty += ((ff.y - f.y) / fdist) * 5;
      f.burst = Math.max(f.burst, 0.4);
      if (fdist < f.L * 0.08) {
        ff.eaten = true;
        ripples.push({ x: ff.x, y: ff.y, t: 0, s: 0.5 });
      }
    }
    const want = Math.atan2(ty, tx),
      turn = angd(f.a, want),
      maxTurn = (0.32 + f.beat * 0.9 + (ff ? 0.5 : 0)) * dt;
    const dTurn = clamp(turn, -maxTurn, maxTurn);
    f.a += dTurn;
    f.sway += (clamp((-dTurn / Math.max(dt, 1e-3)) * 0.5, -0.5, 0.5) - f.sway) * Math.min(1, dt * 2); // the tail swings out of a turn
    f.burst -= dt;
    if (f.burst < -2.5 - Math.random() * 4) f.burst = 0.6 + Math.random() * 1.2;
    f.beat += ((f.burst > 0 ? 1 : 0) - f.beat) * Math.min(1, dt * 1.6);
    const vt = 16 + 62 * f.beat + (ff ? 26 : 0);
    f.v += (vt - f.v) * Math.min(1, dt * (vt > f.v ? 1.6 : 0.5)); // quick to speed up, slow to glide down
    f.ph += dt * (2.2 + 9 * f.beat) + Math.abs(dTurn) * 1.5;
    f.row += dt * (1.4 + 0.8 * (1 - f.beat));
    f.x += Math.cos(f.a) * f.v * dt;
    f.y += Math.sin(f.a) * f.v * dt;
    const h = f.trail[0];
    if (Math.abs(h[0] - f.x) + Math.abs(h[1] - f.y) > 2) {
      f.trail.unshift([f.x, f.y]);
      if (f.trail.length > 240) f.trail.pop();
    } else {
      h[0] = f.x;
      h[1] = f.y;
    }
    f.depth = 0.5 + 0.5 * noise(f.seed * 3, t * 0.05);
  }
  return {
    resize: build,
    gain: 1.0,
    strokes: true,
    noFill: true,
    prep() {
      ripples = [{ x: F.W * 0.5, y: F.H * 0.5, t: 0, s: 1.6 }];
      food = [];
      fish.forEach((f, i) => {
        const a = (i / fish.length) * 6.28 + Math.random() * 0.5,
          r = Math.max(F.W, F.H) * 0.55 + f.L;
        f.x = F.W / 2 + Math.cos(a) * r;
        f.y = F.H / 2 + Math.sin(a) * r;
        f.a = a + Math.PI + (Math.random() - 0.5) * 0.6;
        resetTrail(f);
        f.burst = 2 + Math.random();
      });
    },
    press(x, y) {
      for (let n = 0; n < 5; n++)
        food.push({ x: x + (Math.random() - 0.5) * 50, y: y + (Math.random() - 0.5) * 50, t: 0 });
      ripples.push({ x, y, t: 0, s: 1 });
    },
    step(dt, t) {
      const cols = F.cols,
        rows = F.rows,
        U = F.c / 12,
        lightOn = F.seg(0.05, 0.5);
      // water: dark, with caustic light drifting across the bottom
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < cols; i++) {
          const x = i * 0.085 * U,
            y = j * 0.12 * U;
          const c1 = noise(x + t * 0.07, y - t * 0.045, t * 0.12),
            ca = Math.pow(1 - Math.abs(c1), 8) * 0.16 * lightOn;
          if (ca > 0.05) F.add(i, j, 0.02 + ca * 0.55, 0.05 + ca * 1.25, 0.06 + ca * 1.2, ca > 0.1 ? G['~'] : G['-']);
          else if (hash(i, j) < 0.05) F.add(i, j, 0.03, 0.09, 0.09, G['.']);
        }
      const order = fish.slice().sort((a, b) => b.depth - a.depth);
      for (var k = 0; k < order.length; k++) {
        steer(order[k], dt, t);
        if (F.ent < 0.1) continue;
        drawFish(order[k]);
      }
      const g2 = F.paint();
      g2.lineWidth = 1.6;
      for (var q = ripples.length - 1; q >= 0; q--) {
        const rp = ripples[q];
        rp.t += dt;
        const life = 2.4 * rp.s,
          fade = 1 - rp.t / life;
        if (fade <= 0) {
          ripples.splice(q, 1);
          continue;
        }
        for (let ring = 0; ring < 3; ring++) {
          const R = rp.t * 110 * rp.s - ring * 16;
          if (R <= 0) continue;
          g2.globalAlpha = 0.5 * fade * fade * (1 - ring * 0.3);
          g2.strokeStyle = '#bfe8e0';
          g2.beginPath();
          g2.arc(rp.x, rp.y, R, 0, 7);
          g2.stroke();
        }
      }
      g2.globalAlpha = 1;
      for (q = food.length - 1; q >= 0; q--) {
        const fo = food[q];
        fo.t += dt;
        if (fo.eaten || fo.t > 16) {
          food.splice(q, 1);
          continue;
        }
        g2.globalAlpha = 1 - fo.t / 16;
        g2.fillStyle = '#e8a060';
        g2.beginPath();
        g2.arc(fo.x + Math.sin(fo.t + q) * 3, fo.y, 3, 0, 7);
        g2.fill();
      }
      g2.globalAlpha = 1;
      // lily pads on the surface, over the fish; nudged by fish that pass beneath
      const on = F.seg(0.1, 0.5);
      for (let p = 0; p < pads.length; p++) {
        const pd = pads[p];
        for (k = 0; k < fish.length; k++) {
          const dx = pd.x - fish[k].x,
            dy = pd.y - fish[k].y,
            d = Math.sqrt(dx * dx + dy * dy) + 1;
          if (d < pd.r + 25) {
            pd.vx += (dx / d) * 5 * dt;
            pd.vy += (dy / d) * 5 * dt;
            pd.spin += (Math.random() - 0.5) * 0.03 * dt;
          }
        }
        pd.vx = pd.vx * (1 - dt * 0.25) + 0.8 * dt;
        pd.vy *= 1 - dt * 0.25;
        pd.x += pd.vx * dt;
        pd.y += pd.vy * dt;
        pd.a += pd.spin * dt;
        pd.spin *= 1 - dt * 0.05;
        if (pd.x - pd.r > F.W) pd.x = -pd.r;
        if (pd.x + pd.r < 0) pd.x = F.W + pd.r;
        if (pd.y - pd.r > F.H) pd.y = -pd.r;
        if (pd.y + pd.r < 0) pd.y = F.H + pd.r;
        g2.globalAlpha = 0.9 * on;
        g2.fillStyle = '#2c5e2b';
        g2.beginPath();
        g2.moveTo(pd.x, pd.y);
        g2.arc(pd.x, pd.y, pd.r, pd.a + 0.16, pd.a + 6.12);
        g2.closePath();
        g2.fill();
        g2.strokeStyle = '#7ab866';
        g2.lineWidth = 2;
        g2.beginPath();
        g2.arc(pd.x, pd.y, pd.r - 1, pd.a + 0.16, pd.a + 6.12);
        g2.stroke();
        g2.strokeStyle = '#173a19';
        g2.lineWidth = 1.2;
        for (let vv = 1; vv < 9; vv++) {
          const va = pd.a + 0.25 + (vv / 9) * 5.78;
          g2.beginPath();
          g2.moveTo(pd.x, pd.y);
          g2.lineTo(pd.x + Math.cos(va) * pd.r * 0.92, pd.y + Math.sin(va) * pd.r * 0.92);
          g2.stroke();
        }
        if (pd.flower) {
          const fx = pd.x + Math.cos(pd.a + 3) * pd.r * 0.3,
            fy = pd.y + Math.sin(pd.a + 3) * pd.r * 0.3,
            pr = pd.r * 0.42;
          for (let pe = 0; pe < 8; pe++) {
            const pa = pd.a + (pe / 8) * 6.28;
            g2.fillStyle = pe % 2 ? '#ff9fbb' : '#ffd0de';
            g2.beginPath();
            g2.ellipse(fx + Math.cos(pa) * pr * 0.45, fy + Math.sin(pa) * pr * 0.45, pr * 0.5, pr * 0.2, pa, 0, 7);
            g2.fill();
          }
          g2.fillStyle = '#ffd84a';
          g2.beginPath();
          g2.arc(fx, fy, pr * 0.2, 0, 7);
          g2.fill();
        }
        g2.globalAlpha = 1;
      }
    },
  };
}
