import { createElement as h, useEffect } from 'react';
import * as D from '../vendor/dithergrain.js';
import { Gone } from './motion.js';

function UndoBar(p) {
  const u = p.item;
  return h(
    'div',
    { className: 'undo', 'data-object': '', 'data-own-glass': '' },
    h(
      Gone,
      { show: !!u },
      u
        ? h(
            'div',
            { className: 'undo-in' },
            h('span', null, u.text),
            h(D.Button, { variant: 'quiet', size: 'sm', onClick: p.onUndo }, 'Undo'),
          )
        : h('div'),
    ),
  );
}

// small line icons for the pill, drawn here
function Ico(p) {
  const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' };
  const parts = {
    focus: [h('path', Object.assign({ key: 1, d: 'M2.5 5.5v-3h3M10.5 2.5h3v3M13.5 10.5v3h-3M5.5 13.5h-3v-3' }, line))],
    theme: [
      h('circle', Object.assign({ key: 1, cx: 8, cy: 8, r: 5.5 }, line)),
      h('path', { key: 2, d: 'M8 2.5a5.5 5.5 0 0 0 0 11z', fill: 'currentColor' }),
    ],
    widgets: [
      h(
        'path',
        Object.assign(
          { key: 1, d: 'M2.5 2.5h4.5v4.5H2.5zM2.5 9.5h4.5v4H2.5zM9.5 2.5h4v4.5h-4zM11.5 9.25v4.5M9.25 11.5h4.5' },
          line,
        ),
      ),
    ],
    set: [
      h('path', Object.assign({ key: 1, d: 'M2.5 5h6M11.5 5h2M2.5 11h2M7.5 11h6' }, line)),
      h('circle', Object.assign({ key: 2, cx: 10, cy: 5, r: 1.5 }, line)),
      h('circle', Object.assign({ key: 3, cx: 6, cy: 11, r: 1.5 }, line)),
    ],
  }[p.name];
  return h('svg', { viewBox: '0 0 16 16', width: 16, height: 16, 'aria-hidden': true }, parts);
}

function Pill(p) {
  const s = p.s,
    any = s.btnFocus || s.btnSettings;
  useEffect(() => {
    if (!s.focus) return;
    function esc(e) {
      const t = document.activeElement;
      if (e.key === 'Escape' && !p.open && !(t && /INPUT|TEXTAREA|SELECT/.test(t.tagName) && t.value)) p.onFocus();
    }
    addEventListener('keydown', esc);
    return () => {
      removeEventListener('keydown', esc);
    };
  }, [s.focus, p.open]);
  const b = (show, label, icon, on, act) =>
    show || !any
      ? h(
          'button',
          {
            key: label,
            type: 'button',
            className: `pb${act ? ' on' : ''}`,
            onClick: on,
            'aria-label': label,
            title: label,
          },
          h(Ico, { name: icon }),
        )
      : null;
  return h(
    'div',
    { className: `corner${any ? '' : ' hidden'}` },
    h(
      'div',
      { className: 'pill', 'data-object': '' },
      b(s.btnFocus, s.focus ? 'Show all' : 'Focus', 'focus', p.onFocus, s.focus),
      b(
        s.btnSettings && s.widgetsOn && !s.focus,
        'Edit widgets',
        'widgets',
        () => dispatchEvent(new Event('dg-wedit')),
        false,
      ),
      b(s.btnSettings, 'Settings', 'set', p.onSettings, p.open),
    ),
  );
}

export { UndoBar, Ico, Pill };
