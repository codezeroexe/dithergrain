// How parts come and go: a short fade, or nothing at all for menus.
import { createElement as h, useEffect, useState } from 'react';
import { reduce } from '../lib/env.js';

export const FADE = 160; // ms; page.css and the glass under each part use the same

// what opens over the page is simply there
export const Pop = (p) => h('div', { className: `popd ${p.cls}`, style: p.style }, p.children);

// Fades out, then leaves the page so the field can fill the space.
export function Gone(p) {
  const [mounted, setMounted] = useState(p.show);
  if (p.show && !mounted) setMounted(true);
  useEffect(() => {
    if (p.show) return;
    const id = setTimeout(() => setMounted(false), reduce.matches ? 0 : FADE);
    return () => clearTimeout(id);
  }, [p.show]);
  if (!mounted) return null;
  return h(
    'div',
    {
      className: `gone${p.cls ? ` ${p.cls}` : ''}`,
      'data-leaving': p.show ? null : '',
      inert: p.show ? undefined : '',
    },
    p.children,
  );
}

// Stays in the layout, only out of sight (for idle).
export const Quiet = (p) => h('div', { className: `gone quiet${p.hide ? ' away' : ''}` }, p.children);
