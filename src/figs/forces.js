// Part 2: forces and conservation laws
const { T, L, C, E, R, P, A, QA, poly, svg, Plot, range, rng, gauss } = require('./lib.js');
const PI = Math.PI;

// oblique projection of a unit cube
const iso = (x, y, z) => [170 + x * 130 + y * 70, 250 - z * 130 - y * 50];
const face = (pts, cls, extra) => poly(pts.map(p => iso(...p)), cls, true, extra);
const arrow3 = (a, b, col, cls = 'thick') => { const p = iso(...a), q = iso(...b); return A(p[0], p[1], q[0], q[1], col, cls); };

module.exports = {
  stresscube() {
    let s = face([[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], 'f-mutsoft s-ink');
    s += face([[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]], 'f-accsoft s-ink');
    s += face([[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], 'f-ambsoft s-ink');
    const lab = (p, text, cls, dx = 0, dy = 0, an = 'middle') => { const q = iso(...p); return T(q[0] + dx, q[1] + dy, text, cls + ' tb', an); };
    // face with normal x1
    s += arrow3([1, 0.5, 0.5], [1.65, 0.5, 0.5], 'acc') + lab([1.65, 0.5, 0.5], 'σ_{11}', 'ta', 8, 5, 'start');
    s += arrow3([1, 0.5, 0.5], [1, 1.12, 0.5], 'acc') + lab([1, 1.12, 0.5], 'σ_{12}', 'ta', 8, -2, 'start');
    s += arrow3([1, 0.5, 0.5], [1, 0.5, 0.92], 'acc') + lab([1, 0.5, 0.92], 'σ_{13}', 'ta', 16, 6, 'start');
    // face with normal x3
    s += arrow3([0.5, 0.5, 1], [0.5, 0.5, 1.6], 'amb') + lab([0.5, 0.5, 1.6], 'σ_{33}', 'ta2', 0, -8);
    s += arrow3([0.5, 0.5, 1], [0.98, 0.5, 1], 'amb') + lab([0.98, 0.5, 1], 'σ_{31}', 'ta2', 2, -8);
    s += arrow3([0.5, 0.5, 1], [0.5, 1.15, 1], 'amb') + lab([0.5, 1.15, 1], 'σ_{32}', 'ta2', 10, -4, 'start');
    // front face, normal -x2
    s += arrow3([0.5, 0, 0.5], [0.5, -0.65, 0.5], 'pen') + lab([0.5, -0.65, 0.5], 'σ_{22}', 'tp', -4, 18);
    // axes
    const o = [40, 262];
    s += A(o[0], o[1], o[0] + 55, o[1], 'mut') + T(o[0] + 66, o[1] + 4, '*x*_{1}', 'tm');
    s += A(o[0], o[1], o[0] + 35, o[1] - 25, 'mut') + T(o[0] + 46, o[1] - 28, '*x*_{2}', 'tm');
    s += A(o[0], o[1], o[0], o[1] - 55, 'mut') + T(o[0], o[1] - 62, '*x*_{3}', 'tm');
    s += T(520, 90, '**σ**_{ij}', 'big') + T(520, 116, '*i* : face normal') + T(520, 136, '*j* : force direction') + T(520, 170, 'diagonal: normal', 'tm') + T(520, 188, 'off-diagonal: shear', 'tm');
    return svg(600, 285, s, 'Cube showing normal and shear stress components on its faces');
  },
  cubeforce() {
    let s = R(220, 60, 160, 160, 'f-mutsoft s-ink', 2);
    s += T(300, 145, 'd*V* = d*L*^{3}', 'big');
    s += A(380, 140, 462, 140, 'acc', 'thick') + T(470, 132, '+σ_{11}(*x* + d*L*/2)', 'ta', 'start') + T(470, 152, 'face A', 'tm small', 'start');
    s += A(220, 140, 166, 140, 'acc', 'thick') + T(158, 132, '−σ_{11}(*x* − d*L*/2)', 'ta', 'end') + T(158, 152, 'face B', 'tm small', 'end');
    s += A(270, 60, 340, 60, 'amb', 'thick') + T(305, 44, '+σ_{21}(*y* + d*L*/2)', 'ta2');
    s += A(340, 220, 270, 220, 'amb', 'thick') + T(305, 244, '−σ_{21}(*y* − d*L*/2)', 'ta2');
    s += A(40, 250, 95, 250, 'mut') + T(106, 254, '*x*', 'tm') + A(40, 250, 40, 195, 'mut') + T(40, 187, '*y*', 'tm');
    s += T(300, 274, 'net *x*-force per volume = ∂_{x}σ_{11} + ∂_{y}σ_{21} + ∂_{z}σ_{31}', 'tb');
    return svg(620, 285, s, 'Forces on opposite faces of a small cube');
  },
  forces() {
    const blob = 'M170 120 C150 60 250 30 300 60 C360 40 440 80 420 140 C450 200 360 235 300 215 C230 245 150 195 170 120 Z';
    let s = P(blob, 'f-accsoft s-acc thick');
    const surf = [[160, 100, 128, 82], [235, 47, 225, 12], [345, 53, 362, 20], [425, 112, 462, 100], [418, 182, 450, 200], [300, 215, 300, 250], [200, 205, 175, 232], [166, 155, 128, 165]];
    for (const [x1, y1, x2, y2] of surf) s += A(x1, y1, x2, y2, 'pen', 'thick');
    for (const x of [235, 300, 365]) for (const y of [95, 145]) s += A(x, y, x, y + 30, 'amb', '', 7) + C(x, y, 2.5, 'f-amb');
    s += T(505, 70, 'surface forces', 'tp tb', 'start') + T(505, 90, '∮ **n**·**σ** d*A*', 'tp', 'start') + T(505, 110, 'act on the skin', 'tm small', 'start');
    s += T(505, 160, 'body forces', 'ta2 tb', 'start') + T(505, 180, '∫ ρ**g** d*V*', 'ta2', 'start') + T(505, 200, 'act everywhere', 'tm small', 'start');
    return svg(640, 262, s, 'Surface forces act on the boundary of a parcel, body forces throughout its volume');
  },
  leibniz() {
    const p = Plot({ x0: 45, y0: 20, w: 470, h: 200, xr: [0, 10], yr: [0, 5], xlabel: '*x*' });
    const f = x => 2.2 + 1.2 * Math.exp(-((x - 4) ** 2) / 5), g = x => 2.8 + 1.4 * Math.exp(-((x - 4.6) ** 2) / 5);
    let s = p.frame();
    const area = (a, b, fn, base, cls, extra) => poly([...range(a, b, 60).map(x => [p.X(x), p.Y(fn(x))]), ...range(b, a, 60).map(x => [p.X(x), p.Y(base(x))])], cls, true, extra);
    s += area(2, 7, f, () => 0, 'f-mutsoft');
    s += area(2.5, 7, g, f, 'f-accsoft');
    s += area(7, 8, g, () => 0, 'f-ambsoft');
    s += area(2, 2.5, f, () => 0, 'f-pensoft');
    s += p.curve(range(0, 10, 100).map(x => [x, f(x)]), 's-ink') + p.curve(range(0, 10, 100).map(x => [x, g(x)]), 's-acc dash');
    for (const [x, l] of [[2, '*a*'], [2.5, ''], [7, '*b*'], [8, '']]) s += L(p.X(x), p.Y(0), p.X(x), p.Y(g(x) + 0.0), 's-mut');
    s += T(p.X(2), p.Y(0) + 16, '*a*') + T(p.X(7), p.Y(0) + 16, '*b*');
    s += A(p.X(7), p.Y(0.5), p.X(8), p.Y(0.5), 'amb') + A(p.X(2), p.Y(0.5), p.X(2.5), p.Y(0.5), 'pen');
    s += T(p.X(4.7), p.Y(4.5), '∫ ∂_{t}*f* d*x*', 'ta tb') + T(p.X(8.7), p.Y(1.2), '+ *f*(*b*) *ḃ*', 'ta2 tb') + T(p.X(1), p.Y(1.2), '− *f*(*a*) *ȧ*', 'tp tb');
    s += T(p.X(9), p.Y(1.75), '*f* at *t*', 'small') + T(p.X(8.9), p.Y(3.4), '*f* at *t* + d*t*', 'ta small');
    return svg(535, 260, s, 'Change of an area when both the curve and the end points move');
  },
  reynolds() {
    const a = 'M150 120 C140 60 240 40 300 62 C370 55 420 95 400 140 C415 195 330 215 270 200 C200 220 150 180 150 120 Z';
    const b = 'M188 122 C182 62 284 38 348 60 C420 50 474 98 450 146 C462 206 372 232 308 214 C236 234 186 184 188 122 Z';
    let s = P(a, 'f-mutsoft s-ink') + P(b, 's-acc thick dash');
    s += A(402, 112, 456, 108, 'acc', 'thick') + T(468, 108, '**v** d*t*', 'ta', 'start');
    s += A(300, 62, 304, 20, 'mut') + T(314, 24, '**n**', 'tm', 'start');
    s += T(255, 135, '𝒱(*t*)', 'big') + T(555, 70, '𝒱(*t* + d*t*)', 'ta');
    s += L(505, 74, 452, 88, 's-acc');
    s += T(310, 252, 'volume swept by a patch d*A*  =  (**v**·**n**) d*t* d*A*', 'tb');
    return svg(620, 265, s, 'A moving volume sweeps a thin shell in a short time');
  },
  continuity() {
    let s = R(230, 60, 170, 130, 'f-mutsoft s-ink', 4);
    s += T(315, 118, 'mass in fixed box', 'tb') + T(315, 142, '∫ ρ d*V*');
    for (const y of [95, 130, 165]) s += A(150, y, 224, y, 'acc', 'thick');
    for (const y of [78, 105, 132, 159]) s += A(406, y, 502, y, 'pen', 'thick');
    s += T(115, 120, 'inflow', 'ta tb') + T(115, 140, 'ρ*u*', 'ta') + T(545, 112, 'outflow', 'tp tb') + T(545, 132, 'more than in', 'tp small');
    s += T(315, 225, 'd/d*t* ∫ ρ d*V* = − ∮ ρ**u**·**n** d*A*   ⇒   ∂_{t}ρ + ∇·(ρ**u**) = 0', 'tb');
    return svg(630, 240, s, 'Mass in a fixed box changes by the net flux through its faces');
  },
  torque() {
    let s = '';
    const box = (cx, sx, sy, title, cls) => {
      s += R(cx - 55, 65, 110, 110, 'f-mutsoft s-ink', 2);
      s += A(cx + 70, 120 + sx / 2, cx + 70, 120 - sx / 2, 'acc', 'thick');
      s += A(cx - 70, 120 - sx / 2, cx - 70, 120 + sx / 2, 'acc', 'thick');
      s += A(cx - sy / 2, 50, cx + sy / 2, 50, 'amb', 'thick');
      s += A(cx + sy / 2, 190, cx - sy / 2, 190, 'amb', 'thick');
      s += T(cx, 22, title, cls + ' tb') + T(cx + 80, 105, 'σ_{xy}', 'ta', 'start') + T(cx + sy / 2 + 6, 46, 'σ_{yx}', 'ta2', 'start');
    };
    box(150, 70, 70, 'σ_{xy} = σ_{yx} : no net torque', 'ta');
    s += T(150, 125, 'no spin', 'tm');
    box(450, 84, 30, 'σ_{xy} ≠ σ_{yx} : net torque', 'tp');
    s += QA(475, 120, 470, 90, 442, 94, 'pen', 'thick') + QA(425, 120, 430, 150, 458, 146, 'pen', 'thick');
    s += T(300, 220, 'torque ∝ *V*, moment of inertia ∝ *V*^{5/3}: the spin-up would diverge as *V* → 0', 'tm');
    return svg(600, 235, s, 'Equal shear stresses cancel their torques, unequal ones spin the element');
  },
  balance() {
    let s = E(320, 120, 105, 78, 'f-mutsoft s-ink');
    s += T(320, 105, 'storage', 'tb') + T(320, 127, '∂_{t}(density)') + T(320, 152, 'inside the volume', 'tm small');
    s += A(90, 100, 215, 100, 'acc', 'thick') + A(425, 100, 550, 100, 'acc', 'thick');
    s += T(150, 88, 'flux in', 'ta tb') + T(490, 88, 'flux out', 'ta tb') + T(490, 120, '∇·(flux)', 'ta small');
    s += A(320, 5, 320, 40, 'amb', 'thick') + T(332, 22, 'source (e.g. gravity)', 'ta2', 'start');
    s += T(320, 232, '∂_{t}(density) + ∇·(flux) = source', 'tb big');
    return svg(640, 245, s, 'General structure of a conservation law: storage, flux and source');
  },
};
