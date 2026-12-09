const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const W = {};
const store = {
  get(k, d) { try { const v = localStorage.getItem('fd-' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('fd-' + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }
};
const done = new Set(store.get('done', []));
const el = (tag, attrs = {}, html = '') => { const n = document.createElement(tag); for (const k in attrs) n.setAttribute(k, attrs[k]); n.innerHTML = html; return n; };
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const secInfo = {};
DATA.toc.forEach(c => { secInfo['ch' + c.n] = { ch: c.n, title: c.title }; c.secs.forEach(s => secInfo[s.id] = { ch: c.n, title: s.title, level: s.level }); });

function renderMath(root) {
  if (!window.katex) return;
  $$('.m:not([data-done]),.dm:not([data-done])', root).forEach(n => {
    const tex = n.textContent;
    n.setAttribute('data-done', '1');
    katex.render(tex, n, { displayMode: n.classList.contains('dm'), throwOnError: false, strict: 'ignore', macros: Object.assign({}, MACROS) });
  });
}

/* ---------- quizzes ---------- */
function quizCard(q, onAnswer, num) {
  const box = el('div', { class: 'q' }, `<p class="qt">${num ? num + '. ' : ''}${q.q}</p>`);
  const expl = el('p', { class: 'expl', hidden: '' }, `${q.e} <a href="#${q.sec.replace(/-sum$/, '-sum')}">Part ${q.ch}</a>`);
  const btns = shuffle(q.o.slice()).map(([text, ok]) => {
    const b = el('button', { type: 'button', class: 'opt' }, text);
    b.dataset.ok = ok;
    b.onclick = () => {
      if (box.dataset.answered) return;
      box.dataset.answered = '1';
      btns.forEach(x => { if (+x.dataset.ok) x.classList.add('right'); });
      if (!ok) b.classList.add('wrong');
      expl.hidden = false;
      if (onAnswer) onAnswer(!!ok);
    };
    box.appendChild(b);
    return b;
  });
  box.appendChild(expl);
  return box;
}

/* ---------- contents sidebar ---------- */
let current = 'home';
function chapterProgress(c) {
  const ids = c.secs.map(s => s.id).filter(id => !/-(sum|map)$/.test(id));
  return ids.length ? Math.round(100 * ids.filter(i => done.has(i)).length / ids.length) : 0;
}
function drawToc() {
  const link = (h, label, num = '', extra = '') => `<a href="#${h}" class="${current === h ? 'on' : ''}"><span class="num">${num}</span><span>${label}</span>${extra}</a>`;
  let s = link('home', 'Start here', '⌂') + '<h2>Parts</h2>';
  for (const c of DATA.toc) {
    const p = chapterProgress(c);
    s += link('ch' + c.n, c.title, c.n, p ? `<span class="pct">${p}%</span>` : '');
    if (current === 'ch' + c.n) s += '<div class="subs">' + c.secs.map(x => `<a href="#${x.id}" class="l${x.level}${done.has(x.id) ? ' done' : ''}"><span>${x.title}</span></a>`).join('') + '</div>';
  }
  s += '<h2>Revise</h2>' + link('maps', 'Mind maps', '✳') + link('formulas', 'Formula sheet', '∑') + link('glossary', 'Symbols and notation', 'α') + link('practice', 'Practice quiz', '?') + link('flashcards', 'Flashcards', '▭') + link('errata', 'Slips found in the notes', '!');
  $('#toc').innerHTML = s;
  renderMath($('#toc'));
}

/* ---------- views ---------- */
const built = {};
function show(id) {
  current = id;
  $$('#main > *').forEach(v => v.hidden = v.id !== id);
  const view = document.getElementById(id);
  if (!built[id]) {
    built[id] = true;
    if (builders[id]) builders[id](view);
    $$('.widget', view).forEach(w => { const f = W[w.dataset.w]; if (f) { try { f(w); } catch (e) { w.textContent = 'This interactive could not start.'; console.error(e); } } });
    renderMath(view);
    wireDiagrams(view);
  }
  drawToc();
}
function route() {
  const h = decodeURIComponent(location.hash.slice(1)) || 'home';
  let target = document.getElementById(h);
  let view = target && target.closest('#main > *');
  if (!view) { view = $('#home'); target = view; }
  const changed = current !== view.id || !built[view.id];
  if (changed) show(view.id);
  closeMenu();
  if (target === view) window.scrollTo(0, 0);
  else {
    const d = target.closest('details'); if (d) d.open = true;
    target.scrollIntoView();
    target.classList.remove('flash'); void target.offsetWidth; target.classList.add('flash');
    // fonts can shift the layout shortly after the first render
    if (changed && document.fonts) document.fonts.ready.then(() => target.scrollIntoView());
  }
}

/* ---------- per-chapter tools ---------- */
function chapterBuilder(c) {
  return view => {
    const tools = el('div', { class: 'chtools' });
    const open = el('button', { type: 'button' }, 'Open all derivations'), shut = el('button', { type: 'button' }, 'Close all (recall mode)');
    open.onclick = () => $$('details', view).forEach(d => d.open = true);
    shut.onclick = () => $$('details', view).forEach(d => d.open = false);
    tools.append(open, shut, el('a', { href: `#s${c.n}-sum`, class: 'jump' }, ''));
    const last = c.secs.find(s => /-sum$/.test(s.id));
    tools.lastChild.remove();
    if (last) { const b = el('button', { type: 'button' }, 'Jump to summary and quiz'); b.onclick = () => location.hash = last.id; tools.appendChild(b); }
    $('.chead', view).appendChild(tools);
    $$('h2[id],h3[id]', view).forEach(h => {
      if (/-(sum|map)$/.test(h.id)) return;
      const b = el('button', { type: 'button', class: 'donebtn', 'aria-pressed': done.has(h.id) }, done.has(h.id) ? '✓ understood' : 'mark understood');
      b.onclick = () => {
        done.has(h.id) ? done.delete(h.id) : done.add(h.id);
        b.setAttribute('aria-pressed', done.has(h.id)); b.textContent = done.has(h.id) ? '✓ understood' : 'mark understood';
        store.set('done', [...done]); built.home = false; drawToc();
      };
      h.appendChild(b);
    });
    $$('.quizslot', view).forEach(slot => {
      const qs = DATA.quizzes.filter(q => q.ch === c.n);
      slot.appendChild(el('h4', {}, `Self-test: ${qs.length} questions`));
      const score = el('p', { class: 'small', 'aria-live': 'polite' });
      let right = 0, n = 0;
      qs.forEach((q, i) => slot.appendChild(quizCard(q, ok => { n++; right += ok; score.textContent = `${right} correct out of ${n} answered.`; }, i + 1)));
      slot.appendChild(score);
    });
    $$('table.plain', view).forEach(t => { const w = el('div', { class: 'tscroll' }); t.before(w); w.appendChild(t); });
    const i = DATA.toc.indexOf(c), prev = DATA.toc[i - 1], next = DATA.toc[i + 1];
    $('.pager', view).innerHTML = (prev ? `<a href="#ch${prev.n}">← Part ${prev.n}<br>${prev.title}</a>` : '<a href="#home">← Start</a>') + (next ? `<a href="#ch${next.n}">Part ${next.n} →<br>${next.title}</a>` : '<a href="#practice">Practice quiz →</a>');
  };
}

/* ---------- home ---------- */
const blurbs = ['Continuum idea, index notation, Eulerian and Lagrangian views, strain and vorticity.', 'Stress tensor, body forces, Reynolds theorem, conservation of mass, momentum and energy.', 'Newtonian and non-Newtonian fluids, Navier–Stokes, viscosity, equations of state, Fourier.', 'The closed system, initial and boundary conditions, computation, ideal fluids.', 'Acoustics, Mach number, flow regimes, Poiseuille flow, streamlines and friends.', 'Reynolds number, transition, Reynolds averaging, closure, Kolmogorov cascade.'];
function buildHome(view) {
  const cards = DATA.toc.map((c, i) => `<a href="#ch${c.n}"><span>Part ${c.n} · pages ${c.pages}</span><b>${c.title}</b><span>${blurbs[i]}</span><div class="bar" title="${chapterProgress(c)}% marked understood"><i style="width:${chapterProgress(c)}%"></i></div></a>`).join('');
  view.innerHTML = `<p class="eyebrow">Lecture notes, rebuilt for study</p><h1>Fluid dynamics</h1>
  <p>The whole chapter of the notes in six parts, with derivations written out step by step, every new symbol explained, mind maps, flowcharts, diagrams, interactive tools and self-tests.</p>
  <div class="chapcards">${cards}</div>
  <h4>The course on one page</h4>
  ${DATA.courseMap}
  <h4>The story in one line each</h4>
  <ol class="flow"><li>Treat matter as a continuum</li><li>Conserve mass, momentum and energy</li><li>Close the equations with material laws</li><li>Add initial and boundary conditions</li><li>Simplify: sound, pipes, flow lines</li><li>Face turbulence statistically</li></ol>
  <h4>How to read the pages</h4>
  <div class="box"><p><mark>Shaded text</mark> was highlighted, circled or underlined in the annotated copy (the Highlights button hides it). ★ marks what was starred or what is central.</p>
  <p style="font:500 21px var(--hand);color:var(--pen)">Purple handwriting reproduces the handwritten margin notes.</p>
  <p><b>Dashed amber boxes</b> flag places where the notes seem to contain a slip, with the reason. They are <a href="#errata">collected on one page</a> and should be checked with the lecturer.</p>
  <p>Passages labelled "added" are explanations that go beyond the original notes. Section and equation numbers match the notes.</p></div>
  <h4>A study loop that works</h4>
  <ol><li>Read a section with derivations open.</li><li>Use "Close all (recall mode)" and rebuild the derivation on paper.</li><li>Mark the section understood, then take the self-test of the part.</li><li>Before the exam: <a href="#maps">mind maps</a>, <a href="#formulas">formula sheet</a>, <a href="#flashcards">flashcards</a>, <a href="#practice">mixed quiz</a>.</li></ol>
  <h4>Conventions used throughout</h4>
  <div class="tscroll"><table class="plain"><tbody>
  <tr><th>Space</th><td>Three-dimensional Euclidean space, Cartesian components, indices <span class="m">i,j,k\\in\\{1,2,3\\}</span></td></tr>
  <tr><th>Summation</th><td>A repeated index is summed: <span class="m">x_iy_i=x_1y_1+x_2y_2+x_3y_3</span></td></tr>
  <tr><th>Derivatives</th><td><span class="m">\\partial_i=\\partial/\\partial x_i</span>, <span class="m">\\partial_t=\\partial/\\partial t</span>, <span class="m">D/Dt=\\partial_t+\\mathbf u\\cdot\\nabla</span></td></tr>
  <tr><th>Stress</th><td><span class="m">\\sigma_{ij}</span>: force per area along <span class="m">j</span> on a face with normal along <span class="m">i</span>; positive in tension</td></tr>
  <tr><th>Vectors</th><td>Bold: <span class="m">\\mathbf u</span> (fluid velocity), <span class="m">\\mathbf x</span> (position)</td></tr>
  </tbody></table></div>`;
}

/* ---------- mind maps page ---------- */
function buildMaps(view) {
  view.innerHTML = '<h1>Mind maps</h1><p>The course map first, then one map per part. For revision, switch on recall mode, say each entry out loud, then select it to check.</p><h4>Whole course</h4>' + DATA.courseMap;
  DATA.toc.forEach(c => {
    const map = $('#ch' + c.n + ' .mm');
    if (!map) return;
    const copy = map.cloneNode(true);
    copy.classList.remove('recall');
    $$('.shown', copy).forEach(x => x.classList.remove('shown'));
    $('[data-act=recall]', copy).setAttribute('aria-pressed', 'false');
    view.append(el('h4', {}, `<a href="#s${c.n}-map">Part ${c.n}: ${c.title}</a>`), copy);
  });
}

/* ---------- mind map and flowchart connectors ---------- */
const NS = 'http://www.w3.org/2000/svg';
function wires(stage, paths) {
  const svg = $(':scope > svg.wires', stage), box = stage.getBoundingClientRect();
  svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
  svg.replaceChildren(...paths.map(([d, cls]) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('class', cls); return p; }));
}
function rectIn(stage, node) {
  const s = stage.getBoundingClientRect(), r = node.getBoundingClientRect();
  return { l: r.left - s.left, r: r.right - s.left, t: r.top - s.top, b: r.bottom - s.top, x: r.left - s.left + r.width / 2, y: r.top - s.top + r.height / 2 };
}
function drawMap(stage) {
  const width = stage.clientWidth;
  if (!width) return;
  stage.classList.toggle('narrow', width < 620);
  const c = rectIn(stage, $('.mmcentre', stage));
  const paths = $$('.mmb', stage).map(b => {
    const h = rectIn(stage, $('.mmhead', b)), cls = [...b.classList].find(x => /^c\d$/.test(x));
    if (width < 620) return [`M6 ${c.b}V${h.y}H${h.l}`, cls];
    const left = b.parentElement.classList.contains('left');
    const x1 = left ? c.l : c.r, x2 = left ? h.r : h.l, mid = (x1 + x2) / 2;
    return [`M${x1} ${c.y}C${mid} ${c.y} ${mid} ${h.y} ${x2} ${h.y}`, cls];
  });
  wires(stage, paths);
}
function drawFlow(stage) {
  if (!stage.clientWidth) return;
  const node = id => $(`[data-id="${id}"]`, stage);
  const paths = [];
  stage.dataset.edges.split(' ').forEach(e => {
    const [a, b] = e.split('>').map(id => rectIn(stage, node(id)));
    const y2 = b.t - 1, mid = (a.b + y2) / 2;
    paths.push([`M${a.x} ${a.b}C${a.x} ${mid} ${b.x} ${mid} ${b.x} ${y2 - 6}`, 'edge']);
    paths.push([`M${b.x} ${y2}l-5 -8h10z`, 'tip']);
  });
  wires(stage, paths);
}
function wireDiagrams(root) {
  const watch = (stage, draw, parts) => {
    if (window.ResizeObserver) { const o = new ResizeObserver(() => draw(stage)); [stage, ...$$(parts, stage)].forEach(n => o.observe(n)); }
    draw(stage);
  };
  $$('.mmstage', root).forEach(s => watch(s, drawMap, '.mmcentre,.mmb'));
  $$('.fstage', root).forEach(s => watch(s, drawFlow, '.fn'));
  $$('.mm', root).forEach(map => {
    const button = $('[data-act=recall]', map);
    button.onclick = () => {
      const on = map.classList.toggle('recall');
      button.setAttribute('aria-pressed', on);
      $$('.shown', map).forEach(x => x.classList.remove('shown'));
    };
    // in recall mode the first select reveals an entry, the second follows its link
    map.addEventListener('click', e => {
      const li = e.target.closest('.mmb li');
      if (li && map.classList.contains('recall') && !li.classList.contains('shown')) { e.preventDefault(); e.stopPropagation(); li.classList.add('shown'); }
    });
  });
}

/* ---------- formula sheet ---------- */
function filterBar(view, placeholder, onChange, extra) {
  const row = el('div', { class: 'row' });
  const input = el('input', { type: 'text', placeholder, 'aria-label': placeholder });
  const sel = el('select', { 'aria-label': 'Part' }, '<option value="0">All parts</option>' + DATA.toc.map(c => `<option value="${c.n}">Part ${c.n}</option>`).join(''));
  row.append(sel, input);
  if (extra) row.append(extra);
  view.appendChild(row);
  const fire = () => onChange(+sel.value, input.value.trim().toLowerCase());
  input.oninput = fire; sel.onchange = fire;
  return fire;
}
function buildFormulas(view) {
  view.innerHTML = '<h1>Formula sheet</h1><p>Every key equation, grouped by part. Each links back to where it is derived.</p>';
  const star = el('label', {}, '<input type="checkbox"> ★ only');
  const list = el('div');
  const fire = filterBar(view, 'Filter by name', (ch, q) => {
    const only = $('input', star).checked;
    let last = 0;
    list.innerHTML = '';
    DATA.formulas.filter(f => (!ch || f.ch === ch) && (!q || f.label.toLowerCase().includes(q)) && (!only || f.label.includes('★'))).forEach(f => {
      if (f.ch !== last) { last = f.ch; list.appendChild(el('h4', {}, `Part ${f.ch}: ${DATA.toc[f.ch - 1].title}`)); }
      const item = el('div', { class: 'fitem' });
      const eq = el('div', { class: 'dm keyeq', 'data-label': f.label }); eq.textContent = f.tex;
      item.append(eq, el('div', { class: 'src' }, `<a href="#${f.sec}">${secInfo[f.sec] ? secInfo[f.sec].title : 'Open part'}</a>`));
      list.appendChild(item);
    });
    if (!list.children.length) list.innerHTML = '<p>No equation matches.</p>';
    renderMath(list);
  }, star);
  $('input', star).onchange = fire;
  view.appendChild(list);
  fire();
}

/* ---------- glossary ---------- */
function buildGlossary(view) {
  view.innerHTML = '<h1>Symbols and notation</h1><p>What each symbol or acronym stands for and why it matters. The same letter can mean different things in different parts, so check the part column.</p>';
  const box = el('div', { class: 'tscroll' });
  const plain = s => { const d = el('div', {}, s); return d.textContent.toLowerCase(); };
  const idx = DATA.symbols.map(s => plain(s.s + ' ' + s.m + ' ' + s.w));
  const fire = filterBar(view, 'Filter, e.g. stress or μ', (ch, q) => {
    const rows = DATA.symbols.filter((s, i) => (!ch || s.ch === ch) && (!q || idx[i].includes(q)));
    box.innerHTML = rows.length ? '<table class="plain"><thead><tr><th>Symbol</th><th>Stands for</th><th>Why it matters</th><th>Where</th></tr></thead><tbody>' + rows.map(s => `<tr><td>${s.s}</td><td>${s.m}</td><td>${s.w}</td><td><a href="#${s.sec}">Part ${s.ch}</a></td></tr>`).join('') + '</tbody></table>' : '<p>No symbol matches.</p>';
    renderMath(box);
  });
  view.appendChild(box);
  fire();
}

/* ---------- practice quiz ---------- */
function buildPractice(view) {
  view.innerHTML = '<h1>Practice quiz</h1>';
  const row = el('div', { class: 'row' });
  const sel = el('select', { 'aria-label': 'Part' }, '<option value="0">All parts, mixed</option>' + DATA.toc.map(c => `<option value="${c.n}">Part ${c.n}: ${c.title}</option>`).join(''));
  const num = el('select', { 'aria-label': 'Number of questions' }, '<option value="10">10 questions</option><option value="20">20 questions</option><option value="999">All questions</option>');
  const go = el('button', { type: 'button' }, 'Start new round');
  const stage = el('div');
  row.append(sel, num, go);
  view.append(row, stage);
  const start = () => {
    const pool = shuffle(DATA.quizzes.filter(q => !+sel.value || q.ch === +sel.value)).slice(0, +num.value);
    let i = 0, right = 0;
    const missed = [];
    const step = () => {
      stage.innerHTML = '';
      if (i >= pool.length) {
        stage.innerHTML = `<div class="box key"><p class="bt">Round finished</p><p>Score: <b>${right}</b> of ${pool.length} answered correctly.</p>${missed.length ? '<p>Revisit: ' + [...new Set(missed)].map(c => `<a href="#ch${c}">Part ${c}</a>`).join(', ') + '</p>' : ''}</div>`;
        return;
      }
      stage.appendChild(el('p', { class: 'small' }, `Question ${i + 1} of ${pool.length} · ${right} correct so far`));
      const next = el('button', { type: 'button', hidden: '' }, i + 1 < pool.length ? 'Next question' : 'See result');
      stage.appendChild(quizCard(pool[i], ok => { if (ok) right++; else missed.push(pool[i].ch); next.hidden = false; }));
      next.onclick = () => { i++; step(); };
      stage.appendChild(next);
      renderMath(stage);
    };
    step();
  };
  go.onclick = start; sel.onchange = start; num.onchange = start;
  start();
}

/* ---------- flashcards ---------- */
function buildCards(view) {
  view.innerHTML = '<h1>Flashcards</h1><p class="small">Click the card (or press Space) to flip it. "Again" puts it back into the pile.</p>';
  const row = el('div', { class: 'row' });
  const sel = el('select', { 'aria-label': 'Part' }, '<option value="0">All parts</option>' + DATA.toc.map(c => `<option value="${c.n}">Part ${c.n}: ${c.title}</option>`).join(''));
  const mix = el('button', { type: 'button' }, 'Shuffle and restart');
  const card = el('button', { type: 'button', class: 'fc' });
  const ctl = el('div', { class: 'row' });
  const again = el('button', { type: 'button' }, '↺ Again'), got = el('button', { type: 'button' }, '✓ Got it');
  const info = el('span', { class: 'small', 'aria-live': 'polite' });
  row.append(sel, mix); ctl.append(again, got, info); view.append(row, card, ctl);
  let pile = [], total = 0, back = false;
  const draw = () => {
    const c = pile[0];
    card.innerHTML = c ? `<small>Part ${c.ch} · ${back ? 'answer' : 'question'}</small><div>${back ? c.b : c.f}</div>` : '<div>Pile finished. Shuffle to go again.</div>';
    info.textContent = `${total - pile.length} of ${total} learned`;
    renderMath(card);
  };
  const start = () => { pile = shuffle(DATA.cards.filter(c => !+sel.value || c.ch === +sel.value)); total = pile.length; back = false; draw(); };
  card.onclick = () => { back = !back; draw(); };
  again.onclick = () => { if (pile.length) { pile.push(pile.shift()); back = false; draw(); } };
  got.onclick = () => { pile.shift(); back = false; draw(); };
  mix.onclick = start; sel.onchange = start;
  start();
}

/* ---------- errata ---------- */
function buildErrata(view) {
  view.innerHTML = '<h1>Slips found in the notes</h1><p>Places where the printed notes appear to have a typo, a sign or factor error, or a convention clash, with the reasoning. These checks are not part of the original notes, so anything important should be confirmed with the lecturer.</p>';
  DATA.toc.forEach(c => {
    let sec = 'ch' + c.n, first = true;
    $$('#ch' + c.n + ' h2[id], #ch' + c.n + ' h3[id], #ch' + c.n + ' .box.check').forEach(n => {
      if (n.tagName === 'H2' || n.tagName === 'H3') { sec = n.id; return; }
      if (first) { view.appendChild(el('h4', {}, `Part ${c.n}: ${c.title}`)); first = false; }
      const copy = n.cloneNode(true);
      $$('[data-done]', copy).forEach(m => { const tex = m.querySelector('annotation'); m.removeAttribute('data-done'); if (tex) m.textContent = tex.textContent; });
      copy.appendChild(el('p', { class: 'small' }, `<a href="#${sec}">Read it in context</a>`));
      view.appendChild(copy);
    });
  });
}

/* ---------- search ---------- */
let index = null;
function buildIndex() {
  index = [];
  DATA.toc.forEach(c => {
    let cur = { id: 'ch' + c.n, ch: c.n, title: c.title, text: '' };
    index.push(cur);
    [...$('#ch' + c.n).children].forEach(node => {
      if (/^H[23]$/.test(node.tagName)) { cur = { id: node.id, ch: c.n, title: secInfo[node.id].title, text: '' }; index.push(cur); return; }
      if (['pager', 'quizslot', 'mm', 'flowfig'].some(c => node.classList.contains(c))) return;
      const copy = node.cloneNode(true);
      $$('.dm,svg,.widget', copy).forEach(x => x.remove());
      $$('.m', copy).forEach(x => x.textContent = ' ⋯ ');
      $$('p,li,td,th,summary,figcaption,div', copy).forEach(x => x.append(' '));
      cur.text += ' ' + copy.textContent;
    });
  });
  index.forEach(s => { const d = el('div', {}, s.title); $$('.m', d).forEach(m => m.textContent = ''); s.plain = d.textContent; s.low = (s.plain + ' ' + s.text).toLowerCase().replace(/[‐‑]/g, '-'); });
}
let before = 'home';
function search(q) {
  const view = $('#find');
  q = q.trim().toLowerCase();
  if (q.length < 2) { if (current === 'find') show(before); return; }
  if (!index) buildIndex();
  if (current !== 'find') before = current;
  const terms = q.split(/\s+/);
  const hits = index.filter(s => terms.every(t => s.low.includes(t)))
    .map(s => ({ s, score: terms.reduce((a, t) => a + (s.plain.toLowerCase().includes(t) ? 20 : 0) + Math.min(10, s.low.split(t).length - 1), 0) }))
    .sort((a, b) => b.score - a.score).slice(0, 30);
  const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  view.innerHTML = `<h1>Search</h1><p class="small">${hits.length} section${hits.length === 1 ? '' : 's'} for “${esc(q)}”</p>` + hits.map(({ s }) => {
    const text = s.text.replace(/\s+/g, ' '), at = Math.max(0, text.toLowerCase().indexOf(terms[0]) - 60);
    return `<a class="hit" href="#${s.id}"><b>Part ${s.ch} · ${s.title}</b><span>…${esc(text.slice(at, at + 180))}…</span></a>`;
  }).join('');
  current = 'find';
  $$('#main > *').forEach(v => v.hidden = v.id !== 'find');
  renderMath(view);
  window.scrollTo(0, 0);
}

/* ---------- boot ---------- */
const builders = { home: buildHome, maps: buildMaps, formulas: buildFormulas, glossary: buildGlossary, practice: buildPractice, flashcards: buildCards, errata: buildErrata };
DATA.toc.forEach(c => builders['ch' + c.n] = chapterBuilder(c));
function closeMenu() { $('#side').classList.remove('open'); $('#scrim').hidden = true; $('#menu').setAttribute('aria-expanded', 'false'); }
function boot() {
  $('#menu').onclick = () => { const o = $('#side').classList.toggle('open'); $('#scrim').hidden = !o; $('#menu').setAttribute('aria-expanded', o); };
  $('#scrim').onclick = closeMenu;
  const root = document.documentElement;
  const saved = store.get('theme', null);
  if (saved) root.dataset.theme = saved;
  $('#theme').onclick = () => {
    const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    root.dataset.theme = dark ? 'light' : 'dark'; store.set('theme', root.dataset.theme);
  };
  const setHl = on => { document.body.classList.toggle('nohl', !on); $('#hl').setAttribute('aria-pressed', on); };
  setHl(store.get('hl', true));
  $('#hl').onclick = () => { const on = document.body.classList.contains('nohl'); setHl(on); store.set('hl', on); };
  let timer;
  $('#q').oninput = e => { clearTimeout(timer); timer = setTimeout(() => search(e.target.value), 180); };
  // a link to the page already shown does not fire hashchange
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (a && a.getAttribute('href') === location.hash) { e.preventDefault(); current = ''; route(); }
    if (a && $('#q').value) $('#q').value = '';
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
  window.addEventListener('hashchange', route);
  route();
}
