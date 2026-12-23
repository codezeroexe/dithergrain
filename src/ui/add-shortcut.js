import { createElement as h, useEffect, useRef, useState } from 'react';
import * as D from '../vendor/dithergrain.js';
import { linkFrom } from '../lib/url.js';

function AddShortcut(p) {
  const a = useState(''),
    b = useState('');
  const form = useRef(null);
  // the dialog would otherwise start on its close button
  useEffect(() => {
    if (!p.open) return;
    const id = requestAnimationFrame(() => form.current?.querySelector('input')?.focus());
    return () => cancelAnimationFrame(id);
  }, [p.open]);
  function add() {
    const l = linkFrom(a[0], b[0]);
    if (!l) return;
    p.add(l);
    a[1]('');
    b[1]('');
    p.onClose();
  }
  return h(
    D.Dialog,
    {
      open: p.open,
      onClose: p.onClose,
      title: 'Add a shortcut',
      actions: h(D.Button, { variant: 'primary', onClick: add }, 'Add shortcut'),
    },
    h(
      'div',
      { className: 'set', ref: form },
      h(D.Field, { label: 'Name', value: a[0], onChange: a[1] }),
      h(D.Field, {
        label: 'Address',
        value: b[0],
        onChange: b[1],
        placeholder: 'example.com',
        onKeyDown(e) {
          if (e.key === 'Enter') add();
        },
      }),
    ),
  );
}

export { AddShortcut };
