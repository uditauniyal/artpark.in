// End-to-end check of /admin against the local server (node tools/serve.cjs dist 3010 with .env.local):
// log in, add news and events, delete them, and check the public pages after each step. Leaves the content as it
// found it. (Tenders are issued in the apply portal's Tender Admin since 2026-12-18.)
// Usage: ADMIN_EMAIL=… ADMIN_PASSWORD=… node tools/check-admin.cjs [baseUrl=http://127.0.0.1:3010]
const fs = require('fs');
const os = require('os');
const path = require('path');
const { chromium } = require(process.env.ARTPARK_PLAYWRIGHT || 'C:/Users/localadmin/Desktop/artpark-portal-design-system/build/frontend/node_modules/playwright-core');

const base = process.argv[2] || 'http://127.0.0.1:3010';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'check-admin-'));
const png = path.join(tmp, 'admin-test.png');
const big = path.join(tmp, 'big.png');
fs.writeFileSync(png, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'));
fs.writeFileSync(big, Buffer.concat([fs.readFileSync(png), Buffer.alloc(Math.round(3.5 * 1024 * 1024), 0x20)]));
const iso = (d) => d.toISOString().slice(0, 10);
const nextMonth = iso(new Date(Date.now() + 30 * 86400e3));

const results = {};
const check = (name, ok) => { results[name] = !!ok; };

(async () => {
  const b = await chromium.launch({ channel: 'chrome', headless: true });
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  p.on('pageerror', (e) => errors.push(String(e)));
  const pub = async (route) => (await (await p.context().request.get(base + route)).text());
  const saved = async () => { await p.waitForSelector('#status[data-state="ok"]', { timeout: 15000 }); };
  const row = (id) => p.locator(`[data-row="${id}"]`);
  try {
    await p.goto(base + '/admin/');
    await p.fill('#login-email', process.env.ADMIN_EMAIL);
    await p.fill('#login-password', 'definitely wrong');
    await p.click('#login-submit');
    await p.waitForSelector('#login-error:not(:empty)');
    check('wrongPasswordShowsError', /Wrong email or password/.test(await p.textContent('#login-error')));

    await p.fill('#login-password', process.env.ADMIN_PASSWORD);
    await p.click('#login-submit');
    await p.waitForSelector('[data-tab="events"]');
    check('loggedIn', true);
    await p.click('[data-tab="events"]');
    check('eventsSummary', /\d+ upcoming · \d+ past/.test(await p.textContent('#section-summary')));
    await p.fill('#search', 'open day');
    const titles = await p.locator('[data-row]:visible .a-row-title').allTextContents();
    check('searchFilters', titles.length > 0 && titles.every((t) => /open day/i.test(t)));
    await p.fill('#search', '');
    // Unsaved edits are never thrown away silently
    await p.click('[data-row="artpark-open-day-community-edition"] .a-row-title');
    await p.fill('[name=venue]', 'Unsaved venue');
    await p.press('[name=venue]', 'Escape');
    const stillOpen = await p.isVisible('#panel');
    await p.click('[data-row="artpark-open-day-vc-and-corporate-edition"] .a-row-title');
    const askBar = await p.isVisible('[data-discard]');
    await p.click('[data-keep]');
    check('unsavedGuard', stillOpen && askBar && (await p.inputValue('[name=venue]')) === 'Unsaved venue');
    await p.click('[data-tab="news"]');
    await p.click('[data-discard]');
    check('discardSwitches', (await p.textContent('#section-title')) === 'News' && !(await p.isVisible('#panel')));

    // News
    await p.click('[data-tab="news"]');
    await p.click('#add-new');
    await p.fill('[name=title]', 'Admin test news');
    await p.fill('[name=outlet]', 'Test');
    await p.fill('[name=date]', iso(new Date()));
    await p.fill('[name=url]', 'https://example.com/admin-test');
    await p.click('#save');
    await saved();
    check('newsOnPublicPage', (await pub('/news')).includes('Admin test news'));

    // Upcoming event: refused without a photo, saved with one
    await p.click('[data-tab="events"]');
    await p.click('#add-new');
    check('placementDefaultsAuto', await p.isChecked('[name=placement][value=auto]'));
    // A future event marked Past needs no photo and shows under Past events
    await p.fill('[name=title]', 'Admin test past talk');
    await p.fill('[name=start]', nextMonth);
    await p.fill('[name=venue]', 'IISc');
    await p.fill('[name=blurb]', 'A talk filed under past.');
    await p.check('[name=placement][value=past]');
    await p.click('#save');
    await saved();
    const evPast = await pub('/events');
    check('forcedPastShowsUnderPast', evPast.indexOf('Admin test past talk') > evPast.indexOf('Past events'));
    await p.click('#add-new');
    await p.fill('[name=title]', 'Admin test event');
    await p.fill('[name=start]', nextMonth);
    await p.fill('[name=venue]', 'ARTgarage');
    await p.fill('[name=blurb]', 'A test event.');
    await p.click('#save');
    await p.waitForSelector('[data-error-for="image"]:not(:empty)');
    check('eventNeedsPhoto', true);
    // An oversized photo: a clear message, nothing sent
    await p.setInputFiles('[name=imageFile]', big);
    await p.click('#save');
    await p.waitForFunction(() => /3 MB/.test(document.querySelector('#status').textContent));
    check('bigFileMessage', true);
    await p.setInputFiles('[name=imageFile]', png);
    await p.click('#save');
    await saved();
    const events = await pub('/events');
    check('eventUpcoming', events.indexOf('Admin test event') > -1 && events.indexOf('Admin test event') < events.indexOf('Past events'));

    // Delete the three
    for (const [tab, id] of [['news', 'admin-test-news'], ['events', 'admin-test-event'], ['events', 'admin-test-past-talk']]) {
      await p.click(`[data-tab="${tab}"]`);
      await row(id).locator('[data-delete]').click();
      await row(id).locator('[data-confirm-delete]').click();
      await saved();
    }
    check('deletedEverywhere', !(await pub('/news')).includes('Admin test news') && !(await pub('/events')).includes('Admin test event') && !(await pub('/events')).includes('Admin test past talk'));
    const root = path.join(__dirname, '..');
    for (const f of fs.readdirSync(path.join(root, 'public/assets/events')).filter((f) => f.startsWith('admin-test-event-'))) fs.rmSync(path.join(root, 'public/assets/events', f), { force: true });

    // Phone width
    await p.setViewportSize({ width: 390, height: 844 });
    await p.reload();
    await p.waitForSelector('[data-tab="events"]');
    await p.click('[data-tab="events"]');
    await p.locator('[data-row] [data-edit]').first().click();
    check('phoneNoOverflow', (await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 1);
    check('phonePanelFull', (await p.evaluate(() => document.querySelector('#panel').getBoundingClientRect().width)) >= 380);
    check('phoneSaveReachable', await p.evaluate(() => { const r = document.querySelector('#save').getBoundingClientRect(); return r.bottom <= window.innerHeight && r.top >= 0; }));
    await p.click('#cancel');

    await p.click('#logout');
    await p.waitForSelector('#login-email');
    check('logout', true);
  } catch (e) {
    results.exception = String(e).split('\n')[0];
  }
  results.errors = errors;
  console.log(JSON.stringify(results, null, 2));
  await b.close();
  process.exitCode = results.exception || errors.length || Object.values(results).includes(false) ? 1 : 0;
})();
