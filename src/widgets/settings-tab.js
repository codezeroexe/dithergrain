import { createElement as h, useState } from 'react';
import { allow, REFUSED } from '../lib/permissions.js';
import { PageMap } from '../ui/settings/looks.js';
import { CALENDAR_URL, icsList } from './calendar.js';

// the calendar's address, from its secret iCal link
function calName(url) {
  const m = /ical\/([^/]+)\//.exec(url);
  return m ? decodeURIComponent(m[1]) : url;
}

export function WidgetsTab({ s, set, p, row, extra, group, btn, tog, opt, face, meter }) {
  const [url, setUrl] = useState('');
  const cals = icsList(s);
  const setCals = (icsUrls) => set({ icsUrls, icsUrl: '' });
  function connect() {
    const v = url.trim();
    if (!v) return;
    if (!CALENDAR_URL.test(v)) return p.toast('Paste the secret address in iCal format from Google Calendar');
    if (cals.includes(v)) return p.toast('That calendar is already added');
    allow({ origins: ['https://calendar.google.com/*'] }).then((ok) => {
      if (!ok) return p.toast(REFUSED);
      setCals([...cals, v]);
      setUrl('');
      p.toast('Calendar added');
    });
  }
  function edit() {
    p.onClose();
    setTimeout(() => dispatchEvent(new Event('dg-wedit')), 50);
  }
  const show = row('Show widgets', null, tog('widgetsOn', 'Show widgets'));
  if (!s.widgetsOn) return [group('', [show])];
  return [
    group('', [
      show,
      row('Layout', `${s.widgets.length} on the page. Drag, add, resize`, btn('Edit layout', edit)),
      s.widgets.length ? extra('Layout', h(PageMap, { key: 'map', watch: s.widgets, onClick: edit })) : null,
      row('Big type', null, face('widgetFace', [{ v: 'main', label: 'Main clock font' }])),
      row(
        'Big type weight',
        null,
        meter('widgetWeight', 0, 900, 50, (v) => (v ? String(v) : 'Auto'), 'Big type weight'),
      ),
      row(
        'Hours',
        null,
        opt('widgetHours', [
          ['follow', 'Follow'],
          ['12', '12 h'],
          ['24', '24 h'],
        ]),
      ),
      row(
        'Week starts',
        null,
        opt('weekStart', [
          ['mon', 'Mon'],
          ['sun', 'Sun'],
          ['sat', 'Sat'],
        ]),
      ),
    ]),
    group('Google Calendar', [
      ...cals.map((v) =>
        row(
          calName(v),
          'Events refresh every 15 minutes',
          btn('Remove', () => setCals(cals.filter((c) => c !== v))),
        ),
      ),
      row(
        cals.length ? 'Add another calendar' : 'Add a calendar',
        'In Google Calendar: Settings, the calendar, Integrate calendar, Secret address in iCal format',
        h(
          'div',
          { className: 'row' },
          h('input', {
            className: 'tin',
            value: url,
            placeholder: 'https://calendar.google.com/calendar/ical/...',
            'aria-label': 'Secret address in iCal format',
            onChange: (e) => setUrl(e.target.value),
            onKeyDown: (e) => e.key === 'Enter' && connect(),
          }),
          btn('Add', connect),
        ),
        true,
      ),
    ]),
  ];
}
