// Assembles the chapter fragments in src/chapters into dist/index.html and validates every formula.
const fs = require('fs'), path = require('path');
const katex = require('katex');
const root = path.join(__dirname, 'src');
const dist = path.join(__dirname, 'dist');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const macros = { '\\d': '\\mathrm{d}', '\\vb': '\\mathbf{#1}', '\\pd': '\\partial', '\\Lie': '\\mathcal{L}', '\\dddot': '\\overset{...}{#1}' };
const errors = [];
let nMath = 0;
const quizzes = [], cards = [], formulas = [], symbols = [];

function check(tex, display, where) {
  nMath++;
  try { katex.renderToString(tex, { displayMode: display, throwOnError: true, strict: 'ignore', macros: Object.assign({}, macros) }); }
  catch (e) { errors.push(where + ': ' + e.message.slice(0, 160) + ' :: ' + tex.slice(0, 90)); }
}

function math(html, where, ctx) {
  html = html.replace(/\$\$(?:@([^@]*)@)?([\s\S]*?)\$\$/g, (_, label, tex) => {
    tex = tex.trim();
    check(tex, true, where);
    if (label && ctx) formulas.push({ ch: ctx.ch, sec: ctx.sec, label, tex });
    return `<div class="dm${label ? ' keyeq' : ''}"${label ? ` data-label="${esc(label)}"` : ''}>${esc(tex)}</div>`;
  });
  return html.replace(/(?<!\\)\$((?:[^$\\]|\\[\s\S])+?)\$/g, (_, tex) => { check(tex, false, where); return `<span class="m">${esc(tex)}</span>`; })
             .replace(/\\\$/g, '$');
}

const links = [];
const target = line => {
  const m = line.match(/^(.*?)(?:\s+@@\s+(\S+))?$/);
  if (m[2]) links.push(m[2]);
  return [m[1].trim(), m[2]];
};
// "= title :: big idea", "# branch @@ section", "- leaf @@ section", "* overarching idea"
function mindmap(src, label) {
  let centre = '', idea = '';
  const branches = [], ideas = [];
  for (const line of src.trim().split('\n')) {
    const k = line[0], rest = line.slice(2);
    if (k === '=') [centre, idea] = rest.split(' :: ');
    else if (k === '#') branches.push({ t: target(rest), leaves: [] });
    else if (k === '-' && branches.length) branches[branches.length - 1].leaves.push(target(rest));
    else if (k === '*') ideas.push(rest);
    else errors.push(label + ' mind map line: ' + line);
  }
  const link = ([text, id]) => id ? `<a href="#${id}">${text}</a>` : `<span>${text}</span>`;
  const half = Math.ceil(branches.length / 2);
  const branch = (b, i) => `<div class="mmb c${i % 7 + 1}"><div class="mmhead"><span class="mmn">${i + 1}</span>${link(b.t)}</div><ul>${b.leaves.map(l => `<li>${link(l)}</li>`).join('')}</ul></div>`;
  return `<figure class="mm"><div class="mmtools"><button type="button" data-act="recall" aria-pressed="false">Recall mode</button></div><div class="mmstage"><svg class="wires" aria-hidden="true"></svg>` +
    `<div class="mmcentre"><b>${centre}</b><span>${idea}</span></div>` +
    `<div class="mmcol left">${branches.slice(0, half).map(branch).join('')}</div><div class="mmcol right">${branches.slice(half).map((b, i) => branch(b, i + half)).join('')}</div></div>` +
    `<div class="mmideas"><p class="bt">Overarching ideas</p><ul>${ideas.map(t => `<li>${t}</li>`).join('')}</ul></div></figure>`;
}
// "id: text", "id?: question", "id*: outcome" and "from > to : condition"
function flowchart(title, src, label) {
  const nodes = new Map(), edges = [];
  for (const line of src.trim().split('\n')) {
    let m;
    if ((m = line.match(/^(\w+)\s*>\s*(\w+)(?:\s+:\s+(.*))?$/))) edges.push({ a: m[1], b: m[2], when: m[3] });
    else if ((m = line.match(/^(\w+)([?*]?):\s+(.*)$/))) nodes.set(m[1], { kind: m[2], t: target(m[3]), row: 0, when: [] });
    else errors.push(label + ' flow line: ' + line);
  }
  for (const e of edges) { if (!nodes.has(e.a) || !nodes.has(e.b)) { errors.push(`${label} flow edge ${e.a}>${e.b}`); return ''; } if (e.when) nodes.get(e.b).when.push(e.when); }
  for (let pass = 0; pass < nodes.size; pass++) for (const e of edges) nodes.get(e.b).row = Math.max(nodes.get(e.b).row, nodes.get(e.a).row + 1);
  const rows = [];
  for (const [id, n] of nodes) (rows[n.row] = rows[n.row] || []).push([id, n]);
  const node = ([id, n]) => {
    const inner = (n.when.length ? `<em>${n.when.join(', ')}</em>` : '') + `<span>${n.t[0]}</span>`;
    const cls = 'fn' + (n.kind === '?' ? ' ask' : n.kind === '*' ? ' res' : '');
    return n.t[1] ? `<a class="${cls}" data-id="${id}" href="#${n.t[1]}">${inner}</a>` : `<div class="${cls}" data-id="${id}">${inner}</div>`;
  };
  return `<figure class="flowfig"><p class="bt">Flowchart: ${title}</p><div class="fstage" data-edges="${edges.map(e => e.a + '>' + e.b).join(' ')}"><svg class="wires" aria-hidden="true"></svg>${rows.map(r => `<div class="frow">${r.map(node).join('')}</div>`).join('')}</div></figure>`;
}

const files = fs.readdirSync(path.join(root, 'chapters')).filter(f => f.endsWith('.html')).sort();
const chapters = {};
for (const f of files) {
  const n = +f.match(/ch(\d)/)[1];
  (chapters[n] = chapters[n] || []).push(read('chapters/' + f));
}
const figs = require('./src/figs.js');
const toc = [];
let body = '';
const missing = new Set();

for (const n of Object.keys(chapters).map(Number).sort()) {
  let src = chapters[n].join('\n');
  const head = src.match(/<chapter title="([^"]*)" pages="([^"]*)">/);
  src = src.replace(/<chapter [^>]*>/, '');
  const entry = { n, title: head[1], pages: head[2], secs: [] };
  toc.push(entry);
  // walk headings so that cards, formulas and symbols know their section
  const parts = src.split(/(?=<h[23] id=)/);
  let out = '', sec = { id: 'ch' + n, title: head[1] };
  for (let part of parts) {
    const h = part.match(/^<h([23]) id="([^"]+)">([\s\S]*?)<\/h\1>/);
    if (h) { sec = { id: h[2], title: h[3] }; entry.secs.push({ id: h[2], level: +h[1], title: h[3] }); }
    const ctx = { ch: n, sec: sec.id };
    part = part.replace(/<nota>([\s\S]*?)<\/nota>/g, (_, b) => {
      const rows = b.trim().split('\n').map(l => l.split(' :: '));
      rows.forEach(r => { if (r.length < 2) errors.push(`ch${n} nota row: ${r[0]}`); symbols.push({ ch: n, sec: sec.id, s: r[0], m: r[1] || '', w: r[2] || '' }); });
      return `<div class="nota"><p class="bt">Notation</p><div class="tw"><table><thead><tr><th>Symbol</th><th>What it stands for</th><th>Why it matters</th></tr></thead><tbody>` +
        rows.map(r => `<tr><td>${r[0]}</td><td>${r[1] || ''}</td><td>${r[2] || ''}</td></tr>`).join('') + '</tbody></table></div></div>';
    });
    part = part.replace(/<quiz>([\s\S]*?)<\/quiz>/g, (_, b) => {
      let q = null;
      for (const l of b.trim().split('\n')) {
        const k = l[0], t = l.slice(2).trim();
        if (k === '?') { q = { ch: n, sec: sec.id, q: t, o: [], e: '' }; quizzes.push(q); }
        else if (k === '+') q.o.push([t, 1]);
        else if (k === '-') q.o.push([t, 0]);
        else if (k === '>') q.e = t;
      }
      return `<div class="quizslot" data-sec="${sec.id}"></div>`;
    });
    part = part.replace(/<cards>([\s\S]*?)<\/cards>/g, (_, b) => {
      for (const l of b.trim().split('\n')) { const [a, c] = l.split(' || '); if (!c) errors.push(`ch${n} card: ${l}`); cards.push({ ch: n, sec: sec.id, f: a, b: c }); }
      return '';
    });
    part = part.replace(/<mindmap>([\s\S]*?)<\/mindmap>/g, (_, b) => mindmap(b, 'ch' + n));
    part = part.replace(/<flow title="([^"]*)">([\s\S]*?)<\/flow>/g, (_, t, b) => flowchart(t, b, 'ch' + n + ' ' + sec.id));
    part = part.replace(/<fig name="([^"]+)">([\s\S]*?)<\/fig>/g, (_, name, cap) => {
      if (!figs[name]) { missing.add(name); return ''; }
      return `<figure id="fig-${name}"><div class="figbody">${figs[name]()}</div><figcaption>${cap}</figcaption></figure>`;
    });
    part = part.replace(/<widget name="([^"]+)">([\s\S]*?)<\/widget>/g, (_, name, cap) =>
      `<figure class="lab"><p class="bt">Interactive</p><div class="widget" data-w="${name}"></div><figcaption>${cap}</figcaption></figure>`);
    out += math(part, 'ch' + n + ' ' + sec.id, ctx);
  }
  entry.secs.forEach(s => s.title = math(s.title, 'toc'));
  body += `<article class="chapter" id="ch${n}" hidden><header class="chead"><p class="eyebrow">Part ${n} · lecture pages ${entry.pages}</p><h1>${entry.title}</h1></header>${out}<nav class="pager"></nav></article>\n`;
}

const conv = s => math(s, 'data');
const courseMap = conv(mindmap(read('course-map.txt'), 'course'));
const data = {
  courseMap,
  toc,
  quizzes: quizzes.map(q => ({ ...q, q: conv(q.q), o: q.o.map(o => [conv(o[0]), o[1]]), e: conv(q.e) })),
  cards: cards.map(c => ({ ...c, f: conv(c.f), b: conv(c.b || '') })),
  formulas,
  symbols: symbols.map(s => ({ ...s, s: conv(s.s), m: conv(s.m), w: conv(s.w) })),
};

for (const id of new Set(links)) if (!body.includes(`id="${id}"`)) errors.push('diagram link to a missing section: ' + id);

const page = read('shell.html')
  .replace('/*CSS*/', () => read('style.css'))
  .replace('<!--CHAPTERS-->', () => body)
  .replace('/*DATA*/', () => 'const DATA=' + JSON.stringify(data).replace(/</g, '\\u003c') + ';const MACROS=' + JSON.stringify(macros) + ';')
  .replace('/*APP*/', () => 'const K=(function(){const module={exports:{}};\n' + read('figs/lib.js') + '\nreturn module.exports})();\n' + read('app.js') + '\n' + read('widgets.js') + '\nboot();');
fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(path.join(dist, 'vendor/katex'), { recursive: true });
fs.writeFileSync(path.join(dist, 'index.html'), page);
// self-host KaTeX so the deployed site does not depend on a CDN
const kx = path.dirname(require.resolve('katex/package.json'));
for (const f of ['dist/katex.min.css', 'dist/katex.min.js', 'dist/fonts', 'LICENSE'])
  fs.cpSync(path.join(kx, f), path.join(dist, 'vendor/katex', path.basename(f)), { recursive: true });
console.log(`chapters ${toc.length}, sections ${toc.reduce((a, c) => a + c.secs.length, 0)}, formulas ${nMath}, key ${formulas.length}, symbols ${symbols.length}, quiz ${quizzes.length}, cards ${cards.length}, ${(page.length / 1e6).toFixed(2)} MB`);
if (missing.size) console.log('MISSING FIGS: ' + [...missing].join(' '));
if (errors.length) console.log('ERRORS ' + errors.length + '\n' + errors.slice(0, 40).join('\n'));
// a broken formula or missing figure stops the deployment
if (missing.size || errors.length) process.exitCode = 1;
