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
    widgetsOn: true, widgetFace: 'main', weekStart: 'mon', widgetHours: 'follow', icsUrl: '',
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
  function useICS(url) {
    var st = useState(null), ev = st[0], set = st[1];
    useEffect(function () {
      if (!url) { set(null); return; }
      var load = function () { fetch(url).then(function (r) { return r.text(); }).then(function (t) { set(parseICS(t)); }).catch(function () { set([]); }); };
      load(); var id = setInterval(load, 15 * 60000); return function () { clearInterval(id); };
    }, [url]);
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
    if (!s.city) return '<div class="hd"><span>weather</span></div><div class="fill"><div class="m">Set a city in Settings, Date and weather.</div></div>';
    if (!w) return '<div class="hd"><span>' + city + '</span></div><div class="fill"><div class="m">loading</div></div>';
    if (w.error) return '<div class="hd"><span>' + city + '</span></div><div class="fill"><div class="m">weather unavailable</div></div>';
    var cur = w.current, word = WMO[cur.weather_code] || '', D = w.daily;
    if (c.d === 'B') {
      var wk = D.time.slice(1, 8).map(function (t, i) { var d = new Date(t + 'T12:00'); return [DN[d.getDay()], D.temperature_2m_max[i + 1], D.temperature_2m_min[i + 1], WMO[D.weather_code[i + 1]] || '']; });
      if (z === 'S') return '<div class="hd"><span>week</span><span>' + city + '</span></div><div class="fill"><div class="cells v" style="grid-auto-rows:1fr;flex:1">' + wk.slice(0, 4).map(function (d) { return '<div><span class="mi">' + d[0] + '</span><span class="m">' + T(s, d[1]) + '/' + T(s, d[2]) + '</span></div>'; }).join('') + '</div></div>';
      if (z === 'M') return '<div class="hd"><span>next 7 days</span><span>' + city + '</span></div><div class="fill"><div class="cells">' + wk.map(function (d) { return '<div><b>' + T(s, d[1]) + '</b>' + T(s, d[2]) + '<br>' + d[0] + '</div>'; }).join('') + '</div></div>';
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
    var N = { S: 3, M: 3, L: 7 }[z], list = (s.todos || []).slice(0, N), left = (s.todos || []).filter(function (t) { return !t.d; }).length;
    var add = '<input class="tadd" data-act="todo-add" placeholder="' + (c.d === 'B' ? '$ add' : '+ add') + '" maxlength="80">';
    if (c.d === 'B') return '<div class="hd"><span>todo</span><span>' + left + ' left</span></div><div class="term">' + list.map(function (t, i) { return '<div data-act="todo:' + i + '">' + (t.d ? '[x]' : '[ ]') + ' <b>' + esc(t.t) + '</b></div>'; }).join('') + '<div style="margin-top:auto">' + add + '</div></div>';
    return '<div class="hd"><span>to-do</span><span>' + left + ' left</span></div><ul class="td">' + list.map(function (t, i) { return '<li data-act="todo:' + i + '" class="' + (t.d ? 'd' : '') + '"><i>' + (t.d ? '×' : '') + '</i><span>' + esc(t.t) + '</span><em data-act="todo-del:' + i + '">−</em></li>'; }).join('') + '<li class="add">' + add + '</li></ul>';
  };
  function timerLeft(t, now) { return t.end ? Math.max(0, t.end - now) : (t.left || t.min * 60000); }
  function mmss(ms) { var x = Math.ceil(ms / 1000); return pad(Math.floor(x / 60)) + ':' + pad(x % 60); }
  R.timer = function (s, z, c) {
    var t = s.wtimer || DEF.wtimer, left = timerLeft(t, +c.now), run = !!t.end, state = run ? 'running' : t.left ? 'paused' : 'ready';
    var tb = '<div class="tb"><span data-act="t:go" class="on">' + (run ? 'Pause' : 'Start') + '</span><span data-act="t:25"' + (t.min === 25 ? ' class="sel"' : '') + '>25</span><span data-act="t:50"' + (t.min === 50 ? ' class="sel"' : '') + '>50</span>' + (z !== 'S' ? '<span data-act="t:reset">Reset</span>' : '') + '</div>';
    if (c.d === 'B') {
      var n = t.min === 50 ? 50 : 25, cols = z === 'S' ? 5 : z === 'M' ? (n === 50 ? 25 : 13) : (n === 50 ? 10 : 5), rows = Math.ceil(n / cols), full = Math.ceil(left / (t.min * 60000) * n);
      var cells = ''; for (var i = 0; i < rows * cols; i++) cells += '<i class="' + (i < full ? 'f' : '') + (run && i === full - 1 ? ' n' : '') + '"' + (i >= n ? ' style="visibility:hidden"' : '') + '></i>';
      return '<div class="hd"><span>' + (z === 'S' ? 'focus' : 'focus · ' + t.min + ' min') + '</span><span class="mi">' + mmss(left) + '</span></div><div class="fill" style="justify-content:stretch;gap:8px"><div class="dots sand" data-act="t:go" style="flex:1;grid-template-columns:repeat(' + cols + ',1fr);grid-template-rows:repeat(' + rows + ',1fr);gap:' + (z === 'L' ? 6 : 3) + 'px">' + cells + '</div>' + (z !== 'S' ? tb : '') + '</div>';
    }
    var ends = run ? 'ends ' + hm(s, new Date(t.end)) : t.min + ' min';
    return '<div class="hd"><span>focus</span><span>' + state + '</span></div><div class="big wf" style="font-size:' + (z === 'L' ? 110 : z === 'M' ? 64 : 42) + 'px">' + mmss(left) + '</div><div class="fill">' + (z === 'L' ? '<div class="m" style="margin-bottom:8px">' + ends + '</div>' : '') + tb + '</div>';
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
    return '<div class="hd"><span>' + y + '</span><span>day ' + doy + ' of ' + len + '</span></div><div class="fill"><div class="big wf" style="margin-bottom:4px">' + ypct + '%</div><div class="m" style="margin-bottom:8px">' + (len - doy) + ' days left · each dot a day</div><div class="dots" style="grid-template-columns:repeat(28,1fr);gap:2px">' + yd + '</div></div>';
  };
  function offset(tz, now) { var d = tzDate(tz, now); if (!d) return '?'; var m = Math.round((d - now) / 60000), sg = m < 0 ? '−' : '+'; m = Math.abs(m); return sg + Math.floor(m / 60) + ':' + pad(m % 60); }
  function cityRows(s, now, n) {
    var cs = cities(s), add = '';
    for (var a = cs.length; a < n; a++) add += '<div class="ev city addc" data-act="city-add"><span class="cn"><span class="m">+ add city</span></span></div>';
    return cs.slice(0, n).map(function (ct) { var d = tzDate(ct.tz, now); if (!d) return ''; var dd = d.getDate() !== now.getDate() ? ' · ' + DN[d.getDay()] : '';
      return '<div class="ev city"><span class="cn"><span class="m">' + esc(ct.n.toLowerCase()) + '</span><span class="m off">' + offset(ct.tz, now) + dd + '</span></span><span class="ct">' + hm(s, d) + '</span><em class="cx" data-act="city-del:' + esc(ct.tz) + '">×</em></div>'; }).join('') + add;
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
    var pad2 = 2, k = 15, st = (W - 2 * pad2) / k, pos = [], o;
    for (o = 0; o < k; o++) pos.push([pad2 + o * st, pad2]); for (o = 0; o < k; o++) pos.push([W - pad2 - st, pad2 + o * st]);
    for (o = 0; o < k; o++) pos.push([W - pad2 - st - o * st, W - pad2 - st]); for (o = 0; o < k; o++) pos.push([pad2, W - pad2 - st - o * st]);
    pos = pos.slice(7).concat(pos.slice(0, 7));
    return '<svg viewBox="0 0 ' + W + ' ' + W + '">' + pos.map(function (p, i) { return '<rect x="' + (p[0] + 1) + '" y="' + (p[1] + 1) + '" width="' + (st - 2) + '" height="' + (st - 2) + '" fill="' + (i < f ? 'var(--ink)' : 'var(--l2)') + '"/>'; }).join('') + '</svg>';
  }
  R.clock = function (s, z, c) {
    var now = c.now, here = s.city ? esc(s.city.name.split(',')[0].toLowerCase()) : 'local', date = DN[now.getDay()] + ' ' + now.getDate() + ' ' + MN[now.getMonth()].slice(0, 3);
    if (c.d === 'B') {
      var W = z === 'L' ? 282 : 120, ring = '<div class="ring" style="width:' + W + 'px;height:' + W + 'px">' + ringSVG(W, now.getMinutes()) + '<div style="text-align:center;position:relative"><div class="big wf" style="font-size:' + (z === 'L' ? 64 : 28) + 'px">' + hm(s, now) + '</div><div class="m">' + (z === 'L' ? date : DN[now.getDay()] + ' ' + now.getDate()) + '</div></div></div>';
      return z === 'M' ? '<div style="display:flex;gap:14px;flex:1;align-items:center">' + ring + '<div style="flex:1;display:flex;flex-direction:column"><div class="hd"><span>' + here + '</span></div>' + cityRows(s, now, 3) + '</div></div>' : '<div style="flex:1;display:grid;place-items:center">' + ring + '</div>';
    }
    if (c.d === 'C') {
      if (z === 'M') return '<div style="display:flex;gap:14px;flex:1"><div style="display:flex;flex-direction:column;justify-content:space-between"><div class="hd"><span>' + here + '</span></div><div class="big wf" style="font-size:48px">' + hm(s, now) + '</div><div class="m">' + date + '</div></div><div style="flex:1;display:flex;flex-direction:column;justify-content:center">' + cityRows(s, now, 3) + '</div></div>';
      return '<div class="hd"><span>' + (z === 'S' ? here + ' ' + hm(s, now) : 'world') + '</span><span>' + (z === 'L' ? date : '') + '</span></div>' + (z === 'L' ? '<div class="big wf" style="font-size:56px">' + hm(s, now) + ap(s, now) + '</div>' : '') + '<div class="fill">' + cityRows(s, now, z === 'S' ? 2 : 5) + '</div>';
    }
    if (c.d === 'D') {
      var wd = words(now), lit = function (i) { return wd.on.some(function (r) { return i >= r[0] && i < r[1]; }); };
      var grid = '<div class="wc"' + (z === 'M' ? ' style="width:120px;flex:none"' : '') + '>' + WG.split('').map(function (ch, i) { return lit(i) ? '<b>' + ch + '</b>' : '<span>' + ch + '</span>'; }).join('') + '</div>';
      if (z === 'M') return '<div style="display:flex;gap:18px;flex:1">' + grid + '<div style="flex:1;display:flex;flex-direction:column;justify-content:space-between"><div class="hd"><span>' + here + '</span><span>' + DN[now.getDay()] + ' ' + now.getDate() + '</span></div><div class="wf" style="font-size:22px;line-height:1.15">' + wd.txt.replace(/^it is /, '') + '</div><div class="m">' + hm(s, now) + '</div></div></div>';
      return grid + (z === 'L' ? '<div class="m" style="margin-top:6px;display:flex;justify-content:space-between"><span>' + wd.txt + '</span><span>' + hm(s, now) + '</span></div>' : '');
    }
    var sec = now.getSeconds();
    return '<div class="hd"><span>' + here + '</span><span>' + date + '</span></div><div class="big wf tab" style="font-size:' + (z === 'L' ? 104 : z === 'M' ? 60 : 42) + 'px">' + hm(s, now) + ap(s, now) + '</div><div class="fill">' +
      (z === 'L' ? '<div class="cells" style="margin-bottom:12px"><div><b>' + Math.ceil(((now - new Date(now.getFullYear(), 0, 1)) / 864e5 + new Date(now.getFullYear(), 0, 1).getDay() + 1) / 7) + '</b>week</div><div><b>' + (Math.floor((now - new Date(now.getFullYear(), 0, 1)) / 864e5) + 1) + '</b>day</div><div><b>' + now.getDate() + '</b>' + MN[now.getMonth()].slice(0, 3) + '</div></div>' : '') +
      '<div class="bar" style="flex:none"><i style="left:0;width:' + (sec / 60 * 100) + '%"></i></div><div class="m" style="margin-top:4px;display:flex;justify-content:space-between"><span>:' + pad(sec) + '</span><span>' + (z === 'S' ? '' : 'seconds') + '</span></div></div>';
  };
  function evRow(s, e, now, showDay, tight) {
    var day = e.at.toDateString() === now.toDateString() ? 'today' : DN[e.at.getDay()];
    return '<div class="ev" style="gap:' + (tight ? 6 : 10) + 'px">' + (showDay !== false ? '<span class="m" style="width:' + (tight ? 30 : 38) + 'px">' + (showDay === '' ? '' : day) + '</span>' : '') + '<span class="m" style="width:' + (tight ? 34 : 42) + 'px">' + hm(s, e.at) + '</span><span class="et">' + esc(e.t) + '</span></div>';
  }
  R.cal = function (s, z, c) {
    var now = c.now, ev = events(s, now, c.ics), empty = '<div class="fill"><div class="m">' + (s.icsUrl ? 'no events ahead' : 'Connect Google Calendar in Settings, Widgets.') + '</div></div>';
    if (c.d === 'A') {
      var nx = ev[0]; if (!nx) return '<div class="hd"><span>next</span></div>' + empty;
      var mins = Math.round((nx.at - now) / 60000), inn = mins <= 0 ? 'now' : mins < 60 ? 'in ' + mins + ' min' : mins < 1440 ? 'in ' + Math.round(mins / 60) + ' h' : DN[nx.at.getDay()];
      return '<div class="hd"><span>next</span><span>' + inn + '</span></div><div class="big wf" style="font-size:' + (z === 'S' ? 22 : z === 'M' ? 32 : 44) + 'px;line-height:1.05">' + esc(nx.t) + '</div><div class="m" style="white-space:nowrap">' + hm(s, nx.at) + ' · ' + DN[nx.at.getDay()] + ' ' + nx.at.getDate() + '</div><div class="fill">' + ev.slice(1, z === 'L' ? 7 : 2).map(function (e) { return evRow(s, e, now, false); }).join('') + '</div>';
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
    if (z === 'M') return '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;flex:1"><div style="display:flex;flex-direction:column;gap:6px"><div class="hd"><span>' + MN[mo] + '</span></div>' + g + '</div><div style="display:flex;flex-direction:column"><div class="hd"><span>next</span></div>' + (ev.length ? ev.slice(0, 3).map(function (e) { return evRow(s, e, now, true, true); }).join('') : '<div class="m" style="margin-top:6px">no events</div>') + '</div></div>';
    return '<div class="hd"><span>' + MN[mo] + ' ' + y + '</span><span>' + (z === 'L' && ev.length ? ev.length + ' events' : '') + '</span></div>' + g + (z === 'L' && ev[0] ? evRow(s, ev[0], now, true) : '');
  };

  // ---- one widget --------------------------------------------------------------------
  function withHours(s) { return s.widgetHours === '12' ? Object.assign({}, s, { hours: '12 h' }) : s.widgetHours === '24' ? Object.assign({}, s, { hours: '24 h' }) : s; }
  function widgetHTML(w, s, now, fc, ics) {
    try { return R[w.k](withHours(s), w.z, { d: w.d, now: now, fc: fc, ics: ics }); } catch (e) { return '<div class="m">' + esc(KINDS[w.k] ? KINDS[w.k].n : w.k) + ' could not draw</div>'; }
  }
  function Widget(p) {
    var w = p.w;
    return h('div', { className: 'wg ' + w.z + ' k-' + w.k + (p.edit ? ' editing' : '') + (p.over ? ' over' : ''), 'data-object': '', 'data-id': w.id, draggable: !!p.edit,
      onDragStart: p.edit ? function (e) { e.dataTransfer.setData('text/plain', 'move:' + p.i); e.dataTransfer.effectAllowed = 'move'; } : null,
      onDragOver: p.edit ? function (e) { e.preventDefault(); p.hover(p.i); } : null,
      onDrop: p.edit ? function (e) { e.preventDefault(); p.drop(e.dataTransfer.getData('text/plain'), p.i); } : null },
      h('div', { className: 'wgi', dangerouslySetInnerHTML: { __html: widgetHTML(w, p.s, p.now, p.fc, p.ics) } }),
      p.adding ? h(CitySearch, { close: p.closeAdd, pick: p.pickCity }) : null,
      p.edit ? h('div', { className: 'wedit' },
        h('button', { type: 'button', title: 'Design', onClick: p.cycleD }, KINDS[w.k].d.find(function (d) { return d[0] === w.d; })[1]),
        h('button', { type: 'button', title: 'Size', onClick: p.cycleZ }, w.z),
        h('button', { type: 'button', title: 'Remove', onClick: p.remove }, '\u00d7')) : null);
  }

  // the panel of every widget, to drag onto the page while editing
  function Tray(p) {
    var items = [];
    Object.keys(KINDS).forEach(function (k) { KINDS[k].d.forEach(function (d) { items.push({ k: k, d: d[0], n: KINDS[k].n + ' \u00b7 ' + d[1] }); }); });
    return h('div', { className: 'wtray', 'data-object': '', 'data-own-glass': '' },
      h('div', { className: 'wtray-hd' }, h('b', null, 'Widgets'), h('span', null, 'Drag onto the page, or click to add. Click a widget\'s size to change it.'),
        h('div', { className: 'wtray-act' }, h('button', { type: 'button', className: 'sbtn', onClick: p.cancel }, 'Cancel'), h('button', { type: 'button', className: 'sbtn on', onClick: p.save }, 'Save layout'))),
      h('div', { className: 'wtray-list' }, items.map(function (it) {
        return h('div', { key: it.k + it.d, className: 'wtile', draggable: true, onDragStart: function (e) { e.dataTransfer.setData('text/plain', 'new:' + it.k + ':' + it.d); }, onClick: function () { p.add(it.k, it.d); } },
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
    var list = draft || s.widgets || [];
    var fc = useForecast(list.some(function (w) { return w.k === 'weather'; }) ? s.city : null);
    var ics = useICS(list.some(function (w) { return w.k === 'cal'; }) ? s.icsUrl : null);
    var ad = useState(null), adding = ad[0], setAdding = ad[1];
    var hv = useState(-1), over = hv[0], setOver = hv[1];
    var tick = useState(0), bump = tick[1];
    useEffect(function () { function on() { setDraft((s.widgets || []).slice()); } addEventListener('dg-wedit', on); return function () { removeEventListener('dg-wedit', on); }; }, [s.widgets]);
    useEffect(function () {
      var t = s.wtimer; if (!t || !t.end) return;
      var ms = t.end - Date.now(); if (ms <= 0) { set({ wtimer: Object.assign({}, t, { end: 0, left: 0 }) }); p.done && p.done(); return; }
      var id = setTimeout(function () { bump(Date.now()); }, Math.min(ms, 1000)); return function () { clearTimeout(id); };
    });
    if (!editing && (!s.widgetsOn || !list.length)) return null;
    function put(l) { setDraft(l); }
    function drop(data, at) {
      setOver(-1); var l = list.slice();
      if (data.indexOf('move:') === 0) { var i = +data.slice(5); if (i === at) return; var x = l.splice(i, 1)[0]; l.splice(at < 0 ? l.length : at, 0, x); }
      else if (data.indexOf('new:') === 0) { var q = data.split(':'); l.splice(at < 0 ? l.length : at, 0, { id: 'w' + Date.now(), k: q[1], d: q[2], z: 'S' }); }
      put(l);
    }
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
        if (e.key === 'Enter' && e.target.value.trim()) { set({ todos: (s.todos || []).concat([{ t: e.target.value.trim(), d: false }]) }); e.target.value = ''; }
      }
    }
    var a = area(s), face = s.widgetFace === 'main' || !s.widgetFace ? s.clock : s.widgetFace;
    var ZS = ['S', 'M', 'L'];
    function item(w, i) {
      return h(Widget, { key: w.id, w: w, i: i, s: s, now: now, fc: fc, ics: ics, edit: editing, over: over === i,
        hover: setOver, drop: drop,
        adding: adding === w.id, closeAdd: function () { setAdding(null); },
        pickCity: function (z) { set({ cities: (String(s.cities || '').trim() ? String(s.cities).trim() + '\n' : '') + z.n + ', ' + z.tz }); setAdding(null); },
        cycleD: function () { var ds = KINDS[w.k].d.map(function (d) { return d[0]; }), l = list.slice(); l[i] = Object.assign({}, w, { d: ds[(ds.indexOf(w.d) + 1) % ds.length] }); put(l); },
        cycleZ: function () { var l = list.slice(); l[i] = Object.assign({}, w, { z: ZS[(ZS.indexOf(w.z) + 1) % 3] }); put(l); },
        remove: function () { put(list.filter(function (_, j) { return j !== i; })); } });
    }
    var cols = function (sub) { return h('div', { className: 'wcol', onDragOver: editing ? function (e) { e.preventDefault(); } : null, onDrop: editing ? function (e) { if (e.target.closest('.wg')) return; e.preventDefault(); drop(e.dataTransfer.getData('text/plain'), -1); } : null },
      sub.map(function (x) { return item(x[0], x[1]); }), editing ? slots(sub) : null); };
    function slots(sub) {
      var wide = a === 'below' || a === 'above', c = wide ? 6 : a === 'sides' || innerWidth <= 1400 ? 2 : 4, r = wide ? 2 : 4;
      var used = sub.reduce(function (n, x) { return n + ({ S: 1, M: 2, L: 4 }[x[0].z] || 1); }, 0), out = [];
      for (var k = used; k < c * r; k++) out.push(h('div', { key: 'slot' + k, className: 'wslot', onDragOver: function (e) { e.preventDefault(); e.currentTarget.classList.add('over'); }, onDragLeave: function (e) { e.currentTarget.classList.remove('over'); }, onDrop: function (e) { e.preventDefault(); e.stopPropagation(); drop(e.dataTransfer.getData('text/plain'), -1); } }));
      return out;
    }
    var idx = list.map(function (w, i) { return [w, i]; });
    var body = a === 'sides' ? [cols(idx.filter(function (x) { return x[1] % 2 === 0; })), cols(idx.filter(function (x) { return x[1] % 2 === 1; }))] : [cols(idx)];
    return h(React.Fragment, null,
      h('div', { className: 'wgrid at-' + a + (editing ? ' is-edit' : ''), style: p.faceStyle ? p.faceStyle(face) : null, onClick: act, onKeyDown: key }, body.map(function (b, i) { return h(React.Fragment, { key: i }, b); })),
      editing ? h('div', { className: 'wgrid-tray', style: p.faceStyle ? p.faceStyle(face) : null }, h(Tray, { s: s, now: now, fc: fc, ics: ics,
        add: function (k, d) { put(list.concat([{ id: 'w' + Date.now(), k: k, d: d, z: 'S' }])); },
        cancel: function () { setDraft(null); }, save: function () { set({ widgets: list, widgetsOn: true }); setDraft(null); p.toast && p.toast('Layout saved'); } })) : null);
  }

  // ---- settings tab ------------------------------------------------------------------
  function SettingsTab(p) {
    var s = p.s, set = p.set, row = p.row, group = p.group;
    var u = useState(s.icsUrl || ''), url = u[0], setUrl = u[1];
    function connect() {
      var v = url.trim(); if (!v) { set({ icsUrl: '' }); return; }
      if (!/^https:\/\/calendar\.google\.com\/calendar\/ical\//.test(v)) { p.toast('Paste the secret address in iCal format from Google Calendar'); return; }
      var ok = function () { set({ icsUrl: v }); p.toast('Google Calendar connected'); };
      if (typeof chrome !== 'undefined' && chrome.permissions) chrome.permissions.request({ origins: ['https://calendar.google.com/*'] }).then(function (g) { g ? ok() : p.toast('Chrome did not allow it'); }, function () { p.toast('Chrome did not allow it'); }); else ok();
    }
    return [
      group('Widgets', [
        row('Show widgets', 'They fill the space the clock and search leave free', p.tog('widgetsOn', 'Widgets')),
        row('Layout', (s.widgets || []).length + ' on the page. Drag them around, add, resize', h('button', { type: 'button', className: 'sbtn', onClick: function () { p.close(); setTimeout(function () { dispatchEvent(new Event('dg-wedit')); }, 50); } }, 'Edit layout')),
        row('Big type', 'Numbers and titles. Labels stay mono', p.pickFace('widgetFace')),
        row('Hours', null, p.opt('widgetHours', [['follow', 'Follow'], ['12', '12 h'], ['24', '24 h']])),
        row('Week starts', 'Calendar month grid', p.opt('weekStart', [['mon', 'Mon'], ['sun', 'Sun'], ['sat', 'Sat']]))
      ]),
      group('Google Calendar', [
        row('Calendar address', s.icsUrl ? 'Connected. Events refresh every 15 minutes' : 'In Google Calendar: Settings, your calendar, Integrate calendar, Secret address in iCal format. Paste it here', h('div', { className: 'row' },
          h('input', { className: 'tin', value: url, placeholder: 'https://calendar.google.com/calendar/ical/...', onChange: function (e) { setUrl(e.target.value); }, onKeyDown: function (e) { if (e.key === 'Enter') connect(); } }),
          h('button', { type: 'button', className: 'sbtn', onClick: connect }, s.icsUrl && url === s.icsUrl ? 'Connected' : 'Connect')), true)
      ])
    ];
  }

  window.DGWidgets = { DEF: DEF, Grid: Grid, SettingsTab: SettingsTab, KINDS: KINDS };
})();
