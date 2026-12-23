import { createElement as h } from 'react';
import { BookmarkPicker } from '../bookmark-picker.js';
import { LinkList } from './links.js';
import { LinksLook } from './looks.js';

export function ShortcutsTab({ s, set, p, row, extra, group, opt, tog, pick, looks, face, meter }) {
  const n = s.links.length;
  const shows = p.fit == null || p.fit >= n ? `All ${n} show now` : `${p.fit} of ${n} show now, the rest are in More`;
  if (!s.shortcuts) return [group('', [row('Show shortcuts', null, tog('shortcuts', 'Show shortcuts'))])];
  return [
    group('', [
      row('Show shortcuts', null, tog('shortcuts', 'Show shortcuts')),
      row(
        'Place',
        null,
        opt('linksPlace', [
          ['top', 'Top of the page'],
          ['center', 'Under the search'],
        ]),
      ),
      s.linksPlace === 'top'
        ? row(
            'Align',
            null,
            opt('linksAlign', [
              ['auto', 'Auto'],
              ['left', 'Left'],
              ['center', 'Center'],
              ['right', 'Right'],
            ]),
          )
        : null,
      row(
        'Show at most',
        shows,
        meter('linksMax', 0, 20, 1, (v) => (v ? String(v) : 'All'), 'Show at most'),
      ),
      row('Rows', 'What does not fit goes into More', opt('linksRows', [1, 2, 3])),
      row(
        'More button',
        'Holds the overflow and every bookmark',
        opt('linksMore', [
          ['always', 'Always'],
          ['needed', 'When needed'],
        ]),
      ),
    ]),
    group('Your shortcuts', [
      extra(
        'Your shortcuts order rename remove add',
        h(LinkList, {
          key: 'list',
          links: s.links,
          fit: p.fit,
          move: p.move,
          remove: p.remove,
          rename: p.rename,
          add: (l) => set({ links: [...s.links, l] }),
          toast: p.toast,
        }),
      ),
    ]),
    group('Style', [
      row(
        'Style',
        null,
        looks(
          'tileLook',
          [
            ['brackets', 'Brackets'],
            ['cells', 'Cells'],
            ['plain', 'Plain'],
            ['underline', 'Underline'],
            ['terminal', 'Terminal'],
            ['index', 'Numbered'],
          ],
          'Style',
          (v) => h(LinksLook, { look: v, links: s.links, face: s.tileFace }),
        ),
        true,
      ),
      row('Size', null, opt('tile', ['S', 'M', 'L'])),
      row('Font', null, face('tileFace')),
      row(
        'Folder label',
        null,
        pick(
          'folderLook',
          [
            ['slash', 'Name/'],
            ['plus', '+ Name'],
            ['chevron', 'Name \u25be'],
            ['plain', 'Name'],
          ],
          'Folder label',
        ),
      ),
      row(
        'Folder opens as',
        null,
        opt('folderView', [
          ['accordion', 'Accordion'],
          ['sections', 'Sections'],
        ]),
      ),
    ]),
    group('From bookmarks', [
      extra(
        'From bookmarks pick folder',
        h(
          'div',
          { className: 'card pad', key: 'bm' },
          h(BookmarkPicker, { links: s.links, setLinks: (links) => set({ links }), toast: p.toast }),
        ),
      ),
    ]),
  ];
}
