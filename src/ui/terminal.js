import { createElement as h, useState, useEffect, useRef } from 'react';
import { pad, useNow } from '../lib/time.js';

const OPENED = Date.now();

// Bare: a quiet terminal on the side away from the text. It keeps a short log of this
// session (when it opened, each new hour, what you searched) and a block cursor that blinks.
function Terminal(p) {
  const now = useNow(false);
  const st = useState(() => {
      try {
        return JSON.parse(sessionStorage.getItem('dg-term')) || [];
      } catch {
        return [];
      }
    }),
    log = st[0],
    setLog = st[1];
  function add(cmd, out) {
    setLog((l) => {
      const n = l.concat([[cmd, out]]).slice(-14);
      try {
        sessionStorage.setItem('dg-term', JSON.stringify(n));
      } catch {}
      return n;
    });
  }
  const hr = now.getHours();
  useEffect(() => {
    if (!log.length) add('open', `${now.toDateString().toLowerCase()}, ${pad(hr)}:${pad(now.getMinutes())}`);
  }, []);
  const lastHr = useRef(hr);
  useEffect(() => {
    if (hr !== lastHr.current) {
      lastHr.current = hr;
      add('date', `${pad(hr)}:00, a new hour`);
    }
  }, [hr]);
  useEffect(() => {
    function on(e) {
      add('search', e.detail);
    }
    window.addEventListener('dg-log', on);
    return () => {
      window.removeEventListener('dg-log', on);
    };
  }, []);
  const up = Math.max(0, Math.round((Date.now() - OPENED) / 60000));
  return h(
    'aside',
    { className: `term side-${p.s.align === 'right' ? 'left' : 'right'}`, 'aria-hidden': true },
    log.map((l, i) =>
      h(
        'div',
        { key: i, className: 'tl' },
        h('span', { className: 'tp' }, `$ ${l[0]}`),
        h('span', { className: 'to' }, l[1]),
      ),
    ),
    h(
      'div',
      { className: 'tl' },
      h('span', { className: 'tp' }, '$ uptime'),
      h('span', { className: 'to' }, `${up} min`),
    ),
    h('div', { className: 'tl now' }, h('span', { className: 'tp' }, '$ '), h('i', { className: 'cur' })),
  );
}

export { Terminal };
