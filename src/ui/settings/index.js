// The settings: a full-height sheet on one side of the page, one section at a time.
import { createElement as h, useEffect, useMemo, useRef, useState } from 'react';
import { Gone } from '../motion.js';
import { WidgetsTab } from '../../widgets/settings-tab.js';
import { BackgroundTab } from './background.js';
import { CenterTab } from './center.js';
import { DataTab } from './data.js';
import { InfoTab } from './info.js';
import { DEFAULTS } from '../../lib/settings.js';
import { kit } from './kit.js';
import { LayoutTab } from './layout.js';
import { MotionTab } from './motion.js';
import { SearchTab } from './search.js';
import { ShortcutsTab } from './shortcuts.js';

const TABS = {
  Background: BackgroundTab,
  Layout: LayoutTab,
  Center: CenterTab,
  'Date and weather': InfoTab,
  Search: SearchTab,
  Shortcuts: ShortcutsTab,
  Widgets: WidgetsTab,
  Motion: MotionTab,
  Data: DataTab,
};

// what "Reset section" puts back; what you made yourself (shortcuts, widgets, a picture) stays
const OWNS = {
  Background:
    'field color colors palettes tints glows knobs amount density moonPhase pictureFit pictureInvert speed cell pointer press ripples pane frost tint glassGrain glassRound rotate dayField nightField dayAt nightAt',
  Layout: 'uiScale align valign gap space focus showName hints btnFocus btnSettings',
  Center:
    'hero clock clockWeight clockStyle hours seconds heroSize greetLines greetFace greetWeight greetClock logoKind logoText logoFace logoWeight logoWord',
  'Date and weather': 'showDate dateFmt infoTime showWeather units infoPlace infoSide infoFace infoStyle',
  Search:
    'showSearch searchStyle searchPlace searchAlign engine searchPanel searchSites cycle searchSize searchFace pasteGo',
  Shortcuts:
    'shortcuts linksPlace linksAlign linksMax linksRows linksMore tile tileLook tileFace folderLook folderView',
  Widgets: 'widgetsOn widgetFace widgetWeight widgetHours weekStart',
  Motion: 'intro introWhen motion effects battery changeAnim idle',
};
const defaultsOf = (section) =>
  Object.fromEntries((OWNS[section]?.split(' ') || []).filter((k) => k in DEFAULTS).map((k) => [k, DEFAULTS[k]]));

const SHEET_W = 712;

// how much of these parts a strip of the window would cover
function covered(sel, x0, x1) {
  let area = 0;
  for (const el of document.querySelectorAll(sel)) {
    const r = el.getBoundingClientRect();
    area += Math.max(0, Math.min(r.right, x1) - Math.max(r.left, x0)) * r.height;
  }
  return area;
}

// the side where the sheet hides the fewest widgets, then the least of the clock and search
function pickSide(align) {
  const w = innerWidth;
  const pw = SHEET_W * (window.DG_BASE || 1);
  for (const sel of ['.wgrid .wg', '.main .gone']) {
    const d = covered(sel, 0, pw) - covered(sel, w - pw, w);
    if (Math.abs(d) > 1) return d < 0 ? 'left' : 'right';
  }
  return align === 'right' ? 'left' : 'right';
}

export function Settings(p) {
  const { s, set, open, onClose } = p;
  const cur = p.section;
  const body = useRef(null);
  // chosen once each time it opens: it must not jump across while you change things
  const side = useRef('right');
  useMemo(() => {
    if (open) side.current = pickSide(s.align);
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const key = (e) => e.key === 'Escape' && onClose();
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [open]);

  const [find, setFind] = useState('');
  useEffect(() => setFind(''), [open]);
  const finding = !!find.trim();
  const top = () => body.current && (body.current.scrollTop = 0);
  function jump(k) {
    p.setSection(k);
    setFind('');
    top();
  }

  const back = defaultsOf(cur);
  const changed = Object.keys(back).filter((k) => JSON.stringify(s[k]) !== JSON.stringify(back[k]));
  function reset() {
    const was = Object.fromEntries(changed.map((k) => [k, s[k]]));
    set(back);
    p.undo(`${cur} reset`, () => set(was));
  }

  return h(
    Gone,
    { show: open, cls: `sheetg on-${side.current}` },
    h(
      'div',
      {
        className: 'sheet surface',
        role: 'dialog',
        'aria-label': 'Settings',
        'data-object': '',
        'data-own-glass': '',
      },
      h(
        'div',
        { className: 'srail' },
        h('h2', null, 'Settings'),
        h('input', {
          type: 'search',
          className: 'tin sfind',
          placeholder: 'Find a setting',
          'aria-label': 'Find a setting',
          value: find,
          onChange(e) {
            setFind(e.target.value);
            top();
          },
          onKeyDown(e) {
            if (e.key !== 'Escape' || !find) return;
            e.stopPropagation();
            e.nativeEvent.stopImmediatePropagation();
            setFind('');
          },
        }),
        h(
          'nav',
          { className: 'sidx', role: 'tablist', 'aria-label': 'Sections' },
          Object.keys(TABS).map((k) =>
            h(
              'button',
              {
                key: k,
                type: 'button',
                role: 'tab',
                'aria-selected': !finding && cur === k,
                className: !finding && cur === k ? 'on' : '',
                onClick: () => jump(k),
              },
              k,
            ),
          ),
        ),
      ),
      h(
        'section',
        { className: `sbody${finding ? ' finding' : ''}`, ref: body, 'aria-label': finding ? 'Found' : cur },
        h(
          'header',
          { className: 'shead' },
          h('h2', null, finding ? 'Found' : cur),
          !finding && changed.length
            ? h('button', { type: 'button', className: 'sbtn sreset', onClick: reset }, 'Reset section')
            : null,
          h(
            'button',
            { type: 'button', className: 'px', 'aria-label': 'Close settings', title: 'Close (Esc)', onClick: onClose },
            h(
              'svg',
              { viewBox: '0 0 12 12', width: 14, height: 14, 'aria-hidden': true },
              h('path', {
                d: 'M2 2l8 8M10 2l-8 8',
                stroke: 'currentColor',
                strokeWidth: 1.2,
                strokeLinecap: 'square',
              }),
            ),
          ),
        ),
        finding
          ? [
              ...Object.entries(TABS).map(([k, Tab]) =>
                h(
                  'div',
                  { key: k, className: 'sfound' },
                  h('button', { type: 'button', onClick: () => jump(k) }, k),
                  h(Tab, kit(p, k, find)),
                ),
              ),
              h('p', { key: 'none', className: 'hint none' }, 'No setting by that name'),
            ]
          : h(TABS[cur], { key: cur, ...kit(p) }),
      ),
    ),
  );
}
