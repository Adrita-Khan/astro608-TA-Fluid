// Small SVG drawing kit. All colours come from CSS classes so figures follow the theme.
const f1 = n => Math.round(n * 10) / 10;

// "r_{s}", "x^{2}", "*italic*" mini-markup for labels
function rich(s) {
  s = String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return s.replace(/\*\*([^*]+)\*\*/g, '<tspan font-weight="700">$1</tspan>')
          .replace(/_\{([^}]*)\}/g, '<tspan baseline-shift="sub" font-size="72%">$1</tspan>')
          .replace(/\^\{([^}]*)\}/g, '<tspan baseline-shift="super" font-size="72%">$1</tspan>')
          .replace(/\*([^*]+)\*/g, '<tspan font-style="italic">$1</tspan>');
}
const T = (x, y, s, cls = '', anchor = 'middle', extra = '') =>
  `<text x="${f1(x)}" y="${f1(y)}" text-anchor="${anchor}" class="${cls}" ${extra}>${rich(s)}</text>`;
const L = (x1, y1, x2, y2, cls = 's-ink', extra = '') =>
  `<line x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2)}" y2="${f1(y2)}" class="${cls}" ${extra}/>`;
const C = (x, y, r, cls = 'f-ink', extra = '') => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" class="${cls}" ${extra}/>`;
const E = (x, y, rx, ry, cls = 's-ink', extra = '') => `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(rx)}" ry="${f1(ry)}" class="${cls}" ${extra}/>`;
const R = (x, y, w, h, cls = 's-ink', rx = 0, extra = '') => `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="${rx}" class="${cls}" ${extra}/>`;
const P = (d, cls = 's-ink', extra = '') => `<path d="${d}" class="${cls}" ${extra}/>`;
const poly = (pts, cls = 's-ink', close = false, extra = '') =>
  P('M' + pts.map(p => f1(p[0]) + ' ' + f1(p[1])).join('L') + (close ? 'Z' : ''), cls, extra);

// arrow head at (x2,y2) pointing from (x1,y1); colour is the suffix of s-/f- classes
function head(x1, y1, x2, y2, col = 'ink', size = 8) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const p = (da, r) => [x2 - r * Math.cos(a + da), y2 - r * Math.sin(a + da)];
  return poly([[x2, y2], p(0.42, size), p(-0.42, size)], 'f-' + col, true);
}
const A = (x1, y1, x2, y2, col = 'ink', cls = '', size = 8) =>
  L(x1, y1, x2 - 3 * Math.cos(Math.atan2(y2 - y1, x2 - x1)), y2 - 3 * Math.sin(Math.atan2(y2 - y1, x2 - x1)), 's-' + col + ' ' + cls) + head(x1, y1, x2, y2, col, size);
// quadratic curve with arrow head
const QA = (x1, y1, cx, cy, x2, y2, col = 'ink', cls = '') =>
  P(`M${f1(x1)} ${f1(y1)}Q${f1(cx)} ${f1(cy)} ${f1(x2)} ${f1(y2)}`, 's-' + col + ' ' + cls) + head(cx, cy, x2, y2, col);

function svg(w, h, body, label) {
  return `<svg class="fg" viewBox="0 0 ${w} ${h}" style="max-width:${Math.round(w * 1.15)}px;min-width:${Math.min(w, 430)}px" role="img" aria-label="${label}">${body}</svg>`;
}

// Cartesian plot with linear or log axes
function Plot(o) {
  const { x0 = 56, y0 = 14, w = 460, h = 280, xr, yr, xlog, ylog } = o;
  const lx = v => (xlog ? Math.log10(v) : v), ly = v => (ylog ? Math.log10(v) : v);
  const X = v => x0 + (lx(v) - lx(xr[0])) / (lx(xr[1]) - lx(xr[0])) * w;
  const Y = v => y0 + h - (ly(v) - ly(yr[0])) / (ly(yr[1]) - ly(yr[0])) * h;
  const frame = () => {
    let s = '';
    for (const t of o.xticks || []) { const [v, l] = Array.isArray(t) ? t : [t, String(t)]; s += L(X(v), y0, X(v), y0 + h, 's-grid') + T(X(v), y0 + h + 17, l, 'tm'); }
    for (const t of o.yticks || []) { const [v, l] = Array.isArray(t) ? t : [t, String(t)]; s += L(x0, Y(v), x0 + w, Y(v), 's-grid') + T(x0 - 7, Y(v) + 4, l, 'tm', 'end'); }
    s += R(x0, y0, w, h, 's-axis');
    if (o.xlabel) s += T(x0 + w / 2, y0 + h + 36, o.xlabel);
    if (o.ylabel) s += T(14, y0 + h / 2, o.ylabel, '', 'middle', `transform="rotate(-90 14 ${y0 + h / 2})"`);
    return s;
  };
  // polyline in data coordinates, broken where it leaves the frame
  const curve = (pts, cls = 's-acc') => {
    let d = '', pen = false, prev = null;
    const inside = p => p[1] >= Math.min(...yr) && p[1] <= Math.max(...yr) && p[0] >= xr[0] && p[0] <= xr[1];
    const edge = (a, b) => { // point on the frame between an inside point a and an outside point b
      let lo = 0, hi = 1;
      for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; const p = [a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m]; if (inside(p)) lo = m; else hi = m; }
      return [a[0] + (b[0] - a[0]) * lo, a[1] + (b[1] - a[1]) * lo];
    };
    const to = (c, p) => { d += c + f1(X(p[0])) + ' ' + f1(Y(p[1])); };
    for (const p of pts) {
      if (!isFinite(p[0]) || !isFinite(p[1])) { pen = false; prev = null; continue; }
      if (inside(p)) {
        if (!pen) { if (prev) { to('M', edge(p, prev)); to('L', p); } else to('M', p); } else to('L', p);
        pen = true;
      } else { if (pen) to('L', edge(prev, p)); pen = false; }
      prev = p;
    }
    return P(d, cls);
  };
  return { X, Y, frame, curve, x0, y0, w, h };
}
const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
// deterministic random numbers for simulated illustrations
function rng(seed) { return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }
const gauss = r => Math.sqrt(-2 * Math.log(r())) * Math.cos(2 * Math.PI * r());

module.exports = { T, L, C, E, R, P, A, QA, poly, head, svg, Plot, range, rng, gauss, f1 };
