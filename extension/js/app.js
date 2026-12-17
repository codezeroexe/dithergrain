/* Dithergrain Tab: the new tab page. Built from Dithergrain parts (window.Dithergrain). */
(function () {
  'use strict';
  var D = window.Dithergrain, h = React.createElement;
  var useState = React.useState, useEffect = React.useEffect, useRef = React.useRef, useMemo = React.useMemo;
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
    ['tr', 'Translate', 'https://translate.google.com/?text=%s']
  ].map(function (b) { return { key: b[0], name: b[1], url: b[2] }; });
  var ENGINES = {
    Google: 'https://www.google.com/search?q=%s',
    DuckDuckGo: 'https://duckduckgo.com/?q=%s',
    Bing: 'https://www.bing.com/search?q=%s',
    Brave: 'https://search.brave.com/search?q=%s',
    Kagi: 'https://kagi.com/search?q=%s'
  };
  var FIELDS = [
    { value: 'drift', title: 'Drift', text: 'Grain that moves like slow weather.' },
    { value: 'night', title: 'Night', text: 'Stars that flicker, and shooting stars. Press the sky to send one.' },
    { value: 'rain', title: 'Rain', text: 'Columns of characters falling.' },
    { value: 'tide', title: 'Tide', text: 'A sea line that rises and breaks.' },
    { value: 'contour', title: 'Contour', text: 'Height lines that shift like a map of moving ground.' },
    { value: 'snow', title: 'Snow', text: 'Slow flakes, settling at the bottom.' }
  ];
  var DEFAULTS = {
    v: 1, field: 'night', cell: 12, speed: 5, density: 50, pointer: true,
    theme: 'dark', clock: 'sans', hours: '24 h', engine: 'Google',
    intro: 'Warp', introWhen: 'First tab', motion: 1, effects: 'Full', idle: false, bloom: false, bloomAmount: 60, rotate: 'Never', greetClock: true,
    shortcuts: true, focus: false, city: null,
    hero: 'clock', clockStyle: 'dither', seconds: false, heroSize: 100,
    logoKind: 'grain', logoText: 'Dithergrain', logoImage: null, logoGrain: 'coarse',
    align: 'left', valign: 'middle', gap: 'Tight', showDate: true, showSearch: true, hints: true, showName: true,
    infoPlace: 'corner', infoTime: true, showWeather: true, infoFace: 'mono', greetFace: 'sans', searchFace: 'sans', tileFace: 'sans',
    btnFocus: true, btnTheme: true, btnSettings: true, ripples: false, changeAnim: true,
    searchStyle: 'Brackets', advanced: false, logoFace: 'pixel', logoWord: true, userName: '', greetLines: 'two', searchSize: 'M', tile: 'S', tileLabels: 'both', tileCols: 8,
    links: [
      { name: 'Mail', url: 'https://mail.google.com' },
      { name: 'Calendar', url: 'https://calendar.google.com' },
      { name: 'GitHub', url: 'https://github.com' },
      { name: 'YouTube', url: 'https://www.youtube.com' },
      { name: 'Drive', url: 'https://drive.google.com' },
      { name: 'Claude', url: 'https://claude.ai' }
    ]
  };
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
    night: ['Still up{n}?', 'The grain keeps you company.', 'Quiet hours{n}.', 'Nobody else is awake. Probably.', 'Night shift{n}.'],
    early: ['Early start{n}.', 'Before the noise.', 'First light, first tab.', 'Up before the field is.'],
    morning: ['Good morning{n}.', 'Morning{n}. One thing at a time.', 'Fresh field.', 'Coffee, then tabs.'],
    afternoon: ['Good afternoon{n}.', 'Halfway there.', 'Afternoon{n}. Keep it simple.', 'Steady.'],
    evening: ['Good evening{n}.', 'Winding down.', 'Evening{n}. Close a few tabs.', 'Nearly done.'],
    late: ['Late again{n}.', 'One more tab, then sleep.', 'The day is done. Mostly.'],
    monday: ['Monday. Again.', 'New week, same grain.'],
    friday: ['Friday{n}.', 'Almost the weekend.'],
    weekend: ['Weekend. No hurry.', 'Slow day{n}.'],
    newYear: ['Happy new year{n}.', 'A new year of tabs.']
  };
  function greetingFor(d, named) {
    var hr = d.getHours(), dow = d.getDay(), pools = [];
    pools.push(hr < 5 ? 'night' : hr < 8 ? 'early' : hr < 12 ? 'morning' : hr < 18 ? 'afternoon' : hr < 22 ? 'evening' : 'late');
    if (hr >= 5) { if (dow === 1) pools.push('monday'); if (dow === 5) pools.push('friday'); if (dow === 0 || dow === 6) pools.push('weekend'); }
    if (d.getMonth() === 0 && d.getDate() === 1) pools = ['newYear'];
    var pool = GREET[pools[Math.floor(Math.random() * pools.length)]];
    // with a name, lines that can carry it come up more often
    if (named && Math.random() < 0.7) { var withName = pool.filter(function (l) { return l.indexOf('{n}') >= 0; }); if (withName.length) pool = withName; }
    return pool[Math.floor(Math.random() * pool.length)];
  }
  // kept for an hour, so a run of new tabs doesn't reroll it
  function heldGreeting(named) {
    try {
      var o = JSON.parse(localStorage.getItem('dt-greet') || 'null');
      if (o && o.until > Date.now() && !!o.named === !!named) return o.text;
      var text = greetingFor(new Date(), named);
      localStorage.setItem('dt-greet', JSON.stringify({ text: text, until: Date.now() + 3600000, named: !!named }));
      return text;
    } catch (e) { return greetingFor(new Date(), named); }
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

  // ---- weather (Open-Meteo, no key) --------------------------------------
  function useWeather(city) {
    var st = useState(null), w = st[0], set = st[1];
    useEffect(function () {
      if (!city) { set(null); return; }
      var url = 'https://api.open-meteo.com/v1/forecast?latitude=' + city.lat + '&longitude=' + city.lon + '&current=temperature_2m,weather_code&timezone=auto';
      function load() {
        fetch(url).then(function (r) { return r.json(); }).then(function (d) {
          if (d && d.current) set({ temp: Math.round(d.current.temperature_2m), word: WMO[d.current.weather_code] || 'Unknown' });
        }).catch(function () { set({ error: true }); });
      }
      load(); var id = setInterval(load, 30 * 60 * 1000); return function () { clearInterval(id); };
    }, [city && city.lat, city && city.lon]);
    return w;
  }

  // ---- search -------------------------------------------------------------
  function Search(p) {
    var q = p.q, setQ = p.setQ, inputRef = p.inputRef;
    var st = useState(0), sel = st[0], setSel = st[1];
    var parsed = parse(q);
    var typingBang = /(^|\s)!(\w*)$/.exec(q);
    var list = typingBang ? BANGS.filter(function (b) { return b.key.indexOf(typingBang[2].toLowerCase()) === 0 || b.name.toLowerCase().indexOf(typingBang[2].toLowerCase()) === 0; }).slice(0, 6) : [];
    useEffect(function () { setSel(0); }, [typingBang && typingBang[2]]);
    var ans = !list.length && !parsed.bang ? answer(q) : null;
    function copy() {
      if (!ans) return;
      var done = function () { p.toast && p.toast('Copied ' + ans.value); };
      navigator.clipboard ? navigator.clipboard.writeText(ans.value.replace(/[^\d.\-e+]/g, '')).then(done, done) : done();
    }

    function complete(b) { setQ(q.replace(/(^|\s)!(\w*)$/, '$1!' + b.key + ' ')); inputRef.current.focus(); }
    function submit(e) {
      e && e.preventDefault();
      if (list.length && typingBang) { complete(list[sel]); return; }
      var text = parsed.text.trim();
      if (!text && !parsed.bang) return;
      if (!parsed.bang && looksLikeUrl(text)) { go(/^https?:/.test(text) ? text : 'https://' + text); return; }
      var tpl = parsed.bang ? parsed.bang.url : ENGINES[p.engine] || ENGINES.Google;
      if (!text && parsed.bang) { go(new URL(parsed.bang.url.replace('%s', '')).origin); return; }
      go(tpl.replace('%s', encodeURIComponent(text)));
    }
    function key(e) {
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
    var look = (p.look || 'Outline').toLowerCase(), br = look === 'brackets';
    return h('form', { className: 'search s-' + look + ' z-' + (p.size || 'M'), role: 'search', onSubmit: submit, 'data-object': '' },
      h('label', { className: 'sbox' },
        br ? h('i', { className: 'br', 'aria-hidden': true }, '[') : null,
        h('span', { className: 'sicon', 'aria-hidden': true }, h(D.Icon, { name: 'search', size: 16 })),
        parsed.bang ? h('span', { className: 'chip' }, h(D.Scramble, { text: parsed.bang.name })) : null,
        h('input', {
          ref: inputRef, value: q, onChange: change, onKeyDown: key, autoFocus: true, spellCheck: false, autoComplete: 'off',
          'aria-label': 'Search or type an address', placeholder: 'Search ' + p.engine + ', or type ! for a site',
          role: 'combobox', 'aria-expanded': list.length > 0, 'aria-controls': 'bangs'
        }),
        h('span', { className: 'kbd', 'aria-hidden': true }, q ? 'Enter' : '/'),
        br ? h('i', { className: 'br', 'aria-hidden': true }, ']') : null
      ),
      list.length ? h('ul', { className: 'sugg', id: 'bangs', role: 'listbox' }, list.map(function (b, i) {
        return h('li', {
          key: b.key, role: 'option', 'aria-selected': i === sel, className: i === sel ? 'on' : '',
          onMouseDown: function (e) { e.preventDefault(); complete(b); }
        }, h('span', { className: 'bk' }, '!' + b.key), h('span', null, b.name), h('span', { className: 'bd' }, domain(b.url)));
      })) : null,
      ans ? h('div', { className: 'answer', role: 'status' },
        h('span', { className: 'eq' }, '='),
        h('b', null, h(D.Scramble, { key: ans.value, text: ans.value })),
        h('button', { type: 'button', className: 'cp', onMouseDown: function (e) { e.preventDefault(); copy(); } }, 'Tab to copy')) : null
    );
  }

  // ---- shortcuts ----------------------------------------------------------
  function Shortcuts(p) {
    var drag = useRef(null), n = Math.min(p.cols || 6, p.links.length + 1);
    return h('div', { className: 'grid t-' + (p.tile || 'M') + (p.labels === 'name' ? ' no-dom' : '') + (p.edit ? ' edit' : ''), style: { '--n': n }, 'data-object': '', role: 'list', 'aria-label': 'Shortcuts' },
      p.links.map(function (l, i) {
        var body = [
          h('span', { key: 'n', className: 'idx' }, pad(i + 1)),
          h('span', { key: 't', className: 'nm' }, l.name),
          h('span', { key: 'd', className: 'dom' }, domain(l.url))
        ];
        if (p.edit) {
          return h('div', {
            key: l.url + i, className: 'sc', role: 'listitem', draggable: true,
            onDragStart: function () { drag.current = i; },
            onDragOver: function (e) { e.preventDefault(); },
            onDrop: function () { if (drag.current != null && drag.current !== i) p.move(drag.current, i); drag.current = null; }
          }, body, h('div', { className: 'rm' }, h(D.RemoveButton, { dither: false, onRemove: function () { p.remove(i); } }, 'Remove')));
        }
        return h('a', { key: l.url + i, className: 'sc', href: l.url, role: 'listitem' }, body);
      }),
      h('button', { className: 'sc add', type: 'button', onClick: p.onAdd }, h('span', { className: 'idx' }, '+'), h('span', { className: 'nm' }, 'Add'), h('span', { className: 'dom' }, 'a shortcut'))
    );
  }

  // ---- settings data --------------------------------------------------------
  var SEARCH_STYLES = ['Brackets', 'Outline', 'Filled', 'Line', 'Pill', 'Bare'];
  var INTROS = ['Warp', 'Bloom', 'Drop', 'Scatter', 'Sweep', 'None'];
  var INTRO_TEXT = {
    Warp: 'Streaks fly out of the middle and brake. The field fills in behind them, then the page arrives piece by piece.',
    Bloom: 'The field seeps in as growing blobs from the middle, then the page arrives piece by piece.',
    Drop: 'Bands of grain fall from the top, middle bands first, then the page arrives piece by piece.',
    Scatter: 'Cells appear at random, then the page arrives piece by piece.',
    Sweep: 'One dither sweep over the whole page.',
    None: 'Everything is there at once.'
  };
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

  // ---- settings panel: floating, one section at a time -----------------------
  function Settings(p) {
    var s = p.s, set = p.set;
    var tab = useState('Look'), cur = tab[0], setCur = tab[1];
    var cs = useState(''), city = cs[0], setCity = cs[1];
    var bs = useState(false), busy = bs[0], setBusy = bs[1];
    var fileRef = useRef(null), adv = s.advanced;
    // one row: label and hint on the left, the control on the right
    function row(label, hint, ctl, key) { return h('div', { className: 'r', key: key || label }, h('div', { className: 'rl' }, h('b', null, label), hint ? h('small', null, hint) : null), h('div', { className: 'rc' }, ctl)); }
    function group(title, rows) { rows = rows.filter(Boolean); return rows.length ? h('section', { className: 'grp', key: title }, title ? h('h4', null, title) : null, h('div', { className: 'card' }, rows)) : null; }
    function seg(key, opts, map) {
      var to = map || {}, from = {}; Object.keys(to).forEach(function (k) { from[to[k]] = k; });
      return h(D.Segmented, { label: key, options: opts, value: from[s[key]] || s[key], onChange: function (v) { var o = {}; o[key] = to[v] || v; set(o); } });
    }
    function sw(key, label) { return h(D.Check, { type: 'switch', size: 26, checked: !!s[key], 'aria-label': label, onChange: function (e) { var o = {}; o[key] = e.target.checked; set(o); } }); }
    function sel(key, opts, map) {
      var to = map || {}, from = {}; Object.keys(to).forEach(function (k) { from[to[k]] = k; });
      return h(D.Select, { label: '', options: opts, value: from[s[key]] || s[key], onChange: function (v) { var o = {}; o[key] = to[v] || v; set(o); } });
    }
    function num(key, min, max, step, unit) { return h(D.Slider, { label: '', value: s[key], min: min, max: max, step: step, format: function (v) { return v + (unit || ''); }, onChange: function (v) { var o = {}; o[key] = v; set(o); } }); }
    function face(key) { return seg(key, Object.keys(FACE_OPTS), FACE_OPTS); }
    function btn(label, on) { return h(D.Button, { variant: 'secondary', size: 'sm', onClick: on }, label); }
    function findCity() {
      if (!city.trim()) return;
      setBusy(true);
      fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&name=' + encodeURIComponent(city.trim()))
        .then(function (r) { return r.json(); })
        .then(function (d) {
          var r = d.results && d.results[0];
          if (!r) { p.toast('No place called ' + city.trim()); return; }
          set({ city: { name: r.name, lat: r.latitude, lon: r.longitude }, showWeather: true }); setCity(''); p.toast('Weather set to ' + r.name);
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
      f.text().then(function (t) { var o = JSON.parse(t); set(Object.assign({}, DEFAULTS, o)); p.toast('Settings imported'); })
        .catch(function () { p.toast('That file is not a settings file'); });
      e.target.value = '';
    }
    var LOGOS = { 'Dithergrain': 'grain', Helium: 'helium', Chrome: 'chrome', Word: 'word', 'Your image': 'image' };
    var tabs = {
      Look: function () {
        return [
          h('section', { className: 'grp', key: 'bg' }, h('h4', null, 'Background'),
            h('div', { className: 'thumbs', role: 'radiogroup', 'aria-label': 'Field style' }, FIELDS.map(function (f) {
              return h('button', { key: f.value, type: 'button', role: 'radio', 'aria-checked': s.field === f.value, className: 'thumb' + (s.field === f.value ? ' on' : ''), onClick: function () { set({ field: f.value }); }, title: f.text },
                h('span', { className: 'tp', 'aria-hidden': true }, THUMB[f.value]), h('span', { className: 'tn' }, f.title));
            }))),
          group('Appearance', [
            row('Theme', null, seg('theme', ['Dark', 'Light'], { Dark: 'dark', Light: 'light' })),
            row('Position', 'Where the center piece, search and shortcuts sit', seg('align', ['Left', 'Center', 'Right'], { Left: 'left', Center: 'center', Right: 'right' })),
            adv ? row('Height', null, seg('valign', ['Top', 'Middle', 'Bottom'], { Top: 'top', Middle: 'middle', Bottom: 'bottom' })) : null,
            adv ? row('Spacing', null, seg('gap', ['Tight', 'Normal', 'Roomy'])) : null,
            row('Focus mode', 'Just the center piece and search', sw('focus', 'Focus mode'))
          ]),
          group('Field', [
            adv ? row('Cell size', null, num('cell', 8, 22, 1, 'px')) : null,
            row('Speed', null, num('speed', 0, 10, 1, '')),
            adv ? row('Density', null, num('density', 0, 100, 5, '%')) : null,
            row('Light under the pointer', null, sw('pointer', 'Light under the pointer')),
            adv ? row('Ripples', 'On click and typing', sw('ripples', 'Ripples')) : null,
            adv ? row('Change field', null, sel('rotate', ['Never', 'Each tab', 'Hourly', 'Daily'])) : null
          ])
        ];
      },
      Center: function () {
        return [
          group('', [row('Center piece', null, sel('hero', ['Clock', 'Greeting', 'Logo', 'Nothing'], { Clock: 'clock', Greeting: 'greeting', Logo: 'logo', Nothing: 'minimal' }))]),
          s.hero === 'clock' ? group('Clock', [
            row('Font', null, face('clock')),
            row('Change', s.clockStyle === 'dither' ? 'A changing digit passes through dither' : s.clockStyle === 'roll' ? 'Digits roll over' : 'Digits swap at once', seg('clockStyle', ['Dither', 'Roll', 'None'], { Dither: 'dither', Roll: 'roll', None: 'plain' })),
            row('24-hour', null, h(D.Check, { type: 'switch', size: 26, checked: s.hours === '24 h', 'aria-label': '24-hour', onChange: function (e) { set({ hours: e.target.checked ? '24 h' : '12 h' }); } })),
            row('Seconds', null, sw('seconds', 'Seconds')),
            row('Size', null, num('heroSize', 40, 160, 5, '%'))
          ]) : null,
          s.hero === 'greeting' ? group('Greeting', [
            row('Your name', 'Some lines greet you by it', h('input', { className: 'tin', value: s.userName, maxLength: 24, placeholder: 'Name', 'aria-label': 'Your name', onChange: function (e) { set({ userName: e.target.value }); } })),
            row('Lines', s.greetLines === 'one' ? 'One line, as wide as the page allows' : 'Wraps onto two lines', seg('greetLines', ['One', 'Two'], { One: 'one', Two: 'two' })),
            row('Font', null, face('greetFace')),
            row('Time under it', null, sw('greetClock', 'Time under it')),
            row('Size', 'A line for the time of day, kept for an hour', num('heroSize', 40, 160, 5, '%'))
          ]) : null,
          s.hero === 'logo' ? group('Logo', [
            row('Logo', s.logoKind === 'word' ? 'Your word, in pixel type' : 'Drawn by the field, in its characters', sel('logoKind', Object.keys(LOGOS), LOGOS)),
            s.logoKind === 'word' ? row('Word', null, h('input', { className: 'tin', value: s.logoText, maxLength: 18, 'aria-label': 'Word', onChange: function (e) { set({ logoText: e.target.value }); } })) : null,
            s.logoKind === 'word' ? row('Font', null, face('logoFace')) : null,
            s.logoKind === 'helium' || s.logoKind === 'chrome' ? row('Wordmark', 'The name beside the mark', sw('logoWord', 'Wordmark')) : null,
            s.logoKind === 'image' ? row('Picture', s.logoImage ? 'Set' : 'None yet', h('div', { className: 'row' },
              h(D.FileDrop, { accept: 'image/*', onFile: function (f) { shrinkImage(f).then(function (r) { set({ logoImage: r }); p.toast('Logo set'); }, function () { p.toast('That file is not an image'); }); } }, s.logoImage ? 'Replace' : 'Pick'),
              s.logoImage ? h(D.Button, { variant: 'quiet', size: 'sm', onClick: function () { set({ logoImage: null }); } }, 'Remove') : null)) : null,
            row('Size', s.logoKind !== 'word' ? 'Smaller cells in Look give a finer logo' : null, num('heroSize', 40, 160, 5, '%'))
          ]) : null
        ];
      },
      Tiles: function () {
        return [
          group('', [
            row('Show shortcuts', 'Edit to remove, drag to move', sw('shortcuts', 'Show shortcuts')),
            row('Address under names', null, h(D.Check, { type: 'switch', size: 26, checked: s.tileLabels === 'both', 'aria-label': 'Address under names', onChange: function (e) { set({ tileLabels: e.target.checked ? 'both' : 'name' }); } })),
            row('Tile size', null, seg('tile', ['S', 'M', 'L'])),
            adv ? row('Per row', null, num('tileCols', 2, 8, 1, '')) : null,
            adv ? row('Font', null, face('tileFace')) : null,
            row('Add shortcut', null, btn('Add', function () { p.onClose(); p.onAdd(); }))
          ])
        ];
      },
      Widgets: function () {
        return [
          group('', [
            row('Date', null, sw('showDate', 'Date')),
            row('Time', 'When the center piece is not a clock', sw('infoTime', 'Time')),
            row('Weather', 'From Open-Meteo', sw('showWeather', 'Weather')),
            s.showWeather ? row('City', s.city ? s.city.name : 'Not set', h('div', { className: 'row' },
              h('input', { className: 'tin', value: city, placeholder: 'City', 'aria-label': 'City', onChange: function (e) { setCity(e.target.value); }, onKeyDown: function (e) { if (e.key === 'Enter') findCity(); } }),
              h(D.Button, { variant: 'secondary', size: 'sm', loading: busy, onClick: findCity }, 'Set'))) : null,
            row('Place', null, seg('infoPlace', ['Corner', 'Center'], { Corner: 'corner', Center: 'center' })),
            adv ? row('Font', null, face('infoFace')) : null
          ]),
          group('Corners', [
            row('Name, bottom left', null, sw('showName', 'Name')),
            row('Key legend', null, sw('hints', 'Key legend')),
            row('Focus button', null, sw('btnFocus', 'Focus button')),
            row('Theme button', null, sw('btnTheme', 'Theme button')),
            row('Settings button', 'Hidden: point at the corner, or press ,', sw('btnSettings', 'Settings button'))
          ])
        ];
      },
      Search: function () {
        return [
          group('', [
            row('Search box', 'When off, it appears as you start typing', sw('showSearch', 'Search box')),
            row('Style', null, sel('searchStyle', SEARCH_STYLES)),
            row('Search engine', null, sel('engine', Object.keys(ENGINES))),
            adv ? row('Size', null, seg('searchSize', ['S', 'M', 'L'])) : null,
            adv ? row('Font', null, face('searchFace')) : null
          ]),
          h('p', { className: 'hint', key: 'h' }, 'Type ! for a site, a sum such as 12*7, or 5 km to mi.')
        ];
      },
      Motion: function () {
        return [
          group('Intro', [
            row('Entrance', INTRO_TEXT[s.intro], sel('intro', INTROS)),
            adv ? row('Play on', null, seg('introWhen', ['First tab', 'Every tab', 'Never'])) : null,
            adv ? row('Animation speed', null, num('motion', 0.5, 2, 0.25, '×')) : null,
            row('Play intro', 'Plays behind this panel', btn('Play', function () { p.replay(); }))
          ]),
          group('Effects', [
            row('Frame rate', s.effects === 'Full' ? 'As fast as your display refreshes: 60, 120, 144 Hz and up' : s.effects === 'Light' ? '30 fps, for slower machines' : 'The field stands still', seg('effects', ['Display', '30 fps', 'Still'], { Display: 'Full', '30 fps': 'Light', Still: 'Still' })),
            row('Dither between changes', 'Old dithers out, new dithers in', sw('changeAnim', 'Dither between changes')),
            s.theme === 'dark' ? row('Glow', 'Every character glows like a CRT terminal', sw('bloom', 'Glow')) : row('Glow', 'Dark theme only', h('span', { className: 'off' }, 'Off')),
            s.bloom && s.theme === 'dark' ? row('Glow amount', null, num('bloomAmount', 10, 100, 5, '%')) : null,
            row('Quiet when idle', 'After 8 s, only the center and search stay', sw('idle', 'Quiet when idle'))
          ])
        ];
      },
      Data: function () {
        return [
          group('', [
            row('Export', 'A file with all your settings', btn('Export', exportAll)),
            row('Import', null, h(React.Fragment, null, btn('Import', function () { fileRef.current.click(); }), h('input', { ref: fileRef, type: 'file', accept: 'application/json', hidden: true, onChange: importAll }))),
            row('Reset', 'Everything back to the start. You can undo', h(D.HoldButton, { ms: 1000, doneText: 'Reset', onDone: function () { var before = s; set(Object.assign({}, DEFAULTS)); p.undo('Settings reset', function () { set(before); }); } }, 'Hold'))
          ])
        ];
      }
    };
    useEffect(function () {
      if (!p.open) return;
      function key(e) { if (e.key === 'Escape') p.onClose(); }
      addEventListener('keydown', key); return function () { removeEventListener('keydown', key); };
    }, [p.open]);
    return h(Gone, { show: p.open, cls: 'panelg' },
      h('div', { className: 'panel', role: 'dialog', 'aria-label': 'Settings', 'data-object': '' },
        h('div', { className: 'ptop' }, h('h3', null, 'Settings'),
          h(D.Segmented, { label: 'Detail', options: ['Simple', 'Advanced'], value: adv ? 'Advanced' : 'Simple', onChange: function (v) { set({ advanced: v === 'Advanced' }); } })),
        h('div', { className: 'pbody' }, h('div', { className: 'set' }, tabs[cur]())),
        h('nav', { className: 'ptabs', role: 'tablist' }, Object.keys(tabs).map(function (k) {
          return h('button', { key: k, type: 'button', role: 'tab', 'aria-selected': cur === k, className: cur === k ? 'on' : '', onClick: function () { setCur(k); } }, k);
        }))));
  }
  // small previews of each field, in its own characters
  var THUMB = { drift: ' .:-=+:. \n.:=+*+=:.\n :-=+=-: ', night: ' .  *   .\n   .   + \n*    .   ', rain: ' | :  | :\n : |  : |\n |  : |  ', tide: '         \n.-=*=-.  \n=*#%#*=-.', contour: ' .-=-.   \n-=   =-. \n .-=-.  =', snow: ' *  .  * \n.  *  .  \n=-=-=-=-=' };

  function AddShortcut(p) {
    var a = useState(''), b = useState('');
    function add() {
      var url = b[0].trim(); if (!url) return;
      if (!/^https?:\/\//.test(url)) url = 'https://' + url;
      p.add({ name: a[0].trim() || domain(url), url: url }); a[1](''); b[1](''); p.onClose();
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
  function useViewport() {
    var st = useState([innerWidth, innerHeight]);
    useEffect(function () { var f = function () { st[1]([innerWidth, innerHeight]); }; addEventListener('resize', f); return function () { removeEventListener('resize', f); }; }, []);
    return st[0];
  }
  function faceStyle(k) { var f = FACES[k] || FACES.sans; return { fontFamily: f.font }; }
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
      var digit = h('span', { className: 'dg', style: { width: w } }, c);
      if (p.mode === 'plain') return h('span', { key: 'd' + key, className: 'dgw', style: { width: w } }, digit);
      return h('span', { key: 'd' + key, className: 'dgw', style: { width: w } },
        h(D.DitherSwap, { id: c, inline: true, duration: p.fast && i >= chars.length - 2 ? 200 : 520 }, digit));
    }));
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
  function Hero(p) {
    var s = p.s, vp = useViewport(), now = p.now;
    var base = Math.min(vp[0] * 0.13, vp[1] * 0.22) * s.heroSize / 100;
    if (s.hero === 'minimal') return null;
    if (s.hero === 'logo') {
      if (s.logoKind === 'word') {
        var word = (s.logoText || '').trim() || 'Dithergrain', f1 = FACES[s.logoFace] || FACES.pixel;
        return h('div', { className: 'hero logo-word', 'data-hug': '', style: { fontSize: base * 0.42, fontFamily: f1.font, fontWeight: f1.weight, letterSpacing: f1.ls + 'em' } }, word);
      }
      if (s.logoKind === 'image' && !s.logoImage) return h('div', { className: 'hero', 'data-hug': '' }, h('p', { className: 'muted' }, 'Pick a picture in Settings, Center.'));
      var lockup = (s.logoKind === 'helium' || s.logoKind === 'chrome') && s.logoWord !== false;
      var ratio = lockup ? Grain.marks.ratio[s.logoKind] : 1;
      var hpx = Math.round(lockup ? base * (s.logoKind === 'chrome' ? 0.66 : 0.52) : base * 0.95);
      var wpx = Math.min(vp[0] - 48, Math.round(hpx * ratio)); hpx = Math.round(wpx / ratio);
      return h('div', { className: 'hero logo-mark', 'data-mark': s.logoKind, 'data-arg': s.logoKind === 'image' ? s.logoImage.src : lockup ? '' : 'mark', role: 'img', 'aria-label': s.logoKind === 'image' ? 'Logo' : { grain: 'Dithergrain', helium: 'Helium', chrome: 'Chrome' }[s.logoKind] + ' logo', style: { width: wpx, height: hpx } });
    }
    var hr = now.getHours(), h24 = s.hours === '24 h';
    var ampm = !h24 ? h('span', { className: 'ampm' }, hr < 12 ? 'am' : 'pm') : null;
    if (s.hero === 'greeting') {
      var f0 = FACES[s.greetFace] || FACES.sans;
      return h('div', { className: 'hero greet' },
        h('p', { className: 'gline' + (s.greetLines === 'one' ? ' one' : ''), 'data-hug': '', style: { fontSize: s.greetLines === 'one' ? fitLine(p.greeting, f0, vp[0] - 64, base * 0.3) : base * 0.3, fontFamily: f0.font, fontWeight: f0.weight, letterSpacing: f0.ls + 'em' } }, h(D.Scramble, { text: p.greeting })),
        s.greetClock ? h('p', { className: 'gtime', 'data-hug': '' }, h(D.Roll, { value: clockText(s, now) + (h24 ? '' : hr < 12 ? ' am' : ' pm') })) : null);
    }
    var time = clockText(s, now), size = base * (s.seconds ? 0.72 : 1), face = FACES[s.clock] || FACES.sans;
    var style = { fontSize: size, fontFamily: face.font, fontWeight: face.weight, letterSpacing: face.ls + 'em' };
    var digits = s.clockStyle === 'roll' ? h(D.Roll, { value: time }) : h(DitherDigits, { text: time, fast: s.seconds, face: face, mode: s.clockStyle });
    return h('div', { className: 'hero clock', 'data-hug': '', style: style },
      h('span', { className: 'o-sr' }, 'Time ' + time), digits, ampm);
  }

  // date, time and weather, in the corner or under the center piece
  function Info(p) {
    var s = p.s, w = p.weather, parts = [];
    if (s.showDate) parts.push(h('span', { key: 'd' }, p.now.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })));
    if (s.infoTime && s.hero !== 'clock') parts.push(h('span', { key: 't' }, h(D.Roll, { value: clockText(s, p.now) })));
    if (s.showWeather && s.city) {
      parts.push(!w ? h('span', { key: 'w' }, s.city.name) : w.error ? h('span', { key: 'w' }, s.city.name + ', weather unavailable')
        : h('span', { key: 'w' }, h('b', null, h(D.Roll, { value: w.temp })), '°C ', w.word, ', ', s.city.name));
    }
    if (!parts.length) return null;
    var out = []; parts.forEach(function (x, i) { if (i) out.push(h('span', { key: 's' + i, className: 'sep' }, '/')); out.push(x); });
    return h('div', { className: 'meta at-' + p.place, 'data-hug': '', style: faceStyle(s.infoFace) }, out);
  }

  // Unloads through the dither, then leaves the page so the field can fill the space.
  function Gone(p) {
    var m = useState(p.show), mounted = m[0], setMounted = m[1];
    var back = useRef(false);
    useEffect(function () { if (p.show && !mounted) { back.current = true; setMounted(true); } }, [p.show]);
    if (!mounted) return null;
    return h(D.Dither, {
      show: p.show, appear: back.current, whenSeen: false, className: 'gone' + (p.cls ? ' ' + p.cls : ''),
      duration: p.k && p.k !== 1 ? Math.round(900 * p.k) : undefined,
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
    return h('div', { className: 'undo', 'data-object': '' },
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
    var s = p.s, any = s.btnFocus || s.btnTheme || s.btnSettings;
    var b = function (show, label, icon, on, act) {
      return show || !any ? h('button', { key: label, type: 'button', className: 'pb' + (act ? ' on' : ''), onClick: on, 'aria-label': label, title: label }, h(Ico, { name: icon })) : null;
    };
    return h('div', { className: 'corner' + (any ? '' : ' hidden') },
      h('div', { className: 'pill', 'data-object': '' },
        b(s.btnFocus, s.focus ? 'Show all' : 'Focus', 'focus', p.onFocus, s.focus),
        b(s.btnTheme, s.theme === 'dark' ? 'Light' : 'Dark', 'theme', p.onTheme),
        b(s.btnSettings, 'Settings', 'set', p.onSettings, p.open)));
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
    var k = 1 / (s.motion || 1);
    var greeting = useMemo(function () { return sayGreeting(heldGreeting(!!(s.userName || '').trim()), s.userName); }, [!!(s.userName || '').trim(), s.userName]);
    var un = useState(null), undo = un[0], setUndo = un[1];
    var idle = useIdle(s.idle && !settingsOpen && !cmdOpen && !addOpen && !q);
    var sg = useState(p.intro && p.intro !== 'Sweep' ? 0 : 9), stage = sg[0], setStage = sg[1];
    var timers = useRef([]);
    function runIntro(kind, kk) {
      timers.current.forEach(clearTimeout); timers.current = [];
      if (!kind || kind === 'None' || kind === 'Sweep') { setStage(9); return; }
      var ms = window.Grain ? Grain.intro(kind.toLowerCase()) : 0;
      if (!ms) { setStage(9); return; }
      setStage(0);
      var at = ms * (kind === 'Warp' ? 0.5 : 0.4);
      [1, 2, 3, 4].forEach(function (n) { timers.current.push(setTimeout(function () { setStage(n); }, at + (n - 1) * 110 * kk)); });
    }
    useEffect(function () { if (p.intro) runIntro(p.intro, k); }, []);
    function replay() {
      if (s.intro === 'Sweep') { setStage(0); setTimeout(function () { setStage(9); }, 60); window.Grain && Grain.intro('scatter'); return; }
      runIntro(s.intro === 'None' ? 'Warp' : s.intro, k);
    }
    function offerUndo(text, fn) { setUndo({ text: text, fn: fn, id: Math.random() }); }
    useEffect(function () { if (!undo) return; var t = setTimeout(function () { setUndo(null); }, 6000); return function () { clearTimeout(t); }; }, [undo]);
    useEffect(function () {
      Grain.onSlow(function (f) { setS(function (prev) { if (prev.effects !== 'Full') return prev; var n = Object.assign({}, prev, { effects: 'Light' }); store.set(n); return n; }); toast('Slow frames (' + f + ' fps). Field set to 30 fps.'); });
    }, []);

    function set(patch) { setS(function (prev) { var n = Object.assign({}, prev, patch); store.set(n); return n; }); }

    useEffect(function () {
      var de = document.documentElement;
      de.dataset.theme = s.theme;
      var glow = !!s.bloom && s.theme === 'dark';
      de.toggleAttribute('data-bloom', glow);
      de.style.setProperty('--bloom', s.bloom ? s.bloomAmount / 100 : 0);
      Grain.set({ style: s.field, cell: s.cell, speed: s.speed, density: s.density / 100, pointer: s.pointer, motion: k, cap: CAPS[s.effects], ripple: !!s.ripples, bloom: glow ? s.bloomAmount / 100 : 0 });
    }, [s.theme, s.field, s.cell, s.speed, s.density, s.pointer, s.motion, s.effects, s.bloom, s.bloomAmount, s.ripples]);

    // type anywhere to search; / to focus; , for settings; Ctrl or Cmd K for commands
    useEffect(function () {
      function onKey(e) {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setCmd(true); return; }
        if (settingsOpen || addOpen || cmdOpen) return;
        var t = e.target, typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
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
        { label: s.theme === 'dark' ? 'Light theme' : 'Dark theme' },
        { label: 'Add a shortcut' },
        { label: edit ? 'Stop editing shortcuts' : 'Edit shortcuts' },
        { label: 'Play intro' }
      ].concat(FIELDS.map(function (f) { return { label: 'Field: ' + f.title }; }))
        .concat(s.links.map(function (l) { return { label: 'Open ' + l.name }; }));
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
      else if (label.indexOf('Open ') === 0) { var l = s.links.find(function (x) { return 'Open ' + x.name === label; }); l && go(l.url); }
    }

    var anim = s.changeAnim !== false;
    var info = h(Info, { s: s, now: now, weather: weather, place: s.infoPlace });
    var page = h('div', { className: 'page g-' + (s.gap || 'Tight').toLowerCase() },
      h('header', { className: 'top' },
        h(Gone, { k: k, show: stage >= 4 && !s.focus && s.infoPlace === 'corner' }, h(Quiet, { hide: idle }, info))),
      h('main', { className: 'main a-' + s.align + ' v-' + s.valign },
        h(Gone, { k: k, show: stage >= 1 && !s.focus && s.hero !== 'minimal' },
          h(Swap, { on: anim, id: [s.hero, s.clock, s.clockStyle, s.logoKind, s.logoWord, s.greetFace, s.greetLines, s.logoFace, s.align].join() }, h(Hero, { s: s, now: now, greeting: greeting }))),
        h(Gone, { k: k, show: stage >= 1 && !s.focus && s.infoPlace === 'center' }, h(Swap, { on: anim, id: s.infoFace + s.align }, info)),
        h(Gone, { k: k, show: stage >= 2 && (s.showSearch || s.focus) },
          h(Swap, { on: anim, id: s.searchStyle + s.searchSize + s.searchFace + s.align },
            h('div', { className: 'sface', style: faceStyle(s.searchFace) },
              h(Search, { q: q, setQ: setQ, inputRef: inputRef, engine: s.engine, look: s.searchStyle, size: s.searchSize, toast: toast, ripple: s.ripples })))),
        h(Gone, { k: k, show: stage >= 3 && !s.focus && s.shortcuts }, h(Quiet, { hide: idle && !edit },
          h(Swap, { on: anim, id: s.tile + s.tileLabels + s.tileCols + s.tileFace + s.align },
            h('div', { className: 'links', style: faceStyle(s.tileFace) },
              h(Shortcuts, {
                links: s.links, edit: edit, tile: s.tile, labels: s.tileLabels, cols: s.tileCols, onAdd: function () { setAdd(true); },
                remove: function (i) { var before = s.links, gone = s.links[i]; set({ links: s.links.filter(function (_, j) { return j !== i; }) }); offerUndo('Removed ' + gone.name, function () { set({ links: before }); }); },
                move: function (a, b) { var l = s.links.slice(), x = l.splice(a, 1)[0]; l.splice(b, 0, x); set({ links: l }); }
              }),
              h('div', { className: 'under', 'data-hug': '' }, h(D.Button, { variant: 'quiet', size: 'sm', onClick: function () { setEdit(!edit); } }, edit ? 'Done editing' : 'Edit shortcuts'))))))
      ),
      h(Gone, { k: k, show: stage >= 4 && (s.showName || (s.hints && !s.focus)), cls: 'footg' }, h(Quiet, { hide: idle },
        h('footer', { className: 'foot' },
          s.showName ? h('span', { className: 'name', 'data-hug': '' }, 'Dithergrain') : null,
          s.hints && !s.focus ? h('span', { className: 'keys', 'data-hug': '' }, h('kbd', null, '/'), ' search  ', h('kbd', null, '!'), ' sites  ', h('kbd', null, ','), ' settings  ', h('kbd', null, 'Ctrl K'), ' commands') : null
        ))),
      h(Gone, { k: k, show: stage >= 4, cls: 'pillg' }, h(Quiet, { hide: idle && !settingsOpen },
        h(Pill, { s: s, open: settingsOpen, onFocus: function () { set({ focus: !s.focus }); }, onTheme: function () { set({ theme: s.theme === 'dark' ? 'light' : 'dark' }); }, onSettings: function () { setSettings(!settingsOpen); } }))),
      h(UndoBar, { item: undo, onUndo: function () { if (undo) { undo.fn(); setUndo(null); toast('Undone'); } } }),
      h(Settings, { open: settingsOpen, onClose: function () { setSettings(false); }, s: s, set: set, toast: toast, replay: replay, undo: offerUndo, onAdd: function () { setAdd(true); } }),
      h(AddShortcut, { open: addOpen, onClose: function () { setAdd(false); }, add: function (l) { set({ links: s.links.concat([l]) }); toast('Added ' + l.name); } }),
      h(D.Command, { open: cmdOpen, onClose: function () { setCmd(false); }, items: cmdItems, onPick: pick }),
      h(D.Toasts, { list: toasts })
    );

    if (p.intro === 'Sweep') return h(D.Sweep, { show: true, duration: Math.round(1100 * k) }, page);
    return h(D.DitherGroup, { off: true }, page);
  }

  // Change field: each tab, hourly or daily, never the same one twice in a row for each tab
  function rotated(s) {
    var list = FIELDS.map(function (f) { return f.value; }), i = list.indexOf(s.field);
    if (s.rotate === 'Each tab') { var n = Math.floor(Math.random() * (list.length - 1)); return list[n >= i ? n + 1 : n]; }
    if (s.rotate === 'Hourly') return list[Math.floor(Date.now() / 3600000) % list.length];
    if (s.rotate === 'Daily') { var d = new Date(); return list[Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 86400000) % list.length]; }
    return s.field;
  }

  // ---- start --------------------------------------------------------------
  Promise.all([store.get(), firstTabOfSession()]).then(function (r) {
    var s = Object.assign({}, DEFAULTS, r[0] || {});
    // older settings: the load effect became the Sweep intro; the cell clock became the dither change
    if (s.sweep) { s.introWhen = s.sweep; s.intro = 'Sweep'; delete s.sweep; }
    if (s.clockStyle === 'grain') s.clockStyle = 'dither';
    if (SEARCH_STYLES.indexOf(s.searchStyle) < 0) s.searchStyle = 'Brackets';
    if (['grain', 'helium', 'chrome', 'word', 'image'].indexOf(s.logoKind) < 0) s.logoKind = 'grain';
    if (s.clockStyle === 'type') s.clockStyle = 'roll';
    s.field = rotated(s);
    document.documentElement.dataset.theme = s.theme;
    Grain.set({ style: s.field, cell: s.cell, speed: s.speed, density: s.density / 100, pointer: s.pointer, motion: 1 / (s.motion || 1), cap: CAPS[s.effects], ripple: !!s.ripples, bloom: s.bloom && s.theme === 'dark' ? s.bloomAmount / 100 : 0 });
    Grain.mount(document.body);
    var play = s.effects !== 'Still' && (s.introWhen === 'Every tab' || (s.introWhen === 'First tab' && r[1]));
    ReactDOM.createRoot(document.getElementById('root')).render(h(App, { initial: s, intro: play ? s.intro : null }));
  });
})();
