import { createElement as h } from 'react';
import { Spot } from '../controls.js';

export function LayoutTab({ s, set, row, extra, group, patch, opt, tog, meter }) {
  return [
    group('', [
      row(
        'Scale',
        'Everything on the page; this panel stays as it is',
        meter('uiScale', 60, 140, 5, (v) => `${v}%`, 'Scale'),
      ),
      row(
        'Position and height',
        'The widgets take the side that stays free',
        h(Spot, {
          label: 'Position and height',
          x: s.align,
          y: s.valign,
          onChange: (align, valign) => set({ align, valign }),
        }),
      ),
      row('Spacing', 'Between the clock, search and shortcuts', opt('gap', ['Tight', 'Normal', 'Roomy'])),
      row('Clear space', 'Around text, on the background', opt('space', ['Tight', 'Normal', 'Roomy'])),
      row('Focus mode', 'Only the center piece and search', tog('focus', 'Focus mode')),
    ]),
    group('Corners', [
      extra(
        'Corners name key legend focus button settings button',
        h(
          'div',
          { key: 'cb', className: 'cyc-pick two' },
          [
            ['showName', 'Name', 'bottom left'],
            ['hints', 'Key legend', 'bottom'],
            ['btnFocus', 'Focus button', 'bottom right'],
            ['btnSettings', 'Settings button', 'or press ,'],
          ].map((c) => {
            const on = !!s[c[0]];
            return h(
              'label',
              { key: c[0], className: `cbx${on ? ' on' : ''}` },
              h('input', {
                type: 'checkbox',
                checked: on,
                onChange() {
                  patch(c[0], !on);
                },
              }),
              h('i', { 'aria-hidden': true }, on ? '\u00d7' : ''),
              h('span', null, c[1]),
              h('small', null, c[2]),
            );
          }),
        ),
      ),
    ]),
  ];
}
