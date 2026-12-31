import { DEF, KINDS } from '../widgets/data.js';
import {
  BANGS,
  CAPS,
  CLOCK_CHANGE,
  CYCLE,
  ENGINES,
  FACES,
  FIELDS,
  INTROS,
  MONO_ONLY,
  PANEL_STYLES,
  SEARCH_STYLES,
  SPACE,
} from './data.js';
import { CALENDAR_URL } from '../widgets/calendar.js';
import { LOOKS } from '../field/looks.js';
import { safeUrl, domain } from './url.js';

// Every setting and what a new install starts with. A stored value is kept only if its key is here.
const DEFAULTS = {
  v: 3,
  searchPanel: 'Match',
  searchSites: 'Match',
  field: 'night',
  palettes: {},
  tints: {},
  trios: {}, // three colours of your own, '#rrggbb' each
  glows: {},
  blooms: {},
  knobs: {},
  moonPhase: -1, // today's, or 0 to 100 through the month
  picture: '', // the id of your image, see picture.js
  pictureFit: 'fill',
  pictureInvert: false,
  cell: 12,
  speed: 5,
  density: 50,
  pointer: true,
  clock: 'sans',
  hours: '24 h',
  engine: 'Google',
  cycle: CYCLE,
  uiScale: 100,
  intro: 'Field',
  introWhen: 'First tab',
  motion: 1,
  effects: 'Full',
  idle: false,
  rotate: 'Never',
  greetClock: true,
  shortcuts: true,
  focus: false,
  city: null,
  hero: 'clock',
  clockStyle: 'plain',
  seconds: false,
  heroSize: 100,
  logoKind: 'grain',
  logoText: 'Dithergrain',
  logoImage: null,
  logoGrain: 'coarse',
  align: 'left',
  valign: 'middle',
  gap: 'Tight',
  showDate: true,
  showSearch: true,
  hints: true,
  showName: true,
  infoPlace: 'corner',
  space: 'Normal',
  infoTime: true,
  showWeather: true,
  infoFace: 'sans',
  infoStyle: 'plain',
  searchPlace: 'with',
  searchAlign: 'center',
  clockWeight: 0,
  greetWeight: 0,
  logoWeight: 0,
  widgetWeight: 0,
  greetFace: 'sans',
  searchFace: 'sans',
  tileFace: 'sans',
  btnFocus: true,
  btnSettings: true,
  ripples: false,
  color: 'color',
  colors: {},
  amount: {},
  pane: 'glass',
  press: false,
  frost: 60,
  tint: 30,
  glassGrain: 20,
  glassRound: true,
  dateFmt: 'long',
  units: 'C',
  dayField: 'drift',
  nightField: 'night',
  dayAt: '07:00',
  nightAt: '19:00',
  battery: 'move',
  searchStyle: 'Box',
  tileLook: 'plain',
  folderLook: 'slash',
  folderView: 'accordion',
  pasteGo: true,
  findTabs: false,
  findHist: false,
  findClosed: false,
  findLive: false,
  logoFace: 'pixel',
  logoWord: true,
  userName: '',
  greetLines: 'two',
  searchSize: 'M',
  tile: 'S',
  linksPlace: 'top',
  linksAlign: 'auto',
  linksMax: 0, // how many shortcuts show at most; 0: as many as fit
  linksRows: 1,
  linksMore: 'always',
  infoSide: 'right',
  links: [
    { name: 'Mail', url: 'https://mail.google.com' },
    { name: 'Calendar', url: 'https://calendar.google.com' },
    { name: 'GitHub', url: 'https://github.com' },
    { name: 'YouTube', url: 'https://www.youtube.com' },
    { name: 'Drive', url: 'https://drive.google.com' },
    { name: 'Claude', url: 'https://claude.ai' },
  ],
  ...DEF,
};

function cleanLinks(list) {
  const out = [];
  (Array.isArray(list) ? list : []).forEach((l) => {
    if (!l || out.length >= 200) return;
    if (l.folder === true && typeof l.fid === 'string' && /^[\w-]{1,40}$/.test(l.fid)) {
      out.push({ name: String(l.name || 'Folder').slice(0, 60), fid: l.fid, folder: true });
      return;
    }
    const url = safeUrl(l.url);
    if (!url) return;
    const o = { name: String(l.name || domain(url)).slice(0, 60), url };
    if (typeof l.bid === 'string' && /^[\w-]{1,40}$/.test(l.bid)) o.bid = l.bid;
    if (o.bid && l.own === true) o.own = true;
    out.push(o);
  });
  return out;
}

const text = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
const isPlain = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

// a value for each background, where it is a good one
const perField = (good) => (v) => {
  const out = {};
  if (isPlain(v)) for (const { value } of FIELDS) if (good(v[value], value)) out[value] = v[value];
  return out;
};
const percent = (v) => Number.isFinite(v) && v >= 0 && v <= 100;

// settings that need more than a check of their type
const CHECK = {
  links: cleanLinks,
  amount(v) {
    const out = {};
    if (isPlain(v))
      for (const { value } of FIELDS) if (Number.isFinite(v[value])) out[value] = Math.max(0, Math.min(100, v[value]));
    return out;
  },
  colors: perField((v) => ['mono', 'color', 'tint'].includes(v)),
  palettes: perField((v, field) => typeof v === 'string' && Object.hasOwn(LOOKS[field]?.palettes || {}, v)),
  tints: perField((v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)),
  trios: perField((v) => Array.isArray(v) && v.length === 3 && v.every((c) => /^#[0-9a-f]{6}$/i.test(c))),
  glows: perField(percent),
  blooms: perField(percent),
  knobs: perField(percent),
  moonPhase: (v) => (percent(v) ? v : -1),
  picture: (v) => (typeof v === 'string' && /^\w{1,20}$/.test(v) ? v : ''),
  city: (v) =>
    isPlain(v) && Number.isFinite(v.lat) && Number.isFinite(v.lon) && Math.abs(v.lat) <= 90 && Math.abs(v.lon) <= 180
      ? { name: text(v.name, 80), lat: v.lat, lon: v.lon }
      : null,
  logoImage: (v) =>
    isPlain(v) &&
    typeof v.src === 'string' &&
    /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(v.src) &&
    v.src.length < 2e6 &&
    /^\d{1,4} \/ \d{1,4}$/.test(v.ratio)
      ? { src: v.src, ratio: v.ratio }
      : null,
  cycle(v) {
    const known = Array.isArray(v) ? BANGS.map((b) => b.key).filter((k) => v.includes(k)) : [];
    return known.length ? v.filter((k) => known.includes(k)) : CYCLE;
  },
  widgets: (v) =>
    (Array.isArray(v) ? v : DEF.widgets)
      .filter((w) => isPlain(w) && KINDS[w.k])
      .slice(0, 40)
      .map((w, i) => ({
        id: text(w.id, 40) || `w${i}`,
        k: w.k,
        d: KINDS[w.k].d.some((d) => d[0] === w.d) ? w.d : 'A',
        z: ['S', 'M', 'L'].includes(w.z) ? w.z : 'S',
      })),
  todos: (v) =>
    (Array.isArray(v) ? v : [])
      .filter((t) => isPlain(t) && typeof t.t === 'string')
      .slice(0, 200)
      .map((t) => ({ t: t.t.slice(0, 200), d: !!t.d })),
  icsUrls: (v) => (Array.isArray(v) ? v : []).filter((u) => typeof u === 'string' && CALENDAR_URL.test(u)).slice(0, 20),
  icsUrl: (v) => (typeof v === 'string' && CALENDAR_URL.test(v) ? v : ''),
  wtimer: (v) =>
    isPlain(v) && [v.min, v.end, v.left].every(Number.isFinite) ? { min: v.min, end: v.end, left: v.left } : DEF.wtimer,
  cities: (v) => text(v, 4000),
  events: (v) => text(v, 20000),
};

// settings from storage or an imported file: known keys only, each of the kind it starts as
function clean(o) {
  const s = { ...DEFAULTS };
  if (!isPlain(o)) return s;
  for (const k of Object.keys(DEFAULTS)) {
    if (!(k in o)) continue;
    const v = o[k];
    if (CHECK[k]) s[k] = CHECK[k](v);
    else if (typeof v === typeof DEFAULTS[k] && (typeof v !== 'number' || Number.isFinite(v)))
      s[k] = typeof v === 'string' ? v.slice(0, 200) : v;
  }
  return s;
}

function colorOf(s, field) {
  const c = s.colors[field];
  if (field === 'bare') return 'mono';
  if (MONO_ONLY[field]) return c === 'tint' ? 'tint' : 'mono';
  return c || (s.color === 'mono' ? 'mono' : 'color');
}

const paletteOf = (s, field) => s.palettes[field] || Object.keys(LOOKS[field]?.palettes || {})[0] || '';
const ownOn = (s, field) =>
  colorOf(s, field) === 'color' && !!LOOKS[field]?.own && paletteOf(s, field) === 'Your colors';
const glowOf = (s, field) => s.glows[field] ?? 50;
// the wide light round the glow; where a background has no control for it, it goes with the glow
const bloomOf = (s, field) => (LOOKS[field]?.bloom ? (s.blooms[field] ?? 50) : glowOf(s, field));
const trioOf = (s, field) => s.trios[field] || Object.values(LOOKS[field]?.own || {});
const knobOf = (s, field) => s.knobs[field] ?? Math.round((LOOKS[field]?.knob.def ?? 0.5) * 100);
const TINT = '#ffb45c';
const tintOf = (s, field) => s.tints[field] || TINT;

// the backgrounds on offer: your image only once there is one
const fieldsOf = (s) => FIELDS.filter((f) => f.value !== 'image' || s.picture);

function amountOf(s, field) {
  const a = s.amount && s.amount[field];
  return typeof a === 'number' && isFinite(a) ? a : s.density;
}

// older settings, and values that are no longer offered
// values each choice may take; anything else goes back to the default
const ONE_OF = {
  searchStyle: SEARCH_STYLES,
  searchPanel: ['Match', ...PANEL_STYLES],
  searchSites: ['Match', ...PANEL_STYLES],
  searchPlace: ['with', 'top', 'bottom'],
  searchAlign: ['left', 'center', 'right'],
  searchSize: ['S', 'M', 'L'],
  engine: Object.keys(ENGINES),
  hero: ['clock', 'greeting', 'logo', 'minimal'],
  logoKind: ['grain', 'helium', 'chrome', 'word', 'image'],
  clockStyle: CLOCK_CHANGE.map((c) => c[0]),
  hours: ['12 h', '24 h'],
  greetLines: ['one', 'two'],
  align: ['left', 'center', 'right'],
  valign: ['top', 'middle', 'bottom'],
  gap: ['Tight', 'Normal', 'Roomy'],
  space: Object.keys(SPACE),
  tile: ['S', 'M', 'L'],
  linksPlace: ['top', 'center'],
  linksRows: [1, 2, 3],
  linksMore: ['always', 'needed'],
  linksAlign: ['auto', 'left', 'center', 'right'],
  color: ['mono', 'color'],
  pictureFit: ['fill', 'fit'],
  dateFmt: ['long', 'short', 'num', 'iso'],
  units: ['C', 'F'],
  battery: ['move', 'still'],
  effects: Object.keys(CAPS),
  pane: ['glass', 'plain'],
  infoStyle: ['plain', 'brackets', 'cells', 'ledger', 'prompt', 'meters', 'tab'],
  infoPlace: ['corner', 'center', 'off'],
  infoSide: ['left', 'right'],
  rotate: ['Never', 'Each tab', 'Hourly', 'Daily', 'By time'],
  intro: INTROS,
  introWhen: ['First tab', 'Every tab', 'Never'],
  weekStart: ['mon', 'sun', 'sat'],
  widgetHours: ['follow', '12', '24'],
  clock: Object.keys(FACES),
  greetFace: Object.keys(FACES),
  searchFace: Object.keys(FACES),
  tileFace: Object.keys(FACES),
  infoFace: Object.keys(FACES),
  logoFace: Object.keys(FACES),
  widgetFace: ['main', ...Object.keys(FACES)],
  field: FIELDS.map((f) => f.value),
  dayField: FIELDS.map((f) => f.value),
  nightField: FIELDS.map((f) => f.value),
};

const OLD_DEFAULTS = { searchStyle: 'Brackets', tileLook: 'brackets', clockStyle: 'dither', infoFace: 'mono' };

// settings of older versions, and values that are no longer offered; raw is what was stored
function migrate(s, raw = s) {
  // before 0.7 the load effect was a setting of its own
  if (typeof raw?.sweep === 'string') s.introWhen = raw.sweep;
  if (s.clockStyle === 'grain') s.clockStyle = 'dither';
  if (s.clockStyle === 'type') s.clockStyle = 'roll';
  // 4.7: the plain looks became the defaults. What was still on the old default follows; the rest stays.
  if (!(raw?.v >= 3)) for (const [k, was] of Object.entries(OLD_DEFAULTS)) if (raw[k] === was) s[k] = DEFAULTS[k];
  // 3.0.3: each ball scene became a background
  if (s.field === 'ball' && raw?.ballStyle && raw.ballStyle !== 'bayer') s.field = `ball-${raw.ballStyle}`;
  // 4.6: More has a choice of its own, and a block of shortcuts keeps its rows
  if (raw?.hideMore === true && raw.linksMore == null) s.linksMore = 'needed';
  if (raw?.linksPlace === 'center' && raw.linksRows == null) s.linksRows = 3;
  // 4.5: Drift's scheme became its palette
  if (typeof raw?.driftScheme === 'string' && !raw.palettes) {
    const name = raw.driftScheme[0]?.toUpperCase() + raw.driftScheme.slice(1);
    s.palettes = CHECK.palettes({ drift: name });
  }
  for (const [k, list] of Object.entries(ONE_OF)) if (!list.includes(s[k])) s[k] = DEFAULTS[k];
  for (const k of ['field', 'dayField', 'nightField']) if (s[k] === 'image' && !s.picture) s[k] = DEFAULTS[k];
  if (!/^\d\d:\d\d$/.test(s.dayAt)) s.dayAt = DEFAULTS.dayAt;
  if (!/^\d\d:\d\d$/.test(s.nightAt)) s.nightAt = DEFAULTS.nightAt;
  s.linksMax = Math.max(0, Math.min(20, Math.round(s.linksMax)));
  s.uiScale = Math.max(60, Math.min(140, s.uiScale));
  s.cell = Math.max(8, Math.min(22, Math.round(s.cell)));
  s.v = DEFAULTS.v;
  return s;
}

// Change field: each tab, hourly or daily, never the same one twice in a row for each tab
function rotated(s) {
  const list = fieldsOf(s).map((f) => f.value),
    i = list.indexOf(s.field);
  if (s.rotate === 'Each tab') {
    const n = Math.floor(Math.random() * (list.length - 1));
    return list[n >= i ? n + 1 : n];
  }
  if (s.rotate === 'Hourly') return list[Math.floor(Date.now() / 3600000) % list.length];
  if (s.rotate === 'Daily') {
    const d = new Date();
    return list[Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 86400000) % list.length];
  }
  if (s.rotate === 'By time') return timeField(s, new Date());
  return s.field;
}

// By time of day: the day background from dayAt, the night one from nightAt
function timeField(s, d) {
  function mins(t) {
    const m = /^(\d\d):(\d\d)$/.exec(t || '');
    return m ? +m[1] * 60 + +m[2] : 0;
  }
  const n = d.getHours() * 60 + d.getMinutes(),
    a = mins(s.dayAt),
    b = mins(s.nightAt);
  const day = a <= b ? n >= a && n < b : n >= a || n < b;
  return day ? s.dayField : s.nightField;
}

// what the background needs to know
function fieldOpts(s, style, still) {
  return {
    style,
    cell: s.cell,
    speed: s.speed,
    density: amountOf(s, style) / 100,
    pointer: s.pointer,
    motion: 1 / (s.motion || 1),
    cap: still ? 0 : CAPS[s.effects],
    ripple: s.ripples,
    clear: SPACE[s.space],
    color: colorOf(s, style) === 'color',
    ink: colorOf(s, style) === 'tint' ? tintOf(s, style) : '',
    palette: paletteOf(s, style),
    own: ownOn(s, style) ? trioOf(s, style).join() : '',
    glow: glowOf(s, style) / 100,
    bloom: bloomOf(s, style) / 100,
    knob: knobOf(s, style) / 100,
    phase: s.moonPhase < 0 ? null : s.moonPhase / 100,
    picture: s.picture,
    fit: s.pictureFit,
    invert: s.pictureInvert,
    glass: s.pane === 'glass' && style !== 'bare',
    frost: s.frost / 100,
    tint: s.tint / 100,
    noise: s.glassGrain / 100,
    round: s.glassRound,
    align: s.align,
    press: s.press,
  };
}

export {
  fieldsOf,
  paletteOf,
  glowOf,
  bloomOf,
  trioOf,
  ownOn,
  knobOf,
  tintOf,
  DEFAULTS,
  clean,
  colorOf,
  amountOf,
  migrate,
  rotated,
  timeField,
  fieldOpts,
};
