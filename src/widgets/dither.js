// how each design enters: one ordered pass per design (rows in reading order, typed lines,
// centre-out digits, rising piles), the same 820 ms and the same glyph ramp as the page

// ---- 3.1 widget dither: each design resolves in its own order (approved study, 820 ms, 6 px cells).
// Hidden cells are cut with a clip-path of row runs, never painted over; glyphs sit on a clear canvas.
const WD = (() => {
  const DUR = 820,
    CELL = 6,
    RAMP = '.:-=+*#%@',
    SCR = '01+-*:=/<>';
  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  const hash = (i) => {
    const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  const transparent = (c) => !c || c === 'transparent' || /rgba\([^)]*,\s*0\)$/.test(c);
  // a picture fills along its own length once the figure stands; the rest reads top to bottom
  const read = (c) => (c.in('.gr') ? 0.3 + 0.6 * c.L('.gr').u : 0.72 * c.v + 0.28 * c.u);
  const hd = (c) => (c.in('.hd') ? 0.06 * c.u + 0.02 : null);
  const ctr = (c, sel) => {
    const l = c.L(sel);
    return Math.min(1, Math.hypot(l.u - 0.5, (l.v - 0.5) * 0.6) * 1.6);
  };
  const D = {
    'weather A': {
      name: 'Weather · Today',
      o: 'Header, then the temperature rises from its baseline, then the hourly strip fills left to right in hour order.',
      f: (c) =>
        hd(c) ??
        (c.in('.big')
          ? 0.12 + 0.3 * (1 - c.L('.big').v)
          : c.in('.cells')
            ? 0.45 + 0.5 * c.i('.cells > div') + 0.05 * c.L('.cells > div').v
            : c.in('.m')
              ? 0.3 + 0.15 * c.v
              : read(c)),
    },
    'weather B': {
      name: 'Weather · Week',
      o: 'Header, then one day at a time in calendar order; inside a day, high before low.',
      f: (c) =>
        hd(c) ?? (c.in('.cells > div') ? 0.12 + 0.78 * c.i('.cells > div') + 0.1 * c.L('.cells > div').v : read(c)),
    },
    'todo A': {
      name: 'To-do · List',
      o: 'Header, then each row top to bottom like a list being written; the checkbox lands just before its text.',
      f: (c) => hd(c) ?? (c.in('li') ? 0.12 + 0.7 * c.i('ul.td li') + 0.16 * c.L('li').u : read(c)),
    },
    'todo B': {
      name: 'To-do · Terminal',
      o: 'Typed: lines in order, characters left to right, with a hard leading edge (low noise) like a cursor.',
      noise: 0.04,
      f: (c) =>
        hd(c) ??
        (c.in('.wterm > div') ? 0.1 + 0.85 * (c.i('.wterm > div') * 0.8 + c.L('.wterm > div').u * 0.2) : read(c)),
    },
    'timer A': {
      name: 'Timer · Digits',
      o: 'Header, then the digits grow from their centre outward; the progress bar and controls follow left to right.',
      f: (c) =>
        hd(c) ??
        (c.in('.big')
          ? 0.12 + 0.45 * ctr(c, '.big')
          : c.in('.bar') || c.in('.tb')
            ? 0.62 + 0.33 * c.u
            : 0.6 + 0.3 * c.v),
    },
    'timer B': {
      name: 'Timer · Sand',
      o: 'Grains settle: the bottom of the sand fills first and the pile builds upward, with a loose grain-like edge.',
      noise: 0.3,
      f: (c) => hd(c) ?? (c.in('.dots') ? 0.1 + 0.75 * (1 - c.L('.dots').v) : c.in('.tb') ? 0.85 + 0.1 * c.u : read(c)),
    },
    'day A': {
      name: 'Day and year · Day',
      o: 'Header and time, then the 24 hour dots in hour order, so the day replays up to now.',
      f: (c) =>
        hd(c) ?? (c.in('.dots') ? 0.3 + 0.65 * c.i('.dots i') : c.in('.big') ? 0.1 + 0.2 * c.u : 0.2 + 0.1 * c.u),
    },
    'day B': {
      name: 'Day and year · Year',
      o: 'Months or days in order; each month bar fills from the bottom, the letters come last.',
      f: (c) =>
        hd(c) ??
        (c.in('.dots')
          ? 0.12 + 0.82 * c.i('.dots i')
          : c.in('.fill > div:first-child > div')
            ? 0.12 + 0.6 * c.i('.fill > div:first-child > div') + 0.2 * (1 - c.L('.fill > div:first-child > div').v)
            : c.in('.m')
              ? 0.88 + 0.1 * c.u
              : read(c)),
    },
    'clock A': {
      name: 'Clock · Digits',
      o: 'Header, then the time grows from its centre outward; week/day cells, the seconds bar and the seconds label follow.',
      f: (c) =>
        hd(c) ??
        (c.in('.big')
          ? 0.1 + 0.45 * ctr(c, '.big')
          : c.in('.cells')
            ? 0.5 + 0.2 * c.i('.cells > div')
            : 0.65 + 0.3 * c.u),
    },
    'clock B': {
      name: 'Clock · Ring',
      o: 'The minute ring sweeps clockwise from twelve; the time in the middle resolves as the sweep passes; cities follow on M.',
      f: (c) => {
        if (c.in('svg')) {
          const l = c.L('.ring');
          let a = Math.atan2(l.u - 0.5, -(l.v - 0.5)) / (Math.PI * 2);
          if (a < 0) a += 1;
          return 0.05 + 0.7 * a;
        }
        if (c.in('.ring')) return 0.35 + 0.4 * ctr(c, '.ring');
        return hd(c) ?? (c.in('.ev') ? 0.55 + 0.4 * c.i('.ev') : read(c));
      },
    },
    'clock C': {
      name: 'Clock · World',
      o: 'Local time first, then one city row at a time, name before time.',
      f: (c) =>
        hd(c) ??
        (c.in('.big')
          ? 0.1 + 0.25 * c.u
          : c.in('.ev')
            ? 0.35 + 0.55 * c.i('.ev') + 0.1 * c.L('.ev').u
            : 0.3 + 0.1 * c.u),
    },
    'clock D': {
      name: 'Clock · Words',
      o: 'The dim letter grid scatters in first, then the lit words land in reading order, so the sentence is the last thing to form.',
      noise: 0.1,
      f: (c) =>
        c.in('.wc b') ? 0.55 + 0.42 * c.i('.wc b') : c.in('.wc') ? 0.05 + 0.45 * c.h : (hd(c) ?? 0.5 + 0.45 * read(c)),
    },
    'cal A': {
      name: 'Calendar · Next',
      o: 'Header, then the event name types left to right, then its time, then the later events in order.',
      f: (c) =>
        hd(c) ??
        (c.in('.big')
          ? 0.12 + 0.38 * c.L('.big').u + 0.05 * c.L('.big').v
          : c.in('.ev')
            ? 0.62 + 0.33 * c.i('.ev')
            : 0.5 + 0.1 * c.u),
    },
    'cal B': {
      name: 'Calendar · Agenda',
      o: 'Header, then events top to bottom in time order, time before title.',
      f: (c) => hd(c) ?? (c.in('.ev') ? 0.12 + 0.7 * c.i('.ev') + 0.15 * c.L('.ev').u : read(c)),
    },
    'cal C': {
      name: 'Calendar · Month',
      o: "Weekday letters, then dates in date order like a calendar being filled in; today's filled cell lands last (fill-to-select).",
      f: (c) =>
        hd(c) ??
        (c.in('.cal span.t')
          ? 0.97
          : c.in('.cal span.h')
            ? 0.1 + 0.08 * c.i('.cal span.h')
            : c.in('.cal span')
              ? 0.2 + 0.68 * c.i('.cal span:not(.h)')
              : c.in('.ev')
                ? 0.9
                : c.in('.mcal')
                  ? 0.55 + 0.4 * c.v
                  : read(c)),
    },
  };

  function prep(t) {
    const wg = t.wg,
      base = wg.getBoundingClientRect(),
      k = base.width / (wg.offsetWidth || 1) || 1;
    t.w = wg.offsetWidth;
    t.h = wg.offsetHeight;
    const cols = Math.ceil(t.w / CELL),
      rows = Math.ceil(t.h / CELL),
      n = cols * rows;
    const owner = new Array(n).fill(wg),
      ink = new Uint8Array(n),
      big = new Uint8Array(n),
      col = new Array(n).fill(null);
    const mark = (r, el, isInk, color) => {
      const x0 = Math.max(0, Math.floor((r.left - base.left) / k / CELL)),
        x1 = Math.min(cols - 1, Math.floor((r.right - base.left - 0.01) / k / CELL));
      const y0 = Math.max(0, Math.floor((r.top - base.top) / k / CELL)),
        y1 = Math.min(rows - 1, Math.floor((r.bottom - base.top - 0.01) / k / CELL));
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const i = y * cols + x;
          owner[i] = el;
          if (isInk) {
            ink[i] = 1;
            col[i] = color;
          }
        }
    };
    t.body.querySelectorAll('*').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const cs = getComputedStyle(el),
        fill = el.tagName === 'rect' ? cs.fill : cs.backgroundColor;
      const shape =
        (el.tagName === 'rect' || el.tagName === 'I' || el.classList.contains('t') || el.classList.contains('on')) &&
        !transparent(fill) &&
        fill !== 'none';
      mark(r, el, shape, shape ? fill : null);
    });
    const walker = document.createTreeWalker(t.body, NodeFilter.SHOW_TEXT);
    const rg = document.createRange();
    let tn;
    while ((tn = walker.nextNode())) {
      if (!tn.nodeValue.trim()) continue;
      const el = tn.parentElement,
        color = getComputedStyle(el).color;
      rg.selectNodeContents(tn);
      Array.prototype.forEach.call(rg.getClientRects(), (r) => {
        mark(
          { left: r.left, right: r.right, top: r.top + r.height * 0.12, bottom: r.bottom - r.height * 0.12 },
          el,
          true,
          color,
        );
      });
    }
    const lists = new Map(),
      rects = new Map();
    const list = (sel) => {
      if (!lists.has(sel)) lists.set(sel, Array.prototype.slice.call(t.body.querySelectorAll(sel)));
      return lists.get(sel);
    };
    const rectOf = (el) => {
      if (!rects.has(el)) rects.set(el, el.getBoundingClientRect());
      return rects.get(el);
    };
    const spec = D[t.key] || {},
      nz = spec.noise != null ? spec.noise : 0.18,
      root = t.body;
    const T = new Float32Array(n),
      TP = new Float32Array(n),
      H = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      ((i) => {
        const x = i % cols,
          y = (i / cols) | 0,
          el = owner[i],
          hh = hash(i + t.w * 7 + t.h);
        const cx = base.left + (x + 0.5) * CELL * k,
          cy = base.top + (y + 0.5) * CELL * k;
        const c = {
          u: (x + 0.5) / cols,
          v: (y + 0.5) / rows,
          el,
          h: hh,
          in(sel) {
            if (el === wg) return false;
            const m = el.closest(sel);
            return !!m && root.contains(m);
          },
          i(sel) {
            const L = list(sel),
              m = el.closest(sel),
              q = L.indexOf(m);
            return L.length > 1 && q >= 0 ? q / (L.length - 1) : 0;
          },
          L(sel) {
            const m = el.closest(sel);
            if (!m) return { u: 0.5, v: 0.5 };
            const r = rectOf(m);
            return {
              u: Math.min(1, Math.max(0, (cx - r.left) / r.width)),
              v: Math.min(1, Math.max(0, (cy - r.top) / r.height)),
            };
          },
        };
        let o;
        try {
          o = spec.f ? spec.f(c) : read(c);
        } catch {
          o = read(c);
        }
        if (!(o >= 0)) o = read(c);
        T[i] = Math.min(1, Math.max(0, (1 - nz) * Math.min(1, o) + nz * hh));
        TP[i] = 0.5 * hash(i * 3 + 17) + 0.5 * (0.72 * c.v + 0.28 * c.u);
        H[i] = hh;
        if (ink[i] && el.closest && el.closest('.big')) big[i] = 1;
      })(i);
    }
    const cv = t.cv,
      dpr = Math.min(2, devicePixelRatio || 1) * k;
    cv.width = Math.ceil(t.w * dpr);
    cv.height = Math.ceil(t.h * dpr);
    cv.style.width = `${t.w}px`;
    cv.style.height = `${t.h}px`;
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    t.m = { cols, rows, n, ink, big, col, T, TP, H, ctx };
  }
  const NONE = 'polygon(0 0,0 0,0 0)';
  function runs(m, ok, w) {
    let d = '',
      all = true,
      any = false;
    for (let y = 0; y < m.rows; y++) {
      let x = 0;
      while (x < m.cols) {
        if (!ok(y * m.cols + x)) {
          all = false;
          x++;
          continue;
        }
        const s0 = x;
        while (x < m.cols && ok(y * m.cols + x)) x++;
        any = true;
        const px = s0 * CELL,
          pw = Math.min(w, x * CELL) - px;
        d += `M${px} ${y * CELL}h${pw}v${CELL}h${-pw}z`;
      }
    }
    return all ? 'none' : any ? `path("${d}")` : NONE;
  }
  function draw(t, time) {
    const m = t.m,
      p = t.p,
      ctx = m.ctx;
    const sOf = (i) => (p - 0.1 - 0.62 * m.T[i]) / 0.28,
      spOf = (i) => (p - 0.35 * m.TP[i]) / 0.25;
    t.body.style.clipPath = p >= 1 ? '' : p <= 0 ? NONE : runs(m, (i) => sOf(i) >= 0.82, t.w);
    if (t.onPane) t.onPane(p > 0);
    ctx.clearRect(0, 0, t.w, t.h);
    if (p <= 0 || p >= 1) return;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '500 8.5px "Geist Mono", monospace';
    const f = (time / 70) | 0;
    for (let i = 0; i < m.n; i++) {
      const x = (i % m.cols) * CELL + CELL / 2;
      const y = ((i / m.cols) | 0) * CELL + CELL / 2;
      let s;
      if (m.ink[i]) {
        s = sOf(i);
        if (m.big[i]) {
          const gx = i % m.cols,
            gy = (i / m.cols) | 0;
          if (s > 0 && s < 0.82 && !(gx & 1) && !(gy & 1)) {
            ctx.font = '600 14px "Geist Mono", monospace';
            ctx.fillStyle = m.col[i];
            if (s < 0.25) {
              ctx.globalAlpha = 0.35 + s;
              ctx.fillText(RAMP[(s * 12) | 0], x + CELL / 2, y + CELL / 2);
            } else {
              ctx.globalAlpha = 0.6 + 0.4 * s;
              ctx.fillText(SCR[(hash(i * 5 + f) * SCR.length) | 0], x + CELL / 2, y + CELL / 2);
            }
            ctx.font = '500 8.5px "Geist Mono", monospace';
          }
          continue;
        }
        if (s > 0 && s < 0.82) {
          ctx.fillStyle = m.col[i];
          if (s < 0.25) {
            ctx.globalAlpha = 0.3 + s;
            ctx.fillText(RAMP[(s * 12) | 0], x, y);
          } else {
            ctx.globalAlpha = 0.55 + 0.45 * s;
            ctx.fillText(SCR[(hash(i * 5 + f) * SCR.length) | 0], x, y);
          }
          continue;
        }
        if (s >= 0.82) continue;
      }
      const sp = spOf(i);
      if (sp > 0 && sp < 0.6 && m.H[i] < 0.45) {
        ctx.globalAlpha = 0.18 + 0.3 * sp;
        ctx.fillStyle = '#a1a1a1';
        ctx.fillText(sp < 0.3 ? '.' : ':', x, y);
      }
    }
    ctx.globalAlpha = 1;
  }
  // t: { wg, body, cv, key, p }; dir 1 in, -1 out
  function run(t, dir, delay, done) {
    cancelAnimationFrame(t.raf);
    clearTimeout(t.tm);
    if (RM.matches) {
      t.p = dir > 0 ? 1 : 0;
      t.body.style.clipPath = dir > 0 ? '' : NONE;
      t.onPane && t.onPane(dir > 0);
      done && done();
      return;
    }
    t.tm = setTimeout(() => {
      try {
        prep(t);
      } catch {
        t.p = dir > 0 ? 1 : 0;
        t.body.style.clipPath = dir > 0 ? '' : NONE;
        t.onPane && t.onPane(dir > 0);
        done && done();
        return;
      }
      let t0 = null;
      const p0 = t.p;
      const dur = t.dur || DUR;
      const tick = () => {
        const now = performance.now();
        if (t0 === null) t0 = now;
        t.p = Math.min(1, Math.max(0, p0 + (dir * (now - t0)) / dur));
        draw(t, now);
        if ((dir > 0 && t.p < 1) || (dir < 0 && t.p > 0)) t.raf = requestAnimationFrame(tick);
        else done && done();
      };
      t.raf = requestAnimationFrame(tick);
    }, delay || 0);
  }
  function stop(t) {
    cancelAnimationFrame(t.raf);
    clearTimeout(t.tm);
  }
  return { run, stop, NONE };
})();

export { WD };
