import { createElement as h, useEffect, useRef } from 'react';
import { preview } from '../../field/background.js';

// a background as it would look on this page: same shape, same cells, just smaller
export function LiveThumb({ field, color, cell, amount, align, scheme }) {
  const box = useRef(null);
  useEffect(() => {
    if (field === 'bare') return;
    // a canvas given to a worker cannot be given twice, so each run gets its own
    const cv = document.createElement('canvas');
    box.current.replaceChildren(cv);
    const live = preview(cv, { style: field, color, cell, density: amount / 100, speed: 5, align, scheme });
    return live.stop;
  }, [field, color, cell, amount, align, scheme]);
  if (field === 'bare') return h('span', { className: 'tp tp-bare', 'aria-hidden': true }, '$ \u2588');
  return h('span', { className: 'tp', 'aria-hidden': true, ref: box });
}
