// Part 1: continuum, notation and kinematics
const { T, L, C, E, R, P, A, QA, poly, svg, Plot, range, rng, gauss } = require('./lib.js');
const PI = Math.PI;

module.exports = {
  continuum() {
    const r = rng(11);
    let s = R(20, 30, 240, 190, 's-axis', 6);
    for (let i = 0; i < 260; i++) s += C(26 + r() * 228, 36 + r() * 178, 2.1, 'f-mut');
    s += R(105, 90, 70, 70, 'f-accsoft s-acc', 2, 'fill-opacity="0.55"');
    s += T(140, 20, 'molecules', 'tb') + T(140, 240, 'averaging box δ*V*', 'ta');
    s += T(140, 257, 'ℓ ≪ δ*V*^{1/3} ≪ *L*', 'ta small');
    const p = Plot({ x0: 340, y0: 30, w: 270, h: 190, xr: [1, 1e9], yr: [0, 2], xlog: true });
    s += R(340, 30, 270, 190, 's-axis');
    const pts = [];
    for (let i = 0; i <= 160; i++) {
      const x = 10 ** (i / 160 * 9);
      const noise = gauss(r) * 0.75 * Math.exp(-Math.log10(x) / 1.2);
      const drift = x > 1e7 ? 0.28 * (Math.log10(x) - 7) : 0;
      pts.push([x, Math.max(0.05, Math.min(1.95, 1 + noise + drift))]);
    }
    s += p.curve(pts, 's-acc');
    s += T(375, 22, 'noisy', 'tm small') + T(485, 22, 'smooth plateau', 'ta small tb') + T(590, 22, 'flow varies', 'tm small');
    s += T(475, 240, 'size of the averaging box (log) →') + T(325, 125, 'measured density', '', 'middle', 'transform="rotate(-90 325 125)"');
    return svg(630, 265, s, 'Density measured in an averaging box: noisy for tiny boxes, smooth for intermediate ones');
  },
  levicivita() {
    let s = '';
    const ring = (cx, col, cw, title) => {
      const R0 = 55, pos = a => [cx + R0 * Math.cos(a), 105 + R0 * Math.sin(a)];
      const angs = cw ? [-PI / 2, PI / 6, 5 * PI / 6] : [-PI / 2, 5 * PI / 6, PI / 6];
      const names = ['1', '3', '2'];
      const labels = cw ? ['1', '2', '3'] : ['1', '3', '2'];
      angs.forEach((a, i) => {
        const b = angs[(i + 1) % 3];
        let d = b - a; if (cw && d < 0) d += 2 * PI; if (!cw && d > 0) d -= 2 * PI;
        const a1 = a + d * 0.2, a2 = a + d * 0.8, mid = a + d * 0.5;
        const p1 = pos(a1), p2 = pos(a2), c = [cx + R0 * 1.25 * Math.cos(mid), 105 + R0 * 1.25 * Math.sin(mid)];
        s += QA(p1[0], p1[1], c[0], c[1], p2[0], p2[1], col);
      });
      angs.forEach((a, i) => { const p = pos(a); s += C(p[0], p[1], 15, 'f-mutsoft') + T(p[0], p[1] + 5, labels[i], 'tb big'); });
      s += T(cx, 195, title, col === 'acc' ? 'ta tb' : 'tp tb');
    };
    ring(110, 'acc', true, 'ε = +1 : 123, 231, 312');
    ring(340, 'pen', false, 'ε = −1 : 132, 321, 213');
    s += T(225, 220, 'any repeated index: ε = 0', 'tm');
    return svg(450, 232, s, 'Cyclic order of indices gives plus one, anticyclic gives minus one');
  },
  eulerlagrange() {
    let s = '';
    const river = (y0, title) => {
      s += R(20, y0, 600, 80, 'f-accsoft', 8);
      for (let i = 0; i < 5; i++) s += A(40 + i * 122, y0 + 20, 82 + i * 122, y0 + 20, 'mut');
      s += T(22, y0 - 8, title, 'tb', 'start');
    };
    river(30, 'Eulerian: the probe stays at *x*, different water arrives');
    s += L(300, 42, 300, 70, 's-pen thick') + C(300, 72, 8, 'f-pen') + T(315, 62, 'records *T*(*x*, *t*)', 'tp', 'start');
    for (const x of [90, 190, 390, 500]) s += C(x, 75, 7, 'f-mut');
    river(170, 'Lagrangian: the probe drifts with one parcel');
    [[90, 0.3, '*t*_{1}'], [260, 0.55, '*t*_{2}'], [440, 1, '*t*_{3}']].forEach(([x, o, lab]) => {
      s += `<g opacity="${o}">` + P(`M${x - 22} 212 h44 l-8 14 h-28 Z`, 'f-amb') + '</g>' + T(x, 244, lab, 'small');
    });
    s += A(118, 214, 228, 214, 'amb', 'dash') + A(290, 214, 408, 214, 'amb', 'dash') + T(560, 215, 'records *T*_{L}(*x*_{in}, *t*)', 'ta2 small');
    return svg(640, 262, s, 'A fixed probe and a drifting boat in a river');
  },
  materialderiv() {
    const p = Plot({ x0: 52, y0: 20, w: 450, h: 200, xr: [0, 10], yr: [0, 5], xlabel: 'position *x* downstream', ylabel: 'temperature *T*' });
    let s = p.frame();
    s += p.curve([[0, 1], [10, 4]], 's-acc thick');
    s += C(p.X(2), p.Y(1.6), 7, 'f-amb') + C(p.X(7), p.Y(3.1), 7, 'f-amb');
    s += A(p.X(2.3), p.Y(1.6) - 10, p.X(6.7), p.Y(3.1) - 10, 'amb');
    s += T(p.X(4.3), p.Y(3.1), 'parcel carried at speed *u*', 'ta2');
    s += L(p.X(2), p.Y(1.6), p.X(7), p.Y(1.6), 's-mut dash') + L(p.X(7), p.Y(1.6), p.X(7), p.Y(3.1), 's-mut dash');
    s += T(p.X(4.5), p.Y(1.6) + 18, '*u* d*t*', 'tm') + T(p.X(7) + 8, p.Y(2.3), 'd*T* = *u* ∂_{x}*T* d*t*', '', 'start');
    s += T(p.X(5), p.Y(4.6), 'the field is steady (∂_{t}*T* = 0), yet the parcel warms', 'tb');
    return svg(520, 265, s, 'Parcel moving through a steady temperature gradient');
  },
  strainsplit() {
    let s = '';
    const sq = (cx, title, formula, pts, extra) => {
      s += R(cx - 35, 55, 70, 70, 's-mut dash');
      s += poly(pts.map(([x, y]) => [cx + x, 90 - y]), 'f-accsoft s-acc thick', true, 'fill-opacity="0.6"');
      if (extra) s += extra(cx);
      s += T(cx, 20, title, 'tb') + T(cx, 170, formula, 'ta small');
    };
    sq(80, 'translation', '*u*_{i}', [[-17, -23], [53, -23], [53, 47], [-17, 47]], cx => A(cx - 28, 142, cx + 28, 142, 'ink'));
    sq(240, 'dilation', 'ε^{v}_{ij} = ⅓(∇·*u*)δ_{ij}', [[-48, -48], [48, -48], [48, 48], [-48, 48]], cx => A(cx + 37, 90, cx + 62, 90, 'ink') + A(cx - 37, 90, cx - 62, 90, 'ink'));
    sq(400, 'shear strain', 'ε^{s}_{ij}', [[-47, -47], [23, -23], [47, 47], [-23, 23]], cx => A(cx + 28, 62, cx + 55, 35, 'ink') + A(cx - 28, 118, cx - 55, 145, 'ink'));
    const c = Math.cos(0.45), n = Math.sin(0.45);
    sq(560, 'rotation', 'ω_{ij} = −ε_{ijk}*w*_{k}', [[-35, -35], [35, -35], [35, 35], [-35, 35]].map(([x, y]) => [x * c - y * n, x * n + y * c]), cx => QA(cx + 52, 80, cx + 55, 35, cx + 18, 36, 'ink'));
    return svg(640, 185, s, 'A square of fluid translating, dilating, shearing and rotating');
  },
  flowmap() {
    let s = '';
    s += R(40, 80, 90, 90, 'f-mutsoft s-mut', 2) + T(85, 130, 'd*V*_{0}', 'big') + T(85, 195, 'label space *q*', 'tb');
    s += poly([[360, 60], [500, 45], [540, 140], [400, 165]], 'f-accsoft s-acc thick', true);
    s += T(450, 107, 'd*V* = *J* d*V*_{0}', 'ta big') + T(450, 195, 'physical space *x* at time *t*', 'tb');
    s += QA(140, 100, 240, 40, 350, 80, 'ink') + T(245, 50, 'flow map *x*(*q*, *t*)');
    s += T(245, 130, '*F*_{ij} = ∂*x*_{i} / ∂*q*_{j}') + T(245, 152, '*J* = det *F*');
    return svg(580, 208, s, 'The flow map carries a small volume in label space to a deformed volume');
  },
};
