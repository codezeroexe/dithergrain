import { INTRO_TEXT } from '../../lib/data.js';

export function MotionTab({ s, p, row, group, opt, tog, pick, meter, btn }) {
  return [
    group('Intro', [
      row(
        'Entrance',
        INTRO_TEXT[s.intro],
        pick('intro', [
          ['Field', 'Background'],
          ['Quick', 'Quick'],
          ['None', 'None'],
        ]),
      ),
      row('Play on', null, pick('introWhen', ['First tab', 'Every tab', 'Never'], 'Play on')),
      row(
        'Animation speed',
        null,
        meter('motion', 0.5, 2, 0.25, (v) => `${v}\u00d7`, 'Animation speed'),
      ),
      row(
        'Play intro',
        null,
        btn('Play', () => {
          p.replay();
        }),
      ),
    ]),
    group('Effects', [
      row(
        'Frame rate',
        null,
        opt('effects', [
          ['Full', 'Display'],
          ['Light', '30 fps'],
          ['Still', 'Still'],
        ]),
      ),
      row(
        'On battery',
        null,
        opt('battery', [
          ['move', 'Keep moving'],
          ['still', 'Hold still'],
        ]),
      ),
      row('Dither between changes', null, tog('changeAnim', 'Dither between changes')),
      row('Quiet when idle', 'After 8 s', tog('idle', 'Quiet when idle')),
    ]),
  ];
}
