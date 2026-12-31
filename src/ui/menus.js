import { createElement as h, useRef, useState, useLayoutEffect, useEffect } from 'react';
import { askBookmarks, hasBookmarksApi, useBookmarks, folderSections, isFolder } from '../lib/bookmarks.js';
import { uz } from '../lib/scale.js';
import { domain, safeUrl } from '../lib/url.js';
import { Pop } from './motion.js';
import { Button } from './parts.js';

const SHOW_MAX = 60;

// Right-click on a shortcut: open, rename, move or remove it. Works on every shortcut,
// the starter ones included.
function LinkMenu(p) {
  const l = p.links[p.at.i],
    ref = useRef(null);
  const rn = useState(null),
    name = rn[0],
    setName = rn[1];
  const ps = useState({ x: p.at.x, y: p.at.y }),
    pos = ps[0],
    setPos = ps[1];
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const Z = uz(),
      r = el.getBoundingClientRect(),
      rw = r.width / Z,
      rh = r.height / Z,
      W = innerWidth / Z,
      HH = innerHeight / Z,
      x = Math.min(p.at.x, W - rw - 8),
      y = p.at.y + rh > HH - 8 ? Math.max(8, p.at.y - rh) : p.at.y;
    if (x !== pos.x || y !== pos.y) setPos({ x: Math.max(8, x), y });
  });
  useEffect(() => {
    function key(e) {
      if (e.key === 'Escape') p.onClose();
    }
    function down(e) {
      if (ref.current && !ref.current.contains(e.target)) p.onClose();
    }
    function gone() {
      p.onClose();
    }
    addEventListener('keydown', key);
    addEventListener('pointerdown', down, true);
    addEventListener('resize', gone);
    addEventListener('blur', gone);
    const f = ref.current && ref.current.querySelector('button');
    f && f.focus();
    return () => {
      removeEventListener('keydown', key);
      removeEventListener('pointerdown', down, true);
      removeEventListener('resize', gone);
      removeEventListener('blur', gone);
    };
  }, []);
  if (!l) return null;
  const i = p.at.i,
    last = p.links.length - 1;
  function act(fn) {
    return () => {
      fn();
      p.onClose();
    };
  }
  function save() {
    const n = (name || '').trim().slice(0, 60);
    if (n && n !== l.name) p.rename(i, n);
    p.onClose();
  }
  const items = [];
  if (!l.folder) {
    items.push([
      'open',
      'Open in new tab',
      () => {
        window.open(l.url, '_blank', 'noopener,noreferrer');
      },
    ]);
    items.push([
      'copy',
      'Copy address',
      () => {
        navigator.clipboard &&
          navigator.clipboard.writeText(l.url).then(
            () => {
              p.toast('Address copied');
            },
            () => {},
          );
      },
    ]);
  }
  items.push(['rename', 'Rename', null]);
  if (i > 0)
    items.push([
      'left',
      p.row ? 'Move left' : 'Move earlier',
      () => {
        p.move(i, i - 1);
      },
    ]);
  if (i < last)
    items.push([
      'right',
      p.row ? 'Move right' : 'Move later',
      () => {
        p.move(i, i + 1);
      },
    ]);
  return h(
    Pop,
    { cls: 'pop-ctx', style: { left: `${pos.x}px`, top: `${pos.y}px` } },
    h(
      'div',
      { className: 'tb-menu ctx faced', ref, role: 'menu', 'aria-label': l.name, style: p.face },
      h('p', { className: 'fm-t' }, l.name, l.folder ? h('small', null, 'Folder') : h('small', null, domain(l.url))),
      name != null
        ? h(
            'div',
            { className: 'ren' },
            h('input', {
              className: 'tin',
              autoFocus: true,
              value: name,
              maxLength: 60,
              'aria-label': 'New name',
              onChange(e) {
                setName(e.target.value);
              },
              onKeyDown(e) {
                if (e.key === 'Enter') save();
              },
            }),
            h(Button, { tone: 'lead', onClick: save }, 'Save'),
          )
        : h(
            'ul',
            null,
            items
              .map((it) =>
                h(
                  'li',
                  { key: it[0] },
                  h(
                    'button',
                    {
                      type: 'button',
                      role: 'menuitem',
                      className: 'mi',
                      onClick:
                        it[0] === 'rename'
                          ? () => {
                              setName(l.name);
                            }
                          : act(it[2]),
                    },
                    it[1],
                  ),
                ),
              )
              .concat([
                h(
                  'li',
                  { key: 'rm', className: 'danger' },
                  h(
                    'button',
                    {
                      type: 'button',
                      role: 'menuitem',
                      className: 'mi',
                      onClick: act(() => {
                        p.remove(i);
                      }),
                    },
                    'Remove',
                  ),
                ),
              ]),
          ),
    ),
  );
}

function menuEntry(key, name, url, pin, pinText = 'Add') {
  return h(
    'li',
    { key },
    h('a', { href: url, rel: 'noreferrer', title: url }, h('b', null, name), h('small', null, domain(url))),
    pin
      ? h('button', { type: 'button', className: 'pin', onClick: pin, 'aria-label': `${pinText}: ${name}` }, pinText)
      : null,
  );
}

function NeedBookmarks(p) {
  return h(
    'section',
    null,
    h(
      'p',
      { className: 'hint' },
      p.text || 'Show your other bookmarks here. The browser asks you once; nothing leaves this page.',
    ),
    h(
      'div',
      { className: 'row' },
      h(
        Button,
        {
          onClick() {
            askBookmarks(p.toast, p.ok);
          },
        },
        'Use bookmarks',
      ),
    ),
  );
}

// a folder button's menu: what's in the folder right now, its subfolders as sections
// nested folders as an accordion: links first, then each folder, which opens in place
function FolderTree(p) {
  const kids = p.node.children || [],
    links = [],
    dirs = [];
  kids.forEach((n) => {
    if (n.url) {
      const u = safeUrl(n.url);
      if (u) links.push({ id: String(n.id), name: (n.title || domain(u)).slice(0, 60), url: u });
    } else if (n.children) dirs.push(n);
  });
  if (!links.length && !dirs.length) return h('p', { className: 'hint' }, 'Empty');
  return h(
    'div',
    { className: 'ftree', style: { '--d': p.depth } },
    links.length
      ? h(
          'ul',
          null,
          links.map((b) => menuEntry(b.id, b.name, b.url, null)),
        )
      : null,
    dirs.map((d) => h(FolderNode, { key: d.id, node: d, depth: p.depth })),
  );
}

function count(n) {
  return (n.children || []).reduce((c, k) => c + (k.url ? 1 : count(k)), 0);
}

const Chevron = () =>
  h(
    'svg',
    { viewBox: '0 0 12 12', width: 12, height: 12, 'aria-hidden': true },
    h('path', {
      d: 'M4.5 3 7.5 6l-3 3',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 1.4,
      strokeLinecap: 'round',
    }),
  );

function FolderNode(p) {
  const st = useState(false),
    open = st[0],
    setOpen = st[1];
  return h(
    'div',
    { className: `fnode${open ? ' open' : ''}` },
    h(
      'button',
      {
        type: 'button',
        className: 'fhead',
        'aria-expanded': open,
        onClick() {
          setOpen(!open);
        },
      },
      h(Chevron),
      h('span', null, p.node.title || 'Folder'),
      h('small', null, count(p.node)),
    ),
    open ? h(FolderTree, { node: p.node, depth: p.depth + 1 }) : null,
  );
}

function FolderMenu(p) {
  const ps = useState(hasBookmarksApi()),
    allowed = ps[0],
    setAllowed = ps[1];
  const data = useBookmarks(allowed),
    f = data && data.folders[p.fid];
  const got = f ? folderSections(f, 300) : null;
  return h(
    Pop,
    { cls: 'pop-menu', style: { left: `${p.at.left}px`, top: `${p.at.top}px` } },
    h(
      'div',
      { className: 'tb-menu fm', role: 'dialog', 'aria-label': `${p.name} folder` },
      h('h5', { className: 'fm-t' }, p.name),
      !allowed
        ? h(NeedBookmarks, {
            toast: p.toast,
            ok() {
              setAllowed(true);
            },
            text: 'This button opens a bookmark folder. Allow reading bookmarks to see what is inside.',
          })
        : !data
          ? h('p', { className: 'hint' }, 'Reading bookmarks...')
          : !f
            ? h('p', { className: 'hint' }, 'This folder is gone from your bookmarks.')
            : !got.sections.length
              ? h('p', { className: 'hint' }, 'Nothing in this folder yet.')
              : p.view === 'sections'
                ? got.sections.map((sct, k) =>
                    h(
                      'section',
                      { key: k },
                      sct.title ? h('h5', null, sct.title) : null,
                      h(
                        'ul',
                        null,
                        sct.links.map((b) => menuEntry(b.id, b.name, b.url, null)),
                      ),
                    ),
                  )
                : h(FolderTree, { node: f.node, depth: 0 }),
      got && got.full ? h('p', { className: 'hint' }, 'Showing the first 300.') : null,
    ),
  );
}

function MoreMenu(p) {
  const ps = useState(hasBookmarksApi()),
    allowed = ps[0],
    setAllowed = ps[1];
  const qs = useState(''),
    q = qs[0],
    setQ = qs[1];
  const data = useBookmarks(allowed),
    list = data && data.items;
  const inRow = {},
    inFolder = {};
  p.links.forEach((l) => {
    if (l.folder) inFolder[l.fid] = true;
    else {
      if (l.bid) inRow[l.bid] = true;
      inRow[`u:${l.url}`] = true;
    }
  });
  const needle = q.trim().toLowerCase();
  let rest = (list || []).filter((b) => !inRow[b.id] && !inRow[`u:${b.url}`] && !b.anc.some((a) => inFolder[a]));
  if (needle) rest = rest.filter((b) => `${b.name} ${b.url} ${b.path}`.toLowerCase().includes(needle));
  const extra = rest.length - SHOW_MAX;
  rest = rest.slice(0, SHOW_MAX);
  const groups = [],
    byPath = {};
  rest.forEach((b) => {
    if (!byPath[b.path]) {
      byPath[b.path] = [];
      groups.push(b.path);
    }
    byPath[b.path].push(b);
  });
  const spillLinks = p.spill.map((l, i) => ({ ...l, i })).filter((l) => !l.folder),
    spillFolders = p.spill.filter(isFolder);
  return h(
    Pop,
    { cls: 'pop-menu', style: { left: `${p.at.left}px`, top: `${p.at.top}px` } },
    h(
      'div',
      { className: 'tb-menu', role: 'dialog', 'aria-label': 'More bookmarks' },
      spillLinks.length
        ? h(
            'section',
            null,
            h('h5', null, 'Your shortcuts'),
            h(
              'ul',
              null,
              spillLinks.map((l) => menuEntry(`s${l.i}`, l.name, l.url, p.bringUp && (() => p.bringUp(l.i)), 'Show')),
            ),
          )
        : null,
      spillFolders.map((l) => {
        const f = data && data.folders[l.fid],
          got = f ? folderSections(f, 60) : null;
        return h(
          'section',
          { key: `f${l.fid}` },
          h('h5', null, l.name),
          !got
            ? h(
                'p',
                { className: 'hint' },
                allowed
                  ? data
                    ? 'This folder is gone from your bookmarks.'
                    : 'Reading bookmarks...'
                  : 'Allow bookmarks below to open this folder.',
              )
            : !got.sections.length
              ? h('p', { className: 'hint' }, 'Nothing in this folder yet.')
              : got.sections.map((sct, k) =>
                  h(
                    'div',
                    { key: k },
                    sct.title ? h('h5', null, sct.title) : null,
                    h(
                      'ul',
                      null,
                      sct.links.map((b) => menuEntry(l.fid + b.id, b.name, b.url, null)),
                    ),
                  ),
                ),
        );
      }),
      !allowed
        ? h(NeedBookmarks, {
            toast: p.toast,
            ok() {
              setAllowed(true);
            },
          })
        : !list
          ? h('p', { className: 'hint' }, 'Reading bookmarks...')
          : h(
              'section',
              null,
              h('input', {
                className: 'tin wide',
                value: q,
                autoFocus: true,
                placeholder: 'Search bookmarks',
                'aria-label': 'Search bookmarks',
                onChange(e) {
                  setQ(e.target.value);
                },
              }),
              groups.length
                ? null
                : h('p', { className: 'hint' }, needle ? 'Nothing matches.' : 'Every bookmark is already a shortcut.'),
              groups.map((g) =>
                h(
                  'div',
                  { key: g || '-' },
                  h('h5', null, g || 'Bookmarks'),
                  h(
                    'ul',
                    null,
                    byPath[g].map((b) =>
                      menuEntry(b.id, b.name, b.url, () => {
                        p.setLinks(p.links.concat([{ name: b.name, url: b.url, bid: b.id }]));
                        p.toast(`Added ${b.name}`);
                      }),
                    ),
                  ),
                ),
              ),
              extra > 0 ? h('p', { className: 'hint' }, `${extra} more. Search to find them.`) : null,
            ),
      h(
        'div',
        { className: 'row mfoot' },
        h(Button, { onClick: p.onAdd }, 'Add a shortcut'),
        p.links.length ? h(Button, { tone: 'quiet', onClick: p.onEdit }, 'Edit shortcuts') : null,
      ),
    ),
  );
}

export { SHOW_MAX, LinkMenu, menuEntry, NeedBookmarks, FolderTree, count, FolderNode, FolderMenu, MoreMenu };
