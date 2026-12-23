import { createElement as h, useState } from 'react';
import * as React from 'react';
import { findZones, KINDS } from './data.js';
import { WD } from './dither.js';
import { widgetHTML } from './render.js';
import { BracketLink } from '../ui/bracket-link.js';
import { Opt } from '../ui/controls.js';

function CitySearch(p) {
  const st = useState(''),
    q = st[0],
    setQ = st[1],
    res = findZones(q);
  return h(
    'div',
    {
      className: 'csearch',
      onClick(e) {
        e.stopPropagation();
      },
    },
    h('input', {
      autoFocus: true,
      value: q,
      placeholder: 'Search a city',
      onChange(e) {
        setQ(e.target.value);
      },
      onKeyDown(e) {
        e.stopPropagation();
        if (e.key === 'Escape') p.close();
        if (e.key === 'Enter' && res[0]) p.pick(res[0]);
      },
    }),
    h(
      'ul',
      null,
      res.map((z) =>
        h(
          'li',
          {
            key: z.tz + z.n,
            onMouseDown(e) {
              e.preventDefault();
              p.pick(z);
            },
          },
          h('span', null, z.n),
          h('small', null, z.tz),
        ),
      ),
    ),
    h('button', { type: 'button', className: 'cclose', onClick: p.close }, 'esc'),
  );
}

function Widget(p) {
  const w = p.w,
    des = KINDS[w.k].d;
  const wgRef = React.useRef(null),
    bodyRef = React.useRef(null),
    cvRef = React.useRef(null),
    an = React.useRef({ p: 0 });
  const pn = useState(false),
    pane = pn[0],
    setPane = pn[1];
  const want = p.edit || p.show !== false;
  React.useLayoutEffect(() => {
    const t = an.current;
    t.wg = wgRef.current;
    t.body = bodyRef.current;
    t.cv = cvRef.current;
    t.key = `${w.k} ${w.d}`;
    t.dur = p.dur;
    t.onPane = setPane;
    if (!t.wg) return;
    // nothing shows before its entrance: a widget waiting for the page's intro is fully cut away
    if (t.p === 0) {
      t.body.style.clipPath = WD.NONE;
    }
    if (want && t.p < 1) {
      if (t.p === 0) t.body.style.clipPath = WD.NONE;
      WD.run(t, 1, t.p === 0 ? (p.i || 0) * 60 : 0);
    } else if (!want && t.p > 0)
      WD.run(t, -1, (p.i || 0) * 40, () => {
        if (p.onGone) p.onGone();
      });
  }, [want]);
  React.useEffect(() => {
    const t = an.current;
    return () => {
      WD.stop(t);
    };
  }, []);
  // a new design or size starts the entrance again for that widget only
  React.useLayoutEffect(() => {
    const t = an.current;
    if (!t.wg || !want) return;
    t.key = `${w.k} ${w.d}`;
    t.p = 0;
    t.body.style.clipPath = WD.NONE;
    WD.run(t, 1, 0);
  }, [w.d, w.z]);
  return h(
    'div',
    {
      className: `wg ${w.z} k-${w.k}${p.edit ? ' editing' : ''}${p.sel ? ' sel' : ''}${p.lift ? ' lifted' : ''}${p.show === false && !p.edit ? ' hid' : ''}`,
      'data-object': pane || p.edit ? 'flush' : null,
      'data-leaving': want ? null : '',
      'data-snap': p.lift ? '' : null,
      ref: wgRef,
      'data-id': w.id,
      'data-idx': p.i,
      onPointerDown: p.edit
        ? (e) => {
            if (e.button || e.target.closest('button')) return;
            p.grab(e, w);
          }
        : null,
      tabIndex: p.edit ? 0 : null,
      'aria-label': p.edit ? `${KINDS[w.k].n}, ${des.find((d) => d[0] === w.d)[1]}, size ${w.z}` : null,
      onKeyDown: p.edit
        ? (e) => {
            const z = e.key.toUpperCase();
            if (e.key === 'Delete' || e.key === 'Backspace') p.remove();
            else if (['S', 'M', 'L'].includes(z)) p.setZ(z);
            else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') p.nudge(-1);
            else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') p.nudge(1);
            else if (e.key === 'Enter') p.select();
            else return;
            e.preventDefault();
          }
        : null,
    },
    h('div', {
      className: 'wgi',
      ref: bodyRef,
      dangerouslySetInnerHTML: { __html: widgetHTML(w, p.s, p.now, p.fc, p.ics) },
    }),
    h('canvas', { className: 'wgfx', ref: cvRef, 'aria-hidden': true }),
    p.adding ? h(CitySearch, { close: p.closeAdd, pick: p.pickCity }) : null,
    p.edit
      ? h(
          'button',
          { type: 'button', className: 'wx', title: 'Remove', 'aria-label': 'Remove', onClick: p.remove },
          '\u00d7',
        )
      : null,
    p.edit
      ? h(
          'button',
          {
            type: 'button',
            className: 'wsize',
            title: `Size ${w.z}. Drag to change`,
            'aria-label': `Size ${w.z}, next size`,
            onPointerDown: p.stretch,
          },
          h(
            'svg',
            { viewBox: '0 0 12 12', width: 12, height: 12, 'aria-hidden': true },
            h('path', {
              d: 'M11 4.5V11H4.5M11 11L1.5 1.5M1 6V1h5',
              fill: 'none',
              stroke: 'currentColor',
              strokeWidth: 1.5,
            }),
          ),
        )
      : null,
  );
}

const SPAN = { S: [1, 1], M: [2, 1], L: [2, 2] };
const AREA = { S: 1, M: 2, L: 4 };

// the squares of the grid, as they are taken now, and what the widget in hand would add
function RoomMap({ used, total, cols, plus }) {
  return h(
    'span',
    { className: 'map', style: { gridTemplateColumns: `repeat(${cols}, 7px)` }, 'aria-hidden': true },
    Array.from({ length: total }, (_, i) => h('i', { key: i, className: i < used ? 'f' : i < used + plus ? 'n' : '' })),
  );
}

// Every widget there is: the kind on the left, its designs on the right at the size they will have.
// With a widget of the page selected, the same panel changes that one instead of adding.
function Picker(p) {
  const { kind, size, sel } = p;
  const des = KINDS[kind].d;
  const used = p.list.reduce((n, w) => n + AREA[w.z], 0);
  const free = p.total - used;
  const fits = AREA[size] <= free;
  const [hot, setHot] = useState(null);
  const [cw, ch] = SPAN[size].map((n) => n * 168 + (n - 1) * 14);
  const wide = size !== 'S' && des.length < 3;
  const box = wide ? 350 : 216;
  const k = Math.min(1, (box - (size === 'S' ? 24 : 0)) / cw);
  const frameH = wide ? (size === 'L' ? 230 : 168) : size === 'S' ? 192 : Math.max(128, ch * k);
  const scale = wide && size === 'L' ? frameH / ch : k;
  return h(
    'section',
    {
      className: 'wpick surface',
      role: 'dialog',
      'aria-label': 'Widgets',
      style: p.style,
      'data-object': '',
      'data-own-glass': '',
    },
    h(
      'header',
      null,
      h('h2', null, 'Widgets'),
      h(
        'span',
        { className: 'wroom' },
        `${used} of ${p.total} squares`,
        h(RoomMap, { used, total: p.total, cols: p.cols, plus: hot && !sel ? AREA[size] : 0 }),
      ),
    ),
    h(
      'nav',
      { className: 'wkinds', role: 'tablist', 'aria-label': 'Widgets' },
      Object.keys(KINDS).map((id) => {
        const n = p.list.filter((w) => w.k === id).length;
        return h(
          'button',
          {
            key: id,
            type: 'button',
            role: 'tab',
            'aria-selected': id === kind,
            className: id === kind ? 'on' : '',
            title: n ? `${n} on the page` : null,
            onClick: () => p.setKind(id),
          },
          KINDS[id].n,
          n ? h('small', null, n) : null,
        );
      }),
    ),
    h(
      'div',
      { className: 'wshow' },
      h(
        'div',
        { className: 'wbar' },
        h('span', null, sel ? 'Change this widget' : fits ? 'Add to the page' : `No room for size ${size}`),
        h(Opt, {
          label: 'Size',
          value: size,
          options: ['S', 'M', 'L'].map((v) => ({ v, label: v })),
          onChange: p.setSize,
        }),
      ),
      h(
        'div',
        { className: `wcards${wide ? ' one' : ''}` },
        des.map(([d, name]) => {
          const on = sel && sel.k === kind && sel.d === d;
          const add = () => (sel ? p.change({ d }) : fits && p.add(kind, d));
          return h(
            'div',
            {
              key: d,
              className: `wcard${on ? ' on' : ''}`,
              onPointerEnter() {
                setHot(d);
                p.hover(!sel && fits ? { k: kind, d, z: size, n: name } : null);
              },
              onPointerLeave() {
                setHot(null);
                p.hover(null);
              },
              onPointerDown(e) {
                if (e.button || e.target.closest('button')) return;
                if (sel || !fits) {
                  if (sel) add();
                  return;
                }
                p.grab(e, { id: `w${Date.now()}`, k: kind, d, z: size }, add);
              },
            },
            h(
              'div',
              { className: 'wframe', style: { height: `${frameH}px` } },
              h('div', {
                className: `wg ${size}`,
                style: { width: `${cw}px`, height: `${ch}px`, zoom: scale },
                dangerouslySetInnerHTML: {
                  __html: `<div class="wgi">${widgetHTML({ k: kind, d, z: size }, p.s, p.now, p.fc, p.ics)}</div>`,
                },
              }),
            ),
            h(
              'div',
              { className: 'wcap' },
              h('span', null, name),
              on
                ? h('em', null, 'In use')
                : fits || sel
                  ? h(
                      BracketLink,
                      { size: 'sm', onClick: add, title: `${sel ? 'Use' : 'Add'} ${name}` },
                      sel ? 'Use' : 'Add',
                    )
                  : null,
            ),
          );
        }),
      ),
    ),
    h(
      'footer',
      null,
      h('p', null, sel ? 'Drag its corner to resize, drag it to move.' : 'Drag one where you want it, or press Add.'),
      sel ? h('button', { type: 'button', className: 'sbtn', onClick: p.removeSel }, 'Remove') : null,
      h('button', { type: 'button', className: 'sbtn', disabled: !p.canUndo, onClick: p.undo }, 'Undo'),
      h('button', { type: 'button', className: 'sbtn', onClick: p.cancel }, 'Cancel'),
      h('button', { type: 'button', className: 'sbtn on', onClick: p.save }, 'Save layout'),
    ),
  );
}

export { CitySearch, Widget, Picker };
