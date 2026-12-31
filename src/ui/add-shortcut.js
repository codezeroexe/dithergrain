import { createElement as h, useState } from 'react';
import { linkFrom } from '../lib/url.js';
import { Dialog, Field } from './parts.js';

function AddShortcut(p) {
  const a = useState(''),
    b = useState('');
  function add() {
    const l = linkFrom(a[0], b[0]);
    if (!l) return;
    p.add(l);
    a[1]('');
    b[1]('');
    p.onClose();
  }
  return h(
    Dialog,
    {
      open: p.open,
      onClose: p.onClose,
      title: 'Add a shortcut',
      action: 'Add shortcut',
      onAction: add,
      disabled: !linkFrom(a[0], b[0]),
    },
    h(Field, { label: 'Name', value: a[0], onChange: a[1], autoFocus: true }),
    h(Field, { label: 'Address', value: b[0], onChange: b[1], placeholder: 'example.com' }),
  );
}

export { AddShortcut };
