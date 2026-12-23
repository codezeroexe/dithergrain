import { createElement as h } from 'react';
import { allow, REFUSED } from '../../lib/permissions.js';
import { CYCLE, SEARCH_STYLES, ENGINES, PANEL_STYLES, BANGS } from '../../lib/data.js';
import { Tog } from '../controls.js';
import { SearchLook } from './looks.js';

export function SearchTab({ s, set, p, row, extra, group, patch, opt, tog, pick, looks, face }) {
  const ask = (key, need) => (on) => {
    if (!on) return patch(key, false);
    allow(need).then((ok) => (ok ? patch(key, true) : p.toast(REFUSED)));
  };
  const box = row('Search box', null, tog('showSearch', 'Search box'));
  if (!s.showSearch) return [group('', [box])];
  return [
    group('', [
      box,
      row(
        'Style',
        null,
        looks('searchStyle', SEARCH_STYLES, 'Style', (v) => h(SearchLook, { look: v, engine: s.engine })),
        true,
      ),
      row(
        'Place',
        null,
        opt('searchPlace', [
          ['with', 'With clock'],
          ['top', 'Top'],
          ['bottom', 'Bottom'],
        ]),
      ),
      s.searchPlace !== 'with'
        ? row(
            'Align',
            null,
            opt('searchAlign', [
              ['left', 'Left'],
              ['center', 'Center'],
              ['right', 'Right'],
            ]),
          )
        : null,
      row('Search engine', null, pick('engine', Object.keys(ENGINES), 'Search engine')),
      row('Results', null, pick('searchPanel', ['Match'].concat(PANEL_STYLES), 'Results')),
      row('Sites and cycle', null, pick('searchSites', ['Match'].concat(PANEL_STYLES), 'Sites and cycle')),
      row('Shift+Enter cycles', 'Hold Shift, press Enter to step through the ticked sites, let go to open'),
      extra(
        `Shift+Enter cycles sites ${BANGS.map((b) => b.name).join(' ')}`,
        h(
          'div',
          { key: 'cyc', className: 'cyc-pick' },
          BANGS.map((b) => {
            const cur = s.cycle && s.cycle.length ? s.cycle : CYCLE,
              on = cur.includes(b.key);
            return h(
              'label',
              { key: b.key, className: `cbx${on ? ' on' : ''}` },
              h('input', {
                type: 'checkbox',
                checked: on,
                onChange() {
                  const n = on ? cur.filter((k) => k !== b.key) : cur.concat([b.key]);
                  if (n.length) set({ cycle: n });
                },
              }),
              h('i', { 'aria-hidden': true }, on ? '\u00d7' : ''),
              h('span', null, b.name),
              h('small', null, `!${b.key}`),
            );
          }),
        ),
      ),
      row('Size', null, opt('searchSize', ['S', 'M', 'L'])),
      row('Font', null, face('searchFace')),
    ]),
    group('Find as you type', [
      row(
        'Open tabs',
        'Needs permission',
        h(Tog, { on: !!s.findTabs, label: 'Open tabs', onChange: ask('findTabs', { permissions: ['tabs'] }) }),
      ),
      row(
        'History',
        'Needs permission',
        h(Tog, { on: !!s.findHist, label: 'History', onChange: ask('findHist', { permissions: ['history'] }) }),
      ),
      row(
        'Recently closed',
        null,
        h(Tog, {
          on: !!s.findClosed,
          label: 'Recently closed',
          onChange: ask('findClosed', { permissions: ['sessions'] }),
        }),
      ),
      row(
        'Live suggestions',
        'Sends typing to Google',
        h(Tog, {
          on: !!s.findLive,
          label: 'Live suggestions',
          onChange: ask('findLive', { origins: ['https://suggestqueries.google.com/*'] }),
        }),
      ),
      row('Paste and go', null, tog('pasteGo', 'Paste and go')),
      row('Keys', 'Ctrl/Cmd + Enter: background. Alt + Enter: all sites'),
    ]),
    extra('', h('p', { className: 'hint', key: 'h' }, 'Type ! for a site, a sum such as 12*7, or 5 km to mi.')),
  ];
}
