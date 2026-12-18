// Outreach content model, shared by the build (src/pages/outreach.cjs) and the admin API (api/).
// Dates are kept as 'YYYY-MM-DD' strings and formatted without Date, so time zones never shift them.

const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

const parts = (iso) => { const m = ISO.exec(iso || ''); return m ? { y: m[1], m: +m[2] - 1, d: +m[3] } : null; };
const formatShort = (iso) => { const p = parts(iso); return p ? `${p.d} ${SHORT[p.m]} ${p.y}` : ''; };
const formatLong = (iso) => { const p = parts(iso); return p ? `${p.d} ${LONG[p.m]} ${p.y}` : ''; };
function formatRange(start, end) {
  const a = parts(start), b = parts(end);
  if (!a) return '';
  if (!b || end === start) return formatShort(start);
  if (a.y !== b.y) return `${formatShort(start)} – ${formatShort(end)}`;
  if (a.m !== b.m) return `${a.d} ${SHORT[a.m]} – ${b.d} ${SHORT[b.m]} ${b.y}`;
  return `${a.d}–${b.d} ${SHORT[a.m]} ${a.y}`;
}

const todayIST = () => process.env.BUILD_DATE || new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);

// placement: 'upcoming' / 'past' force the section; 'auto' (or empty) goes by date.
const isUpcoming = (e, today) => (e.placement === 'upcoming' ? true : e.placement === 'past' ? false : (e.end || e.start) >= today);
function splitEvents(events, today) {
  const upcoming = events.filter((e) => isUpcoming(e, today)).sort((a, b) => a.start.localeCompare(b.start));
  const past = events.filter((e) => !isUpcoming(e, today)).sort((a, b) => b.start.localeCompare(a.start));
  return { upcoming, past };
}
const eventHasPage = (e) => !e.recap && !!((e.body && e.body.length) || e.blurb);

const slugify = (s) => String(s).toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
function uniqueId(base, existing) {
  const taken = new Set(existing);
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}

// Validation: returns a list of messages, each starting with the field name.
const LINK = /^(https?:\/\/[^\s"<>]+|\/(?!\/)[^\s"<>]*)$/;
function validate(kind, item) {
  const errs = [];
  const text = (f, max, required) => {
    const v = item[f];
    if (v != null && typeof v !== 'string') return errs.push(`${f}: must be text`);
    if (required && !String(v || '').trim()) errs.push(`${f}: required`);
    else if (v && v.length > max) errs.push(`${f}: at most ${max} characters`);
  };
  const link = (f, required) => {
    const v = item[f];
    if (!v) { if (required) errs.push(`${f}: required`); return; }
    if (typeof v !== 'string' || v.length > 500 || !LINK.test(v)) errs.push(`${f}: must be a web link (https://…)`);
  };
  const date = (f, required) => {
    const v = item[f];
    if (!v) { if (required) errs.push(`${f}: required`); return; }
    if (!parts(v)) errs.push(`${f}: must be a date (YYYY-MM-DD)`);
  };
  if (kind === 'events') {
    text('title', 200, true); date('start', true); date('end', false); text('time', 80); text('venue', 120);
    text('blurb', 600); text('imageAlt', 200); link('image'); link('register'); link('recap'); link('source');
    if (item.end && item.start && item.end < item.start) errs.push('end: must be on or after the start date');
    if (!Array.isArray(item.body) || item.body.some((p) => typeof p !== 'string')) errs.push('body: must be a list of paragraphs');
    else if (item.body.join('').length > 20000) errs.push('body: at most 20000 characters');
    if (item.placement && !['auto', 'upcoming', 'past'].includes(item.placement)) errs.push('placement: must be auto, upcoming or past');
    if (parts(item.start) && isUpcoming(item, todayIST()) && !item.image) errs.push('image: a photo is required for upcoming events');
  } else if (kind === 'news') {
    text('title', 200, true); text('outlet', 120, true); date('date', true); text('dateLabel', 40); link('url', true);
  } else errs.push('kind: unknown');
  return errs;
}

module.exports = { formatShort, formatLong, formatRange, todayIST, isUpcoming, splitEvents, eventHasPage, slugify, uniqueId, validate };
