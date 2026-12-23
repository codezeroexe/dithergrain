// The settings: a full-height sheet on one side of the page, one section at a time.
import { createElement as h, useEffect, useMemo, useRef } from 'react';
import { Opt } from '../controls.js';
import { Gone } from '../motion.js';
import { WidgetsTab } from '../../widgets/settings-tab.js';
import { BackgroundTab } from './background.js';
import { CenterTab } from './center.js';
import { DataTab } from './data.js';
import { InfoTab } from './info.js';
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

const SHEET_W = 616;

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
  const pw = SHEET_W * (window.DG_Z || 1);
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

  function jump(k) {
    p.setSection(k);
    if (body.current) body.current.scrollTop = 0;
  }

  // while a slider moves, the sheet clears out of the way of what it changes
  function peek(e) {
    const slider = e.target.closest('[role=slider]');
    if (!slider) return;
    const sheet = e.currentTarget;
    const row = slider.closest('.r');
    row?.classList.add('peeking');
    sheet.classList.add('peek');
    const up = () => {
      sheet.classList.remove('peek');
      row?.classList.remove('peeking');
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', up);
    };
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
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
        onPointerDown: peek,
      },
      h(
        'div',
        { className: 'srail' },
        h('h2', null, 'Settings'),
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
                'aria-selected': cur === k,
                className: cur === k ? 'on' : '',
                onClick: () => jump(k),
              },
              k,
            ),
          ),
        ),
        h(Opt, {
          label: 'Detail',
          value: s.advanced ? 'adv' : 'simple',
          options: [
            { v: 'simple', label: 'Simple' },
            { v: 'adv', label: 'Advanced' },
          ],
          onChange: (v) => set({ advanced: v === 'adv' }),
        }),
      ),
      h(
        'section',
        { className: 'sbody', ref: body, 'aria-label': cur },
        h(
          'header',
          { className: 'shead' },
          h('h2', null, cur),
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
        h(TABS[cur], { key: cur, ...kit(p) }),
      ),
    ),
  );
}
