import { createElement as h } from 'react';
import * as D from '../vendor/dithergrain.js';
import { FACES } from '../lib/data.js';
import { useViewport, uz } from '../lib/scale.js';
import { clockText, useNow } from '../lib/time.js';
import { fitLine } from '../lib/type.js';
import { DitherDigits } from './digits.js';
import { DGLockup, LogoArt, ImageMark, LOGO_RATIO } from './logo.js';

function Hero(p) {
  const s = p.s,
    vp = useViewport(),
    now = useNow(s.seconds && s.hero !== 'logo' && s.hero !== 'minimal');
  // Sized against a 1440 by 900 window. A smaller window shrinks it gently (by the square root of the
  // change, never below half), so a narrow or short window keeps a readable clock; only a window too
  // narrow for the line itself makes it smaller still.
  // That is the window's part; the Scale setting then takes the clock along with everything else.
  const own = uz() / (window.DG_BASE || uz()),
    fit = Math.min(vp[0] / 1440, vp[1] / 900) * own,
    soft = Math.max(0.5, Math.min(1.35, Math.sqrt(fit)));
  let base = Math.max(40, (187 * soft * s.heroSize) / 100);
  base = Math.max(32, Math.min(base, (vp[0] - 64) / (s.seconds ? 3.6 : 3.4), (vp[1] - 220) / 0.95));
  if (s.hero === 'minimal') return null;
  if (s.hero === 'logo') {
    if (s.logoKind === 'word') {
      const word = (s.logoText || '').trim() || 'Dithergrain';
      let f1 = FACES[s.logoFace] || FACES.pixel;
      if (s.logoWeight) f1 = Object.assign({}, f1, { weight: s.logoWeight });
      return h(
        'div',
        {
          className: 'hero logo-word',
          'data-hug': '',
          style: { fontSize: base * 0.42, fontFamily: f1.font, fontWeight: f1.weight, letterSpacing: `${f1.ls}em` },
        },
        word,
      );
    }
    if (s.logoKind === 'grain') {
      const lw = Math.min(vp[0] - 48, Math.round(base * 2.6));
      return h('div', { className: 'hero logo-lock', 'data-hug': '' }, h(DGLockup, { w: lw, h: Math.round(lw / 5.2) }));
    }
    if (s.logoKind === 'image' && !s.logoImage)
      return h(
        'div',
        { className: 'hero', 'data-hug': '' },
        h('p', { className: 'muted' }, 'Pick a picture in Settings, Center.'),
      );
    const lockup = (s.logoKind === 'helium' || s.logoKind === 'chrome') && s.logoWord !== false;
    const ratio = lockup ? LOGO_RATIO[s.logoKind] : 1;
    let hpx = Math.round(lockup ? base * (s.logoKind === 'chrome' ? 0.66 : 0.52) : base * 0.95);
    const wpx = Math.min(vp[0] - 48, Math.round(hpx * ratio));
    hpx = Math.round(wpx / ratio);
    if (s.logoKind !== 'image')
      return h(
        'div',
        {
          className: 'hero logo-mark',
          'data-object': 'ink',
          role: 'img',
          'aria-label': `${{ grain: 'Dithergrain', helium: 'Helium', chrome: 'Chrome' }[s.logoKind]} logo`,
          style: { width: wpx, height: hpx },
        },
        h(LogoArt, { kind: s.logoKind, lockup, w: wpx, h: hpx }),
      );
    return h(
      'div',
      {
        className: 'hero logo-mark',
        'data-object': 'ink',
        role: 'img',
        'aria-label': 'Logo',
        style: { width: wpx, height: hpx },
      },
      h(ImageMark, { src: s.logoImage.src, w: wpx, h: hpx }),
    );
  }
  const hr = now.getHours(),
    h24 = s.hours === '24 h';
  const ampm = !h24 ? h('span', { className: 'ampm' }, hr < 12 ? 'am' : 'pm') : null;
  if (s.hero === 'greeting') {
    let f0 = FACES[s.greetFace] || FACES.sans;
    if (s.greetWeight) f0 = Object.assign({}, f0, { weight: s.greetWeight });
    return h(
      'div',
      { className: 'hero greet' },
      h(
        'p',
        {
          className: `gline${s.greetLines === 'one' ? ' one' : ''}`,
          'data-hug': '',
          style: {
            fontSize:
              s.greetLines === 'one'
                ? Math.min(base * 0.3, fitLine(p.greeting, f0, vp[0] - 64, base * 0.3))
                : base * 0.3,
            fontFamily: f0.font,
            fontWeight: f0.weight,
            letterSpacing: `${f0.ls}em`,
          },
        },
        h(D.Scramble, { text: p.greeting }),
      ),
      s.greetClock
        ? h(
            'p',
            { className: 'gtime', 'data-hug': '' },
            h(D.Roll, { value: clockText(s, now) }),
            h24 ? null : h('span', { className: 'gam' }, hr < 12 ? 'am' : 'pm'),
          )
        : null,
    );
  }
  const time = clockText(s, now);
  const size = base * (s.seconds ? 0.72 : 1);
  let face = FACES[s.clock] || FACES.sans;
  if (s.clockWeight) face = Object.assign({}, face, { weight: s.clockWeight });
  const style = { fontSize: size, fontFamily: face.font, fontWeight: face.weight, letterSpacing: `${face.ls}em` };
  const digits =
    s.clockStyle === 'roll'
      ? h(D.Roll, { value: time })
      : h(DitherDigits, { text: time, fast: s.seconds, face, mode: s.clockStyle });
  return h(
    'div',
    { className: 'hero clock', 'data-hug': '', style },
    h('span', { className: 'o-sr' }, `Time ${time}`),
    digits,
    ampm,
  );
}

export { Hero };
