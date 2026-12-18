const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { mockReq, mockRes } = require('./helpers.cjs');
const auth = require('../api/_lib/auth.js');

const ROOT = path.join(__dirname, '..');
const SECRET = 'test-secret-content';
process.env.SESSION_SECRET = SECRET;
process.env.ADMIN_USERS = JSON.stringify([{ email: 'marketing@artpark.in', hash: 'scrypt$x$y' }]);
process.env.ARTPARK_SKIP_BUILD = '1';
delete process.env.GITHUB_TOKEN;
const content = require('../api/content.js');

let root;
test.beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'outreach-api-'));
  fs.cpSync(path.join(ROOT, 'src', 'data', 'outreach'), path.join(root, 'src', 'data', 'outreach'), { recursive: true });
  process.env.ARTPARK_ROOT = root;
});
const read = (k) => JSON.parse(fs.readFileSync(path.join(root, 'src/data/outreach', k + '.json'), 'utf8'));
const cookie = `ap_admin=${auth.signSession({ email: 'marketing@artpark.in', exp: Date.now() + 60e3 }, SECRET)}`;
async function call(body, { headers = { cookie, 'x-admin': '1' }, method = 'POST' } = {}) {
  const res = mockRes();
  await content(mockReq({ method, headers, body }), res);
  return { status: res.statusCode, json: res.json() };
}
const b64 = (s) => Buffer.from(s).toString('base64');
const news = { title: 'ARTPARK opens a new lab', outlet: 'Mint', date: '2026-10-29', url: 'https://www.livemint.com/x' };

test('GET returns the events and the news, and no tenders (they moved to the tender portal)', async () => {
  const r = await call(undefined, { method: 'GET', headers: { cookie } });
  assert.equal(r.status, 200);
  assert.deepEqual(Object.keys(r.json).sort(), ['events', 'news']);
});

test('without a session: 401 and nothing written', async () => {
  const before = read('news').length;
  const r = await call({ kind: 'news', action: 'save', item: news }, { headers: { 'x-admin': '1' } });
  assert.equal(r.status, 401);
  assert.equal(read('news').length, before);
});

test('adding news writes it with a generated id', async () => {
  const r = await call({ kind: 'news', action: 'save', item: news });
  assert.equal(r.status, 200);
  assert.deepEqual(r.json, { ok: true, id: 'artpark-opens-a-new-lab', page: '/news' });
  const saved = read('news').find((n) => n.id === 'artpark-opens-a-new-lab');
  assert.deepEqual(saved, { id: 'artpark-opens-a-new-lab', title: news.title, outlet: 'Mint', date: '2026-10-29', dateLabel: '', url: news.url });
});

test('unknown fields are dropped', async () => {
  const n = read('news')[0];
  const r = await call({ kind: 'news', action: 'save', item: { ...n, title: 'Edited headline', evil: '<script>' } });
  assert.equal(r.status, 200);
  const saved = read('news').find((x) => x.id === n.id);
  assert.equal(saved.title, 'Edited headline');
  assert.equal(saved.evil, undefined);
});

test('a disguised upload is refused', async () => {
  const r = await call({ kind: 'events', action: 'save', item: { title: 'Demo Day', start: '2999-01-10', venue: 'ARTgarage', blurb: 'x', image: 'upload:0' }, uploads: [{ name: 'photo.png', data: b64('%PDF-1.4 not an image') }] });
  assert.equal(r.status, 400);
  assert.match(r.json.error, /JPG, PNG or WebP/);
});

test('an upcoming event without a photo is refused', async () => {
  const r = await call({ kind: 'events', action: 'save', item: { title: 'Demo Day', start: '2999-01-10', venue: 'ARTgarage', blurb: 'x' } });
  assert.equal(r.status, 400);
  assert.ok(r.json.fields.image);
});

test('an upcoming event with an uploaded photo is saved', async () => {
  const png = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex').toString('base64');
  const r = await call({ kind: 'events', action: 'save', item: { title: 'Demo Day', start: '2999-01-10', venue: 'ARTgarage', blurb: 'x', image: 'upload:0' }, uploads: [{ name: 'Demo.PNG', data: png }] });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  const ev = read('events').find((e) => e.id === 'demo-day');
  assert.equal(ev.image, '/assets/events/demo-day-demo.png');
  assert.deepEqual(ev.body, []);
});

test('deleting an unknown id is 404; deleting a real one removes it', async () => {
  assert.equal((await call({ kind: 'news', action: 'delete', id: 'nope' })).status, 404);
  const id = read('news')[0].id;
  assert.equal((await call({ kind: 'news', action: 'delete', id })).status, 200);
  assert.ok(!read('news').some((n) => n.id === id));
});

test('editing an unknown id is 404', async () => {
  assert.equal((await call({ kind: 'news', action: 'save', item: { ...news, id: 'nope' } })).status, 404);
});

test('a stale tab does not undo someone else\'s edit', async () => {
  const list = read('news');
  const tabCopy = JSON.parse(JSON.stringify(list));
  list[0].title = 'Edited elsewhere';
  fs.writeFileSync(path.join(root, 'src/data/outreach/news.json'), JSON.stringify(list));
  const r = await call({ kind: 'news', action: 'save', item: { ...tabCopy[1], title: 'Edited here' } });
  assert.equal(r.status, 200);
  const now = read('news');
  assert.equal(now[0].title, 'Edited elsewhere');
  assert.equal(now[1].title, 'Edited here');
});

test('a write without X-Admin is 403', async () => {
  assert.equal((await call({ kind: 'news', action: 'save', item: news }, { headers: { cookie } })).status, 403);
});

// ---- final review fixes ----
test('C-1: an artpark.in link the site cannot map is refused, nothing written', async () => {
  const before = fs.readFileSync(path.join(root, 'src/data/outreach/events.json'), 'utf8');
  const r = await call({ kind: 'events', action: 'save', item: { title: 'Old talk', start: '2020-01-01', venue: 'IISc', blurb: 'x', recap: 'https://www.artpark.in/s/brand-new-recap.pdf' } });
  assert.equal(r.status, 422);
  assert.match(r.json.error, /artpark\.in/);
  assert.equal(fs.readFileSync(path.join(root, 'src/data/outreach/events.json'), 'utf8'), before);
});

test('I-3a: an upload never overwrites a photo already in use', async () => {
  const png = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex').toString('base64');
  const item = { title: 'Demo Day', start: '2999-01-10', venue: 'ARTgarage', blurb: 'x', image: 'upload:0' };
  assert.equal((await call({ kind: 'events', action: 'save', item, uploads: [{ name: 'Demo.PNG', data: png }] })).status, 200);
  assert.equal((await call({ kind: 'events', action: 'save', item: { ...item, id: 'demo-day' }, uploads: [{ name: 'Demo.PNG', data: png }] })).status, 200);
  assert.equal(read('events').find((e) => e.id === 'demo-day').image, '/assets/events/demo-day-demo-2.png');
  assert.ok(fs.existsSync(path.join(root, 'public/assets/events/demo-day-demo.png')));
});

test('an event saved as past keeps placement past and needs no photo', async () => {
  const r = await call({ kind: 'events', action: 'save', item: { title: 'Later Talk', start: '2999-02-01', venue: 'IISc', blurb: 'x', placement: 'past' } });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.equal(read('events').find((e) => e.id === 'later-talk').placement, 'past');
});
