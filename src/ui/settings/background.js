import { createElement as h } from 'react';
import { FIELDS, MONO_ONLY, AMOUNT } from '../../lib/data.js';
import { DEFAULTS, amountOf, colorOf } from '../../lib/settings.js';
import { Opt, opts, Meter } from '../controls.js';
import { LiveThumb } from './live-thumb.js';

const fieldOpts = FIELDS.map((f) => [f.value, f.title]);

export function BackgroundTab({ s, set, p, adv, row, group, patch, opt, tog, pick, meter, rmeter }) {
  const amount = amountOf(s, s.field);
  return [
    h(
      'section',
      { className: 'grp', key: 'bg' },
      h(
        'div',
        { className: 'thumbs', role: 'radiogroup', 'aria-label': 'Background' },
        FIELDS.map((f) => {
          const on = s.field === f.value;
          return h(
            'button',
            {
              key: f.value,
              type: 'button',
              role: 'radio',
              'aria-checked': on,
              className: `thumb${on ? ' on' : ''}`,

              onClick() {
                if (s.rotate !== 'Never' && s.rotate) {
                  set({ field: f.value, rotate: 'Never' });
                  p.toast('Automatic change turned off');
                } else set({ field: f.value });
              },
            },
            h(LiveThumb, {
              field: f.value,
              color: colorOf(s, f.value) === 'color',
              cell: s.cell,
              amount: amountOf(s, f.value),
              align: s.align,
              scheme: s.driftScheme || 'dusk',
            }),
            h('span', { className: 'tn' }, f.title),
          );
        }),
      ),
    ),
    group('Look', [
      s.field === 'drift' && colorOf(s, s.field) === 'color'
        ? row(
            'Scheme',
            null,
            h(Opt, {
              label: 'Scheme',
              options: opts([
                ['dusk', 'Dusk'],
                ['ember', 'Ember'],
                ['sea', 'Sea'],
                ['moss', 'Moss'],
                ['rose', 'Rose'],
                ['aurora', 'Aurora'],
              ]),
              value: s.driftScheme || 'dusk',
              onChange(v) {
                set({ driftScheme: v });
              },
            }),
          )
        : null,
      MONO_ONLY[s.field]
        ? row('Color', 'Mono only')
        : row(
            'Color',
            null,
            h(Opt, {
              label: 'Color',
              options: opts([
                ['mono', 'Monochrome'],
                ['color', 'Color'],
              ]),
              value: colorOf(s, s.field),
              onChange(v) {
                const c = Object.assign({}, s.colors);
                c[s.field] = v;
                set({ colors: c });
              },
            }),
          ),
      row(
        'Amount',
        AMOUNT[s.field],
        rmeter(
          h(Meter, {
            label: 'Amount',
            value: amount,
            min: 0,
            max: 100,
            step: 5,
            format(v) {
              return `${v}%`;
            },
            onChange(v) {
              const a = Object.assign({}, s.amount);
              a[s.field] = v;
              set({ amount: a });
            },
          }),
          s.amount && s.amount[s.field] != null,
          () => {
            const a = Object.assign({}, s.amount);
            delete a[s.field];
            set({ amount: a });
          },
        ),
      ),
      row('Speed', null, meter('speed', 0, 10, 1)),
      adv
        ? row(
            'Resolution',
            null,
            rmeter(
              h(Meter, {
                label: 'Resolution',
                value: 30 - s.cell,
                min: 8,
                max: 22,
                step: 1,
                format(v) {
                  return `${Math.round(1200 / (30 - v))}%`;
                },
                onChange(v) {
                  patch('cell', 30 - v);
                },
              }),
              s.cell !== DEFAULTS.cell,
              () => {
                patch('cell', DEFAULTS.cell);
              },
            ),
          )
        : null,
      row('Light under the pointer', null, tog('pointer', 'Light under the pointer')),
      row('Click effects', null, tog('press', 'Click effects')),
      adv ? row('Ripples', null, tog('ripples', 'Ripples')) : null,
    ]),
    group('Glass', [
      row(
        'Behind text',
        null,
        opt('pane', [
          ['glass', 'Frosted glass'],
          ['plain', 'Plain'],
        ]),
      ),
      s.pane === 'glass'
        ? row(
            'Frost',
            null,
            meter('frost', 0, 100, 5, (v) => `${v}%`),
          )
        : null,
      s.pane === 'glass'
        ? row(
            'Tint',
            null,
            meter('tint', 0, 100, 5, (v) => `${v}%`),
          )
        : null,
      s.pane === 'glass'
        ? row(
            'Grain',
            null,
            meter('glassGrain', 0, 100, 5, (v) => `${v}%`),
          )
        : null,
    ]),
    group('Change by itself', [
      row(
        'Change',
        null,
        pick(
          'rotate',
          [
            ['Never', 'Never'],
            ['Each tab', 'Each tab'],
            ['Hourly', 'Every hour'],
            ['Daily', 'Every day'],
            ['By time', 'By time of day'],
          ],
          'Change',
        ),
      ),
      s.rotate === 'By time' ? row('By day', null, pick('dayField', fieldOpts, 'By day')) : null,
      s.rotate === 'By time' ? row('By night', null, pick('nightField', fieldOpts, 'By night')) : null,
      s.rotate === 'By time'
        ? row(
            'Day starts',
            null,
            h('input', {
              type: 'time',
              className: 'tin time',
              value: s.dayAt,
              'aria-label': 'Day starts',
              onChange(e) {
                if (/^\d\d:\d\d$/.test(e.target.value)) {
                  if (e.target.value === s.nightAt) {
                    p.toast && p.toast('Day and night need different start times');
                    return;
                  }
                  set({ dayAt: e.target.value });
                }
              },
            }),
          )
        : null,
      s.rotate === 'By time'
        ? row(
            'Night starts',
            null,
            h('input', {
              type: 'time',
              className: 'tin time',
              value: s.nightAt,
              'aria-label': 'Night starts',
              onChange(e) {
                if (/^\d\d:\d\d$/.test(e.target.value)) {
                  if (e.target.value === s.dayAt) {
                    p.toast && p.toast('Day and night need different start times');
                    return;
                  }
                  set({ nightAt: e.target.value });
                }
              },
            }),
          )
        : null,
    ]),
  ];
}
