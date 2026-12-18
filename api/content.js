// GET /api/content -> {events, news} (latest saved content, so a fresh save shows before the redeploy).
// POST /api/content {kind, action: 'save'|'delete', item?, id?, uploads?: [{name, data(base64)}]}
//   An event photo upload is referenced from the item as 'upload:N' in item.image.
//   -> {ok, id, page} | {error, fields?} with 400 / 404 / 422.
const { readJson, send } = require('./_lib/http.js');
const { requireAdmin } = require('./_lib/auth.js');
const { getStore, dataPath, KINDS } = require('./_lib/store.js');
const { decodeUpload, safeName } = require('./_lib/uploads.js');
const { renderCheck } = require('./_lib/render-check.js');
const { validate, slugify, uniqueId } = require('../src/outreach/model.cjs');

const PAGE = { events: '/events', news: '/news' };
const fail = (status, message, fields) => Object.assign(new Error(message), { status, fields });
const str = (v) => (v == null ? '' : String(v).trim());

// Keeps only the known fields, with the right types.
function normalise(kind, x) {
  if (kind === 'events') {
    const body = Array.isArray(x.body) ? x.body.map(str).filter(Boolean) : [];
    return { id: '', title: str(x.title), start: str(x.start), end: str(x.end), time: str(x.time), venue: str(x.venue), blurb: str(x.blurb), body, image: str(x.image), imageAlt: str(x.imageAlt), register: str(x.register), recap: str(x.recap), source: str(x.source), placement: str(x.placement) || 'auto' };
  }
  return { id: '', title: str(x.title), outlet: str(x.outlet), date: str(x.date), dateLabel: str(x.dateLabel), url: str(x.url) };
}

// Replaces an event's 'upload:N' photo with the stored file; returns the files to write.
function placePhoto(kind, item, uploads, taken) {
  if (kind !== 'events' || !item.image.startsWith('upload:')) return [];
  const n = +item.image.slice('upload:'.length);
  if (!Number.isInteger(n) || !uploads[n]) throw fail(400, 'A file was not received. Choose it again and save.');
  const { buffer, ext } = decodeUpload(uploads[n]);
  const stem = safeName(uploads[n].name).replace(/\.[a-z0-9]+$/, '');
  const at = (s) => `assets/events/${item.id}-${s}${ext}`;
  let rel = at(stem);
  for (let i = 2; taken.has('/' + rel); i++) rel = at(`${stem}-${i}`);
  item.image = '/' + rel;
  return [{ path: `public/${rel}`, content: buffer }];
}

async function change(store, body, email) {
  const { kind, action } = body;
  if (!KINDS.includes(kind)) throw fail(400, 'Unknown section.');
  const data = await store.read();
  const list = data[kind];
  let id, files = [], verb;
  if (action === 'delete') {
    id = str(body.id);
    const i = list.findIndex((x) => x.id === id);
    if (i === -1) throw fail(404, 'That entry no longer exists.');
    list.splice(i, 1);
    verb = 'delete';
  } else if (action === 'save') {
    const item = normalise(kind, body.item || {});
    const given = str(body.item && body.item.id);
    const i = given ? list.findIndex((x) => x.id === given) : -1;
    if (given && i === -1) throw fail(404, 'That entry no longer exists.');
    item.id = given || uniqueId(slugify(item.title).slice(0, 80).replace(/-+$/, '') || kind, list.map((x) => x.id));
    // Photos already in use (by this collection or this edit) are never overwritten.
    const taken = new Set(list.concat(item).map((x) => x.image).filter(Boolean));
    files = placePhoto(kind, item, Array.isArray(body.uploads) ? body.uploads : [], taken);
    const errs = validate(kind, item);
    if (errs.length) {
      const fields = {};
      for (const e of errs) { const [f, ...m] = e.split(': '); fields[f] = fields[f] || m.join(': '); }
      throw fail(400, 'Please fix the highlighted fields.', fields);
    }
    if (i === -1) list.unshift(item); else list[i] = item;
    id = item.id;
    verb = i === -1 ? 'add' : 'update';
  } else throw fail(400, 'Unknown action.');

  renderCheck(data);
  files.push({ path: dataPath(kind), content: JSON.stringify(list, null, 2) + '\n' });
  await store.write({ files, message: `admin: ${verb} ${kind} ${id} (${email})` });
  return { ok: true, id, page: PAGE[kind] };
}

module.exports = async (req, res) => {
  const write = req.method === 'POST';
  if (!write && req.method !== 'GET') return send(res, 405, { error: 'Method not allowed.' });
  const user = requireAdmin(req, res, { write });
  if (!user) return;
  const store = getStore();
  try {
    if (!write) return send(res, 200, await store.read());
    const body = await readJson(req);
    try {
      return send(res, 200, await change(store, body, user.email));
    } catch (e) {
      if (e.status !== 409) throw e;
      return send(res, 200, await change(store, body, user.email)); // someone saved in between: redo on top of theirs
    }
  } catch (e) {
    if (!e.status || e.status >= 500) console.error(e);
    send(res, e.status || 500, { error: e.status && e.status < 500 ? e.message : 'Saving failed. Try again in a minute.', ...(e.fields ? { fields: e.fields } : {}) });
  }
};
