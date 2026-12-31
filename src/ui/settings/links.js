// Every shortcut in its order, with a line where the bar is full: what is above it shows on the
// page, what is below it sits in More.
import { createElement as h, Fragment, useRef, useState } from 'react';
import { domain, linkFrom } from '../../lib/url.js';
import { linkKey } from '../../lib/bookmarks.js';
import { Cross } from '../parts.js';

// the name is kept when the field is left or on Enter; Escape puts the old one back
function Name({ link, rename }) {
  const [text, setText] = useState(null);
  const keep = () => {
    const t = (text ?? '').trim();
    if (t && t !== link.name) rename(t.slice(0, 60));
    setText(null);
  };
  return h('input', {
    className: 'lk-name',
    'aria-label': `Name of ${link.name}`,
    maxLength: 60,
    value: text ?? link.name,
    readOnly: !!link.folder, // a folder is called what the browser calls it
    onChange: (e) => setText(e.target.value),
    onBlur: () => text != null && keep(),
    onKeyDown(e) {
      if (e.key === 'Enter') e.currentTarget.blur();
      if (e.key === 'Escape' && text != null) {
        e.stopPropagation();
        setText(null);
      }
    },
  });
}

function Add({ add, toast }) {
  const [url, setUrl] = useState('');
  const [name, setName] = useState('');
  const go = (e) => {
    e.preventDefault();
    const l = linkFrom(name, url);
    if (!l) return toast('That is not a web address');
    add(l);
    setUrl('');
    setName('');
  };
  const field = (value, set, label) =>
    h('input', {
      className: 'tin wide',
      value,
      placeholder: label,
      'aria-label': label,
      onChange: (e) => set(e.target.value),
    });
  return h(
    'form',
    { className: 'lk-add', onSubmit: go },
    field(url, setUrl, 'Web address'),
    field(name, setName, 'Name (optional)'),
    h('button', { className: 'sbtn' }, 'Add'),
  );
}

export function LinkList({ links, fit, move, remove, rename, add, toast }) {
  const [over, setOver] = useState(null);
  const from = useRef(null);
  const list = useRef(null);
  const shown = fit ?? links.length;
  const step = (e, i) => {
    const to = i + ({ ArrowUp: -1, ArrowDown: 1 }[e.key] || 0);
    if (to === i || to < 0 || to >= links.length) return;
    e.preventDefault();
    move(i, to);
    requestAnimationFrame(() => list.current?.querySelectorAll('.lk-grip')[to]?.focus());
  };
  const item = (l, i) =>
    h(
      'li',
      {
        className: `lk${i >= shown ? ' out' : ''}${over === i ? (from.current < i ? ' after' : ' before') : ''}`,
        onDragOver(e) {
          if (from.current == null) return;
          e.preventDefault();
          if (over !== i) setOver(i);
        },
        onDrop(e) {
          e.preventDefault();
          if (from.current != null && from.current !== i) move(from.current, i);
          from.current = null;
          setOver(null);
        },
      },
      h(
        'button',
        {
          type: 'button',
          className: 'lk-grip',
          draggable: true,
          title: 'Drag, or press the up and down arrows',
          'aria-label': `Move ${l.name}, ${i + 1} of ${links.length}`,
          onKeyDown: (e) => step(e, i),
          onDragStart(e) {
            from.current = i;
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setDragImage(e.currentTarget.parentNode, 10, 18);
          },
          onDragEnd() {
            from.current = null;
            setOver(null);
          },
        },
        h('i'),
        h('i'),
        h('i'),
      ),
      h(Name, { link: l, rename: (n) => rename(i, n) }),
      h('small', null, l.folder ? 'Folder' : domain(l.url)),
      h(
        'button',
        {
          type: 'button',
          className: 'lk-x',
          title: 'Remove',
          'aria-label': `Remove ${l.name}`,
          onClick: () => remove(i),
        },
        h(Cross),
      ),
    );
  const line = (text) => h('li', { className: 'lk-line' }, h('span', null, text));
  return h(
    'div',
    { className: 'lks' },
    h(
      'ol',
      { ref: list },
      links.map((l, i) =>
        h(
          Fragment,
          { key: linkKey(l, i) },
          i === shown ? line(`${links.length - shown} in More: no room above`) : null,
          item(l, i),
        ),
      ),
    ),
    links.length ? null : h('p', { className: 'hint' }, 'No shortcuts yet. Add one here, or pick from your bookmarks.'),
    h(Add, { add, toast }),
  );
}
