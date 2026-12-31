// Plain parts used all over the page: buttons, a field, a checkbox, a dialog, the command list, messages.
import { createElement as h, useEffect, useRef, useState } from 'react';

// tone: 'lead' for the one thing a view is for, 'quiet' for the rest of a row
export function Button({ tone, className, ...p }) {
  return h('button', { type: 'button', className: ['sbtn', tone, className].filter(Boolean).join(' '), ...p });
}

export const Cross = () =>
  h(
    'svg',
    { viewBox: '0 0 12 12', width: 12, height: 12, 'aria-hidden': true },
    h('path', { d: 'M2 2l8 8M10 2l-8 8', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' }),
  );

export const Tick = () =>
  h(
    'svg',
    { viewBox: '0 0 12 12', width: 12, height: 12, 'aria-hidden': true },
    h('path', {
      d: 'M2.2 6.4 4.8 9 9.8 3.4',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 1.7,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
    }),
  );

export const Glass = () =>
  h(
    'svg',
    { className: 'mag', viewBox: '0 0 20 20', width: 20, height: 20, 'aria-hidden': true },
    h('path', {
      d: 'M9 3a6 6 0 1 0 0 12A6 6 0 0 0 9 3M13.4 13.4 17 17',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 1.6,
      strokeLinecap: 'round',
    }),
  );

export function Check({ on, onChange, note, children }) {
  return h(
    'label',
    { className: `cbx${on ? ' on' : ''}` },
    h('input', { type: 'checkbox', checked: on, onChange: (e) => onChange(e.target.checked) }),
    h('i', { 'aria-hidden': true }, on ? h(Tick) : null),
    h('span', null, children),
    note ? h('small', null, note) : null,
  );
}

export function Field({ label, onChange, ...p }) {
  return h(
    'label',
    { className: 'fld' },
    h('span', null, label),
    h('input', { className: 'tin', onChange: (e) => onChange(e.target.value), ...p }),
  );
}

export function FilePick({ accept, label, onFile, children }) {
  const input = useRef(null);
  return h(
    Button,
    { onClick: () => input.current.click() },
    children,
    h('input', {
      ref: input,
      type: 'file',
      accept,
      hidden: true,
      'aria-label': label,
      onClick: (e) => e.stopPropagation(),
      onChange(e) {
        const f = e.target.files[0];
        e.target.value = '';
        if (f) onFile(f);
      },
    }),
  );
}

// the browser's own dialog: it keeps the focus inside, and gives it back afterwards
function Modal({ onClose, className, label, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return h(
    'dialog',
    {
      ref,
      className: `modal surface ${className}`,
      'aria-label': label,
      onCancel(e) {
        e.preventDefault();
        onClose();
      },
      onPointerDown: (e) => e.target === ref.current && onClose(),
    },
    h('div', { className: 'modal-in' }, children),
  );
}

export function Dialog({ open, onClose, title, action, onAction, disabled, children }) {
  if (!open) return null;
  return h(
    Modal,
    { onClose, className: 'dlg', label: title },
    h(
      'form',
      {
        onSubmit(e) {
          e.preventDefault();
          onAction();
        },
      },
      h('h2', null, title),
      children,
      h(
        'footer',
        null,
        h(Button, { onClick: onClose }, 'Cancel'),
        h(Button, { type: 'submit', tone: 'lead', disabled }, action),
      ),
    ),
  );
}

function Commands({ onClose, items, onPick }) {
  const [q, setQ] = useState('');
  const [at, setAt] = useState(0);
  const list = useRef(null);
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const found = items.filter((t) => words.every((w) => t.toLowerCase().includes(w)));
  useEffect(() => {
    list.current.children[at]?.scrollIntoView({ block: 'nearest' });
  }, [at]);
  return h(
    Modal,
    { onClose, className: 'cmd', label: 'Commands' },
    h('input', {
      autoFocus: true,
      value: q,
      placeholder: 'Type a command',
      'aria-label': 'Type a command',
      role: 'combobox',
      'aria-expanded': true,
      'aria-controls': 'cmd-list',
      'aria-activedescendant': found.length ? `cmd-${at}` : undefined,
      onChange(e) {
        setQ(e.target.value);
        setAt(0);
      },
      onKeyDown(e) {
        const d = { ArrowDown: 1, ArrowUp: -1 }[e.key];
        if (e.key === 'Enter' && found[at]) onPick(found[at]);
        else if (d && found.length) setAt((at + d + found.length) % found.length);
        else return;
        e.preventDefault();
      },
    }),
    h(
      'ul',
      { id: 'cmd-list', role: 'listbox', ref: list },
      found.map((t, i) =>
        h(
          'li',
          {
            key: t,
            id: `cmd-${i}`,
            role: 'option',
            'aria-selected': i === at,
            onPointerMove: () => i !== at && setAt(i),
            onClick: () => onPick(t),
          },
          t,
        ),
      ),
    ),
    found.length ? null : h('p', { className: 'hint' }, 'No command by that name'),
  );
}

export const Command = (p) => (p.open ? h(Commands, p) : null);

// short messages at the foot of the page
export function useToasts(ms = 3000) {
  const [list, setList] = useState([]);
  const push = (text) => {
    const id = Math.random();
    setList((l) => [...l.slice(-2), { id, text }]);
    setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), ms);
  };
  return [list, push];
}

export const Toasts = ({ list }) =>
  h(
    'div',
    { className: 'toasts', role: 'status' },
    list.map((t) => h('div', { key: t.id, className: 'toast surface' }, t.text)),
  );

// ---- digits that roll over -------------------------------------------------------------
function Reel({ c }) {
  const last = useRef(c);
  const from = useRef(c);
  if (last.current !== c) [from.current, last.current] = [last.current, c];
  const old = from.current;
  return h(
    'span',
    { className: 'reel' },
    h('span', null, '0'),
    old === c ? null : h('b', { key: `${c}out`, className: 'out' }, old),
    h('b', { key: c, className: old === c ? '' : 'in' }, c),
  );
}

export function Roll({ value }) {
  const chars = [...String(value)];
  return h(
    'span',
    { className: 'roll' },
    h('span', { className: 'sr' }, String(value)),
    h(
      'span',
      { 'aria-hidden': true },
      chars.map((c, i) => {
        const key = chars.length - i;
        return /\d/.test(c) ? h(Reel, { key: `d${key}`, c }) : h('span', { key: `c${key}` }, c);
      }),
    ),
  );
}
