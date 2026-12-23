import { useState, useEffect } from 'react';

function pad(n) {
  return (n < 10 ? '0' : '') + n;
}

// ---- clock --------------------------------------------------------------
// The time, renewed on the turn of each minute, or of each second when the caller shows them.
// Only the component that asks is drawn again.
function useNow(seconds) {
  const [now, set] = useState(() => new Date());
  useEffect(() => {
    const step = seconds ? 1000 : 60000;
    let id = 0;
    const next = () => {
      id = setTimeout(tick, step - (Date.now() % step) + 4);
    };
    function tick() {
      set(new Date());
      next();
    }
    // a hidden tab's timers run late: catch up as soon as it is looked at
    const seen = () => {
      if (document.hidden) return;
      clearTimeout(id);
      tick();
    };
    set(new Date());
    next();
    document.addEventListener('visibilitychange', seen);
    return () => {
      clearTimeout(id);
      document.removeEventListener('visibilitychange', seen);
    };
  }, [seconds]);
  return now;
}

function dateText(s, d) {
  if (s.dateFmt === 'iso') return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  if (s.dateFmt === 'num') return d.toLocaleDateString();
  if (s.dateFmt === 'short')
    return d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
  return d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
}

function clockText(s, now) {
  const hr = now.getHours(),
    h24 = s.hours === '24 h';
  return `${h24 ? pad(hr) : String(hr % 12 || 12)}:${pad(now.getMinutes())}${s.seconds ? `:${pad(now.getSeconds())}` : ''}`;
}

export { pad, useNow, dateText, clockText };
