export function LayoutTab({ adv, row, group, opt, tog, meter }) {
  return [
    group('', [
      row(
        'Scale',
        null,
        meter('uiScale', 60, 140, 5, (v) => `${v}%`, 'Scale'),
      ),
      row(
        'Position',
        null,
        opt('align', [
          ['left', 'Left'],
          ['center', 'Center'],
          ['right', 'Right'],
        ]),
      ),
      adv
        ? row(
            'Height',
            null,
            opt('valign', [
              ['top', 'Top'],
              ['middle', 'Middle'],
              ['bottom', 'Bottom'],
            ]),
          )
        : null,
      adv ? row('Spacing', null, opt('gap', ['Tight', 'Normal', 'Roomy'])) : null,
      row('Clear space', null, opt('space', ['Tight', 'Normal', 'Roomy'])),
      row('Focus mode', null, tog('focus', 'Focus mode')),
    ]),
  ];
}
