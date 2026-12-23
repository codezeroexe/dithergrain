// Start: read the settings, put the background in place, then draw the page.
import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { background } from './field/background.js';
import { applyZoom, setScale } from './lib/scale.js';
import { clean, fieldOpts, migrate, rotated } from './lib/settings.js';
import { firstTabOfSession, store } from './lib/store.js';
import { App } from './ui/app.js';

const [raw, first] = await Promise.all([store.get(), firstTabOfSession()]);
const s = migrate(clean(raw), raw || {});
s.field = rotated(s);

const root = document.getElementById('root');
setScale(s.uiScale);
addEventListener('resize', applyZoom);

background.set(fieldOpts(s, s.field, false));
await background.mount(root);

const play = s.effects !== 'Still' && (s.introWhen === 'Every tab' || (s.introWhen === 'First tab' && first));
createRoot(root).render(h(App, { initial: s, intro: play ? s.intro : null }));
