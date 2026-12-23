import { events, icsList } from './calendar.js';
import { FACES } from '../lib/data.js';
import { WMO, DN, DEF, MN, KINDS } from './data.js';
import { esc, T, hrLabel, pad, hm, ap, cities, tzDate, offset } from './format.js';
import { band, dial, forecast, grain, sand, sky, span, tally } from './grain.js';

// Every design is built from three things: one large figure, a picture of grain, and small exact labels.
// A square is 168 px with 15 px round its content, and everything in it ends on that margin.
const ROOM = { S: 138, M: 320, L: 320 };

const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const day3 = (d) => cap(DN[d.getDay()]);
const mon3 = (d) => cap(MN[d.getMonth()].slice(0, 3));
const place = (s) => (s.city ? esc(s.city.name.split(',')[0]) : 'Local');
const head = (a, b = '') => `<div class="hd"><span>${a}</span><span>${b}</span></div>`;
const act = (label, a) => `<span class="act" data-act="${a}">${label}</span>`;
const say = (text, action = '') => `<div class="say"><p>${text}</p>${action}</div>`;

let pen;
// the largest size, up to max, at which the figure fits its room in the chosen face
function fit(text, width, max, s) {
  const f = FACES[s.widgetFace === 'main' || !s.widgetFace ? s.clock : s.widgetFace] || FACES.sans;
  pen ||= document.createElement('canvas').getContext('2d');
  pen.font = `${s.widgetWeight || f.weight} 100px ${f.font}`;
  const w = Math.max(1, pen.measureText(text.replace(/\d/g, '0')).width + f.ls * 100 * (text.length - 1));
  return Math.min(max, Math.floor((width / w) * 100));
}
const big = (text, width, max, s, extra = '') =>
  `<div class="big wf" style="font-size:${fit(text, width, max, s)}px">${text}${extra}</div>`;
const facts = (list) =>
  `<dl class="facts">${list.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;

// ---- renderers: (s, z, ctx) -> html --------------------------------------------------
const R = {};

R.weather = (s, z, c) => {
  const w = c.fc;
  if (!s.city)
    return (
      head('Weather') + say(z === 'S' ? 'No city yet' : 'Set a city to see its forecast.', act('Set city', 'city-set'))
    );
  if (!w) return head(place(s)) + say('Fetching the forecast');
  if (w.error)
    return (
      head(place(s), 'Offline') + say(z === 'S' ? 'Trying again soon' : 'No connection. Trying again in a few minutes.')
    );
  const cur = w.current;
  const D = w.daily;
  const word = cap(WMO[cur.weather_code] || '');

  if (c.d === 'B') {
    const wk = D.time.slice(1, 8).map((t, i) => ({
      day: day3(new Date(`${t}T12:00`)),
      hi: D.temperature_2m_max[i + 1],
      lo: D.temperature_2m_min[i + 1],
      word: cap(WMO[D.weather_code[i + 1]] || ''),
    }));
    const lo = Math.min(...wk.map((d) => d.lo));
    const hi = Math.max(...wk.map((d) => d.hi));
    const at = (v) => 0.04 + (0.92 * (v - lo)) / Math.max(1, hi - lo);
    if (z === 'S')
      return `<div class="wk s">${wk
        .slice(0, 5)
        .map((d) => `<div><span>${d.day}</span>${span(50, 15, at(d.lo), at(d.hi), false)}<b>${T(s, d.hi)}</b></div>`)
        .join('')}</div>`;
    if (z === 'M')
      return `<div class="wk m">${wk
        .map(
          (d) =>
            `<div><b>${T(s, d.hi)}</b>${span(25, 70, at(d.lo), at(d.hi), true)}<i>${T(s, d.lo)}</i><span>${d.day}</span></div>`,
        )
        .join('')}</div>`;
    return `<div class="wk l">${wk
      .map(
        (d) =>
          `<div><span>${d.day}</span><em>${d.word}</em><i>${T(s, d.lo)}</i>${span(110, 15, at(d.lo), at(d.hi), false)}<b class="wf">${T(s, d.hi)}</b></div>`,
      )
      .join('')}</div>`;
  }

  const H = w.hourly;
  const i0 = Math.max(
    0,
    H.time.findIndex((t) => new Date(t) > c.now),
  );
  const n = z === 'S' ? 9 : 13;
  const temps = H.temperature_2m.slice(i0, i0 + n);
  const codes = H.weather_code.slice(i0, i0 + n);
  const every = 3;
  const marks = [];
  for (let i = 0; i < n - 1; i += every) marks.push([hrLabel(s, new Date(H.time[i0 + i]).getHours()), T(s, temps[i])]);
  const hours = `<div class="hrs">${marks.map(([h, t]) => `<span>${h} <b>${t}</b></span>`).join('')}</div>`;
  const now = T(s, cur.temperature_2m);
  const hl = [T(s, D.temperature_2m_max[0]), T(s, D.temperature_2m_min[0])];
  if (z === 'S')
    return `${head(place(s), word)}<div class="duo">${big(now, 90, 66, s)}<p class="hl"><b>${hl[0]}</b>${hl[1]}</p></div>${forecast(ROOM.S, 45, temps, codes, { cls: 'floor' })}`;
  if (z === 'M')
    return `${head(place(s), word)}<div class="duo">${big(now, 150, 54, s)}${facts([
      ['High', hl[0]],
      ['Low', hl[1]],
      ['Feels', T(s, cur.apparent_temperature)],
    ])}</div>${forecast(ROOM.M, 40, temps, codes, { cls: 'over' })}${hours}`;
  return `${head(place(s), word)}${big(now, 300, 140, s)}${facts([
    ['High', hl[0]],
    ['Low', hl[1]],
    ['Feels', T(s, cur.apparent_temperature)],
    ['Rain', `${D.precipitation_probability_max[0] || 0}%`],
    ['Wind', `${Math.round(cur.wind_speed_10m)} km/h`],
  ])}${forecast(ROOM.L, 85, temps, codes, { cls: 'over' })}${hours}`;
};

R.todo = (s, z, c) => {
  const all = (s.todos || []).map((t, i) => ({ ...t, i }));
  // what is left comes first, in the order it was written
  const list = [...all.filter((t) => !t.d), ...all.filter((t) => t.d)];
  const left = all.filter((t) => !t.d).length;
  const add = `<input class="tadd" data-act="todo-add" placeholder="Add" aria-label="Add a to-do" maxlength="80">`;
  if (c.d === 'B') {
    const N = { S: 3, M: 3, L: 9 }[z];
    const rows = list.slice(0, N);
    return `${head('To-do', `${left} left`)}<div class="wterm">${rows
      .map(
        (t) =>
          `<div data-act="todo:${t.i}" class="${t.d ? 'd' : ''}"><i>${t.d ? '[x]' : '[ ]'}</i> <b>${esc(t.t)}</b></div>`,
      )
      .join('')}<label class="tl">$ ${add}</label></div>`;
  }
  const row = (t) =>
    `<li data-act="todo:${t.i}" class="${t.d ? 'd' : ''}"><i></i><span>${esc(t.t)}</span><em data-act="todo-del:${t.i}" title="Remove">×</em></li>`;
  const foot = `<li class="add"><i></i>${add}</li>`;
  if (z === 'S') {
    // the next thing to do is the figure here
    const first = list[0];
    const rest = left - 1;
    return `${head('To-do', `${left} left`)}<ul class="td">${
      first ? row(first).replace('class="', 'class="next ') : ''
    }${rest > 0 ? `<li class="more">and ${rest} more</li>` : ''}${foot}</ul>`;
  }
  if (z === 'M')
    return `<div class="side slim"><div class="tall">${head('To-do')}${big(String(left), 90, 104, s)}</div><ul class="td">${list
      .slice(0, 4)
      .map(row)
      .join('')}${foot}</ul></div>`;
  return `<div class="duo top">${head('To-do')}${big(String(left), 120, 84, s)}</div><ul class="td">${list.slice(0, 7).map(row).join('')}${foot}</ul>`;
};

function timerLeft(t, now) {
  return t.end ? Math.max(0, t.end - now) : t.left || t.min * 60000;
}

function mmss(ms) {
  const x = Math.ceil(ms / 1000);
  return `${pad(Math.floor(x / 60))}:${pad(x % 60)}`;
}

R.timer = (s, z, c) => {
  const t = s.wtimer || DEF.wtimer;
  const left = timerLeft(t, +c.now);
  const run = !!t.end;
  const frac = Math.min(1, left / (t.min * 60000));
  const time = mmss(left);
  const go = act(run ? 'Pause' : t.left ? 'Resume' : 'Start', 't:go');
  const pick = `<div class="pickm">${[25, 50].map((m) => `<span data-act="t:${m}" class="${t.min === m ? 'on' : ''}">${m}</span>`).join('')}</div>`;
  const reset = z !== 'S' && (run || t.left) ? act('Reset', 't:reset') : '';
  if (c.d === 'B') {
    if (z === 'S')
      return `<div class="glass">${sand(65, 135, frac, run)}<div>${big(time, 66, 40, s)}<p class="m">${t.min} min</p><div class="end">${go}</div></div></div>`;
    if (z === 'M')
      return `<div class="glass">${sand(105, 135, frac, run)}<div>${head('Focus', `${t.min} min`)}${big(time, 190, 72, s)}<div class="ctl">${go}${reset}${pick}</div></div></div>`;
    return `${head('Focus', `${t.min} min`)}<div class="duo">${big(time, 200, 64, s)}</div>${sand(ROOM.L, 165, frac, run, { cls: 'ctr' })}<div class="ctl">${go}${reset}${pick}</div>`;
  }
  const ends = run ? `Ends ${hm(s, new Date(t.end))}` : t.left ? 'Paused' : `${t.min} min`;
  const h = { S: 15, M: 15, L: 90 }[z];
  return `${head('Focus', ends)}${big(time, ROOM[z], { S: 60, M: 62, L: 140 }[z], s)}<div class="ctl">${go}${reset}${pick}</div>${band(ROOM[z], h, 1 - frac, { cls: 'floor' })}`;
};

R.day = (s, z, c) => {
  const now = c.now;
  const mins = now.getHours() * 60 + now.getMinutes();
  const leftM = 1440 - mins;
  if (c.d !== 'B') {
    const f = mins / 1440;
    const pct = Math.floor(f * 100);
    const lt = `${Math.floor(leftM / 60)} h ${leftM % 60} min left`;
    const hrs = `<div class="hrs even">${[0, 6, 12, 18, 24].map((h) => `<span>${h === 24 ? hrLabel(s, 0) : hrLabel(s, h)}</span>`).join('')}</div>`;
    if (z === 'S')
      return `${head('Day', `${Math.floor(leftM / 60)} h left`)}${big(`${pct}%`, ROOM.S, 60, s)}${band(ROOM.S, 45, f, { cls: 'floor' })}`;
    if (z === 'M')
      return `${head('Day', lt)}${big(`${pct}%`, 200, 52, s)}${band(ROOM.M, 35, f, { cls: 'over' })}${hrs}`;
    return `${head('Day', lt)}${big(`${pct}%`, ROOM.L, 140, s)}${band(ROOM.L, 135, f, { cls: 'over' })}${hrs}`;
  }
  const y = now.getFullYear();
  const len = (new Date(y + 1, 0, 1) - new Date(y, 0, 1)) / 864e5;
  const doy = Math.floor((new Date(y, now.getMonth(), now.getDate(), 12) - new Date(y, 0, 1)) / 864e5) + 1;
  const ypct = Math.floor((doy / len) * 100);
  if (z === 'S') {
    const md = new Date(y, now.getMonth() + 1, 0).getDate();
    const d = now.getDate();
    return `${head(cap(MN[now.getMonth()]), `${md - d} left`)}<div class="duo">${big(String(d), 100, 66, s)}</div><div class="end">${tally(md, d - 1, 11, d - 1)}</div>`;
  }
  if (z === 'M') {
    const months = Array.from({ length: 12 }, (_, m) =>
      m < now.getMonth() ? 1 : m > now.getMonth() ? 0 : now.getDate() / new Date(y, m + 1, 0).getDate(),
    );
    return `<div class="side"><div class="tall">${head(String(y))}${big(`${ypct}%`, 112, 66, s)}<p class="m">Day ${doy}</p></div><div class="yr">${months
      .map(
        (f, m) =>
          `<div>${grain(12, 110, (_, yy, __, rows) => (1 - (yy + 0.5) / rows < f ? 0.35 + 0.65 * (1 - yy / rows) : 0), { cell: 4 })}<span>${MN[m][0].toUpperCase()}</span></div>`,
      )
      .join('')}</div></div>`;
  }
  return `${head(String(y), `${len - doy} days left`)}${big(`${ypct}%`, 300, 112, s)}<p class="m">Day ${doy} of ${len}</p><div class="end">${tally(len, doy - 1, 31, doy - 1)}</div>`;
};

const WG =
  'ITLISASAMPMACQUARTERDCTWENTYFIVEXHALFSTENFTOPASTERUNINEONESIXTHREEFOURFIVETWOEIGHTELEVENSEVENTWELVETENSEOCLOCK';

const WW = {
  it: [0, 2],
  is: [3, 5],
  a: [11, 12],
  quarter: [13, 20],
  twenty: [22, 28],
  five: [28, 32],
  half: [33, 37],
  ten: [38, 41],
  to: [42, 44],
  past: [44, 48],
  oclock: [104, 110],
};

const HW = [
  null,
  [55, 58],
  [74, 77],
  [61, 66],
  [66, 70],
  [70, 74],
  [58, 61],
  [88, 93],
  [77, 82],
  [51, 55],
  [99, 102],
  [82, 88],
  [93, 99],
];

const HN = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

function words(now) {
  let m = Math.round(now.getMinutes() / 5) * 5;
  let hr = now.getHours();
  const on = [WW.it, WW.is];
  const txt = ['it is'];
  if (m === 60) {
    m = 0;
    hr++;
  }
  const to = m > 30;
  if (to) {
    hr++;
    m = 60 - m;
  }
  const h12 = hr % 12 || 12;
  const mw = {
    5: [['five'], 'five'],
    10: [['ten'], 'ten'],
    15: [['a', 'quarter'], 'a quarter'],
    20: [['twenty'], 'twenty'],
    25: [['twenty', 'five'], 'twenty five'],
    30: [['half'], 'half'],
  }[m];
  if (mw) {
    mw[0].forEach((k) => {
      on.push(WW[k]);
    });
    on.push(to ? WW.to : WW.past);
    txt.push(mw[1], to ? 'to' : 'past');
  }
  on.push(HW[h12]);
  txt.push(HN[h12]);
  if (!m) {
    on.push(WW.oclock);
    txt.push("o'clock");
  }
  return { on, txt: txt.join(' ') };
}

// the cities of the World design, the place you are in first
function towns(s, now, n) {
  const list = cities(s)
    .map((ct) => ({ ...ct, at: tzDate(ct.tz, now) }))
    .filter((ct) => ct.at);
  return [{ n: s.city ? s.city.name.split(',')[0] : 'Local', at: now, off: 'Here' }, ...list].slice(0, n).map((ct) => ({
    ...ct,
    off:
      ct.off ||
      `${offset(ct.tz, now).replace(/:00$/, '')}${ct.at.getDate() !== now.getDate() ? ` ${day3(ct.at)}` : ''}`,
  }));
}
const del = (ct) => (ct.tz ? `<em class="cx" data-act="city-del:${esc(ct.tz)}" title="Remove">×</em>` : '');
const addCity = '<div class="ev city addc" data-act="city-add"><span class="act">Add city</span></div>';

R.clock = (s, z, c) => {
  const now = c.now;
  const date = `${day3(now)} ${now.getDate()} ${mon3(now)}`;
  const time = hm(s, now);
  if (c.d === 'B') {
    const f = (now.getMinutes() * 60 + now.getSeconds()) / 3600;
    const ring = (size, inner, max) =>
      `<div class="ring" style="width:${size}px;height:${size}px">${dial(size, f, { inner })}<div>${big(time, size * inner * 0.86, max, s)}<p class="m">${z === 'L' ? date : `${day3(now)} ${now.getDate()}`}</p></div></div>`;
    if (z === 'S') return `<div class="mid">${ring(145, 0.76, 40)}</div>`;
    if (z === 'L') return `<div class="mid">${ring(315, 0.78, 88)}</div>`;
    return `<div class="side ringm">${ring(145, 0.76, 40)}<div class="rows">${towns(s, now, 4)
      .slice(1)
      .map(
        (ct) =>
          `<div class="ev city"><span class="cn"><b>${esc(ct.n)}</b><small>${ct.off}</small></span><span class="ct wf">${hm(s, ct.at)}</span>${del(ct)}</div>`,
      )
      .join('')}${cities(s).length < 3 ? addCity : ''}</div></div>`;
  }
  if (c.d === 'C') {
    const n = { S: 3, M: 4, L: 5 }[z];
    const list = towns(s, now, n);
    const hour = (d) => d.getHours() + d.getMinutes() / 60;
    if (z === 'M')
      return `<div class="towns">${list
        .map(
          (ct) =>
            `<div class="ev city">${sky(70, 60, hour(ct.at), { cell: 5 })}<span class="ct wf">${hm(s, ct.at)}</span><b>${esc(ct.n)}</b><small>${ct.off}</small>${del(ct)}</div>`,
        )
        .join('')}${list.length < n ? addCity : ''}</div>`;
    return `<div class="rows ${z}">${list
      .map(
        (ct) =>
          `<div class="ev city">${z === 'L' ? sky(80, 45, hour(ct.at), { cell: 5 }) : ''}<span class="cn"><b>${esc(ct.n)}</b><small>${ct.off}</small></span><span class="ct wf">${hm(s, ct.at)}</span>${del(ct)}</div>`,
      )
      .join('')}${list.length < n ? addCity : ''}</div>`;
  }
  if (c.d === 'D') {
    const wd = words(now);
    const lit = (i) => wd.on.some((r) => i >= r[0] && i < r[1]);
    const text = cap(wd.txt.replace(/^it is /, ''));
    if (z === 'S') return `${head(place(s), time)}<div class="phrase wf">${text}</div>`;
    if (z === 'M') return `${head(place(s), date)}<div class="phrase wf wide">${text}</div>`;
    return `<div class="wc">${WG.split('')
      .map((ch, i) => (lit(i) ? `<b>${ch}</b>` : '<i></i>'))
      .join('')}</div>`;
  }
  const sec = now.getSeconds();
  const first = new Date(now.getFullYear(), 0, 1);
  const doy = Math.floor((new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12) - first) / 864e5) + 1;
  const week = Math.ceil((doy + first.getDay()) / 7);
  const suffix = ap(s, now);
  const h = { S: 40, M: 20, L: 110 }[z];
  return `${head(place(s), z === 'S' ? `${day3(now)} ${now.getDate()}` : date)}${big(time, ROOM[z] - (suffix ? 24 : 0), { S: 62, M: 84, L: 150 }[z], s, suffix)}${
    z === 'L'
      ? facts([
          ['Week', week],
          ['Day', doy],
          ['Seconds', pad(sec)],
        ])
      : ''
  }${band(ROOM[z], h, sec / 60, { cls: 'floor' })}`;
};

const when = (s, e) => (e.allDay ? 'All day' : hm(s, e.at));
function evRow(s, e, showDay) {
  return `<div class="ev">${showDay ? `<span class="m d">${day3(e.at)}</span>` : ''}<span class="m t">${when(s, e)}</span><span class="et">${esc(e.t)}</span></div>`;
}

R.cal = (s, z, c) => {
  const now = c.now;
  const ev = events(s, now, c.ics);
  const empty = icsList(s).length ? say('Nothing ahead') : say('No calendar yet', act('Connect', 'cal-set'));
  if (c.d === 'A') {
    const nx = ev[0];
    if (!nx) return head('Next') + empty;
    const mins = Math.max(0, Math.round((nx.at - now) / 60000));
    const inn =
      mins === 0 ? 'Now' : mins < 60 ? `In ${mins} min` : mins < 1440 ? `In ${Math.round(mins / 60)} h` : day3(nx.at);
    // the last day before it starts, filling up
    const near = Math.max(0, 1 - mins / 1440);
    const later = ev.slice(1, z === 'L' ? 4 : 3);
    if (z === 'M')
      return `<div class="side"><div class="tall">${head('Next', '')}${big(nx.allDay ? String(nx.at.getDate()) : hm(s, nx.at), 124, 54, s)}<p class="m">${inn}</p></div><div class="nx"><div class="ttl wf">${esc(nx.t)}</div>${later.map((e) => evRow(s, e, true)).join('')}</div></div>${band(ROOM.M, 15, near, { cls: 'floor' })}`;
    return `${head('Next', inn)}<div class="ttl wf ${z}">${esc(nx.t)}</div><p class="m">${when(s, nx)}, ${day3(nx.at)} ${nx.at.getDate()}</p>${
      z === 'L' ? `<div class="later">${later.map((e) => evRow(s, e, true)).join('')}</div>` : ''
    }${band(ROOM[z], z === 'S' ? 20 : 40, near, { cls: 'floor' })}`;
  }
  if (c.d === 'B') {
    if (!ev.length) return head('Agenda', `${day3(now)} ${now.getDate()}`) + empty;
    const days = [];
    for (const e of ev.slice(0, { S: 2, M: 4, L: 7 }[z])) {
      const k = e.at.toDateString();
      if (days.at(-1)?.k !== k) days.push({ k, at: e.at, list: [] });
      days.at(-1).list.push(e);
    }
    const shown = days.slice(0, { S: 1, M: 2, L: 5 }[z]);
    return `<div class="ag ${z}">${shown
      .map(
        (d) =>
          `<section><div class="dt"><b class="wf">${d.at.getDate()}</b><span>${day3(d.at)}</span></div><div>${d.list.map((e) => (z === 'L' ? evRow(s, e) : `<div class="ev two"><span class="et">${esc(e.t)}</span><span class="m">${when(s, e)}</span></div>`)).join('')}</div></section>`,
      )
      .join('')}</div>`;
  }
  const y = now.getFullYear();
  const mo = now.getMonth();
  const ws = { mon: 1, sun: 0, sat: 6 }[s.weekStart || 'mon'];
  const lead = (new Date(y, mo, 1).getDay() - ws + 7) % 7;
  const md = new Date(y, mo + 1, 0).getDate();
  const rows = Math.ceil((lead + md) / 7);
  const count = {};
  for (const e of ev)
    if (e.at.getMonth() === mo && e.at.getFullYear() === y) count[e.at.getDate()] = (count[e.at.getDate()] || 0) + 1;
  let cells = '';
  for (let i = 0; i < 7; i++) cells += `<span class="h">${'SMTWTFS'[(ws + i) % 7]}</span>`;
  for (let i = 0; i < lead; i++) cells += '<span></span>';
  for (let i = 1; i <= md; i++)
    cells += `<span class="${i === now.getDate() ? 't' : i < now.getDate() ? 'p' : ''}${count[i] ? ' e' : ''}">${i}${count[i] ? `<u>${'<i></i>'.repeat(Math.min(3, count[i]))}</u>` : ''}</span>`;
  const grid = `<div class="cal" style="grid-template-rows:repeat(${rows + 1},1fr)">${cells}</div>`;
  if (z === 'S') return grid;
  if (z === 'M')
    return `<div class="side calm">${grid}<div class="nx">${head(cap(MN[mo]))}${big(String(now.getDate()), 100, 60, s)}<div class="end">${
      ev[0]
        ? `<div class="ev two"><span class="et">${esc(ev[0].t)}</span><span class="m">${day3(ev[0].at)} ${when(s, ev[0])}</span></div>`
        : icsList(s).length
          ? '<p class="m">Nothing ahead</p>'
          : act('Connect', 'cal-set')
    }</div></div></div>`;
  return `<div class="duo top">${head(cap(MN[mo]))}${big(String(now.getDate()), 120, 84, s)}</div>${grid}${ev[0] ? evRow(s, ev[0], true) : ''}`;
};

function withHours(s) {
  return s.widgetHours === '12' ? { ...s, hours: '12 h' } : s.widgetHours === '24' ? { ...s, hours: '24 h' } : s;
}

function widgetHTML(w, s, now, fc, ics) {
  try {
    return R[w.k](withHours(s), w.z, { d: w.d, now, fc, ics });
  } catch (e) {
    console.error(e);
    return `<div class="m">${esc(KINDS[w.k] ? KINDS[w.k].n : w.k)} could not draw</div>`;
  }
}

export { R, widgetHTML };
