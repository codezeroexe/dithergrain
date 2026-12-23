import { ENGINES } from './data.js';
import { api, isExt } from './env.js';

function domain(u) {
  try {
    return new URL(u).hostname.replace(/^www\./, '');
  } catch {
    return u;
  }
}

// only web addresses become links: no javascript:, data: or file: from an import or a bookmark
function safeUrl(u) {
  try {
    const x = new URL(String(u));
    return x.protocol === 'https:' || x.protocol === 'http:' ? x.href : null;
  } catch {
    return null;
  }
}

function go(url) {
  if (isExt || window.top === window) {
    location.href = url;
    return;
  }
  const a = document.createElement('a');
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function looksLikeUrl(q) {
  return /^(https?:\/\/)?[\w-]+(\.[\w-]+)+(:\d+)?(\/\S*)?$/.test(q.trim()) && !q.includes(' ');
}

function openUrl(url, bg) {
  if (bg && isExt && api.tabs) {
    api.tabs.create({ url, active: false });
    return;
  }
  if (bg) {
    window.open(url, '_blank', 'noopener');
    return;
  }
  go(url);
}

function openRow(r, bg, eng) {
  if (r.q) r = Object.assign({}, r, { url: (ENGINES[eng] || ENGINES.Google).replace('%s', encodeURIComponent(r.q)) });
  if (r.tab != null && isExt && !bg) {
    api.tabs.update(r.tab, { active: true });
    api.windows && api.windows.update(r.win, { focused: true });
    return;
  }
  if (r.sid && isExt && !bg) {
    api.sessions.restore(r.sid).catch(() => {
      go(r.url);
    });
    return;
  }
  openUrl(r.url, bg);
}

export { domain, safeUrl, go, looksLikeUrl, openUrl, openRow };

// what someone typed, as a shortcut; null unless it is a web address
export function linkFrom(name, typed) {
  let url = typed.trim();
  if (!url) return null;
  if (!/^[a-z][\w+.-]*:/i.test(url)) url = `https://${url}`;
  url = safeUrl(url); // no javascript:, data: or file: links
  return url ? { name: (name.trim() || domain(url)).slice(0, 60), url } : null;
}
