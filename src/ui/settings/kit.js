// The rows and controls every settings section is built from, bound to the current settings.
import { createElement as h } from 'react';
import { FACES, FACE_OPTS } from '../../lib/data.js';
import { DEFAULTS } from '../../lib/settings.js';
import { Looks, Meter, Opt, opts, Pick, Tog } from '../controls.js';

const faces = Object.entries(FACE_OPTS).map(([label, v]) => ({ v, label, style: { fontFamily: FACES[v].font } }));

// one row: label and hint on the left, the control on the right; wide controls go under the label
function row(label, hint, ctl, wide) {
  return h(
    'div',
    { className: `r${wide ? ' wide' : ''}`, key: label },
    h('div', { className: 'rl' }, h('b', null, label), hint ? h('small', null, hint) : null),
    h('div', { className: 'rc' }, ctl),
  );
}

function group(title, rows) {
  rows = rows.filter(Boolean);
  if (!rows.length) return null;
  return h(
    'section',
    { className: 'grp', key: title || 'first' },
    title ? h('h3', null, title) : null,
    h('div', { className: 'card' }, rows),
  );
}

const btn = (label, onClick) => h('button', { type: 'button', className: 'sbtn', onClick }, label);

function rmeter(meter, changed, reset, label = 'Reset to default') {
  return h(
    'div',
    { className: 'mrow' },
    h(
      'button',
      { type: 'button', className: 'mreset', disabled: !changed, title: label, 'aria-label': label, onClick: reset },
      'Reset',
    ),
    meter,
  );
}

export function kit(p) {
  const { s, set } = p;
  const patch = (key, v) => set({ [key]: v });
  const bind = (key, label) => ({ label, value: s[key], onChange: (v) => patch(key, v) });
  return {
    p,
    s,
    set,
    adv: s.advanced,
    row,
    group,
    btn,
    rmeter,
    patch,
    opt: (key, list, label) => h(Opt, { ...bind(key, label), options: opts(list) }),
    pick: (key, list, label) => h(Pick, { ...bind(key, label), options: opts(list) }),
    looks: (key, list, label, draw) => h(Looks, { ...bind(key, label), options: opts(list), draw }),
    tog: (key, label) => h(Tog, { label, on: !!s[key], onChange: (v) => patch(key, v) }),
    face: (key, extra = []) =>
      h(Pick, { ...bind(key, 'Font'), value: s[key] || extra[0]?.v, options: [...extra, ...faces] }),
    meter(key, min, max, step, format, label) {
      const d = DEFAULTS[key];
      const changed = s[key] !== d && s[key] != null;
      return rmeter(
        h(Meter, { ...bind(key, label), min, max, step, format }),
        changed,
        () => patch(key, d),
        `Back to ${format ? format(d) : d}`,
      );
    },
  };
}
