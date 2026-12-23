import { createElement as h, useRef, useEffect } from 'react';
import { reduce } from '../lib/env.js';

const STEP = [':', '-', '=', '#', '@'],
  NOISE = '01<>/*+';

function BracketLink(p) {
  const ref = useRef(null),
    st = useRef({ k: 0, to: 0, id: 0 }),
    n = { sm: 2, md: 3, lg: 4 }[p.size] || 2;
  function paint(noisy) {
    const el = ref.current;
    if (!el) return;
    const k = st.current.k,
      q = STEP.slice(5 - n).slice(0, k),
      ch = (c) => (noisy ? NOISE[(Math.random() * 7) | 0] : c);
    el.children[1].textContent = q.map(ch).join('');
    el.children[3].textContent = q.slice().reverse().map(ch).join('');
    el.style.setProperty('--k', k);
  }
  function step() {
    const o = st.current;
    clearTimeout(o.id);
    if (reduce.matches || o.k === o.to) {
      o.k = o.to;
      paint(false);
      return;
    }
    o.k += Math.sign(o.to - o.k);
    paint(true);
    o.id = setTimeout(step, 40);
  }
  function to(on) {
    st.current.to = on ? n : 0;
    step();
  }
  useEffect(() => {
    const o = st.current;
    return () => {
      clearTimeout(o.id);
    };
  }, []);
  useEffect(() => {
    if (p.expanded) to(false);
  }, [p.expanded]);
  const props = {
    ref,
    className: `d-btn d-btn-${p.variant || 'secondary'} d-btn-${p.size || 'sm'} bl`,
    style: { '--n': n },
    onPointerEnter() {
      to(true);
    },
    onPointerLeave() {
      to(false);
    },
    onFocus(e) {
      if (e.target.matches(':focus-visible')) to(true);
    },
    onBlur() {
      to(false);
    },
    title: p.title,
    'aria-expanded': p.expanded,
  };
  const inner = [
    h('i', { key: 1, 'aria-hidden': true }, '['),
    h('s', { key: 2, 'aria-hidden': true }),
    h('span', { key: 3 }, p.children),
    h('s', { key: 4, 'aria-hidden': true }),
    h('i', { key: 5, 'aria-hidden': true }, ']'),
  ];
  return p.href
    ? h('a', Object.assign(props, { href: p.href, rel: 'noreferrer' }), inner)
    : h('button', Object.assign(props, { type: 'button', onClick: p.onClick }), inner);
}

export { STEP, NOISE, BracketLink };
