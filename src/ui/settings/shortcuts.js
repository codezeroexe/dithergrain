import { createElement as h } from 'react';
import { BookmarkPicker } from '../bookmark-picker.js';
import { LinksLook } from './looks.js';

export function ShortcutsTab({ s, set, p, row, group, opt, tog, pick, looks, face, btn }) {
  return [
    group('', [
      row('Show shortcuts', null, tog('shortcuts', 'Show shortcuts')),
      row(
        'Place',
        null,
        opt('linksPlace', [
          ['top', 'Top'],
          ['center', 'Center'],
        ]),
      ),
      s.linksPlace === 'top'
        ? row(
            'Align',
            null,
            pick(
              'linksAlign',
              [
                ['auto', 'Auto'],
                ['left', 'Left'],
                ['center', 'Center'],
                ['right', 'Right'],
              ],
              'Align',
            ),
          )
        : null,
      row('Size', null, opt('tile', ['S', 'M', 'L'])),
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
      row('Hide More', 'Shows again when shortcuts overflow', tog('hideMore', 'Hide More')),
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
      row('Font', null, face('tileFace')),
      row(
        'Add your own',
        null,
        btn('Add', () => {
          p.onClose();
          p.onAdd();
        }),
      ),
    ]),
    h(
      'section',
      { className: 'grp', key: 'bm' },
      h('h3', null, 'From bookmarks'),
      h(
        'div',
        { className: 'card pad' },
        h(BookmarkPicker, {
          links: s.links,
          setLinks(l) {
            set({ links: l });
          },
          toast: p.toast,
        }),
      ),
    ),
  ];
}
