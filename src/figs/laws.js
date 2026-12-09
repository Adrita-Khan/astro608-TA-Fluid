// Parts 3 and 4: constitutive laws, the closed system, boundary conditions
const { T, L, C, E, R, P, A, QA, poly, svg, Plot, range, rng, gauss } = require('./lib.js');
const PI = Math.PI;
const box = (x, y, w, h, lines, cls = 'f-mutsoft s-mut') => {
  let s = R(x, y, w, h, cls, 8);
  lines.forEach((l, i) => { s += T(x + w / 2, y + h / 2 + 4 + (i - (lines.length - 1) / 2) * 17, l[0], l[1] || ''); });
  return s;
};
const hatch = (x, y, w, up) => { let s = L(x, y, x + w, y, 's-ink thick'); for (let i = 0; i < w; i += 14) s += L(x + i, y + (up ? -9 : 9), x + i + 9, y, 's-mut'); return s; };

module.exports = {
  closure() {
    let s = T(150, 18, '14 unknowns', 'tb big');
    const cells = (x, y, n, cls, label) => { let t = ''; for (let i = 0; i < n; i++) t += R(x + i * 24, y, 20, 20, cls, 3); return t + T(x - 10, y + 15, label, '', 'end'); };
    s += cells(150, 34, 1, 'f-accsoft s-acc', 'ρ') + cells(150, 60, 3, 'f-accsoft s-acc', 'velocity *u*_{i}');
    s += cells(150, 86, 6, 'f-ambsoft s-amb', 'stress σ_{ij}') + cells(150, 112, 1, 'f-ambsoft s-amb', 'energy *e*') + cells(150, 138, 3, 'f-ambsoft s-amb', 'heat flux *q*_{i}');
    s += T(470, 18, '5 conservation laws', 'tb big');
    s += cells(480, 40, 1, 'f-accsoft s-acc', 'mass') + cells(480, 74, 3, 'f-accsoft s-acc', 'momentum') + cells(480, 108, 1, 'f-accsoft s-acc', 'energy');
    s += box(380, 150, 220, 46, [['9 more needed:', 'ta2 tb'], ['constitutive laws', 'ta2']], 'f-ambsoft s-amb');
    s += T(300, 220, '6 stress components (viscosity) + 3 heat-flux components (Fourier) = 9', 'tm');
    return svg(630, 232, s, 'Fourteen unknowns but only five conservation equations');
  },
  couette() {
    let s = hatch(90, 40, 320, true) + hatch(90, 200, 320, false);
    for (let i = 0; i <= 8; i++) { const y = 200 - i * 20, w = i * 22; if (w > 8) s += A(180, y, 180 + w, y, 'acc'); }
    s += L(180, 40, 180, 200, 's-mut') + L(180, 200, 356, 40, 's-acc dash');
    s += A(300, 24, 390, 24, 'ink', 'thick') + T(400, 28, 'plate speed *U*', 'tb', 'start');
    s += A(70, 200, 70, 42, 'mut') + A(70, 42, 70, 198, 'mut') + T(55, 124, '*h*', 'big');
    s += T(460, 100, '*u*(*y*) = *U y* / *h*', 'ta', 'start') + T(460, 130, 'τ = μ *U* / *h*', 'tb big', 'start') + T(460, 156, 'same at every height', 'tm small', 'start');
    s += T(250, 232, 'fixed plate (no slip: *u* = 0)', 'tm');
    return svg(620, 242, s, 'Linear velocity profile between a fixed plate and a moving plate');
  },
  nsterms() {
    let s = '';
    s += T(320, 22, 'ρ ( ∂_{t}**u** + **u**·∇**u** )  =  − ∇*p*  +  μ∇^{2}**u**  +  (ζ + μ/3)∇(∇·**u**)  +  ρ**g**', 'big tb');
    const cols = [[55, 'local', 'acceleration', 'f-accsoft s-acc'], [160, 'advection', '(non-linear)', 'f-accsoft s-acc'], [265, 'pressure', 'push', 'f-ambsoft s-amb'], [370, 'viscous', 'diffusion', 'f-ambsoft s-amb'], [475, 'resistance to', 'volume change', 'f-ambsoft s-amb'], [580, 'body', 'force', 'f-mutsoft s-mut']];
    for (const [x, a, b, cls] of cols) s += box(x - 50, 60, 100, 52, [[a, 'small tb'], [b, 'small']], cls);
    s += L(10, 128, 205, 128, 's-acc thick') + T(107, 148, 'inertia of the parcel', 'ta');
    s += L(222, 128, 522, 128, 's-amb thick') + T(372, 148, 'internal forces ∇·**σ**', 'ta2');
    s += L(538, 128, 625, 128, 's-mut thick') + T(580, 148, 'external', 'tm');
    return svg(640, 160, s, 'Terms of the Navier-Stokes equation and their roles');
  },
  rheology() {
    const p = Plot({ x0: 52, y0: 16, w: 430, h: 260, xr: [0, 10], yr: [0, 10], xlabel: 'shear rate γ̇', ylabel: 'shear stress τ' });
    let s = p.frame();
    const c = (fn, cls) => p.curve(range(0, 10, 200).map(x => [x, fn(x)]), cls);
    s += c(x => 0.55 * x, 's-ink thick') + c(x => 3.5 + 0.55 * x, 's-pen thick') + c(x => 0.75 * x ** 0.42 * 1.5 + 2, 's-amb thick');
    s += c(x => 1.55 * x ** 0.45, 's-acc thick') + c(x => 0.075 * x ** 2, 's-mut thick');
    const lab = (y, t, cls) => T(p.x0 + p.w + 8, p.Y(y) + 4, t, cls + ' tb', 'start');
    s += lab(9.1, 'Bingham plastic', 'tp') + lab(7.9, 'dilatant', 'tm') + lab(6.0, 'yield + thinning', 'ta2') + lab(4.9, 'Newtonian', '') + lab(3.8, 'pseudo-plastic', 'ta');
    s += L(p.X(0), p.Y(3.5), p.X(0.5), p.Y(6), 's-pen dash') + T(p.X(0.2), p.Y(6.3), 'yield stress', 'tp small', 'start') + C(p.X(0), p.Y(3.5), 4, 'f-pen');
    return svg(620, 320, s, 'Shear stress against shear rate for five kinds of fluid');
  },
  thixo() {
    const p = Plot({ x0: 52, y0: 16, w: 440, h: 190, xr: [0, 10], yr: [0, 4], xlabel: 'time under constant shear rate', ylabel: 'viscosity' });
    let s = p.frame();
    s += p.curve(range(0, 10, 100).map(x => [x, 1.2 + 2 * Math.exp(-x / 2.2)]), 's-acc thick');
    s += p.curve(range(0, 10, 100).map(x => [x, 2.2 - 1.6 * Math.exp(-x / 2.2)]), 's-amb thick');
    s += p.curve([[0, 1.7], [10, 1.7]], 's-mut dash');
    s += T(p.X(2.3), p.Y(3.1), 'thixotropic: thins with time', 'ta tb', 'start') + T(p.X(5.5), p.Y(2.5), 'rheopectic: thickens', 'ta2 tb') + T(p.X(9.8), p.Y(1.7) + 16, 'time-independent', 'tm small', 'end');
    return svg(510, 250, s, 'Viscosity of thixotropic and rheopectic fluids against time');
  },
  hierarchy() {
    let s = '';
    const rows = [['dilute monatomic gas', 'derived from the Boltzmann equation', 'f-accsoft s-acc', 0], ['dry air and other dilute gases', 'kinetic theory, within a few percent', 'f-accsoft s-acc', 1], ['dense and polyatomic gases', 'agreement gets worse', 'f-ambsoft s-amb', 2], ['liquids, complex fluids', 'phenomenology and simulation', 'f-pensoft s-pen', 3]];
    for (const [a, b, cls, i] of rows) { s += R(30, 14 + i * 48, 560, 40, cls, 8) + T(50, 39 + i * 48, a, 'tb', 'start') + T(570, 39 + i * 48, b, '', 'end'); }
    s += A(14, 24, 14, 196, 'mut') + T(310, 222, '↓ constitutive laws rest less on first principles', 'tm');
    return svg(610, 232, s, 'Reliability of constitutive laws for different states of matter');
  },
  system() {
    let s = box(20, 20, 180, 62, [['mass (1)', 'tb'], ['gives ρ']], 'f-accsoft s-acc') + box(230, 20, 180, 62, [['momentum (3)', 'tb'], ['gives *u*_{i}']], 'f-accsoft s-acc') + box(440, 20, 180, 62, [['energy (1)', 'tb'], ['gives *e* (or *T*)']], 'f-accsoft s-acc');
    s += box(20, 140, 280, 62, [['equations of state (2)', 'tb ta2'], ['*p*(ρ, *T*), *e*(ρ, *T*)']], 'f-ambsoft s-amb') + box(340, 140, 280, 62, [['transport laws (3)', 'tb ta2'], ['μ, ζ, *k* as functions of (ρ, *T*)']], 'f-ambsoft s-amb');
    for (const x of [110, 320, 530]) { s += A(x - 14, 138, x - 14, 86, 'amb'); s += A(x + 14, 86, x + 14, 138, 'acc'); }
    s += T(320, 232, '10 equations for ρ, *u*_{i}, *p*, *e*, *T*, μ, ζ, *k*', 'tb');
    return svg(640, 242, s, 'Conservation laws and material laws feed each other');
  },
  bctypes() {
    let s = '';
    const panel = (x0, title, curve, extra, caption) => {
      s += R(x0 + 20, 45, 14, 130, 'f-mutsoft s-ink') + L(x0 + 34, 175, x0 + 190, 175, 's-axis') + L(x0 + 34, 45, x0 + 34, 175, 's-axis');
      s += P(curve(x0 + 34), 's-acc thick') + extra(x0 + 34) + T(x0 + 105, 24, title, 'tb') + T(x0 + 105, 198, caption, 'small');
      s += T(x0 + 14, 60, '*T*', 'tm', 'end') + T(x0 + 188, 170, '*y*', 'tm');
    };
    panel(0, 'Dirichlet', x => `M${x} 80 C${x + 50} 130 ${x + 100} 140 ${x + 150} 142`, x => C(x, 80, 6, 'f-pen'), 'value fixed: *T* = *T*_{w}');
    panel(215, 'Neumann', x => `M${x} 95 C${x + 40} 120 ${x + 100} 135 ${x + 150} 137`, x => L(x, 95, x + 55, 129.4, 's-pen thick dash'), 'slope fixed: −*k* ∂_{y}*T* = *q*_{w}');
    panel(430, 'Robin', x => `M${x} 105 C${x + 40} 128 ${x + 100} 140 ${x + 150} 142`, x => C(x, 105, 6, 'f-pen') + L(x, 105, x + 55, 136.6, 's-pen thick dash'), '−*k* ∂_{y}*T* = *h*(*T*_{∞} − *T*)');
    return svg(640, 210, s, 'Dirichlet, Neumann and Robin conditions at a wall');
  },
  slip() {
    let s = '';
    const panel = (x0, title, noslip) => {
      s += hatch(x0 + 20, 190, 250, false);
      for (let i = 0; i <= 6; i++) {
        const y = 190 - i * 22;
        const w = noslip ? 120 * (1 - (1 - i / 6) ** 3) : 120;
        if (w > 8) s += A(x0 + 70, y - (i === 0 ? 3 : 0), x0 + 70 + w, y - (i === 0 ? 3 : 0), 'acc');
        else s += C(x0 + 70, y - 3, 3.5, 'f-pen');
      }
      s += L(x0 + 70, 55, x0 + 70, 190, 's-mut') + T(x0 + 145, 28, title, 'tb');
    };
    panel(0, 'viscous: no slip, **u** = **v**_{solid}', true);
    panel(320, 'inviscid: free slip, **u**·**n** = **v**_{solid}·**n**', false);
    s += T(215, 178, '*u* = 0 at wall', 'tp small', 'start') + T(465, 40, 'slides along the wall', 'ta small');
    return svg(610, 210, s, 'Velocity profiles near a wall with and without slip');
  },
  laplace() {
    let s = C(170, 130, 85, 'f-accsoft s-acc thick');
    for (let i = 0; i < 8; i++) {
      const a = i * PI / 4 + PI / 8, c = Math.cos(a), n = Math.sin(a);
      s += A(170 + 118 * c, 130 + 118 * n, 170 + 91 * c, 130 + 91 * n, 'amb');
      s += A(170 + 38 * c, 130 + 38 * n, 170 + 80 * c, 130 + 80 * n, 'acc', 'thick');
    }
    s += T(170, 128, '*p*_{in}', 'tb big') + T(170, 148, '*R*', 'tm');
    s += T(345, 60, '*p*_{in} − *p*_{out} = γκ = 2γ/*R*', 'tb big', 'start');
    s += T(345, 100, 'blue: higher pressure inside pushes out', 'ta', 'start') + T(345, 124, 'amber: outside pressure pushes in', 'ta2', 'start') + T(345, 148, 'surface tension supplies the rest', '', 'start');
    s += T(345, 190, 'smaller drop → larger excess pressure', 'tm', 'start');
    return svg(640, 255, s, 'Pressure inside a drop exceeds the outside pressure');
  },
};
