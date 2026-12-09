/* ---------- shared helpers for the interactives ---------- */
const { T, L, C, E, R, P, A, poly, head, Plot, range } = K;
const PI = Math.PI, TAU = 2 * Math.PI;
const reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const S = (w, h, body, label, max) => `<svg class="fg" viewBox="0 0 ${w} ${h}" style="max-width:${max || Math.round(w * 1.15)}px" role="img" aria-label="${label}">${body}</svg>`;
const add = (root, tag, cls = '', html = '') => { const n = el(tag, cls ? { class: cls } : {}, html); root.appendChild(n); return n; };
function slider(ctl, label, min, max, step, value, fmt, onInput) {
  const l = add(ctl, 'label', '', `<span>${label}</span>`);
  const i = el('input', { type: 'range', min, max, step }), o = el('output');
  i.value = value; o.textContent = fmt(+value);
  l.append(i, o);
  i.oninput = () => { o.textContent = fmt(+i.value); onInput(+i.value); };
  return { input: i, set(v) { i.value = v; o.textContent = fmt(+i.value); } };
}
function choice(ctl, items, onPick, first = 0) {
  const wrap = add(ctl, 'span', 'row');
  wrap.style.margin = '0';
  const bs = items.map((name, k) => { const b = add(wrap, 'button', k === first ? 'on' : '', name); b.type = 'button'; b.onclick = () => { bs.forEach(x => x.classList.toggle('on', x === b)); onPick(k); }; return b; });
  return { clear() { bs.forEach(x => x.classList.remove('on')); } };
}
const readout = (root) => { const d = add(root, 'div', 'readout'); return items => { d.innerHTML = items.map(([k, v]) => `<div>${k}<b>${v}</b></div>`).join(''); }; };
function animate(root, ctl, step) {
  let playing = !reduced, last = null;
  const b = add(ctl, 'button', '', playing ? '❚❚ Pause' : '▶ Play');
  b.type = 'button';
  b.onclick = () => { playing = !playing; b.textContent = playing ? '❚❚ Pause' : '▶ Play'; };
  const frame = t => {
    const dt = last === null ? 0 : Math.min(0.05, (t - last) / 1000);
    last = t;
    if (playing && root.offsetParent) step(dt);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
const sci = (v, d = 2) => {
  if (v === 0) return '0';
  const e = Math.floor(Math.log10(Math.abs(v)));
  if (e >= -2 && e < 5) return String(+v.toPrecision(d + 1));
  return (v / 10 ** e).toFixed(d) + ' × 10' + String(e).split('').map(ch => ({ '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' })[ch]).join('');
};


/* ---------- part 1: kinematics ---------- */
W.material = root => {
  const ctl = add(root, 'div', 'ctl'), view = add(root, 'div'), out = readout(root);
  let u = 1.5, heat = 0, t = 0, xb = 1;
  slider(ctl, 'stream speed u (m/s)', 0, 3, 0.1, u, v => v.toFixed(1), v => { u = v; });
  slider(ctl, 'warming everywhere (K/s)', -0.5, 0.5, 0.05, heat, v => v.toFixed(2), v => { heat = v; });
  const probe = 5;
  const base = x => 10 + 6 * Math.exp(-((x - 6) ** 2) / 3);
  const slope = x => -4 * (x - 6) * Math.exp(-((x - 6) ** 2) / 3);
  const draw = () => {
    const T0 = x => base(x) + heat * t;
    const p = Plot({ x0: 52, y0: 16, w: 500, h: 190, xr: [0, 12], yr: [6, 22], xticks: [0, 3, 6, 9, 12], yticks: [8, 12, 16, 20], xlabel: 'position x (m)', ylabel: 'temperature (°C)' });
    let s = p.frame() + p.curve(range(0, 12, 160).map(x => [x, T0(x)]), 's-acc thick');
    const mark = (x, cls, lab, dy) => { const y = Math.max(6.4, Math.min(21.6, T0(x))); return L(p.X(x), p.Y(6), p.X(x), p.Y(y), 's-' + cls + ' dash') + C(p.X(x), p.Y(y), 6, 'f-' + cls) + T(p.X(x), p.Y(y) + dy, lab, cls === 'pen' ? 'tp small' : 'ta2 small'); };
    s += mark(probe, 'pen', 'fixed', -12) + mark(xb, 'amb', 'drifting', 20);
    view.innerHTML = S(570, 250, s, 'Temperature along a stream with a fixed and a drifting thermometer');
    out([['fixed probe: ∂T/∂t', heat.toFixed(2) + ' K/s'], ['advective part u ∂T/∂x', (u * slope(xb)).toFixed(2) + ' K/s'], ['drifting probe: DT/Dt', (heat + u * slope(xb)).toFixed(2) + ' K/s']]);
  };
  animate(root, ctl, dt => { t += dt; xb += u * dt; if (xb > 12) { xb = 0; t = 0; } if (Math.abs(heat * t) > 4) t = 0; draw(); });
  const sc = slider(ctl, 'drifting probe position (m)', 0, 12, 0.1, xb, v => v.toFixed(1), v => { xb = v; draw(); });
  sc.input.addEventListener('pointerdown', () => { const b = $$('button', ctl).find(x => x.textContent.includes('Pause')); if (b) b.click(); });
  draw();
};

W.velgrad = root => {
  const ctl = add(root, 'div', 'ctl'), pair = add(root, 'div', 'pair'), view = add(pair, 'div'), mat = add(pair, 'div'), out = readout(root);
  const G = { a: 0, b: 1, c: 0, d: 0 };
  const names = { a: '∂u/∂x', b: '∂u/∂y', c: '∂v/∂x', d: '∂v/∂y' };
  const presets = [['simple shear', 0, 1, 0, 0], ['pure strain', 0.5, 0, 0, -0.5], ['rotation', 0, -1, 1, 0], ['expansion', 0.5, 0, 0, 0.5]];
  let t = 0;
  const sl = {};
  const row = add(ctl, 'div', 'ctl');
  const ch = choice(row, presets.map(p => p[0]), k => { const p = presets[k]; [G.a, G.b, G.c, G.d] = p.slice(1); for (const key of 'abcd') sl[key].set(G[key]); t = 0; draw(); });
  for (const key of 'abcd') sl[key] = slider(ctl, names[key], -1, 1, 0.1, G[key], v => v.toFixed(1), v => { G[key] = v; ch.clear(); t = 0; draw(); });
  // exp(G t) by repeated small steps
  const move = (x, y, T1) => { const n = 80, h = T1 / n; for (let i = 0; i < n; i++) { const mx = x + h / 2 * (G.a * x + G.b * y), my = y + h / 2 * (G.c * x + G.d * y); x += h * (G.a * mx + G.b * my); y += h * (G.c * mx + G.d * my); } return [x, y]; };
  const draw = () => {
    const cx = 150, cy = 140, k = 45, X = x => cx + k * x, Y = y => cy - k * y;
    let s = '';
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
      const x = i * 0.85, y = j * 0.75, u = G.a * x + G.b * y, v = G.c * x + G.d * y;
      if (Math.hypot(u, v) > 0.05) s += A(X(x), Y(y), X(x + u * 0.28), Y(y + v * 0.28), 'mut', '', 5);
    }
    const sq = [];
    for (let i = 0; i < 40; i++) { const q = i / 10, f = q % 1, side = Math.floor(q); sq.push(side === 0 ? [-0.7 + 1.4 * f, -0.7] : side === 1 ? [0.7, -0.7 + 1.4 * f] : side === 2 ? [0.7 - 1.4 * f, 0.7] : [-0.7, 0.7 - 1.4 * f]); }
    s += poly(sq.map(p => [X(p[0]), Y(p[1])]), 's-mut dash', true);
    const now = sq.map(p => move(p[0], p[1], t));
    s += poly(now.map(p => [X(p[0]), Y(p[1])]), 'f-accsoft s-acc thick', true, 'fill-opacity="0.6"');
    s += C(X(now[10][0]), Y(now[10][1]), 4, 'f-pen');
    view.innerHTML = S(300, 280, s, 'A square of fluid deforming in a linear velocity field', 340);
    const exy = (G.b + G.c) / 2, wxy = (G.b - G.c) / 2, div = G.a + G.d;
    const m = (title, v) => `<table class="plain"><tbody><tr><th rowspan="2">${title}</th><td>${v[0]}</td><td>${v[1]}</td></tr><tr><td>${v[2]}</td><td>${v[3]}</td></tr></tbody></table>`;
    const f = v => (Math.abs(v) < 5e-3 ? 0 : v).toFixed(2);
    mat.innerHTML = m('strain ε', [f(G.a), f(exy), f(exy), f(G.d)]) + m('rotation ω', ['0.00', f(wxy), f(-wxy), '0.00']);
    out([['dilation rate ∇·u', f(div) + ' s⁻¹'], ['vorticity ∂v/∂x − ∂u/∂y', f(G.c - G.b) + ' s⁻¹'], ['area ratio now', Math.exp(div * t).toFixed(2)]]);
  };
  animate(root, ctl, dt => { t += dt * 0.5; if (t > 1.4) t = 0; draw(); });
  t = 0.8; draw();
};

/* ---------- part 2: stress and transport ---------- */
W.traction = root => {
  const ctl = add(root, 'div', 'ctl'), view = add(root, 'div'), out = readout(root);
  let sx = 2, sy = -1, sxy = 1, th = 20;
  slider(ctl, 'σ<sub>xx</sub>', -3, 3, 0.1, sx, v => v.toFixed(1), v => { sx = v; draw(); });
  slider(ctl, 'σ<sub>yy</sub>', -3, 3, 0.1, sy, v => v.toFixed(1), v => { sy = v; draw(); });
  slider(ctl, 'σ<sub>xy</sub> = σ<sub>yx</sub>', -2, 2, 0.1, sxy, v => v.toFixed(1), v => { sxy = v; draw(); });
  const ang = slider(ctl, 'normal angle θ', 0, 360, 1, th, v => v + '°', v => { th = v; draw(); });
  const b = add(ctl, 'button', '', 'Jump to a principal direction');
  b.type = 'button';
  b.onclick = () => { th = Math.round((0.5 * Math.atan2(2 * sxy, sx - sy) * 180 / PI + 360) % 360); ang.set(th); draw(); };
  const draw = () => {
    const c = Math.cos(th * PI / 180), n = Math.sin(th * PI / 180);
    const tx = sx * c + sxy * n, ty = sxy * c + sy * n, sn = tx * c + ty * n, st = -tx * n + ty * c;
    const cx = 200, cy = 150, k = 30;
    let s = C(cx, cy, 110, 's-grid') + L(cx - 130, cy, cx + 130, cy, 's-grid') + L(cx, cy - 130, cx, cy + 130, 's-grid');
    s += L(cx + 105 * n, cy + 105 * c, cx - 105 * n, cy - 105 * c, 's-ink thick');
    s += A(cx, cy, cx + 70 * c, cy - 70 * n, 'mut') + T(cx + 84 * c, cy - 84 * n + 4, '**n**', 'tm');
    const vec = (x, y, col, cls) => (Math.hypot(x, y) * k > 4 ? A(cx, cy, cx + x * k, cy - y * k, col, cls) : '');
    s += vec(sn * c, sn * n, 'acc', 'thick') + vec(-st * n, st * c, 'amb', 'thick') + vec(tx, ty, 'pen', 'thick');
    s += T(380, 90, 'traction **s** = **n**·**σ**', 'tp tb', 'start') + T(380, 115, 'normal part σ_{n}', 'ta tb', 'start') + T(380, 140, 'shear part σ_{t}', 'ta2 tb', 'start') + T(380, 172, 'thick line: the cut surface', 'tm small', 'start');
    view.innerHTML = S(570, 300, s, 'Traction on a rotated surface split into normal and shear parts');
    const mean = (sx + sy) / 2, r = Math.hypot((sx - sy) / 2, sxy);
    out([['s = (s<sub>x</sub>, s<sub>y</sub>)', `(${tx.toFixed(2)}, ${ty.toFixed(2)})`], ['normal σ<sub>n</sub>', sn.toFixed(2)], ['shear σ<sub>t</sub>', (Math.abs(st) < 0.005 ? 0 : st).toFixed(2)], ['principal stresses', `${(mean + r).toFixed(2)}, ${(mean - r).toFixed(2)}`], ['p<sub>m</sub> (2D) = −trace/2', (-mean).toFixed(2)]]);
  };
  draw();
};

W.transport = root => {
  const ctl = add(root, 'div', 'ctl'), view = add(root, 'div'), out = readout(root);
  let va = 0.3, vb = 0.8, c = 0.5, t = 0;
  slider(ctl, 'speed of left end', -1, 1, 0.1, va, v => v.toFixed(1), v => { va = v; draw(); });
  slider(ctl, 'speed of right end', -1, 1, 0.1, vb, v => v.toFixed(1), v => { vb = v; draw(); });
  slider(ctl, 'speed of the hump', -1, 1, 0.1, c, v => v.toFixed(1), v => { c = v; draw(); });
  const tm = slider(ctl, 'time t', 0, 3, 0.05, t, v => v.toFixed(2), v => { t = v; draw(); });
  const f = (x, tt) => 0.4 + 2 * Math.exp(-((x - 4 - c * tt) ** 2) / 1.5);
  const integral = (a, b, g) => { const n = 200, h = (b - a) / n; let s = 0; for (let i = 0; i < n; i++) s += g(a + (i + 0.5) * h) * h; return s; };
  const draw = () => {
    const a = 3 + va * t, b = 6 + vb * t, e = 1e-4;
    const p = Plot({ x0: 46, y0: 14, w: 500, h: 180, xr: [0, 10], yr: [0, 3], xticks: [0, 2, 4, 6, 8, 10], yticks: [0, 1, 2, 3], xlabel: 'x', ylabel: 'f(x, t)' });
    let s = p.frame();
    const lo = Math.max(0, Math.min(a, b)), hi = Math.min(10, Math.max(a, b));
    s += poly([[p.X(lo), p.Y(0)], ...range(lo, hi, 80).map(x => [p.X(x), p.Y(f(x, t))]), [p.X(hi), p.Y(0)]], 'f-accsoft', true);
    s += p.curve(range(0, 10, 200).map(x => [x, f(x, t)]), 's-ink thick');
    s += L(p.X(a), p.Y(0), p.X(a), p.Y(f(a, t)), 's-pen thick') + L(p.X(b), p.Y(0), p.X(b), p.Y(f(b, t)), 's-amb thick');
    s += T(p.X(a), p.Y(f(a, t)) - 8, 'a', 'tp tb') + T(p.X(b), p.Y(f(b, t)) - 8, 'b', 'ta2 tb');
    view.innerHTML = S(560, 240, s, 'An integral over a moving interval');
    const inside = integral(a, b, x => (f(x, t + e) - f(x, t - e)) / (2 * e)), right = f(b, t) * vb, left = -f(a, t) * va;
    const total = tt => integral(3 + va * tt, 6 + vb * tt, x => f(x, tt));
    out([['inside: ∫∂f/∂t dx', inside.toFixed(3)], ['right end: f(b) b′', right.toFixed(3)], ['left end: −f(a) a′', left.toFixed(3)], ['sum of the three', (inside + right + left).toFixed(3)], ['direct d/dt of integral', ((total(t + e) - total(t - e)) / (2 * e)).toFixed(3)]]);
  };
  animate(root, ctl, dt => { t = (t + dt * 0.5) % 3; tm.set(t.toFixed(2)); draw(); });
  draw();
};

/* ---------- part 3: material laws ---------- */
W.rheology = root => {
  const ctl = add(root, 'div', 'ctl'), view = add(root, 'div'), out = readout(root);
  // Herschel-Bulkley tau = t0 + K g^n  (illustrative parameters)
  const models = [['Newtonian', 0, 1, 1], ['shear-thinning', 0, 3, 0.45], ['shear-thickening', 0, 0.12, 1.9], ['Bingham', 5, 0.7, 1], ['yield + thinning', 4, 2, 0.5]];
  let k = 0, g = 4;
  const row = add(ctl, 'div', 'ctl');
  choice(row, models.map(m => m[0]), i => { k = i; draw(); });
  slider(ctl, 'shear rate (1/s)', 0.1, 10, 0.1, g, v => v.toFixed(1), v => { g = v; draw(); });
  const draw = () => {
    const [, t0, K0, n] = models[k], tau = x => t0 + K0 * x ** n;
    const p = Plot({ x0: 50, y0: 14, w: 220, h: 190, xr: [0, 10], yr: [0, 16], xticks: [0, 5, 10], yticks: [0, 5, 10, 15], xlabel: 'shear rate', ylabel: 'stress τ (Pa)' });
    let s = p.frame() + p.curve(range(0, 10, 200).map(x => [x, tau(x)]), 's-acc thick') + p.curve([[0, 0], [10, 10]], 's-mut dash');
    if (tau(g) <= 16) s += L(p.X(0), p.Y(0), p.X(g), p.Y(tau(g)), 's-pen') + C(p.X(g), p.Y(tau(g)), 5, 'f-pen');
    const q = Plot({ x0: 340, y0: 14, w: 210, h: 190, xr: [0.1, 10], yr: [0.1, 100], xlog: true, ylog: true, xticks: [0.1, 1, 10], yticks: [0.1, 1, 10, 100], xlabel: 'shear rate (log)' });
    s += q.frame() + q.curve(range(-1, 1, 100).map(e => [10 ** e, tau(10 ** e) / 10 ** e]), 's-amb thick') + C(q.X(g), q.Y(Math.min(100, Math.max(0.1, tau(g) / g))), 5, 'f-pen');
    s += T(445, 30, 'apparent viscosity τ/γ̇', 'ta2 small') + T(105, 30, 'flow curve', 'ta small') ;
    view.innerHTML = S(570, 248, s, 'Flow curve and apparent viscosity');
    out([['stress τ', tau(g).toFixed(2) + ' Pa'], ['apparent viscosity τ/γ̇', (tau(g) / g).toFixed(2) + ' Pa s'], ['slope dτ/dγ̇', (K0 * n * g ** (n - 1)).toFixed(2) + ' Pa s'], ['yield stress', t0 ? t0 + ' Pa' : 'none']]);
  };
  draw();
};

W.heat = root => {
  const ctl = add(root, 'div', 'ctl'), view = add(root, 'div'), out = readout(root);
  let t = 1, tau = 1;
  // units: alpha = 1, so C = 1/sqrt(tau)
  const ts = slider(ctl, 'time t', 0.05, 8, 0.05, t, v => v.toFixed(2), v => { t = v; draw(); });
  slider(ctl, 'relaxation time τ', 0.1, 3, 0.1, tau, v => v.toFixed(1), v => { tau = v; draw(); });
  const I = (nu, z) => { let term = nu ? z / 2 : 1, sum = term; for (let m = 1; m < 80; m++) { term *= (z * z / 4) / (m * (m + nu)); sum += term; if (term < 1e-12 * sum) break; } return sum; };
  const fourier = x => Math.exp(-x * x / (4 * t)) / Math.sqrt(4 * PI * t);
  // exact smooth part of the telegraph-equation Green function (unit heat, zero initial flux)
  const cattaneo = x => {
    const c = 1 / Math.sqrt(tau);
    if (Math.abs(x) >= c * t) return 0;
    const root = Math.sqrt(c * c * t * t - x * x), z = root / (2 * c * tau);
    return Math.exp(-t / (2 * tau)) / (4 * c * tau) * (I(0, z) + c * t * I(1, z) / root);
  };
  const draw = () => {
    const c = 1 / Math.sqrt(tau);
    const p = Plot({ x0: 50, y0: 14, w: 500, h: 200, xr: [-8, 8], yr: [0, 0.8], xticks: [-8, -4, 0, 4, 8], yticks: [0, 0.2, 0.4, 0.6, 0.8], xlabel: 'position x', ylabel: 'temperature rise' });
    let s = p.frame() + p.curve(range(-8, 8, 400).map(x => [x, fourier(x)]), 's-acc thick') + p.curve(range(-8, 8, 800).map(x => [x, cattaneo(x)]), 's-amb thick');
    const w = Math.exp(-t / (2 * tau)) / 2, front = c * t;
    if (front < 8 && w > 0.005) for (const x of [-front, front]) s += A(p.X(x), p.Y(0), p.X(x), p.Y(Math.min(0.78, w)), 'pen', 'thick');
    s += T(p.X(-7.6), p.Y(0.72), 'Fourier', 'ta tb', 'start') + T(p.X(-7.6), p.Y(0.64), 'Cattaneo', 'ta2 tb', 'start') + T(p.X(-7.6), p.Y(0.56), 'sharp front', 'tp tb', 'start');
    view.innerHTML = S(570, 262, s, 'Temperature profiles from Fourier and Cattaneo heat conduction');
    out([['Fourier width √(2αt)', Math.sqrt(2 * t).toFixed(2)], ['Cattaneo front at C t', front.toFixed(2)], ['heat still in the two sharp fronts', (100 * Math.exp(-t / (2 * tau))).toFixed(0) + ' %']]);
  };
  animate(root, ctl, dt => { t += dt * 0.8; if (t > 8) t = 0.05; ts.set(t.toFixed(2)); draw(); });
  draw();
};

/* ---------- part 4: surface tension ---------- */
W.laplace = root => {
  const ctl = add(root, 'div', 'ctl'), view = add(root, 'div'), out = readout(root);
  let lr = -3, g = 72;
  const rad = () => 10 ** lr;
  const len = v => v >= 1e-2 ? (v * 100).toPrecision(2) + ' cm' : v >= 1e-3 ? (v * 1000).toPrecision(2) + ' mm' : (v * 1e6).toPrecision(2) + ' µm';
  slider(ctl, 'drop radius R', -7, -2, 0.05, lr, v => len(10 ** v), v => { lr = v; draw(); });
  slider(ctl, 'surface tension γ (mN/m)', 20, 80, 1, g, v => v.toFixed(0), v => { g = v; draw(); });
  const draw = () => {
    const p = Plot({ x0: 66, y0: 14, w: 480, h: 190, xr: [1e-7, 1e-2], yr: [1, 2e6], xlog: true, ylog: true, xticks: [[1e-7, '0.1 µm'], [1e-6, '1 µm'], [1e-5, '10 µm'], [1e-4, '0.1 mm'], [1e-3, '1 mm'], [1e-2, '1 cm']], yticks: [[1, '1'], [1e2, '10²'], [1e4, '10⁴'], [1e6, '10⁶']], xlabel: 'radius R', ylabel: 'Δp = 2γ/R (Pa)' });
    const dp = r => 2 * g * 1e-3 / r;
    let s = p.frame() + p.curve([[1e-7, dp(1e-7)], [1e-2, dp(1e-2)]], 's-acc thick') + p.curve([[1e-7, 101325], [1e-2, 101325]], 's-mut dash');
    s += C(p.X(rad()), p.Y(dp(rad())), 6, 'f-pen') + T(p.X(8e-3), p.Y(101325) - 7, 'one atmosphere', 'tm small', 'end');
    view.innerHTML = S(560, 250, s, 'Excess pressure inside a drop against its radius');
    out([['excess pressure', sci(dp(rad())) + ' Pa'], ['in atmospheres', sci(dp(rad()) / 101325)], ['curvature κ = 2/R', sci(2 / rad()) + ' m⁻¹']]);
  };
  draw();
};

/* ---------- part 5: sound ---------- */
const erf = z => { const q = 1 / (1 + 0.5 * Math.abs(z)); const y = q * Math.exp(-z * z - 1.26551223 + q * (1.00002368 + q * (0.37409196 + q * (0.09678418 + q * (-0.18628806 + q * (0.27886807 + q * (-1.13520398 + q * (1.48851587 + q * (-0.82215223 + q * 0.17087277))))))))); return z >= 0 ? 1 - y : y - 1; };
W.acoustic = root => {
  const ctl = add(root, 'div', 'ctl'), view = add(root, 'div'), out = readout(root);
  let t = 0, w = 0.5;
  slider(ctl, 'initial pulse width', 0.2, 1.2, 0.05, w, v => v.toFixed(2), v => { w = v; t = 0; draw(); });
  const f = x => Math.exp(-x * x / (w * w));
  const draw = () => {
    const p = Plot({ x0: 46, y0: 14, w: 500, h: 170, xr: [-8, 8], yr: [-0.15, 1.15], xticks: [-8, -4, 0, 4, 8], yticks: [0, 0.5, 1], xlabel: 'x (in units where cₛ = 1)', ylabel: 'ρ₁' });
    const xs = range(-8, 8, 320);
    let s = p.frame() + p.curve(xs.map(x => [x, f(x)]), 's-mut dash');
    s += p.curve(xs.map(x => [x, 0.5 * f(x - t)]), 's-amb') + p.curve(xs.map(x => [x, 0.5 * f(x + t)]), 's-pen');
    s += p.curve(xs.map(x => [x, 0.5 * (f(x - t) + f(x + t))]), 's-acc thick');
    for (let i = 0; i < 90; i++) {
      const x0 = -8 + i * 16 / 89;
      // displacement from continuity: d(xi)/dx = -rho1/rho0
      const disp = -0.45 * 0.25 * w * Math.sqrt(PI) * (erf((x0 - t) / w) + erf((x0 + t) / w));
      const X = p.X(Math.max(-8, Math.min(8, x0 + disp)));
      s += L(X, 248, X, 266, 's-ink');
    }
    s += T(46, 242, 'fluid slices (displacement exaggerated)', 'tm small', 'start');
    view.innerHTML = S(560, 272, s, 'A pressure pulse splitting into two travelling waves');
    out([['time (cₛ = 1)', t.toFixed(2)], ['each half has moved', t.toFixed(2)], ['peak density now', Math.max(0.5 * (1 + f(2 * t)), f(t)).toFixed(2)]]);
  };
  animate(root, ctl, dt => { t += dt * 1.6; if (t > 8) t = 0; draw(); });
  t = 2.5; draw();
};

W.soundspeed = root => {
  const ctl = add(root, 'div', 'ctl'), view = add(root, 'div'), out = readout(root);
  const gases = [['air', 28.97, 1.4], ['helium', 4.003, 5 / 3], ['hydrogen', 2.016, 1.41], ['carbon dioxide', 44.01, 1.29], ['argon', 39.95, 5 / 3]];
  let k = 0, T0 = 293;
  const row = add(ctl, 'div', 'ctl');
  choice(row, gases.map(g => g[0]), i => { k = i; draw(); });
  slider(ctl, 'temperature (K)', 100, 600, 1, T0, v => v.toFixed(0) + ' K', v => { T0 = v; draw(); });
  const cs = (T1, mu, gam) => Math.sqrt(gam * 1.380649e-23 * T1 / (mu * 1.66054e-27));
  const draw = () => {
    const [, mu, gam] = gases[k];
    const top = Math.ceil(cs(600, mu, gam) * 1.1 / 100) * 100;
    const p = Plot({ x0: 62, y0: 14, w: 480, h: 190, xr: [100, 600], yr: [0, top], xticks: [100, 200, 300, 400, 500, 600], yticks: range(0, top, 4).map(Math.round), xlabel: 'temperature (K)', ylabel: 'sound speed (m/s)' });
    let s = p.frame() + p.curve(range(100, 600, 100).map(x => [x, cs(x, mu, gam)]), 's-acc thick') + p.curve(range(100, 600, 100).map(x => [x, cs(x, mu, 1)]), 's-amb thick dash');
    s += C(p.X(T0), p.Y(cs(T0, mu, gam)), 5, 'f-pen') + C(p.X(T0), p.Y(cs(T0, mu, 1)), 5, 'f-pen');
    s += T(p.X(120), p.Y(top * 0.93), 'adiabatic (Laplace)', 'ta tb', 'start') + T(p.X(120), p.Y(top * 0.83), 'isothermal (Newton)', 'ta2 tb', 'start');
    view.innerHTML = S(560, 250, s, 'Adiabatic and isothermal sound speeds against temperature');
    out([['adiabatic c<sub>s</sub>', cs(T0, mu, gam).toFixed(0) + ' m/s'], ['isothermal', cs(T0, mu, 1).toFixed(0) + ' m/s'], ['γ used', gam.toFixed(2)], ['μ<sub>m</sub>', String(mu)]]);
  };
  draw();
};

W.machcone = root => {
  const ctl = add(root, 'div', 'ctl'), view = add(root, 'div'), out = readout(root);
  let ma = 1.8, t = 0;
  slider(ctl, 'Mach number', 0, 4, 0.05, ma, v => v.toFixed(2), v => { ma = v; draw(); });
  const draw = () => {
    const c = 42, period = 0.55, sx = 420, sy = 140;
    // wavefronts emitted every period; the source is held at a fixed screen position
    let s = '';
    const phase = t % period;
    for (let i = 0; i < 14; i++) {
      const age = phase + i * period, cx = sx - ma * c * age, r = c * age;
      if (r > 1) s += C(cx, sy, r, i % 2 ? 's-accfaint' : 's-acc', 'clip-path="url(#mcl)"');
    }
    if (ma > 1) {
      const a = Math.asin(1 / ma), len = 420;
      s += L(sx, sy, sx - len * Math.cos(a), sy - len * Math.sin(a), 's-pen thick', 'clip-path="url(#mcl)"') + L(sx, sy, sx - len * Math.cos(a), sy + len * Math.sin(a), 's-pen thick', 'clip-path="url(#mcl)"');
    }
    s += C(sx, sy, 6, 'f-amb') + A(sx + 12, sy, sx + 12 + 18 + ma * 16, sy, 'amb', 'thick');
    const regime = ma === 0 ? 'at rest' : ma < 0.95 ? 'subsonic' : ma <= 1.05 ? 'transonic' : ma <= 3 ? 'supersonic' : 'highly supersonic';
    view.innerHTML = S(560, 280, `<defs><clipPath id="mcl"><rect x="0" y="0" width="560" height="280"/></clipPath></defs>` + R(0, 0, 560, 280, 's-axis', 4) + s + T(12, 22, regime, 'tb', 'start'), 'Sound wavefronts from a moving source');
    out([['regime', regime], ['Mach angle sin⁻¹(1/Ma)', ma > 1 ? (Math.asin(1 / ma) * 180 / PI).toFixed(1) + '°' : 'no cone'], ['density change ~ Ma²', ma < 0.5 ? (ma * ma).toFixed(3) : 'not small']]);
  };
  animate(root, ctl, dt => { t += dt; draw(); });
  t = 6; draw();
};

/* ---------- part 5: pipe flow ---------- */
W.poiseuille = root => {
  const ctl = add(root, 'div', 'ctl'), view = add(root, 'div'), out = readout(root);
  const fluids = [['water', 1.0e-3, 998], ['air', 1.82e-5, 1.2], ['glycerine', 1.41, 1260]];
  let k = 0, Rmm = 2, G = 100;
  const row = add(ctl, 'div', 'ctl');
  choice(row, fluids.map(f => f[0]), i => { k = i; draw(); });
  slider(ctl, 'radius R (mm)', 0.5, 10, 0.1, Rmm, v => v.toFixed(1), v => { Rmm = v; draw(); });
  slider(ctl, 'pressure gradient (Pa/m)', 10, 2000, 10, G, v => v.toFixed(0), v => { G = v; draw(); });
  const draw = () => {
    const [, mu, rho] = fluids[k], R0 = Rmm / 1000;
    const umax = G * R0 * R0 / (4 * mu), um = umax / 2, Q = PI * rho * R0 ** 4 * G / (8 * mu), Re = rho * um * 2 * R0 / mu;
    const half = 8 * Rmm + 14, mid = 105;
    let s = L(40, mid - half, 540, mid - half, 's-ink thick') + L(40, mid + half, 540, mid + half, 's-ink thick') + L(40, mid, 540, mid, 's-mut dash') + L(110, mid - half, 110, mid + half, 's-mut');
    const turbulent = Re > 2300;
    for (let i = -4; i <= 4; i++) { const f = i / 5, y = mid + f * half, len = 300 * (1 - f * f); s += A(110, y, 110 + len, y, turbulent ? 'mut' : 'acc', '', 7); }
    s += poly(range(-1, 1, 60).map(f => [110 + 300 * (1 - f * f), mid + f * half]), turbulent ? 's-mut dash' : 's-acc thick');
    if (turbulent) s += T(330, 18, 'Re > 2300: flow is likely turbulent, so this profile does not apply', 'tp tb');
    s += T(420, mid - 6, 'u_{max}', 'small', 'start');
    view.innerHTML = S(560, 215, s, 'Velocity profile in a pipe');
    out([['maximum speed', sci(umax) + ' m/s'], ['mean speed', sci(um) + ' m/s'], ['mass flow rate', sci(Q * 1000) + ' g/s'], ['wall shear stress', sci(G * R0 / 2) + ' Pa'], ['Reynolds number (diameter)', sci(Re)]]);
  };
  draw();
};

/* ---------- part 5: flow lines ---------- */
W.flowlines = root => {
  const ctl = add(root, 'div', 'ctl'), view = add(root, 'div'), out = readout(root);
  let amp = 0.8, w = 1.6, t = 5;
  slider(ctl, 'swing of the wind', 0, 1.5, 0.05, amp, v => v.toFixed(2), v => { amp = v; draw(); });
  slider(ctl, 'swing frequency', 0.4, 3, 0.1, w, v => v.toFixed(1), v => { w = v; draw(); });
  const ts = slider(ctl, 'time t', 0, 10, 0.05, t, v => v.toFixed(2), v => { t = v; draw(); });
  // uniform wind u = (1, amp cos(w t)): all curves are exact
  const pos = (tau, now) => [now - tau, amp / w * (Math.sin(w * now) - Math.sin(w * tau))];
  const draw = () => {
    const X = x => 40 + x * 50, Y = y => 125 - y * 50;
    let s = L(40, 125, 540, 125, 's-grid') + C(40, 125, 7, 'f-ink') + T(40, 150, 'source', 'tm small');
    const v = amp * Math.cos(w * t);
    for (let i = 1; i <= 9; i += 2) for (const y of [-1.6, 1.6]) s += A(X(i), Y(y), X(i) + 26, Y(y) - 26 * v, 'mut', '', 6);
    const clip = pts => pts.filter(p => p[0] <= 540 && p[1] >= 10 && p[1] <= 240);
    const reach = Math.min(10, 1.7 / Math.max(Math.abs(v), 1e-9));
    s += L(X(0), Y(0), X(reach), Y(v * reach), 's-pen');
    if (t > 0.05) {
      s += poly(clip(range(0, t, 300).map(tau => { const p = pos(tau, t); return [X(p[0]), Y(p[1])]; })), 's-acc thick');
      s += poly(clip(range(0, t, 300).map(now => { const p = pos(0, now); return [X(p[0]), Y(p[1])]; })), 's-amb thick dash');
      const e = pos(0, t);
      if (X(e[0]) <= 540) s += C(X(e[0]), Y(e[1]), 6, 'f-amb');
    }
    s += T(540, 22, 'streakline', 'ta tb', 'end') + T(450, 22, 'pathline', 'ta2 tb', 'end') + T(375, 22, 'streamline', 'tp tb', 'end');
    view.innerHTML = S(560, 250, s, 'Streamline, pathline and streakline in a swinging wind');
    out([['wind now (u, v)', `(1.00, ${v.toFixed(2)})`], ['the three curves', amp === 0 ? 'coincide (steady flow)' : 'differ (unsteady flow)']]);
  };
  animate(root, ctl, dt => { t += dt; if (t > 10) t = 0; ts.set(t.toFixed(2)); draw(); });
  draw();
};

/* ---------- part 6: turbulence ---------- */
W.numbers = root => {
  const ctl = add(root, 'div', 'ctl'), out = readout(root), note = add(root, 'p', 'small');
  // name, log10 U, log10 L, fluid
  const cases = [['swimming bacterium', -4.5, -5.7, 1], ['blood in aorta', -0.5, -1.7, 2], ['water in a tap pipe', 0, -1.8, 1], ['car on a motorway', 1.5, 0.5, 0], ['airliner cruising', 2.4, 0.8, 0]];
  const fl = [['air', 1.5e-5, 340, 0.71], ['water', 1.0e-6, 1480, 7], ['blood', 3.3e-6, 1540, 25]];
  let U = 0, Ld = -1.8, f = 1;
  const row = add(ctl, 'div', 'ctl');
  const ch = choice(row, cases.map(c => c[0]), i => { [, U, Ld, f] = cases[i]; su.set(U); sl.set(Ld); fc.pick(f); draw(); }, 2);
  const row2 = add(ctl, 'div', 'ctl');
  const fbtn = fl.map((x, i) => { const b = add(row2, 'button', i === f ? 'on' : '', x[0]); b.type = 'button'; b.onclick = () => { f = i; ch.clear(); fc.pick(i); draw(); }; return b; });
  const fc = { pick(i) { fbtn.forEach((b, j) => b.classList.toggle('on', j === i)); } };
  const su = slider(ctl, 'speed U', -6, 3, 0.1, U, v => sci(10 ** v, 1) + ' m/s', v => { U = v; ch.clear(); draw(); });
  const sl = slider(ctl, 'length L', -6, 3, 0.1, Ld, v => sci(10 ** v, 1) + ' m', v => { Ld = v; ch.clear(); draw(); });
  const draw = () => {
    const u = 10 ** U, l = 10 ** Ld, [, nu, c, pr] = fl[f];
    const re = u * l / nu, ma = u / c, fr = u / Math.sqrt(9.81 * l);
    out([['Reynolds UL/ν', sci(re)], ['Mach U/c<sub>s</sub>', sci(ma)], ['Froude U/√(gL)', sci(fr)], ['Prandtl ν/α', String(pr)]]);
    note.innerHTML = (re < 1 ? 'Viscosity dominates: creeping flow.' : re < 2000 ? 'Moderate Reynolds number: laminar flow is expected.' : 'Large Reynolds number: turbulence is likely and viscosity matters only in thin layers and at small scales.') + ' ' + (ma < 0.3 ? 'The flow can be treated as incompressible.' : 'Compressibility matters.');
  };
  draw();
};

W.dye = root => {
  const ctl = add(root, 'div', 'ctl'), view = add(root, 'div'), out = readout(root);
  let lre = 3, t = 0;
  slider(ctl, 'Reynolds number', 2.7, 4.3, 0.01, lre, v => Math.round(10 ** v).toLocaleString('en-GB'), v => { lre = v; draw(); });
  const parts = Array.from({ length: 220 }, (_, i) => ({ x: i * 480 / 220, y: 0, s: i }));
  const noise = (x, tt, s) => Math.sin(x / 23 - 3.1 * tt + 1.7) * 0.5 + Math.sin(x / 11 - 6.3 * tt + s % 7) * 0.3 + Math.sin(x / 47 - 1.7 * tt + s % 3) * 0.6;
  const draw = () => {
    const Re = 10 ** lre, state = Re < 2000 ? 'laminar' : Re < 2300 ? 'wavy' : 'turbulent';
    let s = R(40, 30, 480, 100, 'f-accsoft') + L(40, 30, 520, 30, 's-ink thick') + L(40, 130, 520, 130, 's-ink thick');
    for (const p of parts) {
      const grow = Math.max(0, p.x - 70) / 410;
      let y = 80, x = 40 + p.x;
      if (state === 'wavy') y += 14 * grow * Math.sin(p.x / 21 - 4 * t);
      if (state === 'turbulent') {
        const strength = Math.min(1, 0.45 + (Re - 2300) / 5000);
        y += 44 * strength * Math.min(1, grow * 2.4) * Math.max(-1.05, Math.min(1.05, noise(p.x, t, p.s) * 0.8 + Math.sin(p.s * 12.9898) * 0.45 * grow));
      }
      s += C(x, Math.max(35, Math.min(125, y)), 2.6, 'f-pen');
    }
    s += A(240, 15, 320, 15, 'mut') + T(330, 19, 'flow', 'tm', 'start') + T(280, 152, 'schematic dye streak: ' + state, 'tb');
    view.innerHTML = S(560, 162, s, 'Dye streak in a pipe: ' + state);
    out([['behaviour', state], ['regime in the notes', Re < 2000 ? 'Re < 2000' : Re < 2300 ? '2000 – 2300' : Re < 4000 ? 'Re ≳ 2300 (quiet inflow may delay it)' : 'Re ≳ 4000']]);
  };
  animate(root, ctl, dt => { t += dt; draw(); });
  draw();
};

W.decomposition = root => {
  const ctl = add(root, 'div', 'ctl'), pair = add(root, 'div'), out = readout(root);
  const N = 600, r = (() => { let s = 77; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
  let a = 0, b = 0;
  const g = () => Math.sqrt(-2 * Math.log(r())) * Math.cos(TAU * r());
  const slow = i => 4 + 1.5 * Math.sin(TAU * i / N);
  const u = Array.from({ length: N }, (_, i) => { a = 0.9 * a + 0.436 * g(); b = 0.4 * b + 0.917 * g(); return slow(i) + 0.55 * a + 0.3 * b; });
  let win = 81;
  slider(ctl, 'averaging window (samples)', 1, 601, 10, win, v => String(v), v => { win = v; draw(); });
  const draw = () => {
    const half = Math.floor(win / 2);
    // periodic running average
    const mean = u.map((_, i) => { let s = 0; for (let k = -half; k <= half; k++) s += u[((i + k) % N + N) % N]; return s / (2 * half + 1); });
    const fl = u.map((v, i) => v - mean[i]);
    const p = Plot({ x0: 46, y0: 12, w: 500, h: 150, xr: [0, N - 1], yr: [0, 8], yticks: [0, 4, 8], ylabel: 'φ' });
    const q = Plot({ x0: 46, y0: 180, w: 500, h: 80, xr: [0, N - 1], yr: [-3, 3], yticks: [-2, 0, 2], ylabel: 'φ′', xlabel: 'time' });
    let s = p.frame() + p.curve(u.map((v, i) => [i, v]), 's-accfaint') + p.curve(mean.map((v, i) => [i, v]), 's-pen thick') + p.curve(range(0, N - 1, 100).map(i => [i, slow(i)]), 's-mut dash');
    s += q.frame() + q.curve(fl.map((v, i) => [i, v]), 's-acc');
    pair.innerHTML = S(560, 305, s, 'Signal, running mean and fluctuation');
    const m = fl.reduce((x, y) => x + y, 0) / N, rms = Math.sqrt(fl.reduce((x, y) => x + y * y, 0) / N);
    const err = Math.sqrt(mean.reduce((x, v, i) => x + (v - slow(i)) ** 2, 0) / N);
    out([['average of φ′', (Math.abs(m) < 5e-3 ? 0 : m).toFixed(2)], ['rms of φ′', rms.toFixed(2)], ['mean’s error from the true trend', err.toFixed(2)]]);
  };
  draw();
};

W.cascade = root => {
  const ctl = add(root, 'div', 'ctl'), view = add(root, 'div'), out = readout(root);
  const cases = [['stirred cup', -1, -1.3, -6], ['wind tunnel', 1, -1, -4.82], ['atmosphere', 0.5, 2.5, -4.82]];
  let U = -1, Ld = -1.3, nu = -6;
  const row = add(ctl, 'div', 'ctl');
  const ch = choice(row, cases.map(c => c[0]), i => { [, U, Ld, nu] = cases[i]; su.set(U); sl.set(Ld); sn.set(nu); draw(); });
  const su = slider(ctl, 'large-eddy speed U', -2, 2, 0.1, U, v => sci(10 ** v, 1) + ' m/s', v => { U = v; ch.clear(); draw(); });
  const sl = slider(ctl, 'large-eddy size L', -2, 3, 0.1, Ld, v => sci(10 ** v, 1) + ' m', v => { Ld = v; ch.clear(); draw(); });
  const sn = slider(ctl, 'viscosity ν', -6, -3, 0.02, nu, v => sci(10 ** v, 1) + ' m²/s', v => { nu = v; ch.clear(); draw(); });
  const draw = () => {
    const u = 10 ** U, l = 10 ** Ld, v = 10 ** nu, eps = u ** 3 / l, eta = (v ** 3 / eps) ** 0.25, Re = u * l / v;
    // model spectrum in units of the large-eddy wavenumber
    const ratio = l / eta;
    const E0 = k => (k ** 4 / (1 + k * k) ** 2) * (1 + k * k) ** (-5 / 6) * Math.exp(-5.2 * ((k / ratio) ** 4 + 1.6e-4) ** 0.25 + 5.2 * 1.6e-4 ** 0.25);
    const p = Plot({ x0: 52, y0: 14, w: 500, h: 200, xr: [0.1, 1e7], yr: [1e-12, 10], xlog: true, ylog: true, xticks: [[0.1, '0.1'], [10, '10'], [1e3, '10³'], [1e5, '10⁵'], [1e7, '10⁷']], yticks: [[1e-12, '10⁻¹²'], [1e-8, '10⁻⁸'], [1e-4, '10⁻⁴'], [1, '1']], xlabel: 'wavenumber × L', ylabel: 'E(k), relative' });
    let s = p.frame() + p.curve(range(-1, 7, 400).map(e => [10 ** e, E0(10 ** e)]), 's-ink thick');
    if (ratio > 10) s += L(p.X(1), p.y0, p.X(1), p.y0 + p.h, 's-acc dash') + L(p.X(Math.min(ratio, 9e6)), p.y0, p.X(Math.min(ratio, 9e6)), p.y0 + p.h, 's-pen dash') + T(p.X(1) + 4, p.y0 + 14, '1/L', 'ta small', 'start') + T(p.X(Math.min(ratio, 9e6)) - 4, p.y0 + 14, '1/η', 'tp small', 'end');
    view.innerHTML = S(570, 262, s, 'Energy spectrum showing the range between large and Kolmogorov scales');
    const len = x => x >= 1e-2 ? sci(x) + ' m' : x >= 1e-3 ? sci(x * 1000) + ' mm' : sci(x * 1e6) + ' µm';
    out([['Re = UL/ν', sci(Re)], ['dissipation ε ~ U³/L', sci(eps) + ' m²/s³'], ['Kolmogorov length η', len(eta)], ['Kolmogorov time', sci(Math.sqrt(v / eps)) + ' s'], ['L/η ~ Re^¾', sci(ratio)], ['3D DNS grid ~ (L/η)³', sci(ratio ** 3)]]);
  };
  draw();
};
