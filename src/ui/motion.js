import { createElement as h, useState, useRef, useEffect } from 'react';
import * as D from '../vendor/dithergrain.js';

// Unloads through the dither, then leaves the page so the field can fill the space.
function Pop(p) {
  return h(
    D.Dither,
    { show: true, appear: true, whenSeen: false, duration: 820, className: `popd ${p.cls}`, style: p.style },
    p.children,
  );
}

function Gone(p) {
  const m = useState(p.show),
    mounted = m[0],
    setMounted = m[1];
  const back = useRef(false);
  useEffect(() => {
    if (p.show && !mounted) {
      back.current = true;
      setMounted(true);
    }
  }, [p.show]);
  if (!mounted) return null;
  return h(
    D.Dither,
    {
      show: p.show,
      appear: back.current,
      whenSeen: false,
      className: `gone${p.cls ? ` ${p.cls}` : ''}`,
      duration: Math.round(820 * (p.k || 1)),
      onDone(shown) {
        if (!shown) setMounted(false);
      },
    },
    p.children,
  );
}

// Stays in the layout, only dithers away (for idle).
function Quiet(p) {
  return h(D.Dither, { show: !p.hide, whenSeen: false, className: 'gone' }, p.children);
}

// A change of layout or style: old dithers out, new dithers in.
function Swap(p) {
  if (!p.on) return p.children;
  return h(D.DitherSwap, { id: p.id, className: 'gone' }, p.children);
}

export { Pop, Gone, Quiet, Swap };
