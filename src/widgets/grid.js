import { createElement as h, useState, useEffect } from 'react';
import * as React from 'react';
import { useICS, icsList } from './calendar.js';
import { area, DEF } from './data.js';
import { onZoom } from '../lib/scale.js';
import { useNow } from '../lib/time.js';
import { useForecast } from './forecast.js';
import { Widget, Picker } from './widget.js';

// the grid, as widgets.css draws it: one square and the space between two
const UNIT = 168;
const GAP = 14;
const STEP = UNIT + GAP;

function Grid(p) {
  const { s, set } = p;
  // editing works on a draft; past drafts are kept for Undo
  const [draft, setDraft] = useState(null);
  const [past, setPast] = useState([]);
  const [selId, setSel] = useState(null);
  const [kind, setKind] = useState('weather');
  const [size, setSize] = useState('S');
  const [maybe, setMaybe] = useState(null);
  const editing = !!draft;
  function leave() {
    setDraft(null);
    setPast([]);
    setSel(null);
    setMaybe(null);
  }
  useEffect(() => {
    if (!editing) return;
    function esc(e) {
      if (e.key !== 'Escape') return;
      if (selId) setSel(null);
      else leave();
    }
    addEventListener('keydown', esc);
    return () => removeEventListener('keydown', esc);
  }, [editing, selId]);
  const list = draft || s.widgets || [];
  // only a seconds bar or a running timer needs the seconds
  const now = useNow(list.some((w) => (w.k === 'clock' && w.d === 'A') || (w.k === 'timer' && s.wtimer?.end)));
  const fc = useForecast(list.some((w) => w.k === 'weather') ? s.city : null);
  const ics = useICS(list.some((w) => w.k === 'cal') ? icsList(s) : null);
  const ad = useState(null),
    adding = ad[0],
    setAdding = ad[1];
  useEffect(() => {
    // with a widget's id the picker opens on that widget
    function on(e) {
      const w = (s.widgets || []).find((x) => x.id === e.detail);
      setDraft((s.widgets || []).slice());
      if (w) select(w);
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
  // one change to the draft, which Undo takes back
  function put(l) {
    setPast((h) => [...h.slice(-40), draft]);
    setDraft(l);
  }
  function select(w) {
    setSel(w.id);
    setKind(w.k);
    setSize(w.z);
  }
  function patch(id, o) {
    put(list.map((w) => (w.id === id ? { ...w, ...o } : w)));
  }
  // Drag: the others make room as you go, so what you see is what you get. A new widget joins the
  // page when it enters the grid and leaves with the pointer; a press without a move is a click.
  const live = React.useRef(null);
  live.current = draft;
  function grab(e, w, click) {
    const [sx, sy] = [e.clientX, e.clientY];
    const src = e.currentTarget.classList.contains('wg') ? e.currentTarget : e.currentTarget.querySelector('.wframe');
    const start = draft;
    const known = start.some((x) => x.id === w.id);
    let ghost = null;
    let last = null;
    const without = () => live.current.filter((x) => x.id !== w.id);
    const show = (l) => {
      live.current = l;
      setDraft(l);
    };
    function mv(ev) {
      if (!ghost) {
        if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 6) return;
        setMaybe(null);
        const from = src.classList.contains('wg') ? src : src.querySelector('.wg');
        const r = from.getBoundingClientRect();
        ghost = from.cloneNode(true);
        ghost.classList.add('wghost');
        const Z = r.width / from.offsetWidth;
        ghost.style.width = `${from.offsetWidth}px`;
        ghost.style.height = `${from.offsetHeight}px`;
        ghost.style.zoom = 1;
        ghost.style.transformOrigin = '0 0';
        ghost.at = [sx - r.left, sy - r.top, Z];
        document.body.appendChild(ghost);
        setLift(w.id);
      }
      const [dx, dy, Z] = ghost.at;
      ghost.style.transform = `translate(${ev.clientX - dx}px,${ev.clientY - dy}px) scale(${Z})`;
      const under = document.elementsFromPoint(ev.clientX, ev.clientY);
      const over = under.find((x) => x.closest?.('.wgrid') && !x.closest('.wghost') && !x.closest('.wpick'));
      if (!over) {
        last = null;
        if (!known && live.current.some((x) => x.id === w.id)) show(without());
        return;
      }
      const el = over.closest('.wg');
      const id = el ? el.dataset.id : 'slot';
      if (id === last || id === w.id) return;
      last = id;
      const l = without();
      const was = live.current.findIndex((x) => x.id === w.id);
      const to = id === 'slot' ? l.length : live.current.findIndex((x) => x.id === id);
      l.splice(was < 0 || to < 0 ? Math.max(0, to) : to, 0, w);
      show(l);
    }
    function up() {
      removeEventListener('pointermove', mv);
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', up);
      ghost?.remove();
      setLift(null);
      if (!ghost) return known ? select(w) : click?.();
      if (live.current !== start) setPast((h) => [...h.slice(-40), start]);
    }
    addEventListener('pointermove', mv);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
  }
  // the corner: pull it over the squares the widget should take; a press steps to the next size
  function stretch(e, w) {
    e.preventDefault();
    e.stopPropagation();
    const el = e.currentTarget.closest('.wg');
    const r = el.getBoundingClientRect();
    const unit = r.width / { S: 1, M: 2, L: 2 }[w.z];
    const start = draft;
    let z = w.z;
    let moved = false;
    select(w);
    function mv(ev) {
      if (Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) > 6) moved = true;
      if (!moved) return;
      const two = ev.clientX - r.left > unit * 1.4;
      const tall = ev.clientY - r.top > (r.height / (w.z === 'L' ? 2 : 1)) * 1.4;
      const next = two && tall ? 'L' : two ? 'M' : 'S';
      if (next === z) return;
      z = next;
      setSize(z);
      setDraft(start.map((x) => (x.id === w.id ? { ...x, z } : x)));
    }
    function up() {
      removeEventListener('pointermove', mv);
      removeEventListener('pointerup', up);
      if (!moved) {
        z = { S: 'M', M: 'L', L: 'S' }[w.z];
        setSize(z);
        setDraft(start.map((x) => (x.id === w.id ? { ...x, z } : x)));
      }
      if (z !== w.z) setPast((h) => [...h.slice(-40), start]);
    }
    addEventListener('pointermove', mv);
    addEventListener('pointerup', up);
  }
  const [lift, setLift] = useState(null);
  const rt = useState(0);
  const bump = rt[1];
  useEffect(() => {
    const f = () => {
      bump((n) => n + 1);
    };
    addEventListener('resize', f);
    const still = onZoom(f);
    const t1 = setTimeout(f, 60),
      t2 = setTimeout(f, 1600),
      t3 = setTimeout(f, 4000);
    const ro = window.ResizeObserver && document.querySelector('main.main') ? new ResizeObserver(f) : null;
    ro && ro.observe(document.querySelector('main.main'));
    return () => {
      removeEventListener('resize', f);
      still();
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
            if (g.closest('.tb-ruler')) return; // measured, never seen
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
    trayH = 0,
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
      sel: selId === w.id,
      lift: lift === w.id,
      grab,
      adding: adding === w.id,
      closeAdd() {
        setAdding(null);
      },
      pickCity(z) {
        set({ cities: `${(String(s.cities || '').trim() ? `${String(s.cities).trim()}\n` : '') + z.n}, ${z.tz}` });
        setAdding(null);
      },
      setZ(z) {
        patch(w.id, { z });
        if (selId === w.id) setSize(z);
      },
      select: () => select(w),
      stretch: (e) => stretch(e, w),
      nudge(d) {
        const l = list.slice();
        const to = Math.max(0, Math.min(l.length - 1, i + d));
        l.splice(to, 0, l.splice(i, 1)[0]);
        put(l);
      },
      remove() {
        put(list.filter((x) => x.id !== w.id));
        if (selId === w.id) setSel(null);
      },
    });
  }
  const cols = (sub, last = true) =>
    h(
      'div',
      { className: 'wcol', style: { '--cols': gc } },
      sub.map((x) => item(x[0], x[1])),
      editing && maybe && last
        ? h('div', { key: 'maybe', className: `wmaybe ${maybe.z}` }, h('span', null, maybe.n))
        : null,
      editing ? slots(sub, maybe && last ? { S: 1, M: 2, L: 4 }[maybe.z] : 0) : null,
    );
  function slots(sub, more) {
    const used = sub.reduce((n, x) => n + ({ S: 1, M: 2, L: 4 }[x[0].z] || 1), more),
      out = [];
    for (let k = used; k < gc * gr; k++) out.push(h('div', { key: `slot${k}`, 'data-slot': '', className: 'wslot' }));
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
    a === 'sides'
      ? [
          cols(
            idx.filter((x) => x[1] % 2 === 0),
            list.length % 2 === 0,
          ),
          cols(
            idx.filter((x) => x[1] % 2 === 1),
            list.length % 2 === 1,
          ),
        ]
      : [cols(idx)];
  return h(
    React.Fragment,
    null,
    h(
      'div',
      {
        className: `wgrid at-${a}${editing ? ' is-edit' : ''}`,
        style: Object.assign({ zoom: fit, '--fit': fit }, p.faceStyle ? p.faceStyle(face) : null),
        onClick: act,
        onContextMenu(e) {
          const el = e.target.closest('.wg');
          if (!el || editing || e.target.tagName === 'INPUT') return;
          e.preventDefault();
          dispatchEvent(new CustomEvent('dg-wedit', { detail: el.dataset.id }));
        },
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
      ? h(Picker, {
          s,
          now,
          fc,
          ics,
          list,
          grab,
          kind,
          size,
          sel: list.find((w) => w.id === selId),
          total: gc * gr * (aa === 'sides' ? 2 : 1),
          cols: aa === 'sides' ? gc * 2 : gc,
          style: { ...pickerPlace(aa, hb), ...(p.faceStyle ? p.faceStyle(face) : null) },
          canUndo: past.length > 0,
          setKind(k) {
            setKind(k);
            setSel(null);
          },
          setSize(z) {
            setSize(z);
            if (selId) patch(selId, { z });
          },
          hover: setMaybe,
          add: (k, d) => put([...list, { id: `w${Date.now()}`, k, d, z: size }]),
          change: (o) => patch(selId, o),
          removeSel() {
            put(list.filter((w) => w.id !== selId));
            setSel(null);
          },
          undo() {
            setDraft(past.at(-1));
            setPast(past.slice(0, -1));
          },
          cancel: leave,
          save() {
            set({ widgets: list, widgetsOn: true });
            leave();
            p.toast && p.toast('Layout saved');
          },
        })
      : null,
  );
}

// beside the grid, over the clock and search; never over a widget
function pickerPlace(at) {
  const tall = { top: '50%', transform: 'translateY(-50%)', height: 'min(720px, calc(var(--vh) - 48px))' };
  if (at === 'left') return { ...tall, right: 'var(--margin)' };
  if (at === 'sides') return { ...tall, left: '50%', transform: 'translate(-50%, -50%)' };
  const wide = { left: '50%', transform: 'translateX(-50%)', height: 'min(560px, calc(var(--vh) - 460px))' };
  if (at === 'below') return { ...wide, top: '24px' };
  if (at === 'above') return { ...wide, bottom: '24px' };
  return { ...tall, left: 'var(--margin)' };
}

export { Grid };
