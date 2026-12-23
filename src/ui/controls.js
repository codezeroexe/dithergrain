import { createElement as h, useRef, useState, useEffect } from 'react';

// ---- settings controls ------------------------------------------------------
// The panel's own controls, drawn here rather than taken from the library, so every row has the
// same height, the same outline and the same filled selection.
function Opt(p) {
  // a row of choices; the chosen one is filled
  const refs = useRef([]),
    n = p.options.length;
  return h(
    'div',
    {
      className: `opts${p.grid ? ' grid' : ''}`,
      role: 'radiogroup',
      'aria-label': p.label,
      style: p.grid ? { gridTemplateColumns: `repeat(${p.grid}, 1fr)` } : null,
    },
    p.options.map((o, i) => {
      const on = o.v === p.value;
      return h(
        'button',
        {
          key: o.v,
          type: 'button',
          role: 'radio',
          'aria-checked': on,
          tabIndex: on || (i === 0 && !p.options.some((x) => x.v === p.value)) ? 0 : -1,
          ref(el) {
            refs.current[i] = el;
          },
          className: `op${on ? ' on' : ''}`,
          style: o.style,
          title: o.title,
          onClick() {
            p.onChange(o.v);
          },
          onKeyDown(e) {
            const d =
              e.key === 'ArrowRight' || e.key === 'ArrowDown'
                ? 1
                : e.key === 'ArrowLeft' || e.key === 'ArrowUp'
                  ? -1
                  : 0;
            if (!d) return;
            e.preventDefault();
            const j = (i + d + n) % n;
            p.onChange(p.options[j].v);
            refs.current[j] && refs.current[j].focus();
          },
        },
        o.label,
      );
    }),
  );
}

function Tog(p) {
  // on or off
  return h(
    'button',
    {
      type: 'button',
      role: 'switch',
      'aria-checked': !!p.on,
      'aria-label': p.label,
      className: `tog${p.on ? ' on' : ''}`,
      onClick() {
        p.onChange(!p.on);
      },
    },
    h('i'),
  );
}

function Meter(p) {
  // a number, as a row of ticks: press or drag along it, or use the arrow keys
  const ref = useRef(null),
    N = 20;
  const fmt = p.format ? p.format(p.value) : String(p.value);
  function clamp(v) {
    return Math.max(p.min, Math.min(p.max, +(Math.round(v / p.step) * p.step).toFixed(4)));
  }
  function from(x) {
    const r = ref.current.getBoundingClientRect(),
      f = Math.max(0, Math.min(1, (x - r.left) / r.width));
    const v = clamp(p.min + f * (p.max - p.min));
    if (v !== p.value) p.onChange(v);
  }
  const on = Math.round(((p.value - p.min) / (p.max - p.min)) * N);
  return h(
    'div',
    { className: 'meter' },
    h(
      'div',
      {
        ref,
        className: 'mt',
        role: 'slider',
        tabIndex: 0,
        'aria-label': p.label,
        'aria-valuemin': p.min,
        'aria-valuemax': p.max,
        'aria-valuenow': p.value,
        'aria-valuetext': fmt,
        onPointerDown(e) {
          if (e.button) return;
          e.preventDefault();
          ref.current.focus();
          ref.current.setPointerCapture(e.pointerId);
          from(e.clientX);
        },
        onPointerMove(e) {
          if (ref.current.hasPointerCapture(e.pointerId)) from(e.clientX);
        },
        onKeyDown(e) {
          let d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
          if (e.key === 'Home') d = -1e9;
          if (e.key === 'End') d = 1e9;
          if (!d) return;
          e.preventDefault();
          p.onChange(clamp(p.value + d * p.step));
        },
      },
      Array.apply(null, Array(N)).map((_, i) =>
        h('i', { key: i, className: i < on ? (i === on - 1 ? 'on end' : 'on') : '' }),
      ),
    ),
    h('output', { className: 'mv' }, fmt),
  );
}

function Pick(p) {
  // a short menu, for lists too long to show as a row
  const o = useState(false),
    open = o[0],
    setOpen = o[1],
    up = useState(false),
    ref = useRef(null);
  const cur = p.options.find((x) => x.v === p.value) || p.options[0];
  useEffect(() => {
    if (!open) return;
    const r = ref.current.getBoundingClientRect();
    up[1](r.bottom + p.options.length * 34 + 16 > innerHeight);
    function off(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    function key(e) {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    }
    addEventListener('pointerdown', off, true);
    addEventListener('keydown', key, true);
    return () => {
      removeEventListener('pointerdown', off, true);
      removeEventListener('keydown', key, true);
    };
  }, [open]);
  function step(d) {
    const i = p.options.indexOf(cur),
      j = Math.max(0, Math.min(p.options.length - 1, i + d));
    p.onChange(p.options[j].v);
  }
  return h(
    'div',
    { className: `pick${open ? ' open' : ''}${up[0] ? ' up' : ''}`, ref },
    h(
      'button',
      {
        type: 'button',
        className: 'pk',
        'aria-haspopup': 'listbox',
        'aria-expanded': open,
        'aria-label': `${p.label}: ${cur.label}`,
        onClick() {
          setOpen(!open);
        },
        onKeyDown(e) {
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            step(1);
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            step(-1);
          }
        },
      },
      h('span', { style: cur.style }, cur.label),
      h(
        'svg',
        { viewBox: '0 0 12 12', width: 12, height: 12, 'aria-hidden': true },
        h('path', {
          d: 'M3 4.5 6 7.5 9 4.5',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.4,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }),
      ),
    ),
    open
      ? h(
          'ul',
          { className: 'pl', role: 'listbox', 'aria-label': p.label },
          p.options.map((x) =>
            h(
              'li',
              {
                key: x.v,
                role: 'option',
                'aria-selected': x.v === p.value,
                className: x.v === p.value ? 'on' : '',
                onClick() {
                  p.onChange(x.v);
                  setOpen(false);
                },
                style: x.style,
              },
              x.label,
            ),
          ),
        )
      : null,
  );
}

function opts(list) {
  return list.map((x) => (Array.isArray(x) ? { v: x[0], label: x[1] } : { v: x, label: x }));
}

export { Opt, Tog, Meter, Pick, opts };
