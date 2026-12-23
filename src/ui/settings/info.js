import { createElement as h } from 'react';
import { useState } from 'react';
import { dateText } from '../../lib/time.js';
import { Info } from '../info.js';

// a small picture of the line holds two of its parts; the looks that name each part get the short ones
const small = (look) => {
  const named = look === 'cells' || look === 'prompt';
  return { infoStyle: look, dateFmt: 'num', showDate: !named, infoTime: named, hero: 'none', showWeather: true };
};

// a place name to coordinates, with Open-Meteo's geocoder
async function findCity(name) {
  const r = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?count=1&name=${encodeURIComponent(name.slice(0, 80))}`,
    { credentials: 'omit', referrerPolicy: 'no-referrer' },
  );
  if (!r.ok) throw new Error(r.status);
  const hit = (await r.json())?.results?.[0];
  if (!hit || !isFinite(hit.latitude) || !isFinite(hit.longitude)) return null;
  return { name: String(hit.name || name).slice(0, 80), lat: +hit.latitude, lon: +hit.longitude };
}

export function InfoTab({ s, set, p, row, group, opt, tog, pick, looks, face, btn }) {
  const d = new Date();
  const [city, setCity] = useState('');
  const [busy, setBusy] = useState(false);
  function setPlace() {
    const name = city.trim();
    if (!name || busy) return;
    setBusy(true);
    findCity(name)
      .then((found) => {
        if (!found) return p.toast(`No place called ${name}`);
        set({ city: found, showWeather: true });
        setCity('');
        p.toast(`Weather set to ${found.name}`);
      })
      .catch(() => p.toast('Weather service unreachable'))
      .then(() => setBusy(false));
  }
  const place = [
    row(
      'Place',
      null,
      opt('infoPlace', [
        ['corner', 'Top corner'],
        ['center', 'Center'],
        ['off', 'Off'],
      ]),
    ),
    s.infoPlace === 'corner'
      ? row(
          'Corner',
          null,
          opt('infoSide', [
            ['left', 'Left'],
            ['right', 'Right'],
          ]),
        )
      : null,
  ];
  if (s.infoPlace === 'off') return [group('', place)];
  return [
    group('', [
      ...place,
      row('Date', null, tog('showDate', 'Date')),
      s.showDate
        ? row(
            'Date format',
            dateText(s, d),
            pick(
              'dateFmt',
              [
                ['long', 'Long'],
                ['short', 'Short'],
                ['num', 'Numbers'],
                ['iso', 'ISO'],
              ],
              'Date format',
            ),
          )
        : null,
      s.hero === 'clock'
        ? row('Time', 'Shows when the center piece is not the clock', h('span', { className: 'off' }, 'In the clock'))
        : row('Time', null, tog('infoTime', 'Time')),
      row('Weather', 'From Open-Meteo', tog('showWeather', 'Weather')),
      s.showWeather
        ? row(
            'City',
            s.city ? s.city.name : 'Not set',
            h(
              'div',
              { className: 'row' },
              h('input', {
                className: 'tin',
                value: city,
                placeholder: 'City',
                'aria-label': 'City',
                onChange(e) {
                  setCity(e.target.value);
                },
                onKeyDown(e) {
                  if (e.key === 'Enter') setPlace();
                },
              }),
              btn(busy ? 'Finding' : 'Set', setPlace),
            ),
          )
        : null,
      s.showWeather
        ? row(
            'Units',
            null,
            opt('units', [
              ['C', '\u00b0C'],
              ['F', '\u00b0F'],
            ]),
          )
        : null,
      row('Font', null, face('infoFace')),
      row(
        'Style',
        null,
        looks(
          'infoStyle',
          [
            ['plain', 'Plain'],
            ['brackets', 'Brackets'],
            ['cells', 'Cells'],
            ['ledger', 'Ledger'],
            ['prompt', 'Prompt'],
            ['meters', 'Meters'],
            ['tab', 'Tab'],
          ],
          'Style',
          (v) => h(Info, { s: { ...s, ...small(v) }, place: 'look', weather: p.weather }),
        ),
        true,
      ),
    ]),
  ];
}
