// Small pictures for the settings, drawn with the page's own parts and styles.
import { createElement as h, useEffect, useState } from 'react';
import { faceStyle } from '../../lib/type.js';
import { isFolder } from '../../lib/bookmarks.js';

export function SearchLook({ look, engine }) {
  const st = look.toLowerCase().replace(/\s+/g, '-');
  const i = (className) => h('i', { className });
  return h(
    'span',
    { className: `search s-${st} z-S` },
    h(
      'span',
      { className: 'sbox' },
      st === 'brackets' ? i('br') : null,
      st === 'crop-marks' ? h('span', { className: 'cm' }, h('i'), h('i'), h('i'), h('i')) : null,
      st === 'tab' ? h('span', { className: 'tlbl' }, engine) : null,
      st === 'ruler' ? h('span', { className: 'rfill' }, h('span', null, 'Search')) : null,
      st === 'cells' ? h('span', { className: 'etag' }, engine) : null,
      st === 'prompt' ? h('span', { className: 'ptag' }, h('em', null, '~ '), '$') : null,
      h('span', { className: 'q' }, 'Search'),
      st === 'brackets' ? i('br') : null,
    ),
  );
}

export function LinksLook({ look, links, face }) {
  const own = links.filter((l) => !isFolder(l)).map((l) => l.name);
  const names = [...new Set([...own, 'Mail', 'News'])].sort((a, b) => a.length - b.length).slice(0, 2);
  return h(
    'span',
    { className: `faced tl-${look}`, style: faceStyle(face) },
    h(
      'span',
      { className: 'tb-row' },
      names.map((n, i) =>
        h(
          'span',
          { key: i, className: 'd-btn d-btn-secondary d-btn-sm bl still' },
          h('i', null, '['),
          h('span', null, look === 'index' ? `0${i + 1} ${n}` : n),
          h('i', null, ']'),
        ),
      ),
    ),
  );
}

// the page as it is now: where the clock and search stand, and every widget at its place and size
export function PageMap({ watch, onClick }) {
  const [boxes, setBoxes] = useState([]);
  useEffect(() => {
    const pct = (v, all) => `${((v / all) * 100).toFixed(2)}%`;
    const read = (sel, cls) =>
      [...document.querySelectorAll(sel)].map((el) => {
        const r = el.getBoundingClientRect();
        return {
          cls,
          style: {
            left: pct(r.left, innerWidth),
            top: pct(r.top, innerHeight),
            width: pct(r.width, innerWidth),
            height: pct(r.height, innerHeight),
          },
        };
      });
    setBoxes([...read('.main .gone', 'c'), ...read('.wgrid .wg', 'w')]);
  }, [watch]);
  return h(
    'button',
    {
      type: 'button',
      className: 'pmap',
      'aria-label': 'Edit layout',
      style: { aspectRatio: `${innerWidth} / ${innerHeight}` },
      onClick,
    },
    boxes.map((b, i) => h('i', { key: i, className: b.cls, style: b.style })),
  );
}
