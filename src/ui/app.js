import { createElement as h, useState, useRef, useEffect, useMemo } from 'react';
import * as D from '../vendor/dithergrain.js';
import { hasBookmarksApi, flatBookmarks } from '../lib/bookmarks.js';
import { background } from '../field/background.js';
import { FIELDS } from '../lib/data.js';
import { api, useOnBattery, useIdle } from '../lib/env.js';
import { sayGreeting, heldGreeting } from '../lib/greetings.js';
import { setScale, uz } from '../lib/scale.js';
import { fieldsOf, timeField, fieldOpts } from '../lib/settings.js';
import { store } from '../lib/store.js';
import { useNow } from '../lib/time.js';
import { faceStyle } from '../lib/type.js';
import { go } from '../lib/url.js';
import { useWeather } from '../lib/weather.js';
import { AddShortcut } from './add-shortcut.js';
import { Pill, UndoBar } from './corner.js';
import { Hero } from './hero.js';
import { Info } from './info.js';
import { LinkMenu } from './menus.js';
import { Gone, Quiet, Swap } from './motion.js';
import { Search } from './search.js';
import { Settings } from './settings/index.js';
import { TopBar, Shortcuts } from './shortcuts.js';
import { Terminal } from './terminal.js';
import { Grid } from '../widgets/grid.js';

// Full: every frame the display gives
function App(p) {
  const st = useState(p.initial),
    s = st[0],
    setS = st[1];
  const qs = useState(''),
    q = qs[0],
    setQ = qs[1];
  const o1 = useState(false),
    settingsOpen = o1[0],
    setSettings = o1[1];
  const [section, setSection] = useState('Background');
  const o2 = useState(false),
    addOpen = o2[0],
    setAdd = o2[1];
  const o3 = useState(false),
    cmdOpen = o3[0],
    setCmd = o3[1];
  const o4 = useState(false),
    edit = o4[0],
    setEdit = o4[1];
  const tl = D.useToasts(3),
    toasts = tl[0],
    toast = tl[1];
  const inputRef = useRef(null);
  const now = useNow(false),
    weather = useWeather(s.showWeather ? s.city : null);
  const liveField = s.rotate === 'By time' ? timeField(s, now) : s.field;
  const battery = useOnBattery(s.battery === 'still');
  useEffect(() => {
    if (s.widgetWeight) document.documentElement.style.setProperty('--wbw', s.widgetWeight);
    else document.documentElement.style.removeProperty('--wbw');
  }, [s.widgetWeight]);
  const k = 1 / (s.motion || 1);
  const greeting = useMemo(
    () => sayGreeting(heldGreeting(!!(s.userName || '').trim()), s.userName),
    [!!(s.userName || '').trim(), s.userName],
  );
  const un = useState(null),
    undo = un[0],
    setUndo = un[1];
  const idle = useIdle(s.idle && !settingsOpen && !cmdOpen && !addOpen && !q);
  const sg = useState(p.intro && p.intro !== 'None' ? 0 : 9),
    stage = sg[0],
    setStage = sg[1];
  const timers = useRef([]);
  // the field plays its own entrance; the page comes in once it is about half built
  function runIntro(kind, kk) {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    if (!kind || kind === 'None') {
      setStage(9);
      return;
    }
    const ms = background.intro(kind === 'Quick');
    if (!ms) {
      setStage(9);
      return;
    }
    setStage(0);
    const at = ms * 0.5,
      step = (kind === 'Quick' ? 70 : 120) * kk;
    [1, 2, 3, 4].forEach((n) => {
      timers.current.push(
        setTimeout(
          () => {
            setStage(n);
          },
          at + (n - 1) * step,
        ),
      );
    });
  }
  useEffect(() => {
    if (p.intro) runIntro(p.intro, k);
  }, []);
  function replay() {
    runIntro(s.intro === 'None' ? 'Field' : s.intro, k);
  }
  function offerUndo(text, fn) {
    setUndo({ text, fn, id: Math.random() });
  }
  useEffect(() => {
    if (!undo) return;
    const t = setTimeout(() => {
      setUndo(null);
    }, 6000);
    return () => {
      clearTimeout(t);
    };
  }, [undo]);
  function set(patch) {
    setS((prev) => {
      const n = { ...prev, ...patch };
      store.set(n);
      return n;
    });
  }

  // shortcuts picked from bookmarks follow renames and moves, and go when the bookmark is deleted
  useEffect(() => {
    if (!hasBookmarksApi() || !s.links.some((l) => l.bid || l.folder)) return;
    api.bookmarks.getTree().then(
      (tree) => {
        const all = flatBookmarks(tree),
          byId = {};
        all.items.forEach((b) => {
          byId[b.id] = b;
        });
        setS((prev) => {
          let changed = false;
          const links = [];
          prev.links.forEach((l) => {
            if (l.folder) {
              const f = all.folders[l.fid];
              if (!f) {
                changed = true;
                return;
              }
              if (f.name !== l.name) {
                changed = true;
                links.push({ name: f.name, fid: l.fid, folder: true });
              } else links.push(l);
              return;
            }
            if (!l.bid) {
              links.push(l);
              return;
            }
            const b = byId[l.bid];
            if (!b) {
              changed = true;
              return;
            }
            if (b.url !== l.url || b.name !== l.name) {
              changed = true;
              links.push({ name: b.name, url: b.url, bid: l.bid });
            } else links.push(l);
          });
          if (!changed) return prev;
          const n = Object.assign({}, prev, { links });
          store.set(n);
          return n;
        });
      },
      () => {},
    );
  }, []);

  useEffect(() => {
    document.documentElement.dataset.pane = s.pane;
    background.set(fieldOpts(s, liveField, battery));
  }, [s, liveField, battery]);
  useEffect(() => setScale(s.uiScale), [s.uiScale]);

  // type anywhere to search; / to focus; , for settings; Ctrl or Cmd K for commands
  useEffect(() => {
    function onKey(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmd(true);
        return;
      }
      if (settingsOpen || addOpen || cmdOpen) return;
      const t = e.target,
        typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
      // 3.1: search holds focus on load, so ',' in an empty search box still opens settings
      if (
        typing &&
        e.key === ',' &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        t.closest &&
        t.closest('.search') &&
        !t.value
      ) {
        e.preventDefault();
        setSettings(true);
        return;
      }
      if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === ',') {
        e.preventDefault();
        setSettings(true);
        return;
      }
      if (e.key === '/') {
        e.preventDefault();
        inputRef.current && inputRef.current.focus();
        return;
      }
      if (e.key.length === 1 && inputRef.current) inputRef.current.focus();
    }
    addEventListener('keydown', onKey);
    return () => {
      removeEventListener('keydown', onKey);
    };
  }, [settingsOpen, addOpen, cmdOpen]);

  const cmdItems = useMemo(
    () =>
      [
        { label: 'Open settings' },
        { label: s.focus ? 'Leave focus mode' : 'Focus mode' },
        { label: 'Add a shortcut' },
        { label: edit ? 'Stop editing shortcuts' : 'Edit shortcuts' },
        { label: 'Play intro' },
      ]
        .concat(
          fieldsOf(s).map((f) => ({
            label: `Field: ${f.title}`,
          })),
        )
        .concat(
          s.links
            .filter((l) => !l.folder)
            .map((l) => ({
              label: `Open ${l.name}`,
            })),
        ),
    [s.focus, s.links, edit, !!s.picture],
  );
  function pick(label) {
    setCmd(false);
    if (label === 'Open settings') setSettings(true);
    else if (label === 'Focus mode' || label === 'Leave focus mode') set({ focus: !s.focus });
    else if (label === 'Add a shortcut') setAdd(true);
    else if (/editing|Edit shortcuts/.test(label)) setEdit(!edit);
    else if (label === 'Play intro') replay();
    else if (label.indexOf('Field: ') === 0) set({ field: FIELDS.find((f) => f.title === label.slice(7)).value });
    else if (label.indexOf('Open ') === 0) {
      const l = s.links.find((x) => !x.folder && `Open ${x.name}` === label);
      l && go(l.url);
    }
  }

  const anim = s.changeAnim !== false;
  const topLinks = !s.focus && s.shortcuts && s.linksPlace === 'top';
  const infoTop = !s.focus && s.infoPlace === 'corner',
    infoSide = s.infoSide === 'left' ? 'left' : 'right';
  let barAlign =
    s.linksAlign === 'left' || s.linksAlign === 'center' || s.linksAlign === 'right'
      ? s.linksAlign
      : infoTop
        ? infoSide === 'left'
          ? 'right'
          : 'left'
        : 'center';
  if (infoTop && barAlign === infoSide) barAlign = 'center'; // never on top of the date
  function removeLink(i) {
    const before = s.links,
      gone = s.links[i];
    set({ links: s.links.filter((_, j) => j !== i) });
    offerUndo(`Removed ${gone.name}`, () => {
      set({ links: before });
    });
  }
  function moveLink(a, b) {
    const l = s.links.slice(),
      x = l.splice(a, 1)[0];
    l.splice(b, 0, x);
    set({ links: l });
  }
  function renameLink(i, n) {
    const l = s.links.slice();
    l[i] = Object.assign({}, l[i], { name: n });
    set({ links: l });
    toast(`Renamed to ${n}`);
  }
  const cm = useState(null),
    ctx = cm[0],
    setCtx = cm[1];
  function openMenu(row) {
    return (i, e) => {
      if (edit) return;
      e.preventDefault();
      // under the shortcut it belongs to, so its name stays in sight
      const r = e.currentTarget.getBoundingClientRect();
      setCtx({ i, x: r.left / uz(), y: (r.bottom + 8) / uz(), row });
    };
  }
  const info = h(Info, { s, weather, place: s.infoPlace });
  const page = h(
    'div',
    { className: `page g-${(s.gap || 'Tight').toLowerCase()}` },
    h(
      'header',
      { className: `top${topLinks ? ' has-bar' : ''} info-${infoSide} bar-${barAlign}${infoTop ? ' has-info' : ''}` },
      h(
        Gone,
        { k, show: stage >= 3 && topLinks, cls: 'barg' },
        h(
          Quiet,
          { hide: idle && !edit },
          h(TopBar, {
            links: s.links,
            noMore: !!s.hideMore,
            tile: s.tile,
            look: s.tileLook,
            folderLook: s.folderLook,
            folderView: s.folderView,
            edit,
            setEdit,
            onAdd() {
              setAdd(true);
            },
            toast,
            onMenu: openMenu(true),
            face: faceStyle(s.tileFace),
            setLinks(l) {
              set({ links: l });
            },
            remove: removeLink,
            move: moveLink,
          }),
        ),
      ),
      h(Gone, { k, show: stage >= 4 && !s.focus && s.infoPlace === 'corner' }, h(Quiet, { hide: idle }, info)),
    ),
    h(
      'main',
      { className: `main a-${s.align} v-${s.valign}` },
      h(
        Gone,
        { k, show: stage >= 1 && !s.focus && s.hero !== 'minimal' },
        h(
          Swap,
          {
            on: anim,
            id: [
              s.hero,
              s.clock,
              s.clockStyle,
              s.logoKind,
              s.logoWord,
              s.greetFace,
              s.greetLines,
              s.logoFace,
              s.align,
            ].join(),
          },
          h(Hero, { s, greeting }),
        ),
      ),
      h(
        Gone,
        { k, show: stage >= 1 && !s.focus && s.infoPlace === 'center' },
        h(Swap, { on: anim, id: s.infoFace + s.align }, info),
      ),
      h(
        Gone,
        { k, show: stage >= 2 && (s.showSearch || s.focus) && (s.searchPlace || 'with') === 'with' },
        h(
          Swap,
          { on: anim, id: s.searchStyle + s.searchSize + s.searchFace + s.align },
          h(
            'div',
            { className: 'sface faced', style: faceStyle(s.searchFace) },
            h(Search, {
              q,
              setQ,
              inputRef,
              engine: s.engine,
              look: s.searchStyle,
              size: s.searchSize,
              toast,
              ripple: s.ripples,
              cycle: s.cycle,
              panel: s.searchPanel,
              sites: s.searchSites,
              pasteGo: s.pasteGo,
              find: { tabs: s.findTabs, hist: s.findHist, closed: s.findClosed, live: s.findLive },
            }),
          ),
        ),
      ),
      h(
        Gone,
        { k, show: stage >= 3 && !s.focus && s.shortcuts && s.linksPlace === 'center' },
        h(
          Quiet,
          { hide: idle && !edit },
          h(
            Swap,
            { on: anim, id: s.tile + s.tileFace + s.align },
            h(
              'div',
              { className: `links faced tl-${s.tileLook || 'brackets'}`, style: faceStyle(s.tileFace) },
              h(Shortcuts, {
                links: s.links,
                edit,
                tile: s.tile,
                onAdd() {
                  setAdd(true);
                },
                remove: removeLink,
                move: moveLink,
                onMenu: openMenu(false),
              }),
              h(
                'div',
                { className: 'under', 'data-hug': '' },
                h(
                  D.Button,
                  {
                    variant: 'quiet',
                    size: 'sm',
                    onClick() {
                      setEdit(!edit);
                    },
                  },
                  edit ? 'Done editing' : 'Edit shortcuts',
                ),
              ),
            ),
          ),
        ),
      ),
    ),
    (s.searchPlace || 'with') !== 'with'
      ? h(
          'div',
          { className: `sfloat at-${s.searchPlace} a-${s.searchAlign || 'center'}` },
          h(
            Gone,
            { k, show: stage >= 2 && (s.showSearch || s.focus) },
            h(
              Swap,
              { on: anim, id: s.searchStyle + s.searchSize + s.searchFace + s.align },
              h(
                'div',
                { className: 'sface faced', style: faceStyle(s.searchFace) },
                h(Search, {
                  q,
                  setQ,
                  inputRef,
                  engine: s.engine,
                  look: s.searchStyle,
                  size: s.searchSize,
                  toast,
                  ripple: s.ripples,
                  cycle: s.cycle,
                  panel: s.searchPanel,
                  sites: s.searchSites,
                  pasteGo: s.pasteGo,
                  find: { tabs: s.findTabs, hist: s.findHist, closed: s.findClosed, live: s.findLive },
                }),
              ),
            ),
          ),
        )
      : null,
    s.field === 'bare' ? h(Gone, { k, show: stage >= 4, cls: 'termg' }, h(Terminal, { s })) : null,
    h(Grid, {
      show: stage >= 4 && !s.focus && !idle,
      dur: Math.round(820 * (k || 1)),
      s,
      set,
      faceStyle,
      settings(name) {
        setSection(name);
        setSettings(true);
      },
      toast,
      done() {
        toast('Focus time is up');
        for (const d of [0, 350, 700]) setTimeout(() => background.pulse(innerWidth / 2, innerHeight / 2, 1.6), d);
      },
    }),
    h(
      Gone,
      { k, show: stage >= 4 && !edit && (s.showName || (s.hints && !s.focus)), cls: 'footg' },
      h(
        Quiet,
        { hide: idle },
        h(
          'footer',
          { className: 'foot' },
          s.showName ? h('span', { className: 'name', 'data-hug': '' }, 'Dithergrain') : null,
          s.hints && !s.focus
            ? h(
                'span',
                { className: 'keys', 'data-hug': '' },
                h('kbd', null, '/'),
                ' search  ',
                h('kbd', null, '!'),
                ' sites  ',
                h('kbd', null, ','),
                ' settings  ',
                h('kbd', null, 'Ctrl K'),
                ' commands',
              )
            : null,
        ),
      ),
    ),
    h(
      Gone,
      { k, show: stage >= 4 && !settingsOpen, cls: 'pillg' },
      h(
        Quiet,
        { hide: idle && !settingsOpen },
        h(Pill, {
          s,
          open: settingsOpen,
          onFocus() {
            set({ focus: !s.focus });
          },
          onSettings() {
            setSettings(!settingsOpen);
          },
        }),
      ),
    ),
    ctx
      ? h(LinkMenu, {
          at: ctx,
          row: ctx.row,
          links: s.links,
          face: faceStyle(s.tileFace),
          toast,
          onClose() {
            setCtx(null);
          },
          remove: removeLink,
          move: moveLink,
          rename: renameLink,
        })
      : null,
    h(UndoBar, {
      item: undo,
      onUndo() {
        if (undo) {
          undo.fn();
          setUndo(null);
          toast('Undone');
        }
      },
    }),
    h(Settings, {
      open: settingsOpen,
      section,
      setSection,
      onClose() {
        setSettings(false);
      },
      s,
      set,
      weather,
      toast,
      replay,
      undo: offerUndo,
      onAdd() {
        setAdd(true);
      },
    }),
    h(AddShortcut, {
      open: addOpen,
      onClose() {
        setAdd(false);
      },
      add(l) {
        set({ links: s.links.concat([l]) });
        toast(`Added ${l.name}`);
      },
    }),
    h(D.Command, {
      open: cmdOpen,
      onClose() {
        setCmd(false);
      },
      items: cmdItems,
      onPick: pick,
    }),
    h(D.Toasts, { list: toasts }),
  );

  return h(D.DitherGroup, { off: true }, page);
}

export { App };
