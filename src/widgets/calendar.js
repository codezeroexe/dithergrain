import { useEffect, useState } from 'react';

// the only addresses the extension may read a calendar from
export const CALENDAR_URL = /^https:\/\/calendar\.google\.com\/calendar\/ical\//;

const DAY = 864e5;
const AHEAD = 400 * DAY; // how far repeating events are worked out
const RELOAD = 15 * 60000;
const WEEKDAY = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };

// 20261223, 20261223T090000 (local) or 20261223T090000Z
function parseTime(v) {
  const m = /^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)(Z?))?/.exec(v || '');
  if (!m) return null;
  const n = m.slice(1, 7).map((x) => +(x || 0));
  const at = m[7] ? new Date(Date.UTC(n[0], n[1] - 1, ...n.slice(2))) : new Date(n[0], n[1] - 1, ...n.slice(2));
  return isNaN(at) ? null : { at, allDay: !m[4] };
}

// the dates a repeating event falls on, from `from` to `to`
function repeats(first, rule, from, to) {
  const r = Object.fromEntries(rule.split(';').map((p) => p.split('=')));
  const every = Math.max(1, +r.INTERVAL || 1);
  const until = r.UNTIL ? parseTime(r.UNTIL) : null;
  const end = Math.min(to, until ? +until.at + (until.allDay ? DAY : 0) : Infinity);
  const count = +r.COUNT || Infinity;
  const days = (r.BYDAY || '').split(',').filter(Boolean);
  const out = [];
  let n = 0;
  const add = (d) => {
    if (d < first || d > end || n >= count) return;
    n++;
    if (d >= from) out.push(d);
  };
  const at = (y, m, d) => new Date(y, m, d, first.getHours(), first.getMinutes(), first.getSeconds());
  const [y, m, d] = [first.getFullYear(), first.getMonth(), first.getDate()];
  for (let i = 0; i < 4000 && n < count; i++) {
    const k = i * every;
    if (r.FREQ === 'DAILY') {
      const x = at(y, m, d + k);
      if (x > end) break;
      if (!days.length || days.some((w) => WEEKDAY[w] === x.getDay())) add(x);
    } else if (r.FREQ === 'WEEKLY') {
      const monday = at(y, m, d - ((first.getDay() + 6) % 7) + k * 7);
      if (monday > end) break;
      const on = days.length ? days.map((w) => (WEEKDAY[w] + 6) % 7) : [(first.getDay() + 6) % 7];
      for (const w of on.sort((a, b) => a - b)) add(at(monday.getFullYear(), monday.getMonth(), monday.getDate() + w));
    } else if (r.FREQ === 'MONTHLY') {
      if (at(y, m + k, 1) > end) break;
      const nth = /^(-?\d+)(\w\w)$/.exec(days[0] || '');
      if (nth) {
        const [ord, w] = [+nth[1], WEEKDAY[nth[2]]];
        const edge = ord > 0 ? at(y, m + k, 1) : at(y, m + k + 1, 0);
        const off =
          ord > 0 ? ((w - edge.getDay() + 7) % 7) + (ord - 1) * 7 : -((edge.getDay() - w + 7) % 7) + (ord + 1) * 7;
        add(at(edge.getFullYear(), edge.getMonth(), edge.getDate() + off));
      } else {
        const x = at(y, m + k, +r.BYMONTHDAY > 0 ? +r.BYMONTHDAY : d);
        if (x.getMonth() === (m + k) % 12) add(x); // no 31st this month: skipped
      }
    } else if (r.FREQ === 'YEARLY') {
      const x = at(y + k, m, d);
      if (x > end) break;
      if (x.getMonth() === m) add(x);
    } else break;
  }
  return out;
}

const unescape = (t) =>
  t
    .replace(/\\n/gi, ' ')
    .replace(/\\([,;\\])/g, '$1')
    .trim();

// events of an iCal file from the start of this month on: [{ at, t, allDay }]
export function parseICS(text, now = new Date()) {
  const from = +new Date(now.getFullYear(), now.getMonth(), 1);
  const to = +now + AHEAD;
  const out = [];
  const moved = new Set(); // single dates of a series that were changed: uid@time
  const list = text
    .replace(/\r?\n[ \t]/g, '')
    .split('BEGIN:VEVENT')
    .slice(1)
    .map((block) => {
      const get = (key) => new RegExp(`^${key}(?:;[^:\\r\\n]*)?:(.*)$`, 'm').exec(block)?.[1].trim();
      const skip = [...block.matchAll(/^EXDATE(?:;[^:\r\n]*)?:(.*)$/gm)].flatMap((m) => m[1].trim().split(','));
      return {
        start: parseTime(get('DTSTART')),
        title: unescape(get('SUMMARY') || '(no title)'),
        rule: get('RRULE'),
        uid: get('UID'),
        was: parseTime(get('RECURRENCE-ID')),
        skip: new Set(skip.map((v) => +(parseTime(v)?.at ?? 0))),
        off: get('STATUS') === 'CANCELLED',
      };
    });
  for (const e of list) if (e.was) moved.add(`${e.uid}@${+e.was.at}`);
  for (const e of list) {
    if (!e.start) continue;
    const dates = e.rule ? repeats(e.start.at, e.rule, from, to) : [e.start.at];
    for (const at of dates) {
      if (at < from || at > to || e.off || e.skip.has(+at)) continue;
      if (e.rule && moved.has(`${e.uid}@${+at}`)) continue;
      out.push({ at, t: e.title, allDay: e.start.allDay });
    }
  }
  return out;
}

// what is still ahead, soonest first; an all-day event lasts the day
export function events(s, now, fetched) {
  const own = String(s.events || '')
    .split('\n')
    .map((l) => /^(\d{4})-(\d\d)-(\d\d)\s+(\d{1,2}):(\d\d)\s+(.+)$/.exec(l.trim()))
    .filter(Boolean)
    .map((m) => ({ at: new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]), t: m[6] }));
  return [...(fetched || []), ...own]
    .filter((e) => +e.at + (e.allDay ? DAY : 30 * 60000) > +now)
    .sort((a, b) => a.at - b.at);
}

export function icsList(s) {
  return [...new Set([...(s.icsUrls || []), s.icsUrl].filter(Boolean))];
}

export function useICS(urls) {
  const [list, set] = useState(null);
  const key = urls?.join('|') || '';
  useEffect(() => {
    if (!key) {
      set(null);
      return;
    }
    const load = async () => {
      const all = await Promise.all(
        key.split('|').map((u) =>
          fetch(u, { credentials: 'omit', referrerPolicy: 'no-referrer' })
            .then((r) => (r.ok ? r.text() : ''))
            .then((t) => parseICS(t))
            .catch(() => []),
        ),
      );
      set(all.flat());
    };
    load();
    const id = setInterval(load, RELOAD);
    return () => clearInterval(id);
  }, [key]);
  return list;
}
