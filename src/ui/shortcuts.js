import { createElement as h, useRef, useState, useEffect, useLayoutEffect } from 'react';
import * as D from '../vendor/dithergrain.js';
import { linkKey } from '../lib/bookmarks.js';
import { SIZE } from '../lib/data.js';
import { onZoom, uz } from '../lib/scale.js';
import { domain } from '../lib/url.js';
import { BracketLink } from './bracket-link.js';
import { MoreMenu, FolderMenu } from './menus.js';

const MENU_W = 380;

const folderName = { plus: (n) => `+ ${n}`, chevron: (n) => `${n} \u25be`, plain: (n) => n, slash: (n) => `${n}/` };

// How many shortcuts show: the most that fit in the rows, with More at the end when it is needed.
// size: { w: each one's width, gap, more: More's width, room: a row's width }
export function howMany(size, total, { max, rows, more }) {
  const fits = (n) => {
    let row = 1;
    let x = 0;
    const put = (w) => {
      if (x && x + size.gap + w > size.room + 0.5) {
        row++;
        x = w;
      } else x += (x ? size.gap : 0) + w;
      return row <= rows && x <= size.room + 0.5;
    };
    for (let i = 0; i < n; i++) if (!put(size.w[i])) return false;
    return n === total && more === 'needed' ? true : put(size.more);
  };
  for (let n = Math.min(total, max || total); n > 0; n--) if (fits(n)) return n;
  return 0;
}

// The shortcuts: bracket buttons along the top or under the search. What does not fit, or is over
// the limit, sits behind [ More ], together with every other bookmark.
export function Shortcuts(p) {
  const { links, edit } = p;
  const size = SIZE[p.tile] || 'sm';
  const wrap = useRef(null);
  const ruler = useRef(null);
  const drag = useRef(null);
  const [got, setGot] = useState(null); // the widths of everything, see howMany
  const [menu, setMenu] = useState(null); // { left, more } or { left, fid, name }

  const label = (l, i) => {
    const name = l.folder ? (folderName[p.folderLook] || folderName.slash)(l.name) : l.name;
    return p.look === 'index' && !edit ? `${String(i + 1).padStart(2, '0')} ${name}` : name;
  };
  const labels = links.map(label);

  // A hidden copy of the row holds every button at its natural size, so the count is worked out
  // from what is really drawn, whatever the font, the look and the scale.
  function measure() {
    if (!ruler.current || !wrap.current) return;
    const box = [...ruler.current.children].map((c) => c.getBoundingClientRect());
    const cs = getComputedStyle(wrap.current);
    const z = uz();
    const next = {
      w: box.slice(0, -1).map((r) => r.width),
      more: box.at(-1).width,
      gap: box.length > 1 ? box[1].left - box[0].right : 0,
      room: wrap.current.getBoundingClientRect().width - (parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight)) * z,
    };
    setGot((was) => (JSON.stringify(was) === JSON.stringify(next) ? was : next));
  }
  useLayoutEffect(measure, [labels.join('\n'), size, p.look, p.face?.['--face'], edit]);
  useEffect(() => {
    let on = true;
    const again = () => on && measure();
    const ro = new ResizeObserver(again);
    ro.observe(wrap.current);
    ro.observe(ruler.current);
    const still = onZoom(again);
    document.fonts?.ready.then(again);
    return () => {
      on = false;
      ro.disconnect();
      still();
    };
  }, []);

  const known = got && got.w.length === links.length;
  const n = edit || !known ? links.length : howMany(got, links.length, p);
  useEffect(() => {
    if (known && !edit) p.onFit?.(n);
  }, [known, n, edit]);
  const shown = links.slice(0, n);
  const hidden = links.length - n;

  useEffect(() => {
    if (!menu) return;
    const key = (e) => e.key === 'Escape' && setMenu(null);
    const down = (e) => !wrap.current?.contains(e.target) && setMenu(null);
    addEventListener('keydown', key);
    addEventListener('pointerdown', down);
    return () => {
      removeEventListener('keydown', key);
      removeEventListener('pointerdown', down);
    };
  }, [menu]);

  // a menu hangs under its button, and moves over rather than leave the window
  function openMenu(e, what) {
    if (menu && menu.fid === what.fid) return setMenu(null);
    const z = uz();
    const b = e.currentTarget.getBoundingClientRect();
    const w = wrap.current.getBoundingClientRect();
    const left = Math.max(8, Math.min(b.left, innerWidth - MENU_W * z - 8));
    setMenu({ ...what, left: (left - w.left) / z, top: (b.bottom - w.top) / z + 10 });
  }

  const still = (text, key) =>
    h(
      'span',
      { key, className: `d-btn d-btn-secondary d-btn-${size} bl still`, style: { '--n': 0 } },
      h('i', null, '['),
      h('span', null, text),
      h('i', null, ']'),
    );

  const item = (l, i) => {
    const props = { key: linkKey(l, i), role: 'listitem', className: 'bi' };
    if (edit)
      return h(
        'div',
        {
          ...props,
          draggable: true,
          onDragStart(e) {
            drag.current = i;
            e.dataTransfer.effectAllowed = 'move';
          },
          onDragOver: (e) => e.preventDefault(),
          onDrop(e) {
            e.preventDefault();
            if (drag.current != null && drag.current !== i) p.move(drag.current, i);
            drag.current = null;
          },
        },
        still(labels[i]),
        h(D.RemoveButton, { dither: false, onRemove: () => p.remove(i) }, 'Remove'),
      );
    const open = l.folder
      ? {
          title: `${l.name} (folder)`,
          expanded: menu?.fid === l.fid,
          onClick: (e) => openMenu(e, { fid: l.fid, name: l.name }),
        }
      : { href: l.url, title: `${l.name} (${domain(l.url)})` };
    return h(
      'div',
      {
        ...props,
        onContextMenu(e) {
          setMenu(null);
          p.onMenu?.(i, e);
        },
      },
      h(BracketLink, { size, ...open }, labels[i]),
    );
  };

  const moreText = (k) => (k ? `More ${k}` : 'More');
  const more = edit
    ? h(BracketLink, { size, variant: 'primary', onClick: () => p.setEdit(false) }, 'Done')
    : hidden || p.more !== 'needed'
      ? h(
          BracketLink,
          { size, expanded: !!menu && !menu.fid, onClick: (e) => openMenu(e, { fid: undefined }) },
          moreText(hidden),
        )
      : null;

  return h(
    'div',
    { className: `tb-wrap faced tl-${p.look || 'brackets'}`, ref: wrap, style: p.face },
    h(
      'nav',
      { className: `tb z-${size}${edit ? ' edit' : ''}${p.rows > 1 ? ' tall' : ''}`, 'aria-label': 'Shortcuts' },
      h(
        'div',
        { className: 'tb-row tb-ruler', ref: ruler, 'aria-hidden': true, inert: true },
        labels.map((t, i) => h('div', { key: i, className: 'bi' }, still(t))),
        h('div', { key: 'more', className: 'bi' }, still(moreText(links.length))),
      ),
      h(
        'div',
        { className: `tb-row${known ? '' : ' measuring'}`, role: 'list', 'data-object': '' },
        shown.map(item),
        more ? h('div', { key: 'more', className: 'bi tb-end' }, more) : null,
      ),
    ),
    menu && !menu.fid
      ? h(MoreMenu, {
          at: menu,
          spill: links.slice(n),
          links,
          setLinks: p.setLinks,
          toast: p.toast,
          // the last one that shows makes room for it
          bringUp: n ? (i) => p.move(n + i, n - 1) : null,
          onEdit() {
            setMenu(null);
            p.setEdit(true);
          },
          onAdd() {
            setMenu(null);
            p.onAdd();
          },
        })
      : null,
    menu?.fid ? h(FolderMenu, { at: menu, fid: menu.fid, name: menu.name, toast: p.toast, view: p.folderView }) : null,
  );
}
