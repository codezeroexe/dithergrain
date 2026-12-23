import { createElement as h, useRef, useState, useEffect, useLayoutEffect } from 'react';
import * as D from '../vendor/dithergrain.js';
import { isFolder, linkKey } from '../lib/bookmarks.js';
import { SIZE } from '../lib/data.js';
import { domain } from '../lib/url.js';
import { BracketLink } from './bracket-link.js';
import { MoreMenu, FolderMenu } from './menus.js';

function Shortcuts(p) {
  const drag = useRef(null),
    size = SIZE[p.tile] || 'sm';
  return h(
    'div',
    { className: `brk z-${size}${p.edit ? ' edit' : ''}`, role: 'list', 'aria-label': 'Shortcuts' },
    p.links.map((l, i) => {
      if (isFolder(l)) return null; // folder buttons live in the top row
      if (p.edit) {
        return h(
          'div',
          {
            key: l.url + i,
            className: 'bi',
            'data-object': '',
            role: 'listitem',
            draggable: true,
            onDragStart(e) {
              drag.current = i;
              e.dataTransfer.effectAllowed = 'move';
            },
            onDragOver(e) {
              e.preventDefault();
            },
            onDrop(e) {
              e.preventDefault();
              if (drag.current != null && drag.current !== i) p.move(drag.current, i);
              drag.current = null;
            },
          },
          h(
            'span',
            { className: `d-btn d-btn-secondary d-btn-${size} bl still`, style: { '--n': 0 } },
            h('i', null, '['),
            h('span', null, l.name),
            h('i', null, ']'),
          ),
          h(
            D.RemoveButton,
            {
              dither: false,
              onRemove() {
                p.remove(i);
              },
            },
            'Remove',
          ),
        );
      }
      return h(
        'div',
        {
          key: l.url + i,
          role: 'listitem',
          className: 'bi',
          'data-object': '',
          onContextMenu(e) {
            p.onMenu && p.onMenu(i, e);
          },
        },
        h(BracketLink, { href: l.url, size, title: domain(l.url) }, l.name),
      );
    }),
    h(
      'div',
      { key: 'add', role: 'listitem', className: 'bi', 'data-object': '' },
      h(BracketLink, { size, variant: 'quiet', onClick: p.onAdd }, '+ Add'),
    ),
  );
}

// ---- the top row: shortcuts as a bookmarks bar ------------------------------
// Word-only bracket buttons along the top. What doesn't fit, and every bookmark that isn't
// in the row, sits behind [ More ].
function TopBar(p) {
  const size = SIZE[p.tile] || 'sm';
  const wrap = useRef(null),
    row = useRef(null),
    more = useRef(null),
    drag = useRef(null);
  const ws = useState(null),
    widths = ws[0],
    setWidths = ws[1];
  const as = useState(0),
    avail = as[0],
    setAvail = as[1];
  // menu: null, 'more', or { fid, left } for a folder's menu
  const ms = useState(null),
    menu = ms[0],
    setMenu = ms[1];
  const ft = useState(0),
    fontsTick = ft[0];
  useEffect(() => {
    if (document.fonts && document.fonts.ready)
      document.fonts.ready.then(() => {
        ft[1](1);
      });
  }, []);
  const sig =
    p.links.map((l) => l.name + (l.folder ? '/' : '')).join('\n') +
    size +
    (p.edit ? 'e' : '') +
    p.look +
    p.folderLook +
    JSON.stringify(p.face || '') +
    (p.noMore ? 'n' : '') +
    fontsTick;
  const lastSig = useRef('');
  if (lastSig.current !== sig) {
    lastSig.current = sig;
    if (widths) setWidths(null);
  }
  // measure each button once at its natural width, then fit
  useLayoutEffect(() => {
    if (widths || !row.current) return;
    setWidths(Array.prototype.map.call(row.current.children, (c) => c.getBoundingClientRect().width));
  });
  useEffect(() => {
    const el = wrap.current;
    if (!el || !window.ResizeObserver) return;
    // room = the top row minus everything else in it (the date), measured, never assumed
    const calc = () => {
      const top = el.closest('.top');
      let w = el.clientWidth;
      if (top) {
        const Z = window.DG_Z || 1;
        let others = 0;
        Array.prototype.forEach.call(top.children, (c) => {
          if (!c.contains(el)) others += c.getBoundingClientRect().width / Z + 24;
        });
        w = Math.min(w, top.clientWidth - others);
      }
      setAvail(Math.max(0, Math.floor(w)));
    };
    const ro = new ResizeObserver(calc);
    ro.observe(el);
    const top0 = el.closest('.top');
    if (top0) {
      ro.observe(top0);
      Array.prototype.forEach.call(top0.children, (c) => {
        ro.observe(c);
      });
    }
    calc();
    // the date arrives after the row does, and the weather after that
    const mo = new MutationObserver((list) => {
      for (const m of list) for (const c of m.addedNodes) if (c.nodeType === 1) ro.observe(c);
      calc();
    });
    if (top0) mo.observe(top0, { childList: true });
    return () => {
      ro.disconnect();
      mo.disconnect();
    };
  }, []);

  // 1. everything fits: natural widths. 2. everything fits once long names shrink: the widest
  // cap that still fits. 3. not even then: names at the smallest size, the rest go into More.
  let fit = p.links.length;

  let cap = null;
  const GAP = 20; // .tb-row's gap
  if (widths && !p.edit) {
    const room = avail - 48 - (more.current ? more.current.firstChild.getBoundingClientRect().width : 90) - GAP;
    const total = (c, k) => {
      let t = 0;
      for (let i = 0; i < k; i++) t += Math.min(widths[i], c) + GAP;
      return t;
    };
    const n = widths.length;
    if (total(Infinity, n) <= room + (p.noMore ? 90 : 0)) fit = n;
    else {
      // what doesn't fit at its own width goes into More; names are never cut
      fit = 0;
      let used = 0;
      while (fit < n && used + widths[fit] <= room) {
        used += widths[fit] + GAP;
        fit++;
      }
    }
  }
  // last check against what is really drawn: if the row still overruns, move one more into More
  const shk = useState(0),
    shrink = shk[0],
    setShrink = shk[1];
  const shKey = `${sig}|${avail}`;
  const lastShKey = useRef(shKey);
  if (lastShKey.current !== shKey) {
    lastShKey.current = shKey;
    if (shrink) setShrink(0);
  }
  if (widths && !p.edit && shrink) {
    fit = Math.max(0, fit - shrink);
    if (cap == null) cap = null;
  }
  useLayoutEffect(() => {
    const r = row.current;
    if (!r || !widths || p.edit) return;
    const over = Array.prototype.some.call(r.children, (c) => {
      const a = c.querySelector('.bl > span');
      return (
        (a && a.scrollWidth > a.clientWidth + 1 && !cap) ||
        c.getBoundingClientRect().right > r.getBoundingClientRect().right + 1
      );
    });
    if (over && fit > 0) setShrink(shrink + 1);
  });
  const shown = p.links.slice(0, fit),
    spill = p.links.slice(fit);
  useEffect(() => {
    if (!menu) return;
    function key(e) {
      if (e.key === 'Escape') {
        setMenu(null);
      }
    }
    function down(e) {
      if (wrap.current && !wrap.current.contains(e.target)) setMenu(null);
    }
    addEventListener('keydown', key);
    addEventListener('pointerdown', down);
    return () => {
      removeEventListener('keydown', key);
      removeEventListener('pointerdown', down);
    };
  }, [menu]);
  function openFolder(l, e) {
    if (menu && menu.fid === l.fid) {
      setMenu(null);
      return;
    }
    const b = e.currentTarget.getBoundingClientRect(),
      w = wrap.current.getBoundingClientRect();
    setMenu({ fid: l.fid, name: l.name, left: Math.max(0, Math.min(b.left - w.left, w.width - 340)) });
  }
  const items = shown.map((l, i) => {
    const fl = p.folderLook || 'slash';
    let label = l.folder
      ? fl === 'plus'
        ? `+ ${l.name}`
        : fl === 'chevron'
          ? `${l.name} \u25be`
          : fl === 'plain'
            ? l.name
            : `${l.name}/`
      : l.name;
    if (p.look === 'index' && !p.edit) label = `${String(i + 1).padStart(2, '0')} ${label}`;
    if (p.edit) {
      return h(
        'div',
        {
          key: linkKey(l, i),
          className: 'bi',
          'data-object': '',
          role: 'listitem',
          draggable: true,
          onDragStart(e) {
            drag.current = i;
            e.dataTransfer.effectAllowed = 'move';
          },
          onDragOver(e) {
            e.preventDefault();
          },
          onDrop(e) {
            e.preventDefault();
            if (drag.current != null && drag.current !== i) p.move(drag.current, i);
            drag.current = null;
          },
        },
        h(
          'span',
          { className: `d-btn d-btn-secondary d-btn-${size} bl still`, style: { '--n': 0 } },
          h('i', null, '['),
          h('span', null, label),
          h('i', null, ']'),
        ),
        h(
          D.RemoveButton,
          {
            dither: false,
            onRemove() {
              p.remove(i);
            },
          },
          'Remove',
        ),
      );
    }
    if (l.folder) {
      return h(
        'div',
        {
          key: linkKey(l, i),
          role: 'listitem',
          className: 'bi',
          'data-object': '',
          onContextMenu(e) {
            setMenu(null);
            p.onMenu && p.onMenu(i, e);
          },
        },
        h(
          BracketLink,
          {
            size,
            title: `${l.name} (folder)`,
            expanded: !!(menu && menu.fid === l.fid),
            onClick(e) {
              openFolder(l, e);
            },
          },
          label,
        ),
      );
    }
    return h(
      'div',
      {
        key: linkKey(l, i),
        role: 'listitem',
        className: 'bi',
        'data-object': '',
        onContextMenu(e) {
          setMenu(null);
          p.onMenu && p.onMenu(i, e);
        },
      },
      h(BracketLink, { href: l.url, size, title: `${l.name} (${domain(l.url)})` }, label),
    );
  });
  const close = () => {
    setMenu(null);
  };
  return h(
    'div',
    { className: `tb-wrap faced tl-${p.look || 'brackets'} fl-${p.folderLook || 'slash'}`, ref: wrap, style: p.face },
    h(
      'nav',
      { className: `tb z-${size}${p.edit ? ' edit' : ''}`, 'aria-label': 'Shortcuts' },
      h(
        'div',
        {
          className: `tb-row${widths ? '' : ' measuring'}`,
          ref: row,
          role: 'list',
          style: cap ? { '--cap': `${cap}px` } : null,
        },
        items,
      ),
      h(
        'div',
        { className: 'tb-end', ref: more, 'data-object': '' },
        p.edit
          ? h(
              BracketLink,
              {
                size,
                variant: 'primary',
                onClick() {
                  p.setEdit(false);
                },
              },
              'Done',
            )
          : p.noMore && !spill.length
            ? null
            : h(
                BracketLink,
                {
                  size,
                  onClick() {
                    setMenu(menu === 'more' ? null : 'more');
                  },
                  expanded: menu === 'more',
                },
                spill.length ? `More ${spill.length}` : 'More',
              ),
        menu === 'more'
          ? h(MoreMenu, {
              spill,
              links: p.links,
              setLinks: p.setLinks,
              toast: p.toast,
              onEdit() {
                close();
                p.setEdit(true);
              },
              onAdd() {
                close();
                p.onAdd();
              },
            })
          : null,
      ),
    ),
    menu && menu.fid
      ? h(FolderMenu, { fid: menu.fid, name: menu.name, left: menu.left, toast: p.toast, view: p.folderView })
      : null,
  );
}

export { Shortcuts, TopBar };
