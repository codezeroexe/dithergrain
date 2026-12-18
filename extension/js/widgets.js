/* Dithergrain Tab widgets (2.0).
   One grid of 150px cells. S = 1x1, M = 2x1, L = 2x2. The grid sits in the space the
   clock/greeting/search block leaves free: left-aligned block -> grid on the right, right ->
   left, center -> half on each side, top -> below, bottom -> above.
   Big numbers use the widget font (follows the main clock font unless picked); labels stay mono. */
(function () {
  'use strict';
  var h = React.createElement, useState = React.useState, useEffect = React.useEffect;

  var KINDS = {
    weather: { n: 'Weather', d: [['A', 'Today'], ['B', 'Week']] },
    todo: { n: 'To-do', d: [['A', 'List'], ['B', 'Terminal']] },
    timer: { n: 'Timer', d: [['A', 'Digits'], ['B', 'Sand']] },
    day: { n: 'Day and year', d: [['A', 'Day'], ['B', 'Year']] },
    clock: { n: 'Clock', d: [['A', 'Digits'], ['B', 'Ring'], ['C', 'World'], ['D', 'Words']] },
    cal: { n: 'Calendar', d: [['A', 'Next'], ['B', 'Agenda'], ['C', 'Month']] }
  };
  var DEF = {
    widgetsOn: true, widgetFace: 'main', weekStart: 'mon', widgetHours: 'follow', icsUrl: '', icsUrls: [],
    widgets: [{ id: 'w1', k: 'weather', d: 'A', z: 'M' }, { id: 'w2', k: 'clock', d: 'C', z: 'S' }, { id: 'w3', k: 'todo', d: 'A', z: 'S' }, { id: 'w4', k: 'cal', d: 'C', z: 'M' }],
    todos: [{ t: 'Reply to Asha', d: false }, { t: 'Ship 2.0', d: false }, { t: 'Water plants', d: true }],
    cities: 'London, Europe/London\nNew York, America/New_York\nTokyo, Asia/Tokyo',
    events: '', wtimer: { min: 25, end: 0, left: 0 }
  };

  function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  var DN = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'], MN = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
  function hm(s, d) { var hr = d.getHours(); return (s.hours === '24 h' ? pad(hr) : String((hr % 12) || 12)) + ':' + pad(d.getMinutes()); }
  function ap(s, d) { return s.hours === '24 h' ? '' : '<small class="ap">' + (d.getHours() < 12 ? 'am' : 'pm') + '</small>'; }
  function hrLabel(s, hr) { return s.hours === '24 h' ? pad(hr) : ((hr % 12) || 12) + (hr < 12 ? 'a' : 'p'); }
  function tzDate(tz, now) { try { return new Date(now.toLocaleString('en-US', { timeZone: tz })); } catch (e) { return null; } }
  function cities(s) { return String(s.cities || '').split('\n').map(function (l) { var p = l.split(','); return p.length > 1 ? { n: p[0].trim(), tz: p.slice(1).join(',').trim() } : null; }).filter(Boolean); }
  function events(s, now, extra) {
    var out = (extra || []).slice();
    String(s.events || '').split('\n').forEach(function (l) {
      var m = l.trim().match(/^(\d{4}-\d{2}-\d{2})\s+(\d{1,2}:\d{2})\s+(.+)$/); if (!m) return;
      var d = new Date(m[1] + 'T' + (m[2].length === 4 ? '0' + m[2] : m[2]) + ':00'); if (isNaN(d)) return;
      out.push({ at: d, t: m[3] });
    });
    return out.sort(function (a, b) { return a.at - b.at; }).filter(function (e) { return e.at > now - 30 * 60000; });
  }

  // ---- weather (Open-Meteo, no key), cached 15 minutes ---------------------------------
  var WMO = { 0: 'clear', 1: 'clear', 2: 'cloud', 3: 'overcast', 45: 'fog', 48: 'fog', 51: 'drizzle', 53: 'drizzle', 55: 'drizzle', 61: 'rain', 63: 'rain', 65: 'rain', 71: 'snow', 73: 'snow', 75: 'snow', 80: 'showers', 81: 'showers', 82: 'showers', 95: 'storm', 96: 'storm', 99: 'storm' };
  function useForecast(city) {
    var st = useState(null), data = st[0], set = st[1];
    useEffect(function () {
      if (!city) { set(null); return; }
      var key = 'dg-fc-' + city.lat + ',' + city.lon, c = null;
      try { c = JSON.parse(localStorage.getItem(key)); } catch (e) { }
      if (c && Date.now() - c.at < 15 * 60000) { set(c.d); return; }
      var url = 'https://api.open-meteo.com/v1/forecast?latitude=' + (+city.lat).toFixed(4) + '&longitude=' + (+city.lon).toFixed(4) +
        '&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m&hourly=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max&forecast_days=8&timezone=auto';
      fetch(url).then(function (r) { return r.json(); }).then(function (d) {
        if (!d.current) throw 0; set(d); try { localStorage.setItem(key, JSON.stringify({ at: Date.now(), d: d })); } catch (e) { }
      }).catch(function () { set({ error: true }); });
    }, [city && city.lat, city && city.lon]);
    return data;
  }
  function parseICS(txt) {
    var out = [], un = txt.replace(/\r?\n[ \t]/g, '');
    un.split('BEGIN:VEVENT').slice(1).forEach(function (b) {
      var st = /\nDTSTART[^:\n]*:(\d{8})(T(\d{6})(Z?))?/.exec('\n' + b), su = /\nSUMMARY[^:\n]*:(.*)/.exec('\n' + b); if (!st) return;
      var d = st[1], t = st[3] || '000000', iso = d.slice(0, 4) + '-' + d.slice(4, 6) + '-' + d.slice(6, 8) + 'T' + t.slice(0, 2) + ':' + t.slice(2, 4) + ':' + t.slice(4, 6) + (st[4] ? 'Z' : '');
      var at = new Date(iso); if (!isNaN(at)) out.push({ at: at, t: su ? su[1].replace(/\\,/g, ',').replace(/\\n/g, ' ').trim() : '(no title)' });
    });
    return out;
  }
  function icsList(s) { var l = (s.icsUrls || []).slice(); if (s.icsUrl && l.indexOf(s.icsUrl) < 0) l.push(s.icsUrl); return l; }
  function useICS(urls) {
    var st = useState(null), ev = st[0], set = st[1], key = (urls || []).join('|');
    useEffect(function () {
      if (!urls || !urls.length) { set(null); return; }
      var load = function () { Promise.all(urls.map(function (u) { return fetch(u).then(function (r) { return r.text(); }).then(parseICS).catch(function () { return []; }); })).then(function (all) { set([].concat.apply([], all)); }); };
      load(); var id = setInterval(load, 15 * 60000); return function () { clearInterval(id); };
    }, [key]);
    return ev;
  }
  var ALIAS = { kochi: 'Asia/Kolkata', cochin: 'Asia/Kolkata', mumbai: 'Asia/Kolkata', delhi: 'Asia/Kolkata', bangalore: 'Asia/Kolkata', bengaluru: 'Asia/Kolkata', chennai: 'Asia/Kolkata', 'new york': 'America/New_York', nyc: 'America/New_York', 'san francisco': 'America/Los_Angeles', sf: 'America/Los_Angeles', seattle: 'America/Los_Angeles', boston: 'America/New_York', washington: 'America/New_York', miami: 'America/New_York', austin: 'America/Chicago', dallas: 'America/Chicago', beijing: 'Asia/Shanghai', 'hong kong': 'Asia/Hong_Kong', seoul: 'Asia/Seoul', dubai: 'Asia/Dubai', munich: 'Europe/Berlin', amsterdam: 'Europe/Amsterdam', barcelona: 'Europe/Madrid', milan: 'Europe/Rome', zurich: 'Europe/Zurich', toronto: 'America/Toronto', vancouver: 'America/Vancouver', sydney: 'Australia/Sydney', melbourne: 'Australia/Melbourne', auckland: 'Pacific/Auckland', 'sao paulo': 'America/Sao_Paulo' };
  function findZones(q) {
    q = q.trim().toLowerCase(); if (!q) return [];
    var all = (Intl.supportedValuesOf ? Intl.supportedValuesOf('timeZone') : []).map(function (z) { return { n: z.split('/').pop().replace(/_/g, ' '), tz: z }; });
    Object.keys(ALIAS).forEach(function (k) { all.unshift({ n: k.replace(/\b\w/g, function (c) { return c.toUpperCase(); }), tz: ALIAS[k] }); });
    var seen = {}; return all.filter(function (z) { var k = z.n + z.tz; if (seen[k] || (z.n.toLowerCase().indexOf(q) !== 0 && z.tz.toLowerCase().indexOf(q) < 0)) return false; seen[k] = 1; return true; }).slice(0, 5);
  }
  function CitySearch(p) {
    var st = useState(''), q = st[0], setQ = st[1], res = findZones(q);
    return h('div', { className: 'csearch', onClick: function (e) { e.stopPropagation(); } },
      h('input', { autoFocus: true, value: q, placeholder: 'Search a city', onChange: function (e) { setQ(e.target.value); }, onKeyDown: function (e) { e.stopPropagation(); if (e.key === 'Escape') p.close(); if (e.key === 'Enter' && res[0]) p.pick(res[0]); } }),
      h('ul', null, res.map(function (z) { return h('li', { key: z.tz + z.n, onMouseDown: function (e) { e.preventDefault(); p.pick(z); } }, h('span', null, z.n), h('small', null, z.tz)); })),
      h('button', { type: 'button', className: 'cclose', onClick: p.close }, 'esc'));
  }
  function T(s, c) { return Math.round(s.units === 'F' ? c * 9 / 5 + 32 : c) + '°'; }

  // ---- renderers: (s, z, ctx) -> html --------------------------------------------------
  var R = {};
  R.weather = function (s, z, c) {
    var city = s.city ? esc(s.city.name.split(',')[0].toLowerCase()) : 'weather', w = c.fc;
    if (!s.city) return '<div class="hd"><span>weather</span></div><div class="fill" style="justify-content:center"><div class="big wf" style="font-size:' + (z === 'S' ? 40 : z === 'M' ? 56 : 72) + 'px;color:var(--g6)">—°</div><div class="m" style="margin-top:6px">No city set. Settings, Widgets.</div></div>';
    if (!w || w.error) return '<div class="hd"><span>' + city + '</span><span>' + (w ? 'offline' : 'loading') + '</span></div><div class="fill" style="justify-content:center"><div class="big wf" style="font-size:' + (z === 'S' ? 40 : z === 'M' ? 56 : 72) + 'px;color:var(--g6)">—°</div><div class="m" style="margin-top:6px">' + (w ? 'Weather unavailable. Retrying in a few minutes.' : 'Fetching the forecast.') + '</div></div>';
    var cur = w.current, word = WMO[cur.weather_code] || '', D = w.daily;
    if (c.d === 'B') {
      var wk = D.time.slice(1, 8).map(function (t, i) { var d = new Date(t + 'T12:00'); return [DN[d.getDay()], D.temperature_2m_max[i + 1], D.temperature_2m_min[i + 1], WMO[D.weather_code[i + 1]] || '']; });
      if (z === 'S') return '<div class="hd"><span>week</span><span>' + city + '</span></div><div class="fill"><div class="cells v" style="grid-auto-rows:1fr;flex:1">' + wk.slice(0, 4).map(function (d) { return '<div><span class="mi">' + d[0] + '</span><span class="m">' + T(s, d[1]) + '/' + T(s, d[2]) + '</span></div>'; }).join('') + '</div></div>';
      if (z === 'M') return '<div class="hd"><span>next 7 days</span><span>' + city + '</span></div><div class="fill" style="justify-content:stretch"><div class="cells" style="flex:1;grid-auto-rows:1fr">' + wk.map(function (d) { return '<div style="display:flex;flex-direction:column;justify-content:center;align-items:center;gap:4px"><b>' + T(s, d[1]) + '</b><span>' + T(s, d[2]) + '</span><span>' + d[0] + '</span></div>'; }).join('') + '</div></div>';
      var lo = Math.min.apply(0, wk.map(function (d) { return d[2]; })) - 1, hi = Math.max.apply(0, wk.map(function (d) { return d[1]; })) + 1;
      return '<div class="hd"><span>next 7 days</span><span>' + city + '</span></div><div class="fill" style="justify-content:stretch"><div class="cells v" style="grid-auto-rows:1fr;flex:1">' + wk.map(function (d) { return '<div style="gap:10px"><span class="mi" style="width:30px">' + d[0] + '</span><span class="m" style="width:58px">' + d[3] + '</span><span class="m">' + T(s, d[2]) + '</span><div class="bar"><i style="left:' + ((d[2] - lo) / (hi - lo) * 100) + '%;right:' + (100 - (d[1] - lo) / (hi - lo) * 100) + '%"></i></div><span class="mi">' + T(s, d[1]) + '</span></div>'; }).join('') + '</div></div>';
    }
    var H = w.hourly, i0 = Math.max(0, H.time.findIndex(function (t) { return new Date(t) > c.now; }));
    var hrs = H.time.slice(i0, i0 + 8).map(function (t, i) { return [hrLabel(s, new Date(t).getHours()), H.temperature_2m[i0 + i], WMO[H.weather_code[i0 + i]] || '']; });
    var big = '<div class="big wf">' + T(s, cur.temperature_2m) + '</div>', hl = T(s, D.temperature_2m_max[0]) + ' / ' + T(s, D.temperature_2m_min[0]);
    var cell = function (h) { return '<div><b>' + T(s, h[1]) + '</b>' + h[0] + '</div>'; };
    if (z === 'S') return '<div class="hd"><span>' + city + '</span><span>' + hl + '</span></div><div style="display:flex;align-items:baseline;justify-content:space-between">' + big.replace('class="big wf"', 'class="big wf" style="font-size:40px"') + '<span class="m">' + word + '</span></div><div class="fill"><div class="cells">' + hrs.slice(0, 3).map(cell).join('') + '</div></div>';
    if (z === 'M') return '<div class="hd"><span>' + city + ' · today</span><span>' + word + '</span></div><div style="display:flex;gap:14px;align-items:end">' + big + '<div class="m">feels ' + T(s, cur.apparent_temperature) + '<br>high ' + T(s, D.temperature_2m_max[0]) + ' · low ' + T(s, D.temperature_2m_min[0]) + '</div></div><div class="fill"><div class="cells">' + hrs.map(cell).join('') + '</div></div>';
    return '<div class="hd"><span>' + city + ' · today</span><span>' + word + '</span></div><div style="display:flex;gap:14px;align-items:end">' + big + '<div class="m">feels ' + T(s, cur.apparent_temperature) + '<br>high ' + T(s, D.temperature_2m_max[0]) + ' · low ' + T(s, D.temperature_2m_min[0]) + '<br>rain ' + (D.precipitation_probability_max[0] || 0) + '% · wind ' + Math.round(cur.wind_speed_10m) + ' km/h</div></div><div class="fill"><div class="cells v" style="grid-auto-rows:1fr;flex:1;margin-top:10px">' + hrs.slice(0, 6).map(function (h) { return '<div style="justify-content:flex-start"><span class="mi" style="width:56px">' + h[0] + '</span><span class="m" style="flex:1">' + h[2] + '</span><b class="mi" style="width:40px;text-align:right">' + T(s, h[1]) + '</b></div>'; }).join('') + '</div></div>';
  };
  R.todo = function (s, z, c) {
    var N = { S: 3, M: 3, L: 7 }[z], all = s.todos || [], more = all.length > N ? all.length - (N - 1) : 0, list = all.slice(0, more ? N - 1 : N), left = (s.todos || []).filter(function (t) { return !t.d; }).length;
    var add = '<input class="tadd" data-act="todo-add" placeholder="' + (c.d === 'B' ? '$ add' : '+ add') + '" maxlength="80">';
    var gap = z === 'L' ? Math.max(0, N - list.length) : 0, fillB = '', fillA = ''; for (var g = 0; g < gap; g++) { fillB += '<div class="m blank">~</div>'; fillA += '<li class="blank" aria-hidden="true"></li>'; }
    if (c.d === 'B') return '<div class="hd"><span>todo</span><span>' + left + ' left</span></div><div class="wterm">' + list.map(function (t, i) { return '<div data-act="todo:' + i + '">' + (t.d ? '[x]' : '[ ]') + ' <b>' + esc(t.t) + '</b></div>'; }).join('') + fillB + (more ? '<div class="m">+ ' + more + ' more</div>' : '') + '<div style="margin-top:auto">' + add + '</div></div>';
    return '<div class="hd"><span>to-do</span><span>' + left + ' left</span></div><ul class="td">' + list.map(function (t, i) { return '<li data-act="todo:' + i + '" class="' + (t.d ? 'd' : '') + '"><i>' + (t.d ? '×' : '') + '</i><span>' + esc(t.t) + '</span><em data-act="todo-del:' + i + '">−</em></li>'; }).join('') + fillA + (more ? '<li class="blank m">+ ' + more + ' more</li>' : '') + '<li class="add">' + add + '</li></ul>';
  };
  function timerLeft(t, now) { return t.end ? Math.max(0, t.end - now) : (t.left || t.min * 60000); }
  function mmss(ms) { var x = Math.ceil(ms / 1000); return pad(Math.floor(x / 60)) + ':' + pad(x % 60); }
  R.timer = function (s, z, c) {
    var t = s.wtimer || DEF.wtimer, left = timerLeft(t, +c.now), run = !!t.end, state = run ? 'running' : t.left ? 'paused' : 'ready';
    var tb = '<div class="tb"><span data-act="t:go" class="on">' + (run ? 'Pause' : 'Start') + '</span><span data-act="t:25"' + (t.min === 25 ? ' class="sel"' : '') + '>25</span><span data-act="t:50"' + (t.min === 50 ? ' class="sel"' : '') + '>50</span>' + (z !== 'S' ? '<span data-act="t:reset">Reset</span>' : '') + '</div>';
    if (c.d === 'B') {
      var n = t.min === 50 ? 50 : 25, cols = z === 'S' ? (n === 50 ? 10 : 5) : z === 'M' ? 25 : (n === 50 ? 10 : 5), rows = Math.ceil(n / cols), full = Math.ceil(left / (t.min * 60000) * n);
      var cells = ''; for (var i = 0; i < rows * cols; i++) cells += '<i class="' + (i < full ? 'f' : '') + (run && i === full - 1 ? ' n' : '') + '"' + (i >= n ? ' style="visibility:hidden"' : '') + '></i>';
      return '<div class="hd"><span>' + (z === 'S' ? 'focus' : 'focus · ' + t.min + ' min') + '</span><span class="mi">' + mmss(left) + '</span></div><div class="fill" style="justify-content:stretch;gap:8px"><div class="dots sand" data-act="t:go" style="flex:1;grid-template-columns:repeat(' + cols + ',1fr);grid-template-rows:repeat(' + rows + ',1fr);gap:' + (z === 'L' ? 6 : 3) + 'px">' + cells + '</div>' + (z !== 'S' ? tb : '') + '</div>';
    }
    var ends = run ? 'ends ' + hm(s, new Date(t.end)) : t.min + ' min';
    return '<div class="hd"><span>focus</span><span>' + state + '</span></div><div class="big wf" style="font-size:' + (z === 'L' ? 92 : z === 'M' ? 64 : 42) + 'px">' + mmss(left) + '</div><div class="fill">' + (z === 'L' ? '<div class="m" style="margin-bottom:6px;display:flex;justify-content:space-between"><span>' + ends + '</span><span>' + Math.round(100 - left / (t.min * 600)) + '%</span></div><div class="bar" style="flex:none;margin-bottom:12px"><i style="left:0;width:' + (100 - left / (t.min * 600)) + '%"></i></div>' : '') + tb + '</div>';
  };
  R.day = function (s, z, c) {
    var now = c.now, hr = now.getHours(), mins = hr * 60 + now.getMinutes(), pct = Math.floor(mins / 14.4), leftM = 1440 - mins;
    var lt = Math.floor(leftM / 60) + ' h ' + (leftM % 60) + ' min left';
    if (c.d !== 'B') {
      var cols = z === 'S' ? 6 : z === 'M' ? 12 : 8, dots = ''; for (var i = 0; i < 24; i++) dots += '<i class="' + (i < hr ? 'f' : i === hr ? 'n' : '') + '"></i>';
      return '<div class="hd"><span>day</span><span>' + pct + '%</span></div>' + (z === 'L' ? '<div class="big wf">' + hm(s, now) + ap(s, now) + '</div><div class="m">' + lt + ' today</div>' : z === 'M' ? '<div class="m">' + hm(s, now) + ' · ' + lt + '</div>' : '') + '<div class="fill"><div class="dots" style="grid-template-columns:repeat(' + cols + ',1fr);gap:' + (z === 'L' ? 5 : 3) + 'px">' + dots + '</div></div>';
    }
    var y = now.getFullYear(), start = new Date(y, 0, 1), len = (new Date(y + 1, 0, 1) - start) / 864e5, doy = Math.floor((now - start) / 864e5) + 1, ypct = Math.floor(doy / len * 100);
    if (z === 'S') { var md = new Date(y, now.getMonth() + 1, 0).getDate(), dd = ''; for (var j = 0; j < md; j++) dd += '<i class="' + (j < now.getDate() - 1 ? 'f' : j === now.getDate() - 1 ? 'n' : '') + '"></i>'; return '<div class="hd"><span>' + MN[now.getMonth()] + '</span><span>' + now.getDate() + '/' + md + '</span></div><div class="fill"><div class="dots" style="grid-template-columns:repeat(7,1fr);gap:3px">' + dd + '</div></div>'; }
    if (z === 'M') { var bars = ''; for (var m = 0; m < 12; m++) { var f = m < now.getMonth() ? 100 : m > now.getMonth() ? 0 : Math.round(now.getDate() / new Date(y, m + 1, 0).getDate() * 100); bars += '<div style="height:100%;background:#ffffff1a;position:relative"><i style="position:absolute;left:0;right:0;bottom:0;height:' + f + '%;background:var(--ink)"></i></div>'; } return '<div class="hd"><span>' + y + '</span><span>day ' + doy + ' · ' + ypct + '%</span></div><div class="fill"><div style="display:grid;grid-template-columns:repeat(12,1fr);gap:4px;height:70px">' + bars + '</div><div class="m" style="display:flex;justify-content:space-between;margin-top:4px">' + 'JFMAMJJASOND'.split('').map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div></div>'; }
    var yd = ''; for (var k = 0; k < len; k++) yd += '<i class="' + (k < doy - 1 ? 'f' : k === doy - 1 ? 'n' : '') + '"></i>';
    return '<div class="hd"><span>' + y + '</span><span>day ' + doy + ' of ' + len + '</span></div><div class="fill"><div class="big wf" style="margin-bottom:4px;font-size:56px">' + ypct + '%</div><div class="m" style="margin-bottom:8px">' + (len - doy) + ' days left · each dot a day</div><div class="dots" style="grid-template-columns:repeat(28,1fr);gap:2px">' + yd + '</div></div>';
  };
  function offset(tz, now) { var d = tzDate(tz, now); if (!d) return '?'; var m = Math.round((d - now) / 60000), sg = m < 0 ? '−' : '+'; m = Math.abs(m); return sg + Math.floor(m / 60) + ':' + pad(m % 60); }
  function cityRows(s, now, n) {
    var cs = cities(s), add = '';
    for (var a = cs.length; a < n; a++) add += '<div class="ev city addc" data-act="city-add"><span class="cn"><span class="m">+ add city</span></span></div>';
    return cs.slice(0, n).map(function (ct) { var d = tzDate(ct.tz, now); if (!d) return ''; var dd = d.getDate() !== now.getDate() ? ' · ' + DN[d.getDay()] : '';
      return '<div class="ev city"><span class="cn"><span class="m">' + esc(ct.n.toLowerCase()) + '</span><span class="m off">' + offset(ct.tz, now).replace(/:00$/, '') + dd + '</span></span><span class="ct">' + hm(s, d) + '</span><em class="cx" data-act="city-del:' + esc(ct.tz) + '">×</em></div>'; }).join('') + add;
  }
  var WG = 'ITLISASAMPMACQUARTERDCTWENTYFIVEXHALFSTENFTOPASTERUNINEONESIXTHREEFOURFIVETWOEIGHTELEVENSEVENTWELVETENSEOCLOCK';
  var WW = { it: [0, 2], is: [3, 5], a: [11, 12], quarter: [13, 20], twenty: [22, 28], five: [28, 32], half: [33, 37], ten: [38, 41], to: [42, 44], past: [44, 48], oclock: [104, 110] };
  var HW = [null, [55, 58], [74, 77], [61, 66], [66, 70], [70, 74], [58, 61], [88, 93], [77, 82], [51, 55], [99, 102], [82, 88], [93, 99]];
  var HN = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
  function words(now) {
    var m = Math.round(now.getMinutes() / 5) * 5, hr = now.getHours(), on = [WW.it, WW.is], txt = ['it is'];
    if (m === 60) { m = 0; hr++; }
    var to = m > 30; if (to) { hr++; m = 60 - m; }
    var h12 = (hr % 12) || 12;
    var mw = { 5: [['five'], 'five'], 10: [['ten'], 'ten'], 15: [['a', 'quarter'], 'a quarter'], 20: [['twenty'], 'twenty'], 25: [['twenty', 'five'], 'twenty five'], 30: [['half'], 'half'] }[m];
    if (mw) { mw[0].forEach(function (k) { on.push(WW[k]); }); on.push(to ? WW.to : WW.past); txt.push(mw[1], to ? 'to' : 'past'); }
    on.push(HW[h12]); txt.push(HN[h12]);
    if (!m) { on.push(WW.oclock); txt.push("o'clock"); }
    return { on: on, txt: txt.join(' ') };
  }
  function ringSVG(W, f) {
    var pad2 = 2, k = 15, st = (W - 2 * pad2) / k, g = W > 200 ? 4 : 1, pos = [], o;
    for (o = 0; o < k; o++) pos.push([pad2 + o * st, pad2]); for (o = 0; o < k; o++) pos.push([W - pad2 - st, pad2 + o * st]);
    for (o = 0; o < k; o++) pos.push([W - pad2 - st - o * st, W - pad2 - st]); for (o = 0; o < k; o++) pos.push([pad2, W - pad2 - st - o * st]);
    pos = pos.slice(7).concat(pos.slice(0, 7));
    return '<svg viewBox="0 0 ' + W + ' ' + W + '">' + pos.map(function (p, i) { return '<rect x="' + (p[0] + g) + '" y="' + (p[1] + g) + '" width="' + (st - 2 * g) + '" height="' + (st - 2 * g) + '" fill="' + (i < f ? 'var(--ink)' : 'var(--l2)') + '"/>'; }).join('') + '</svg>';
  }
  R.clock = function (s, z, c) {
    var now = c.now, here = s.city ? esc(s.city.name.split(',')[0].toLowerCase()) : 'local', date = DN[now.getDay()] + ' ' + now.getDate() + ' ' + MN[now.getMonth()].slice(0, 3);
    if (c.d === 'B') {
      var W = z === 'L' ? 282 : 120, ring = '<div class="ring" style="width:' + W + 'px;height:' + W + 'px">' + ringSVG(W, now.getMinutes()) + '<div style="text-align:center;position:relative"><div class="big wf" style="font-size:' + (z === 'L' ? 64 : 28) + 'px">' + hm(s, now) + '</div><div class="m">' + (z === 'L' ? date : DN[now.getDay()] + ' ' + now.getDate()) + '</div></div></div>';
      return z === 'M' ? '<div style="display:flex;gap:14px;flex:1;align-items:center">' + ring + '<div style="flex:1;display:flex;flex-direction:column"><div class="hd"><span>' + here + '</span></div>' + cityRows(s, now, 3) + '</div></div>' : '<div style="flex:1;display:grid;place-items:center">' + ring + '</div>';
    }
    if (c.d === 'C') {
      if (z === 'M') return '<div style="display:flex;gap:14px;flex:1"><div style="display:flex;flex-direction:column;justify-content:space-between"><div class="hd"><span>' + here + '</span></div><div class="big wf" style="font-size:48px">' + hm(s, now) + '</div><div class="m">' + date + '</div></div><div style="flex:1;display:flex;flex-direction:column;justify-content:center">' + cityRows(s, now, 3) + '</div></div>';
      return '<div class="hd"><span>' + (z === 'S' ? here + ' ' + hm(s, now) : 'world') + '</span><span>' + (z === 'L' ? date : '') + '</span></div>' + (z === 'L' ? '<div class="big wf" style="font-size:56px">' + hm(s, now) + ap(s, now) + '</div>' : '') + '<div class="fill" style="justify-content:' + (z === 'L' ? 'flex-start;margin-top:14px' : 'flex-end') + '">' + cityRows(s, now, z === 'S' ? 2 : 5) + '</div>';
    }
    if (c.d === 'D') {
      var wd = words(now), lit = function (i) { return wd.on.some(function (r) { return i >= r[0] && i < r[1]; }); };
      var grid = '<div class="wc"' + (z === 'M' ? ' style="width:120px;flex:none"' : '') + '>' + WG.split('').map(function (ch, i) { return lit(i) ? '<b>' + ch + '</b>' : '<span>' + ch + '</span>'; }).join('') + '</div>';
      if (z === 'S') return '<div class="hd"><span>' + here + '</span><span>' + hm(s, now) + '</span></div><div class="fill" style="justify-content:flex-end"><div class="wf" style="font-size:22px;line-height:1.15">' + wd.txt.replace(/^it is /, '') + '</div></div>';
      if (z === 'M') return '<div style="display:flex;gap:18px;flex:1">' + grid + '<div style="flex:1;display:flex;flex-direction:column;justify-content:space-between"><div class="hd"><span>' + here + '</span><span>' + DN[now.getDay()] + ' ' + now.getDate() + '</span></div><div class="wf" style="font-size:22px;line-height:1.15">' + wd.txt.replace(/^it is /, '') + '</div><div class="m">' + hm(s, now) + '</div></div></div>';
      return grid + (z === 'L' ? '<div class="m" style="margin-top:6px;display:flex;justify-content:space-between"><span>' + wd.txt + '</span><span>' + hm(s, now) + '</span></div>' : '');
    }
    var sec = now.getSeconds();
    return '<div class="hd"><span>' + here + '</span><span>' + date + '</span></div><div class="big wf tab" style="font-size:' + (z === 'L' ? 104 : z === 'M' ? 60 : 42) + 'px">' + hm(s, now) + ap(s, now) + '</div><div class="fill"' + (z === 'L' ? ' style="justify-content:space-between;margin-top:18px"' : '') + '>' +
      (z === 'L' ? '<div class="cells"><div><b>' + Math.ceil(((now - new Date(now.getFullYear(), 0, 1)) / 864e5 + new Date(now.getFullYear(), 0, 1).getDay() + 1) / 7) + '</b>week</div><div><b>' + (Math.floor((now - new Date(now.getFullYear(), 0, 1)) / 864e5) + 1) + '</b>day</div><div><b>' + now.getDate() + '</b>' + MN[now.getMonth()].slice(0, 3) + '</div></div>' : '') +
      '<div class="bar" style="flex:none"><i style="left:0;width:' + (sec / 60 * 100) + '%"></i></div><div class="m" style="margin-top:4px;display:flex;justify-content:space-between"><span>:' + pad(sec) + '</span><span>' + (z === 'S' ? '' : 'seconds') + '</span></div></div>';
  };
  function evRow(s, e, now, showDay, tight) {
    var day = DN[e.at.getDay()];
    return '<div class="ev" style="gap:' + (tight ? 6 : 10) + 'px">' + (showDay !== false ? '<span class="m" style="width:' + (tight ? 30 : 38) + 'px">' + (showDay === '' ? '' : day) + '</span>' : '') + '<span class="m" style="width:' + (tight ? 34 : 42) + 'px">' + hm(s, e.at) + '</span><span class="et">' + esc(e.t) + '</span></div>';
  }
  R.cal = function (s, z, c) {
    var now = c.now, ev = events(s, now, c.ics), empty = '<div class="fill"><div class="m">' + (icsList(s).length ? 'no events ahead' : 'Connect Google Calendar in Settings, Widgets.') + '</div></div>';
    if (c.d === 'A') {
      var nx = ev[0]; if (!nx) return '<div class="hd"><span>next</span></div>' + empty;
      var mins = Math.round((nx.at - now) / 60000), inn = mins <= 0 ? 'now' : mins < 60 ? 'in ' + mins + ' min' : mins < 1440 ? 'in ' + Math.round(mins / 60) + ' h' : DN[nx.at.getDay()];
      return '<div class="hd"><span>next</span><span>' + inn + '</span></div><div class="big wf" style="font-size:' + (z === 'S' ? 22 : z === 'M' ? 32 : 44) + 'px;line-height:1.05;white-space:normal;overflow-wrap:anywhere;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:' + (z === 'L' ? 3 : 2) + ';overflow:hidden">' + esc(nx.t) + '</div><div class="m" style="white-space:nowrap">' + hm(s, nx.at) + ' · ' + DN[nx.at.getDay()] + ' ' + nx.at.getDate() + '</div><div class="fill"' + (z === 'L' ? ' style="justify-content:flex-start;margin-top:14px"' : '') + '>' + (z === 'L' && ev.length > 1 ? '<div class="m" style="margin-bottom:4px">later</div>' : '') + ev.slice(1, z === 'L' ? 7 : 2).map(function (e) { return evRow(s, e, now, false); }).join('') + '</div>';
    }
    if (c.d === 'B') {
      var last = ''; return '<div class="hd"><span>agenda</span><span>' + DN[now.getDay()] + ' ' + now.getDate() + '</span></div>' + (ev.length ? '<div class="fill" style="justify-content:flex-start">' + ev.slice(0, z === 'L' ? 8 : 3).map(function (e) { var d = e.at.toDateString(), sd = d === last ? '' : null; last = d; return evRow(s, e, now, sd === '' ? '' : true, z === 'S'); }).join('') + '</div>' : empty);
    }
    var y = now.getFullYear(), mo = now.getMonth(), first = new Date(y, mo, 1).getDay(), ws = { mon: 1, sun: 0, sat: 6 }[s.weekStart || 'mon'];
    var lead = (first - ws + 7) % 7, md = new Date(y, mo + 1, 0).getDate(), pmd = new Date(y, mo, 0).getDate(), rows = Math.ceil((lead + md) / 7), hd = '';
    for (var i = 0; i < 7; i++) hd += '<span class="h">' + 'SMTWTFS'[(ws + i) % 7] + '</span>';
    var has = {}; ev.forEach(function (e) { if (e.at.getMonth() === mo && e.at.getFullYear() === y) has[e.at.getDate()] = 1; });
    var cells = ''; for (i = 0; i < lead; i++) cells += '<span class="o">' + (pmd - lead + i + 1) + '</span>';
    for (i = 1; i <= md; i++) cells += '<span class="' + (i === now.getDate() ? 't' : has[i] ? 'e' : '') + '">' + i + '</span>';
    for (i = 1; i <= rows * 7 - lead - md; i++) cells += '<span class="o">' + i + '</span>';
    var g = '<div class="cal" style="grid-template-rows:' + (z === 'S' ? '12px' : '16px') + ' repeat(' + rows + ',1fr)">' + hd + cells + '</div>';
    if (z === 'M') return '<div class="mcal" style="display:grid;grid-template-columns:150px minmax(0,1fr);gap:14px;flex:1;min-width:0"><div style="display:flex;flex-direction:column;gap:6px"><div class="hd"><span>' + MN[mo] + '</span></div>' + g + '</div><div style="display:flex;flex-direction:column"><div class="hd"><span>next</span></div>' + (ev.length ? ev.slice(0, 3).map(function (e) { return evRow(s, e, now, true, true); }).join('') : '<div class="m" style="margin-top:6px">no events</div>') + '</div></div>';
    return '<div class="hd"><span>' + MN[mo] + ' ' + y + '</span><span>' + (z === 'L' && ev.length ? ev.length + ' events' : '') + '</span></div>' + g + (z === 'L' && ev[0] ? evRow(s, ev[0], now, true) : '');
  };

  // ---- one widget --------------------------------------------------------------------
  function withHours(s) { return s.widgetHours === '12' ? Object.assign({}, s, { hours: '12 h' }) : s.widgetHours === '24' ? Object.assign({}, s, { hours: '24 h' }) : s; }
  function widgetHTML(w, s, now, fc, ics) {
    try { return R[w.k](withHours(s), w.z, { d: w.d, now: now, fc: fc, ics: ics }); } catch (e) { return '<div class="m">' + esc(KINDS[w.k] ? KINDS[w.k].n : w.k) + ' could not draw</div>'; }
  }
  // how each design enters: one ordered pass per design (rows in reading order, typed lines,
  // centre-out digits, rising piles), the same 820 ms and the same glyph ramp as the page

  // ---- 3.1 widget dither: each design resolves in its own order (approved study, 820 ms, 6 px cells).
  // Hidden cells are cut with a clip-path of row runs, never painted over; glyphs sit on a clear canvas.
  var WD = (function () {
    var DUR = 820, CELL = 6, RAMP = '.:-=+*#%@', SCR = '01+-*:=/<>';
    var RM = matchMedia('(prefers-reduced-motion: reduce)');
    var hash = function (i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
    var transparent = function (c) { return !c || c === 'transparent' || /rgba\([^)]*,\s*0\)$/.test(c); };
    const read = c => .72 * c.v + .28 * c.u;
    const hd = c => c.in('.hd') ? .06 * c.u + .02 : null;
    const ctr = (c, sel) => { const l = c.L(sel); return Math.min(1, Math.hypot(l.u - .5, (l.v - .5) * .6) * 1.6); };
    const D = {
      'weather A': { name: 'Weather · Today', o: 'Header, then the temperature rises from its baseline, then the hourly strip fills left to right in hour order.', f: c => hd(c) ?? (c.in('.big') ? .12 + .3 * (1 - c.L('.big').v) : c.in('.cells') ? .45 + .5 * c.i('.cells > div') + .05 * c.L('.cells > div').v : c.in('.m') ? .3 + .15 * c.v : read(c)) },
      'weather B': { name: 'Weather · Week', o: 'Header, then one day at a time in calendar order; inside a day, high before low.', f: c => hd(c) ?? (c.in('.cells > div') ? .12 + .78 * c.i('.cells > div') + .1 * c.L('.cells > div').v : read(c)) },
      'todo A': { name: 'To-do · List', o: 'Header, then each row top to bottom like a list being written; the checkbox lands just before its text.', f: c => hd(c) ?? (c.in('li') ? .12 + .7 * c.i('ul.td li') + .16 * c.L('li').u : read(c)) },
      'todo B': { name: 'To-do · Terminal', o: 'Typed: lines in order, characters left to right, with a hard leading edge (low noise) like a cursor.', noise: .04, f: c => hd(c) ?? (c.in('.wterm > div') ? .1 + .85 * (c.i('.wterm > div') * .8 + c.L('.wterm > div').u * .2) : read(c)) },
      'timer A': { name: 'Timer · Digits', o: 'Header, then the digits grow from their centre outward; the progress bar and controls follow left to right.', f: c => hd(c) ?? (c.in('.big') ? .12 + .45 * ctr(c, '.big') : c.in('.bar') || c.in('.tb') ? .62 + .33 * c.u : .6 + .3 * c.v) },
      'timer B': { name: 'Timer · Sand', o: 'Grains settle: the bottom of the sand fills first and the pile builds upward, with a loose grain-like edge.', noise: .3, f: c => hd(c) ?? (c.in('.dots') ? .1 + .75 * (1 - c.L('.dots').v) : c.in('.tb') ? .85 + .1 * c.u : read(c)) },
      'day A': { name: 'Day and year · Day', o: 'Header and time, then the 24 hour dots in hour order, so the day replays up to now.', f: c => hd(c) ?? (c.in('.dots') ? .3 + .65 * c.i('.dots i') : c.in('.big') ? .1 + .2 * c.u : .2 + .1 * c.u) },
      'day B': { name: 'Day and year · Year', o: 'Months or days in order; each month bar fills from the bottom, the letters come last.', f: c => hd(c) ?? (c.in('.dots') ? .12 + .82 * c.i('.dots i') : c.in('.fill > div:first-child > div') ? .12 + .6 * c.i('.fill > div:first-child > div') + .2 * (1 - c.L('.fill > div:first-child > div').v) : c.in('.m') ? .88 + .1 * c.u : read(c)) },
      'clock A': { name: 'Clock · Digits', o: 'Header, then the time grows from its centre outward; week/day cells, the seconds bar and the seconds label follow.', f: c => hd(c) ?? (c.in('.big') ? .1 + .45 * ctr(c, '.big') : c.in('.cells') ? .5 + .2 * c.i('.cells > div') : .65 + .3 * c.u) },
      'clock B': { name: 'Clock · Ring', o: 'The minute ring sweeps clockwise from twelve; the time in the middle resolves as the sweep passes; cities follow on M.', f: c => { if (c.in('svg')) { const l = c.L('.ring'); let a = Math.atan2(l.u - .5, -(l.v - .5)) / (Math.PI * 2); if (a < 0) a += 1; return .05 + .7 * a; } if (c.in('.ring')) return .35 + .4 * ctr(c, '.ring'); return hd(c) ?? (c.in('.ev') ? .55 + .4 * c.i('.ev') : read(c)); } },
      'clock C': { name: 'Clock · World', o: 'Local time first, then one city row at a time, name before time.', f: c => hd(c) ?? (c.in('.big') ? .1 + .25 * c.u : c.in('.ev') ? .35 + .55 * c.i('.ev') + .1 * c.L('.ev').u : .3 + .1 * c.u) },
      'clock D': { name: 'Clock · Words', o: 'The dim letter grid scatters in first, then the lit words land in reading order, so the sentence is the last thing to form.', noise: .1, f: c => c.in('.wc b') ? .55 + .42 * c.i('.wc b') : c.in('.wc') ? .05 + .45 * c.h : hd(c) ?? (.5 + .45 * read(c)) },
      'cal A': { name: 'Calendar · Next', o: 'Header, then the event name types left to right, then its time, then the later events in order.', f: c => hd(c) ?? (c.in('.big') ? .12 + .38 * c.L('.big').u + .05 * c.L('.big').v : c.in('.ev') ? .62 + .33 * c.i('.ev') : .5 + .1 * c.u) },
      'cal B': { name: 'Calendar · Agenda', o: 'Header, then events top to bottom in time order, time before title.', f: c => hd(c) ?? (c.in('.ev') ? .12 + .7 * c.i('.ev') + .15 * c.L('.ev').u : read(c)) },
      'cal C': { name: 'Calendar · Month', o: 'Weekday letters, then dates in date order like a calendar being filled in; today\'s filled cell lands last (fill-to-select).', f: c => hd(c) ?? (c.in('.cal span.t') ? .97 : c.in('.cal span.h') ? .1 + .08 * c.i('.cal span.h') : c.in('.cal span') ? .2 + .68 * c.i('.cal span:not(.h)') : c.in('.ev') ? .9 : c.in('.mcal') ? .55 + .4 * c.v : read(c)) }
    };
    
    function prep(t) {
      var wg = t.wg, base = wg.getBoundingClientRect(), k = base.width / (wg.offsetWidth || 1) || 1;
      t.w = wg.offsetWidth; t.h = wg.offsetHeight;
      var cols = Math.ceil(t.w / CELL), rows = Math.ceil(t.h / CELL), n = cols * rows;
      var owner = new Array(n).fill(wg), ink = new Uint8Array(n), big = new Uint8Array(n), col = new Array(n).fill(null);
      var mark = function (r, el, isInk, color) {
        var x0 = Math.max(0, Math.floor((r.left - base.left) / k / CELL)), x1 = Math.min(cols - 1, Math.floor((r.right - base.left - .01) / k / CELL));
        var y0 = Math.max(0, Math.floor((r.top - base.top) / k / CELL)), y1 = Math.min(rows - 1, Math.floor((r.bottom - base.top - .01) / k / CELL));
        for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) { var i = y * cols + x; owner[i] = el; if (isInk) { ink[i] = 1; col[i] = color; } }
      };
      t.body.querySelectorAll('*').forEach(function (el) {
        var r = el.getBoundingClientRect(); if (!r.width || !r.height) return;
        var cs = getComputedStyle(el), fill = el.tagName === 'rect' ? cs.fill : cs.backgroundColor;
        var shape = (el.tagName === 'rect' || el.tagName === 'I' || el.classList.contains('t') || el.classList.contains('on')) && !transparent(fill) && fill !== 'none';
        mark(r, el, shape, shape ? fill : null);
      });
      var walker = document.createTreeWalker(t.body, NodeFilter.SHOW_TEXT), rg = document.createRange(), tn;
      while ((tn = walker.nextNode())) {
        if (!tn.nodeValue.trim()) continue;
        var el = tn.parentElement, color = getComputedStyle(el).color;
        rg.selectNodeContents(tn);
        Array.prototype.forEach.call(rg.getClientRects(), function (r) { mark({ left: r.left, right: r.right, top: r.top + r.height * .12, bottom: r.bottom - r.height * .12 }, el, true, color); });
      }
      var lists = new Map(), rects = new Map();
      var list = function (sel) { if (!lists.has(sel)) lists.set(sel, Array.prototype.slice.call(t.body.querySelectorAll(sel))); return lists.get(sel); };
      var rectOf = function (el) { if (!rects.has(el)) rects.set(el, el.getBoundingClientRect()); return rects.get(el); };
      var spec = D[t.key] || {}, nz = spec.noise != null ? spec.noise : .18, root = t.body;
      var T = new Float32Array(n), TP = new Float32Array(n), H = new Float32Array(n);
      for (var i = 0; i < n; i++) {
        (function (i) {
          var x = i % cols, y = i / cols | 0, el = owner[i], hh = hash(i + t.w * 7 + t.h);
          var cx = base.left + (x + .5) * CELL * k, cy = base.top + (y + .5) * CELL * k;
          var c = {
            u: (x + .5) / cols, v: (y + .5) / rows, el: el, h: hh,
            in: function (sel) { if (el === wg) return false; var m = el.closest(sel); return !!m && root.contains(m); },
            i: function (sel) { var L = list(sel), m = el.closest(sel), q = L.indexOf(m); return L.length > 1 && q >= 0 ? q / (L.length - 1) : 0; },
            L: function (sel) { var m = el.closest(sel); if (!m) return { u: .5, v: .5 }; var r = rectOf(m); return { u: Math.min(1, Math.max(0, (cx - r.left) / r.width)), v: Math.min(1, Math.max(0, (cy - r.top) / r.height)) }; }
          };
          var o; try { o = spec.f ? spec.f(c) : read(c); } catch (e) { o = read(c); } if (!(o >= 0)) o = read(c);
          T[i] = Math.min(1, Math.max(0, (1 - nz) * Math.min(1, o) + nz * hh));
          TP[i] = .5 * hash(i * 3 + 17) + .5 * (.72 * c.v + .28 * c.u);
          H[i] = hh;
          if (ink[i] && el.closest && el.closest('.big')) big[i] = 1;
        })(i);
      }
      var cv = t.cv, dpr = Math.min(2, devicePixelRatio || 1) * k;
      cv.width = Math.ceil(t.w * dpr); cv.height = Math.ceil(t.h * dpr); cv.style.width = t.w + 'px'; cv.style.height = t.h + 'px';
      var ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      t.m = { cols: cols, rows: rows, n: n, ink: ink, big: big, col: col, T: T, TP: TP, H: H, ctx: ctx };
    }
    var NONE = 'polygon(0 0,0 0,0 0)';
    function runs(m, ok, w) {
      var d = '', all = true, any = false;
      for (var y = 0; y < m.rows; y++) { var x = 0; while (x < m.cols) { if (!ok(y * m.cols + x)) { all = false; x++; continue; } var s0 = x; while (x < m.cols && ok(y * m.cols + x)) x++; any = true; var px = s0 * CELL, pw = Math.min(w, x * CELL) - px; d += 'M' + px + ' ' + y * CELL + 'h' + pw + 'v' + CELL + 'h' + (-pw) + 'z'; } }
      return all ? 'none' : any ? 'path("' + d + '")' : NONE;
    }
    function draw(t, time) {
      var m = t.m, p = t.p, ctx = m.ctx;
      var sOf = function (i) { return (p - .1 - .62 * m.T[i]) / .28; }, spOf = function (i) { return (p - .35 * m.TP[i]) / .25; };
      t.body.style.clipPath = p >= 1 ? '' : p <= 0 ? NONE : runs(m, function (i) { return sOf(i) >= .82; }, t.w);
      if (t.pane) t.pane.style.clipPath = p >= 1 ? 'none' : p <= 0 ? NONE : runs(m, function (i) { return spOf(i) >= .6; }, t.w);
      if (t.onPane) t.onPane(p > 0);
      ctx.clearRect(0, 0, t.w, t.h);
      if (p <= 0 || p >= 1) return;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '500 8.5px "Geist Mono", monospace';
      var f = time / 70 | 0;
      for (var i = 0; i < m.n; i++) {
        var x = (i % m.cols) * CELL + CELL / 2, y = (i / m.cols | 0) * CELL + CELL / 2, s;
        if (m.ink[i]) {
          s = sOf(i);
          if (m.big[i]) {
            var gx = i % m.cols, gy = i / m.cols | 0;
            if (s > 0 && s < .82 && !(gx & 1) && !(gy & 1)) {
              ctx.font = '600 14px "Geist Mono", monospace'; ctx.fillStyle = m.col[i];
              if (s < .25) { ctx.globalAlpha = .35 + s; ctx.fillText(RAMP[s * 12 | 0], x + CELL / 2, y + CELL / 2); }
              else { ctx.globalAlpha = .6 + .4 * s; ctx.fillText(SCR[hash(i * 5 + f) * SCR.length | 0], x + CELL / 2, y + CELL / 2); }
              ctx.font = '500 8.5px "Geist Mono", monospace';
            }
            continue;
          }
          if (s > 0 && s < .82) { ctx.fillStyle = m.col[i]; if (s < .25) { ctx.globalAlpha = .3 + s; ctx.fillText(RAMP[s * 12 | 0], x, y); } else { ctx.globalAlpha = .55 + .45 * s; ctx.fillText(SCR[hash(i * 5 + f) * SCR.length | 0], x, y); } continue; }
          if (s >= .82) continue;
        }
        var sp = spOf(i);
        if (sp > 0 && sp < .6 && m.H[i] < .45) { ctx.globalAlpha = .18 + .3 * sp; ctx.fillStyle = '#a1a1a1'; ctx.fillText(sp < .3 ? '.' : ':', x, y); }
      }
      ctx.globalAlpha = 1;
    }
    // t: { wg, body, cv, key, p }; dir 1 in, -1 out
    function run(t, dir, delay, done) {
      cancelAnimationFrame(t.raf); clearTimeout(t.tm);
      if (RM.matches) { t.p = dir > 0 ? 1 : 0; t.body.style.clipPath = dir > 0 ? '' : NONE; if (t.pane) t.pane.style.clipPath = t.body.style.clipPath || 'none'; t.onPane && t.onPane(dir > 0); done && done(); return; }
      t.tm = setTimeout(function () {
        try { prep(t); } catch (e) { t.p = dir > 0 ? 1 : 0; t.body.style.clipPath = dir > 0 ? '' : NONE; if (t.pane) t.pane.style.clipPath = t.body.style.clipPath || 'none'; t.onPane && t.onPane(dir > 0); done && done(); return; }
        var t0 = null, p0 = t.p, dur = t.dur || DUR;
        var tick = function () {
          var now = performance.now();
          if (t0 === null) t0 = now;
          t.p = Math.min(1, Math.max(0, p0 + dir * (now - t0) / dur));
          draw(t, now);
          if ((dir > 0 && t.p < 1) || (dir < 0 && t.p > 0)) t.raf = requestAnimationFrame(tick); else done && done();
        };
        t.raf = requestAnimationFrame(tick);
      }, delay || 0);
    }
    function stop(t) { cancelAnimationFrame(t.raf); clearTimeout(t.tm); }
    return { run: run, stop: stop, NONE: NONE };
  })();
  function wmode(w) {
    var m = { weather: { A: 'scan', B: 'print' }, todo: { A: 'scan', B: 'print' }, timer: { A: 'burst', B: 'rain' }, day: { A: 'print', B: 'print' }, clock: { A: 'burst', B: 'burst', C: 'scan', D: 'rain' }, cal: { A: 'print', B: 'print', C: 'print' } };
    return (m[w.k] && m[w.k][w.d]) || 'scan';
  }
  function Widget(p) {
    var w = p.w, des = KINDS[w.k].d;
    var wgRef = React.useRef(null), paneRef = React.useRef(null), bodyRef = React.useRef(null), cvRef = React.useRef(null), an = React.useRef({ p: 0 });
    var pn = useState(false), pane = pn[0], setPane = pn[1];
    var want = p.edit || p.show !== false;
    React.useLayoutEffect(function () {
      var t = an.current; t.wg = wgRef.current; t.body = bodyRef.current; t.pane = paneRef.current; t.cv = cvRef.current; t.key = w.k + ' ' + w.d; t.dur = p.dur; t.onPane = setPane;
      if (!t.wg) return;
      // nothing shows before its entrance: a widget waiting for the page's intro is fully cut away
      if (t.p === 0) { t.body.style.clipPath = WD.NONE; if (t.pane) t.pane.style.clipPath = WD.NONE; }
      if (want && t.p < 1) { if (t.p === 0) t.body.style.clipPath = WD.NONE; WD.run(t, 1, t.p === 0 ? (p.i || 0) * 60 : 0); }
      else if (!want && t.p > 0) WD.run(t, -1, (p.i || 0) * 40, function () { if (p.onGone) p.onGone(); });
    }, [want]);
    React.useEffect(function () { var t = an.current; return function () { WD.stop(t); }; }, []);
    // a new design or size starts the entrance again for that widget only
    React.useLayoutEffect(function () { var t = an.current; if (!t.wg || !want) return; t.key = w.k + ' ' + w.d; t.p = 0; t.body.style.clipPath = WD.NONE; if (t.pane) t.pane.style.clipPath = WD.NONE; WD.run(t, 1, 0); }, [w.d, w.z]);
        return h('div', { className: 'wg ' + w.z + ' k-' + w.k + (p.edit ? ' editing' : '') + (p.over ? ' over' : '') + (p.lift ? ' lifted' : '') + (p.show === false && !p.edit ? ' hid' : ''), 'data-object': pane || p.edit ? '' : null, 'data-own-glass': '', ref: wgRef, 'data-id': w.id, 'data-idx': p.i,
      onPointerDown: p.edit ? function (e) { if (e.button || e.target.closest('.wedit')) return; p.grab(e, 'move:' + p.i); } : null },
      h('div', { className: 'wgp', ref: paneRef, 'aria-hidden': true }),
      h('div', { className: 'wgi', ref: bodyRef, dangerouslySetInnerHTML: { __html: widgetHTML(w, p.s, p.now, p.fc, p.ics) } }),
      h('canvas', { className: 'wgfx', ref: cvRef, 'aria-hidden': true }),
      p.adding ? h(CitySearch, { close: p.closeAdd, pick: p.pickCity }) : null,
      p.edit ? h('div', { className: 'wedit' },
        h('button', { type: 'button', className: 'wd-des', title: 'Next design', onClick: p.cycleD }, h('span', null, des.find(function (d) { return d[0] === w.d; })[1]), h('i', null, des.length > 1 ? '\u203a' : '')),
        ['S', 'M', 'L'].map(function (z) { return h('button', { key: z, type: 'button', className: 'wd-z' + (w.z === z ? ' on' : ''), title: 'Size ' + z, onClick: function () { p.setZ(z); } }, z); }),
        h('button', { type: 'button', className: 'wd-x', title: 'Remove', onClick: p.remove }, '\u00d7')) : null);
  }

  // the panel of every widget, to drag onto the page while editing
  function Tray(p) {
    var items = [];
    Object.keys(KINDS).forEach(function (k) { KINDS[k].d.forEach(function (d) { items.push({ k: k, d: d[0], n: KINDS[k].n + ' \u00b7 ' + d[1] }); }); });
    return h('div', { className: 'wtray', 'data-object': '', 'data-own-glass': '' },
      h('div', { className: 'wtray-hd' }, h('b', null, 'Widgets'), h('span', null, 'Drag a widget onto a free square or onto another widget. Click to add at the end.'),
        h('div', { className: 'wtray-act' }, h('button', { type: 'button', className: 'sbtn', onClick: p.cancel }, 'Cancel'), h('button', { type: 'button', className: 'sbtn on', onClick: p.save }, 'Save layout'))),
      h('div', { className: 'wtray-list' }, items.map(function (it) {
        return h('div', { key: it.k + it.d, className: 'wtile', onPointerDown: function (e) { if (e.button) return; p.grab(e, 'new:' + it.k + ':' + it.d, function () { p.add(it.k, it.d); }); } },
          h('div', { className: 'wprev' }, h('div', { className: 'wg S', dangerouslySetInnerHTML: { __html: widgetHTML({ k: it.k, d: it.d, z: 'S' }, p.s, p.now, p.fc, p.ics) } })),
          h('small', null, it.n));
      })));
  }

  function area(s) {
    if (s.valign === 'top') return 'below';
    if (s.valign === 'bottom') return 'above';
    return s.align === 'right' ? 'left' : s.align === 'center' ? 'sides' : 'right';
  }

  function Grid(p) {
    var s = p.s, set = p.set, now = p.now;
    var es = useState(null), draft = es[0], setDraft = es[1], editing = !!draft;
    useEffect(function () { if (!editing) return; function esc(e) { if (e.key === 'Escape') setDraft(null); } addEventListener('keydown', esc); return function () { removeEventListener('keydown', esc); }; }, [editing]);
    var list = draft || s.widgets || [];
    var fc = useForecast(list.some(function (w) { return w.k === 'weather'; }) ? s.city : null);
    var ics = useICS(list.some(function (w) { return w.k === 'cal'; }) ? icsList(s) : null);
    var ad = useState(null), adding = ad[0], setAdding = ad[1];
    var hv = useState(-2), over = hv[0], setOver = hv[1];
    var tick = useState(0), bump = tick[1];
    useEffect(function () { function on() { setDraft((s.widgets || []).slice()); } addEventListener('dg-wedit', on); return function () { removeEventListener('dg-wedit', on); }; }, [s.widgets]);
    useEffect(function () {
      var t = s.wtimer; if (!t || !t.end) return;
      var ms = t.end - Date.now(); if (ms <= 0) { set({ wtimer: Object.assign({}, t, { end: 0, left: 0 }) }); p.done && p.done(); return; }
      var id = setTimeout(function () { bump(Date.now()); }, Math.min(ms, 1000)); return function () { clearTimeout(id); };
    });
    function put(l) { setDraft(l); }
    function drop(data, at) {
      setOver(-2); var l = list.slice();
      if (data.indexOf('move:') === 0) { var i = +data.slice(5); if (i === at) return; var x = l[i]; if (at >= 0) { l[i] = l[at]; l[at] = x; } else { l.splice(i, 1); l.push(x); } }
      else if (data.indexOf('new:') === 0) { var q = data.split(':'), nw = { id: 'w' + Date.now(), k: q[1], d: q[2], z: 'S' }; if (at >= 0) l.splice(at, 0, nw); else l.push(nw); }
      put(l);
    }
    // pointer drag: works with mouse, pen and touch, and never fights the buttons
    var dragRef = React.useRef(null);
    function targetAt(x, y) {
      var els = document.elementsFromPoint(x, y);
      for (var i = 0; i < els.length; i++) { var t = els[i]; if (t.classList && t.classList.contains('wghost')) continue; var c = t.closest && t.closest('[data-idx],[data-slot]'); if (c && c.closest('.wgrid')) return c.hasAttribute('data-idx') ? +c.getAttribute('data-idx') : -1; }
      return -2;
    }
    function grab(e, data, click) {
      var sx = e.clientX, sy = e.clientY, src = e.currentTarget, ghost = null, moved = false;
      function mv(ev) {
        if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 6) return;
        if (!moved) { moved = true; var r = src.getBoundingClientRect(); ghost = src.cloneNode(true); ghost.classList.add('wghost'); ghost.style.width = r.width + 'px'; ghost.style.height = r.height + 'px'; ghost._dx = sx - r.left; ghost._dy = sy - r.top; document.body.appendChild(ghost); if (data.indexOf('move:') === 0) setLift(+data.slice(5)); }
        ghost.style.transform = 'translate(' + (ev.clientX - ghost._dx) + 'px,' + (ev.clientY - ghost._dy) + 'px)';
        setOver(targetAt(ev.clientX, ev.clientY)); dragRef.current = targetAt(ev.clientX, ev.clientY);
      }
      function up(ev) {
        removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
        if (ghost) ghost.remove(); setLift(-1);
        if (!moved) { setOver(-2); click && click(); return; }
        var t = targetAt(ev.clientX, ev.clientY); if (t === -2) { setOver(-2); return; }
        drop(data, t);
      }
      addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    }
    var lf = useState(-1), lift = lf[0], setLift = lf[1];
    var rt = useState(0), bump = rt[1];
    useEffect(function () { var f = function () { bump(function (n) { return n + 1; }); }; addEventListener('resize', f); var t1 = setTimeout(f, 60), t2 = setTimeout(f, 1600), t3 = setTimeout(f, 4000); var ro = window.ResizeObserver && document.querySelector('main.main') ? new ResizeObserver(f) : null; ro && ro.observe(document.querySelector('main.main')); return function () { removeEventListener('resize', f); clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); ro && ro.disconnect(); }; }, []);
    // fit: the grid scales down so every square shows, beside the clock block and above the panel
    // room: everything right of (or left of, or under) the clock block, measured, so the grid never covers it
    var Z = window.DG_Z || 1, vw = innerWidth / Z, vh = innerHeight / Z, aa0 = area(s);
    var hbRef = React.useRef(null), hbAt = React.useRef(-1);
    var hb = hbAt.current === rt[0] && hbRef.current ? hbRef.current : (hbAt.current = rt[0], hbRef.current = (function () { var m = document.querySelector('main.main'); if (!m) return null; var L = 1e9, R = -1e9, T = 1e9, B = -1e9; Array.prototype.forEach.call(m.querySelectorAll('.gone *'), function (g) { if (g.children.length && g.tagName !== 'INPUT' || g.tagName === 'CANVAS') return; var r = g.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.width > innerWidth * 0.9) return; if (g.tagName === 'INPUT') { var sb = g.closest('.search'); if (sb) r = sb.getBoundingClientRect(); } L = Math.min(L, r.left / Z); R = Math.max(R, r.right / Z); T = Math.min(T, r.top / Z); B = Math.max(B, r.bottom / Z); }); return R > L ? { l: L, r: R, t: T, b: B } : null; })());
    var sideRoom = hb ? (aa0 === 'right' ? vw - hb.r - 64 : aa0 === 'left' ? hb.l - 64 : Math.min(hb.l, vw - hb.r) - 48) : vw * 0.5 - 64;
    var aa = (aa0 === 'right' || aa0 === 'left' || aa0 === 'sides') && sideRoom < (aa0 === 'sides' ? 150 : 318) * 0.7 ? 'below' : aa0, trayH = editing ? 250 : 0, wide = aa === 'below' || aa === 'above';
    var gc = wide ? 6 : aa === 'sides' ? 2 : (vw >= 1400 ? 4 : 2), gr = wide ? 2 : 4;
    var cellsUsed = list.reduce(function (n, w) { return n + ({ S: 1, M: 2, L: 4 }[w.z] || 1); }, 0), rowsUsed = wide ? gr : Math.max(1, Math.ceil(cellsUsed / gc) + (list.some(function (w) { return w.z === 'L'; }) && gc === 2 ? 0 : 0));
    var needW = gc * 150 + (gc - 1) * 18, needH = Math.max(gr, rowsUsed) * 150 + (Math.max(gr, rowsUsed) - 1) * 18;
    var roomW = wide ? vw - 64 : sideRoom, topEl = document.querySelector('.top'), topB = topEl ? topEl.getBoundingClientRect().bottom / Z : 60,
      roomH = wide ? (hb ? (aa === 'below' ? vh - hb.b - 110 : hb.t - Math.max(110, topB + 24)) : vh * 0.42) - trayH * 0.5 : vh - 2 * Math.max(75, topB + 16) - trayH;
    var FLOOR = Math.min(1, Math.max(0.72, 0.72 / Z)), fit0 = Math.min(1, roomW / needW, roomH / needH), fit = Math.max(FLOOR, fit0);
    var capRows = wide ? gr : Math.max(1, Math.floor((roomH / fit + 18) / 168)), cap = gc * (aa === 'sides' ? 2 : 1) * capRows;
    function act(e) {
      if (editing) return;
      var el = e.target.closest('[data-act]'); if (!el) return; var a = el.getAttribute('data-act');
      var todos = (s.todos || []).slice(), t = Object.assign({}, DEF.wtimer, s.wtimer);
      if (a === 'city-add') { var wg = el.closest('.wg'); setAdding(wg && wg.getAttribute('data-id')); }
      else if (a.indexOf('city-del:') === 0) { var tz = a.slice(9); set({ cities: String(s.cities || '').split('\n').filter(function (l) { return l.split(',').slice(1).join(',').trim() !== tz; }).join('\n') }); }
      else if (a.indexOf('todo-del:') === 0) { e.stopPropagation(); todos.splice(+a.slice(9), 1); set({ todos: todos }); }
      else if (a.indexOf('todo:') === 0) { var i = +a.slice(5); todos[i] = Object.assign({}, todos[i], { d: !todos[i].d }); set({ todos: todos }); }
      else if (a === 't:go') set({ wtimer: t.end ? Object.assign(t, { left: t.end - Date.now(), end: 0 }) : Object.assign(t, { end: Date.now() + (t.left || t.min * 60000), left: 0 }) });
      else if (a === 't:25' || a === 't:50') set({ wtimer: { min: +a.slice(2), end: 0, left: 0 } });
      else if (a === 't:reset') set({ wtimer: { min: t.min, end: 0, left: 0 } });
    }
    function key(e) {
      if (e.target.getAttribute && e.target.getAttribute('data-act') === 'todo-add') {
        e.stopPropagation();
        if (e.key === 'Enter' && e.target.value.trim()) { set({ todos: (s.todos || []).concat([{ t: e.target.value.trim(), d: false }]) }); e.target.value = ''; setTimeout(function () { document.querySelectorAll('.wg ul.td').forEach(function (u) { u.scrollTop = u.scrollHeight; var i = u.querySelector('.tadd'); i && i.focus(); }); }, 30); }
      }
    }
    if (!editing && (!s.widgetsOn || !list.length)) return null;
    var a = aa, face = s.widgetFace === 'main' || !s.widgetFace ? s.clock : s.widgetFace;
    var ZS = ['S', 'M', 'L'];
    function item(w, i) {
      return h(Widget, { key: w.id, show: p.show, dur: p.dur, w: w, i: i, s: s, now: now, fc: fc, ics: ics, edit: editing, over: over === i, lift: lift === i, grab: grab,
        adding: adding === w.id, closeAdd: function () { setAdding(null); },
        pickCity: function (z) { set({ cities: (String(s.cities || '').trim() ? String(s.cities).trim() + '\n' : '') + z.n + ', ' + z.tz }); setAdding(null); },
        cycleD: function () { var ds = KINDS[w.k].d.map(function (d) { return d[0]; }), l = list.slice(); l[i] = Object.assign({}, w, { d: ds[(ds.indexOf(w.d) + 1) % ds.length] }); put(l); },
        setZ: function (z) { var l = list.slice(); l[i] = Object.assign({}, w, { z: z }); put(l); },
        remove: function () { put(list.filter(function (_, j) { return j !== i; })); } });
    }
    var cols = function (sub) { return h('div', { className: 'wcol', style: { '--cols': gc } }, sub.map(function (x) { return item(x[0], x[1]); }), editing ? slots(sub) : null); };
    function slots(sub) {
      var used = sub.reduce(function (n, x) { return n + ({ S: 1, M: 2, L: 4 }[x[0].z] || 1); }, 0), out = [];
      for (var k = used; k < gc * gr; k++) out.push(h('div', { key: 'slot' + k, 'data-slot': '', className: 'wslot' + (over === -1 ? ' over' : '') }));
      return out;
    }
    var idx = list.map(function (w, i) { return [w, i]; }), usedC = 0, hidden = 0;
    if (!editing) idx = idx.filter(function (x) { var c = { S: 1, M: 2, L: 4 }[x[0].z] || 1; if (usedC + c > cap) { hidden++; return false; } usedC += c; return true; });
    var body = a === 'sides' ? [cols(idx.filter(function (x) { return x[1] % 2 === 0; })), cols(idx.filter(function (x) { return x[1] % 2 === 1; }))] : [cols(idx)];
    return h(React.Fragment, null,
      h('div', { className: 'wgrid at-' + a + (editing ? ' is-edit' : ''), style: Object.assign({ zoom: fit }, editing ? (wide ? (a === 'below' ? { bottom: 270 / fit + 'px' } : { top: 84 / fit + 'px' }) : { top: ((vh - trayH) / 2 + 30) / fit + 'px' }) : null, p.faceStyle ? p.faceStyle(face) : null), onClick: act, onKeyDown: key }, body.map(function (b, i) { return h(React.Fragment, { key: i }, b); }), hidden ? h('div', { className: 'wmore', 'aria-live': 'polite' }, hidden + (hidden === 1 ? ' widget needs' : ' widgets need') + ' a larger window') : null),
      editing ? h('div', { className: 'wgrid-tray', style: p.faceStyle ? p.faceStyle(face) : null }, h(Tray, { s: s, now: now, fc: fc, ics: ics, grab: grab,
        add: function (k, d) { put(list.concat([{ id: 'w' + Date.now(), k: k, d: d, z: 'S' }])); },
        cancel: function () { setDraft(null); }, save: function () { set({ widgets: list, widgetsOn: true }); setDraft(null); p.toast && p.toast('Layout saved'); } })) : null);
  }

  // ---- settings tab ------------------------------------------------------------------
  function SettingsTab(p) {
    var s = p.s, set = p.set, row = p.row, group = p.group, cals = icsList(s);
    var u = useState(''), url = u[0], setUrl = u[1];
    function connect() {
      var v = url.trim(); if (!v) return;
      if (!/^https:\/\/calendar\.google\.com\/calendar\/ical\//.test(v)) { p.toast('Paste the secret address in iCal format from Google Calendar'); return; }
      if (cals.indexOf(v) >= 0) { p.toast('That calendar is already added'); return; }
      var ok = function () { set({ icsUrls: cals.concat([v]), icsUrl: '' }); setUrl(''); p.toast('Calendar added'); };
      if (typeof chrome !== 'undefined' && chrome.permissions) chrome.permissions.request({ origins: ['https://calendar.google.com/*'] }).then(function (g) { g ? ok() : p.toast('Chrome did not allow it'); }, function () { p.toast('Chrome did not allow it'); }); else ok();
    }
    function calName(v) { var m = /ical\/([^/]+)\//.exec(v); return m ? decodeURIComponent(m[1]) : v; }
    return [
      group('Widgets', [
        row('Show widgets', null, p.tog('widgetsOn', 'Widgets')),
        row('Layout', (s.widgets || []).length + ' on the page. Drag them around, add, resize', h('button', { type: 'button', className: 'sbtn', onClick: function () { p.close(); setTimeout(function () { dispatchEvent(new Event('dg-wedit')); }, 50); } }, 'Edit layout')),
        row('Big type', null, p.pickFace('widgetFace')),
        p.meter ? row('Big type weight', null, p.meter('widgetWeight', 0, 900, 50, function (v) { return v ? String(v) : 'Auto'; }, 'Big type weight')) : null,
        row('Hours', null, p.opt('widgetHours', [['follow', 'Follow'], ['12', '12 h'], ['24', '24 h']])),
        row('Week starts', null, p.opt('weekStart', [['mon', 'Mon'], ['sun', 'Sun'], ['sat', 'Sat']]))
      ]),
      group('Google Calendars', cals.map(function (v, i) {
        return row(calName(v), 'Events refresh every 15 minutes', h('button', { type: 'button', className: 'sbtn', onClick: function () { set({ icsUrls: cals.filter(function (_, j) { return j !== i; }), icsUrl: '' }); } }, 'Remove'));
      }).concat([row(cals.length ? 'Add another calendar' : 'Add a calendar', 'In Google Calendar: Settings, the calendar, Integrate calendar, Secret address in iCal format', h('div', { className: 'row' },
          h('input', { className: 'tin', value: url, placeholder: 'https://calendar.google.com/calendar/ical/...', onChange: function (e) { setUrl(e.target.value); }, onKeyDown: function (e) { if (e.key === 'Enter') connect(); } }),
          h('button', { type: 'button', className: 'sbtn', onClick: connect }, 'Add')), true)]))
    ];
  }

  window.DGWidgets = { widgetHTML: widgetHTML, DEF: DEF, Grid: Grid, SettingsTab: SettingsTab, KINDS: KINDS };
})();
