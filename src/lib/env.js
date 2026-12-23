import { useState, useEffect } from 'react';

// Firefox calls it browser, Chromium chrome; both answer with promises
export const api = globalThis.browser ?? globalThis.chrome;

const isExt = !!api?.runtime?.id;

// true while the computer runs on battery, when asked to watch for it
function useOnBattery(watch) {
  const st = useState(false),
    on = st[0],
    set = st[1];
  useEffect(() => {
    if (!watch || !navigator.getBattery) {
      set(false);
      return;
    }
    let bat = null,
      live = true;
    function upd() {
      if (live && bat) set(!bat.charging);
    }
    navigator.getBattery().then(
      (b) => {
        bat = b;
        upd();
        b.addEventListener('chargingchange', upd);
      },
      () => {},
    );
    return () => {
      live = false;
      if (bat) bat.removeEventListener('chargingchange', upd);
    };
  }, [watch]);
  return on;
}

const reduce = matchMedia('(prefers-reduced-motion: reduce)');

function useIdle(on) {
  const st = useState(false),
    idle = st[0],
    setIdle = st[1];
  useEffect(() => {
    if (!on) {
      setIdle(false);
      return;
    }
    let t = 0;
    function wake() {
      setIdle(false);
      clearTimeout(t);
      t = setTimeout(() => {
        setIdle(true);
      }, 8000);
    }
    const evs = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'focusin'];
    evs.forEach((e) => {
      addEventListener(e, wake, { passive: true });
    });
    wake();
    return () => {
      clearTimeout(t);
      evs.forEach((e) => {
        removeEventListener(e, wake);
      });
    };
  }, [on]);
  return idle;
}

export { isExt, useOnBattery, reduce, useIdle };
