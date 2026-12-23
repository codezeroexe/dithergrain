import { createElement as h, useState } from 'react';
import * as D from '../vendor/dithergrain.js';
import { hasBookmarksApi, useBookmarks, askBookmarks } from '../lib/bookmarks.js';
import { api } from '../lib/env.js';
import { domain } from '../lib/url.js';
import { SHOW_MAX } from './menus.js';

function BookmarkPicker(p) {
  const ps = useState(hasBookmarksApi()),
    allowed = ps[0],
    setAllowed = ps[1];
  const qs = useState(''),
    q = qs[0],
    setQ = qs[1];
  const data = useBookmarks(allowed),
    list = data && data.items;
  const picked = {},
    pickedF = {};
  p.links.forEach((l) => {
    if (l.folder) pickedF[l.fid] = true;
    else if (l.bid) picked[l.bid] = true;
  });
  function ask() {
    askBookmarks(p.toast, () => {
      setAllowed(true);
    });
  }
  function forget() {
    api.permissions.remove({ permissions: ['bookmarks'] }).then(() => {
      setAllowed(false);
      p.toast('Bookmark access removed. Your shortcuts stay.');
    });
  }
  if (!allowed) {
    return h(
      'div',
      { className: 'bmk' },
      h(
        'p',
        { className: 'hint' },
        'Pick shortcuts and folders from your bookmarks. The browser asks you once to allow reading them; nothing leaves this page.',
      ),
      h('div', { className: 'row' }, h(D.Button, { variant: 'secondary', size: 'sm', onClick: ask }, 'Use bookmarks')),
    );
  }
  if (!list) return h('p', { className: 'hint' }, 'Reading bookmarks...');
  const needle = q.trim().toLowerCase();
  let shown = needle ? list.filter((b) => `${b.name} ${b.url} ${b.path}`.toLowerCase().includes(needle)) : list;
  const more = shown.length - SHOW_MAX;
  shown = shown.slice(0, SHOW_MAX);
  const groups = [],
    byPath = {},
    pidOf = {};
  shown.forEach((b) => {
    if (!byPath[b.path]) {
      byPath[b.path] = [];
      groups.push(b.path);
      pidOf[b.path] = b.pid;
    }
    byPath[b.path].push(b);
  });
  function toggle(b, on) {
    if (on) p.setLinks(p.links.concat([{ name: b.name, url: b.url, bid: b.id }]));
    else p.setLinks(p.links.filter((l) => l.bid !== b.id));
  }
  function toggleF(f, on) {
    if (on) p.setLinks(p.links.concat([{ name: f.name, fid: f.id, folder: true }]));
    else p.setLinks(p.links.filter((l) => !(l.folder && l.fid === f.id)));
  }
  const count = Object.keys(picked).length + Object.keys(pickedF).length;
  return h(
    'div',
    { className: 'bmk' },
    h(
      'div',
      { className: 'bmk-top' },
      h('input', {
        className: 'tin wide',
        value: q,
        placeholder: `Search ${list.length} bookmarks`,
        'aria-label': 'Search bookmarks',
        onChange(e) {
          setQ(e.target.value);
        },
      }),
      h('small', null, `${count} on the page`),
    ),
    list.length ? null : h('p', { className: 'hint' }, 'No bookmarks with a web address yet.'),
    groups.map((g) => {
      const f = data.folders[pidOf[g]];
      return h(
        'div',
        { key: g || '-', className: 'bmk-g' },
        h(
          'div',
          { className: 'bmk-h' },
          h('h5', null, g || 'Bookmarks'),
          f
            ? h(
                D.Check,
                {
                  checked: !!pickedF[f.id],
                  onChange(e) {
                    toggleF(f, e.target.checked);
                  },
                },
                h('small', null, 'Folder button'),
              )
            : null,
        ),
        byPath[g].map((b) =>
          h(
            D.Check,
            {
              key: b.id,
              checked: !!picked[b.id],
              onChange(e) {
                toggle(b, e.target.checked);
              },
            },
            h('span', { className: 'bmk-n' }, h('b', null, b.name), h('small', null, domain(b.url))),
          ),
        ),
      );
    }),
    more > 0 ? h('p', { className: 'hint' }, `${more} more. Search to find them.`) : null,
    h(
      'div',
      { className: 'row' },
      count
        ? h(
            D.Button,
            {
              variant: 'quiet',
              size: 'sm',
              onClick() {
                p.setLinks(p.links.filter((l) => !l.bid && !l.folder));
              },
            },
            'Clear picked',
          )
        : null,
      h(D.Button, { variant: 'quiet', size: 'sm', onClick: forget }, 'Stop reading bookmarks'),
    ),
  );
}

export { BookmarkPicker };
