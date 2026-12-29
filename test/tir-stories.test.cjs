// TIR 2026 innovator stories (src/data/tir-stories/, wired 2026-11-23): one page per venture at /stories/<slug> in the
// founder-story layout, linked from its Innovations card on the portfolio. A draft without a hero picture, or marked
// "hold": true, is not built and its card stays as it was; the build never breaks on either.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const TIR_DIR = path.join(ROOT, 'src', 'data', 'tir-stories');
const TIR = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'data', 'tir-2026.json'), 'utf8'));
const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));

// Which stories should be built, worked out from the files the same way the page module does.
const heroes = fs.existsSync(path.join(TIR_DIR, 'heroes.json')) ? read(path.join(TIR_DIR, 'heroes.json')) : {};
const expected = (slug) => {
  const f = path.join(TIR_DIR, slug + '.json');
  if (!fs.existsSync(f)) return false;
  const s = read(f);
  const hero = s.hero || heroes[s.slug];
  return !s.hold && !!(hero && hero.image && fs.existsSync(path.join(ROOT, 'public', hero.image.replace(/^\//, ''))));
};

test('every TIR card has a story file with the same slug', () => {
  for (const t of TIR) assert.ok(fs.existsSync(path.join(TIR_DIR, t.slug + '.json')), t.slug);
});

test('TIR stories with a hero are built and linked from their Innovations card; the rest are not', () => {
  execFileSync(process.execPath, ['tools/build.cjs'], { cwd: ROOT, stdio: 'pipe' });
  const portfolio = fs.readFileSync(path.join(ROOT, 'dist', 'portfolio', 'index.html'), 'utf8');
  for (const t of TIR) {
    const page = path.join(ROOT, 'dist', 'stories', t.slug, 'index.html');
    if (expected(t.slug)) {
      assert.ok(fs.existsSync(page), 'built: ' + t.slug);
      const html = fs.readFileSync(page, 'utf8');
      assert.match(html, /TIR 2026 · Innovator/, t.slug);
      assert.match(html, /Next TIR story|More innovators/, t.slug + ': next card stays among TIR stories');
      assert.ok(portfolio.includes(`href="/stories/${t.slug}"`), 'card links: ' + t.slug);
    } else {
      assert.ok(!fs.existsSync(page), 'not built: ' + t.slug);
      assert.ok(!portfolio.includes(`href="/stories/${t.slug}"`), 'card not linked: ' + t.slug);
    }
  }
});

// User (2026-12-26): stories link to articles only and never say where the facts were collected.
test('story pages do not show registries, presentations, PDFs or review notes as sources', () => {
  const dir = path.join(ROOT, 'dist', 'stories');
  for (const slug of fs.readdirSync(dir)) {
    const f = path.join(dir, slug, 'index.html');
    if (!fs.existsSync(f)) continue;
    const html = fs.readFileSync(f, 'utf8');
    const from = html.indexOf('data-screen-label="Header"'), to = html.indexOf('data-screen-label="Footer"');
    assert.ok(from > -1 && to > from, `${slug}: page markers not found`);
    const article = html.slice(from, to);
    assert.doesNotMatch(article, /tracxn|tofler|thecompanycheck|indiafilings|registerkaro|cbinsights|crunchbase|docs\.google|\.pdf"|cohort presentation|TIR 2026 presentation|final presentation|founder review|published sources|updated story, |startup portfolio\. <a|<a [^>]*><\/a>/i, slug);
  }
});

// User (2026-12-29): people without a photo show as name and role in their own row, never as an initials tile.
test('story team rows never mix photos with missing ones', () => {
  const dir = path.join(ROOT, 'dist', 'stories');
  let rows = 0;
  for (const slug of fs.readdirSync(dir)) {
    const f = path.join(dir, slug, 'index.html');
    if (!fs.existsSync(f)) continue;
    for (const row of fs.readFileSync(f, 'utf8').split('<div data-people').slice(1).map((x) => x.split('\n      </div>')[0])) {
      rows++;
      const cards = row.split('flex-direction:column;gap:10px').length - 1, photos = row.split('<img ').length - 1;
      assert.ok(cards > 0 && (photos === 0 || photos === cards), `${slug}: ${photos} photos for ${cards} people`);
      assert.doesNotMatch(row, /aria-hidden/, slug);
    }
  }
  assert.ok(rows > 30, 'team rows found');
  assert.match(fs.readFileSync(path.join(dir, 'open-science-stack', 'index.html'), 'utf8'), /<img [^>]*alt="Prof\. Bharadwaj Amrutur"/);
});

test('a TIR story with no hero or on hold is skipped without breaking the build', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tir-'));
  const base = read(path.join(TIR_DIR, 'adwiser.json'));
  const hero = { image: '/assets/art/prog-tir.jpg', alt: 'Placeholder', caption: 'Placeholder.' };
  fs.writeFileSync(path.join(dir, 'adwiser.json'), JSON.stringify({ ...base, slug: 'adwiser', hero }));
  fs.writeFileSync(path.join(dir, 'axd.json'), JSON.stringify({ ...base, slug: 'axd', company: 'AxD', hero: null }));
  fs.writeFileSync(path.join(dir, 'rosa-tech.json'), JSON.stringify({ ...base, slug: 'rosa-tech', company: 'ROSA Tech', hero, hold: true, holdReason: 'test' }));
  fs.writeFileSync(path.join(dir, 'README-batch1.md'), '# not a story');
  const code = `const s = require('./src/pages/stories.cjs');
    const routes = s.map((p) => p.route).filter((r) => /\\/stories\\/(adwiser|axd|rosa-tech)$/.test(r));
    const html = s.find((p) => p.route === '/stories/adwiser').html();
    const pf = require('./src/pages/portfolio.cjs').html();
    console.log(JSON.stringify({ routes, tir: s.tir.map((x) => x.slug), tag: html.includes('TIR 2026 · Innovator'), more: html.includes('More innovators'),
      links: ['adwiser', 'axd', 'rosa-tech'].filter((x) => pf.includes('href="/stories/' + x + '"')) }));`;
  const r = spawnSync(process.execPath, ['-e', code], { cwd: ROOT, env: { ...process.env, ARTPARK_TIR_DIR: dir }, encoding: 'utf8' });
  fs.rmSync(dir, { recursive: true, force: true });
  assert.equal(r.status, 0, r.stderr);
  const out = JSON.parse(r.stdout.trim().split('\n').pop());
  assert.deepEqual(out.routes, ['/stories/adwiser']);
  assert.deepEqual(out.tir, ['adwiser']);
  assert.ok(out.tag && out.more, 'only one TIR story: its end card leads back to the portfolio');
  assert.deepEqual(out.links, ['adwiser']);
  assert.match(r.stderr, /not built yet, no hero picture: axd/);
  assert.match(r.stderr, /on hold, not built: rosa-tech \(test\)/);
});

test('the Versor Robotics TIR story is not redirected away', () => {
  const v = read(path.join(ROOT, 'vercel.json'));
  assert.ok(!v.redirects.some((r) => r.source === '/stories/versor-robotics'));
});
