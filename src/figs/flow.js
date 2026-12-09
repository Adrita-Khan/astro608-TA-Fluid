// Part 5: sound, regimes, pipe flow and flow lines
const { T, L, C, E, R, P, A, QA, poly, svg, Plot, range, rng, gauss } = require('./lib.js');
const PI = Math.PI;
const hatch = (x, y, w, up) => { let s = L(x, y, x + w, y, 's-ink thick'); for (let i = 0; i < w; i += 14) s += L(x + i, y + (up ? -9 : 9), x + i + 9, y, 's-mut'); return s; };

module.exports = {
  soundwave() {
    const r = rng(5);
    let s = '';
    const k = 2 * PI / 220;
    for (let i = 0; i < 900; i++) {
      const x0 = 30 + r() * 560, x = x0 + 24 * Math.sin(k * (x0 - 30));
      s += C(Math.max(30, Math.min(590, x)), 36 + r() * 76, 1.8, 'f-mut');
    }
    s += R(30, 30, 560, 88, 's-axis', 4);
    const p = Plot({ x0: 30, y0: 150, w: 560, h: 80, xr: [0, 560], yr: [-1.2, 1.2] });
    s += L(30, p.Y(0), 590, p.Y(0), 's-grid') + p.curve(range(0, 560, 200).map(x => [x, -Math.cos(k * x)]), 's-acc thick');
    s += A(240, 15, 330, 15, 'ink') + T(340, 19, 'wave moves at *c*_{s}', 'tb', 'start');
    s += T(30 + 110, 250, 'compression', 'ta tb') + T(30 + 220, 250, 'rarefaction', 'tm') + T(30 + 330, 250, 'compression', 'ta tb');
    s += T(602, p.Y(0) + 4, 'ρ_{1}', 'ta', 'start');
    return svg(630, 262, s, 'Particles bunched and spread in a sound wave, with the density perturbation below');
  },
  blob() {
    let s = '';
    // area preserving map of a disc: stretch by a and 1/a, plus a gentle bend
    const shape = (cx, a, bend) => range(0, 2 * PI, 90).map(t => {
      const x = 42 * Math.cos(t) * a, y = 42 * Math.sin(t) / a;
      return [cx + x, 100 + y + bend * (x * x / 2000 - 0.4)];
    });
    [[70, 1, 0, '*t* = 0'], [230, 1.6, 6, '*t*_{1}'], [460, 2.7, 15, '*t*_{2}']].forEach(([cx, a, b, l]) => {
      s += poly(shape(cx, a, b), 'f-accsoft s-acc thick', true) + T(cx, 175, l);
    });
    s += A(125, 100, 152, 100, 'mut') + A(310, 100, 335, 100, 'mut');
    s += T(315, 22, 'shape changes, volume (here: area) stays the same: ∇·**u** = 0', 'tb');
    return svg(620, 188, s, 'A dyed blob stretched by an incompressible flow keeps its area');
  },
  entrance() {
    const X0 = 40, W = 570, top = 50, bot = 190, mid = 120, Le = 370;
    let s = hatch(X0, top, W, true) + hatch(X0, bot, W, false);
    const delta = x => Math.min(1, Math.sqrt(Math.max(0, x - X0) / Le));
    const up = range(X0, X0 + Le, 60).map(x => [x, top + 70 * delta(x)]), dn = range(X0, X0 + Le, 60).map(x => [x, bot - 70 * delta(x)]);
    s += poly([...up, [X0 + Le, top]], 'f-ambsoft', true) + poly([...dn, [X0 + Le, bot]], 'f-ambsoft', true);
    s += poly(up, 's-amb dash') + poly(dn, 's-amb dash') + L(X0 + Le, top, X0 + Le, bot, 's-mut dash');
    const profile = (x, d) => {
      const h = 70 * Math.max(d, 0.04);
      const shape = y => { const dist = 70 - Math.abs(y - mid); return dist >= h ? 1 : 1 - (1 - dist / h) ** 2; };
      const umax = 36 * (1 + 0.5 * d);
      const pts = range(top, bot, 56).map(y => [x + umax * shape(y), y]);
      let t = L(x, top, x, bot, 's-mut') + poly(pts, 's-acc thick');
      for (let y = top + 14; y < bot; y += 28) if (umax * shape(y) > 9) t += A(x, y, x + umax * shape(y), y, 'acc', '', 6);
      return t;
    };
    s += profile(48, 0.02) + profile(150, delta(150)) + profile(270, delta(270)) + profile(450, 1) + profile(540, 1);
    s += T(225, 25, 'entrance region: ∂**u**/∂*x* ≠ 0', 'ta2 tb') + T(510, 25, 'fully developed: ∂**u**/∂*x* = 0', 'ta tb');
    s += T(225, 218, 'growing boundary layers (shaded)', 'ta2 small') + T(510, 218, 'layers have merged', 'tm small');
    return svg(630, 230, s, 'Development of the velocity profile from a uniform inlet to a parabola');
  },
  external() {
    let s = '';
    for (const y0 of [30, 60, 90, 150, 180, 210]) {
      const d = y0 < 120 ? -1 : 1, amp = 42 * Math.exp(-Math.abs(y0 - 120) / 55);
      const pts = range(20, 600, 80).map(x => [x, y0 + d * amp * Math.exp(-((x - 230) ** 2) / 9000)]);
      s += poly(pts, 's-accfaint') + A(66, y0, 90, y0, 'acc', '', 7);
    }
    s += E(230, 120, 70, 38, 'f-mutsoft s-ink thick') + E(230, 120, 80, 47, 's-amb dash');
    s += P('M305 108 C340 95 355 130 385 115 C415 100 425 140 460 122 C490 108 520 135 560 118', 's-pen thick');
    s += P('M305 134 C340 148 360 112 395 136 C420 152 455 108 490 138 C510 152 540 122 570 138', 's-pen');
    s += T(230, 124, 'body') + T(230, 62, 'boundary layer', 'ta2 tb') + T(450, 80, 'wake', 'tp tb') + T(60, 18, 'free stream', 'ta');
    return svg(620, 235, s, 'External flow around a body with boundary layer and wake');
  },
  pipecoords() {
    let s = E(130, 120, 36, 85, 'f-mutsoft s-ink') + L(130, 35, 470, 35, 's-ink') + L(130, 205, 470, 205, 's-ink');
    s += P('M470 35 C490 35 506 73 506 120 C506 167 490 205 470 205', 's-ink');
    s += P('M470 35 C450 35 434 73 434 120 C434 167 450 205 470 205', 's-mut dash');
    s += L(60, 120, 560, 120, 's-mut dash') + A(520, 120, 585, 120, 'ink') + T(596, 125, '*x*', 'big');
    s += A(130, 120, 150, 50, 'acc', 'thick') + T(156, 86, '*r*', 'ta big');
    s += QA(112, 90, 138, 66, 142, 98, 'amb') + T(112, 78, 'θ', 'ta2 big');
    s += A(280, 120, 360, 120, 'pen', 'thick') + T(320, 108, '*u*_{x}(*r*) **e**_{x}', 'tp tb');
    s += T(300, 25, 'wall at *r* = *R* (no slip)', 'tm') + T(300, 232, 'pressure *p* falls along *x*:  *P̃* = −∂*p*/∂*x* > 0', 'tb');
    return svg(620, 245, s, 'Cylindrical coordinates r, theta, x in a straight pipe');
  },
  poiseuille() {
    let s = hatch(30, 40, 290, true) + hatch(30, 200, 290, false);
    s += L(30, 120, 320, 120, 's-mut dash') + L(80, 40, 80, 200, 's-mut');
    const u = y => 200 * (1 - ((y - 120) / 80) ** 2);
    for (let y = 56; y <= 184; y += 16) s += A(80, y, 80 + u(y), y, 'acc');
    s += poly(range(40, 200, 80).map(y => [80 + u(y), y]), 's-acc thick');
    s += T(175, 22, 'velocity *u*_{x}(*r*): parabola', 'ta tb') + T(292, 116, '*u*_{max}', 'ta small', 'start');
    s += hatch(380, 40, 220, true) + hatch(380, 200, 220, false) + L(380, 120, 600, 120, 's-mut dash') + L(490, 40, 490, 200, 's-mut');
    for (let y = 40; y <= 200; y += 20) if (y !== 120) s += A(490, y, 490 + (y - 120) * (y < 120 ? -1 : 1) * 1.05, y, 'amb');
    s += poly([[574, 40], [490, 120], [574, 200]], 's-amb thick');
    s += T(490, 22, 'shear stress |τ| = *P̃r*/2', 'ta2 tb');
    s += T(315, 232, 'largest speed on the axis, largest stress at the wall', 'tm');
    return svg(630, 242, s, 'Parabolic velocity profile and linear shear stress in a pipe');
  },
  threelines() {
    // wind: uniform in x, swinging vertical component; plume rises at a steady rate
    const U = 86, W = t => 30 * Math.sin(1.35 * t) + 4, now = 5.8, x0 = 70, y0 = 200;
    const move = (t0, t1) => { const n = 60; let x = 0, y = 0; for (let i = 0; i < n; i++) { const t = t0 + (t1 - t0) * (i + 0.5) / n; x += U * (t1 - t0) / n; y += (W(t) + 12) * (t1 - t0) / n; } return [x, y]; };
    let s = R(x0 - 14, y0, 28, 60, 'f-mutsoft s-ink') + L(20, y0 + 60, 610, y0 + 60, 's-ink');
    const streak = range(0, now, 140).map(tau => { const [x, y] = move(tau, now); return [x0 + x, y0 - y]; });
    const path = range(0, now, 140).map(t => { const [x, y] = move(0, t); return [x0 + x, y0 - y]; });
    const stream = range(0, now, 2).map(t => { const w = W(now) + 12; return [x0 + U * t, y0 - w * t]; });
    s += poly(streak, 's-acc thick') + poly(path, 's-amb thick dash') + poly(stream, 's-pen');
    for (const t of [1.2, 2.4, 3.6, 4.8]) { const [x, y] = move(now - t, now); s += C(x0 + x, y0 - y, 4, 'f-acc'); }
    const e = path[path.length - 1];
    s += C(e[0], e[1], 6, 'f-amb');
    s += L(30, 22, 62, 22, 's-acc thick') + T(70, 26, 'streakline: smoke seen now', 'ta', 'start');
    s += L(30, 42, 62, 42, 's-amb thick dash') + T(70, 46, 'pathline: first puff’s history', 'ta2', 'start');
    s += L(30, 62, 62, 62, 's-pen') + T(70, 66, 'streamline: wind direction now', 'tp', 'start');
    return svg(630, 272, s, 'Streakline, pathline and streamline of smoke in a changing wind');
  },
  exampleflow() {
    let s = '';
    for (let i = -3; i <= 3; i++) {
      const y = 120 - i * 30;
      s += L(40, y, 330, y, 's-grid');
      if (i) s += A(185, y, 185 + i * 32, y, 'acc', '', 7);
    }
    s += L(185, 20, 185, 220, 's-mut') + T(185, 240, 'streamlines: *y* = const', 'tb') + T(185, 14, '*u*_{x} = *a y* cos ω*t*', 'ta');
    s += L(370, 120, 610, 120, 's-grid') + L(490, 20, 490, 220, 's-grid');
    s += L(420, 60, 560, 60, 's-amb thick') + C(490, 60, 5, 'f-amb') + T(490, 46, 'pathline: swings by ± *a*|*y*_{0}|/ω', 'ta2 small');
    s += L(445, 170, 585, 170, 's-acc thick') + C(490, 170, 5, 'f-pen') + T(520, 156, 'streakline: length 2*a*|*y*_{s}|/ω', 'ta small') + T(490, 190, 'source (*x*_{s}, *y*_{s})', 'tp small');
    s += T(490, 240, 'pathline and streakline: segments', 'tb');
    return svg(630, 250, s, 'Streamlines, pathline and streakline of the oscillating shear flow');
  },
};
