// Part 6: turbulence
const { T, L, C, E, R, P, A, QA, poly, svg, Plot, range, rng, gauss } = require('./lib.js');
const PI = Math.PI;
const box = (x, y, w, h, lines, cls = 'f-mutsoft s-mut') => {
  let s = R(x, y, w, h, cls, 8);
  lines.forEach((l, i) => { s += T(x + w / 2, y + h / 2 + 4 + (i - (lines.length - 1) / 2) * 17, l[0], l[1] || ''); });
  return s;
};
const hatch = (x, y, w, up) => { let s = L(x, y, x + w, y, 's-ink thick'); for (let i = 0; i < w; i += 14) s += L(x + i, y + (up ? -9 : 9), x + i + 9, y, 's-mut'); return s; };
// spiral eddy
const eddy = (cx, cy, r, dir, cls) => poly(range(0, 3.6 * PI, 70).map(t => { const q = r * (0.15 + 0.85 * t / (3.6 * PI)); return [cx + q * Math.cos(dir * t), cy + q * Math.sin(dir * t)]; }), cls);
// correlated random signal
function signal(n, seed) {
  const r = rng(seed);
  let a = 0, b = 0;
  return Array.from({ length: n }, () => { a = 0.9 * a + 0.436 * gauss(r); b = 0.35 * b + 0.937 * gauss(r); return 0.85 * a + 0.35 * b; });
}

module.exports = {
  numbers() {
    let s = box(235, 100, 170, 56, [['advection', 'tb'], ['ρ**u**·∇**u**']], 'f-accsoft s-acc thick');
    const item = (x, y, title, term, num) => box(x, y, 190, 56, [[title, 'tb'], [term + '  →  ' + num, 'ta2']], 'f-ambsoft s-amb');
    s += item(15, 14, 'unsteadiness', 'ρ∂_{t}**u**', 'St') + item(435, 14, 'gravity', 'ρ**g**', '1/Fr^{2}');
    s += item(15, 186, 'pressure', '∇*p*', '1/(γMa^{2})') + item(435, 186, 'viscosity', '∇·**τ**', '1/Re');
    s += L(205, 56, 235, 104, 's-mut') + L(435, 56, 405, 104, 's-mut') + L(205, 200, 235, 154, 's-mut') + L(435, 200, 405, 154, 's-mut');
    s += T(320, 262, 'each number is the size of a term compared with advection', 'tm');
    return svg(640, 272, s, 'Strouhal, Froude, Mach and Reynolds numbers weigh terms against advection');
  },
  reynoldsexp() {
    let s = '';
    const pipe = (y, kind, title, re) => {
      s += R(110, y, 440, 52, 'f-accsoft', 3) + L(110, y, 550, y, 's-ink') + L(110, y + 52, 550, y + 52, 's-ink');
      const mid = y + 26;
      if (kind === 0) s += L(110, mid, 550, mid, 's-pen thick');
      if (kind === 1) s += poly(range(110, 550, 200).map(x => [x, mid + 11 * Math.min(1, (x - 110) / 260) * Math.sin((x - 110) / 19)]), 's-pen thick');
      if (kind === 2) {
        const r = rng(9);
        s += L(110, mid, 190, mid, 's-pen thick');
        for (let i = 0; i < 420; i++) { const x = 190 + r() * 355, spread = Math.min(23, (x - 188) * 0.2); s += C(x, mid + (r() * 2 - 1) * spread, 2.2, 'f-pen', 'opacity="0.6"'); }
        for (const [x, d] of [[280, 1], [360, -1], [440, 1], [510, -1]]) s += eddy(x, mid, 18, d, 's-pen');
      }
      s += T(100, mid - 3, title, 'tb', 'end') + T(100, mid + 15, re, 'tm small', 'end');
    };
    pipe(30, 0, 'laminar', 'Re < 2000');
    pipe(105, 1, 'wavy', '2000–2300');
    pipe(180, 2, 'turbulent', 'Re ≳ 2300');
    s += A(300, 14, 370, 14, 'mut') + T(380, 18, 'water', 'tm', 'start') + T(130, 20, 'dye needle', 'tp small', 'start');
    return svg(570, 245, s, 'Dye streak in pipe flow: laminar, wavy and turbulent');
  },
  vortices() {
    let s = R(30, 150, 570, 100, 'f-accsoft', 4) + L(30, 150, 600, 150, 's-acc');
    s += P('M120 30 C220 34 255 80 262 150', 's-acc xthick') + P('M120 30 C220 34 255 80 262 150', 's-ink');
    s += R(70, 16, 52, 28, 'f-mutsoft s-ink');
    const r = rng(21);
    s += eddy(215, 190, 38, -1, 's-acc thick') + eddy(310, 188, 40, 1, 's-acc thick') + eddy(395, 205, 28, -1, 's-acc') + eddy(155, 215, 24, 1, 's-acc');
    s += eddy(460, 185, 20, 1, 's-acc') + eddy(262, 232, 15, -1, 's-acc') + eddy(358, 168, 14, -1, 's-acc') + eddy(505, 215, 13, -1, 's-acc');
    for (let i = 0; i < 40; i++) s += eddy(150 + r() * 400, 160 + r() * 80, 4 + r() * 4, r() > 0.5 ? 1 : -1, 's-accfaint');
    s += T(355, 60, 'a jet plunging into still water', 'tb', 'start') + T(355, 84, 'large eddies shed smaller ones', 'tm', 'start') + T(355, 104, 'which shed smaller ones still', 'tm', 'start');
    return svg(620, 258, s, 'A water jet creating eddies of many sizes in a pool');
  },
  boundarylayer() {
    let s = hatch(30, 200, 590, false);
    const edge = x => x < 220 ? 200 - 3.6 * Math.sqrt(x - 30) : x < 330 ? 200 - 3.6 * Math.sqrt(190) - (x - 220) * 0.45 : 100.9 - (x - 330) * 0.17 + 4 * Math.sin(x / 13);
    s += poly(range(30, 620, 240).map(x => [x, edge(x)]), 's-amb thick');
    s += poly([[330, 200], [620, 200], [620, 189], [330, 189]], 'f-pensoft', true) + poly([[330, 189], [620, 189], [620, 172], [330, 172]], 'f-ambsoft', true);
    for (let i = 1; i <= 4; i++) s += A(36, 200 - i * 36, 76, 200 - i * 36, 'acc');
    for (const y of [188, 174, 160]) s += A(110, y, 110 + 62 - (y - 160) * 1.5, y, 'acc', '', 6);
    s += eddy(370, 142, 22, 1, 's-acc') + eddy(430, 128, 30, 1, 's-acc') + eddy(505, 140, 24, 1, 's-acc') + eddy(570, 118, 30, 1, 's-acc') + eddy(468, 162, 9, -1, 's-acc') + eddy(405, 164, 8, 1, 's-acc');
    s += L(220, 40, 220, 200, 's-mut dash') + L(330, 40, 330, 200, 's-mut dash');
    s += T(125, 30, 'laminar', 'tb') + T(275, 30, 'transition', 'tb') + T(475, 30, 'turbulent', 'tb');
    s += T(628, 197, 'viscous sublayer', 'tp small', 'start') + T(628, 182, 'buffer layer', 'ta2 small', 'start') + T(628, 130, 'turbulent region', 'ta small', 'start');
    s += T(56, 22, 'free stream', 'ta small');
    // dye trace
    s += L(30, 240, 330, 240, 's-pen thick') + poly(range(330, 620, 200).map(x => [x, 240 + Math.min(14, (x - 330) / 12) * (Math.sin(x / 9) * 0.7 + Math.sin(x / 4.1) * 0.35)]), 's-pen thick');
    s += T(125, 262, 'dye follows a streamline', 'tm small') + T(475, 266, 'eddy velocities *u*′, *v*′ scatter the dye', 'tp small');
    return svg(740, 275, s, 'Boundary layer developing from laminar through transition to turbulent flow');
  },
  signal() {
    const n = 420, u = signal(n, 3);
    const p = Plot({ x0: 52, y0: 20, w: 400, h: 200, xr: [0, n], yr: [-3.5, 3.5], xlabel: 'time', ylabel: 'velocity − mean', yticks: [[-2, '−2σ'], [0, '0'], [2, '+2σ']] });
    let s = p.frame();
    s += p.curve(u.map((v, i) => [i, v]), 's-acc') + p.curve([[0, 0], [n, 0]], 's-pen dash');
    const long = signal(20000, 4), bins = Array(21).fill(0);
    const mean = long.reduce((a, b) => a + b) / long.length, sd = Math.sqrt(long.reduce((a, b) => a + (b - mean) ** 2, 0) / long.length);
    const Y = z => p.Y(z);
    for (const v of long) { const z = (v - mean) / sd; const k = Math.floor((z + 3.5) / (7 / 21)); if (k >= 0 && k < 21) bins[k]++; }
    const mx = Math.max(...bins);
    bins.forEach((c, k) => { const lo = -3.5 + k / 3; s += R(470, Y(lo + 1 / 3), 130 * c / mx, Y(lo) - Y(lo + 1 / 3) - 1, 'f-accsoft s-acc'); });
    s += poly(range(-3.5, 3.5, 80).map(z => [470 + 130 * Math.exp(-z * z / 2), Y(z)]), 's-pen thick');
    s += T(535, 240, 'how often (PDF)') + T(565, 55, 'Gaussian', 'tp small');
    return svg(620, 262, s, 'Fluctuating velocity signal and its nearly Gaussian distribution (simulated)');
  },
  stretching() {
    let s = '';
    s += R(70, 70, 100, 90, 'f-accsoft', 0) + E(120, 70, 50, 14, 'f-accsoft s-acc thick') + E(120, 160, 50, 14, 's-acc thick') + L(70, 70, 70, 160, 's-acc thick') + L(170, 70, 170, 160, 's-acc thick');
    s += QA(75, 108, 120, 136, 165, 108, 'ink') + T(120, 200, 'slow, fat vortex tube');
    s += A(225, 115, 305, 115, 'mut') + T(265, 104, 'stretch', 'tm');
    s += R(375, 35, 44, 165, 'f-accsoft') + E(397, 35, 22, 7, 'f-accsoft s-acc thick') + E(397, 200, 22, 7, 's-acc thick') + L(375, 35, 375, 200, 's-acc thick') + L(419, 35, 419, 200, 's-acc thick');
    for (const y of [75, 110, 145]) s += QA(377, y, 397, y + 18, 417, y, 'ink');
    s += A(397, 28, 397, 4, 'pen', 'thick') + A(397, 207, 397, 231, 'pen', 'thick');
    s += T(440, 95, 'thinner: smaller scale', 'tb', 'start') + T(440, 119, 'faster: spin ∝ length', 'tb', 'start') + T(440, 148, 'only possible in 3D', 'tm', 'start') + T(120, 220, '', '');
    return svg(620, 240, s, 'Stretching a vortex tube makes it thinner and faster');
  },
  decomposition() {
    const n = 400, u = signal(n, 8);
    const mean = x => 4 + 1.4 * Math.sin(x / 90);
    const p = Plot({ x0: 52, y0: 18, w: 520, h: 200, xr: [0, n], yr: [0, 8], xlabel: 'time *t*', ylabel: 'φ' });
    let s = p.frame();
    s += p.curve(u.map((v, i) => [i, mean(i) + 0.65 * v]), 's-acc') + p.curve(range(0, n, 100).map(x => [x, mean(x)]), 's-pen thick');
    const i = 265, top = mean(i) + 0.65 * u[i];
    s += L(p.X(i), p.Y(mean(i)), p.X(i), p.Y(top), 's-ink thick') + C(p.X(i), p.Y(top), 4, 'f-ink');
    s += T(p.X(i), p.Y(7.2), 'fluctuation φ′ = the gap', 'tb') + L(p.X(i), p.Y(6.85), p.X(i), p.Y(top) - 6, 's-mut dash');
    s += T(p.X(40), p.Y(7.2), 'φ(*t*)', 'ta tb') + T(p.X(60), p.Y(1.6), 'mean value (may drift)', 'tp tb');
    return svg(590, 260, s, 'A signal split into a slowly varying mean and a fluctuation');
  },
  closurert() {
    let s = box(20, 30, 170, 70, [['Navier–Stokes', 'tb'], ['4 unknowns'], ['4 equations']], 'f-accsoft s-acc');
    s += A(195, 65, 275, 65, 'mut', 'thick') + T(235, 52, 'average', 'tm');
    s += box(280, 30, 170, 70, [['RANS', 'tb'], ['4 mean unknowns'], ['+ 6 stresses']], 'f-ambsoft s-amb');
    s += box(465, 30, 160, 70, [['still only', 'tb tp'], ['4 equations', 'tp']], 'f-pensoft s-pen');
    s += A(365, 104, 365, 140, 'amb', 'thick');
    s += box(200, 145, 330, 54, [['equation for *u*′_{i}*u*′_{j} ?', 'tb'], ['contains *u*′_{i}*u*′_{j}*u*′_{k} : a new unknown', '']], 'f-mutsoft s-mut');
    s += T(320, 228, 'the hierarchy never closes: a model must be supplied', 'tm');
    return svg(640, 240, s, 'Averaging the equations creates more unknowns than equations');
  },
  mixing() {
    let s = hatch(40, 220, 330, false);
    const U = y => 40 + 220 * Math.pow((220 - y) / 190, 0.45);
    s += L(70, 20, 70, 220, 's-mut') + poly(range(30, 220, 60).map(y => [70 + U(y) - 40, y]), 's-acc thick');
    const y1 = 165, y2 = 85;
    s += C(150, y1, 13, 'f-ambsoft s-amb thick') + C(170, y2, 13, 's-amb dash') + QA(150, y1 - 15, 130, 115, 160, y2 + 8, 'amb');
    s += L(70, y1, 330, y1, 's-grid') + L(70, y2, 330, y2, 's-grid');
    s += A(345, y1, 345, y2, 'ink') + A(345, y2, 345, y1, 'ink') + T(358, 128, 'ℓ_{m}', 'tb big', 'start');
    s += T(180, 24, 'mean profile *ū*(*y*)', 'ta tb') + T(400, 85, 'arrives slower than its new surroundings', '', 'start') + T(400, 105, 'deficit δ*u* ≈ ℓ_{m} |∂*ū*/∂*y*|', 'tb', 'start') + T(400, 170, 'starts here', 'tm', 'start');
    s += T(205, 245, 'wall', 'tm');
    return svg(660, 255, s, 'A fluid parcel carried across a shear layer over one mixing length');
  },
  ladder() {
    const p = Plot({ x0: 50, y0: 12, w: 540, h: 100, xr: [0, 10], yr: [0, 5] });
    let s = L(50, 112, 590, 112, 's-axis') + L(50, 12, 50, 112, 's-axis');
    const spec = x => x < 1.5 ? 2 + 1.5 * x : x < 7.5 ? 4.25 - 0.45 * (x - 1.5) : 1.55 - 0.7 * (x - 7.5);
    s += p.curve(range(0.2, 9.6, 100).map(x => [x, Math.max(0.1, spec(x))]), 's-ink thick');
    s += T(70, 128, 'large eddies *L*', 'tm small', 'start') + T(570, 128, 'small eddies η', 'tm small', 'end') + T(42, 30, '*E*', 'tm', 'end');
    const bar = (y, name, resolved) => {
      s += R(50, y, 540 * resolved, 24, 'f-accsoft s-acc', 3) + R(50 + 540 * resolved, y, 540 * (1 - resolved), 24, 'f-ambsoft s-amb dash', 3);
      s += T(42, y + 17, name, 'tb', 'end');
      if (resolved > 0.2) s += T(50 + 270 * resolved, y + 17, 'computed', 'ta small');
      if (resolved < 0.8) s += T(50 + 540 * resolved + 270 * (1 - resolved), y + 17, 'modelled', 'ta2 small');
    };
    bar(142, 'DNS', 1); bar(174, 'LES', 0.55); bar(206, 'RANS', 0.04);
    s += T(320, 252, 'cost falls from DNS to RANS, and so does the detail', 'tm');
    return svg(610, 262, s, 'Which scales are computed and which are modelled in DNS, LES and RANS');
  },
  cascade() {
    let s = '';
    const level = (y, n, r, cls) => { for (let i = 0; i < n; i++) s += eddy(170 + (i + 0.5) * 300 / n, y, r, i % 2 ? -1 : 1, cls); };
    level(48, 1, 36, 's-acc thick'); level(118, 2, 28, 's-acc thick'); level(178, 4, 19, 's-acc'); level(222, 8, 11, 's-acc');
    s += A(150, 45, 150, 232, 'amb', 'thick') + T(138, 135, 'energy flux ε', 'ta2 tb', 'middle', 'transform="rotate(-90 138 135)"');
    s += T(20, 48, 'stirring in', 'tb', 'start') + T(20, 66, 'size *L*', 'tm', 'start');
    s += T(490, 48, 'injection', 'tb', 'start') + T(490, 140, 'inertial range', 'tb', 'start') + T(490, 158, 'handed down', 'tm', 'start') + T(490, 226, 'dissipation', 'tb tp', 'start') + T(490, 244, 'size η → heat', 'tp', 'start');
    return svg(600, 252, s, 'Energy passes from large eddies to small ones and ends as heat');
  },
  spectrum() {
    const p = Plot({ x0: 56, y0: 20, w: 500, h: 250, xr: [0.1, 1e4], yr: [1e-6, 1e2], xlog: true, ylog: true, xlabel: 'wavenumber *k* (log)', ylabel: '*E*(*k*) (log)' });
    let s = p.frame();
    const E0 = k => { const kl = k / 1, ke = k / 1500; return 20 * Math.pow(kl / Math.sqrt(1 + kl * kl), 4) * Math.pow(1 + kl * kl, -5 / 6) * Math.exp(-1.6 * ke ** 1.6); };
    s += R(p.X(0.1), p.y0, p.X(4) - p.X(0.1), p.h, 'f-accsoft', 0, 'opacity="0.5"') + R(p.X(400), p.y0, p.X(1e4) - p.X(400), p.h, 'f-pensoft', 0, 'opacity="0.5"');
    s += p.curve(range(-1, 4, 240).map(e => [10 ** e, E0(10 ** e)]), 's-ink thick');
    s += p.curve([[8, 20 * 8 ** (-5 / 3) * 4], [200, 20 * 200 ** (-5 / 3) * 4]], 's-acc dash thick');
    s += T(p.X(60), p.Y(0.6), '*k*^{−5/3}', 'ta tb big', 'start');
    s += T(p.X(0.65), p.y0 + 18, 'production', 'ta tb') + T(p.X(40), p.y0 + 18, 'inertial subrange', 'tb') + T(p.X(2000), p.y0 + 18, 'dissipation', 'tp tb');
    s += T(p.X(1), p.Y(4e-6), '*k* ~ 1/*L*', 'tm') + T(p.X(300), p.Y(4e-6), '*k* ~ 1/η →', 'tm');
    return svg(580, 312, s, 'Kolmogorov energy spectrum with production, inertial and dissipation ranges');
  },
};
