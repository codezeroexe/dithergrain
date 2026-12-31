import { createElement as h } from 'react';
import { CLOCK_TEXT, CLOCK_CHANGE } from '../../lib/data.js';
import { shrink } from '../../lib/picture.js';
import { FilePick } from '../parts.js';

const LOGOS = [
  ['grain', 'Dithergrain'],
  ['helium', 'Helium'],
  ['chrome', 'Chrome'],
  ['word', 'Word'],
  ['image', 'Your image'],
];

export function CenterTab({ s, set, p, row, group, opt, tog, pick, meter, face, btn }) {
  return [
    group('', [
      row(
        'Center piece',
        null,
        opt('hero', [
          ['clock', 'Clock'],
          ['greeting', 'Greeting'],
          ['logo', 'Logo'],
          ['minimal', 'Nothing'],
        ]),
      ),
    ]),
    s.hero === 'clock'
      ? group('Clock', [
          row('Font', null, face('clock')),
          row(
            'Weight',
            null,
            meter('clockWeight', 0, 900, 50, (v) => (v ? String(v) : 'Auto'), 'Weight'),
          ),
          row('Change', CLOCK_TEXT[s.clockStyle], pick('clockStyle', CLOCK_CHANGE, 'Change')),
          row(
            'Hours',
            null,
            opt('hours', [
              ['12 h', '12 h'],
              ['24 h', '24 h'],
            ]),
          ),
          row('Seconds', null, tog('seconds', 'Seconds')),
          row(
            'Size',
            null,
            meter('heroSize', 40, 160, 5, (v) => `${v}%`, 'Size'),
          ),
        ])
      : null,
    s.hero === 'greeting'
      ? group('Greeting', [
          row(
            'Your name',
            null,
            h('input', {
              className: 'tin',
              value: s.userName,
              maxLength: 24,
              placeholder: 'Name',
              'aria-label': 'Your name',
              onChange(e) {
                set({ userName: e.target.value });
              },
            }),
          ),
          row(
            'Lines',
            null,
            opt('greetLines', [
              ['one', 'Fit one line'],
              ['two', 'Wrap'],
            ]),
          ),
          row('Font', null, face('greetFace')),
          row(
            'Weight',
            null,
            meter('greetWeight', 0, 900, 50, (v) => (v ? String(v) : 'Auto'), 'Weight'),
          ),
          row('Time under it', null, tog('greetClock', 'Time under it')),
          s.greetClock
            ? row(
                'Hours',
                null,
                opt('hours', [
                  ['12 h', '12 h'],
                  ['24 h', '24 h'],
                ]),
              )
            : null,
          row(
            'Size',
            null,
            meter('heroSize', 40, 160, 5, (v) => `${v}%`, 'Size'),
          ),
        ])
      : null,
    s.hero === 'logo'
      ? group('Logo', [
          row('Logo', null, pick('logoKind', LOGOS, 'Logo')),
          s.logoKind === 'word'
            ? row(
                'Word',
                null,
                h('input', {
                  className: 'tin',
                  value: s.logoText,
                  maxLength: 18,
                  'aria-label': 'Word',
                  onChange(e) {
                    set({ logoText: e.target.value });
                  },
                }),
              )
            : null,
          s.logoKind === 'word' ? row('Font', null, face('logoFace')) : null,
          s.logoKind === 'word'
            ? row(
                'Weight',
                null,
                meter('logoWeight', 0, 900, 50, (v) => (v ? String(v) : 'Auto'), 'Weight'),
              )
            : null,
          s.logoKind === 'helium' || s.logoKind === 'chrome'
            ? row('Wordmark', null, tog('logoWord', 'Wordmark'))
            : null,
          s.logoKind === 'image'
            ? row(
                'Picture',
                s.logoImage ? 'Set' : 'None yet',
                h(
                  'div',
                  { className: 'row' },
                  h(
                    FilePick,
                    {
                      accept: 'image/*',
                      label: 'Logo picture',
                      onFile(f) {
                        shrink(f, 320).then(
                          (r) => {
                            set({ logoImage: { src: r.src, ratio: `${r.w} / ${r.h}` } });
                            p.toast('Logo set');
                          },
                          () => {
                            p.toast('That file is not an image');
                          },
                        );
                      },
                    },
                    s.logoImage ? 'Replace' : 'Pick',
                  ),
                  s.logoImage
                    ? btn('Remove', () => {
                        set({ logoImage: null });
                      })
                    : null,
                ),
              )
            : null,
          row(
            'Size',
            null,
            meter('heroSize', 40, 160, 5, (v) => `${v}%`, 'Size'),
          ),
        ])
      : null,
  ];
}
