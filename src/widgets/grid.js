import { createElement as h, useState, useEffect } from 'react';
import * as React from 'react';
import { useICS, icsList } from './calendar.js';
import { area, DEF, KINDS } from './data.js';
import { useNow } from '../lib/time.js';
import { useForecast } from './forecast.js';
import { Widget, Tray } from './widget.js';

// the grid, as widgets.css draws it: one square and the space between two
const UNIT = 168;
const GAP = 14;
const STEP = UNIT + GAP;

function Grid(p) {
  const { s, set } = p;
  const es = useState(null),
    draft = es[0],
    setDraft = es[1],
    editing = !!draft;
  useEffect(() => {
    if (!editing) return;
    function esc(e) {
      if (e.key === 'Escape') setDraft(null);
    }
    addEventListener('keydown', esc);
    return () => {
      removeEventListener('keydown', esc);
    };
  }, [editing]);
  const list = draft || s.widgets || [];
  // only a seconds bar or a running timer needs the seconds
  const now = useNow(list.some((w) => (w.k === 'clock' && w.d === 'A') || (w.k === 'timer' && s.wtimer?.end)));
  const fc = useForecast(list.some((w) => w.k === 'weather') ? s.city : null);
  const ics = useICS(list.some((w) => w.k === 'cal') ? icsList(s) : null);
  const ad = useState(null),
    adding = ad[0],
    setAdding = ad[1];
  const hv = useState(-2),
    over = hv[0],
    setOver = hv[1];
  useEffect(() => {
    function on() {
      setDraft((s.widgets || []).slice());
    }
    addEventListener('dg-wedit', on);
    return () => {
      removeEventListener('dg-wedit', on);
    };
  }, [s.widgets]);
  const ends = s.wtimer?.end || 0;
  useEffect(() => {
    if (!ends) return;
    const id = setTimeout(
      () => {
        set({ wtimer: { ...s.wtimer, end: 0, left: 0 } });
        p.done();
      },
      Math.max(0, ends - Date.now()),
    );
    return () => clearTimeout(id);
  }, [ends]);
  function put(l) {
    setDraft(l);
  }
  function drop(data, at) {
    setOver(-2);
    const l = list.slice();
    if (data.indexOf('move:') === 0) {
      const i = +data.slice(5);
      if (i === at) return;
      const x = l[i];
      if (at >= 0) {
        l[i] = l[at];
        l[at] = x;
      } else {
        l.splice(i, 1);
        l.push(x);
      }
    } else if (data.indexOf('new:') === 0) {
      const q = data.split(':'),
        nw = { id: `w${Date.now()}`, k: q[1], d: q[2], z: 'S' };
      if (at >= 0) l.splice(at, 0, nw);
      else l.push(nw);
    }
    put(l);
  }
  // pointer drag: works with mouse, pen and touch, and never fights the buttons
  const dragRef = React.useRef(null);
  function targetAt(x, y) {
    const els = document.elementsFromPoint(x, y);
    for (let i = 0; i < els.length; i++) {
      const t = els[i];
      if (t.classList && t.classList.contains('wghost')) continue;
      const c = t.closest && t.closest('[data-idx],[data-slot]');
      if (c && c.closest('.wgrid')) return c.hasAttribute('data-idx') ? +c.getAttribute('data-idx') : -1;
    }
    return -2;
  }
  function grab(e, data, click) {
    const sx = e.clientX;
    const sy = e.clientY;
    const src = e.currentTarget;
    let ghost = null;
    let moved = false;
    function mv(ev) {
      if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 6) return;
      if (!moved) {
        moved = true;
        const r = src.getBoundingClientRect();
        ghost = src.cloneNode(true);
        ghost.classList.add('wghost');
        ghost.style.width = `${r.width}px`;
        ghost.style.height = `${r.height}px`;
        ghost._dx = sx - r.left;
        ghost._dy = sy - r.top;
        document.body.appendChild(ghost);
        if (data.indexOf('move:') === 0) setLift(+data.slice(5));
      }
      ghost.style.transform = `translate(${ev.clientX - ghost._dx}px,${ev.clientY - ghost._dy}px)`;
      setOver(targetAt(ev.clientX, ev.clientY));
      dragRef.current = targetAt(ev.clientX, ev.clientY);
    }
    function up(ev) {
      removeEventListener('pointermove', mv);
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', up);
      if (ghost) ghost.remove();
      setLift(-1);
      if (!moved) {
        setOver(-2);
        click && click();
        return;
      }
      const t = targetAt(ev.clientX, ev.clientY);
      if (t === -2) {
        setOver(-2);
        return;
      }
      drop(data, t);
    }
    addEventListener('pointermove', mv);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
  }
  const lf = useState(-1);
  const lift = lf[0];
  const setLift = lf[1];
  const rt = useState(0);
  const bump = rt[1];
  useEffect(() => {
    const f = () => {
      bump((n) => n + 1);
    };
    addEventListener('resize', f);
    const t1 = setTimeout(f, 60),
      t2 = setTimeout(f, 1600),
      t3 = setTimeout(f, 4000);
    const ro = window.ResizeObserver && document.querySelector('main.main') ? new ResizeObserver(f) : null;
    ro && ro.observe(document.querySelector('main.main'));
    return () => {
      removeEventListener('resize', f);
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      ro && ro.disconnect();
    };
  }, []);
  // fit: the grid scales down so every square shows, beside the clock block and above the panel
  // room: everything right of (or left of, or under) the clock block, measured, so the grid never covers it
  const Z = window.DG_Z || 1,
    vw = innerWidth / Z,
    vh = innerHeight / Z,
    aa0 = area(s);
  const hbRef = React.useRef(null),
    hbAt = React.useRef(-1);
  const hb =
    hbAt.current === rt[0] && hbRef.current
      ? hbRef.current
      : ((hbAt.current = rt[0]),
        (hbRef.current = (() => {
          const m = document.querySelector('main.main');
          if (!m) return null;
          let L = 1e9,
            R = -1e9,
            T = 1e9,
            B = -1e9;
          Array.prototype.forEach.call(m.querySelectorAll('.gone *'), (g) => {
            if ((g.children.length && g.tagName !== 'INPUT') || g.tagName === 'CANVAS') return;
            let r = g.getBoundingClientRect();
            if (r.width < 2 || r.height < 2 || r.width > innerWidth * 0.9) return;
            if (g.tagName === 'INPUT') {
              const sb = g.closest('.search');
              if (sb) r = sb.getBoundingClientRect();
            }
            L = Math.min(L, r.left / Z);
            R = Math.max(R, r.right / Z);
            T = Math.min(T, r.top / Z);
            B = Math.max(B, r.bottom / Z);
          });
          return R > L ? { l: L, r: R, t: T, b: B } : null;
        })()));
  const sideRoom = hb
    ? aa0 === 'right'
      ? vw - hb.r - 64
      : aa0 === 'left'
        ? hb.l - 64
        : Math.min(hb.l, vw - hb.r) - 48
    : vw * 0.5 - 64;
  const aa =
      (aa0 === 'right' || aa0 === 'left' || aa0 === 'sides') &&
      sideRoom < (aa0 === 'sides' ? UNIT : 2 * STEP - GAP) * 0.7
        ? 'below'
        : aa0,
    trayH = editing ? 250 : 0,
    wide = aa === 'below' || aa === 'above';
  const gc = wide ? 6 : aa === 'sides' ? 2 : vw >= 1400 ? 4 : 2,
    gr = wide ? 2 : 4;
  const cellsUsed = list.reduce((n, w) => n + ({ S: 1, M: 2, L: 4 }[w.z] || 1), 0),
    rowsUsed = wide ? gr : Math.max(1, Math.ceil(cellsUsed / gc) + (list.some((w) => w.z === 'L') && gc === 2 ? 0 : 0));
  const needW = gc * STEP - GAP,
    needH = Math.max(gr, rowsUsed) * STEP - GAP;
  const roomW = wide ? vw - 64 : sideRoom,
    topEl = document.querySelector('.top'),
    topB = topEl ? topEl.getBoundingClientRect().bottom / Z : 60,
    roomH = wide
      ? (hb ? (aa === 'below' ? vh - hb.b - 110 : hb.t - Math.max(110, topB + 24)) : vh * 0.42) - trayH * 0.5
      : vh - 2 * Math.max(75, topB + 16) - trayH;
  const FLOOR = Math.min(1, Math.max(0.72, 0.72 / Z)),
    fit0 = Math.min(1, roomW / needW, roomH / needH),
    fit = Math.max(FLOOR, fit0);
  const capRows = wide ? gr : Math.max(1, Math.floor((roomH / fit + GAP) / STEP)),
    cap = gc * (aa === 'sides' ? 2 : 1) * capRows;
  function act(e) {
    if (editing) return;
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const a = el.getAttribute('data-act');
    const todos = (s.todos || []).slice(),
      t = Object.assign({}, DEF.wtimer, s.wtimer);
    if (a === 'city-set') p.settings('Date and weather');
    else if (a === 'cal-set') p.settings('Widgets');
    else if (a === 'city-add') {
      const wg = el.closest('.wg');
      setAdding(wg && wg.getAttribute('data-id'));
    } else if (a.indexOf('city-del:') === 0) {
      const tz = a.slice(9);
      set({
        cities: String(s.cities || '')
          .split('\n')
          .filter((l) => l.split(',').slice(1).join(',').trim() !== tz)
          .join('\n'),
      });
    } else if (a.indexOf('todo-del:') === 0) {
      e.stopPropagation();
      todos.splice(+a.slice(9), 1);
      set({ todos });
    } else if (a.indexOf('todo:') === 0) {
      const i = +a.slice(5);
      todos[i] = Object.assign({}, todos[i], { d: !todos[i].d });
      set({ todos });
    } else if (a === 't:go')
      set({
        wtimer: t.end
          ? Object.assign(t, { left: t.end - Date.now(), end: 0 })
          : Object.assign(t, { end: Date.now() + (t.left || t.min * 60000), left: 0 }),
      });
    else if (a === 't:25' || a === 't:50') set({ wtimer: { min: +a.slice(2), end: 0, left: 0 } });
    else if (a === 't:reset') set({ wtimer: { min: t.min, end: 0, left: 0 } });
  }
  function key(e) {
    if (e.target.getAttribute && e.target.getAttribute('data-act') === 'todo-add') {
      e.stopPropagation();
      if (e.key === 'Enter' && e.target.value.trim()) {
        set({ todos: (s.todos || []).concat([{ t: e.target.value.trim(), d: false }]) });
        e.target.value = '';
        setTimeout(() => {
          document.querySelectorAll('.wg ul.td').forEach((u) => {
            u.scrollTop = u.scrollHeight;
            const i = u.querySelector('.tadd');
            i && i.focus();
          });
        }, 30);
      }
    }
  }
  if (!editing && (!s.widgetsOn || !list.length)) return null;
  const a = aa,
    face = s.widgetFace === 'main' || !s.widgetFace ? s.clock : s.widgetFace;
  function item(w, i) {
    return h(Widget, {
      key: w.id,
      show: p.show,
      dur: p.dur,
      w,
      i,
      s,
      now,
      fc,
      ics,
      edit: editing,
      over: over === i,
      lift: lift === i,
      grab,
      adding: adding === w.id,
      closeAdd() {
        setAdding(null);
      },
      pickCity(z) {
        set({ cities: `${(String(s.cities || '').trim() ? `${String(s.cities).trim()}\n` : '') + z.n}, ${z.tz}` });
        setAdding(null);
      },
      cycleD() {
        const ds = KINDS[w.k].d.map((d) => d[0]),
          l = list.slice();
        l[i] = Object.assign({}, w, { d: ds[(ds.indexOf(w.d) + 1) % ds.length] });
        put(l);
      },
      setZ(z) {
        const l = list.slice();
        l[i] = Object.assign({}, w, { z });
        put(l);
      },
      remove() {
        put(list.filter((_, j) => j !== i));
      },
    });
  }
  const cols = (sub) =>
    h(
      'div',
      { className: 'wcol', style: { '--cols': gc } },
      sub.map((x) => item(x[0], x[1])),
      editing ? slots(sub) : null,
    );
  function slots(sub) {
    const used = sub.reduce((n, x) => n + ({ S: 1, M: 2, L: 4 }[x[0].z] || 1), 0),
      out = [];
    for (let k = used; k < gc * gr; k++)
      out.push(h('div', { key: `slot${k}`, 'data-slot': '', className: `wslot${over === -1 ? ' over' : ''}` }));
    return out;
  }
  let idx = list.map((w, i) => [w, i]),
    usedC = 0,
    hidden = 0;
  if (!editing)
    idx = idx.filter((x) => {
      const c = { S: 1, M: 2, L: 4 }[x[0].z] || 1;
      if (usedC + c > cap) {
        hidden++;
        return false;
      }
      usedC += c;
      return true;
    });
  const body =
    a === 'sides' ? [cols(idx.filter((x) => x[1] % 2 === 0)), cols(idx.filter((x) => x[1] % 2 === 1))] : [cols(idx)];
  return h(
    React.Fragment,
    null,
    h(
      'div',
      {
        className: `wgrid at-${a}${editing ? ' is-edit' : ''}`,
        style: Object.assign(
          { zoom: fit, '--fit': fit },
          editing
            ? wide
              ? a === 'below'
                ? { bottom: `${270 / fit}px` }
                : { top: `${84 / fit}px` }
              : { top: `${((vh - trayH) / 2 + 30) / fit}px` }
            : null,
          p.faceStyle ? p.faceStyle(face) : null,
        ),
        onClick: act,
        onKeyDown: key,
      },
      body.map((b, i) => h(React.Fragment, { key: i }, b)),
      hidden
        ? h(
            'div',
            { className: 'wmore', 'aria-live': 'polite' },
            `${hidden + (hidden === 1 ? ' widget needs' : ' widgets need')} a larger window`,
          )
        : null,
    ),
    editing
      ? h(
          'div',
          { className: 'wgrid-tray', style: p.faceStyle ? p.faceStyle(face) : null },
          h(Tray, {
            s,
            now,
            fc,
            ics,
            grab,
            add(k, d) {
              put(list.concat([{ id: `w${Date.now()}`, k, d, z: 'S' }]));
            },
            cancel() {
              setDraft(null);
            },
            save() {
              set({ widgets: list, widgetsOn: true });
              setDraft(null);
              p.toast && p.toast('Layout saved');
            },
          }),
        )
      : null,
  );
}

export { Grid };
