// Checks a Contact or Partnerships submission against src/data/forms.cjs. Only the fields defined there are kept,
// labelled as on the page; select and chip answers must be one of the page's options.
const { CONTACT_ROLES, CONTACT_FIELDS, PARTNER_TYPES } = require('../../src/data/forms.cjs');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX = { input: 200, area: 5000 };

const bad = (error) => ({ error });
const oneLine = (s) => s.replace(/[\r\n\t]+/g, ' ');

// body: {form: 'contact'|'partnership', category, values: {name: string|string[]}}
// -> {form, formLabel, category, categoryLabel, name, email, org, rows: [[label, value]]} or {error}
function parse(body) {
  const b = body && typeof body === 'object' ? body : {};
  let formLabel, categoryLabel, fields;
  if (b.form === 'contact') {
    if (!CONTACT_ROLES.includes(b.category)) return bad('Please choose what describes you.');
    formLabel = 'Contact';
    categoryLabel = b.category;
    fields = CONTACT_FIELDS;
  } else if (b.form === 'partnership') {
    const type = PARTNER_TYPES.find((t) => t.key === b.category);
    if (!type) return bad('Please choose a partner type.');
    formLabel = 'Partnerships';
    categoryLabel = type.label;
    fields = type.fields;
  } else {
    return bad('Unknown form.');
  }

  const values = b.values && typeof b.values === 'object' ? b.values : {};
  const rows = [];
  const got = {};
  const missing = [];
  for (const f of fields) {
    const raw = values[f.name];
    const label = f.label.replace(/ \*$/, '');
    let v;
    if (f.kind === 'chips') {
      v = [...new Set((Array.isArray(raw) ? raw : []).filter((x) => f.options.includes(x)))].join(', ');
    } else if (f.kind === 'select') {
      v = f.options.includes(raw) ? raw : '';
    } else {
      v = typeof raw === 'string' ? raw.trim() : '';
      if (v.length > MAX[f.kind]) return bad(`${label} is too long (at most ${MAX[f.kind]} characters).`);
      if (f.kind === 'input') v = oneLine(v);
    }
    if (f.req && !v) missing.push(label);
    got[f.name] = v;
    rows.push([label, v]);
  }
  if (missing.length) return bad(`Please fill in: ${missing.join(', ')}.`);
  if (!EMAIL_RE.test(got.email)) return bad('Please enter a valid email.');

  return { form: b.form, formLabel, category: b.category, categoryLabel, name: got.name, email: got.email, org: got.org || '', rows };
}

module.exports = { parse };
