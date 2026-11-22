// Build: copies public/ into dist/, renders every page in src/pages to dist/<route>/index.html,
// then rewrites every artpark.in link to its local page (src/data/urlmap.cjs). Fails on unmapped links.
// Usage: node tools/build.cjs
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const PAGES = path.join(ROOT, 'src', 'pages');

fs.rmSync(DIST, { recursive: true, force: true });
fs.cpSync(path.join(ROOT, 'public'), DIST, { recursive: true });

const pages = [];
for (const file of fs.readdirSync(PAGES).filter((f) => f.endsWith('.cjs')).sort()) {
  const mod = require(path.join(PAGES, file));
  for (const p of (Array.isArray(mod) ? mod : [mod])) pages.push(p);
}
const routes = new Set(pages.map((p) => p.route));
const { rewriteArtparkLinks } = require(path.join(ROOT, 'src', 'rewrite-links.cjs'));
// Two-tone titles (src/data/titles.cjs): turned back on 2026-10-29 at the user's request.
const twoTone = require(path.join(ROOT, 'src', 'data', 'titles.cjs'));

// Small phones (320 px, e.g. iPhone SE 1st gen): a grid column with a fixed minimum such as minmax(300px,1fr) is wider
// than the screen once the 24 px page margins are taken off, and the page scrolls sideways. min(…,100%) lets the column
// shrink to the space there is; wherever the minimum fits, the layout is exactly as designed. Applied to the built pages
// and the copied CSS, so the manager's imported markup stays verbatim.
const fitGrid = (s) => s.replace(/minmax\((\d+)px,\s*1fr\)/g, 'minmax(min($1px,100%),1fr)');
for (const dir of ['css', '_ds']) {
  for (const f of fs.readdirSync(path.join(DIST, dir)).filter((x) => x.endsWith('.css'))) {
    const file = path.join(DIST, dir, f);
    fs.writeFileSync(file, fitGrid(fs.readFileSync(file, 'utf8')));
  }
}

const unmapped = new Set();
for (const p of pages) {
  let html = fitGrid(twoTone(p.html()));
  html = rewriteArtparkLinks(html, routes, unmapped, `${p.route}: `);
  const out = p.out ? path.join(DIST, p.out) : p.route === '/' ? path.join(DIST, 'index.html') : path.join(DIST, p.route, 'index.html');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
}
fs.writeFileSync(path.join(DIST, 'routes.json'), JSON.stringify([...routes].sort(), null, 2));
if (unmapped.size) { console.error('Unmapped artpark.in links:\n' + [...unmapped].join('\n')); process.exitCode = 1; }
console.log(`Built ${routes.size} pages.`);
