import { api, isExt } from './env.js';

// ---- storage: the extension's own in the extension, localStorage elsewhere -----
const store = {
  get(key = 'dt') {
    if (isExt && api.storage) return api.storage.local.get(key).then((r) => r[key]);
    try {
      return Promise.resolve(JSON.parse(localStorage.getItem(key) || 'null'));
    } catch {
      return Promise.resolve(null);
    }
  },
  set(v, key = 'dt') {
    if (isExt && api.storage) return api.storage.local.set({ [key]: v });
    try {
      localStorage.setItem(key, JSON.stringify(v));
    } catch {
      /* storage blocked: keep in memory */
    }
    return Promise.resolve();
  },
};

// Settings are written a moment after the last change, not on every step of a slider, and at once
// when the tab goes away. Other open tabs hear of it, so none of them later writes old settings back.
const TAB = Math.random().toString(36).slice(2);
let waiting = null;
let timer = 0;
let count = 0;

function flush() {
  clearTimeout(timer);
  timer = 0;
  if (!waiting) return;
  const dt = waiting;
  waiting = null;
  if (isExt && api.storage) api.storage.local.set({ dt, by: `${TAB}.${count++}` });
  else store.set(dt);
}

function save(dt) {
  waiting = dt;
  timer ||= setTimeout(flush, 120);
}
addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', () => document.hidden && flush());

// calls back with the settings another tab has saved
function onSaved(fn) {
  if (isExt && api.storage?.onChanged) {
    const f = (c, area) => {
      if (area && area !== 'local') return;
      if (c.dt?.newValue && c.by?.newValue && !c.by.newValue.startsWith(`${TAB}.`)) fn(c.dt.newValue);
    };
    api.storage.onChanged.addListener(f);
    return () => api.storage.onChanged.removeListener(f);
  }
  const f = (e) => e.key === 'dt' && e.newValue && fn(JSON.parse(e.newValue));
  addEventListener('storage', f);
  return () => removeEventListener('storage', f);
}

function firstTabOfSession() {
  try {
    if (isExt && api.storage && api.storage.session) {
      return api.storage.session.get('swept').then((r) => {
        api.storage.session.set({ swept: true });
        return !r.swept;
      });
    }
    const seen = sessionStorage.getItem('swept');
    sessionStorage.setItem('swept', '1');
    return Promise.resolve(!seen);
  } catch {
    return Promise.resolve(true);
  }
}

export { save, onSaved, store, firstTabOfSession };
