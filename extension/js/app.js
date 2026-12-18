/* Dithergrain Tab: the new tab page. Built from Dithergrain parts (window.Dithergrain). */
(function () {
  'use strict';

  // 3.1: the sheet opens on the side where it covers the fewest widgets, then the least of the clock/search block
  var _side = { open: false, v: 'right' };
  function sheetSide(open, s) {
    if (!open) { _side.open = false; return _side.v; }
    if (_side.open) return _side.v;
    _side.open = true;
    var W = innerWidth, pw = 444 * (window.DG_Z || 1);
    function cover(sel, x0, x1) { var a = 0; document.querySelectorAll(sel).forEach(function (el) { var r = el.getBoundingClientRect(); if (!r.width) return; a += Math.max(0, Math.min(r.right, x1) - Math.max(r.left, x0)) * r.height; }); return a; }
    var wl = cover('.wgrid .wg', 0, pw), wr = cover('.wgrid .wg', W - pw, W);
    var hl = cover('main.main .gone', 0, pw), hr = cover('main.main .gone', W - pw, W);
    _side.v = wl < wr ? 'left' : wr < wl ? 'right' : (hl < hr ? 'left' : hl > hr ? 'right' : (s.align === 'right' ? 'left' : 'right'));
    return _side.v;
  }
  var D = window.Dithergrain, h = React.createElement;
  var useState = React.useState, useEffect = React.useEffect, useLayoutEffect = React.useLayoutEffect, useRef = React.useRef, useMemo = React.useMemo;
  var isExt = typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id;

  // ---- data ----------------------------------------------------------------
  var BANGS = [
    ['g', 'Google', 'https://www.google.com/search?q=%s'],
    ['ddg', 'DuckDuckGo', 'https://duckduckgo.com/?q=%s'],
    ['yt', 'YouTube', 'https://www.youtube.com/results?search_query=%s'],
    ['w', 'Wikipedia', 'https://en.wikipedia.org/w/index.php?search=%s'],
    ['gh', 'GitHub', 'https://github.com/search?q=%s'],
    ['r', 'Reddit', 'https://www.reddit.com/search/?q=%s'],
    ['a', 'Amazon', 'https://www.amazon.com/s?k=%s'],
    ['m', 'Maps', 'https://www.google.com/maps/search/%s'],
    ['so', 'Stack Overflow', 'https://stackoverflow.com/search?q=%s'],
    ['mdn', 'MDN', 'https://developer.mozilla.org/en-US/search?q=%s'],
    ['npm', 'npm', 'https://www.npmjs.com/search?q=%s'],
    ['x', 'X', 'https://x.com/search?q=%s'],
    ['imdb', 'IMDb', 'https://www.imdb.com/find/?q=%s'],
    ['sp', 'Spotify', 'https://open.spotify.com/search/%s'],
    ['tr', 'Translate', 'https://translate.google.com/?text=%s'],
    ['gpt', 'ChatGPT', 'https://chatgpt.com/?q=%s'],
    ['claude', 'Claude', 'https://claude.ai/new?q=%s'],
    ['p', 'Perplexity', 'https://www.perplexity.ai/search?q=%s']
  ].map(function (b) { return { key: b[0], name: b[1], url: b[2] }; });
  var ENGINES = {
    Google: 'https://www.google.com/search?q=%s',
    DuckDuckGo: 'https://duckduckgo.com/?q=%s',
    Bing: 'https://www.bing.com/search?q=%s',
    Brave: 'https://search.brave.com/search?q=%s',
    Kagi: 'https://kagi.com/search?q=%s'
  };
  var FIELDS = [
    { value: 'drift', title: 'Drift', text: '' },
    { value: 'night', title: 'Night', text: '' },
    { value: 'rain', title: 'Matrix rain', text: '' },
    { value: 'tide', title: 'Tide', text: '' },
    { value: 'contour', title: 'Contour', text: '' },
    { value: 'snow', title: 'Snow', text: '' },
    { value: 'koi', title: 'Koi pond', text: '' },
    { value: 'embers', title: 'Embers', text: '' },
    { value: 'orbit', title: 'Orbit', text: '' },
    { value: 'aurora', title: 'Aurora', text: '' },
    { value: 'bare', title: 'Bare', text: '' },
    { value: 'hole', title: 'Black hole', text: '' },
    { value: 'ball', title: 'Dithergrain', text: '' },
    { value: 'ball-globe', title: 'Globe', text: '' },
    { value: 'ball-horizon', title: 'Horizon', text: '' },
    { value: 'ball-cradle', title: 'Cradle', text: '' },
    { value: 'ball-moon', title: 'Moon phase', text: '' },
    { value: 'ball-lantern', title: 'Lantern', text: '' }
  ];
  var DEFAULTS = {
    v: 2, hideMore: false, searchPanel: 'Match', searchSites: 'Match', field: 'night', cell: 12, speed: 5, density: 50, pointer: true,
    theme: 'dark', clock: 'sans', hours: '24 h', engine: 'Google',
    uiScale: 100, intro: 'Field', introWhen: 'First tab', motion: 1, effects: 'Full', idle: false, bloom: false, bloomAmount: 60, rotate: 'Never', greetClock: true,
    shortcuts: true, focus: false, city: null,
    hero: 'clock', clockStyle: 'dither', seconds: false, heroSize: 100,
    logoKind: 'grain', logoText: 'Dithergrain', logoImage: null, logoGrain: 'coarse',
    align: 'left', valign: 'middle', gap: 'Tight', showDate: true, showSearch: true, hints: true, showName: true,
    infoPlace: 'corner', space: 'Normal', infoTime: true, showWeather: true, infoFace: 'mono', infoStyle: 'plain', ballStyle: 'bayer', searchPlace: 'with', searchAlign: 'center', clockWeight: 0, greetWeight: 0, logoWeight: 0, widgetWeight: 0, greetFace: 'sans', searchFace: 'sans', tileFace: 'sans',
    btnFocus: true, btnTheme: true, btnSettings: true, ripples: false, changeAnim: true,
    color: 'color', colors: {}, amount: {}, pane: 'glass', press: false, frost: 60, tint: 30, glassGrain: 20, dateFmt: 'long', units: 'C', dayField: 'drift', nightField: 'night', dayAt: '07:00', nightAt: '19:00', battery: 'move',
    notes: false, noteText: '', timer: false, timerMin: 25, timerEnd: 0, timerLeft: 0, recent: false,
    searchStyle: 'Brackets', tileLook: 'brackets', folderLook: 'slash', folderView: 'accordion', pasteGo: true, findTabs: false, findHist: false, findClosed: false, findLive: false, advanced: false, logoFace: 'pixel', logoWord: true, userName: '', greetLines: 'two', searchSize: 'M', tile: 'S', linksPlace: 'top', linksAlign: 'auto', infoSide: 'right',
    links: [
      { name: 'Mail', url: 'https://mail.google.com' },
      { name: 'Calendar', url: 'https://calendar.google.com' },
      { name: 'GitHub', url: 'https://github.com' },
      { name: 'YouTube', url: 'https://www.youtube.com' },
      { name: 'Drive', url: 'https://drive.google.com' },
      { name: 'Claude', url: 'https://claude.ai' }
    ]
  };
  Object.keys(window.DGWidgets.DEF).forEach(function (k) { DEFAULTS[k] = window.DGWidgets.DEF[k]; });
  var WMO = { 0: 'Clear', 1: 'Mostly clear', 2: 'Partly cloudy', 3: 'Overcast', 45: 'Fog', 48: 'Rime fog', 51: 'Light drizzle', 53: 'Drizzle', 55: 'Heavy drizzle', 56: 'Freezing drizzle', 57: 'Freezing drizzle', 61: 'Light rain', 63: 'Rain', 65: 'Heavy rain', 66: 'Freezing rain', 67: 'Freezing rain', 71: 'Light snow', 73: 'Snow', 75: 'Heavy snow', 77: 'Snow grains', 80: 'Showers', 81: 'Showers', 82: 'Heavy showers', 85: 'Snow showers', 86: 'Snow showers', 95: 'Thunderstorm', 96: 'Thunderstorm, hail', 99: 'Thunderstorm, hail' };

  // ---- storage: chrome.storage in the extension, localStorage elsewhere -----
  var store = {
    get: function () {
      if (isExt && chrome.storage) return chrome.storage.local.get('dt').then(function (r) { return r.dt; });
      try { return Promise.resolve(JSON.parse(localStorage.getItem('dt') || 'null')); } catch (e) { return Promise.resolve(null); }
    },
    set: function (v) {
      if (isExt && chrome.storage) return chrome.storage.local.set({ dt: v });
      try { localStorage.setItem('dt', JSON.stringify(v)); } catch (e) { /* storage blocked: keep in memory */ }
      return Promise.resolve();
    }
  };
  function firstTabOfSession() {
    try {
      if (isExt && chrome.storage && chrome.storage.session) {
        return chrome.storage.session.get('swept').then(function (r) { chrome.storage.session.set({ swept: true }); return !r.swept; });
      }
      var seen = sessionStorage.getItem('swept'); sessionStorage.setItem('swept', '1'); return Promise.resolve(!seen);
    } catch (e) { return Promise.resolve(true); }
  }

  function domain(u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return u; } }
  // only web addresses become links: no javascript:, data: or file: from an import or a bookmark
  function safeUrl(u) {
    try { var x = new URL(String(u)); return x.protocol === 'https:' || x.protocol === 'http:' ? x.href : null; } catch (e) { return null; }
  }
  function cleanLinks(list) {
    var out = [];
    (Array.isArray(list) ? list : []).forEach(function (l) {
      if (!l || out.length >= 200) return;
      if (l.folder === true && typeof l.fid === 'string' && /^[\w-]{1,40}$/.test(l.fid)) { out.push({ name: String(l.name || 'Folder').slice(0, 60), fid: l.fid, folder: true }); return; }
      var url = safeUrl(l.url); if (!url) return;
      var o = { name: String(l.name || domain(url)).slice(0, 60), url: url };
      if (typeof l.bid === 'string' && /^[\w-]{1,40}$/.test(l.bid)) o.bid = l.bid;
      out.push(o);
    });
    return out;
  }
  // settings from storage or an imported file: known keys only, each of the type it starts as
  function clean(o) {
    var s = Object.assign({}, DEFAULTS);
    if (!o || typeof o !== 'object') return s;
    Object.keys(DEFAULTS).forEach(function (k) {
      if (!(k in o)) return;
      var v = o[k], d = DEFAULTS[k];
      if (k === 'links') s.links = cleanLinks(v);
      else if (k === 'amount') {
        s.amount = {};
        if (v && typeof v === 'object' && !Array.isArray(v)) FIELDS.forEach(function (f) { var a = v[f.value]; if (typeof a === 'number' && isFinite(a)) s.amount[f.value] = Math.max(0, Math.min(100, a)); });
      } else if (k === 'noteText') s.noteText = typeof v === 'string' ? v.slice(0, 20000) : '';
      else if (k === 'city') {
        s.city = v && isFinite(v.lat) && isFinite(v.lon) && Math.abs(v.lat) <= 90 && Math.abs(v.lon) <= 180
          ? { name: String(v.name || '').slice(0, 80), lat: +v.lat, lon: +v.lon } : null;
      } else if (k === 'logoImage') {
        s.logoImage = v && typeof v.src === 'string' && /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+\/=]+$/.test(v.src) && v.src.length < 2e6
          && /^\d{1,4} \/ \d{1,4}$/.test(v.ratio) ? { src: v.src, ratio: v.ratio } : null;
      } else if (typeof v === typeof d && (typeof v !== 'number' || isFinite(v))) s[k] = typeof v === 'string' ? v.slice(0, 200) : v;
    });
    s.theme = 'dark'; s.bloom = false; // 1.2: dark only, no glow
    return s;
  }
  function go(url) {
    if (isExt || window.top === window) { location.href = url; return; }
    var a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove();
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  // Bang anywhere in the text: "!yt cats" or "cats !yt"
  function parse(q) {
    var m = q.match(/(^|\s)!(\w+)(?=\s|$)/), bang = null, text = q;
    if (m) { bang = BANGS.find(function (b) { return b.key === m[2].toLowerCase(); }) || null; if (bang) text = (q.slice(0, m.index) + ' ' + q.slice(m.index + m[0].length)).trim(); }
    return { bang: bang, text: text };
  }
  // ---- greetings: a line for the time of day, from the local clock only -------
  // {n} is where your name goes, when you give one: "Good morning, Zero."
  var GREET = {
    night: ['Still up{n}?', 'The grain keeps you company.', 'Quiet hours{n}.', 'Nobody else is awake. Probably.', 'Night shift{n}.',
      'The world is on mute.', 'Just you and the stars{n}.', 'Late thoughts, early ideas.', 'Sleep is also a feature{n}.', 'The night is long. Tabs are short.',
      'Owl mode{n}.', 'Everything is quieter now.', 'Low light, clear head.', 'Burning the midnight oil{n}?', 'The stars are on overtime.', 'Midnight club{n}.', 'Dark outside, bright idea inside?', 'The clock says sleep. You say tab.', 'Witching hour{n}.', 'Even the fish are asleep.', 'Moonlight mode{n}.', 'Nothing but static and you.', 'Small hours, big thoughts.', 'The city sleeps. You scroll.', 'One more thing, then bed{n}?', 'Night owl spotted{n}.'],
    early: ['Early start{n}.', 'Before the noise.', 'First light, first tab.', 'Up before the field is.', 'Rise and grind{n}. Gently.',
      'The day is still blank.', 'Early bird{n}.', 'Quiet before the rush.', 'Sunrise mode.', 'A head start{n}.', 'Morning is loading.', 'Dawn patrol{n}.', 'The kettle is the only sound.', 'Up with the birds{n}.', 'Grey sky, clear plan.', 'You beat the sun{n}.', 'Morning, before morning.', 'The inbox is still asleep.', 'A slow start is still a start.'],
    morning: ['Good morning{n}.', 'Morning{n}. One thing at a time.', 'Fresh field.', 'Coffee, then tabs.', 'Morning{n}. What is first?',
      'A clean slate.', 'Hello again{n}.', 'Start small{n}.', 'The day is yours.', 'Make it a good one{n}.', 'Fresh start, fresh tab.',
      'Big things, small steps.', 'Rise and shine{n}.', 'Plenty of day left.', 'Morning{n}. Pick one thing.', 'New day, new grain.', 'Good to see you{n}.', 'Sun is up. So are you.', 'Today has potential.', 'Morning{n}. Breathe first.', 'Small wins add up.', 'Let us begin{n}.', 'The page is blank. Good.'],
    afternoon: ['Good afternoon{n}.', 'Halfway there.', 'Afternoon{n}. Keep it simple.', 'Steady.', 'Second wind{n}.',
      'Post-lunch focus.', 'Still going{n}.', 'The long middle of the day.', 'Keep the momentum.', 'One more push{n}.',
      'Water, then work.', 'Afternoon light.', 'Halfway through{n}.', 'Afternoon{n}. Still on it?', 'The sun is high. Focus is too.', 'Snack break approved.', 'Keep calm and close tabs.', 'Halfway home{n}.', 'The afternoon slump is optional.', 'Stretch, then continue{n}.', 'Deep work hours.', 'Still plenty of daylight.'],
    evening: ['Good evening{n}.', 'Winding down.', 'Evening{n}. Close a few tabs.', 'Nearly done.', 'Golden hour{n}.',
      'Time to slow down.', 'The day is almost wrapped.', 'Evening mode.', 'Done is better than perfect{n}.', 'Dim the lights.',
      'Good work today{n}.', 'The field is settling.', 'Evening{n}. Easy now.', 'The sky is changing colour.', 'Lights down, shoulders down.', 'Evening{n}. You did enough.', 'Time for the slow tabs.', 'The day exhales.', 'Sunset shift{n}.', 'Put the hard stuff away.', 'A quiet evening ahead.'],
    late: ['Late again{n}.', 'One more tab, then sleep.', 'The day is done. Mostly.', 'Wrap it up{n}.', 'Tomorrow can wait.',
      'Bedtime soon{n}?', 'Last call.', 'Let the day go.', 'Night is setting in{n}.', 'Save it for tomorrow.', 'Late hours{n}.', 'The day has left the building.', 'Tomorrow-you will thank you for sleeping.', 'Almost midnight{n}.', 'Final tab of the night?', 'Lights out soon.', 'Late, but still here{n}.', 'The night shift begins.', 'Rest is productive too{n}.'],
    monday: ['Monday. Again.', 'New week, same grain.', 'Monday{n}. Fresh week.', 'A new week begins.'],
    tuesday: ['Tuesday{n}. Find the rhythm.', 'Tuesday. Getting going.'],
    wednesday: ['Midweek{n}.', 'Wednesday. Over the hill soon.'],
    thursday: ['Thursday{n}. Almost there.', 'Nearly Friday.'],
    friday: ['Friday{n}.', 'Almost the weekend.', 'Friday. Finish strong{n}.', 'Weekend is in sight.'],
    weekend: ['Weekend. No hurry.', 'Slow day{n}.', 'Weekend{n}. Rest counts too.', 'No alarms today, hopefully.', 'Lazy tab, lazy day.'],
    newYear: ['Happy new year{n}.', 'A new year of tabs.', 'Fresh year, fresh field{n}.'],
    newYearsEve: ['Last day of the year{n}.', 'One more sunset this year.'],
    christmas: ['Merry Christmas{n}.', 'Quiet, cosy, Christmas.'],
    halloween: ['Happy Halloween{n}.', 'Something is moving in the grain.'],
    firstOfMonth: ['New month{n}.', 'A fresh page on the calendar.'],
    friday13: ['Friday the 13th{n}. Stay lucky.']
  };
  function greetingFor(d, named) {
    var hr = d.getHours(), dow = d.getDay(), mo = d.getMonth(), day = d.getDate(), pools = [];
    pools.push(hr < 5 ? 'night' : hr < 8 ? 'early' : hr < 12 ? 'morning' : hr < 18 ? 'afternoon' : hr < 22 ? 'evening' : 'late');
    pools.push(pools[0]); // time of day comes up most often
    if (hr >= 5) {
      pools.push(['weekend', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'weekend'][dow]);
      if (day === 1) pools.push('firstOfMonth');
    }
    if (dow === 5 && day === 13) pools = ['friday13', pools[0]];
    if (mo === 9 && day === 31) pools = ['halloween', pools[0]];
    if (mo === 11 && (day === 24 || day === 25)) pools = ['christmas', pools[0]];
    if (mo === 11 && day === 31) pools = ['newYearsEve', pools[0]];
    if (mo === 0 && day === 1) pools = ['newYear'];
    var pool = GREET[pools[Math.floor(Math.random() * pools.length)]];
    // with a name, lines that can carry it come up more often
    if (named && Math.random() < 0.6) { var withName = pool.filter(function (l) { return l.indexOf('{n}') >= 0; }); if (withName.length) pool = withName; }
    return pool[Math.floor(Math.random() * pool.length)];
  }
  function greetSlot(d) { var hr = d.getHours(); return d.toDateString() + (hr < 5 ? 0 : hr < 8 ? 1 : hr < 12 ? 2 : hr < 18 ? 3 : hr < 22 ? 4 : 5); }
  // a new line on every new tab, from the pool for the moment; a line is not shown again
  // until every other line in reach has had its turn
  function heldGreeting(named) {
    var d = new Date(), text = greetingFor(d, named);
    try {
      var seen = JSON.parse(localStorage.getItem('dt-greet-seen') || '[]');
      if (!Array.isArray(seen)) seen = [];
      for (var tries = 0; tries < 40 && seen.indexOf(text) >= 0; tries++) text = greetingFor(d, named);
      if (seen.indexOf(text) >= 0) seen = [seen[seen.length - 1]]; // all used: start over, but not with the last one
      seen.push(text); if (seen.length > 120) seen = seen.slice(-120);
      localStorage.setItem('dt-greet-seen', JSON.stringify(seen));
    } catch (e) {}
    return text;
  }
  function sayGreeting(t, name) { name = (name || '').trim(); return t.replace('{n}', name ? ', ' + name : ''); }

  // ---- quick answers: arithmetic and unit conversions, no eval ---------------
  function calc(src) {
    var t = src.replace(/,/g, '').replace(/×/g, '*').replace(/÷/g, '/').toLowerCase(), i = 0;
    function sp() { while (t[i] === ' ') i++; }
    function num() {
      sp();
      if (t.substr(i, 2) === 'pi') { i += 2; return Math.PI; }
      if (t.substr(i, 4) === 'sqrt') { i += 4; sp(); if (t[i] !== '(') throw 0; return Math.sqrt(atom()); }
      var m = /^\d*\.?\d+(e[+-]?\d+)?/.exec(t.slice(i)); if (!m) throw 0; i += m[0].length; return parseFloat(m[0]);
    }
    function atom() {
      sp();
      if (t[i] === '-') { i++; return -atom(); }
      if (t[i] === '(') { i++; var v = add(); sp(); if (t[i] !== ')') throw 0; i++; return v; }
      return num();
    }
    function pow() { var b = atom(); sp(); if (t[i] === '^') { i++; return Math.pow(b, pow()); } return b; }
    function pct() { var v = pow(); sp(); if (t[i] === '%') { i++; v /= 100; } return v; }
    function mul() { var v = pct(); for (;;) { sp(); if (t[i] === '*') { i++; v *= pct(); } else if (t[i] === '/') { i++; v /= pct(); } else return v; } }
    function add() { var v = mul(); for (;;) { sp(); if (t[i] === '+') { i++; v += mul(); } else if (t[i] === '-') { i++; v -= mul(); } else return v; } }
    var v = add(); sp(); if (i !== t.length) throw 0; return v;
  }
  var UNITS = {
    km: ['len', 1000], m: ['len', 1], cm: ['len', 0.01], mm: ['len', 0.001], mi: ['len', 1609.344], ft: ['len', 0.3048], in: ['len', 0.0254], yd: ['len', 0.9144],
    kg: ['mass', 1], g: ['mass', 0.001], lb: ['mass', 0.45359237], lbs: ['mass', 0.45359237], oz: ['mass', 0.028349523125],
    l: ['vol', 1], ml: ['vol', 0.001], gal: ['vol', 3.785411784],
    c: ['temp'], f: ['temp'], k: ['temp']
  };
  function toKelvin(v, u) { return u === 'c' ? v + 273.15 : u === 'f' ? (v - 32) * 5 / 9 + 273.15 : v; }
  function fromKelvin(v, u) { return u === 'c' ? v - 273.15 : u === 'f' ? (v - 273.15) * 9 / 5 + 32 : v; }
  function fmt(v) { var r = Math.abs(v) >= 1e15 || (v !== 0 && Math.abs(v) < 1e-6) ? v.toExponential(6) : (+v.toPrecision(12)).toLocaleString(undefined, { maximumFractionDigits: 6 }); return r; }
  function answer(q) {
    q = q.trim(); if (!q || q.length > 80) return null;
    var m = /^(-?[\d.,]+)\s*°?\s*([a-z]+)\s+(?:to|in)\s+°?\s*([a-z]+)$/i.exec(q);
    if (m) {
      var a = UNITS[m[2].toLowerCase()], b = UNITS[m[3].toLowerCase()], v = parseFloat(m[1].replace(/,/g, ''));
      if (!a || !b || a[0] !== b[0] || isNaN(v)) return null;
      var out = a[0] === 'temp' ? fromKelvin(toKelvin(v, m[2].toLowerCase()), m[3].toLowerCase()) : v * a[1] / b[1];
      var u = m[3].toLowerCase(), unit = a[0] === 'temp' ? (u === 'k' ? ' K' : ' °' + u.toUpperCase()) : ' ' + u;
      return { text: q, value: fmt(out) + unit };
    }
    if (!/[+\-*/^%×÷]|sqrt|pi/.test(q) || !/\d|pi/.test(q) || /^-?[\d.,]+$/.test(q)) return null;
    try { var r = calc(q); return isFinite(r) ? { text: q, value: fmt(r) } : null; } catch (e) { return null; }
  }

  function looksLikeUrl(q) { return /^(https?:\/\/)?[\w-]+(\.[\w-]+)+(:\d+)?(\/\S*)?$/.test(q.trim()) && q.indexOf(' ') < 0; }

  // ---- clock --------------------------------------------------------------
  function useNow() {
    var st = useState(new Date()), now = st[0], set = st[1];
    useEffect(function () { var id = setInterval(function () { set(new Date()); }, 1000); return function () { clearInterval(id); }; }, []);
    return now;
  }

  // true while the computer runs on battery, when asked to watch for it
  function useOnBattery(watch) {
    var st = useState(false), on = st[0], set = st[1];
    useEffect(function () {
      if (!watch || !navigator.getBattery) { set(false); return; }
      var bat = null, live = true;
      function upd() { if (live && bat) set(!bat.charging); }
      navigator.getBattery().then(function (b) { bat = b; upd(); b.addEventListener('chargingchange', upd); }, function () {});
      return function () { live = false; if (bat) bat.removeEventListener('chargingchange', upd); };
    }, [watch]);
    return on;
  }

  // ---- weather (Open-Meteo, no key) --------------------------------------
  function useWeather(city) {
    var st = useState(null), w = st[0], set = st[1];
    useEffect(function () {
      if (!city) { set(null); return; }
      var url = 'https://api.open-meteo.com/v1/forecast?latitude=' + (+city.lat).toFixed(4) + '&longitude=' + (+city.lon).toFixed(4) + '&current=temperature_2m,weather_code&timezone=auto';
      function load() {
        fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
          var t = d && d.current && +d.current.temperature_2m;
          if (isFinite(t)) set({ temp: Math.round(t * 10) / 10, word: WMO[d.current.weather_code] || 'Unknown' }); else set({ error: true });
        }).catch(function () { set({ error: true }); });
      }
      load(); var id = setInterval(load, 30 * 60 * 1000); return function () { clearInterval(id); };
    }, [city && city.lat, city && city.lon]);
    return w;
  }

  // ---- search -------------------------------------------------------------
  // The search panel, in three looks from the mock-ups: cells (default), terminal and split.
  function hi(name, q) { return name; }
  // 2.5: one panel renderer, styled to match the search box styles (or picked on its own)
  var PANEL_STYLES = ['Brackets', 'Cells', 'Ruler', 'Prompt', 'Crop marks', 'Tab', 'Bare'];
  function slug(x) { return String(x || 'brackets').toLowerCase().replace(/\s+/g, '-'); }
  function ResultPanel(p) {
    var rows = p.rows, ans = p.ans, st = slug(p.look);
    function row(r, i) {
      return h('li', { key: i, role: 'option', 'aria-selected': i === p.sel, className: i === p.sel ? 'on' : '', onMouseEnter: function () { p.pick(i); }, onMouseDown: function (e) { e.preventDefault(); p.open(r); } },
        st === 'ruler' ? h('span', { className: 'rx' }, String(i + 1).padStart(2, '0')) : null,
        st === 'prompt' ? h('span', { className: 'rx' }, i === p.sel ? '\u25b8' : '\u00b7') : null,
        h('span', { className: 'rk' }, r.kind.toLowerCase()),
        h('span', { className: 'rn' }, r.name),
        h('span', { className: 'rd' }, r.url ? domain(r.url) : ''),
        st === 'cells' ? h('span', { className: 'rg' }, '\u2192') : null);
    }
    var ansEl = ans ? h('div', { className: 'rans' }, h('span', { className: 'rk' }, '='), h('b', null, ans.value), h('button', { type: 'button', onMouseDown: function (e) { e.preventDefault(); p.copy(); } }, 'tab copy')) : null;
    var body;
    if (st === 'tab') {
      var groups = [], at = {};
      rows.forEach(function (r, i) { var k = r.kind; if (!(k in at)) { at[k] = groups.length; groups.push({ k: k, items: [] }); } groups[at[k]].items.push([r, i]); });
      body = groups.map(function (g) { return h('div', { key: g.k, className: 'rgrp' + (g.items.some(function (x) { return x[1] === p.sel; }) ? ' has' : '') }, h('span', { className: 'rlbl' }, g.k.toLowerCase()), h('ul', null, g.items.map(function (x) { return row(x[0], x[1]); }))); });
    } else body = h('ul', null, rows.map(row));
    return h(Pop, { cls: 'pop-rp' }, h('div', { className: 'rp pp p-' + st, role: 'listbox' }, ansEl, body,
      st === 'prompt' ? h('div', { className: 'rft' }, rows.length + ' results \u00b7 \u2191\u2193 move \u00b7 \u21b5 open \u00b7 esc close') : null));
  }

  // ---- 2.0: open tabs, history, recently closed and live suggestions in the search panel ----
  function useFinds(qt, f) {
    var st = useState([]), got = st[0], set = st[1];
    useEffect(function () {
      if (!qt || qt.length < 2 || qt[0] === '!') { set([]); return; }
      var live = true, out = { tabs: [], hist: [], closed: [], sugg: [] }, low = qt.toLowerCase();
      function done() { if (live) set([].concat(out.tabs.slice(0, 3), out.sugg.slice(0, 4), out.hist.slice(0, 3), out.closed.slice(0, 2))); }
      var match = function (t, u) { return (t || '').toLowerCase().indexOf(low) >= 0 || (u || '').toLowerCase().indexOf(low) >= 0; };
      var id = setTimeout(function () {
        if (isExt && f.tabs && chrome.tabs && chrome.tabs.query) chrome.tabs.query({}).then(function (ts) {
          out.tabs = ts.filter(function (t) { return t.url && t.url.indexOf('chrome://newtab') && match(t.title, t.url); }).map(function (t) { return { k: 'tab', name: t.title || t.url, kind: 'Switch to tab', url: t.url, tab: t.id, win: t.windowId }; }); done(); }).catch(function () { });
        if (isExt && f.hist && chrome.history) chrome.history.search({ text: qt, maxResults: 6, startTime: 0 }).then(function (hs) {
          out.hist = hs.map(function (x) { return { k: 'hist', name: x.title || x.url, kind: 'History', url: x.url }; }); done(); }).catch(function () { });
        if (isExt && f.closed && chrome.sessions) chrome.sessions.getRecentlyClosed({ maxResults: 25 }).then(function (r) {
          out.closed = r.filter(function (x) { return x.tab && match(x.tab.title, x.tab.url); }).map(function (x) { return { k: 'closed', name: x.tab.title || x.tab.url, kind: 'Recently closed', url: x.tab.url, sid: x.tab.sessionId }; }); done(); }).catch(function () { });
        if (f.live) fetch('https://suggestqueries.google.com/complete/search?client=firefox&q=' + encodeURIComponent(qt)).then(function (r) { return r.json(); }).then(function (d) {
          out.sugg = (d[1] || []).filter(function (x) { return x.toLowerCase() !== low; }).map(function (x) { return { k: '\u2315', name: x, kind: 'Suggestion', url: null, q: x }; }); done(); }).catch(function () { });
      }, 120);
      return function () { live = false; clearTimeout(id); };
    }, [qt, f.tabs, f.hist, f.closed, f.live]);
    return got;
  }
  function openUrl(url, bg) {
    if (bg && isExt && chrome.tabs) { chrome.tabs.create({ url: url, active: false }); return; }
    if (bg) { window.open(url, '_blank', 'noopener'); return; }
    go(url);
  }
  function openRow(r, bg, eng) {
    if (r.q) r = Object.assign({}, r, { url: (ENGINES[eng] || ENGINES.Google).replace('%s', encodeURIComponent(r.q)) });
    if (r.tab != null && isExt && !bg) { chrome.tabs.update(r.tab, { active: true }); chrome.windows && chrome.windows.update(r.win, { focused: true }); return; }
    if (r.sid && isExt && !bg) { chrome.sessions.restore(r.sid).catch(function () { go(r.url); }); return; }
    openUrl(r.url, bg);
  }

  function Search(p) {
    var q = p.q, setQ = p.setQ, inputRef = p.inputRef;
    var st = useState(0), sel = st[0], setSel = st[1];
    // Shift+Enter cycles the chosen sites; letting go of Shift goes to the one shown
    var cy = useState(-1), cyc = cy[0], setCyc = cy[1], cycRef = useRef(-1); cycRef.current = cyc;
    var ring = (p.cycle && p.cycle.length ? p.cycle : ['g', 'yt', 'r', 'gpt', 'claude', 'w']).map(function (k) { return BANGS.find(function (b) { return b.key === k; }); }).filter(Boolean);
    var parsed = parse(q);
    if (parsed.bang) ring = [parsed.bang].concat(ring.filter(function (b) { return b.key !== parsed.bang.key; }));
    var typingBang = /(^|\s)!(\w*)$/.exec(q);
    var list = typingBang ? BANGS.filter(function (b) { return b.key.indexOf(typingBang[2].toLowerCase()) === 0 || b.name.toLowerCase().indexOf(typingBang[2].toLowerCase()) === 0; }).slice(0, 6) : [];
    useEffect(function () { setSel(0); }, [typingBang && typingBang[2]]);
    var ans = !list.length && !parsed.bang ? answer(q) : null;
    // the panel under the box: your engine first, then the sites you cycle, each with the text
    var qt = parsed.text.trim(), eng = p.engine || 'Google';
    var finds = useFinds(!parsed.bang && !typingBang ? qt : '', p.find || {});
    var rows = qt && !parsed.bang && !list.length ? [{ k: '\u21b5', name: qt, kind: looksLikeUrl(qt) ? 'open' : eng, url: looksLikeUrl(qt) ? (/^https?:/.test(qt) ? qt : 'https://' + qt) : (ENGINES[eng] || ENGINES.Google).replace('%s', encodeURIComponent(qt)) }]
      .concat(finds).concat(ring.filter(function (b) { return b.name !== eng; }).slice(0, finds.length ? 2 : 5).map(function (b) { return { k: '!' + b.key, name: qt, kind: b.name, url: b.url.replace('%s', encodeURIComponent(qt)) }; })) : [];
    var rs = useState(0), rsel = Math.min(rs[0], Math.max(0, rows.length - 1)), setRsel = rs[1];
    useEffect(function () { setRsel(0); }, [qt]);
    var look2 = !p.panel || p.panel === 'Match' || PANEL_STYLES.indexOf(p.panel) < 0 ? p.look : p.panel, look3 = !p.sites || p.sites === 'Match' ? p.look : p.sites, s3 = slug(look3);
    function copy() {
      if (!ans) return;
      var done = function () { p.toast && p.toast('Copied ' + ans.value); };
      navigator.clipboard ? navigator.clipboard.writeText(ans.value.replace(/[^\d.\-e+]/g, '')).then(done, done) : done();
    }

    function complete(b) { setQ(q.replace(/(^|\s)!(\w*)$/, '$1!' + b.key + ' ')); inputRef.current.focus(); }
    var bgKey = false;
    function submit(e) {
      e && e.preventDefault();
      if (list.length && typingBang && !(parsed.bang && parsed.text.trim())) { complete(list[sel]); return; }
      var text = parsed.text.trim();
      if (!text && !parsed.bang) return;
      if (rows.length && rsel > 0) { try { window.dispatchEvent(new CustomEvent('dg-log', { detail: rows[rsel].k + ' ' + text })); } catch (_) {} openRow(rows[rsel], bgKey, eng); return; }
      if (bgKey && rows.length) { openRow(rows[0], true, eng); setQ(''); return; }
      try { window.dispatchEvent(new CustomEvent('dg-log', { detail: (parsed.bang ? '!' + parsed.bang.key + ' ' : '') + text })); } catch (_) {}
      if (!parsed.bang && looksLikeUrl(text)) { go(/^https?:/.test(text) ? text : 'https://' + text); return; }
      var tpl = parsed.bang ? parsed.bang.url : ENGINES[p.engine] || ENGINES.Google;
      if (!text && parsed.bang) { go(new URL(parsed.bang.url.replace('%s', '')).origin); return; }
      go(tpl.replace('%s', encodeURIComponent(text)));
    }
    function launchCycle() {
      var b = ring[cycRef.current], text = parsed.text.trim(); setCyc(-1);
      if (!b || !text) return;
      try { window.dispatchEvent(new CustomEvent('dg-log', { detail: '!' + b.key + ' ' + text })); } catch (_) {}
      go(b.url.replace('%s', encodeURIComponent(text)));
    }
    function keyUp(e) { if (e.key === 'Shift' && cycRef.current >= 0) launchCycle(); }
    function key(e) {
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !list.length && parsed.text.trim()) { e.preventDefault(); bgKey = true; submit(); bgKey = false; return; }
      if (e.key === 'Enter' && e.altKey && !list.length && parsed.text.trim() && ring.length) { e.preventDefault(); ring.forEach(function (b) { openUrl(b.url.replace('%s', encodeURIComponent(parsed.text.trim())), true); }); p.toast && p.toast('Opened ' + ring.length + ' sites in the background'); return; }
      if (e.key === 'Enter' && e.shiftKey && !list.length && parsed.text.trim() && ring.length) { e.preventDefault(); setCyc(cyc < 0 ? 0 : (cyc + 1) % ring.length); return; }
      if (cyc >= 0 && e.key === 'Escape') { e.preventDefault(); setCyc(-1); return; }
      if (cyc >= 0 && e.key === 'Enter') { e.preventDefault(); return; }
      if (!list.length && rows.length > 1 && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); setRsel((rsel + (e.key === 'ArrowDown' ? 1 : rows.length - 1)) % rows.length); return; }
      if (list.length && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); setSel((sel + (e.key === 'ArrowDown' ? 1 : list.length - 1)) % list.length); }
      else if (list.length && e.key === 'Tab') { e.preventDefault(); complete(list[sel]); }
      else if (ans && e.key === 'Tab') { e.preventDefault(); copy(); }
      else if (e.key === 'Escape') { setQ(''); e.target.blur(); }
    }
    function change(e) {
      setQ(e.target.value);
      // each keystroke sends a small ring from the caret
      var r = e.target.getBoundingClientRect(), g = change.c || (change.c = document.createElement('canvas').getContext('2d'));
      g.font = getComputedStyle(e.target).font;
      var x = Math.min(r.right, r.left + g.measureText(e.target.value.slice(0, e.target.selectionStart || 0)).width);
      if (p.ripple) window.Grain && Grain.pulse(x, r.top + r.height / 2, 0.3);
    }
    var look = (p.look || 'Brackets').toLowerCase().replace(/\s+/g, '-'), br = look === 'brackets';
    var eng1 = String(p.engine || 'Search'), tag = eng1.charAt(0).toUpperCase();
    var kbdTxt = q ? '\u21b5' : '!';
    return h('form', { className: 'search s-' + look + ' z-' + (p.size || 'M'), role: 'search', onSubmit: submit, 'data-object': '' },
      h('label', { className: 'sbox' },
        br ? h('i', { className: 'br', 'aria-hidden': true }, '[') : null,
        look === 'crop-marks' ? h('span', { className: 'cm', 'aria-hidden': true }, h('i'), h('i'), h('i'), h('i')) : null,
        look === 'tab' ? h('span', { className: 'tlbl', 'aria-hidden': true }, 'search \u00b7 ' + eng1.toLowerCase()) : null,
        look === 'ruler' ? h('span', { className: 'rfill', 'aria-hidden': true, style: { width: Math.min(100, q.length * 1.6) + '%' } }) : null,
        br || look === 'cells' ? h('span', { className: 'etag', 'aria-hidden': true }, tag) : null,
        look === 'prompt' ? h('span', { className: 'ptag', 'aria-hidden': true }, eng1.toLowerCase(), h('em', null, ' ~ '), '$') : null,
        true ? null : h('span', { className: 'sicon', 'aria-hidden': true }, '\u2315'),
        parsed.bang ? h('span', { className: 'chip' }, h(D.Scramble, { text: parsed.bang.name })) : null,
        h('input', {
          ref: inputRef, value: q, onChange: change, onPaste: function (e) { if (p.pasteGo === false || q.trim()) return; var t = (e.clipboardData && e.clipboardData.getData('text') || '').trim(); if (t && !/\s/.test(t) && looksLikeUrl(t)) { e.preventDefault(); go(/^https?:/.test(t) ? t : 'https://' + t); } }, onKeyDown: key, onKeyUp: keyUp, onBlur: function () { setCyc(-1); }, autoFocus: true, spellCheck: false, autoComplete: 'off',
          'aria-label': 'Search or type an address', placeholder: window.innerWidth < 640 ? 'Search ' + p.engine : 'Search ' + p.engine + ', or type ! for a site',
          role: 'combobox', 'aria-expanded': list.length > 0, 'aria-controls': 'bangs'
        }),
        look === 'bare' ? null : look === 'ruler' ? h('span', { className: 'rn', 'aria-hidden': true }, q ? q.length + ' ch' : tag) :
          look === 'prompt' ? h('span', { className: 'rn', 'aria-hidden': true }, q ? '\u21b5 search' : '! site') :
          h('span', { className: 'kbd', 'aria-hidden': true }, kbdTxt),
        look === 'cells' ? h('span', { className: 'go', 'aria-hidden': true }, '\u2192') : null,
        br ? h('i', { className: 'br', 'aria-hidden': true }, ']') : null
      ),
      cyc >= 0 ? h('div', { className: 'cyc y-' + s3, role: 'status', 'aria-live': 'polite' }, ring.map(function (b, i) {
        return h('span', { key: b.key, className: i === cyc ? 'on' : '' }, b.name);
      }), h('small', null, 'let go of Shift to open')) : null,
      list.length ? h(Pop, { cls: 'pop-rp' }, h('div', { className: 'rp pp p-' + s3 + (s3 === 'tab' ? '' : '') }, s3 === 'tab' ? h('span', { className: 'rlbl' }, 'sites') : null, h('ul', { className: 'bangs', id: 'bangs', role: 'listbox' }, list.map(function (b, i) {
        return h('li', {
          key: b.key, role: 'option', 'aria-selected': i === sel, className: i === sel ? 'on' : '',
          onMouseDown: function (e) { e.preventDefault(); complete(b); }
        }, s3 === 'ruler' ? h('span', { className: 'rx' }, String(i + 1).padStart(2, '0')) : s3 === 'prompt' ? h('span', { className: 'rx' }, i === sel ? '\u25b8' : '\u00b7') : null,
          h('span', { className: 'rk' }, '!' + b.key), h('span', { className: 'rn' }, b.name), h('span', { className: 'rd' }, domain(b.url)), s3 === 'cells' ? h('span', { className: 'rg' }, '\u2192') : null);
      })))) : null,
      rows.length && cyc < 0 ? h(ResultPanel, { look: look2, rows: rows, sel: rsel, ans: ans, q: qt, pick: function (i) { setRsel(i); }, open: function (r) { openRow(r, false, eng); }, copy: copy }) : null
    );
  }

  // ---- shortcuts: the library's bracket buttons ---------------------------------
  // Dithergrain's Button renders a <button>; a shortcut has to stay a real link (middle click,
  // Ctrl click, copy address), so this is the same component, the same classes and the same
  // hover (the brackets step apart through : - = #) on an <a>.
  var reduce = matchMedia('(prefers-reduced-motion: reduce)');
  var STEP = [':', '-', '=', '#', '@'], NOISE = '01<>/*+';
  function BracketLink(p) {
    var ref = useRef(null), st = useRef({ k: 0, to: 0, id: 0 }), n = { sm: 2, md: 3, lg: 4 }[p.size] || 2;
    function paint(noisy) {
      var el = ref.current; if (!el) return;
      var k = st.current.k, q = STEP.slice(5 - n).slice(0, k), ch = function (c) { return noisy ? NOISE[Math.random() * 7 | 0] : c; };
      el.children[1].textContent = q.map(ch).join(''); el.children[3].textContent = q.slice().reverse().map(ch).join('');
      el.style.setProperty('--k', k);
    }
    function step() {
      var o = st.current; clearTimeout(o.id);
      if (reduce.matches || o.k === o.to) { o.k = o.to; paint(false); return; }
      o.k += Math.sign(o.to - o.k); paint(true); o.id = setTimeout(step, 40);
    }
    function to(on) { st.current.to = on ? n : 0; step(); }
    useEffect(function () { var o = st.current; return function () { clearTimeout(o.id); }; }, []);
    useEffect(function () { if (p.expanded) to(false); }, [p.expanded]);
    var props = {
      ref: ref, className: 'd-btn d-btn-' + (p.variant || 'secondary') + ' d-btn-' + (p.size || 'sm') + ' bl', style: { '--n': n },
      onPointerEnter: function () { to(true); }, onPointerLeave: function () { to(false); },
      onFocus: function (e) { if (e.target.matches(':focus-visible')) to(true); }, onBlur: function () { to(false); },
      title: p.title, 'aria-expanded': p.expanded
    };
    var inner = [h('i', { key: 1, 'aria-hidden': true }, '['), h('s', { key: 2, 'aria-hidden': true }), h('span', { key: 3 }, p.children), h('s', { key: 4, 'aria-hidden': true }), h('i', { key: 5, 'aria-hidden': true }, ']')];
    return p.href ? h('a', Object.assign(props, { href: p.href, rel: 'noreferrer' }), inner) : h('button', Object.assign(props, { type: 'button', onClick: p.onClick }), inner);
  }
  var SIZE = { S: 'sm', M: 'md', L: 'lg' };
  function Shortcuts(p) {
    var drag = useRef(null), size = SIZE[p.tile] || 'sm';
    return h('div', { className: 'brk z-' + size + (p.edit ? ' edit' : ''), role: 'list', 'aria-label': 'Shortcuts' },
      p.links.map(function (l, i) {
        if (isFolder(l)) return null; // folder buttons live in the top row
        if (p.edit) {
          return h('div', {
            key: l.url + i, className: 'bi', 'data-object': '', role: 'listitem', draggable: true,
            onDragStart: function (e) { drag.current = i; e.dataTransfer.effectAllowed = 'move'; },
            onDragOver: function (e) { e.preventDefault(); },
            onDrop: function (e) { e.preventDefault(); if (drag.current != null && drag.current !== i) p.move(drag.current, i); drag.current = null; }
          }, h('span', { className: 'd-btn d-btn-secondary d-btn-' + size + ' bl still', style: { '--n': 0 } }, h('i', null, '['), h('span', null, l.name), h('i', null, ']')),
            h(D.RemoveButton, { dither: false, onRemove: function () { p.remove(i); } }, 'Remove'));
        }
        return h('div', { key: l.url + i, role: 'listitem', className: 'bi', 'data-object': '', onContextMenu: function (e) { p.onMenu && p.onMenu(i, e); } }, h(BracketLink, { href: l.url, size: size, title: domain(l.url) }, l.name));
      }),
      h('div', { key: 'add', role: 'listitem', className: 'bi', 'data-object': '' }, h(BracketLink, { size: size, variant: 'quiet', onClick: p.onAdd }, '+ Add'))
    );
  }

  // ---- bookmarks: pick which ones are shortcuts ---------------------------------
  var hasBookmarksApi = function () { return !!(isExt && chrome.bookmarks && chrome.bookmarks.getTree); };
  // items: every bookmark with a web address, with its folder (pid) and all folders above it (anc).
  // folders: every named folder by id, with its node so a folder button can list what's inside.
  function flatBookmarks(tree) {
    var items = [], folders = {};
    (function walk(nodes, path, anc) {
      (nodes || []).forEach(function (n) {
        if (n.url) { var u = safeUrl(n.url); if (u) items.push({ id: String(n.id), name: (n.title || domain(u)).slice(0, 60), url: u, path: path.join(' / '), pid: anc[anc.length - 1] || '', anc: anc }); }
        if (n.children) {
          var named = !!n.title, a = named ? anc.concat(String(n.id)) : anc;
          if (named) folders[String(n.id)] = { id: String(n.id), name: n.title.slice(0, 60), path: path.join(' / '), node: n };
          walk(n.children, named ? path.concat(n.title) : path, a);
        }
      });
    })(tree, [], []);
    return { items: items, folders: folders };
  }
  // what a folder holds, as sections: its own links first, then each folder inside it
  function folderSections(f, max) {
    var out = [], count = 0;
    (function walk(node, rel) {
      var links = [];
      (node.children || []).forEach(function (n) { if (n.url && count < max) { var u = safeUrl(n.url); if (u) { links.push({ id: String(n.id), name: (n.title || domain(u)).slice(0, 60), url: u }); count++; } } });
      if (links.length) out.push({ title: rel, links: links });
      (node.children || []).forEach(function (n) { if (n.children && n.title) walk(n, rel ? rel + ' / ' + n.title : n.title); });
    })(f.node, '');
    return { sections: out, full: count >= max };
  }
  var isFolder = function (l) { return !!(l && l.folder); };
  var linkKey = function (l, i) { return (l.folder ? 'f' + l.fid : l.url) + i; };
  function useBookmarks(on) {
    var st = useState(null), list = st[0], setList = st[1];
    useEffect(function () {
      if (!on || !hasBookmarksApi()) return;
      var live = true;
      function load() { chrome.bookmarks.getTree().then(function (t) { if (live) setList(flatBookmarks(t)); }, function () { if (live) setList({ items: [], folders: {} }); }); }
      load();
      return function () { live = false; };
    }, [on]);
    return list;
  }
  var SHOW_MAX = 60;
  function askBookmarks(toast, ok) {
    if (!isExt || !chrome.permissions) { toast('Bookmarks work in the installed extension'); return; }
    chrome.permissions.request({ permissions: ['bookmarks'] }).then(function (yes) {
      if (!yes) { toast('Bookmarks not allowed'); return; }
      if (hasBookmarksApi()) ok(); else location.reload(); // some browsers add the API only on a fresh page
    }, function () { toast('Bookmarks not allowed'); });
  }

  // ---- the top row: shortcuts as a bookmarks bar ------------------------------
  // Word-only bracket buttons along the top. What doesn't fit, and every bookmark that isn't
  // in the row, sits behind [ More ].
  function TopBar(p) {
    var size = SIZE[p.tile] || 'sm', MIN = { sm: 118, md: 134, lg: 168 }[size];
    var wrap = useRef(null), row = useRef(null), more = useRef(null), drag = useRef(null);
    var ws = useState(null), widths = ws[0], setWidths = ws[1];
    var as = useState(0), avail = as[0], setAvail = as[1];
    // menu: null, 'more', or { fid, left } for a folder's menu
    var ms = useState(null), menu = ms[0], setMenu = ms[1];
    var ft = useState(0), fontsTick = ft[0];
    useEffect(function () { if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ft[1](1); }); }, []);
    var sig = p.links.map(function (l) { return l.name + (l.folder ? '/' : ''); }).join('\n') + size + (p.edit ? 'e' : '') + p.look + p.folderLook + JSON.stringify(p.face || '') + (p.noMore ? 'n' : '') + fontsTick;
    var lastSig = useRef('');
    if (lastSig.current !== sig) { lastSig.current = sig; if (widths) setWidths(null); }
    // measure each button once at its natural width, then fit
    useLayoutEffect(function () {
      if (widths || !row.current) return;
      setWidths(Array.prototype.map.call(row.current.children, function (c) { return c.getBoundingClientRect().width; }));
    });
    useEffect(function () {
      var el = wrap.current; if (!el || !window.ResizeObserver) return;
      // room = the top row minus everything else in it (the date), measured, never assumed
      var calc = function () {
        var top = el.closest('.top'), w = el.clientWidth;
        if (top) { var Z = window.DG_Z || 1, others = 0; Array.prototype.forEach.call(top.children, function (c) { if (!c.contains(el)) others += c.getBoundingClientRect().width / Z + 24; }); w = Math.min(w, top.clientWidth - others); }
        setAvail(Math.max(0, Math.floor(w)));
      };
      var ro = new ResizeObserver(calc); ro.observe(el); var top0 = el.closest('.top'); if (top0) { ro.observe(top0); Array.prototype.forEach.call(top0.children, function (c) { ro.observe(c); }); }
      calc(); var iv = setInterval(calc, 700), stop = setTimeout(function () { clearInterval(iv); }, 8000);
      return function () { ro.disconnect(); clearInterval(iv); clearTimeout(stop); };
    }, []);
    // 1. everything fits: natural widths. 2. everything fits once long names shrink: the widest
    // cap that still fits. 3. not even then: names at the smallest size, the rest go into More.
    var fit = p.links.length, cap = null, GAP = 2;
    if (widths && !p.edit) {
      var room = avail - 48 - (more.current ? more.current.firstChild.getBoundingClientRect().width : 90) - 8;
      var total = function (c, k) { var t = 0; for (var i = 0; i < k; i++) t += Math.min(widths[i], c) + GAP; return t; };
      var n = widths.length;
      if (total(Infinity, n) <= room + (p.noMore ? 90 : 0)) fit = n;
      else if (false) {
        var lo = MIN, hi = Math.max.apply(null, widths);
        while (hi - lo > 1) { var mid = (lo + hi) / 2; if (total(mid, n) <= room) lo = mid; else hi = mid; }
        cap = Math.floor(lo); fit = n;
      } else {
        // what doesn't fit at its own width goes into More; names are never cut
        fit = 0; var used = 0;
        while (fit < n && used + widths[fit] <= room) { used += widths[fit] + GAP; fit++; }
      }
    }
    // last check against what is really drawn: if the row still overruns, move one more into More
    var shk = useState(0), shrink = shk[0], setShrink = shk[1];
    var shKey = sig + '|' + avail;
    var lastShKey = useRef(shKey); if (lastShKey.current !== shKey) { lastShKey.current = shKey; if (shrink) setShrink(0); }
    if (widths && !p.edit && shrink) { fit = Math.max(0, fit - shrink); if (cap == null) cap = null; }
    useLayoutEffect(function () {
      var r = row.current; if (!r || !widths || p.edit) return;
      var over = Array.prototype.some.call(r.children, function (c) { var a = c.querySelector('.bl > span'); return (a && a.scrollWidth > a.clientWidth + 1 && !cap) || c.getBoundingClientRect().right > r.getBoundingClientRect().right + 1; });
      if (over && fit > 0) setShrink(shrink + 1);
    });
    var shown = p.links.slice(0, fit), spill = p.links.slice(fit);
    useEffect(function () {
      if (!menu) return;
      function key(e) { if (e.key === 'Escape') { setMenu(null); } }
      function down(e) { if (wrap.current && !wrap.current.contains(e.target)) setMenu(null); }
      addEventListener('keydown', key); addEventListener('pointerdown', down);
      return function () { removeEventListener('keydown', key); removeEventListener('pointerdown', down); };
    }, [menu]);
    function openFolder(l, e) {
      if (menu && menu.fid === l.fid) { setMenu(null); return; }
      var b = e.currentTarget.getBoundingClientRect(), w = wrap.current.getBoundingClientRect();
      setMenu({ fid: l.fid, name: l.name, left: Math.max(0, Math.min(b.left - w.left, w.width - 340)) });
    }
    var items = shown.map(function (l, i) {
      var fl = p.folderLook || 'slash', label = l.folder ? (fl === 'plus' ? '+ ' + l.name : fl === 'chevron' ? l.name + ' \u25be' : fl === 'plain' ? l.name : l.name + '/') : l.name;
      if (p.look === 'index' && !p.edit) label = String(i + 1).padStart(2, '0') + ' ' + label;
      if (p.edit) {
        return h('div', {
          key: linkKey(l, i), className: 'bi', 'data-object': '', role: 'listitem', draggable: true,
          onDragStart: function (e) { drag.current = i; e.dataTransfer.effectAllowed = 'move'; },
          onDragOver: function (e) { e.preventDefault(); },
          onDrop: function (e) { e.preventDefault(); if (drag.current != null && drag.current !== i) p.move(drag.current, i); drag.current = null; }
        }, h('span', { className: 'd-btn d-btn-secondary d-btn-' + size + ' bl still', style: { '--n': 0 } }, h('i', null, '['), h('span', null, label), h('i', null, ']')),
          h(D.RemoveButton, { dither: false, onRemove: function () { p.remove(i); } }, 'Remove'));
      }
      if (l.folder) {
        return h('div', { key: linkKey(l, i), role: 'listitem', className: 'bi', 'data-object': '', onContextMenu: function (e) { setMenu(null); p.onMenu && p.onMenu(i, e); } },
          h(BracketLink, { size: size, title: l.name + ' (folder)', expanded: !!(menu && menu.fid === l.fid), onClick: function (e) { openFolder(l, e); } }, label));
      }
      return h('div', { key: linkKey(l, i), role: 'listitem', className: 'bi', 'data-object': '', onContextMenu: function (e) { setMenu(null); p.onMenu && p.onMenu(i, e); } }, h(BracketLink, { href: l.url, size: size, title: l.name + ' (' + domain(l.url) + ')' }, label));
    });
    var close = function () { setMenu(null); };
    return h('div', { className: 'tb-wrap faced tl-' + (p.look || 'brackets') + ' fl-' + (p.folderLook || 'slash'), ref: wrap, style: p.face }, h('nav', { className: 'tb z-' + size + (p.edit ? ' edit' : ''), 'aria-label': 'Shortcuts' },
      h('div', { className: 'tb-row' + (widths ? '' : ' measuring'), ref: row, role: 'list', style: cap ? { '--cap': cap + 'px' } : null }, items),
      h('div', { className: 'tb-end', ref: more, 'data-object': '' },
        p.edit ? h(BracketLink, { size: size, variant: 'primary', onClick: function () { p.setEdit(false); } }, 'Done')
          : p.noMore && !spill.length ? null : h(BracketLink, { size: size, onClick: function () { setMenu(menu === 'more' ? null : 'more'); }, expanded: menu === 'more' }, spill.length ? 'More ' + spill.length : 'More'),
        menu === 'more' ? h(MoreMenu, { spill: spill, links: p.links, setLinks: p.setLinks, toast: p.toast, onEdit: function () { close(); p.setEdit(true); }, onAdd: function () { close(); p.onAdd(); } }) : null)),
      menu && menu.fid ? h(FolderMenu, { fid: menu.fid, name: menu.name, left: menu.left, toast: p.toast, view: p.folderView }) : null);
  }
  // Right-click on a shortcut: open, rename, move or remove it. Works on every shortcut,
  // the starter ones included.
  function LinkMenu(p) {
    var l = p.links[p.at.i], ref = useRef(null);
    var rn = useState(null), name = rn[0], setName = rn[1];
    var ps = useState({ x: p.at.x, y: p.at.y }), pos = ps[0], setPos = ps[1];
    useLayoutEffect(function () {
      var el = ref.current; if (!el) return;
      var Z = uz(), r = el.getBoundingClientRect(), rw = r.width / Z, rh = r.height / Z, W = innerWidth / Z, HH = innerHeight / Z, x = Math.min(p.at.x, W - rw - 8), y = p.at.y + rh > HH - 8 ? Math.max(8, p.at.y - rh) : p.at.y;
      if (x !== pos.x || y !== pos.y) setPos({ x: Math.max(8, x), y: y });
    });
    useEffect(function () {
      function key(e) { if (e.key === 'Escape') p.onClose(); }
      function down(e) { if (ref.current && !ref.current.contains(e.target)) p.onClose(); }
      function gone() { p.onClose(); }
      addEventListener('keydown', key); addEventListener('pointerdown', down, true); addEventListener('resize', gone); addEventListener('blur', gone);
      var f = ref.current && ref.current.querySelector('button'); f && f.focus();
      return function () { removeEventListener('keydown', key); removeEventListener('pointerdown', down, true); removeEventListener('resize', gone); removeEventListener('blur', gone); };
    }, []);
    if (!l) return null;
    var i = p.at.i, last = p.links.length - 1;
    function act(fn) { return function () { fn(); p.onClose(); }; }
    function save() { var n = (name || '').trim().slice(0, 60); if (n && n !== l.name) p.rename(i, n); p.onClose(); }
    var items = [];
    if (!l.folder) {
      items.push(['open', 'Open in new tab', function () { window.open(l.url, '_blank', 'noopener,noreferrer'); }]);
      items.push(['copy', 'Copy address', function () { navigator.clipboard && navigator.clipboard.writeText(l.url).then(function () { p.toast('Address copied'); }, function () {}); }]);
    }
    items.push(['rename', 'Rename', null]);
    if (i > 0) items.push(['left', p.row ? 'Move left' : 'Move earlier', function () { p.move(i, i - 1); }]);
    if (i < last) items.push(['right', p.row ? 'Move right' : 'Move later', function () { p.move(i, i + 1); }]);
    return h(Pop, { cls: 'pop-ctx', style: { left: pos.x + 'px', top: pos.y + 'px' } }, h('div', { className: 'tb-menu ctx faced', ref: ref, role: 'menu', 'aria-label': l.name, style: p.face },
      h('p', { className: 'fm-t' }, l.folder ? l.name + '/' : l.name, l.folder ? null : h('small', null, domain(l.url))),
      name != null ? h('div', { className: 'ren' },
        h('input', { className: 'tin', autoFocus: true, value: name, maxLength: 60, 'aria-label': 'New name', onChange: function (e) { setName(e.target.value); }, onKeyDown: function (e) { if (e.key === 'Enter') save(); } }),
        h(D.Button, { variant: 'primary', size: 'sm', onClick: save }, 'Save'))
        : h('ul', null, items.map(function (it) {
          return h('li', { key: it[0] }, h('button', { type: 'button', role: 'menuitem', className: 'mi', onClick: it[0] === 'rename' ? function () { setName(l.name); } : act(it[2]) }, it[1]));
        }).concat([h('li', { key: 'rm', className: 'danger' }, h('button', { type: 'button', role: 'menuitem', className: 'mi', onClick: act(function () { p.remove(i); }) }, 'Remove'))]))));
  }
  function menuEntry(key, name, url, pin) {
    return h('li', { key: key },
      h('a', { href: url, rel: 'noreferrer', title: url }, h('b', null, name), h('small', null, domain(url))),
      pin ? h('button', { type: 'button', className: 'pin', onClick: pin, 'aria-label': 'Add ' + name + ' to the row' }, '+ Row') : null);
  }
  function NeedBookmarks(p) {
    return h('section', null,
      h('p', { className: 'hint' }, p.text || 'Show your other bookmarks here. The browser asks you once; nothing leaves this page.'),
      h('div', { className: 'row' }, h(D.Button, { variant: 'secondary', size: 'sm', onClick: function () { askBookmarks(p.toast, p.ok); } }, 'Use bookmarks')));
  }
  // a folder button's menu: what's in the folder right now, its subfolders as sections
  // nested folders as an accordion: links first, then each folder, which opens in place
  function FolderTree(p) {
    var kids = p.node.children || [], links = [], dirs = [];
    kids.forEach(function (n) { if (n.url) { var u = safeUrl(n.url); if (u) links.push({ id: String(n.id), name: (n.title || domain(u)).slice(0, 60), url: u }); } else if (n.children) dirs.push(n); });
    if (!links.length && !dirs.length) return h('p', { className: 'hint' }, 'Empty');
    return h('div', { className: 'ftree', style: { '--d': p.depth } },
      links.length ? h('ul', null, links.map(function (b) { return menuEntry(b.id, b.name, b.url, null); })) : null,
      dirs.map(function (d) { return h(FolderNode, { key: d.id, node: d, depth: p.depth }); }));
  }
  function count(n) { return (n.children || []).reduce(function (c, k) { return c + (k.url ? 1 : count(k)); }, 0); }
  function FolderNode(p) {
    var st = useState(false), open = st[0], setOpen = st[1];
    return h('div', { className: 'fnode' + (open ? ' open' : '') },
      h('button', { type: 'button', className: 'fhead', 'aria-expanded': open, onClick: function () { setOpen(!open); } },
        h('i', null, open ? '\u2212' : '+'), h('span', null, (p.node.title || 'Folder') + '/'), h('small', null, count(p.node))),
      open ? h(FolderTree, { node: p.node, depth: p.depth + 1 }) : null);
  }
  function FolderMenu(p) {
    var ps = useState(hasBookmarksApi()), allowed = ps[0], setAllowed = ps[1];
    var data = useBookmarks(allowed), f = data && data.folders[p.fid];
    var got = f ? folderSections(f, 300) : null;
    return h(Pop, { cls: 'pop-menu', style: { left: p.left + 'px' } }, h('div', { className: 'tb-menu fm', role: 'dialog', 'aria-label': p.name + ' folder' },
      h('h5', { className: 'fm-t' }, p.name + '/'),
      !allowed ? h(NeedBookmarks, { toast: p.toast, ok: function () { setAllowed(true); }, text: 'This button opens a bookmark folder. Allow reading bookmarks to see what is inside.' })
        : !data ? h('p', { className: 'hint' }, 'Reading bookmarks...')
        : !f ? h('p', { className: 'hint' }, 'This folder is gone from your bookmarks.')
        : !got.sections.length ? h('p', { className: 'hint' }, 'Nothing in this folder yet.')
        : p.view === 'sections' ? got.sections.map(function (sct, k) {
          return h('section', { key: k }, sct.title ? h('h5', null, sct.title) : null,
            h('ul', null, sct.links.map(function (b) { return menuEntry(b.id, b.name, b.url, null); })));
        }) : h(FolderTree, { node: f.node, depth: 0 }),
      got && got.full ? h('p', { className: 'hint' }, 'Showing the first 300.') : null));
  }
  function MoreMenu(p) {
    var ps = useState(hasBookmarksApi()), allowed = ps[0], setAllowed = ps[1];
    var qs = useState(''), q = qs[0], setQ = qs[1];
    var data = useBookmarks(allowed), list = data && data.items;
    var inRow = {}, inFolder = {};
    p.links.forEach(function (l) { if (l.folder) inFolder[l.fid] = true; else { if (l.bid) inRow[l.bid] = true; inRow['u:' + l.url] = true; } });
    var needle = q.trim().toLowerCase();
    var rest = (list || []).filter(function (b) { return !inRow[b.id] && !inRow['u:' + b.url] && !b.anc.some(function (a) { return inFolder[a]; }); });
    if (needle) rest = rest.filter(function (b) { return (b.name + ' ' + b.url + ' ' + b.path).toLowerCase().indexOf(needle) >= 0; });
    var extra = rest.length - SHOW_MAX; rest = rest.slice(0, SHOW_MAX);
    var groups = [], byPath = {};
    rest.forEach(function (b) { if (!byPath[b.path]) { byPath[b.path] = []; groups.push(b.path); } byPath[b.path].push(b); });
    var spillLinks = p.spill.filter(function (l) { return !l.folder; }), spillFolders = p.spill.filter(isFolder);
    return h(Pop, { cls: 'pop-menu' }, h('div', { className: 'tb-menu', role: 'dialog', 'aria-label': 'More bookmarks' },
      spillLinks.length ? h('section', null, h('h5', null, 'In the row, no room'), h('ul', null, spillLinks.map(function (l, i) { return menuEntry('s' + i, l.name, l.url, null); }))) : null,
      spillFolders.map(function (l) {
        var f = data && data.folders[l.fid], got = f ? folderSections(f, 60) : null;
        return h('section', { key: 'f' + l.fid }, h('h5', null, l.name + '/'),
          !got ? h('p', { className: 'hint' }, allowed ? (data ? 'This folder is gone from your bookmarks.' : 'Reading bookmarks...') : 'Allow bookmarks below to open this folder.')
            : !got.sections.length ? h('p', { className: 'hint' }, 'Nothing in this folder yet.')
            : got.sections.map(function (sct, k) {
              return h('div', { key: k }, sct.title ? h('h5', null, sct.title) : null, h('ul', null, sct.links.map(function (b) { return menuEntry(l.fid + b.id, b.name, b.url, null); })));
            }));
      }),
      !allowed ? h(NeedBookmarks, { toast: p.toast, ok: function () { setAllowed(true); } })
        : !list ? h('p', { className: 'hint' }, 'Reading bookmarks...')
        : h('section', null,
          h('input', { className: 'tin wide', value: q, autoFocus: true, placeholder: 'Search bookmarks', 'aria-label': 'Search bookmarks', onChange: function (e) { setQ(e.target.value); } }),
          groups.length ? null : h('p', { className: 'hint' }, needle ? 'Nothing matches.' : 'Every bookmark is already in the row.'),
          groups.map(function (g) {
            return h('div', { key: g || '-' }, h('h5', null, g || 'Bookmarks'),
              h('ul', null, byPath[g].map(function (b) { return menuEntry(b.id, b.name, b.url, function () { p.setLinks(p.links.concat([{ name: b.name, url: b.url, bid: b.id }])); p.toast('Added ' + b.name); }); })));
          }),
          extra > 0 ? h('p', { className: 'hint' }, extra + ' more. Search to find them.') : null),
      h('div', { className: 'row mfoot' },
        h(D.Button, { variant: 'quiet', size: 'sm', onClick: p.onAdd }, '+ Add'),
        p.links.length ? h(D.Button, { variant: 'quiet', size: 'sm', onClick: p.onEdit }, 'Edit row') : null)));
  }
  function BookmarkPicker(p) {
    var ps = useState(hasBookmarksApi()), allowed = ps[0], setAllowed = ps[1];
    var qs = useState(''), q = qs[0], setQ = qs[1];
    var data = useBookmarks(allowed), list = data && data.items;
    var picked = {}, pickedF = {};
    p.links.forEach(function (l) { if (l.folder) pickedF[l.fid] = true; else if (l.bid) picked[l.bid] = true; });
    function ask() { askBookmarks(p.toast, function () { setAllowed(true); }); }
    function forget() {
      chrome.permissions.remove({ permissions: ['bookmarks'] }).then(function () { setAllowed(false); p.toast('Bookmark access removed. Your shortcuts stay.'); });
    }
    if (!allowed) {
      return h('div', { className: 'bmk' }, h('p', { className: 'hint' }, 'Pick shortcuts and folders from your bookmarks. The browser asks you once to allow reading them; nothing leaves this page.'),
        h('div', { className: 'row' }, h(D.Button, { variant: 'secondary', size: 'sm', onClick: ask }, 'Use bookmarks')));
    }
    if (!list) return h('p', { className: 'hint' }, 'Reading bookmarks...');
    var needle = q.trim().toLowerCase();
    var shown = needle ? list.filter(function (b) { return (b.name + ' ' + b.url + ' ' + b.path).toLowerCase().indexOf(needle) >= 0; }) : list;
    var more = shown.length - SHOW_MAX; shown = shown.slice(0, SHOW_MAX);
    var groups = [], byPath = {}, pidOf = {};
    shown.forEach(function (b) { if (!byPath[b.path]) { byPath[b.path] = []; groups.push(b.path); pidOf[b.path] = b.pid; } byPath[b.path].push(b); });
    function toggle(b, on) {
      if (on) p.setLinks(p.links.concat([{ name: b.name, url: b.url, bid: b.id }]));
      else p.setLinks(p.links.filter(function (l) { return l.bid !== b.id; }));
    }
    function toggleF(f, on) {
      if (on) p.setLinks(p.links.concat([{ name: f.name, fid: f.id, folder: true }]));
      else p.setLinks(p.links.filter(function (l) { return !(l.folder && l.fid === f.id); }));
    }
    var count = Object.keys(picked).length + Object.keys(pickedF).length;
    return h('div', { className: 'bmk' },
      h('div', { className: 'bmk-top' },
        h('input', { className: 'tin wide', value: q, placeholder: 'Search ' + list.length + ' bookmarks', 'aria-label': 'Search bookmarks', onChange: function (e) { setQ(e.target.value); } }),
        h('small', null, count + ' on the page')),
      list.length ? null : h('p', { className: 'hint' }, 'No bookmarks with a web address yet.'),
      groups.map(function (g) {
        var f = data.folders[pidOf[g]];
        return h('div', { key: g || '-', className: 'bmk-g' },
          h('div', { className: 'bmk-h' }, h('h5', null, g || 'Bookmarks'),
            f ? h(D.Check, { checked: !!pickedF[f.id], onChange: function (e) { toggleF(f, e.target.checked); } }, h('small', null, 'Folder button')) : null),
          byPath[g].map(function (b) {
            return h(D.Check, { key: b.id, checked: !!picked[b.id], onChange: function (e) { toggle(b, e.target.checked); } },
              h('span', { className: 'bmk-n' }, h('b', null, b.name), h('small', null, domain(b.url))));
          }));
      }),
      more > 0 ? h('p', { className: 'hint' }, more + ' more. Search to find them.') : null,
      h('div', { className: 'row' }, count ? h(D.Button, { variant: 'quiet', size: 'sm', onClick: function () { p.setLinks(p.links.filter(function (l) { return !l.bid && !l.folder; })); } }, 'Clear picked') : null,
        h(D.Button, { variant: 'quiet', size: 'sm', onClick: forget }, 'Stop reading bookmarks')));
  }

  // ---- settings controls ------------------------------------------------------
  // The panel's own controls, drawn here rather than taken from the library, so every row has the
  // same height, the same outline and the same filled selection.
  function Opt(p) { // a row of choices; the chosen one is filled
    var refs = useRef([]), n = p.options.length;
    return h('div', { className: 'opts' + (p.grid ? ' grid' : ''), role: 'radiogroup', 'aria-label': p.label, style: p.grid ? { gridTemplateColumns: 'repeat(' + p.grid + ', 1fr)' } : null }, p.options.map(function (o, i) {
      var on = o.v === p.value;
      return h('button', {
        key: o.v, type: 'button', role: 'radio', 'aria-checked': on, tabIndex: on || (i === 0 && !p.options.some(function (x) { return x.v === p.value; })) ? 0 : -1,
        ref: function (el) { refs.current[i] = el; }, className: 'op' + (on ? ' on' : ''), style: o.style, title: o.title,
        onClick: function () { p.onChange(o.v); },
        onKeyDown: function (e) {
          var d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0; if (!d) return;
          e.preventDefault(); var j = (i + d + n) % n; p.onChange(p.options[j].v); refs.current[j] && refs.current[j].focus();
        }
      }, o.label);
    }));
  }
  function Tog(p) { // on or off
    return h('button', { type: 'button', role: 'switch', 'aria-checked': !!p.on, 'aria-label': p.label, className: 'tog' + (p.on ? ' on' : ''), onClick: function () { p.onChange(!p.on); } }, h('i'));
  }
  function Meter(p) { // a number, as a row of ticks: press or drag along it, or use the arrow keys
    var ref = useRef(null), N = 20;
    var fmt = p.format ? p.format(p.value) : String(p.value);
    function clamp(v) { return Math.max(p.min, Math.min(p.max, +(Math.round(v / p.step) * p.step).toFixed(4))); }
    function from(x) { var r = ref.current.getBoundingClientRect(), f = Math.max(0, Math.min(1, (x - r.left) / r.width)); var v = clamp(p.min + f * (p.max - p.min)); if (v !== p.value) p.onChange(v); }
    var on = Math.round((p.value - p.min) / (p.max - p.min) * N);
    return h('div', { className: 'meter' },
      h('div', {
        ref: ref, className: 'mt', role: 'slider', tabIndex: 0, 'aria-label': p.label, 'aria-valuemin': p.min, 'aria-valuemax': p.max, 'aria-valuenow': p.value, 'aria-valuetext': fmt,
        onPointerDown: function (e) { if (e.button) return; e.preventDefault(); ref.current.focus(); ref.current.setPointerCapture(e.pointerId); from(e.clientX); },
        onPointerMove: function (e) { if (ref.current.hasPointerCapture(e.pointerId)) from(e.clientX); },
        onKeyDown: function (e) {
          var d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
          if (e.key === 'Home') d = -1e9; if (e.key === 'End') d = 1e9; if (!d) return;
          e.preventDefault(); p.onChange(clamp(p.value + d * p.step));
        }
      }, Array.apply(null, Array(N)).map(function (_, i) { return h('i', { key: i, className: i < on ? (i === on - 1 ? 'on end' : 'on') : '' }); })),
      h('output', { className: 'mv' }, fmt));
  }
  function Pick(p) { // a short menu, for lists too long to show as a row
    var o = useState(false), open = o[0], setOpen = o[1], up = useState(false), ref = useRef(null);
    var cur = p.options.find(function (x) { return x.v === p.value; }) || p.options[0];
    useEffect(function () {
      if (!open) return;
      var r = ref.current.getBoundingClientRect(); up[1](r.bottom + p.options.length * 34 + 16 > innerHeight);
      function off(e) { if (ref.current && !ref.current.contains(e.target)) setOpen(false); }
      function key(e) { if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); } }
      addEventListener('pointerdown', off, true); addEventListener('keydown', key, true);
      return function () { removeEventListener('pointerdown', off, true); removeEventListener('keydown', key, true); };
    }, [open]);
    function step(d) { var i = p.options.indexOf(cur), j = Math.max(0, Math.min(p.options.length - 1, i + d)); p.onChange(p.options[j].v); }
    return h('div', { className: 'pick' + (open ? ' open' : '') + (up[0] ? ' up' : ''), ref: ref },
      h('button', {
        type: 'button', className: 'pk', 'aria-haspopup': 'listbox', 'aria-expanded': open, 'aria-label': p.label + ': ' + cur.label,
        onClick: function () { setOpen(!open); },
        onKeyDown: function (e) { if (e.key === 'ArrowDown') { e.preventDefault(); step(1); } else if (e.key === 'ArrowUp') { e.preventDefault(); step(-1); } }
      }, h('span', { style: cur.style }, cur.label), h('svg', { viewBox: '0 0 12 12', width: 12, height: 12, 'aria-hidden': true }, h('path', { d: 'M3 4.5 6 7.5 9 4.5', fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round' }))),
      open ? h('ul', { className: 'pl', role: 'listbox', 'aria-label': p.label }, p.options.map(function (x) {
        return h('li', { key: x.v, role: 'option', 'aria-selected': x.v === p.value, className: x.v === p.value ? 'on' : '', onClick: function () { p.onChange(x.v); setOpen(false); }, style: x.style }, x.label);
      })) : null);
  }
  function opts(list) { return list.map(function (x) { return Array.isArray(x) ? { v: x[0], label: x[1] } : { v: x, label: x }; }); }

  // ---- settings data --------------------------------------------------------
  var SEARCH_STYLES = ['Brackets', 'Cells', 'Ruler', 'Prompt', 'Crop marks', 'Tab', 'Bare'];
  var INTROS = ['Field', 'Quick', 'None'];
  var INTRO_TEXT = {
    Field: 'Each background builds itself first: stars ignite, the rain starts, the fire catches, the planets are set on their orbits. Then the page arrives.',
    Quick: 'The same, at double speed.',
    None: 'Everything is there at once.'
  };
  var SPACE = { Tight: 6, Normal: 12, Roomy: 20 };
  // what the amount control changes, for each background
  var AMOUNT = { drift: 'How thick the fog is', night: 'How many stars', rain: 'How heavy the rain is', tide: 'How high the waves run', contour: 'How many height lines', snow: 'How much snow falls', koi: 'How many koi', embers: 'How many sparks fly', orbit: 'How many stars and rocks', aurora: 'How bright the lights are', ball: 'How dense the dots are', hole: 'How many stars' };
  var CLOCK_CHANGE = [['plain', 'None'], ['roll', 'Roll'], ['dither', 'Dither'], ['dissolve', 'Dissolve'], ['scramble', 'Scramble'], ['flap', 'Split-flap']];
  var CLOCK_TEXT = { plain: 'Digits swap at once', roll: 'Digits roll over', dither: 'A changing digit passes through dither', dissolve: 'The old digit breaks into the background\u2019s characters', scramble: 'The digit shuffles before it settles', flap: 'Digits flip like a departures board' };
  var FACES = {
    sans: { font: '"Geist", system-ui, sans-serif', weight: 550, ls: -0.055 },
    mono: { font: '"Geist Mono", ui-monospace, monospace', weight: 500, ls: -0.06 },
    pixel: { font: '"Geist Pixel Square", "Geist Mono", monospace', weight: 400, ls: 0 },
    serif: { font: '"Geist Serif", Georgia, serif', weight: 400, ls: -0.035 }
  };
  var FACE_OPTS = { Sans: 'sans', Mono: 'mono', Pixel: 'pixel', Serif: 'serif' };
  function shrinkImage(file) {
    return new Promise(function (ok, no) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var k = Math.min(1, 320 / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        ok({ src: c.toDataURL('image/png'), ratio: c.width + ' / ' + c.height });
      };
      img.onerror = no; img.src = url;
    });
  }
  // colour is chosen per background; Dithergrain stays one ink
  var MONO_ONLY = { ball: true, bare: true, 'ball-globe': true, 'ball-horizon': true, 'ball-cradle': true, 'ball-moon': true, 'ball-lantern': true };
  function colorOf(s, field) { if (MONO_ONLY[field]) return 'mono'; var c = s.colors && s.colors[field]; return c === 'mono' || c === 'color' ? c : (s.color === 'mono' ? 'mono' : 'color'); }
  function amountOf(s, field) { var a = s.amount && s.amount[field]; return typeof a === 'number' && isFinite(a) ? a : s.density; }
  function dateText(s, d) {
    if (s.dateFmt === 'iso') return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    if (s.dateFmt === 'num') return d.toLocaleDateString();
    if (s.dateFmt === 'short') return d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
    return d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
  }
  function hasSessionsApi() { return isExt && chrome.permissions; }

  // ---- settings panel: a sheet down the right side, sections in a rail ----------
  // every permission the extension can hold, what it is for, and whether Chrome has granted it
  var PERMS = [
    { p: 'storage', why: 'Saves your settings on this computer', always: true },
    { o: 'https://api.open-meteo.com/*', why: 'Weather, from Open-Meteo', always: true },
    { p: 'bookmarks', why: 'Import shortcuts from your bookmarks' },
    { p: 'tabs', why: 'Find open tabs from the search box' },
    { p: 'history', why: 'Find pages you visited from the search box' },
    { p: 'sessions', why: 'Recently closed tabs' },
    { o: 'https://suggestqueries.google.com/*', why: 'Live search suggestions' },
    { o: 'https://calendar.google.com/*', why: 'Google Calendar events for the calendar widget' }
  ];
  function PermList(p) {
    var st = useState({}), got = st[0], set = st[1], api = isExt && chrome.permissions;
    function load() { if (!api) return; chrome.permissions.getAll().then(function (a) { var g = {}; (a.permissions || []).forEach(function (x) { g[x] = 1; }); (a.origins || []).forEach(function (x) { g[x] = 1; }); set(g); }); }
    useEffect(load, []);
    return p.group('Permissions', PERMS.map(function (x) {
      var k = x.p || x.o, on = x.always || got[k];
      return p.row(x.p ? x.p : x.o.replace('https://', '').replace('/*', ''), x.why, x.always ? h('span', { className: 'ptag' }, 'Always') :
        h('button', { type: 'button', className: 'sbtn', disabled: !api, onClick: function () {
          var q = x.p ? { permissions: [x.p] } : { origins: [x.o] };
          (on ? chrome.permissions.remove(q) : chrome.permissions.request(q)).then(function () { load(); p.toast(on ? 'Removed' : 'Allowed'); }, function () { p.toast('Chrome did not allow it'); });
        } }, !api ? 'Extension only' : on ? 'Remove' : 'Allow'));
    }));
  }

  function Settings(p) {
    var s = p.s, set = p.set;
    var tab = useState('Background'), cur = tab[0], setCur = tab[1];
    var cs = useState(''), city = cs[0], setCity = cs[1];
    var bs = useState(false), busy = bs[0], setBusy = bs[1];
    var fileRef = useRef(null), bodyRef = useRef(null), adv = s.advanced;
    // one row: label and hint on the left, the control on the right; wide controls go under the label
    function row(label, hint, ctl, wide) { return h('div', { className: 'r' + (wide ? ' wide' : ''), key: label }, h('div', { className: 'rl' }, h('b', null, label), hint ? h('small', null, hint) : null), h('div', { className: 'rc' }, ctl)); }
    function group(title, rows) { rows = rows.filter(Boolean); return rows.length ? h('section', { className: 'grp', key: title || rows.length }, title ? h('h4', null, title) : null, h('div', { className: 'card' }, rows)) : null; }
    function patch(key, v) { var o = {}; o[key] = v; set(o); }
    function hk(k) { return String(k).replace(/([A-Z])/g, ' $1').toLowerCase(); }
    function opt(key, list, grid) { return h(Opt, { label: hk(key), options: opts(list), value: s[key], grid: grid, onChange: function (v) { patch(key, v); } }); }
    function tog(key, label) { return h(Tog, { on: !!s[key], label: label, onChange: function (v) { patch(key, v); } }); }
    function pick(key, list, label) { return h(Pick, { label: label || hk(key), options: opts(list), value: s[key], onChange: function (v) { patch(key, v); } }); }
    function rmeter(el, changed, reset) { return h('div', { className: 'mrow' }, el, h('button', { type: 'button', className: 'mreset', disabled: !changed, title: 'Back to default', 'aria-label': 'Reset to default', onClick: reset }, '\u21ba')); }
    function meter(key, min, max, step, fmt, label) { var d = DEFAULTS[key], same = s[key] === d || s[key] == null; return h('div', { className: 'mrow' }, h(Meter, { label: label || hk(key), value: s[key], min: min, max: max, step: step, format: fmt, onChange: function (v) { patch(key, v); } }), h('button', { type: 'button', className: 'mreset', disabled: same, title: 'Back to default (' + (fmt ? fmt(d) : d) + ')', 'aria-label': 'Reset ' + (label || hk(key)) + ' to default', onClick: function () { patch(key, d); } }, '\u21ba')); }
    function face(key) { return h(Pick, { label: 'Font', value: s[key], options: Object.keys(FACE_OPTS).map(function (k) { var f = FACES[FACE_OPTS[k]]; return { v: FACE_OPTS[k], label: k, style: { fontFamily: f.font } }; }), onChange: function (v) { patch(key, v); } }); }
    function btn(label, on, extra) { return h('button', { type: 'button', className: 'sbtn' + (extra ? ' ' + extra : ''), onClick: on }, label); }
    function findCity() {
      if (!city.trim()) return;
      setBusy(true);
      fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&name=' + encodeURIComponent(city.trim().slice(0, 80)), { credentials: 'omit', referrerPolicy: 'no-referrer' })
        .then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function (d) {
          var r = d && d.results && d.results[0];
          if (!r || !isFinite(r.latitude) || !isFinite(r.longitude)) { p.toast('No place called ' + city.trim()); return; }
          var name = String(r.name || city.trim()).slice(0, 80);
          set({ city: { name: name, lat: +r.latitude, lon: +r.longitude }, showWeather: true }); setCity(''); p.toast('Weather set to ' + name);
        })
        .catch(function () { p.toast('Weather service unreachable'); })
        .then(function () { setBusy(false); });
    }
    function exportAll() {
      var blob = new Blob([JSON.stringify(s, null, 2)], { type: 'application/json' }), a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'dithergrain-tab.json'; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    }
    function importAll(e) {
      var f = e.target.files[0]; if (!f) return;
      if (f.size > 4e6) { p.toast('That file is too big for a settings file'); e.target.value = ''; return; }
      f.text().then(function (t) { var o = JSON.parse(t); if (!o || typeof o !== 'object' || Array.isArray(o)) throw 0; set(migrate(clean(o))); p.toast('Settings imported'); })
        .catch(function () { p.toast('That file is not a settings file'); });
      e.target.value = '';
    }
    function perm(key, perms, origins) { return function (on) {
      if (!on) { patch(key, false); return; }
      if (!isExt || !chrome.permissions) { patch(key, true); return; }
      chrome.permissions.request({ permissions: perms, origins: origins || [] }).then(function (ok) { if (ok) patch(key, true); else p.toast('Chrome did not allow it'); }, function () { p.toast('Chrome did not allow it'); });
    }; }
    // recently closed tabs need Chrome's "sessions" permission, asked for when you turn the list on
    function toggleRecent(on) {
      if (!on) { set({ recent: false }); return; }
      if (!hasSessionsApi()) { p.toast('Recently closed tabs work in the extension only'); return; }
      chrome.permissions.request({ permissions: ['sessions'] }).then(function (ok) {
        if (ok) set({ recent: true }); else p.toast('Chrome did not allow reading recently closed tabs');
      }, function () { p.toast('Chrome did not allow reading recently closed tabs'); });
    }
    var LOGOS = [['grain', 'Dithergrain'], ['helium', 'Helium'], ['chrome', 'Chrome'], ['word', 'Word'], ['image', 'Your image']];
    var fieldOpts = FIELDS.map(function (f) { return [f.value, f.title]; });
    var amount = amountOf(s, s.field);
    var tabs = {
      Background: function () {
        return [
          h('section', { className: 'grp', key: 'bg' },
            h('div', { className: 'thumbs', role: 'radiogroup', 'aria-label': 'Background' }, FIELDS.map(function (f) {
              var on = s.field === f.value;
              return h('button', {
                key: f.value, type: 'button', role: 'radio', 'aria-checked': on, className: 'thumb' + (on ? ' on' : ''), title: f.text,
                onClick: function () { if (s.rotate !== 'Never' && s.rotate) { set({ field: f.value, rotate: 'Never' }); p.toast('Automatic change turned off'); } else set({ field: f.value }); }
              }, h(LiveThumb, { field: f.value, color: colorOf(s, f.value) === 'color', cell: s.cell, amount: amountOf(s, f.value), align: s.align }), h('span', { className: 'tn' }, f.title));
            })),
            h('p', { className: 'hint' }, (FIELDS.find(function (f) { return f.value === s.field; }) || FIELDS[0]).text)),
          group('Look', [
            s.field === 'drift' && colorOf(s, s.field) === 'color' ? row('Scheme', null, h(Opt, { label: 'Scheme', options: opts([['dusk', 'Dusk'], ['ember', 'Ember'], ['sea', 'Sea'], ['moss', 'Moss'], ['rose', 'Rose'], ['aurora', 'Aurora']]), value: s.driftScheme || 'dusk', onChange: function (v) { set({ driftScheme: v }); } })) : null,
            MONO_ONLY[s.field] ? row('Color', 'Mono only') : row('Color', null, h(Opt, { label: 'Color', options: opts([['mono', 'Monochrome'], ['color', 'Color']]), value: colorOf(s, s.field), onChange: function (v) { var c = Object.assign({}, s.colors); c[s.field] = v; set({ colors: c }); } })),
            row('Amount', AMOUNT[s.field], rmeter(h(Meter, { label: 'Amount', value: amount, min: 0, max: 100, step: 5, format: function (v) { return v + '%'; }, onChange: function (v) { var a = Object.assign({}, s.amount); a[s.field] = v; set({ amount: a }); } }), s.amount && s.amount[s.field] != null, function () { var a = Object.assign({}, s.amount); delete a[s.field]; set({ amount: a }); })),
            row('Speed', null, meter('speed', 0, 10, 1)),
            adv ? row('Resolution', null, rmeter(h(Meter, { label: 'Resolution', value: 30 - s.cell, min: 8, max: 22, step: 1, format: function (v) { return Math.round(1200 / (30 - v)) + '%'; }, onChange: function (v) { patch('cell', 30 - v); } }), s.cell !== DEFAULTS.cell, function () { patch('cell', DEFAULTS.cell); })) : null,
            row('Light under the pointer', null, tog('pointer', 'Light under the pointer')),
            row('Click effects', null, tog('press', 'Click effects')),
            adv ? row('Ripples', null, tog('ripples', 'Ripples')) : null
          ]),
          group('Glass', [
            row('Behind text', null, opt('pane', [['glass', 'Frosted glass'], ['plain', 'Plain']])),
            s.pane === 'glass' ? row('Frost', null, meter('frost', 0, 100, 5, function (v) { return v + '%'; })) : null,
            s.pane === 'glass' ? row('Tint', null, meter('tint', 0, 100, 5, function (v) { return v + '%'; })) : null,
            s.pane === 'glass' ? row('Grain', null, meter('glassGrain', 0, 100, 5, function (v) { return v + '%'; })) : null
          ]),
          group('Change by itself', [
            row('Change', null, pick('rotate', [['Never', 'Never'], ['Each tab', 'Each tab'], ['Hourly', 'Every hour'], ['Daily', 'Every day'], ['By time', 'By time of day']], 'Change')),
            s.rotate === 'By time' ? row('By day', null, pick('dayField', fieldOpts, 'By day')) : null,
            s.rotate === 'By time' ? row('By night', null, pick('nightField', fieldOpts, 'By night')) : null,
            s.rotate === 'By time' ? row('Day starts', null, h('input', { type: 'time', className: 'tin time', value: s.dayAt, 'aria-label': 'Day starts', onChange: function (e) { if (/^\d\d:\d\d$/.test(e.target.value)) { if (e.target.value === s.nightAt) { p.toast && p.toast('Day and night need different start times'); return; } set({ dayAt: e.target.value }); } } })) : null,
            s.rotate === 'By time' ? row('Night starts', null, h('input', { type: 'time', className: 'tin time', value: s.nightAt, 'aria-label': 'Night starts', onChange: function (e) { if (/^\d\d:\d\d$/.test(e.target.value)) { if (e.target.value === s.dayAt) { p.toast && p.toast('Day and night need different start times'); return; } set({ nightAt: e.target.value }); } } })) : null
          ])
        ];
      },
      Layout: function () {
        return [
          group('', [
            row('Scale', null, meter('uiScale', 60, 140, 5, function (v) { return v + '%'; }, 'Scale')),
            row('Position', null, opt('align', [['left', 'Left'], ['center', 'Center'], ['right', 'Right']])),
            adv ? row('Height', null, opt('valign', [['top', 'Top'], ['middle', 'Middle'], ['bottom', 'Bottom']])) : null,
            adv ? row('Spacing', null, opt('gap', ['Tight', 'Normal', 'Roomy'])) : null,
            row('Clear space', null, opt('space', ['Tight', 'Normal', 'Roomy'])),
            row('Focus mode', null, tog('focus', 'Focus mode'))
          ])
        ];
      },
      Center: function () {
        return [
          group('', [row('Center piece', null, opt('hero', [['clock', 'Clock'], ['greeting', 'Greeting'], ['logo', 'Logo'], ['minimal', 'Nothing']]))]),
          s.hero === 'clock' ? group('Clock', [
            row('Font', null, face('clock')),
            row('Weight', null, meter('clockWeight', 0, 900, 50, function (v) { return v ? String(v) : 'Auto'; }, 'Weight')),
            row('Change', CLOCK_TEXT[s.clockStyle], pick('clockStyle', CLOCK_CHANGE, 'Change')),
            row('Hours', null, opt('hours', [['12 h', '12 h'], ['24 h', '24 h']])),
            row('Seconds', null, tog('seconds', 'Seconds')),
            row('Size', null, meter('heroSize', 40, 160, 5, function (v) { return v + '%'; }, 'Size'))
          ]) : null,
          s.hero === 'greeting' ? group('Greeting', [
            row('Your name', null, h('input', { className: 'tin', value: s.userName, maxLength: 24, placeholder: 'Name', 'aria-label': 'Your name', onChange: function (e) { set({ userName: e.target.value }); } })),
            row('Lines', null, opt('greetLines', [['one', 'Fit one line'], ['two', 'Wrap']])),
            row('Font', null, face('greetFace')),
            row('Weight', null, meter('greetWeight', 0, 900, 50, function (v) { return v ? String(v) : 'Auto'; }, 'Weight')),
            row('Time under it', null, tog('greetClock', 'Time under it')),
            s.greetClock ? row('Hours', null, opt('hours', [['12 h', '12 h'], ['24 h', '24 h']])) : null,
            row('Size', null, meter('heroSize', 40, 160, 5, function (v) { return v + '%'; }, 'Size'))
          ]) : null,
          s.hero === 'logo' ? group('Logo', [
            row('Logo', null, pick('logoKind', LOGOS, 'Logo')),
            s.logoKind === 'word' ? row('Word', null, h('input', { className: 'tin', value: s.logoText, maxLength: 18, 'aria-label': 'Word', onChange: function (e) { set({ logoText: e.target.value }); } })) : null,
            s.logoKind === 'word' ? row('Font', null, face('logoFace')) : null,
            s.logoKind === 'word' ? row('Weight', null, meter('logoWeight', 0, 900, 50, function (v) { return v ? String(v) : 'Auto'; }, 'Weight')) : null,
            s.logoKind === 'helium' || s.logoKind === 'chrome' ? row('Wordmark', null, tog('logoWord', 'Wordmark')) : null,
            s.logoKind === 'image' ? row('Picture', s.logoImage ? 'Set' : 'None yet', h('div', { className: 'row' },
              h(D.FileDrop, { accept: 'image/*', onFile: function (f) { shrinkImage(f).then(function (r) { set({ logoImage: r }); p.toast('Logo set'); }, function () { p.toast('That file is not an image'); }); } }, s.logoImage ? 'Replace' : 'Pick'),
              s.logoImage ? btn('Remove', function () { set({ logoImage: null }); }) : null)) : null,
            row('Size', null, meter('heroSize', 40, 160, 5, function (v) { return v + '%'; }, 'Size'))
          ]) : null
        ];
      },
      'Date and weather': function () {
        var d = new Date();
        return [
          group('', [
            row('Date', null, tog('showDate', 'Date')),
            s.showDate ? row('Date format', dateText(s, d), pick('dateFmt', [['long', 'Long'], ['short', 'Short'], ['num', 'Numbers'], ['iso', 'ISO']], 'Date format')) : null,
            row('Time', null, tog('infoTime', 'Time')),
            row('Weather', 'Open-Meteo', tog('showWeather', 'Weather')),
            s.showWeather ? row('City', s.city ? s.city.name : 'Not set', h('div', { className: 'row' },
              h('input', { className: 'tin', value: city, placeholder: 'City', 'aria-label': 'City', onChange: function (e) { setCity(e.target.value); }, onKeyDown: function (e) { if (e.key === 'Enter') findCity(); } }),
              btn(busy ? 'Finding' : 'Set', findCity))) : null,
            s.showWeather ? row('Units', null, opt('units', [['C', '\u00b0C'], ['F', '\u00b0F']])) : null,
            row('Place', null, opt('infoPlace', [['corner', 'Top corner'], ['center', 'Center'], ['off', 'Off']])),
            s.infoPlace === 'corner' ? row('Corner', null, opt('infoSide', [['left', 'Left'], ['right', 'Right']])) : null,
            row('Font', null, face('infoFace')),
            row('Style', null, pick('infoStyle', [['plain', 'Plain'], ['brackets', 'Brackets'], ['cells', 'Cells'], ['ledger', 'Ledger'], ['prompt', 'Prompt'], ['meters', 'Meters'], ['tab', 'Tab']], 'Style'))
          ]),
          group('Corners', [h('div', { key: 'cb', className: 'cyc-pick two' }, [['showName', 'Name', 'bottom left'], ['hints', 'Key legend', 'bottom'], ['btnFocus', 'Focus button', 'bottom right'], ['btnSettings', 'Settings button', 'or press ,']].map(function (c) {
            var on = !!s[c[0]];
            return h('label', { key: c[0], className: 'cbx' + (on ? ' on' : '') }, h('input', { type: 'checkbox', checked: on, onChange: function () { patch(c[0], !on); } }), h('i', { 'aria-hidden': true }, on ? '\u00d7' : ''), h('span', null, c[1]), h('small', null, c[2]));
          }))])
        ];
      },
      Search: function () {
        return [
          group('', [
            row('Search box', null, tog('showSearch', 'Search box')),
            row('Style', null, pick('searchStyle', SEARCH_STYLES, 'Style')),
            row('Place', null, opt('searchPlace', [['with', 'With clock'], ['top', 'Top'], ['center', 'Center'], ['bottom', 'Bottom']])),
            s.searchPlace !== 'with' ? row('Align', null, opt('searchAlign', [['left', 'Left'], ['center', 'Center'], ['right', 'Right']])) : null,
            row('Search engine', null, pick('engine', Object.keys(ENGINES), 'Search engine')),
            row('Results', null, pick('searchPanel', ['Match'].concat(PANEL_STYLES), 'Results')),
            row('Sites and cycle', null, pick('searchSites', ['Match'].concat(PANEL_STYLES), 'Sites and cycle')),
            row('Shift+Enter cycles', 'Hold Shift, press Enter to step through the ticked sites, let go to open'),
            h('div', { key: 'cyc', className: 'cyc-pick' }, BANGS.map(function (b) {
              var cur = s.cycle && s.cycle.length ? s.cycle : ['g', 'yt', 'r', 'gpt', 'claude', 'w'], on = cur.indexOf(b.key) >= 0;
              return h('label', { key: b.key, className: 'cbx' + (on ? ' on' : '') },
                h('input', { type: 'checkbox', checked: on, onChange: function () { var n = on ? cur.filter(function (k) { return k !== b.key; }) : cur.concat([b.key]); if (n.length) set({ cycle: n }); } }),
                h('i', { 'aria-hidden': true }, on ? '\u00d7' : ''), h('span', null, b.name), h('small', null, '!' + b.key));
            })),
            adv ? row('Size', null, opt('searchSize', ['S', 'M', 'L'])) : null,
            row('Font', null, face('searchFace'))
          ]),
          group('Find as you type', [
            row('Open tabs', 'Needs permission', h(Tog, { on: !!s.findTabs, label: 'Open tabs', onChange: perm('findTabs', ['tabs']) })),
            row('History', 'Needs permission', h(Tog, { on: !!s.findHist, label: 'History', onChange: perm('findHist', ['history']) })),
            row('Recently closed', null, h(Tog, { on: !!s.findClosed, label: 'Recently closed', onChange: perm('findClosed', ['sessions']) })),
            row('Live suggestions', 'Sends typing to Google', h(Tog, { on: !!s.findLive, label: 'Live suggestions', onChange: perm('findLive', [], ['https://suggestqueries.google.com/*']) })),
            row('Paste and go', null, tog('pasteGo', 'Paste and go')),
            row('Keys', 'Ctrl/Cmd + Enter: background. Alt + Enter: all sites')
          ]),
          h('p', { className: 'hint', key: 'h' }, 'Type ! for a site, a sum such as 12*7, or 5 km to mi.')
        ];
      },
      Shortcuts: function () {
        return [
          group('', [
            row('Show shortcuts', null, tog('shortcuts', 'Show shortcuts')),
            row('Place', null, opt('linksPlace', [['top', 'Top'], ['center', 'Center']])),
            s.linksPlace === 'top' ? row('Align', null, pick('linksAlign', [['auto', 'Auto'], ['left', 'Left'], ['center', 'Center'], ['right', 'Right']], 'Align')) : null,
            row('Size', null, opt('tile', ['S', 'M', 'L'])),
            row('Style', null, pick('tileLook', [['brackets', 'Brackets'], ['cells', 'Cells'], ['plain', 'Plain'], ['underline', 'Underline'], ['terminal', 'Terminal'], ['index', 'Numbered']], 'Style')),
            row('Hide More', 'Shows again when shortcuts overflow', tog('hideMore', 'Hide More')),
            row('Folder label', null, pick('folderLook', [['slash', 'Name/'], ['plus', '+ Name'], ['chevron', 'Name \u25be'], ['plain', 'Name']], 'Folder label')),
            row('Folder opens as', null, opt('folderView', [['accordion', 'Accordion'], ['sections', 'Sections']])),
            row('Font', null, face('tileFace')),
            row('Add your own', null, btn('Add', function () { p.onClose(); p.onAdd(); }))
          ]),
          h('section', { className: 'grp', key: 'bm' }, h('h4', null, 'From bookmarks'),
            h('div', { className: 'card pad' }, h(BookmarkPicker, { links: s.links, setLinks: function (l) { set({ links: l }); }, toast: p.toast })))
        ];
      },
      Widgets: function () {
        return [
          group('', [
            row('Notes', null, tog('notes', 'Notes')),
            row('Focus timer', null, tog('timer', 'Focus timer')),
            s.timer ? row('Timer length', null, opt('timerMin', [[15, '15 min'], [25, '25 min'], [50, '50 min']])) : null,
            row('Recently closed', 'Needs permission', h(Tog, { on: !!s.recent, label: 'Recently closed', onChange: toggleRecent }))
          ]),
          h('p', { className: 'hint', key: 'h' }, 'Widgets sit on the side away from the clock. All are off until you turn them on.')
        ];
      },
      Motion: function () {
        return [
          group('Intro', [
            row('Entrance', INTRO_TEXT[s.intro], pick('intro', [['Field', 'Background'], ['Quick', 'Quick'], ['None', 'None']])),
            adv ? row('Play on', null, pick('introWhen', ['First tab', 'Every tab', 'Never'], 'Play on')) : null,
            adv ? row('Animation speed', null, meter('motion', 0.5, 2, 0.25, function (v) { return v + '\u00d7'; }, 'Animation speed')) : null,
            row('Play intro', null, btn('Play', function () { p.replay(); }))
          ]),
          group('Effects', [
            row('Frame rate', null, opt('effects', [['Full', 'Display'], ['Light', '30 fps'], ['Still', 'Still']])),
            row('On battery', null, opt('battery', [['move', 'Keep moving'], ['still', 'Hold still']])),
            row('Dither between changes', null, tog('changeAnim', 'Dither between changes')),
            row('Quiet when idle', 'After 8 s', tog('idle', 'Quiet when idle'))
          ])
        ];
      },
      Data: function () {
        return [
          h(PermList, { key: 'perm', group: group, row: row, toast: p.toast }),
          group('', [
            row('Export', null, btn('Export', exportAll)),
            row('Import', null, h(React.Fragment, null, btn('Import', function () { fileRef.current.click(); }), h('input', { ref: fileRef, type: 'file', accept: 'application/json', hidden: true, onChange: importAll }))),
            row('Reset', 'Can be undone', h(D.HoldButton, { ms: 1000, doneText: 'Reset', onDone: function () { var before = s; set(Object.assign({}, DEFAULTS)); p.undo('Settings reset', function () { set(before); }); } }, 'Hold'))
          ])
        ];
      }
    };
    useEffect(function () {
      if (!p.open) return;
      function key(e) { if (e.key === 'Escape') p.onClose(); }
      addEventListener('keydown', key); return function () { removeEventListener('keydown', key); };
    }, [p.open]);
    tabs.Widgets = function () { return h('div', null, h(window.DGWidgets.SettingsTab, { meter: meter, s: s, set: set, row: row, group: group, tog: tog, opt: opt, close: p.onClose, toast: p.toast, pickFace: function (key) { return h(Pick, { label: 'Font', value: s[key] || 'main', options: [{ v: 'main', label: 'Main clock font' }].concat(Object.keys(FACE_OPTS).map(function (k) { var f = FACES[FACE_OPTS[k]]; return { v: FACE_OPTS[k], label: k, style: { fontFamily: f.font } }; })), onChange: function (v) { patch(key, v); } }); } })); };
    var names = Object.keys(tabs);
    function jump(k) { setCur(k); if (bodyRef.current) bodyRef.current.scrollTop = 0; }
    function spy(e) { var b = e.currentTarget, best = names[0]; b.querySelectorAll('[data-sec]').forEach(function (el) { if (el.offsetTop - 24 <= b.scrollTop) best = el.getAttribute('data-sec'); }); if (b.scrollTop + b.clientHeight >= b.scrollHeight - 2) best = names[names.length - 1]; if (best !== cur) setCur(best); }
    // 2.7: Sheet. One full-height side sheet; every section stacked under a rule, an index along the top jumps between them
    return h(Gone, { show: p.open, cls: 'panelg sheetg' + (sheetSide(p.open, s) === 'left' ? ' on-left' : '') },
      h('div', { className: 'panel sheet', role: 'dialog', 'aria-label': 'Settings', 'data-object': '', 'data-own-glass': '',
        onPointerDown: function (e) { var row = e.target.closest('.o-meter, [role=slider], input[type=range]'); if (!row) return; var panel = e.currentTarget, r = row.closest('.r, .mrow') || row; r.classList.add('peeking'); panel.classList.add('peek'); var up = function () { panel.classList.remove('peek'); r.classList.remove('peeking'); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); }; addEventListener('pointerup', up); addEventListener('pointercancel', up); } },
        h('div', { className: 'shead' },
          h('div', { className: 'stop' },
            h('h2', null, 'Settings'),
            h('div', { className: 'more' }, h(Opt, { label: 'Detail', value: adv ? 'adv' : 'simple', options: [{ v: 'simple', label: 'Simple' }, { v: 'adv', label: 'Advanced' }], onChange: function (v) { set({ advanced: v === 'adv' }); } })),
            h('button', { type: 'button', className: 'px', 'aria-label': 'Close settings', onClick: p.onClose }, h('svg', { viewBox: '0 0 12 12', width: 12, height: 12, 'aria-hidden': true }, h('path', { d: 'M2.5 2.5l7 7M9.5 2.5l-7 7', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'square' })))),
          h('nav', { className: 'sidx', role: 'tablist', 'aria-label': 'Sections' }, names.map(function (k) {
            return h('button', { key: k, type: 'button', role: 'tab', 'aria-selected': cur === k, className: cur === k ? 'on' : '', onClick: function () { jump(k); } }, k.toLowerCase());
          }))),
        h('div', { className: 'pbody', ref: bodyRef },
          h('section', { key: cur, className: 'ssec', 'aria-label': cur }, h('div', { className: 'set' }, tabs[cur]())))));
  }
  // a small live preview of each background, drawn by the same engine as the page
  function LiveThumb(p) {
    var ref = useRef(null);
    useEffect(function () {
      if (!ref.current || !window.Grain || !Grain.preview) return;
      if (p.field === 'bare') return;
      document.documentElement.style.setProperty('--vw-ar', innerWidth + ' / ' + innerHeight);
      // a true miniature of the page: same aspect, cells scaled by the same factor as everything else
      var tw = ref.current.getBoundingClientRect().width || 190, k = tw / Math.max(320, innerWidth);
      var hd = Grain.preview(ref.current, p.field, { color: p.color, page: true, cell: p.cell || 12, density: (p.amount == null ? 50 : p.amount) / 100, speed: 5, align: p.align, clear: 0 });
      return function () { hd.stop(); };
    }, [p.field, p.color, p.cell, p.amount, p.align]);
    if (p.field === 'bare') return h('span', { className: 'tp tp-bare', 'aria-hidden': true }, h('pre', null, '> open\n> search cats\n> \u2588'));
    return h('span', { className: 'tp', 'aria-hidden': true }, h('canvas', { ref: ref }));
  }
  // small previews of each field, in its own characters
  var THUMB = { drift: ' .:-=+:. \n.:=+*+=:.\n :-=+=-: ', night: ' .  *   .\n   .   + \n*    .   ', rain: ' | :  | :\n : |  : |\n |  : |  ', tide: '         \n.-=*=-.  \n=*#%#*=-.', contour: ' .-=-.   \n-=   =-. \n .-=-.  =', snow: ' *  .  * \n.  *  .  \n=-=-=-=-=', koi: ' ~  ><>  \n  (@) ~  \n<><   o ~', embers: '  .  *   \n . +  . * \n=*#%@%#*=', orbit: ' .  -=-  .\n  (  @  o\n .  -=-   ', aurora: ' :=+*+=:  \n  .:=+=:. \n.-=-.._.-' };

  function AddShortcut(p) {
    var a = useState(''), b = useState('');
    function add() {
      var url = b[0].trim(); if (!url) return;
      if (!/^[a-z][\w+.-]*:/i.test(url)) url = 'https://' + url;
      url = safeUrl(url); if (!url) return; // web addresses only: no javascript:, data: or file: links
      p.add({ name: (a[0].trim() || domain(url)).slice(0, 60), url: url }); a[1](''); b[1](''); p.onClose();
    }
    return h(D.Dialog, {
      open: p.open, onClose: p.onClose, title: 'Add a shortcut',
      actions: h(D.Button, { variant: 'primary', onClick: add }, 'Add shortcut')
    }, h('div', { className: 'set' },
      h(D.Field, { label: 'Name', value: a[0], onChange: a[1] }),
      h(D.Field, { label: 'Address', value: b[0], onChange: b[1], placeholder: 'example.com', onKeyDown: function (e) { if (e.key === 'Enter') add(); } })
    ));
  }

  // ---- center piece: clock, greeting, logo or nothing ------------------------
  // 3.1: the whole interface scales with the window. 1440 x 900 is 1:1; smaller windows shrink
  // everything together, bigger ones grow it, so nothing clips or floats in empty space.
  function uz() { return window.DG_Z || 1; }
  function applyZoom() {
    var z = Math.min(innerWidth / 1440, innerHeight / 900);
    z = Math.max(0.62, Math.min(1.35, z < 1 ? Math.pow(z, 0.85) : Math.pow(z, 0.7)));
    // 3.1: 100% scale = the look of Chromium at 80% zoom; the Scale slider multiplies on top
    z = Math.max(0.4, z * 0.8 * (window.DG_US || 1));
    z = Math.round(z * 100) / 100;
    if (z === window.DG_Z) return;
    window.DG_Z = z;
    var r = document.getElementById('root'); if (r) r.style.zoom = z;
    document.documentElement.style.setProperty('--uz', z);
  }
  function useViewport() {
    var st = useState([innerWidth / uz(), innerHeight / uz()]);
    useEffect(function () { var f = function () { st[1]([innerWidth / uz(), innerHeight / uz()]); }; addEventListener('resize', f); return function () { removeEventListener('resize', f); }; }, []);
    return st[0];
  }
  // a chosen face, set on a container; CSS hands it on to the buttons and fields inside,
  // which otherwise name their own font
  function faceStyle(k) { var f = FACES[k] || FACES.sans; return { fontFamily: f.font, '--face': f.font }; }
  // Clean type; a digit that changes passes through ASCII dither on its way to the next.
  // Every digit sits in a box as wide as the widest digit of the font, so proportional
  // faces keep still and the am/pm beside them never moves.
  var digitW = {};
  function widestDigit(font, weight) {
    var key = font + weight;
    if (!digitW[key]) {
      var g = document.createElement('canvas').getContext('2d'), w = 0; g.font = weight + ' 100px ' + font;
      for (var d = 0; d < 10; d++) w = Math.max(w, g.measureText(String(d)).width);
      digitW[key] = w / 100;
      if (document.fonts && !document.fonts.check(weight + ' 100px ' + font)) delete digitW[key]; // measure again once it loads
    }
    return digitW[key] || 0.62;
  }
  function DitherDigits(p) {
    var chars = p.text.split(''), w = widestDigit(p.face.font, p.face.weight) + 'em';
    return h('span', { className: 'ddig', 'aria-hidden': true }, chars.map(function (c, i) {
      var key = chars.length - i;
      if (!/\d/.test(c)) return h('span', { key: 'c' + key, className: 'sepc' }, c);
      var digit = h('span', { className: 'dg', style: { width: w } }, c), fast = p.fast && i >= chars.length - 2;
      var box = function (x) { return h('span', { key: 'd' + key, className: 'dgw', style: { width: w } }, x); };
      if (p.mode === 'plain' || reduce.matches) return box(digit);
      if (p.mode === 'scramble') return box(h(ScrDigit, { c: c, ms: fast ? 260 : 520 }));
      if (p.mode === 'dissolve') return box(h(DzDigit, { c: c }));
      if (p.mode === 'flap') return box(h(FlapDigit, { c: c, ms: fast ? 300 : 560 }));
      return box(h(DitherDigit, { c: c, ms: fast ? 240 : 560 }));
    }));
  }
  // dither: the old digit gives way to the new one cell by cell, in an ordered-dither sweep from
  // the top, with a band of square grain where they cross. Drawn on a transparent canvas over
  // the digit, so it never paints a ground of its own over the glass.
  var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function DitherDigit(p) {
    var ref = useRef(null), cvs = useRef(null), prev = useRef(p.c);
    useLayoutEffect(function () {
      var el = ref.current; if (!el) return;
      if (prev.current === p.c) return;
      var old = prev.current; prev.current = p.c;
      var r = el.getBoundingClientRect(); if (!r.width) return;
      var cs = getComputedStyle(el), d = Math.min(2, window.devicePixelRatio || 1), W = Math.ceil(r.width * d), H = Math.ceil(r.height * d);
      var font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + parseFloat(cs.fontSize) * d + 'px ' + cs.fontFamily;
      function glyph(t) { var c = document.createElement('canvas'); c.width = W; c.height = H; var g = c.getContext('2d'); g.font = font; g.fillStyle = cs.color; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; var m = g.measureText(t); var asc = m.fontBoundingBoxAscent || parseFloat(cs.fontSize) * d * 0.8, desc = m.fontBoundingBoxDescent || parseFloat(cs.fontSize) * d * 0.2; g.fillText(t, W / 2, (H - (asc + desc)) / 2 + asc); return c; }
      var A = glyph(old), B = glyph(p.c);
      var cv = cvs.current; cv.width = W; cv.height = H; cv.style.display = 'block'; el.style.color = 'transparent';
      var g = cv.getContext('2d'), s = Math.max(3, Math.round(parseFloat(cs.fontSize) * d * 0.05)), cols = Math.ceil(W / s), rows = Math.ceil(H / s), t0 = performance.now(), id = 0;
      function frame() {
        var t = Math.min(1, (performance.now() - t0) / p.ms), e = t * t * (3 - 2 * t);
        g.clearRect(0, 0, W, H);
        for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++) {
          var ph = 0.5 * (BAYER[(i & 3) + (j & 3) * 4] / 16) + 0.5 * (j / rows), k = (e * 1.3 - ph * 1.0);
          var x = i * s, y = j * s;
          if (k > 0.15) g.drawImage(B, x, y, s, s, x, y, s, s);
          else if (k < -0.15) g.drawImage(A, x, y, s, s, x, y, s, s);
          else { g.drawImage(k > 0 ? B : A, x, y, s, s, x, y, s, s); g.fillStyle = cs.color; var q = s * (0.35 + 0.65 * (1 - Math.abs(k) / 0.15)); if (((i * 7 + j * 13) & 3) === 0) g.fillRect(x + (s - q) / 2, y + (s - q) / 2, q * 0.6, q * 0.6); }
        }
        if (t < 1) id = requestAnimationFrame(frame); else done();
      }
      function done() { cancelAnimationFrame(id); el.style.color = ''; cv.style.display = 'none'; }
      frame(); // first frame now, so the digit is never blank for a frame
      return done;
    }, [p.c]);
    return h('span', { className: 'dgd' }, h('span', { ref: ref, className: 'dg' }, p.c), h('canvas', { ref: cvs, className: 'dgc', 'aria-hidden': true, style: { display: 'none' } }));
  }
  // scramble: the digit shuffles through other digits and grain, then settles
  var SCR = '0123456789#%=+*';
  function ScrDigit(p) {
    var ref = useRef(null), prev = useRef(null);
    useLayoutEffect(function () {
      var el = ref.current; if (!el) return;
      if (prev.current === null || prev.current === p.c) { prev.current = p.c; el.textContent = p.c; return; }
      prev.current = p.c;
      // a slot reel: fast shuffle through grain, slowing, then the last few digits count into place
      var target = +p.c, n = 9, seq = [], w = 0, waits = [], id = 0, k = 0;
      for (var q = 0; q < n; q++) seq.push(q < n - 3 ? SCR[(Math.random() * SCR.length) | 0] : String((target - (n - 1 - q) + 10) % 10));
      seq.push(p.c);
      for (q = 0; q <= n; q++) { waits.push(1 + q * q * 0.18); w += waits[q]; }
      var unit = p.ms / w;
      el.classList.add('scr');
      function next() { if (k > n) { el.textContent = p.c; el.classList.remove('scr'); return; } el.textContent = seq[k]; el.style.opacity = k < n - 3 ? 0.55 + 0.45 * (k / n) : 1; id = setTimeout(next, unit * waits[k++]); }
      next();
      return function () { clearTimeout(id); el.textContent = p.c; el.style.opacity = ''; el.classList.remove('scr'); };
    }, [p.c]);
    return h('span', { ref: ref, className: 'dg' });
  }
  // dissolve: the old digit breaks up into the background's characters, which scatter and fade,
  // while the new digit comes in under them
  function DzDigit(p) {
    var ref = useRef(null), prev = useRef(p.c);
    useLayoutEffect(function () {
      if (prev.current === p.c) return;
      var old = prev.current, el = ref.current; prev.current = p.c;
      if (!el || !window.Grain) return;
      var cs = getComputedStyle(el), r = el.getBoundingClientRect();
      Grain.dissolve(r, old, cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily);
    }, [p.c]);
    return h('span', { ref: ref, key: p.c, className: 'dg dz' }, p.c);
  }
  // split-flap: the top half of the old digit falls, and the bottom half of the new one lands
  function FlapDigit(p) {
    var prev = useRef(p.c), st = useState(null), anim = st[0], setAnim = st[1];
    useLayoutEffect(function () {
      if (prev.current === p.c) return;
      var old = prev.current; prev.current = p.c; setAnim({ from: old, to: p.c, id: Math.random() });
    }, [p.c]);
    useEffect(function () { if (!anim) return; var t = setTimeout(function () { setAnim(null); }, p.ms + 60); return function () { clearTimeout(t); }; }, [anim]);
    if (!anim || anim.to !== p.c) return h('span', { className: 'flap' }, h('span', { className: 'dg' }, p.c));
    return h('span', { className: 'flap go', key: anim.id, style: { '--fd': p.ms + 'ms' } },
      h('span', { className: 'dg fl top' }, anim.to),
      h('span', { className: 'dg fl bot' }, anim.from),
      h('span', { className: 'dg fl top a' }, anim.from),
      h('span', { className: 'dg fl bot b' }, anim.to));
  }
  // the largest size, up to max, at which one line of text fits in width
  function fitLine(text, face, width, max) {
    var g = fitLine.g || (fitLine.g = document.createElement('canvas').getContext('2d'));
    g.font = face.weight + ' 100px ' + face.font;
    var w = g.measureText(text).width * (1 + Math.max(0, face.ls) * 0.1) + Math.abs(face.ls) * 100 * text.length * 0;
    return Math.max(16, Math.min(max * 1.6, width / (w / 100) * 0.98));
  }
  function clockText(s, now) {
    var hr = now.getHours(), h24 = s.hours === '24 h';
    return (h24 ? pad(hr) : String((hr % 12) || 12)) + ':' + pad(now.getMinutes()) + (s.seconds ? ':' + pad(now.getSeconds()) : '');
  }
  // Logos drawn crisp in the page, on their own glass pane. Helium and Chrome come from their
  // makers' vectors (marks.js); the Dithergrain ball is a sphere shaded by an ordered dither.
  var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function Ball(p) {
    var ref = useRef(null);
    useEffect(function () {
      var cv = ref.current; if (!cv) return;
      var dpr = Math.min(2, window.devicePixelRatio || 1), W = p.size, px = Math.max(3, Math.round(W / 52)), n = Math.floor(W / px);
      cv.width = Math.round(W * dpr); cv.height = Math.round(W * dpr);
      var g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, W); g.fillStyle = '#ededed';
      var off = (W - n * px) / 2, R = n / 2, d = px * 0.78, inset = (px - d) / 2;
      var Lx = -0.5, Ly = -0.6, Lz = 0.62;
      for (var j = 0; j < n; j++) for (var i = 0; i < n; i++) {
        var x = (i + 0.5 - R) / R, y = (j + 0.5 - R) / R, rr = x * x + y * y; if (rr > 1) continue;
        var z = Math.sqrt(1 - rr), l = Math.max(0, x * Lx + y * Ly + z * Lz), v = 0.06 + 0.94 * Math.pow(l, 1.25);
        if (v * 16 > BAYER[(j & 3) * 4 + (i & 3)] + 0.5) g.fillRect(off + i * px + inset, off + j * px + inset, d, d);
      }
    }, [p.size]);
    return h('canvas', { ref: ref, style: { width: p.size, height: p.size, display: 'block' } });
  }
  function LogoArt(p) {
    var V = Grain.marks.vec || {};
    if (p.kind === 'grain') return h('div', { style: { display: 'flex', justifyContent: 'center' } }, h(Ball, { size: Math.min(p.w, p.h) }));
    var ink = '#ededed';
    if (p.kind === 'helium') {
      return p.lockup
        ? h('svg', { viewBox: '0 0 1123 256', width: p.w, height: p.h, 'aria-hidden': true }, h('path', { d: V.helium, fill: ink }), h('path', { d: V.heliumWord, fill: ink }))
        : h('svg', { viewBox: '0 0 256 256', width: p.w, height: p.h, 'aria-hidden': true }, h('path', { d: V.helium, fill: ink }));
    }
    var parts = V.chrome || [], clear = parts.filter(function (q) { return q[1] === 'clear'; });
    var mark = [h('mask', { key: 'm', id: 'dg-chm' }, h('rect', { x: 0, y: 0, width: 44, height: 44, fill: '#fff' }), clear.map(function (q, i) { return h('path', { key: i, d: q[0], fill: '#000' }); })),
      h('g', { key: 'g', mask: 'url(#dg-chm)' }, parts.filter(function (q) { return q[1] !== 'clear' && q[1] !== '#ffffff'; }).map(function (q, i) { return h('path', { key: i, d: q[0], fill: q[1] }); })),
      parts.filter(function (q) { return q[1] === '#ffffff'; }).map(function (q, i) { return h('path', { key: 'w' + i, d: q[0], fill: ink }); })];
    return p.lockup
      ? h('svg', { viewBox: '0 0 160 44', width: p.w, height: p.h, 'aria-hidden': true }, mark, (V.chromeWord || []).map(function (d, i) { return h('path', { key: 'cw' + i, d: d, fill: ink }); }))
      : h('svg', { viewBox: '0 0 43.06 43.06', width: p.w, height: p.h, 'aria-hidden': true }, mark);
  }
  // Bare: a quiet terminal on the side away from the text. It keeps a short log of this
  // session (when it opened, each new hour, what you searched) and a block cursor that blinks.
  function Terminal(p) {
    var st = useState(function () { try { return JSON.parse(sessionStorage.getItem('dg-term')) || []; } catch (_) { return []; } }), log = st[0], setLog = st[1];
    function add(cmd, out) { setLog(function (l) { var n = l.concat([[cmd, out]]).slice(-14); try { sessionStorage.setItem('dg-term', JSON.stringify(n)); } catch (_) {} return n; }); }
    var hr = p.now.getHours();
    useEffect(function () { if (!log.length) add('open', p.now.toDateString().toLowerCase() + ', ' + pad(hr) + ':' + pad(p.now.getMinutes())); }, []);
    var lastHr = useRef(hr);
    useEffect(function () { if (hr !== lastHr.current) { lastHr.current = hr; add('date', pad(hr) + ':00, a new hour'); } }, [hr]);
    useEffect(function () { function on(e) { add('search', e.detail); } window.addEventListener('dg-log', on); return function () { window.removeEventListener('dg-log', on); }; }, []);
    var up = Math.max(0, Math.round((Date.now() - (window.__dgOpen || (window.__dgOpen = Date.now()))) / 60000));
    return h('aside', { className: 'term side-' + (p.s.align === 'right' ? 'left' : 'right'), 'aria-hidden': true },
      log.map(function (l, i) { return h('div', { key: i, className: 'tl' }, h('span', { className: 'tp' }, '$ ' + l[0]), h('span', { className: 'to' }, l[1])); }),
      h('div', { className: 'tl' }, h('span', { className: 'tp' }, '$ uptime'), h('span', { className: 'to' }, up + ' min')),
      h('div', { className: 'tl now' }, h('span', { className: 'tp' }, '$ '), h('i', { className: 'cur' })));
  }

  // 2.8: the Dithergrain logo. A Bayer-dithered ball beside a Bayer-dithered serif wordmark; the word sweeps in
  // from the left and the light circles the ball. Drawn on its own canvas in ink cells.
  function DGLockup(p) {
    var ref = useRef(null);
    useEffect(function () {
      var c = ref.current; if (!c) return;
      var B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], raf = 0, t0 = performance.now(), mask = null, mw = 0, mh = 0;
      var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      function ink() { return getComputedStyle(c).color || '#ededed'; }
      function draw(now) {
        var d = Math.min(2, devicePixelRatio || 1), W = Math.round(c.clientWidth * d), H = Math.round(c.clientHeight * d);
        if (!W || !H) { raf = requestAnimationFrame(draw); return; }
        if (c.width !== W || c.height !== H) { c.width = W; c.height = H; mask = null; }
        var g = c.getContext('2d'), cell = Math.max(2, Math.round(H / 70)), gw = Math.floor(W / cell), gh = Math.floor(H / cell);
        if (!mask || mw !== gw || mh !== gh) {
          var o = document.createElement('canvas'); o.width = gw; o.height = gh; var og = o.getContext('2d');
          og.fillStyle = '#fff'; og.textBaseline = 'middle'; var fs = gh * 0.78; og.font = '400 ' + fs + 'px "Geist Serif", Georgia, serif';
          var avail = gw - Math.round(gh * 1.15); while (og.measureText('Dithergrain').width > avail && fs > 4) { fs *= 0.95; og.font = '400 ' + fs + 'px "Geist Serif", Georgia, serif'; }
          og.fillText('Dithergrain', Math.round(gh * 1.15), gh / 2 + gh * 0.04);
          var dd = og.getImageData(0, 0, gw, gh).data; mask = new Float32Array(gw * gh); for (var k = 0; k < gw * gh; k++) mask[k] = dd[k * 4] / 255; mw = gw; mh = gh;
        }
        var t = still ? 4000 : now - t0, sweep = Math.min(gw * 1.2, (t / 1400) * gw * 1.2), la = t * 0.0004;
        var lx = -0.6 + 0.35 * Math.cos(la), ly = -0.5 + 0.2 * Math.sin(la * 1.3), lz = 0.8, ln = Math.hypot(lx, ly, lz);
        var R = gh * 0.42, cx = gh * 0.5, cy = gh / 2;
        g.clearRect(0, 0, W, H); g.fillStyle = ink();
        for (var y = 0; y < gh; y++) for (var x = 0; x < gw; x++) {
          var v = 0, dx = (x + 0.5 - cx) / R, dy = (y + 0.5 - cy) / R, r2 = dx * dx + dy * dy;
          if (r2 <= 1) { var z = Math.sqrt(1 - r2); v = 0.04 + 0.96 * Math.max(0, (dx * lx + dy * ly + z * lz) / ln); }
          else { var m = mask[y * gw + x]; if (m) v = m * Math.max(0.3, 1 - Math.max(0, x - sweep) / 30); }
          if (v * 16 > B[(y & 3) * 4 + (x & 3)] + 0.5) g.fillRect(x * cell, y * cell, cell, cell);
        }
        if (!still) raf = requestAnimationFrame(draw);
      }
      raf = requestAnimationFrame(draw);
      return function () { cancelAnimationFrame(raf); };
    }, []);
    return h('canvas', { ref: ref, className: 'dglock', role: 'img', 'aria-label': 'Dithergrain', style: { width: p.w, height: p.h } });
  }
  function Hero(p) {
    var s = p.s, vp = useViewport(), now = p.now;
    // Sized against a 1440 by 900 window. A smaller window shrinks it gently (by the square root of the
    // change, never below half), so a narrow or short window keeps a readable clock; only a window too
    // narrow for the line itself makes it smaller still.
    var fit = Math.min(vp[0] / 1440, vp[1] / 900), soft = Math.max(0.5, Math.min(1.35, Math.sqrt(fit)));
    var base = Math.max(40, 187 * soft * s.heroSize / 100);
    base = Math.max(32, Math.min(base, (vp[0] - 64) / (s.seconds ? 3.6 : 3.4), (vp[1] - 220) / 0.95));
    if (s.hero === 'minimal') return null;
    if (s.hero === 'logo') {
      if (s.logoKind === 'word') {
        var word = (s.logoText || '').trim() || 'Dithergrain', f1 = FACES[s.logoFace] || FACES.pixel; if (s.logoWeight) f1 = Object.assign({}, f1, { weight: s.logoWeight });
        return h('div', { className: 'hero logo-word', 'data-hug': '', style: { fontSize: base * 0.42, fontFamily: f1.font, fontWeight: f1.weight, letterSpacing: f1.ls + 'em' } }, word);
      }
      if (s.logoKind === 'grain') { var lw = Math.min(vp[0] - 48, Math.round(base * 2.6)); return h('div', { className: 'hero logo-lock', 'data-hug': '' }, h(DGLockup, { w: lw, h: Math.round(lw / 5.2) })); }
      if (s.logoKind === 'image' && !s.logoImage) return h('div', { className: 'hero', 'data-hug': '' }, h('p', { className: 'muted' }, 'Pick a picture in Settings, Center.'));
      var lockup = (s.logoKind === 'helium' || s.logoKind === 'chrome') && s.logoWord !== false;
      var ratio = lockup ? Grain.marks.ratio[s.logoKind] : 1;
      var hpx = Math.round(lockup ? base * (s.logoKind === 'chrome' ? 0.66 : 0.52) : base * 0.95);
      var wpx = Math.min(vp[0] - 48, Math.round(hpx * ratio)); hpx = Math.round(wpx / ratio);
      if (s.logoKind !== 'image') return h('div', { className: 'hero logo-mark', 'data-object': '', role: 'img', 'aria-label': { grain: 'Dithergrain', helium: 'Helium', chrome: 'Chrome' }[s.logoKind] + ' logo', style: { width: wpx, height: hpx } }, h(LogoArt, { kind: s.logoKind, lockup: lockup, w: wpx, h: hpx }));
      return h('div', { className: 'hero logo-mark', 'data-mark': s.logoKind, 'data-arg': s.logoKind === 'image' ? s.logoImage.src : lockup ? '' : 'mark', role: 'img', 'aria-label': s.logoKind === 'image' ? 'Logo' : { grain: 'Dithergrain', helium: 'Helium', chrome: 'Chrome' }[s.logoKind] + ' logo', style: { width: wpx, height: hpx } });
    }
    var hr = now.getHours(), h24 = s.hours === '24 h';
    var ampm = !h24 ? h('span', { className: 'ampm' }, hr < 12 ? 'am' : 'pm') : null;
    if (s.hero === 'greeting') {
      var f0 = FACES[s.greetFace] || FACES.sans; if (s.greetWeight) f0 = Object.assign({}, f0, { weight: s.greetWeight });
      return h('div', { className: 'hero greet' },
        h('p', { className: 'gline' + (s.greetLines === 'one' ? ' one' : ''), 'data-hug': '', style: { fontSize: s.greetLines === 'one' ? Math.min(base * 0.3, fitLine(p.greeting, f0, vp[0] - 64, base * 0.3)) : base * 0.3, fontFamily: f0.font, fontWeight: f0.weight, letterSpacing: f0.ls + 'em' } }, h(D.Scramble, { text: p.greeting })),
        s.greetClock ? h('p', { className: 'gtime', 'data-hug': '' }, h(D.Roll, { value: clockText(s, now) }), h24 ? null : h('span', { className: 'gam' }, hr < 12 ? 'am' : 'pm')) : null);
    }
    var time = clockText(s, now), size = base * (s.seconds ? 0.72 : 1), face = FACES[s.clock] || FACES.sans;
    if (s.clockWeight) face = Object.assign({}, face, { weight: s.clockWeight });
    var style = { fontSize: size, fontFamily: face.font, fontWeight: face.weight, letterSpacing: face.ls + 'em' };
    var digits = s.clockStyle === 'roll' ? h(D.Roll, { value: time }) : h(DitherDigits, { text: time, fast: s.seconds, face: face, mode: s.clockStyle });
    return h('div', { className: 'hero clock', 'data-hug': '', style: style },
      h('span', { className: 'o-sr' }, 'Time ' + time), digits, ampm);
  }

  // date, time and weather, in the corner or under the center piece
  function wxMark(word) {
    var w = (word || '').toLowerCase(), P;
    if (/thunder/.test(w)) P = '0111011111001100110001000';
    else if (/snow/.test(w)) P = '1010100100111110010010101';
    else if (/rain|drizzle|shower/.test(w)) P = '0111011111000001010101010';
    else if (/fog|mist/.test(w)) P = '0000011111000001111100000';
    else if (/cloud|overcast/.test(w)) P = '0000001110111111111100000';
    else P = '0010010101011101010100100';
    return h('span', { className: 'wxm', 'aria-hidden': true }, P.split('').map(function (c, i) { return h('i', { key: i, className: c === '1' ? 'f' : '' }); }));
  }
  function Info(p) {
    var s = p.s, w = p.weather, parts = [], st = s.infoStyle || 'plain';
    if (s.showDate) parts.push({ k: 'date', key: 'd', v: dateText(s, p.now) });
    if (s.infoTime && s.hero !== 'clock') parts.push({ k: 'time', key: 't', v: h(D.Roll, { value: clockText(s, p.now) }) });
    if (s.showWeather && s.city) {
      parts.push({ k: 'weather', key: 'w', v: !w ? s.city.name : w.error ? s.city.name + ', weather unavailable'
        : [st === 'meters' ? wxMark(w.word) : null, h('b', { key: 'b' }, h(D.Roll, { value: s.units === 'F' ? Math.round(w.temp * 9 / 5 + 32) : Math.round(w.temp) })), s.units === 'F' ? '\u00b0F ' : '\u00b0C ', w.word, ', ', s.city.name] });
    }
    if (!parts.length) return null;
    var out = [];
    parts.forEach(function (x, i) {
      if (st === 'plain' && i) out.push(h('span', { key: 's' + i, className: 'sep' }, '/'));
      if (st === 'ledger') out.push(h('div', { key: x.key, className: 'it' }, h('span', { className: 'lb' }, x.k), h('span', { className: 'vl' }, x.v)));
      else if (st === 'cells') out.push(h('span', { key: x.key, className: 'it' }, h('span', { className: 'lb' }, x.k === 'weather' ? 'wx' : x.k), x.v));
      else if (st === 'prompt') out.push(h('span', { key: x.key, className: 'it' }, h('em', null, (x.k === 'weather' ? 'wx' : x.k) + '='), x.v));
      else out.push(h('span', { key: x.key, className: 'it' }, x.v));
    });
    // no box: like the clock and the buttons, the field keeps an even clear space around the text
    return h('div', { className: 'meta faced at-' + p.place + ' is-' + st, style: faceStyle(s.infoFace), 'data-hug': '' }, out);
  }

  // Unloads through the dither, then leaves the page so the field can fill the space.
  function Pop(p) {
    return h(D.Dither, { show: true, appear: true, whenSeen: false, duration: 820, className: 'popd ' + p.cls, style: p.style }, p.children);
  }
  function Gone(p) {
    var m = useState(p.show), mounted = m[0], setMounted = m[1];
    var back = useRef(false);
    useEffect(function () { if (p.show && !mounted) { back.current = true; setMounted(true); } }, [p.show]);
    if (!mounted) return null;
    return h(D.Dither, {
      show: p.show, appear: back.current, whenSeen: false, className: 'gone' + (p.cls ? ' ' + p.cls : ''),
      duration: Math.round(820 * (p.k || 1)),
      onDone: function (shown) { if (!shown) setMounted(false); }
    }, p.children);
  }
  // Stays in the layout, only dithers away (for idle).
  function Quiet(p) {
    return h(D.Dither, { show: !p.hide, whenSeen: false, className: 'gone' }, p.children);
  }
  // A change of layout or style: old dithers out, new dithers in.
  function Swap(p) {
    if (!p.on) return p.children;
    return h(D.DitherSwap, { id: p.id, className: 'gone' }, p.children);
  }
  function useIdle(on) {
    var st = useState(false), idle = st[0], setIdle = st[1];
    useEffect(function () {
      if (!on) { setIdle(false); return; }
      var t = 0;
      function wake() { setIdle(false); clearTimeout(t); t = setTimeout(function () { setIdle(true); }, 8000); }
      var evs = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'focusin'];
      evs.forEach(function (e) { addEventListener(e, wake, { passive: true }); }); wake();
      return function () { clearTimeout(t); evs.forEach(function (e) { removeEventListener(e, wake); }); };
    }, [on]);
    return idle;
  }
  function UndoBar(p) {
    var u = p.item;
    return h('div', { className: 'undo', 'data-object': '', 'data-own-glass': '' },
      h(Gone, { show: !!u },
        u ? h('div', { className: 'undo-in' }, h('span', null, u.text), h(D.Button, { variant: 'quiet', size: 'sm', onClick: p.onUndo }, 'Undo')) : h('div')));
  }
  // small line icons for the pill, drawn here
  function Ico(p) {
    var line = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' };
    var parts = {
      focus: [h('path', Object.assign({ key: 1, d: 'M2.5 5.5v-3h3M10.5 2.5h3v3M13.5 10.5v3h-3M5.5 13.5h-3v-3' }, line))],
      theme: [h('circle', Object.assign({ key: 1, cx: 8, cy: 8, r: 5.5 }, line)), h('path', { key: 2, d: 'M8 2.5a5.5 5.5 0 0 0 0 11z', fill: 'currentColor' })],
      set: [h('path', Object.assign({ key: 1, d: 'M2.5 5h6M11.5 5h2M2.5 11h2M7.5 11h6' }, line)), h('circle', Object.assign({ key: 2, cx: 10, cy: 5, r: 1.5 }, line)), h('circle', Object.assign({ key: 3, cx: 6, cy: 11, r: 1.5 }, line))]
    }[p.name];
    return h('svg', { viewBox: '0 0 16 16', width: 16, height: 16, 'aria-hidden': true }, parts);
  }
  function Pill(p) {
    var s = p.s, any = s.btnFocus || s.btnSettings;
    useEffect(function () {
      if (!s.focus) return;
      function esc(e) { var t = document.activeElement; if (e.key === 'Escape' && !p.open && !(t && /INPUT|TEXTAREA|SELECT/.test(t.tagName) && t.value)) p.onFocus(); }
      addEventListener('keydown', esc); return function () { removeEventListener('keydown', esc); };
    }, [s.focus, p.open]);
    var b = function (show, label, icon, on, act) {
      return show || !any ? h('button', { key: label, type: 'button', className: 'pb' + (act ? ' on' : ''), onClick: on, 'aria-label': label, title: label }, h(Ico, { name: icon })) : null;
    };
    return h('div', { className: 'corner' + (any ? '' : ' hidden') },
      h('div', { className: 'pill', 'data-object': '', 'data-own-glass': '' },
        b(s.btnFocus, s.focus ? 'Show all' : 'Focus', 'focus', p.onFocus, s.focus),
        b(s.btnSettings, 'Settings', 'set', p.onSettings, p.open)));
  }

  // ---- widgets: notes, a focus timer, recently closed tabs ----------------------
  function Notes(p) {
    var st = useState(p.text), t = st[0], setT = st[1], tm = useRef(0), last = useRef(p.text);
    function save(v) { clearTimeout(tm.current); if (v !== last.current) { last.current = v; p.save(v); } }
    useEffect(function () { return function () { clearTimeout(tm.current); }; }, []);
    var lines = Math.max(3, Math.min(12, t.split('\n').length + 1));
    return h('section', { className: 'wd notes', 'data-object': '' },
      h('h5', null, 'Notes'),
      h('textarea', {
        value: t, rows: lines, maxLength: 20000, spellCheck: false, placeholder: 'Write a note', 'aria-label': 'Notes',
        onChange: function (e) { var v = e.target.value; setT(v); clearTimeout(tm.current); tm.current = setTimeout(function () { save(v); }, 400); },
        onBlur: function () { save(t); }
      }));
  }
  function mmss(ms) { var x = Math.ceil(ms / 1000); return pad(Math.floor(x / 60)) + ':' + pad(x % 60); }
  function Timer(p) {
    var s = p.s, set = p.set, total = s.timerMin * 60000, running = s.timerEnd > 0;
    var left = running ? Math.max(0, s.timerEnd - p.now.getTime()) : s.timerLeft > 0 ? s.timerLeft : total;
    useEffect(function () { if (running && s.timerEnd <= Date.now()) { set({ timerEnd: 0, timerLeft: 0 }); p.done(); } }, [p.now, running]);
    var N = 20, on = Math.round((1 - left / total) * N), started = running || s.timerLeft > 0;
    return h('section', { className: 'wd timer', 'data-object': '' },
      h('h5', null, 'Focus', h('span', null, running ? 'running' : started ? 'paused' : s.timerMin + ' min')),
      h('div', { className: 'tt', role: 'timer', 'aria-label': 'Time left' }, mmss(left)),
      h('div', { className: 'tbar', 'aria-hidden': true }, Array.apply(null, Array(N)).map(function (_, i) { return h('i', { key: i, className: i < on ? 'on' : '' }); })),
      h('div', { className: 'row' },
        h(D.Button, { variant: 'secondary', size: 'sm', onClick: function () { running ? set({ timerEnd: 0, timerLeft: left }) : set({ timerEnd: Date.now() + left, timerLeft: 0 }); } }, running ? 'Pause' : started ? 'Resume' : 'Start'),
        started ? h(D.Button, { variant: 'quiet', size: 'sm', onClick: function () { set({ timerEnd: 0, timerLeft: 0 }); } }, 'Reset') : null));
  }
  function Recent(p) {
    var st = useState(null), list = st[0], setList = st[1];
    var api = isExt && chrome.sessions;
    useEffect(function () {
      if (!api) return;
      function load() {
        chrome.sessions.getRecentlyClosed({ maxResults: 10 }).then(function (r) {
          setList((r || []).filter(function (x) { return x.tab && safeUrl(x.tab.url); }).slice(0, 5).map(function (x) { return { id: x.tab.sessionId, title: String(x.tab.title || domain(x.tab.url)).slice(0, 120), url: x.tab.url }; }));
        }, function () { setList([]); });
      }
      load(); chrome.sessions.onChanged.addListener(load);
      return function () { chrome.sessions.onChanged.removeListener(load); };
    }, [api]);
    return h('section', { className: 'wd recent', 'data-object': '' },
      h('h5', null, 'Recently closed'),
      !api ? h('p', { className: 'wmuted' }, 'Turn it on again in Settings, Widgets.')
        : !list ? null : !list.length ? h('p', { className: 'wmuted' }, 'Nothing closed yet.')
        : h('ul', null, list.map(function (x) {
          return h('li', { key: x.id }, h('button', { type: 'button', className: 'rcb', title: x.url, onClick: function () { chrome.sessions.restore(x.id).catch(function () { go(x.url); }); } },
            h('span', { className: 'rt' }, x.title), h('small', null, domain(x.url))));
        })));
  }
  function Widgets(p) {
    var s = p.s;
    return h('aside', { className: 'widgets faced side-' + (s.align === 'right' ? 'left' : 'right'), style: Object.assign(faceStyle(s.infoFace), s.widgetWeight ? { '--wbw': s.widgetWeight } : {}), 'aria-label': 'Widgets' },
      s.timer ? h(Timer, { s: s, set: p.set, now: p.now, done: p.done }) : null,
      s.notes ? h(Notes, { text: s.noteText, save: function (v) { p.set({ noteText: v }); } }) : null,
      s.recent ? h(Recent, null) : null);
  }

  // ---- page ---------------------------------------------------------------
  var CAPS = { Full: 1000, Light: 30, Still: 0 }; // Full: every frame the display gives
  function App(p) {
    var st = useState(p.initial), s = st[0], setS = st[1];
    var qs = useState(''), q = qs[0], setQ = qs[1];
    var o1 = useState(false), settingsOpen = o1[0], setSettings = o1[1];
    var o2 = useState(false), addOpen = o2[0], setAdd = o2[1];
    var o3 = useState(false), cmdOpen = o3[0], setCmd = o3[1];
    var o4 = useState(false), edit = o4[0], setEdit = o4[1];
    var tl = D.useToasts(3), toasts = tl[0], toast = tl[1];
    var inputRef = useRef(null);
    var now = useNow(), weather = useWeather(s.showWeather ? s.city : null);
    var liveField = s.rotate === 'By time' ? timeField(s, now) : s.field;
    var battery = useOnBattery(s.battery === 'still');
    useEffect(function () { if (s.widgetWeight) document.documentElement.style.setProperty('--wbw', s.widgetWeight); else document.documentElement.style.removeProperty('--wbw'); }, [s.widgetWeight]);
    var k = 1 / (s.motion || 1);
    var greeting = useMemo(function () { return sayGreeting(heldGreeting(!!(s.userName || '').trim()), s.userName); }, [!!(s.userName || '').trim(), s.userName]);
    var un = useState(null), undo = un[0], setUndo = un[1];
    var idle = useIdle(s.idle && !settingsOpen && !cmdOpen && !addOpen && !q);
    var sg = useState(p.intro && p.intro !== 'None' ? 0 : 9), stage = sg[0], setStage = sg[1];
    var timers = useRef([]);
    // the field plays its own entrance; the page comes in once it is about half built
    function runIntro(kind, kk) {
      timers.current.forEach(clearTimeout); timers.current = [];
      if (!kind || kind === 'None') { setStage(9); return; }
      var ms = window.Grain ? Grain.intro(kind === 'Quick' ? 'quick' : 'field') : 0;
      if (!ms) { setStage(9); return; }
      setStage(0);
      var at = ms * 0.5, step = (kind === 'Quick' ? 70 : 120) * kk;
      [1, 2, 3, 4].forEach(function (n) { timers.current.push(setTimeout(function () { setStage(n); }, at + (n - 1) * step)); });
    }
    useEffect(function () { if (p.intro) runIntro(p.intro, k); }, []);
    function replay() { runIntro(s.intro === 'None' ? 'Field' : s.intro, k); }
    function offerUndo(text, fn) { setUndo({ text: text, fn: fn, id: Math.random() }); }
    useEffect(function () { if (!undo) return; var t = setTimeout(function () { setUndo(null); }, 6000); return function () { clearTimeout(t); }; }, [undo]);
    useEffect(function () {
      Grain.onSlow(function (f) { var did = false; setS(function (prev) { if (prev.effects !== 'Full' || prev._slow) return prev; did = true; return Object.assign({}, prev, { effects: 'Light', _slow: 1, _effUser: prev.effects }); }); setTimeout(function () { did && toast('Slow frames (' + f + ' fps). Field at 30 fps for this tab.'); }, 0); });
    }, []);

    function set(patch) { setS(function (prev) { var n = Object.assign({}, prev, patch); if ('effects' in patch) { delete n._slow; delete n._effUser; } var o = n; if (n._slow) { o = Object.assign({}, n, { effects: n._effUser }); delete o._slow; delete o._effUser; } store.set(o); return n; }); }

    // shortcuts picked from bookmarks follow renames and moves, and go when the bookmark is deleted
    useEffect(function () {
      if (!hasBookmarksApi() || !s.links.some(function (l) { return l.bid || l.folder; })) return;
      chrome.bookmarks.getTree().then(function (tree) {
        var all = flatBookmarks(tree), byId = {}; all.items.forEach(function (b) { byId[b.id] = b; });
        setS(function (prev) {
          var changed = false, links = [];
          prev.links.forEach(function (l) {
            if (l.folder) {
              var f = all.folders[l.fid];
              if (!f) { changed = true; return; }
              if (f.name !== l.name) { changed = true; links.push({ name: f.name, fid: l.fid, folder: true }); } else links.push(l);
              return;
            }
            if (!l.bid) { links.push(l); return; }
            var b = byId[l.bid];
            if (!b) { changed = true; return; }
            if (b.url !== l.url || b.name !== l.name) { changed = true; links.push({ name: b.name, url: b.url, bid: l.bid }); } else links.push(l);
          });
          if (!changed) return prev;
          var n = Object.assign({}, prev, { links: links }); store.set(n); return n;
        });
      }, function () {});
    }, []);

    useEffect(function () {
      var de = document.documentElement;
      de.dataset.theme = s.theme;
      var glow = !!s.bloom && s.theme === 'dark';
      de.toggleAttribute('data-bloom', glow);
      de.dataset.pane = s.pane === 'glass' ? 'glass' : 'plain';
      if ((s.uiScale || 100) / 100 !== (window.DG_US || 1)) { window.DG_US = (s.uiScale || 100) / 100; applyZoom(); dispatchEvent(new Event('resize')); }
      de.style.setProperty('--bloom', s.bloom ? s.bloomAmount / 100 : 0);
      Grain.set(grainOpts(s, liveField, battery));
    }, [s.theme, liveField, s.cell, s.speed, s.density, amountOf(s, liveField), colorOf(s, liveField), s.pointer, s.motion, s.effects, s.bloom, s.bloomAmount, s.uiScale, s.ripples, s.space, s.color, s.pane, s.press, s.frost, s.tint, s.glassGrain, s.align, s.driftScheme, s.ballStyle, battery]);

    // type anywhere to search; / to focus; , for settings; Ctrl or Cmd K for commands
    useEffect(function () {
      function onKey(e) {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setCmd(true); return; }
        if (settingsOpen || addOpen || cmdOpen) return;
        var t = e.target, typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
        // 3.1: search holds focus on load, so ',' in an empty search box still opens settings
        if (typing && e.key === ',' && !e.ctrlKey && !e.metaKey && !e.altKey && t.closest && t.closest('.search') && !t.value) { e.preventDefault(); setSettings(true); return; }
        if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.key === ',') { e.preventDefault(); setSettings(true); return; }
        if (e.key === '/') { e.preventDefault(); inputRef.current && inputRef.current.focus(); return; }
        if (e.key.length === 1 && inputRef.current) inputRef.current.focus();
      }
      addEventListener('keydown', onKey); return function () { removeEventListener('keydown', onKey); };
    }, [settingsOpen, addOpen, cmdOpen]);

    var cmdItems = useMemo(function () {
      return [
        { label: 'Open settings' },
        { label: s.focus ? 'Leave focus mode' : 'Focus mode' },
        { label: 'Add a shortcut' },
        { label: edit ? 'Stop editing shortcuts' : 'Edit shortcuts' },
        { label: 'Play intro' }
      ].concat(FIELDS.map(function (f) { return { label: 'Field: ' + f.title }; }))
        .concat(s.links.filter(function (l) { return !l.folder; }).map(function (l) { return { label: 'Open ' + l.name }; }));
    }, [s.focus, s.theme, s.links, edit, s.intro, s.motion]);
    function pick(label) {
      setCmd(false);
      if (label === 'Open settings') setSettings(true);
      else if (label === 'Focus mode' || label === 'Leave focus mode') set({ focus: !s.focus });
      else if (/theme$/.test(label)) set({ theme: s.theme === 'dark' ? 'light' : 'dark' });
      else if (label === 'Add a shortcut') setAdd(true);
      else if (/editing|Edit shortcuts/.test(label)) setEdit(!edit);
      else if (label === 'Play intro') replay();
      else if (label.indexOf('Field: ') === 0) set({ field: FIELDS.find(function (f) { return f.title === label.slice(7); }).value });
      else if (label.indexOf('Open ') === 0) { var l = s.links.find(function (x) { return !x.folder && 'Open ' + x.name === label; }); l && go(l.url); }
    }

    var anim = s.changeAnim !== false;
    var topLinks = !s.focus && s.shortcuts && s.linksPlace === 'top';
    var infoTop = !s.focus && s.infoPlace === 'corner', infoSide = s.infoSide === 'left' ? 'left' : 'right';
    var barAlign = s.linksAlign === 'left' || s.linksAlign === 'center' || s.linksAlign === 'right' ? s.linksAlign : infoTop ? (infoSide === 'left' ? 'right' : 'left') : 'center';
    if (infoTop && barAlign === infoSide) barAlign = 'center'; // never on top of the date
    function removeLink(i) { var before = s.links, gone = s.links[i]; set({ links: s.links.filter(function (_, j) { return j !== i; }) }); offerUndo('Removed ' + gone.name, function () { set({ links: before }); }); }
    function moveLink(a, b) { var l = s.links.slice(), x = l.splice(a, 1)[0]; l.splice(b, 0, x); set({ links: l }); }
    function renameLink(i, n) { var l = s.links.slice(); l[i] = Object.assign({}, l[i], { name: n }); set({ links: l }); toast('Renamed to ' + n); }
    var cm = useState(null), ctx = cm[0], setCtx = cm[1];
    function openMenu(row) { return function (i, e) { if (edit) return; e.preventDefault(); setCtx({ i: i, x: e.clientX / uz(), y: e.clientY / uz(), row: row }); }; }
    var info = h(Info, { s: s, now: now, weather: weather, place: s.infoPlace });
    var page = h('div', { className: 'page g-' + (s.gap || 'Tight').toLowerCase() },
      h('header', { className: 'top' + (topLinks ? ' has-bar' : '') + ' info-' + infoSide + ' bar-' + barAlign + (infoTop ? ' has-info' : '') },
        h(Gone, { k: k, show: stage >= 3 && topLinks, cls: 'barg' }, h(Quiet, { hide: idle && !edit },
          h(TopBar, {
            links: s.links, noMore: !!s.hideMore, tile: s.tile, look: s.tileLook, folderLook: s.folderLook, folderView: s.folderView, edit: edit, setEdit: setEdit, onAdd: function () { setAdd(true); }, toast: toast, onMenu: openMenu(true), face: faceStyle(s.tileFace),
            setLinks: function (l) { set({ links: l }); }, remove: removeLink, move: moveLink
          }))),
        h(Gone, { k: k, show: stage >= 4 && !s.focus && s.infoPlace === 'corner' }, h(Quiet, { hide: idle }, info))),
      h('main', { className: 'main a-' + s.align + ' v-' + s.valign },
        h(Gone, { k: k, show: stage >= 1 && !s.focus && s.hero !== 'minimal' },
          h(Swap, { on: anim, id: [s.hero, s.clock, s.clockStyle, s.logoKind, s.logoWord, s.greetFace, s.greetLines, s.logoFace, s.align].join() }, h(Hero, { s: s, now: now, greeting: greeting }))),
        h(Gone, { k: k, show: stage >= 1 && !s.focus && s.infoPlace === 'center' }, h(Swap, { on: anim, id: s.infoFace + s.align }, info)),
        h(Gone, { k: k, show: stage >= 2 && (s.showSearch || s.focus) && (s.searchPlace || 'with') === 'with' },
          h(Swap, { on: anim, id: s.searchStyle + s.searchSize + s.searchFace + s.align },
            h('div', { className: 'sface faced', style: faceStyle(s.searchFace) },
              h(Search, { q: q, setQ: setQ, inputRef: inputRef, engine: s.engine, look: s.searchStyle, size: s.searchSize, toast: toast, ripple: s.ripples, cycle: s.cycle, panel: s.searchPanel, sites: s.searchSites, pasteGo: s.pasteGo, find: { tabs: s.findTabs, hist: s.findHist, closed: s.findClosed, live: s.findLive } })))),
        h(Gone, { k: k, show: stage >= 3 && !s.focus && s.shortcuts && s.linksPlace === 'center' }, h(Quiet, { hide: idle && !edit },
          h(Swap, { on: anim, id: s.tile + s.tileFace + s.align },
            h('div', { className: 'links faced tl-' + (s.tileLook || 'brackets'), style: faceStyle(s.tileFace) },
              h(Shortcuts, {
                links: s.links, edit: edit, tile: s.tile, onAdd: function () { setAdd(true); },
                remove: removeLink, move: moveLink, onMenu: openMenu(false)
              }),
              h('div', { className: 'under', 'data-hug': '' }, h(D.Button, { variant: 'quiet', size: 'sm', onClick: function () { setEdit(!edit); } }, edit ? 'Done editing' : 'Edit shortcuts'))))))
      ),
      (s.searchPlace || 'with') !== 'with' ? h('div', { className: 'sfloat at-' + s.searchPlace + ' a-' + (s.searchAlign || 'center') },
          h(Gone, { k: k, show: stage >= 2 && (s.showSearch || s.focus) },
          h(Swap, { on: anim, id: s.searchStyle + s.searchSize + s.searchFace + s.align },
            h('div', { className: 'sface faced', style: faceStyle(s.searchFace) },
              h(Search, { q: q, setQ: setQ, inputRef: inputRef, engine: s.engine, look: s.searchStyle, size: s.searchSize, toast: toast, ripple: s.ripples, cycle: s.cycle, panel: s.searchPanel, sites: s.searchSites, pasteGo: s.pasteGo, find: { tabs: s.findTabs, hist: s.findHist, closed: s.findClosed, live: s.findLive } }))))) : null,
      s.field === 'bare' ? h(Gone, { k: k, show: stage >= 4, cls: 'termg' }, h(Terminal, { s: s, now: now })) : null,
      h(window.DGWidgets.Grid, { show: stage >= 4 && !s.focus && !idle, dur: Math.round(820 * (k || 1)), s: s, set: set, now: now, faceStyle: faceStyle, toast: toast, done: function () { toast('Focus time is up'); } }),
      h(Gone, { k: k, show: false, cls: 'wdg' }, h(Quiet, { hide: idle },
        h(Widgets, { s: s, set: set, now: now, done: function () { toast('Focus time is up'); var x = innerWidth / 2, y = innerHeight / 2; [0, 350, 700].forEach(function (d) { setTimeout(function () { Grain.pulse(x, y, 1.6); }, d); }); } }))),
      h(Gone, { k: k, show: stage >= 4 && !edit && (s.showName || (s.hints && !s.focus)), cls: 'footg' }, h(Quiet, { hide: idle },
        h('footer', { className: 'foot' },
          s.showName ? h('span', { className: 'name', 'data-hug': '' }, 'Dithergrain') : null,
          s.hints && !s.focus ? h('span', { className: 'keys', 'data-hug': '' }, h('kbd', null, '/'), ' search  ', h('kbd', null, '!'), ' sites  ', h('kbd', null, ','), ' settings  ', h('kbd', null, 'Ctrl K'), ' commands') : null
        ))),
      h(Gone, { k: k, show: stage >= 4 && !settingsOpen, cls: 'pillg' }, h(Quiet, { hide: idle && !settingsOpen },
        h(Pill, { s: s, open: settingsOpen, onFocus: function () { set({ focus: !s.focus }); }, onTheme: function () { set({ theme: s.theme === 'dark' ? 'light' : 'dark' }); }, onSettings: function () { setSettings(!settingsOpen); } }))),
      ctx ? h(LinkMenu, { at: ctx, row: ctx.row, links: s.links, face: faceStyle(s.tileFace), toast: toast, onClose: function () { setCtx(null); }, remove: removeLink, move: moveLink, rename: renameLink }) : null,
      h(UndoBar, { item: undo, onUndo: function () { if (undo) { undo.fn(); setUndo(null); toast('Undone'); } } }),
      h(Settings, { open: settingsOpen, onClose: function () { setSettings(false); }, s: s, set: set, toast: toast, replay: replay, undo: offerUndo, onAdd: function () { setAdd(true); } }),
      h(AddShortcut, { open: addOpen, onClose: function () { setAdd(false); }, add: function (l) { set({ links: s.links.concat([l]) }); toast('Added ' + l.name); } }),
      h(D.Command, { open: cmdOpen, onClose: function () { setCmd(false); }, items: cmdItems, onPick: pick }),
      h(D.Toasts, { list: toasts })
    );

    return h(D.DitherGroup, { off: true }, page);
  }

  // older settings, and values that are no longer offered
  function migrate(s, raw) {
    raw = raw || s;
    if (s.clockStyle === 'grain') s.clockStyle = 'dither';
    if (s.clockStyle === 'type') s.clockStyle = 'roll';
    if (SEARCH_STYLES.indexOf(s.searchStyle) < 0) s.searchStyle = 'Brackets';
    if (s.searchPanel !== 'Match' && PANEL_STYLES.indexOf(s.searchPanel) < 0) s.searchPanel = 'Match';
    if (s.searchSites !== 'Match' && PANEL_STYLES.indexOf(s.searchSites) < 0) s.searchSites = 'Match';
    if (['grain', 'helium', 'chrome', 'word', 'image'].indexOf(s.logoKind) < 0) s.logoKind = 'grain';
    if (FIELDS.every(function (f) { return f.value !== s.field; })) s.field = DEFAULTS.field;
    // 0.7: one entrance per background replaces the separate intro styles
    if (s.intro !== 'None' && INTROS.indexOf(s.intro) < 0) s.intro = 'Field';
    if (!SPACE[s.space]) s.space = 'Normal';
    if (['S', 'M', 'L'].indexOf(s.tile) < 0) s.tile = 'S';
    if (['top', 'center'].indexOf(s.linksPlace) < 0) s.linksPlace = 'top';
    // 1.0
    if (['plain', 'roll', 'dither', 'dissolve', 'scramble', 'flap'].indexOf(s.clockStyle) < 0) s.clockStyle = 'dither';
    if (['mono', 'color'].indexOf(s.color) < 0) s.color = 'mono';
    if (!s.colors || typeof s.colors !== 'object') s.colors = {};
    if (['long', 'short', 'num', 'iso'].indexOf(s.dateFmt) < 0) s.dateFmt = 'long';
    if (['C', 'F'].indexOf(s.units) < 0) s.units = 'C';
    if (['move', 'still'].indexOf(s.battery) < 0) s.battery = 'move';
    if (['with', 'top', 'center', 'bottom'].indexOf(s.searchPlace) < 0) s.searchPlace = 'with';
    if (['left', 'center', 'right'].indexOf(s.searchAlign) < 0) s.searchAlign = 'center';
    if (['bayer', 'globe', 'horizon', 'cradle', 'moon', 'lantern'].indexOf(s.ballStyle) < 0) s.ballStyle = 'bayer';
    if (s.field === 'ball' && s.ballStyle !== 'bayer') { s.field = 'ball-' + s.ballStyle; s.ballStyle = 'bayer'; }
    if (['plain', 'brackets', 'cells', 'ledger', 'prompt', 'meters', 'tab'].indexOf(s.infoStyle) < 0) s.infoStyle = 'plain';
    ['clockWeight', 'greetWeight', 'logoWeight', 'widgetWeight'].forEach(function (k) { if (typeof s[k] !== 'number') s[k] = 0; });
    if ([15, 25, 50].indexOf(s.timerMin) < 0) s.timerMin = 25;
    if (['Never', 'Each tab', 'Hourly', 'Daily', 'By time'].indexOf(s.rotate) < 0) s.rotate = 'Never';
    var known = FIELDS.map(function (f) { return f.value; });
    if (known.indexOf(s.dayField) < 0) s.dayField = 'drift';
    if (known.indexOf(s.nightField) < 0) s.nightField = 'night';
    if (!/^\d\d:\d\d$/.test(s.dayAt)) s.dayAt = '07:00';
    if (!/^\d\d:\d\d$/.test(s.nightAt)) s.nightAt = '19:00';
    s.v = DEFAULTS.v;
    return s;
  }
  // Change field: each tab, hourly or daily, never the same one twice in a row for each tab
  function rotated(s) {
    var list = FIELDS.map(function (f) { return f.value; }), i = list.indexOf(s.field);
    if (s.rotate === 'Each tab') { var n = Math.floor(Math.random() * (list.length - 1)); return list[n >= i ? n + 1 : n]; }
    if (s.rotate === 'Hourly') return list[Math.floor(Date.now() / 3600000) % list.length];
    if (s.rotate === 'Daily') { var d = new Date(); return list[Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 86400000) % list.length]; }
    if (s.rotate === 'By time') return timeField(s, new Date());
    return s.field;
  }
  // By time of day: the day background from dayAt, the night one from nightAt
  function timeField(s, d) {
    function mins(t) { var m = /^(\d\d):(\d\d)$/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : 0; }
    var n = d.getHours() * 60 + d.getMinutes(), a = mins(s.dayAt), b = mins(s.nightAt);
    var day = a <= b ? n >= a && n < b : n >= a || n < b;
    return day ? s.dayField : s.nightField;
  }
  function grainOpts(s, field, still) {
    var glow = !!s.bloom && s.theme === 'dark';
    return { style: field, cell: s.cell, speed: s.speed, density: amountOf(s, field) / 100, pointer: s.pointer, motion: 1 / (s.motion || 1), cap: still ? 0 : CAPS[s.effects], ripple: !!s.ripples, bloom: glow ? s.bloomAmount / 100 : 0, clear: SPACE[s.space] || 12, color: colorOf(s, field) === 'color', glass: s.pane === 'glass' && field !== 'bare', frost: s.frost / 100, tint: (s.tint == null ? 50 : s.tint) / 100, noise: s.glassGrain / 100, align: s.align, press: !!s.press, scheme: s.driftScheme || 'dusk' };
  }

  // ---- start --------------------------------------------------------------
  Promise.all([store.get(), firstTabOfSession()]).then(function (r) {
    var raw = r[0] || {}, s = clean(raw);
    // older settings: the load effect setting became when the intro plays
    if (raw.sweep && typeof raw.sweep === 'string') s.introWhen = raw.sweep;
    s = migrate(s, raw);
    s.field = rotated(s);
    document.documentElement.dataset.theme = s.theme;
    Grain.set(grainOpts(s, s.field, false));
    Grain.mount(document.body);
    var play = s.effects !== 'Still' && (s.introWhen === 'Every tab' || (s.introWhen === 'First tab' && r[1]));
    try { window.DG_US = (JSON.parse(localStorage.getItem('dt') || '{}').uiScale || 100) / 100; } catch (e) {}
    applyZoom(); addEventListener('resize', applyZoom);
    ReactDOM.createRoot(document.getElementById('root')).render(h(App, { initial: s, intro: play ? s.intro : null }));
  });
})();
