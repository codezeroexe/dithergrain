// ---- data ----------------------------------------------------------------
const BANGS = [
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
  ['p', 'Perplexity', 'https://www.perplexity.ai/search?q=%s'],
].map((b) => ({
  key: b[0],
  name: b[1],
  url: b[2],
}));

// the sites Shift+Enter steps through until you choose your own
const CYCLE = ['g', 'yt', 'r', 'gpt', 'claude', 'w'];

const ENGINES = {
  Google: 'https://www.google.com/search?q=%s',
  DuckDuckGo: 'https://duckduckgo.com/?q=%s',
  Bing: 'https://www.bing.com/search?q=%s',
  Brave: 'https://search.brave.com/search?q=%s',
  Kagi: 'https://kagi.com/search?q=%s',
};

const FIELDS = [
  { value: 'drift', title: 'Drift' },
  { value: 'night', title: 'Night' },
  { value: 'rain', title: 'Matrix rain' },
  { value: 'tide', title: 'Tide' },
  { value: 'contour', title: 'Contour' },
  { value: 'snow', title: 'Snow' },
  { value: 'koi', title: 'Koi pond' },
  { value: 'embers', title: 'Embers' },
  { value: 'orbit', title: 'Orbit' },
  { value: 'aurora', title: 'Aurora' },
  { value: 'bare', title: 'Bare' },
  { value: 'hole', title: 'Black hole' },
  { value: 'ball', title: 'Dithergrain' },
  { value: 'ball-globe', title: 'Globe' },
  { value: 'ball-horizon', title: 'Horizon' },
  { value: 'ball-cradle', title: 'Cradle' },
  { value: 'ball-moon', title: 'Moon phase' },
  { value: 'ball-lantern', title: 'Lantern' },
  { value: 'ripple', title: 'Ripple' },
  { value: 'image', title: 'Your image' },
];

// 2.5: one panel renderer, styled to match the search box styles (or picked on its own)
const PANEL_STYLES = ['Box', 'Brackets', 'Cells', 'Ruler', 'Prompt', 'Crop marks', 'Tab', 'Bare'];

const SIZE = { S: 'sm', M: 'md', L: 'lg' };

// ---- settings data --------------------------------------------------------
const SEARCH_STYLES = ['Box', 'Brackets', 'Cells', 'Ruler', 'Prompt', 'Crop marks', 'Tab', 'Bare'];

const INTROS = ['Field', 'Quick', 'None'];

const INTRO_TEXT = {
  Field:
    'Each background builds itself first: stars ignite, the rain starts, the fire catches, the planets are set on their orbits. Then the page arrives.',
  Quick: 'The same, at double speed.',
  None: 'Everything is there at once.',
};

const SPACE = { Tight: 6, Normal: 12, Roomy: 20 };

// what the amount control changes, for each background
const AMOUNT = {
  drift: 'How thick the fog is',
  night: 'How many stars',
  rain: 'How heavy the rain is',
  tide: 'How high the waves run',
  contour: 'How many height lines',
  snow: 'How much snow falls',
  koi: 'How many koi',
  embers: 'How many sparks fly',
  orbit: 'How many stars and rocks',
  aurora: 'How bright the lights are',
  hole: 'How many stars',
  'ball-globe': 'How many stars',
  'ball-horizon': 'How many stars',
  'ball-cradle': 'How many stars',
  'ball-moon': 'How many stars',
  'ball-lantern': 'How many stars',
  ripple: 'How close the lines are',
  image: 'How bright the picture is',
};

const CLOCK_CHANGE = [
  ['plain', 'None'],
  ['roll', 'Roll'],
  ['dither', 'Dither'],
  ['dissolve', 'Dissolve'],
  ['scramble', 'Scramble'],
  ['flap', 'Split-flap'],
];

const CLOCK_TEXT = {
  plain: 'Digits swap at once',
  roll: 'Digits roll over',
  dither: 'A changing digit passes through dither',
  dissolve: 'The old digit breaks into the background\u2019s characters',
  scramble: 'The digit shuffles before it settles',
  flap: 'Digits flip like a departures board',
};

const FACES = {
  sans: { font: '"Geist", system-ui, sans-serif', weight: 550, ls: -0.055 },
  mono: { font: '"Geist Mono", ui-monospace, monospace', weight: 500, ls: -0.06 },
  pixel: { font: '"Geist Pixel Square", "Geist Mono", monospace', weight: 400, ls: 0 },
  serif: { font: '"Geist Serif", Georgia, serif', weight: 400, ls: -0.035 },
};

const FACE_OPTS = { Sans: 'sans', Mono: 'mono', Pixel: 'pixel', Serif: 'serif' };

// one ink: these take a tint, but no palette
const MONO_ONLY = {
  ball: true,
  bare: true,
  'ball-globe': true,
  'ball-horizon': true,
  'ball-cradle': true,
  'ball-moon': true,
  'ball-lantern': true,
};

// ---- settings panel: a sheet down the right side, sections in a rail ----------
// every permission the extension can hold, what it is for, and whether it always holds it
const PERMS = [
  { p: 'storage', why: 'Saves your settings on this computer', always: true },
  { o: 'https://api.open-meteo.com/*', why: 'Weather, from Open-Meteo', always: true },
  { p: 'bookmarks', why: 'Pick shortcuts from your bookmarks' },
  { p: 'tabs', why: 'Find open tabs from the search box' },
  { p: 'history', why: 'Find pages you visited from the search box' },
  { p: 'sessions', why: 'Recently closed tabs' },
  { o: 'https://suggestqueries.google.com/*', why: 'Live search suggestions' },
  { o: 'https://calendar.google.com/*', why: 'Google Calendar events for the calendar widget' },
];

// ---- page ---------------------------------------------------------------
const CAPS = { Full: 1000, Light: 30, Still: 0 };

export {
  CYCLE,
  BANGS,
  ENGINES,
  FIELDS,
  PANEL_STYLES,
  SIZE,
  SEARCH_STYLES,
  INTROS,
  INTRO_TEXT,
  SPACE,
  AMOUNT,
  CLOCK_CHANGE,
  CLOCK_TEXT,
  FACES,
  FACE_OPTS,
  MONO_ONLY,
  PERMS,
  CAPS,
};
