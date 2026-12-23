// The rows and controls every settings section is built from, bound to the current settings.
import { createElement as h } from 'react';
import { FACES, FACE_OPTS } from '../../lib/data.js';
import { DEFAULTS } from '../../lib/settings.js';
import { Looks, Meter, Opt, opts, Pick, Tog } from '../controls.js';

const faces = Object.entries(FACE_OPTS).map(([label, v]) => ({ v, label, style: { fontFamily: FACES[v].font } }));

// other words people look for
const ALSO = {
  Scale: 'zoom size bigger smaller',
  Blur: 'frost glass',
  Tint: 'dark glass color',
  Grain: 'noise glass',
  'Behind text': 'blur glass pane',
  'Rounded corners': 'square edge radius glass',
  Resolution: 'detail cell size',
  'Center piece': 'clock greeting logo',
  Hours: 'am pm 12 24',
  Font: 'typeface text',
  'Show at most': 'limit count overflow how many',
  Rows: 'wrap lines overflow',
  'More button': 'hide overflow',
  'Frame rate': 'fps performance speed',
  'On battery': 'power performance',
  Change: 'rotate random',
  Entrance: 'intro animation',
  Export: 'backup save',
  Import: 'restore backup load',
};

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

// find: what is typed in "Find a setting"; only rows that match it are built then
export function kit(p, section = '', find = '') {
  const { s, set } = p;
  const patch = (key, v) => set({ [key]: v });
  const bind = (key, label) => ({ label, value: s[key], onChange: (v) => patch(key, v) });
  const words = find.toLowerCase().split(/\s+/).filter(Boolean);
  const found = (...text) => {
    const all = [section, ...text].join(' ').toLowerCase();
    return words.every((w) => all.includes(w));
  };
  return {
    p,
    s,
    set,
    row: (label, hint, ...rest) => (found(label, hint, ALSO[label]) ? row(label, hint, ...rest) : null),
    // a part that is not a row, and the words it is found by
    extra: (text, el) => (found(text) ? el : null),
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
