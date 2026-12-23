// ---- quick answers: arithmetic and unit conversions, no eval ---------------
function calc(src) {
  const t = src.replace(/,/g, '').replace(/×/g, '*').replace(/÷/g, '/').toLowerCase();
  let i = 0;
  function sp() {
    while (t[i] === ' ') i++;
  }
  function num() {
    sp();
    if (t.substr(i, 2) === 'pi') {
      i += 2;
      return Math.PI;
    }
    if (t.substr(i, 4) === 'sqrt') {
      i += 4;
      sp();
      if (t[i] !== '(') throw 0;
      return Math.sqrt(atom());
    }
    const m = /^\d*\.?\d+(e[+-]?\d+)?/.exec(t.slice(i));
    if (!m) throw 0;
    i += m[0].length;
    return parseFloat(m[0]);
  }
  function atom() {
    sp();
    if (t[i] === '-') {
      i++;
      return -atom();
    }
    if (t[i] === '(') {
      i++;
      const v = add();
      sp();
      if (t[i] !== ')') throw 0;
      i++;
      return v;
    }
    return num();
  }
  function pow() {
    const b = atom();
    sp();
    if (t[i] === '^') {
      i++;
      return Math.pow(b, pow());
    }
    return b;
  }
  function pct() {
    let v = pow();
    sp();
    if (t[i] === '%') {
      i++;
      v /= 100;
    }
    return v;
  }
  function mul() {
    let v = pct();
    for (;;) {
      sp();
      if (t[i] === '*') {
        i++;
        v *= pct();
      } else if (t[i] === '/') {
        i++;
        v /= pct();
      } else return v;
    }
  }
  function add() {
    let v = mul();
    for (;;) {
      sp();
      if (t[i] === '+') {
        i++;
        v += mul();
      } else if (t[i] === '-') {
        i++;
        v -= mul();
      } else return v;
    }
  }
  const v = add();
  sp();
  if (i !== t.length) throw 0;
  return v;
}

const UNITS = {
  km: ['len', 1000],
  m: ['len', 1],
  cm: ['len', 0.01],
  mm: ['len', 0.001],
  mi: ['len', 1609.344],
  ft: ['len', 0.3048],
  in: ['len', 0.0254],
  yd: ['len', 0.9144],
  kg: ['mass', 1],
  g: ['mass', 0.001],
  lb: ['mass', 0.45359237],
  lbs: ['mass', 0.45359237],
  oz: ['mass', 0.028349523125],
  l: ['vol', 1],
  ml: ['vol', 0.001],
  gal: ['vol', 3.785411784],
  c: ['temp'],
  f: ['temp'],
  k: ['temp'],
};

function toKelvin(v, u) {
  return u === 'c' ? v + 273.15 : u === 'f' ? ((v - 32) * 5) / 9 + 273.15 : v;
}

function fromKelvin(v, u) {
  return u === 'c' ? v - 273.15 : u === 'f' ? ((v - 273.15) * 9) / 5 + 32 : v;
}

function fmt(v) {
  const r =
    Math.abs(v) >= 1e15 || (v !== 0 && Math.abs(v) < 1e-6)
      ? v.toExponential(6)
      : (+v.toPrecision(12)).toLocaleString(undefined, { maximumFractionDigits: 6 });
  return r;
}

function answer(q) {
  q = q.trim();
  if (!q || q.length > 80) return null;
  const m = /^(-?[\d.,]+)\s*°?\s*([a-z]+)\s+(?:to|in)\s+°?\s*([a-z]+)$/i.exec(q);
  if (m) {
    const a = UNITS[m[2].toLowerCase()],
      b = UNITS[m[3].toLowerCase()],
      v = parseFloat(m[1].replace(/,/g, ''));
    if (!a || !b || a[0] !== b[0] || isNaN(v)) return null;
    const out = a[0] === 'temp' ? fromKelvin(toKelvin(v, m[2].toLowerCase()), m[3].toLowerCase()) : (v * a[1]) / b[1];
    const u = m[3].toLowerCase(),
      unit = a[0] === 'temp' ? (u === 'k' ? ' K' : ` °${u.toUpperCase()}`) : ` ${u}`;
    return { text: q, value: fmt(out) + unit };
  }
  if (!/[+\-*/^%×÷]|sqrt|pi/.test(q) || !/\d|pi/.test(q) || /^-?[\d.,]+$/.test(q)) return null;
  try {
    const r = calc(q);
    return isFinite(r) ? { text: q, value: fmt(r) } : null;
  } catch {
    return null;
  }
}

export { calc, UNITS, toKelvin, fromKelvin, fmt, answer };
