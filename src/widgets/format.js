function esc(t) {
  return String(t).replace(
    /[&<>"']/g,
    (c) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[c],
  );
}

function pad(n) {
  return (n < 10 ? '0' : '') + n;
}

function hm(s, d) {
  const hr = d.getHours();
  return `${s.hours === '24 h' ? pad(hr) : String(hr % 12 || 12)}:${pad(d.getMinutes())}`;
}

function ap(s, d) {
  return s.hours === '24 h' ? '' : `<small class="ap">${d.getHours() < 12 ? 'am' : 'pm'}</small>`;
}

function hrLabel(s, hr) {
  return s.hours === '24 h' ? pad(hr) : (hr % 12 || 12) + (hr < 12 ? 'a' : 'p');
}

function tzDate(tz, now) {
  try {
    return new Date(now.toLocaleString('en-US', { timeZone: tz }));
  } catch {
    return null;
  }
}

function cities(s) {
  return String(s.cities || '')
    .split('\n')
    .map((l) => {
      const p = l.split(',');
      return p.length > 1 ? { n: p[0].trim(), tz: p.slice(1).join(',').trim() } : null;
    })
    .filter(Boolean);
}

function T(s, c) {
  return `${Math.round(s.units === 'F' ? (c * 9) / 5 + 32 : c)}°`;
}

function offset(tz, now) {
  const d = tzDate(tz, now);
  if (!d) return '?';
  let m = Math.round((d - now) / 60000);
  const sg = m < 0 ? '−' : '+';
  m = Math.abs(m);
  return `${sg + Math.floor(m / 60)}:${pad(m % 60)}`;
}

export { esc, pad, hm, ap, hrLabel, tzDate, cities, T, offset };
