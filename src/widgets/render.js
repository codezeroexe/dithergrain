import { events, icsList } from './calendar.js';
import { WMO, DN, DEF, MN, KINDS } from './data.js';
import { esc, T, hrLabel, pad, hm, ap, cities, tzDate, offset } from './format.js';

// ---- renderers: (s, z, ctx) -> html --------------------------------------------------
const R = {};

const SET_CITY = '<span class="act" data-act="city-set">Set city</span>';

R.weather = (s, z, c) => {
  const city = s.city ? esc(s.city.name.split(',')[0].toLowerCase()) : 'weather',
    w = c.fc;
  // nothing to show yet: say what is missing, and offer the one thing that fixes it
  const say = (right, text, act = '') =>
    `<div class="hd"><span>${city}</span><span>${right}</span></div><div class="fill" style="gap:10px"><div class="m">${text}</div>${act}</div>`;
  if (!s.city) return say('', z === 'S' ? 'No city yet' : 'Pick a city to see its forecast here.', SET_CITY);
  if (!w) return say('', 'Fetching the forecast');
  if (w.error) return say('offline', z === 'S' ? 'Trying again soon' : 'No connection. Trying again in a few minutes.');
  const cur = w.current,
    word = WMO[cur.weather_code] || '',
    D = w.daily;
  if (c.d === 'B') {
    const wk = D.time.slice(1, 8).map((t, i) => {
      const d = new Date(`${t}T12:00`);
      return [
        DN[d.getDay()],
        D.temperature_2m_max[i + 1],
        D.temperature_2m_min[i + 1],
        WMO[D.weather_code[i + 1]] || '',
      ];
    });
    if (z === 'S')
      return `<div class="hd"><span>week</span><span>${city}</span></div><div class="fill"><div class="cells v" style="grid-auto-rows:1fr;flex:1">${wk
        .slice(0, 4)
        .map((d) => `<div><span class="mi">${d[0]}</span><span class="m">${T(s, d[1])}/${T(s, d[2])}</span></div>`)
        .join('')}</div></div>`;
    if (z === 'M')
      return `<div class="hd"><span>next 7 days</span><span>${city}</span></div><div class="fill" style="justify-content:stretch"><div class="cells" style="flex:1;grid-auto-rows:1fr">${wk.map((d) => `<div style="display:flex;flex-direction:column;justify-content:center;align-items:center;gap:4px"><b>${T(s, d[1])}</b><span>${T(s, d[2])}</span><span>${d[0]}</span></div>`).join('')}</div></div>`;
    const lo =
        Math.min.apply(
          0,
          wk.map((d) => d[2]),
        ) - 1,
      hi =
        Math.max.apply(
          0,
          wk.map((d) => d[1]),
        ) + 1;
    return `<div class="hd"><span>next 7 days</span><span>${city}</span></div><div class="fill" style="justify-content:stretch"><div class="cells v" style="grid-auto-rows:1fr;flex:1">${wk.map((d) => `<div style="gap:10px"><span class="mi" style="width:30px">${d[0]}</span><span class="m" style="width:58px">${d[3]}</span><span class="m">${T(s, d[2])}</span><div class="bar"><i style="left:${((d[2] - lo) / (hi - lo)) * 100}%;right:${100 - ((d[1] - lo) / (hi - lo)) * 100}%"></i></div><span class="mi">${T(s, d[1])}</span></div>`).join('')}</div></div>`;
  }
  const H = w.hourly,
    i0 = Math.max(
      0,
      H.time.findIndex((t) => new Date(t) > c.now),
    );
  const hrs = H.time
    .slice(i0, i0 + 8)
    .map((t, i) => [hrLabel(s, new Date(t).getHours()), H.temperature_2m[i0 + i], WMO[H.weather_code[i0 + i]] || '']);
  const big = `<div class="big wf">${T(s, cur.temperature_2m)}</div>`,
    hl = `${T(s, D.temperature_2m_max[0])} / ${T(s, D.temperature_2m_min[0])}`;
  const cell = (h) => `<div><b>${T(s, h[1])}</b>${h[0]}</div>`;
  if (z === 'S')
    return `<div class="hd"><span>${city}</span><span>${hl}</span></div><div style="display:flex;align-items:baseline;justify-content:space-between">${big.replace('class="big wf"', 'class="big wf" style="font-size:40px"')}<span class="m">${word}</span></div><div class="fill"><div class="cells">${hrs.slice(0, 3).map(cell).join('')}</div></div>`;
  if (z === 'M')
    return `<div class="hd"><span>${city} · today</span><span>${word}</span></div><div style="display:flex;gap:14px;align-items:end">${big}<div class="m">feels ${T(s, cur.apparent_temperature)}<br>high ${T(s, D.temperature_2m_max[0])} · low ${T(s, D.temperature_2m_min[0])}</div></div><div class="fill"><div class="cells">${hrs.map(cell).join('')}</div></div>`;
  return `<div class="hd"><span>${city} · today</span><span>${word}</span></div><div style="display:flex;gap:14px;align-items:end">${big}<div class="m">feels ${T(s, cur.apparent_temperature)}<br>high ${T(s, D.temperature_2m_max[0])} · low ${T(s, D.temperature_2m_min[0])}<br>rain ${D.precipitation_probability_max[0] || 0}% · wind ${Math.round(cur.wind_speed_10m)} km/h</div></div><div class="fill"><div class="cells v" style="grid-auto-rows:1fr;flex:1;margin-top:10px">${hrs
    .slice(0, 6)
    .map(
      (h) =>
        `<div style="justify-content:flex-start"><span class="mi" style="width:56px">${h[0]}</span><span class="m" style="flex:1">${h[2]}</span><b class="mi" style="width:40px;text-align:right">${T(s, h[1])}</b></div>`,
    )
    .join('')}</div></div>`;
};

R.todo = (s, z, c) => {
  const N = { S: 3, M: 3, L: 7 }[z],
    all = s.todos || [],
    more = all.length > N ? all.length - (N - 1) : 0,
    list = all.slice(0, more ? N - 1 : N),
    left = (s.todos || []).filter((t) => !t.d).length;
  const add = `<input class="tadd" data-act="todo-add" placeholder="${c.d === 'B' ? '$ add' : '+ add'}" maxlength="80">`;
  const gap = z === 'L' ? Math.max(0, N - list.length) : 0;
  let fillB = '';
  let fillA = '';
  for (let g = 0; g < gap; g++) {
    fillB += '<div class="m blank">~</div>';
    fillA += '<li class="blank" aria-hidden="true"></li>';
  }
  if (c.d === 'B')
    return `<div class="hd"><span>todo</span><span>${left} left</span></div><div class="wterm">${list.map((t, i) => `<div data-act="todo:${i}">${t.d ? '[x]' : '[ ]'} <b>${esc(t.t)}</b></div>`).join('')}${fillB}${more ? `<div class="m">+ ${more} more</div>` : ''}<div style="margin-top:auto">${add}</div></div>`;
  return `<div class="hd"><span>to-do</span><span>${left} left</span></div><ul class="td">${list.map((t, i) => `<li data-act="todo:${i}" class="${t.d ? 'd' : ''}"><i>${t.d ? '×' : ''}</i><span>${esc(t.t)}</span><em data-act="todo-del:${i}">−</em></li>`).join('')}${fillA}${more ? `<li class="blank m">+ ${more} more</li>` : ''}<li class="add">${add}</li></ul>`;
};

function timerLeft(t, now) {
  return t.end ? Math.max(0, t.end - now) : t.left || t.min * 60000;
}

function mmss(ms) {
  const x = Math.ceil(ms / 1000);
  return `${pad(Math.floor(x / 60))}:${pad(x % 60)}`;
}

R.timer = (s, z, c) => {
  const t = s.wtimer || DEF.wtimer,
    left = timerLeft(t, +c.now),
    run = !!t.end,
    state = run ? 'running' : t.left ? 'paused' : 'ready';
  const tb = `<div class="tb"><span data-act="t:go" class="on">${run ? 'Pause' : 'Start'}</span><span data-act="t:25"${t.min === 25 ? ' class="sel"' : ''}>25</span><span data-act="t:50"${t.min === 50 ? ' class="sel"' : ''}>50</span>${z !== 'S' ? '<span data-act="t:reset">Reset</span>' : ''}</div>`;
  if (c.d === 'B') {
    const n = t.min === 50 ? 50 : 25,
      cols = z === 'S' ? (n === 50 ? 10 : 5) : z === 'M' ? 25 : n === 50 ? 10 : 5,
      rows = Math.ceil(n / cols),
      full = Math.ceil((left / (t.min * 60000)) * n);
    let cells = '';
    for (let i = 0; i < rows * cols; i++)
      cells += `<i class="${i < full ? 'f' : ''}${run && i === full - 1 ? ' n' : ''}"${i >= n ? ' style="visibility:hidden"' : ''}></i>`;
    return `<div class="hd"><span>${z === 'S' ? 'focus' : `focus · ${t.min} min`}</span><span class="mi">${mmss(left)}</span></div><div class="fill" style="justify-content:stretch;gap:8px"><div class="dots sand" data-act="t:go" style="flex:1;grid-template-columns:repeat(${cols},1fr);grid-template-rows:repeat(${rows},1fr);gap:${z === 'L' ? 6 : 3}px">${cells}</div>${z !== 'S' ? tb : ''}</div>`;
  }
  const ends = run ? `ends ${hm(s, new Date(t.end))}` : `${t.min} min`;
  return `<div class="hd"><span>focus</span><span>${state}</span></div><div class="big wf" style="font-size:${z === 'L' ? 92 : z === 'M' ? 64 : 42}px">${mmss(left)}</div><div class="fill">${z === 'L' ? `<div class="m" style="margin-bottom:6px;display:flex;justify-content:space-between"><span>${ends}</span><span>${Math.round(100 - left / (t.min * 600))}%</span></div><div class="bar" style="flex:none;margin-bottom:12px"><i style="left:0;width:${100 - left / (t.min * 600)}%"></i></div>` : ''}${tb}</div>`;
};

R.day = (s, z, c) => {
  const now = c.now,
    hr = now.getHours(),
    mins = hr * 60 + now.getMinutes(),
    pct = Math.floor(mins / 14.4),
    leftM = 1440 - mins;
  const lt = `${Math.floor(leftM / 60)} h ${leftM % 60} min left`;
  if (c.d !== 'B') {
    const cols = z === 'S' ? 6 : z === 'M' ? 12 : 8;
    let dots = '';
    for (let i = 0; i < 24; i++) dots += `<i class="${i < hr ? 'f' : i === hr ? 'n' : ''}"></i>`;
    return `<div class="hd"><span>day</span><span>${pct}%</span></div>${z === 'L' ? `<div class="big wf">${hm(s, now)}${ap(s, now)}</div><div class="m">${lt} today</div>` : z === 'M' ? `<div class="m">${hm(s, now)} · ${lt}</div>` : ''}<div class="fill"><div class="dots" style="grid-template-columns:repeat(${cols},1fr);gap:${z === 'L' ? 5 : 3}px">${dots}</div></div>`;
  }
  const y = now.getFullYear(),
    start = new Date(y, 0, 1),
    len = (new Date(y + 1, 0, 1) - start) / 864e5,
    doy = Math.floor((now - start) / 864e5) + 1,
    ypct = Math.floor((doy / len) * 100);
  if (z === 'S') {
    const md = new Date(y, now.getMonth() + 1, 0).getDate();
    let dd = '';
    for (let j = 0; j < md; j++)
      dd += `<i class="${j < now.getDate() - 1 ? 'f' : j === now.getDate() - 1 ? 'n' : ''}"></i>`;
    return `<div class="hd"><span>${MN[now.getMonth()]}</span><span>${now.getDate()}/${md}</span></div><div class="fill"><div class="dots" style="grid-template-columns:repeat(7,1fr);gap:3px">${dd}</div></div>`;
  }
  if (z === 'M') {
    let bars = '';
    for (let m = 0; m < 12; m++) {
      const f =
        m < now.getMonth()
          ? 100
          : m > now.getMonth()
            ? 0
            : Math.round((now.getDate() / new Date(y, m + 1, 0).getDate()) * 100);
      bars += `<div style="height:100%;background:#ffffff1a;position:relative"><i style="position:absolute;left:0;right:0;bottom:0;height:${f}%;background:var(--ink)"></i></div>`;
    }
    return `<div class="hd"><span>${y}</span><span>day ${doy} · ${ypct}%</span></div><div class="fill"><div style="display:grid;grid-template-columns:repeat(12,1fr);gap:4px;height:78px">${bars}</div><div class="m" style="display:flex;justify-content:space-between;margin-top:4px">${'JFMAMJJASOND'
      .split('')
      .map((x) => `<span>${x}</span>`)
      .join('')}</div></div>`;
  }
  let yd = '';
  for (let k = 0; k < len; k++) yd += `<i class="${k < doy - 1 ? 'f' : k === doy - 1 ? 'n' : ''}"></i>`;
  return `<div class="hd"><span>${y}</span><span>day ${doy} of ${len}</span></div><div class="fill"><div class="big wf" style="margin-bottom:4px;font-size:56px">${ypct}%</div><div class="m" style="margin-bottom:8px">${len - doy} days left · each dot a day</div><div class="dots" style="grid-template-columns:repeat(28,1fr);gap:2px">${yd}</div></div>`;
};

function cityRows(s, now, n) {
  const cs = cities(s);
  let add = '';
  for (let a = cs.length; a < n; a++)
    add +=
      '<div class="ev city addc" data-act="city-add"><span class="cn"><span class="m">+ add city</span></span></div>';
  return (
    cs
      .slice(0, n)
      .map((ct) => {
        const d = tzDate(ct.tz, now);
        if (!d) return '';
        const dd = d.getDate() !== now.getDate() ? ` · ${DN[d.getDay()]}` : '';
        return `<div class="ev city"><span class="cn"><span class="m">${esc(ct.n.toLowerCase())}</span><span class="m off">${offset(ct.tz, now).replace(/:00$/, '')}${dd}</span></span><span class="ct">${hm(s, d)}</span><em class="cx" data-act="city-del:${esc(ct.tz)}">×</em></div>`;
      })
      .join('') + add
  );
}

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

function ringSVG(W, f) {
  const pad2 = 2;
  const k = 15;
  const st = (W - 2 * pad2) / k;
  const g = W > 200 ? 4 : 1;
  let pos = [];
  let o;
  for (o = 0; o < k; o++) pos.push([pad2 + o * st, pad2]);
  for (o = 0; o < k; o++) pos.push([W - pad2 - st, pad2 + o * st]);
  for (o = 0; o < k; o++) pos.push([W - pad2 - st - o * st, W - pad2 - st]);
  for (o = 0; o < k; o++) pos.push([pad2, W - pad2 - st - o * st]);
  pos = pos.slice(7).concat(pos.slice(0, 7));
  return `<svg viewBox="0 0 ${W} ${W}">${pos.map((p, i) => `<rect x="${p[0] + g}" y="${p[1] + g}" width="${st - 2 * g}" height="${st - 2 * g}" fill="${i < f ? 'var(--ink)' : 'var(--l2)'}"/>`).join('')}</svg>`;
}

R.clock = (s, z, c) => {
  const now = c.now,
    here = s.city ? esc(s.city.name.split(',')[0].toLowerCase()) : 'local',
    date = `${DN[now.getDay()]} ${now.getDate()} ${MN[now.getMonth()].slice(0, 3)}`;
  if (c.d === 'B') {
    const W = z === 'L' ? 312 : 138,
      ring = `<div class="ring" style="width:${W}px;height:${W}px">${ringSVG(W, now.getMinutes())}<div style="text-align:center;position:relative"><div class="big wf" style="font-size:${z === 'L' ? 64 : 28}px">${hm(s, now)}</div><div class="m">${z === 'L' ? date : `${DN[now.getDay()]} ${now.getDate()}`}</div></div></div>`;
    return z === 'M'
      ? `<div style="display:flex;gap:14px;flex:1;align-items:center">${ring}<div style="flex:1;display:flex;flex-direction:column"><div class="hd"><span>${here}</span></div>${cityRows(s, now, 3)}</div></div>`
      : `<div style="flex:1;display:grid;place-items:center">${ring}</div>`;
  }
  if (c.d === 'C') {
    if (z === 'M')
      return `<div style="display:flex;gap:14px;flex:1"><div style="display:flex;flex-direction:column;justify-content:space-between"><div class="hd"><span>${here}</span></div><div class="big wf" style="font-size:48px">${hm(s, now)}</div><div class="m">${date}</div></div><div style="flex:1;display:flex;flex-direction:column;justify-content:center">${cityRows(s, now, 3)}</div></div>`;
    return `<div class="hd"><span>${z === 'S' ? `${here} ${hm(s, now)}` : 'world'}</span><span>${z === 'L' ? date : ''}</span></div>${z === 'L' ? `<div class="big wf" style="font-size:56px">${hm(s, now)}${ap(s, now)}</div>` : ''}<div class="fill" style="justify-content:${z === 'L' ? 'flex-start;margin-top:14px' : 'flex-end'}">${cityRows(s, now, z === 'S' ? 2 : 5)}</div>`;
  }
  if (c.d === 'D') {
    const wd = words(now),
      lit = (i) => wd.on.some((r) => i >= r[0] && i < r[1]);
    const grid = `<div class="wc"${z === 'M' ? ' style="width:138px;flex:none"' : ''}>${WG.split('')
      .map((ch, i) => (lit(i) ? `<b>${ch}</b>` : `<span>${ch}</span>`))
      .join('')}</div>`;
    if (z === 'S')
      return `<div class="hd"><span>${here}</span><span>${hm(s, now)}</span></div><div class="fill" style="justify-content:flex-end"><div class="wf" style="font-size:22px;line-height:1.15">${wd.txt.replace(/^it is /, '')}</div></div>`;
    if (z === 'M')
      return `<div style="display:flex;gap:18px;flex:1">${grid}<div style="flex:1;display:flex;flex-direction:column;justify-content:space-between"><div class="hd"><span>${here}</span><span>${DN[now.getDay()]} ${now.getDate()}</span></div><div class="wf" style="font-size:22px;line-height:1.15">${wd.txt.replace(/^it is /, '')}</div><div class="m">${hm(s, now)}</div></div></div>`;
    return (
      grid +
      (z === 'L'
        ? `<div class="m" style="margin-top:6px;display:flex;justify-content:space-between"><span>${wd.txt}</span><span>${hm(s, now)}</span></div>`
        : '')
    );
  }
  const sec = now.getSeconds();
  return `<div class="hd"><span>${here}</span><span>${date}</span></div><div class="big wf tab" style="font-size:${z === 'L' ? 104 : z === 'M' ? 60 : 42}px">${hm(s, now)}${ap(s, now)}</div><div class="fill"${z === 'L' ? ' style="justify-content:space-between;margin-top:18px"' : ''}>${z === 'L' ? `<div class="cells"><div><b>${Math.ceil(((now - new Date(now.getFullYear(), 0, 1)) / 864e5 + new Date(now.getFullYear(), 0, 1).getDay() + 1) / 7)}</b>week</div><div><b>${Math.floor((now - new Date(now.getFullYear(), 0, 1)) / 864e5) + 1}</b>day</div><div><b>${now.getDate()}</b>${MN[now.getMonth()].slice(0, 3)}</div></div>` : ''}<div class="bar" style="flex:none"><i style="left:0;width:${(sec / 60) * 100}%"></i></div><div class="m" style="margin-top:4px;display:flex;justify-content:space-between"><span>:${pad(sec)}</span><span>${z === 'S' ? '' : 'seconds'}</span></div></div>`;
};

function evRow(s, e, now, showDay, tight) {
  const day = DN[e.at.getDay()];
  return `<div class="ev" style="gap:${tight ? 6 : 10}px">${showDay !== false ? `<span class="m" style="width:${tight ? 30 : 38}px">${showDay === '' ? '' : day}</span>` : ''}<span class="m" style="min-width:${tight ? 38 : 44}px">${e.allDay ? 'all day' : hm(s, e.at)}</span><span class="et">${esc(e.t)}</span></div>`;
}

R.cal = (s, z, c) => {
  const now = c.now,
    ev = events(s, now, c.ics),
    empty = `<div class="fill" style="gap:10px">${icsList(s).length ? '<div class="m">Nothing ahead</div>' : '<div class="m">No calendar yet</div><span class="act" data-act="cal-set">Connect</span>'}</div>`;
  if (c.d === 'A') {
    const nx = ev[0];
    if (!nx) return `<div class="hd"><span>next</span></div>${empty}`;
    const mins = Math.round((nx.at - now) / 60000),
      inn =
        mins <= 0
          ? 'now'
          : mins < 60
            ? `in ${mins} min`
            : mins < 1440
              ? `in ${Math.round(mins / 60)} h`
              : DN[nx.at.getDay()];
    return `<div class="hd"><span>next</span><span>${inn}</span></div><div class="big wf" style="font-size:${z === 'S' ? 22 : z === 'M' ? 32 : 44}px;line-height:1.05;white-space:normal;overflow-wrap:anywhere;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:${z === 'L' ? 3 : 2};overflow:hidden">${esc(nx.t)}</div><div class="m" style="white-space:nowrap">${nx.allDay ? 'all day' : hm(s, nx.at)} · ${DN[nx.at.getDay()]} ${nx.at.getDate()}</div><div class="fill"${z === 'L' ? ' style="justify-content:flex-start;margin-top:14px"' : ''}>${z === 'L' && ev.length > 1 ? '<div class="m" style="margin-bottom:4px">later</div>' : ''}${ev
      .slice(1, z === 'L' ? 7 : 2)
      .map((e) => evRow(s, e, now, false))
      .join('')}</div>`;
  }
  if (c.d === 'B') {
    let last = '';
    return `<div class="hd"><span>agenda</span><span>${DN[now.getDay()]} ${now.getDate()}</span></div>${
      ev.length
        ? `<div class="fill" style="justify-content:flex-start">${ev
            .slice(0, z === 'L' ? 8 : 3)
            .map((e) => {
              const d = e.at.toDateString(),
                sd = d === last ? '' : null;
              last = d;
              return evRow(s, e, now, sd === '' ? '' : true, z === 'S');
            })
            .join('')}</div>`
        : empty
    }`;
  }
  const y = now.getFullYear(),
    mo = now.getMonth(),
    first = new Date(y, mo, 1).getDay(),
    ws = { mon: 1, sun: 0, sat: 6 }[s.weekStart || 'mon'];
  const lead = (first - ws + 7) % 7;
  const md = new Date(y, mo + 1, 0).getDate();
  const pmd = new Date(y, mo, 0).getDate();
  const rows = Math.ceil((lead + md) / 7);
  let hd = '';
  for (var i = 0; i < 7; i++) hd += `<span class="h">${'SMTWTFS'[(ws + i) % 7]}</span>`;
  const has = {};
  ev.forEach((e) => {
    if (e.at.getMonth() === mo && e.at.getFullYear() === y) has[e.at.getDate()] = 1;
  });
  let cells = '';
  for (i = 0; i < lead; i++) cells += `<span class="o">${pmd - lead + i + 1}</span>`;
  for (i = 1; i <= md; i++) cells += `<span class="${i === now.getDate() ? 't' : has[i] ? 'e' : ''}">${i}</span>`;
  for (i = 1; i <= rows * 7 - lead - md; i++) cells += `<span class="o">${i}</span>`;
  const g = `<div class="cal" style="grid-template-rows:${z === 'S' ? '14px' : '18px'} repeat(${rows},1fr)">${hd}${cells}</div>`;
  if (z === 'M')
    return `<div class="mcal" style="display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:18px;flex:1;min-width:0"><div style="display:flex;flex-direction:column;gap:6px"><div class="hd"><span>${MN[mo]}</span></div>${g}</div><div style="display:flex;flex-direction:column"><div class="hd"><span>next</span></div>${
      ev.length
        ? ev
            .slice(0, 3)
            .map((e) => evRow(s, e, now, true, true))
            .join('')
        : empty
    }</div></div>`;
  return `<div class="hd"><span>${MN[mo]} ${y}</span><span>${z === 'L' && ev.length ? `${ev.length} events` : ''}</span></div>${g}${z === 'L' && ev[0] ? evRow(s, ev[0], now, true) : ''}`;
};

function withHours(s) {
  return s.widgetHours === '12'
    ? Object.assign({}, s, { hours: '12 h' })
    : s.widgetHours === '24'
      ? Object.assign({}, s, { hours: '24 h' })
      : s;
}

function widgetHTML(w, s, now, fc, ics) {
  try {
    return R[w.k](withHours(s), w.z, { d: w.d, now, fc, ics });
  } catch {
    return `<div class="m">${esc(KINDS[w.k] ? KINDS[w.k].n : w.k)} could not draw</div>`;
  }
}

export { R, timerLeft, mmss, cityRows, WG, WW, HW, HN, words, ringSVG, evRow, widgetHTML };
