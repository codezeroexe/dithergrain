import { createElement as h } from 'react';
import * as D from '../vendor/dithergrain.js';
import { dateText, clockText, useNow } from '../lib/time.js';
import { faceStyle } from '../lib/type.js';

// date, time and weather, in the corner or under the center piece
function wxMark(word) {
  const w = (word || '').toLowerCase();
  let P;
  if (/thunder/.test(w)) P = '0111011111001100110001000';
  else if (/snow/.test(w)) P = '1010100100111110010010101';
  else if (/rain|drizzle|shower/.test(w)) P = '0111011111000001010101010';
  else if (/fog|mist/.test(w)) P = '0000011111000001111100000';
  else if (/cloud|overcast/.test(w)) P = '0000001110111111111100000';
  else P = '0010010101011101010100100';
  return h(
    'span',
    { className: 'wxm', 'aria-hidden': true },
    P.split('').map((c, i) => h('i', { key: i, className: c === '1' ? 'f' : '' })),
  );
}

function Info(p) {
  const s = p.s,
    now = useNow(s.seconds && s.infoTime && s.hero !== 'clock'),
    w = p.weather,
    parts = [],
    st = s.infoStyle || 'plain';
  const town = s.city ? s.city.name.split(',')[0] : ''; // the country is known to whoever lives there
  if (s.showDate) parts.push({ k: 'date', key: 'd', v: dateText(s, now) });
  if (s.infoTime && s.hero !== 'clock') parts.push({ k: 'time', key: 't', v: h(D.Roll, { value: clockText(s, now) }) });
  if (s.showWeather && s.city) {
    parts.push({
      k: 'weather',
      key: 'w',
      v: !w
        ? town
        : w.error
          ? `${town}, weather unavailable`
          : [
              st === 'meters' ? wxMark(w.word) : null,
              h(
                'b',
                { key: 'b' },
                h(D.Roll, { value: s.units === 'F' ? Math.round((w.temp * 9) / 5 + 32) : Math.round(w.temp) }),
              ),
              s.units === 'F' ? '\u00b0F' : '\u00b0C',
              h('span', { key: 'w', className: 'wd' }, ` ${w.word}, ${town}`),
            ],
    });
  }
  if (!parts.length) return null;
  const out = [];
  parts.forEach((x, i) => {
    if (st === 'plain' && i) out.push(h('span', { key: `s${i}`, className: 'sep' }, '/'));
    if (st === 'ledger')
      out.push(
        h(
          'div',
          { key: x.key, className: 'it' },
          h('span', { className: 'lb' }, x.k),
          h('span', { className: 'vl' }, x.v),
        ),
      );
    else if (st === 'cells')
      out.push(h('span', { key: x.key, className: 'it' }, h('span', { className: 'lb' }, x.k), x.v));
    else if (st === 'prompt') out.push(h('span', { key: x.key, className: 'it' }, h('em', null, `${x.k}=`), x.v));
    else out.push(h('span', { key: x.key, className: 'it' }, x.v));
  });
  // no box: like the clock and the buttons, the field keeps an even clear space around the text
  return h(
    'div',
    { className: `meta faced at-${p.place} is-${st}`, style: faceStyle(s.infoFace), 'data-hug': '' },
    out,
  );
}

export { wxMark, Info };
