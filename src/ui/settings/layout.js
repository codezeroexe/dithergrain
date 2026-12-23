import { createElement as h } from 'react';
import { Spot } from '../controls.js';

export function LayoutTab({ s, set, adv, row, group, opt, tog, meter }) {
  return [
    group('', [
      row(
        'Scale',
        null,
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
      adv ? row('Spacing', null, opt('gap', ['Tight', 'Normal', 'Roomy'])) : null,
      row('Clear space', null, opt('space', ['Tight', 'Normal', 'Roomy'])),
      row('Focus mode', null, tog('focus', 'Focus mode')),
    ]),
  ];
}
