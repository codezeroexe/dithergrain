import { createElement as h, useState } from 'react';
import * as React from 'react';
import { findZones, KINDS } from './data.js';
import { WD } from './dither.js';
import { widgetHTML } from './render.js';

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
      className: `wg ${w.z} k-${w.k}${p.edit ? ' editing' : ''}${p.over ? ' over' : ''}${p.lift ? ' lifted' : ''}${p.show === false && !p.edit ? ' hid' : ''}`,
      'data-object': pane || p.edit ? 'flush' : null,
      'data-leaving': want ? null : '',
      'data-snap': p.lift ? '' : null,
      ref: wgRef,
      'data-id': w.id,
      'data-idx': p.i,
      onPointerDown: p.edit
        ? (e) => {
            if (e.button || e.target.closest('.wedit')) return;
            p.grab(e, `move:${p.i}`);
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
          'div',
          { className: 'wedit' },
          h(
            'button',
            { type: 'button', className: 'wd-des', title: 'Next design', onClick: p.cycleD },
            h('span', null, des.find((d) => d[0] === w.d)[1]),
            h('i', null, des.length > 1 ? '\u203a' : ''),
          ),
          ['S', 'M', 'L'].map((z) =>
            h(
              'button',
              {
                key: z,
                type: 'button',
                className: `wd-z${w.z === z ? ' on' : ''}`,
                title: `Size ${z}`,
                onClick() {
                  p.setZ(z);
                },
              },
              z,
            ),
          ),
          h('button', { type: 'button', className: 'wd-x', title: 'Remove', onClick: p.remove }, '\u00d7'),
        )
      : null,
  );
}

// the panel of every widget, to drag onto the page while editing
function Tray(p) {
  const items = [];
  Object.keys(KINDS).forEach((k) => {
    KINDS[k].d.forEach((d) => {
      items.push({ k, d: d[0], n: `${KINDS[k].n} \u00b7 ${d[1]}` });
    });
  });
  return h(
    'div',
    { className: 'wtray', 'data-object': '', 'data-own-glass': '' },
    h(
      'div',
      { className: 'wtray-hd' },
      h('b', null, 'Widgets'),
      h('span', null, 'Drag a widget onto a free square or onto another widget. Click to add at the end.'),
      h(
        'div',
        { className: 'wtray-act' },
        h('button', { type: 'button', className: 'sbtn', onClick: p.cancel }, 'Cancel'),
        h('button', { type: 'button', className: 'sbtn on', onClick: p.save }, 'Save layout'),
      ),
    ),
    h(
      'div',
      { className: 'wtray-list' },
      items.map((it) =>
        h(
          'div',
          {
            key: it.k + it.d,
            className: 'wtile',
            onPointerDown(e) {
              if (e.button) return;
              p.grab(e, `new:${it.k}:${it.d}`, () => {
                p.add(it.k, it.d);
              });
            },
          },
          h(
            'div',
            { className: 'wprev' },
            h('div', {
              className: 'wg S',
              dangerouslySetInnerHTML: { __html: widgetHTML({ k: it.k, d: it.d, z: 'S' }, p.s, p.now, p.fc, p.ics) },
            }),
          ),
          h('small', null, it.n),
        ),
      ),
    ),
  );
}

export { CitySearch, Widget, Tray };
