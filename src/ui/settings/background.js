import { createElement as h, Fragment, useRef } from 'react';
import { LOOKS } from '../../field/looks.js';
import { FIELDS, AMOUNT } from '../../lib/data.js';
import { addPicture, dropPicture } from '../../lib/picture.js';
import {
  DEFAULTS,
  amountOf,
  bloomOf,
  colorOf,
  fieldOpts,
  fieldsOf,
  glowOf,
  knobOf,
  ownOn,
  paletteOf,
  tintOf,
  trioOf,
} from '../../lib/settings.js';
import { Meter } from '../controls.js';
import { Thumb } from './thumb.js';

const without = (o, keys) => Object.fromEntries(Object.entries(o).filter(([k]) => !keys.includes(k)));
const percent = (v) => `${v}%`;
const css = (c) => `rgb(${c.map((v) => Math.round(v * 255)).join(' ')})`;

// a palette's light, from bright to deep; the picture's own colours have none to show
const swatch = (p) => (p ? p.slice(0, 3).map((c, i) => h('i', { key: i, style: { background: css(c) } })) : h('i'));

// one choice out of the palettes, one ink, or a colour of your own
function Colors({ s, set }) {
  const { field } = s;
  const mode = colorOf(s, field);
  const palette = paletteOf(s, field);
  const own = tintOf(s, field);
  const choose = (color, name) =>
    set({
      colors: { ...s.colors, [field]: color },
      ...(name && { palettes: { ...s.palettes, [field]: name } }),
    });
  const chip = (key, on, onClick, sw, cls = '') =>
    h(
      'button',
      { key, type: 'button', role: 'radio', 'aria-checked': on, className: `pal${on ? ' on' : ''}${cls}`, onClick },
      h('span', { className: 'sw', 'aria-hidden': true }, sw),
      h('span', null, key),
    );
  return h(
    'div',
    { className: 'pals', role: 'radiogroup', 'aria-label': 'Color' },
    Object.entries(LOOKS[field].palettes || {}).map(([name, p]) =>
      name === 'Your colors'
        ? chip(
            name,
            mode === 'color' && palette === name,
            () => choose('color', name),
            trioOf(s, field).map((c, i) => h('i', { key: i, style: { background: c } })),
          )
        : chip(name, mode === 'color' && palette === name, () => choose('color', name), swatch(p), p ? '' : ' plain'),
    ),
    chip('Mono', mode === 'mono', () => choose('mono'), h('i', { style: { background: '#f4f4f4' } })),
    chip('Your tint', mode === 'tint', () => choose('tint'), h('i', { style: { background: own } })),
  );
}

// what the control of its own does, where its name does not say
const KNOB = {
  ripple: 'Of the shape in the middle',
  image: 'How much the picture moves; 0 holds it still',
};

export function BackgroundTab({ s, set, p, row, extra, group, patch, opt, tog, pick, meter, rmeter, btn }) {
  const { field } = s;
  const file = useRef(null);
  const choices = fieldsOf(s).map((f) => [f.value, f.title]);
  // picking a background by hand ends the automatic change
  const choose = (v, more) => {
    const held = s.rotate !== 'Never';
    set({ field: v, ...(held && { rotate: 'Never' }), ...more });
    if (held) p.toast('Automatic change turned off');
  };
  const open = () => file.current.click();
  const load = (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    addPicture(f).then(
      (picture) => choose('image', { picture }),
      () => p.toast('That file is not a picture this browser can read'),
    );
  };
  // a slider whose value each background keeps for itself
  const own = (label, hint, key, value) =>
    row(
      label,
      hint,
      rmeter(
        h(Meter, {
          label,
          value,
          min: 0,
          max: 100,
          step: 5,
          format: percent,
          onChange: (v) => set({ [key]: { ...s[key], [field]: v } }),
        }),
        s[key][field] != null,
        () => {
          set({ [key]: without(s[key], [field]) });
        },
      ),
    );
  const thumb = (f) => {
    const on = field === f.value;
    const empty = f.value === 'image' && !s.picture;
    // a still picture has no use for these
    const look = without(fieldOpts(s, f.value, false), [
      'speed',
      'pointer',
      'press',
      'frost',
      'tint',
      'noise',
      'round',
    ]);
    return h(
      'button',
      {
        key: f.value,
        type: 'button',
        role: 'radio',
        'aria-checked': on,
        className: `thumb${on ? ' on' : ''}`,
        onClick: () => (empty ? open() : choose(f.value)),
      },
      empty
        ? h('span', { className: 'tp tp-bare', 'aria-hidden': true }, '+ Add a picture')
        : f.value === 'bare'
          ? h('span', { className: 'tp tp-bare', 'aria-hidden': true }, '$ \u2588')
          : h(Thumb, { opt: look }),
      h('span', { className: 'tn' }, f.title),
    );
  };
  return [
    extra(
      `Background ${FIELDS.map((f) => f.title).join(' ')}`,
      h(
        'section',
        { className: 'grp', key: 'bg' },
        h('div', { className: 'thumbs', role: 'radiogroup', 'aria-label': 'Background' }, FIELDS.map(thumb)),
        h('input', {
          ref: file,
          type: 'file',
          accept: 'image/*',
          hidden: true,
          'aria-label': 'Your image',
          onChange: load,
        }),
      ),
    ),
    field === 'image'
      ? group('Your image', [
          row(
            'Picture',
            'Stays on this computer',
            h(
              Fragment,
              null,
              btn('Remove', () => {
                set({ picture: '', field: DEFAULTS.field });
                dropPicture();
              }),
              btn('Replace', open),
            ),
          ),
          row(
            'Size',
            null,
            opt('pictureFit', [
              ['fill', 'Fill the page'],
              ['fit', 'Show all of it'],
            ]),
          ),
          row('Swap light and dark', 'For drawings on white', tog('pictureInvert', 'Swap light and dark')),
        ])
      : null,
    field === 'bare'
      ? null
      : group('Look', [
          row('Color', null, h(Colors, { s, set }), true),
          colorOf(s, field) === 'tint'
            ? row(
                'Tint',
                null,
                h('input', {
                  type: 'color',
                  className: 'tin color',
                  'aria-label': 'Tint',
                  value: tintOf(s, field),
                  onChange: (e) => set({ tints: { ...s.tints, [field]: e.target.value } }),
                }),
              )
            : null,
          ...(ownOn(s, field)
            ? Object.keys(LOOKS[field].own).map((name, i) =>
                row(
                  name,
                  null,
                  h('input', {
                    type: 'color',
                    className: 'tin color',
                    'aria-label': name,
                    value: trioOf(s, field)[i],
                    onChange: (e) => set({ trios: { ...s.trios, [field]: trioOf(s, field).with(i, e.target.value) } }),
                  }),
                ),
              )
            : []),
          LOOKS[field] ? own(LOOKS[field].knob.name, KNOB[field], 'knobs', knobOf(s, field)) : null,
          LOOKS[field]
            ? own('Glow', LOOKS[field].bloom ? 'Close around the characters' : null, 'glows', glowOf(s, field))
            : null,
          LOOKS[field]?.bloom ? own('Bloom', 'The wide light around the lines', 'blooms', bloomOf(s, field)) : null,
          AMOUNT[field] ? own('Amount', AMOUNT[field], 'amount', amountOf(s, field)) : null,
          field === 'ball-moon'
            ? row(
                'Phase',
                s.moonPhase < 0 ? 'As it is today' : null,
                rmeter(
                  h(Meter, {
                    label: 'Phase',
                    value: Math.max(0, s.moonPhase),
                    min: 0,
                    max: 100,
                    step: 5,
                    format: (v) => (s.moonPhase < 0 ? 'Today' : percent(v)),
                    onChange: (v) => patch('moonPhase', v),
                  }),
                  s.moonPhase >= 0,
                  () => patch('moonPhase', -1),
                  'Back to today',
                ),
              )
            : null,
          row('Speed', s.effects === 'Still' ? 'Held still by Frame rate in Motion' : null, meter('speed', 0, 10, 1)),
          row(
            'Resolution',
            null,
            rmeter(
              h(Meter, {
                label: 'Resolution',
                value: 30 - s.cell,
                min: 8,
                max: 22,
                step: 1,
                format: (v) => `${Math.round(1200 / (30 - v))}%`,
                onChange: (v) => patch('cell', 30 - v),
              }),
              s.cell !== DEFAULTS.cell,
              () => patch('cell', DEFAULTS.cell),
            ),
          ),
          row('Light under the pointer', null, tog('pointer', 'Light under the pointer')),
          row('Click effects', 'Each background answers a press its own way', tog('press', 'Click effects')),
          row('Rings', 'A ring of light around each press', tog('ripples', 'Rings')),
        ]),
    field === 'bare'
      ? null
      : group('Glass', [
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
                'Blur',
                '0% is clear, with the background sharp behind it',
                meter('frost', 0, 100, 5, percent, 'Blur'),
              )
            : null,
          s.pane === 'glass' ? row('Tint', 'How dark the glass is', meter('tint', 0, 100, 5, percent, 'Tint')) : null,
          s.pane === 'glass' ? row('Grain', null, meter('glassGrain', 0, 100, 5, percent, 'Grain')) : null,
          s.pane === 'glass' ? row('Rounded corners', null, tog('glassRound', 'Rounded corners')) : null,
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
      s.rotate === 'By time' ? row('By day', null, pick('dayField', choices, 'By day')) : null,
      s.rotate === 'By time' ? row('By night', null, pick('nightField', choices, 'By night')) : null,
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
