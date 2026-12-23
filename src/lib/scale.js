import { useState, useEffect } from 'react';

// ---- center piece: clock, greeting, logo or nothing ------------------------
// 3.1: the whole interface scales with the window. 1440 x 900 is 1:1; smaller windows shrink
// everything together, bigger ones grow it, so nothing clips or floats in empty space.
function uz() {
  return window.DG_Z || 1;
}

const listeners = new Set(); // called when the zoom changes
let scale = 100;

// the Scale setting, in percent
function setScale(percent) {
  scale = percent || 100;
  applyZoom();
}

function applyZoom() {
  let z = Math.min(innerWidth / 1440, innerHeight / 900);
  z = Math.max(0.62, Math.min(1.35, z < 1 ? Math.pow(z, 0.85) : Math.pow(z, 0.7)));
  // 3.1: 100% scale = the look of Chromium at 80% zoom; the Scale slider multiplies on top
  const base = Math.max(0.4, Math.round(z * 80) / 100);
  z = Math.max(0.4, Math.round(z * 80 * (scale / 100)) / 100);
  if (z === window.DG_Z && base === window.DG_BASE) return;
  window.DG_Z = z;
  window.DG_BASE = base; // the settings sheet stays at this size, so its Scale slider holds still
  const r = document.getElementById('root');
  if (r) r.style.zoom = z;
  document.documentElement.style.setProperty('--uz', z);
  document.documentElement.style.setProperty('--bz', base);
  document.documentElement.style.setProperty('--sz', base / z);
  for (const f of listeners) f();
}

// calls back when the zoom changes; returns how to stop
function onZoom(f) {
  listeners.add(f);
  return () => listeners.delete(f);
}

function useViewport() {
  const st = useState([innerWidth / uz(), innerHeight / uz()]);
  useEffect(() => {
    const f = () => {
      st[1]([innerWidth / uz(), innerHeight / uz()]);
    };
    addEventListener('resize', f);
    listeners.add(f);
    return () => {
      removeEventListener('resize', f);
      listeners.delete(f);
    };
  }, []);
  return st[0];
}

export { onZoom, uz, applyZoom, setScale, useViewport };
