const test = require('node:test');
const assert = require('node:assert/strict');
const { mockReq, mockRes } = require('./helpers.cjs');

process.env.SMTP_HOST = 'smtp.test';
process.env.MAIL_FROM = 'ARTPARK <noreply@artpark.in>';
delete process.env.CONTACT_TO;
const contact = require('../api/contact.js');

let sent, fail;
contact.setTransport(() => ({ sendMail: async (m) => { if (fail && fail(m)) throw new Error('smtp down'); sent.push(m); } }));
test.beforeEach(() => { sent = []; fail = null; });

let ip = 0; // a fresh address per call keeps the rate limit out of the other tests
async function call(body, headers = { 'x-forwarded-for': `10.0.0.${++ip}` }) {
  const res = mockRes();
  await contact(mockReq({ method: 'POST', headers, body }), res);
  return { status: res.statusCode, json: res.json() };
}
const industry = (values = {}) => ({ form: 'partnership', category: 'industry', elapsed: 9000,
  values: { org: 'Acme', name: 'Dr. Priya Sharma', email: 'priya@acme.example', sector: 'Manufacturing', interest: ['Pilot / test', 'Co-develop'], problem: 'Inspection', ...values } });

test('a partnership enquiry goes to dev@artpark.in under its category, and the sender is thanked', async () => {
  const r = await call(industry());
  assert.equal(r.status, 200);
  assert.equal(sent.length, 2);
  const [team, thanks] = sent;
  assert.equal(team.to, 'dev@artpark.in');
  assert.equal(team.subject, '[Website] Partnerships · Industry — Acme (Dr. Priya Sharma)');
  assert.deepEqual(team.replyTo, { name: 'Dr. Priya Sharma', address: 'priya@acme.example' });
  assert.match(team.text, /How would you like to work with us: Pilot \/ test, Co-develop/);
  assert.deepEqual(thanks.to, { name: 'Dr. Priya Sharma', address: 'priya@acme.example' });
  assert.equal(thanks.replyTo, 'dev@artpark.in');
  assert.match(thanks.html, /Hi Priya,/);
});

test('a contact message is filed under the "I am a" choice; CONTACT_TO overrides the inbox', async () => {
  process.env.CONTACT_TO = 'connect@artpark.in';
  try {
    const r = await call({ form: 'contact', category: 'Media', elapsed: 9000, values: { name: 'Asha', email: 'asha@paper.example', message: 'Story on drones' } });
    assert.equal(r.status, 200);
    assert.equal(sent[0].to, 'connect@artpark.in');
    assert.equal(sent[0].subject, '[Website] Contact · Media — Asha');
  } finally { delete process.env.CONTACT_TO; }
});

test('only the page\'s own fields and options reach the email, and user text is escaped', async () => {
  await call(industry({ sector: 'Not an option', interest: ['Invest', 'Bribe'], extra: 'injected', problem: '<script>x</script>' }));
  const { text, html } = sent[0];
  assert.match(text, /Sector: —/);
  assert.match(text, /How would you like to work with us: Invest\n/);
  assert.ok(!/injected/.test(text));
  assert.ok(!html.includes('<script>x') && html.includes('&lt;script&gt;x'));
});

test('missing required fields, a bad email or an unknown category: 400 and nothing sent', async () => {
  assert.deepEqual((await call(industry({ org: ' ', name: '' }))).json, { error: 'Please fill in: Company, Your name.' });
  assert.equal((await call(industry({ email: 'nope' }))).status, 400);
  assert.equal((await call({ ...industry(), category: 'aliens' })).status, 400);
  assert.equal((await call({ form: 'contact', category: 'Hacker', elapsed: 9000, values: { name: 'a', email: 'a@b.co' } })).status, 400);
  assert.equal(sent.length, 0);
});

test('bots (hidden field filled, sent too fast, or no timing at all) get a 200 and no email', async () => {
  assert.equal((await call(industry({ website: 'http://spam' }))).status, 200);
  assert.equal((await call({ ...industry(), elapsed: 300 })).status, 200);
  assert.equal((await call({ ...industry(), elapsed: undefined })).status, 200);
  assert.equal(sent.length, 0);
});

test('the team email failing is an error; only the thank-you failing is not', async () => {
  fail = (m) => m.to === 'dev@artpark.in';
  assert.equal((await call(industry())).status, 502);
  assert.equal(sent.length, 0);
  fail = (m) => m.to !== 'dev@artpark.in';
  assert.equal((await call(industry())).status, 200);
  assert.equal(sent.length, 1);
});

test('more than 5 enquiries from one address in 10 minutes: 429', async () => {
  const headers = { 'x-forwarded-for': '10.9.9.9' };
  for (let i = 0; i < 5; i++) assert.equal((await call(industry(), headers)).status, 200);
  assert.equal((await call(industry(), headers)).status, 429);
});

test('without SMTP settings the form says it is not set up (503)', async () => {
  const host = process.env.SMTP_HOST;
  delete process.env.SMTP_HOST;
  try { assert.equal((await call(industry())).status, 503); } finally { process.env.SMTP_HOST = host; }
});
