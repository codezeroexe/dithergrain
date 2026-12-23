import { useState, useEffect } from 'react';

function useForecast(city) {
  const st = useState(null),
    data = st[0],
    set = st[1];
  useEffect(() => {
    if (!city) {
      set(null);
      return;
    }
    const key = `dg-fc-${city.lat},${city.lon}`;
    let c = null;
    try {
      c = JSON.parse(localStorage.getItem(key));
    } catch {}
    if (c && Date.now() - c.at < 15 * 60000) {
      set(c.d);
      return;
    }
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${(+city.lat).toFixed(4)}&longitude=${(+city.lon).toFixed(4)}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m&hourly=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max&forecast_days=8&timezone=auto`;
    fetch(url)
      .then((r) => r.json())
      .then((d) => {
        if (!d.current) throw 0;
        set(d);
        try {
          localStorage.setItem(key, JSON.stringify({ at: Date.now(), d }));
        } catch {}
      })
      .catch(() => {
        set({ error: true });
      });
  }, [city && city.lat, city && city.lon]);
  return data;
}

export { useForecast };
