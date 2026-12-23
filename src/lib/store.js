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

export { store, firstTabOfSession };
