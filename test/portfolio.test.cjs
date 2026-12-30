// Portfolio matches the ARTPARK Start Up portfolio 2026 (36 startups), with the user-approved domains.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const C = require('../src/data/content.cjs');

const DOMAINS = {
  'Advanced Manufacturing': ['twara-robotics', 'kinesthetiq', 'nextoar', 'flo-mobility', 'contrivation-labs', 'spacyphy', 'sakar-robotics', 'open-science-stack', 'scivision-ai', 'yaanendriya', 'acceleration-robotics', 'dexsent-robotics', 'uncharted-ai', 'strider-robotics'],
  'Defence & Aerospace': ['comrado-aerospace', 'yaanendriya', 'algobotix', 'automind-dynamics', 'algofet', 'guerin-technologies', 'hyflex-mobility', 'vishvasys-aerospace', 'q-axis-motors', 'idle-robotics', 'a-thon'],
  'Space Tech': ['astrome', 'qosmic'],
  MedTech: ['strideaide', 'charukesi-health', 'floaid', 'venomics-ai', 'open-science-stack', 'udot'],
  Others: ['zenteiq', 'rootsgoods', 'edgeverse', 'arborum-labs', 'nxtqube'],
};
const ALL = [...new Set(Object.values(DOMAINS).flat())].sort();

test('exactly the 36 startups of the 2026 portfolio', () => {
  assert.equal(ALL.length, 36);
  assert.deepEqual(C.portfolio.map((c) => c.slug).sort(), ALL);
});

test('domains: the approved mapping, 1–2 each, in the domain list', () => {
  assert.deepEqual(C.DOMAIN_LIST, Object.keys(DOMAINS));
  for (const c of C.portfolio) {
    assert.ok(c.domains.length >= 1 && c.domains.length <= 2, c.slug);
    assert.ok(c.domains.every((d) => C.DOMAIN_LIST.includes(d)), c.slug);
    assert.equal(c.programme, '');
  }
  for (const [d, slugs] of Object.entries(DOMAINS)) {
    assert.deepEqual(C.portfolio.filter((c) => c.domains.includes(d)).map((c) => c.slug).sort(), [...slugs].sort(), d);
  }
});

test('new startups use the PDF copy; existing cards keep theirs; every logo exists', () => {
  const by = Object.fromEntries(C.portfolio.map((c) => [c.slug, c]));
  assert.equal(by['idle-robotics'].oneLiner, 'GPS-independent navigation for robots and drones, using sensor fusion and on-device AI.');
  // Founder review, November 2026: Venomics AI and Arborum Labs sent their own wording.
  assert.equal(by['venomics-ai'].oneLiner, 'Venoms to Drugs. From Nature’s Deadliest Secrets to Humanity’s Next Medicine.');
  assert.equal(by['arborum-labs'].oneLiner, 'World Model for Complex Networks. Arborum builds world models that understand and anticipate the behaviour of complex infrastructure networks for critical decisions.');
  assert.equal(by['arborum-labs'].website, 'https://arborum.ai/');
  assert.equal(by['acceleration-robotics'].oneLiner, 'Hardware brains that speed up a robot’s operation.');
  for (const c of C.portfolio) assert.ok(fs.existsSync(path.join(ROOT, 'public', c.logo)), c.logo);
});

test('home rail keeps 8 founders, none removed', () => {
  const s = require('../src/data/stories.json');
  assert.equal(s.rail.length, 8);
  const slugs = s.rail.map((r) => r.slug);
  assert.ok(!slugs.includes('niral-networks'));
  assert.ok(slugs.every((slug) => ALL.includes(slug)));
});

test('no link or file for a removed startup anywhere in the built site', () => {
  execFileSync(process.execPath, ['tools/build.cjs'], { cwd: ROOT, stdio: 'pipe' });
  const dist = path.join(ROOT, 'dist');
  const hits = [];
  for (const f of fs.readdirSync(dist, { recursive: true })) {
    // Versor Robotics left the startup list on 2026-10-29 but is a Technology Innovator in Residence of the 2026 cohort
    // (cohort presentation V3): its TIR card, logo, TIR story page and painted hero are allowed (2026-11-23).
    if (/niral-networks|velastra/.test(f)) hits.push(f);
    if (f.endsWith('.html') && /niral-networks|stories\/velastra/.test(fs.readFileSync(path.join(dist, f), 'utf8'))) hits.push(f + ' (content)');
  }
  assert.deepEqual(hits, []);
  const cards = fs.readFileSync(path.join(dist, 'portfolio', 'index.html'), 'utf8').split(' data-company ').slice(1);
  assert.ok(!cards.some((c) => /^data-programme-of="Startups"/.test(c) && /Versor/.test(c.slice(0, 2500))), 'Versor is not a startup card');
  const v = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
  for (const s of ['niral-networks', 'velastra']) assert.ok(v.redirects.some((r) => r.source === `/stories/${s}` && r.destination === '/portfolio'), s);
  // Its TIR story replaces the old redirect.
  assert.ok(!v.redirects.some((r) => r.source === '/stories/versor-robotics'), 'no redirect hides the Versor TIR story');
});

test('portfolio floating logos are the six chosen startups', () => {
  const html = fs.readFileSync(path.join(ROOT, 'dist', 'portfolio', 'index.html'), 'utf8');
  const stage = html.match(/<div class="float-stage"[\s\S]*?<\/div><\/div>/)[0];
  assert.deepEqual([...stage.matchAll(/<img src="\/assets\/logos\/([^".]+)/g)].map((m) => m[1]), ['twara-robotics', 'comrado-aerospace', 'yaanendriya', 'astrome', 'uncharted-ai', 'strider-robotics']);
});

// ---- task 4: layout ----
// Manager (2026-11-19 design): programmes All / Innovations / Startups / Social; A-Thon not listed (35 cards).
test('portfolio page: programme switch, domain sidebar with counts, 35 cards, no old sector filter', () => {
  execFileSync(process.execPath, ['tools/build.cjs'], { cwd: ROOT, stdio: 'pipe' });
  const html = fs.readFileSync(path.join(ROOT, 'dist', 'portfolio', 'index.html'), 'utf8');
  assert.equal((html.match(/data-domain="/g) || []).length, 6);
  assert.deepEqual([...html.matchAll(/data-programme="([^"]+)"/g)].map((m) => m[1]), ['All', 'Innovations', 'Startups']); // Nirav (2026-11-22): Social removed for now
  assert.ok(!html.includes('data-sector-filter'));
  // 35 startups plus the 23 Technology Innovators in Residence (the 2026 cohort of 18, Pakketa, added 2026-12-08,
  // AutoSpacelab and Project NAAD, added 2026-12-30, and SolveVia and FSTEERx, added 2026-12-30).
  assert.equal((html.match(/data-company /g) || []).length, 58);
  assert.equal((html.match(/data-programme-of="Startups"/g) || []).length, 35);
  assert.equal((html.match(/data-programme-of="Innovations"/g) || []).length, 23);
  assert.match(html, /<span data-pcount class="pf-count">58 in the portfolio</);
  assert.ok(!html.includes('href="/stories/a-thon"'), 'A-Thon not listed');
  // Nirav (2026-11-20): A-Thon is no longer with ARTPARK; no story page, the old address goes to the portfolio, and no
  // other story's "Next founder story" card points to it.
  assert.ok(!fs.existsSync(path.join(ROOT, 'dist', 'stories', 'a-thon', 'index.html')), 'A-Thon story not published');
  const v = require(path.join(ROOT, 'vercel.json')).redirects;
  assert.ok(v.findIndex((r) => r.source === '/stories/a-thon' && r.destination === '/portfolio' && !r.has) < v.findIndex((r) => r.has));
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.html') ? [path.join(d, e.name)] : []);
  for (const f of walk(path.join(ROOT, 'dist'))) assert.ok(!fs.readFileSync(f, 'utf8').includes('href="/stories/a-thon"'), f);
  assert.match(html, /data-domain="Space Tech"[^>]*>[\s\S]*?Space Tech[\s\S]*?>4</); // two startups, Foucault and AutoSpacelab
  assert.ok(!html.includes('data-programme="Social"') && !html.includes('Social impact listings'), 'no Social filter (Nirav, 2026-11-22)');
  assert.ok(!html.includes('Company list from') && !html.includes('Stories are drawn from'), 'no source line under the grid (user, 2026-11-23)');
});
