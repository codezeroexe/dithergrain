import { useState, useEffect } from 'react';

const WMO = {
  0: 'Clear',
  1: 'Mostly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Fog',
  48: 'Rime fog',
  51: 'Light drizzle',
  53: 'Drizzle',
  55: 'Heavy drizzle',
  56: 'Freezing drizzle',
  57: 'Freezing drizzle',
  61: 'Light rain',
  63: 'Rain',
  65: 'Heavy rain',
  66: 'Freezing rain',
  67: 'Freezing rain',
  71: 'Light snow',
  73: 'Snow',
  75: 'Heavy snow',
  77: 'Snow grains',
  80: 'Showers',
  81: 'Showers',
  82: 'Heavy showers',
  85: 'Snow showers',
  86: 'Snow showers',
  95: 'Thunderstorm',
  96: 'Thunderstorm, hail',
  99: 'Thunderstorm, hail',
};

// ---- weather (Open-Meteo, no key) --------------------------------------
function useWeather(city) {
  const st = useState(null),
    w = st[0],
    set = st[1];
  useEffect(() => {
    if (!city) {
      set(null);
      return;
    }
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${(+city.lat).toFixed(4)}&longitude=${(+city.lon).toFixed(4)}&current=temperature_2m,weather_code&timezone=auto`;
    function load() {
      fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer' })
        .then((r) => {
          if (!r.ok) throw 0;
          return r.json();
        })
        .then((d) => {
          const t = d && d.current && +d.current.temperature_2m;
          if (isFinite(t)) set({ temp: Math.round(t * 10) / 10, word: WMO[d.current.weather_code] || 'Unknown' });
          else set({ error: true });
        })
        .catch(() => {
          set({ error: true });
        });
    }
    load();
    const id = setInterval(load, 30 * 60 * 1000);
    return () => {
      clearInterval(id);
    };
  }, [city && city.lat, city && city.lon]);
  return w;
}

export { WMO, useWeather };
