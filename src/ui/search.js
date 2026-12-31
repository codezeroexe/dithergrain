import { background } from '../field/background.js';
import { createElement as h, useState, useEffect, useRef } from 'react';
import { parse } from '../lib/bangs.js';
import { answer } from '../lib/calc.js';
import { BANGS, CYCLE, ENGINES, PANEL_STYLES } from '../lib/data.js';
import { api, isExt } from '../lib/env.js';
import { domain, looksLikeUrl, openRow, go, openUrl } from '../lib/url.js';
import { Pop } from './motion.js';
import { Glass } from './parts.js';

// the results keep to the window: as tall as the room under the box
function fit(el) {
  if (!el || el.closest('.at-bottom')) return;
  const top = el.parentElement.getBoundingClientRect().top;
  el.style.maxHeight = `${Math.max(170, (innerHeight - top) / (window.DG_Z || 1) - 16)}px`;
}

function slug(x) {
  return String(x || 'box')
    .toLowerCase()
    .replace(/\s+/g, '-');
}

function ResultPanel(p) {
  const rows = p.rows,
    ans = p.ans,
    st = slug(p.look);
  const firstSite = rows.findIndex((r) => r.k[0] === '!');
  function row(r, i) {
    // a site is named by itself: the words are already in the box above
    const site = r.k[0] === '!';
    return h(
      'li',
      {
        key: i,
        role: 'option',
        'aria-selected': i === p.sel,
        className: `${i === p.sel ? 'on' : ''}${i === firstSite && i ? ' first' : ''}`,
        onMouseEnter() {
          p.pick(i);
        },
        onMouseDown(e) {
          e.preventDefault();
          p.open(r);
        },
      },
      st === 'ruler' ? h('span', { className: 'rx' }, String(i + 1).padStart(2, '0')) : null,
      st === 'prompt' ? h('span', { className: 'rx' }, '>') : null,
      h('span', { className: 'rn' }, site ? r.kind : r.name),
      h('span', { className: 'rd' }, site || !r.url || !i ? (site ? domain(r.url) : '') : domain(r.url)),
      h('span', { className: 'rk' }, site ? r.k : i ? r.kind : r.kind === 'open' ? 'Open' : r.kind),
    );
  }
  const ansEl = ans
    ? h(
        'div',
        { className: 'rans' },
        h('b', null, ans.value),
        h(
          'button',
          {
            type: 'button',
            onMouseDown(e) {
              e.preventDefault();
              p.copy();
            },
          },
          'Copy',
          h('kbd', null, 'Tab'),
        ),
      )
    : null;
  let body;
  if (st === 'tab') {
    const groups = [],
      at = {};
    rows.forEach((r, i) => {
      const k = r.k[0] === '!' ? 'Sites' : i ? r.kind : 'Search';
      if (!(k in at)) {
        at[k] = groups.length;
        groups.push({ k, items: [] });
      }
      groups[at[k]].items.push([r, i]);
    });
    body = groups.map((g) =>
      h(
        'div',
        { key: g.k, className: `rgrp${g.items.some((x) => x[1] === p.sel) ? ' has' : ''}` },
        h('span', { className: 'rlbl' }, g.k),
        h(
          'ul',
          null,
          g.items.map((x) => row(x[0], x[1])),
        ),
      ),
    );
  } else body = h('ul', null, rows.map(row));
  return h(
    Pop,
    { cls: 'pop-rp' },
    h(
      'div',
      { ref: fit, className: `rp surface p-${st}`, role: 'listbox' },
      ansEl,
      body,
      h(
        'div',
        { className: 'rft' },
        [
          ['\u2191\u2193', 'Move'],
          ['\u21b5', 'Open'],
          ['Shift \u21b5', 'Cycle sites'],
        ].map((x) => h('span', { key: x[1] }, h('kbd', null, x[0]), x[1])),
      ),
    ),
  );
}

// ---- 2.0: open tabs, history, recently closed and live suggestions in the search panel ----
function useFinds(qt, f) {
  const st = useState([]),
    got = st[0],
    set = st[1];
  useEffect(() => {
    if (!qt || qt.length < 2 || qt[0] === '!') {
      set([]);
      return;
    }
    let live = true;
    const out = { tabs: [], hist: [], closed: [], sugg: [] };
    const low = qt.toLowerCase();
    function done() {
      if (live)
        set([].concat(out.tabs.slice(0, 3), out.sugg.slice(0, 4), out.hist.slice(0, 3), out.closed.slice(0, 2)));
    }
    const match = (t, u) => (t || '').toLowerCase().includes(low) || (u || '').toLowerCase().includes(low);
    const id = setTimeout(() => {
      if (isExt && f.tabs && api.tabs && api.tabs.query)
        api.tabs
          .query({})
          .then((ts) => {
            out.tabs = ts
              .filter((t) => t.url && t.url.indexOf('chrome://newtab') && match(t.title, t.url))
              .map((t) => ({
                k: 'tab',
                name: t.title || t.url,
                kind: 'Switch to tab',
                url: t.url,
                tab: t.id,
                win: t.windowId,
              }));
            done();
          })
          .catch(() => {});
      if (isExt && f.hist && api.history)
        api.history
          .search({ text: qt, maxResults: 6, startTime: 0 })
          .then((hs) => {
            out.hist = hs.map((x) => ({
              k: 'hist',
              name: x.title || x.url,
              kind: 'History',
              url: x.url,
            }));
            done();
          })
          .catch(() => {});
      if (isExt && f.closed && api.sessions)
        api.sessions
          .getRecentlyClosed({ maxResults: 25 })
          .then((r) => {
            out.closed = r
              .filter((x) => x.tab && match(x.tab.title, x.tab.url))
              .map((x) => ({
                k: 'closed',
                name: x.tab.title || x.tab.url,
                kind: 'Recently closed',
                url: x.tab.url,
                sid: x.tab.sessionId,
              }));
            done();
          })
          .catch(() => {});
      if (f.live)
        fetch(`https://suggestqueries.google.com/complete/search?client=firefox&q=${encodeURIComponent(qt)}`)
          .then((r) => r.json())
          .then((d) => {
            out.sugg = (d[1] || [])
              .filter((x) => x.toLowerCase() !== low)
              .map((x) => ({
                k: '\u2315',
                name: x,
                kind: 'Suggestion',
                url: null,
                q: x,
              }));
            done();
          })
          .catch(() => {});
    }, 120);
    return () => {
      live = false;
      clearTimeout(id);
    };
  }, [qt, f.tabs, f.hist, f.closed, f.live]);
  return got;
}

function Search(p) {
  const q = p.q,
    setQ = p.setQ,
    inputRef = p.inputRef;
  const st = useState(0),
    sel = st[0],
    setSel = st[1];
  // Shift+Enter cycles the chosen sites; letting go of Shift goes to the one shown
  const cy = useState(-1),
    cyc = cy[0],
    setCyc = cy[1],
    cycRef = useRef(-1);
  cycRef.current = cyc;
  let ring = (p.cycle && p.cycle.length ? p.cycle : CYCLE).map((k) => BANGS.find((b) => b.key === k)).filter(Boolean);
  const parsed = parse(q);
  if (parsed.bang) ring = [parsed.bang].concat(ring.filter((b) => b.key !== parsed.bang.key));
  const typingBang = /(^|\s)!(\w*)$/.exec(q);
  const list = typingBang
    ? BANGS.filter(
        (b) =>
          b.key.indexOf(typingBang[2].toLowerCase()) === 0 ||
          b.name.toLowerCase().indexOf(typingBang[2].toLowerCase()) === 0,
      ).slice(0, 6)
    : [];
  useEffect(() => {
    setSel(0);
  }, [typingBang && typingBang[2]]);
  const ans = !list.length && !parsed.bang ? answer(q) : null;
  // the panel under the box: your engine first, then the sites you cycle, each with the text
  const qt = parsed.text.trim(),
    eng = p.engine || 'Google';
  const finds = useFinds(!parsed.bang && !typingBang ? qt : '', p.find || {});
  const rows =
    qt && !parsed.bang && !list.length
      ? [
          {
            k: '\u21b5',
            name: qt,
            kind: looksLikeUrl(qt) ? 'open' : eng,
            url: looksLikeUrl(qt)
              ? /^https?:/.test(qt)
                ? qt
                : `https://${qt}`
              : (ENGINES[eng] || ENGINES.Google).replace('%s', encodeURIComponent(qt)),
          },
        ]
          .concat(finds)
          .concat(
            ring
              .filter((b) => b.name !== eng)
              .slice(0, finds.length ? 2 : 5)
              .map((b) => ({
                k: `!${b.key}`,
                name: qt,
                kind: b.name,
                url: b.url.replace('%s', encodeURIComponent(qt)),
              })),
          )
      : [];
  const rs = useState(0),
    rsel = Math.min(rs[0], Math.max(0, rows.length - 1)),
    setRsel = rs[1];
  useEffect(() => {
    setRsel(0);
  }, [qt]);
  const look2 = !p.panel || p.panel === 'Match' || !PANEL_STYLES.includes(p.panel) ? p.look : p.panel,
    look3 = !p.sites || p.sites === 'Match' ? p.look : p.sites,
    s3 = slug(look3);
  function copy() {
    if (!ans) return;
    const done = () => {
      p.toast && p.toast(`Copied ${ans.value}`);
    };
    navigator.clipboard ? navigator.clipboard.writeText(ans.value.replace(/[^\d.\-e+]/g, '')).then(done, done) : done();
  }

  function complete(b) {
    setQ(q.replace(/(^|\s)!(\w*)$/, `$1!${b.key} `));
    inputRef.current.focus();
  }
  let bgKey = false;
  function submit(e) {
    e && e.preventDefault();
    if (list.length && typingBang && !(parsed.bang && parsed.text.trim())) {
      complete(list[sel]);
      return;
    }
    const text = parsed.text.trim();
    if (!text && !parsed.bang) return;
    if (rows.length && rsel > 0) {
      try {
        window.dispatchEvent(new CustomEvent('dg-log', { detail: `${rows[rsel].k} ${text}` }));
      } catch {}
      openRow(rows[rsel], bgKey, eng);
      return;
    }
    if (bgKey && rows.length) {
      openRow(rows[0], true, eng);
      setQ('');
      return;
    }
    try {
      window.dispatchEvent(new CustomEvent('dg-log', { detail: (parsed.bang ? `!${parsed.bang.key} ` : '') + text }));
    } catch {}
    if (!parsed.bang && looksLikeUrl(text)) {
      go(/^https?:/.test(text) ? text : `https://${text}`);
      return;
    }
    const tpl = parsed.bang ? parsed.bang.url : ENGINES[p.engine] || ENGINES.Google;
    if (!text && parsed.bang) {
      go(new URL(parsed.bang.url.replace('%s', '')).origin);
      return;
    }
    go(tpl.replace('%s', encodeURIComponent(text)));
  }
  function launchCycle() {
    const b = ring[cycRef.current],
      text = parsed.text.trim();
    setCyc(-1);
    if (!b || !text) return;
    try {
      window.dispatchEvent(new CustomEvent('dg-log', { detail: `!${b.key} ${text}` }));
    } catch {}
    go(b.url.replace('%s', encodeURIComponent(text)));
  }
  function keyUp(e) {
    if (e.key === 'Shift' && cycRef.current >= 0) launchCycle();
  }
  function key(e) {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !list.length && parsed.text.trim()) {
      e.preventDefault();
      bgKey = true;
      submit();
      bgKey = false;
      return;
    }
    if (e.key === 'Enter' && e.altKey && !list.length && parsed.text.trim() && ring.length) {
      e.preventDefault();
      ring.forEach((b) => {
        openUrl(b.url.replace('%s', encodeURIComponent(parsed.text.trim())), true);
      });
      p.toast && p.toast(`Opened ${ring.length} sites in the background`);
      return;
    }
    if (e.key === 'Enter' && e.shiftKey && !list.length && parsed.text.trim() && ring.length) {
      e.preventDefault();
      setCyc(cyc < 0 ? 0 : (cyc + 1) % ring.length);
      return;
    }
    if (cyc >= 0 && e.key === 'Escape') {
      e.preventDefault();
      setCyc(-1);
      return;
    }
    if (cyc >= 0 && e.key === 'Enter') {
      e.preventDefault();
      return;
    }
    if (!list.length && rows.length > 1 && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault();
      setRsel((rsel + (e.key === 'ArrowDown' ? 1 : rows.length - 1)) % rows.length);
      return;
    }
    if (list.length && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault();
      setSel((sel + (e.key === 'ArrowDown' ? 1 : list.length - 1)) % list.length);
    } else if (list.length && e.key === 'Tab') {
      e.preventDefault();
      complete(list[sel]);
    } else if (ans && e.key === 'Tab') {
      e.preventDefault();
      copy();
    } else if (e.key === 'Escape') {
      setQ('');
      e.target.blur();
    }
  }
  function change(e) {
    setQ(e.target.value);
    // each keystroke sends a small ring from the caret
    const r = e.target.getBoundingClientRect(),
      g = change.c || (change.c = document.createElement('canvas').getContext('2d'));
    g.font = getComputedStyle(e.target).font;
    const x = Math.min(r.right, r.left + g.measureText(e.target.value.slice(0, e.target.selectionStart || 0)).width);
    if (p.ripple) background.pulse(x, r.top + r.height / 2, 0.3);
  }
  const look = (p.look || 'Box').toLowerCase().replace(/\s+/g, '-'),
    br = look === 'brackets';
  const eng1 = String(p.engine || 'Search');
  return h(
    'form',
    { className: `search s-${look} z-${p.size || 'M'}`, role: 'search', onSubmit: submit, 'data-object': '' },
    h(
      'label',
      { className: 'sbox' },
      br ? h('i', { className: 'br', 'aria-hidden': true }) : null,
      look === 'box' ? h(Glass) : null,
      look === 'crop-marks'
        ? h('span', { className: 'cm', 'aria-hidden': true }, h('i'), h('i'), h('i'), h('i'))
        : null,
      look === 'tab' ? h('span', { className: 'tlbl', 'aria-hidden': true }, eng1) : null,
      look === 'ruler' ? h('span', { className: 'rfill', 'aria-hidden': true }, h('span', null, q)) : null,
      look === 'cells' ? h('span', { className: 'etag', 'aria-hidden': true }, eng1) : null,
      look === 'prompt'
        ? h('span', { className: 'ptag', 'aria-hidden': true }, eng1.toLowerCase(), h('em', null, ' ~ '), '$')
        : null,
      parsed.bang ? h('span', { className: 'chip' }, parsed.bang.name) : null,
      h('input', {
        ref: inputRef,
        value: q,
        onChange: change,
        onPaste(e) {
          if (p.pasteGo === false || q.trim()) return;
          const t = ((e.clipboardData && e.clipboardData.getData('text')) || '').trim();
          if (t && !/\s/.test(t) && looksLikeUrl(t)) {
            e.preventDefault();
            go(/^https?:/.test(t) ? t : `https://${t}`);
          }
        },
        onKeyDown: key,
        onKeyUp: keyUp,
        onBlur() {
          setCyc(-1);
        },
        autoFocus: true,
        spellCheck: false,
        autoComplete: 'off',
        'aria-label': 'Search or type an address',
        placeholder: 'Search, or type ! for a site',
        role: 'combobox',
        'aria-expanded': list.length > 0,
        'aria-controls': 'bangs',
      }),
      // at rest the box says where it searches; with words in it, what Enter does
      look === 'bare'
        ? null
        : h(
            'span',
            { className: 'hint', 'aria-hidden': true },
            q || look === 'cells' || look === 'tab' || look === 'prompt' ? null : eng1,
            h('kbd', null, q ? '\u21b5' : '!'),
          ),
      br ? h('i', { className: 'br', 'aria-hidden': true }) : null,
    ),
    cyc >= 0
      ? h(
          'div',
          { className: `cyc y-${s3}`, role: 'status', 'aria-live': 'polite' },
          ring.map((b, i) => h('span', { key: b.key, className: i === cyc ? 'on' : '' }, b.name)),
          h('small', null, 'Let go of Shift to open'),
        )
      : null,
    list.length
      ? h(
          Pop,
          { cls: 'pop-rp' },
          h(
            'div',
            { ref: fit, className: `rp surface p-${s3}` },

            h(
              'ul',
              { className: 'bangs', id: 'bangs', role: 'listbox' },
              list.map((b, i) =>
                h(
                  'li',
                  {
                    key: b.key,
                    role: 'option',
                    'aria-selected': i === sel,
                    className: i === sel ? 'on' : '',
                    onMouseDown(e) {
                      e.preventDefault();
                      complete(b);
                    },
                  },
                  s3 === 'ruler'
                    ? h('span', { className: 'rx' }, String(i + 1).padStart(2, '0'))
                    : s3 === 'prompt'
                      ? h('span', { className: 'rx' }, '>')
                      : null,
                  h('span', { className: 'rn' }, b.name),
                  h('span', { className: 'rd' }, domain(b.url)),
                  h('span', { className: 'rk' }, `!${b.key}`),
                ),
              ),
            ),
          ),
        )
      : null,
    rows.length && cyc < 0
      ? h(ResultPanel, {
          look: look2,
          rows,
          sel: rsel,
          ans,
          q: qt,
          pick(i) {
            setRsel(i);
          },
          open(r) {
            openRow(r, false, eng);
          },
          copy,
        })
      : null,
  );
}

export { slug, ResultPanel, useFinds, Search };
