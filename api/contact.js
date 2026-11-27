// POST /api/contact {form: 'contact'|'partnership', category, values, elapsed}
// Emails the enquiry to the ARTPARK team (CONTACT_TO), then a branded thank-you to the sender, over SMTP with
// Nodemailer. 200 {ok} once the team's copy is accepted; 400 bad input; 429 too many; 502 mail server failed;
// 503 mail not configured.
const nodemailer = require('nodemailer');
const { readJson, send } = require('./_lib/http.js');
const { parse } = require('./_lib/enquiry.js');
const T = require('./_lib/mail-templates.js');

const LIMIT = 5; // submissions per IP per 10 minutes; per instance, enough to stop a script hammering the form
const WINDOW = 10 * 60e3;
const MIN_FILL_MS = 2500; // quicker than a person can fill a form in
const recent = new Map();
const ipOf = (req) => String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim();

// Replaceable in tests. Vercel stops a function once it has answered, so every send is awaited and the timeouts
// stay well inside the function's limit; no connection pool, as nothing survives between calls.
let transport = () => {
  const port = +(process.env.SMTP_PORT || 465);
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST, port, secure: port === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 15000,
  });
};

async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed.' });
  if (!process.env.SMTP_HOST) return send(res, 503, { error: 'Our contact form is not set up yet.' });

  let body;
  try { body = await readJson(req); } catch (e) { return send(res, e.status || 400, { error: e.message }); }

  // Bots: the hidden field filled in, or the form sent faster than a person could. They get the same answer as a
  // person, so there is nothing to learn from it, and nothing is sent.
  const values = body && typeof body.values === 'object' && body.values ? body.values : {};
  if (String(values.website || '').trim() || !(+body.elapsed >= MIN_FILL_MS)) return send(res, 200, { ok: true });

  const enquiry = parse(body);
  if (enquiry.error) return send(res, 400, { error: enquiry.error });

  const ip = ipOf(req);
  const now = Date.now();
  const mine = (recent.get(ip) || []).filter((t) => now - t < WINDOW);
  if (mine.length >= LIMIT) return send(res, 429, { error: 'Too many messages from here. Please try again in a few minutes.' });
  mine.push(now);
  recent.set(ip, mine);

  const site = (process.env.SITE_URL || 'https://artpark.in').replace(/\/$/, '');
  const from = process.env.MAIL_FROM || `ARTPARK <${process.env.SMTP_USER}>`;
  const to = process.env.CONTACT_TO || 'dev@artpark.in';
  const mail = transport();
  const team = T.notification(enquiry, site);
  try {
    await mail.sendMail({ from, to, replyTo: { name: enquiry.name, address: enquiry.email }, ...team });
  } catch (e) {
    console.error('contact: team email failed:', e.message);
    return send(res, 502, { error: 'We could not send that just now.' });
  }
  // The team has the enquiry; a failed thank-you is logged, not shown to the sender.
  try {
    await mail.sendMail({ from, to: { name: enquiry.name, address: enquiry.email }, replyTo: to, ...T.thanks(enquiry, site) });
  } catch (e) {
    console.error('contact: thank-you email failed:', e.message);
  }
  send(res, 200, { ok: true });
}

module.exports = handler;
module.exports.setTransport = (fn) => { transport = fn; };
