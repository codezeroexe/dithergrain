const KINDS = {
  weather: {
    n: 'Weather',
    d: [
      ['A', 'Today'],
      ['B', 'Week'],
    ],
  },
  todo: {
    n: 'To-do',
    d: [
      ['A', 'List'],
      ['B', 'Terminal'],
    ],
  },
  timer: {
    n: 'Timer',
    d: [
      ['A', 'Digits'],
      ['B', 'Sand'],
    ],
  },
  day: {
    n: 'Day and year',
    d: [
      ['A', 'Day'],
      ['B', 'Year'],
    ],
  },
  clock: {
    n: 'Clock',
    d: [
      ['A', 'Digits'],
      ['B', 'Ring'],
      ['C', 'World'],
      ['D', 'Words'],
    ],
  },
  cal: {
    n: 'Calendar',
    d: [
      ['A', 'Next'],
      ['B', 'Agenda'],
      ['C', 'Month'],
    ],
  },
};

const DEF = {
  widgetsOn: true,
  widgetFace: 'main',
  weekStart: 'mon',
  widgetHours: 'follow',
  icsUrl: '',
  icsUrls: [],
  widgets: [
    { id: 'w1', k: 'weather', d: 'A', z: 'M' },
    { id: 'w2', k: 'clock', d: 'C', z: 'S' },
    { id: 'w3', k: 'todo', d: 'A', z: 'S' },
    { id: 'w4', k: 'cal', d: 'C', z: 'M' },
    { id: 'w5', k: 'timer', d: 'A', z: 'S' },
    { id: 'w6', k: 'day', d: 'A', z: 'S' },
  ],
  todos: [],
  cities: 'London, Europe/London\nNew York, America/New_York\nTokyo, Asia/Tokyo',
  events: '',
  wtimer: { min: 25, end: 0, left: 0 },
};

const DN = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'],
  MN = [
    'january',
    'february',
    'march',
    'april',
    'may',
    'june',
    'july',
    'august',
    'september',
    'october',
    'november',
    'december',
  ];

// ---- weather (Open-Meteo, no key), cached 15 minutes ---------------------------------
const WMO = {
  0: 'clear',
  1: 'clear',
  2: 'cloud',
  3: 'overcast',
  45: 'fog',
  48: 'fog',
  51: 'drizzle',
  53: 'drizzle',
  55: 'drizzle',
  61: 'rain',
  63: 'rain',
  65: 'rain',
  71: 'snow',
  73: 'snow',
  75: 'snow',
  80: 'showers',
  81: 'showers',
  82: 'showers',
  95: 'storm',
  96: 'storm',
  99: 'storm',
};

const ALIAS = {
  kochi: 'Asia/Kolkata',
  cochin: 'Asia/Kolkata',
  mumbai: 'Asia/Kolkata',
  delhi: 'Asia/Kolkata',
  bangalore: 'Asia/Kolkata',
  bengaluru: 'Asia/Kolkata',
  chennai: 'Asia/Kolkata',
  'new york': 'America/New_York',
  nyc: 'America/New_York',
  'san francisco': 'America/Los_Angeles',
  sf: 'America/Los_Angeles',
  seattle: 'America/Los_Angeles',
  boston: 'America/New_York',
  washington: 'America/New_York',
  miami: 'America/New_York',
  austin: 'America/Chicago',
  dallas: 'America/Chicago',
  beijing: 'Asia/Shanghai',
  'hong kong': 'Asia/Hong_Kong',
  seoul: 'Asia/Seoul',
  dubai: 'Asia/Dubai',
  munich: 'Europe/Berlin',
  amsterdam: 'Europe/Amsterdam',
  barcelona: 'Europe/Madrid',
  milan: 'Europe/Rome',
  zurich: 'Europe/Zurich',
  toronto: 'America/Toronto',
  vancouver: 'America/Vancouver',
  sydney: 'Australia/Sydney',
  melbourne: 'Australia/Melbourne',
  auckland: 'Pacific/Auckland',
  'sao paulo': 'America/Sao_Paulo',
};

function findZones(q) {
  q = q.trim().toLowerCase();
  if (!q) return [];
  const all = (Intl.supportedValuesOf ? Intl.supportedValuesOf('timeZone') : []).map((z) => ({
    n: z.split('/').pop().replace(/_/g, ' '),
    tz: z,
  }));
  Object.keys(ALIAS).forEach((k) => {
    all.unshift({ n: k.replace(/\b\w/g, (c) => c.toUpperCase()), tz: ALIAS[k] });
  });
  const seen = {};
  return all
    .filter((z) => {
      const k = z.n + z.tz;
      if (seen[k] || (z.n.toLowerCase().indexOf(q) !== 0 && !z.tz.toLowerCase().includes(q))) return false;
      seen[k] = 1;
      return true;
    })
    .slice(0, 5);
}

function area(s) {
  if (s.valign === 'top') return 'below';
  if (s.valign === 'bottom') return 'above';
  return s.align === 'right' ? 'left' : s.align === 'center' ? 'sides' : 'right';
}

export { KINDS, DEF, DN, MN, WMO, ALIAS, findZones, area };
