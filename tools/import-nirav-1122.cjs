// Imports the pages the manager changed in his design canvas on 2026-11-22 (static export, artpark-site/) verbatim,
// the same way as tools/import-nirav-1120.cjs: the Programs overview (five programs, one row each, new RDI picture)
// and ArtLabs (new intro, painted hero, four "What we are building" cards).
// His export carries a full copy of the site, but every other page in it is an older snapshot (founder stories,
// careers and events from before our later fixes), so only these two pages are taken. Social Impact in the export is
// identical to the 2026-11-20 import. The site's own CSS and JS stay ours.
// Assets the pages use that public/ does not have yet are copied from the export.
// Usage: node tools/import-nirav-1122.cjs "<path to artpark-site>"
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'src', 'data', 'nirav-pages');
const SRC = process.argv[2];
if (!SRC) { console.error('Usage: node tools/import-nirav-1122.cjs "<artpark-site folder>"'); process.exit(1); }

const PAGES = [
  ['programs', '/about/programs', 'about/programs/index.html'],
  ['artlabs', '/about/programs/artlabs', 'about/programs/artlabs/index.html'],
];
const unescape = (t) => t.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const ours = (t) => t.split('https://artparkin.vercel.app/').join('/').replace(/((?:href|src)="\/[^"#?]*?)\/(?=["#?])/g, '$1');

for (const [slug, route, file] of PAGES) {
  const html = fs.readFileSync(path.join(SRC, file), 'utf8').replace(/\r/g, '');
  const start = html.indexOf('</header>\n</div>\n'), end = html.indexOf('\n<footer');
  if (start < 0 || end < 0) throw new Error('layout not found: ' + file);
  const body = ours(html.slice(start + '</header>\n</div>\n'.length, end));
  const style = (html.slice(0, html.indexOf('</head>')).match(/<style>([\s\S]*?)<\/style>/) || [])[1] || '';
  let tail = (html.slice(html.lastIndexOf('<script src=')).match(/<\/script>\n(<script>[\s\S]*?<\/script>)/) || [])[1] || '';
  for (const m of html.matchAll(/<script src="(\/js\/inline\/[\w.-]+\.js)"><\/script>/g)) tail += `<script>${fs.readFileSync(path.join(SRC, m[1]), 'utf8').trim()}</script>`;
  const bodyAttrs = (html.match(/<body([^>]*)>/) || [])[1].trim();
  for (const m of new Set((body + style).match(/\/assets\/[\w./-]+\.(?:webp|png|jpe?g|svg|gif)/g) || [])) {
    const dest = path.join(ROOT, 'public', m);
    if (fs.existsSync(dest)) continue;
    const from = path.join(SRC, m);
    if (!fs.existsSync(from)) throw new Error('asset missing from the export and public/: ' + m + ' (' + file + ')');
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(from, dest);
    console.log('copied', m);
  }
  fs.writeFileSync(path.join(OUT, slug + '.html'), body);
  fs.writeFileSync(path.join(OUT, slug + '.json'), JSON.stringify({
    route,
    title: unescape(html.match(/<title>([^<]*)<\/title>/)[1]),
    description: unescape((html.match(/<meta name="description" content="([^"]*)">/) || [])[1] || ''),
    style: ours(style.replace(/^\s*body\{margin:0\}\s*/, '').trim()),
    bodyAttrs,
    tail: ours(tail),
    source: 'Manager, design canvas static export (artpark-website-export.zip, 2026-11-22)',
  }, null, 2) + '\n');
  console.log('imported', route, '·', (body.length / 1024).toFixed(0) + ' KB', tail ? '· inline script' : '');
}
