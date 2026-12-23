import { createElement as h } from 'react';
import * as D from '../../vendor/dithergrain.js';
import { CLOCK_TEXT, CLOCK_CHANGE } from '../../lib/data.js';

const LOGOS = [
  ['grain', 'Dithergrain'],
  ['helium', 'Helium'],
  ['chrome', 'Chrome'],
  ['word', 'Word'],
  ['image', 'Your image'],
];

function shrinkImage(file) {
  return new Promise((ok, no) => {
    const img = new Image(),
      url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, 320 / Math.max(img.width, img.height)),
        c = document.createElement('canvas');
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      ok({ src: c.toDataURL('image/png'), ratio: `${c.width} / ${c.height}` });
    };
    img.onerror = no;
    img.src = url;
  });
}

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
                    D.FileDrop,
                    {
                      accept: 'image/*',
                      onFile(f) {
                        shrinkImage(f).then(
                          (r) => {
                            set({ logoImage: r });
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
