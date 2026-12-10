// Imports the three pages the manager redesigned in his design canvas (static export at
// /Users/apple/Downloads/artpark-pages): the rebuilt Our Team (replaces the current one, adds the Hub Governing
// Board section) and the new Careers landing and Sign in pages. Same mechanism as tools/import-nirav-1122.cjs:
// each page's body (between the site header and footer), its head <style>, <body> attributes and trailing inline
// script go to src/data/nirav-pages/; src/pages/nirav-pages.cjs serves them inside our header and footer.
// Usage: node tools/import-nirav-careers-signin-team.cjs "<path to artpark-pages>"
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'src', 'data', 'nirav-pages');
const SRC = process.argv[2] || '/Users/apple/Downloads/artpark-pages';

const PAGES = [
  ['team', '/about/team', 'about/team/index.html'],
  ['careers', '/careers', 'careers/index.html'],
  ['sign-in', '/sign-in', 'sign-in/index.html'],
];
const unescape = (t) => t.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const ours = (t) => t.split('https://artparkin.vercel.app/').join('/').replace(/((?:href|src)="\/[^"#?]*?)\/(?=["#?])/g, '$1');

for (const [slug, route, file] of PAGES) {
  const html = fs.readFileSync(path.join(SRC, file), 'utf8').replace(/\r/g, '');
  const start = html.indexOf('</header>\n</div>\n'), end = html.indexOf('\n<footer');
  if (start < 0 || end < 0) throw new Error('layout not found: ' + file);
  const body = ours(html.slice(start + '</header>\n</div>\n'.length, end));
  const style = (html.slice(0, html.indexOf('</head>')).match(/<style>([\s\S]*?)<\/style>/) || [])[1] || '';
  // Any inline <script> blocks after the footer (e.g. the sign-in show/hide-password toggle).
  const afterFooter = html.slice(html.indexOf('</footer>'));
  const tail = (afterFooter.match(/<script>[\s\S]*?<\/script>/g) || []).join('');
  const bodyAttrs = (html.match(/<body([^>]*)>/) || [])[1].trim();
  for (const m of new Set((body + style).match(/\/assets\/[\w./-]+\.(?:webp|png|jpe?g|svg|gif)/g) || [])) {
    const dest = path.join(ROOT, 'public', m);
    if (fs.existsSync(dest)) continue;
    const from = path.join(SRC, m);
    if (!fs.existsSync(from)) { console.warn('MISSING asset in export and public/:', m, '(' + file + ')'); continue; }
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
    source: 'Manager, design canvas static export (artpark-pages, 2026-12-10)',
  }, null, 2) + '\n');
  console.log('imported', route, '·', (body.length / 1024).toFixed(0) + ' KB', bodyAttrs ? '· body ' + bodyAttrs : '', tail ? '· inline script(' + tail.length + 'b)' : '');
}
