import { createElement as h, useEffect, useRef } from 'react';
import { preview } from '../../field/background.js';

// a background as it would look on this page: same shape, same colours, just smaller, and still
export function Thumb({ opt }) {
  const box = useRef(null);
  const live = useRef(null);
  const key = JSON.stringify(opt);
  useEffect(() => {
    const cv = document.createElement('canvas');
    box.current.replaceChildren(cv);
    live.current = preview(cv, opt);
    return live.current.stop;
  }, []);
  useEffect(() => live.current.set(opt), [key]);
  return h('span', { className: 'tp', 'aria-hidden': true, ref: box });
}
