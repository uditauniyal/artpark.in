// Event photos arrive as base64 in the JSON body. The type is checked from the file's first bytes.
const MAX = 3 * 1024 * 1024;
const TYPES = [
  { ext: '.jpg', test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { ext: '.png', test: (b) => b.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47])) },
  { ext: '.webp', test: (b) => b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP' },
];
const bad = (message) => Object.assign(new Error(message), { status: 400 });

function decodeUpload(upload) {
  if (!upload || typeof upload.name !== 'string' || typeof upload.data !== 'string') throw bad('An upload is missing its file.');
  const buffer = Buffer.from(upload.data, 'base64');
  if (buffer.length > MAX) throw bad(`"${upload.name}" is larger than 3 MB. Compress it and choose it again.`);
  const type = TYPES.find((t) => t.test(buffer));
  if (!type) throw bad(`"${upload.name}" is not a JPG, PNG or WebP image.`);
  return { buffer, ext: type.ext };
}

function safeName(name) {
  const ext = (String(name).match(/\.([a-z0-9]{1,5})$/i) || [, ''])[1].toLowerCase();
  const base = ext ? String(name).slice(0, -ext.length - 1) : String(name);
  const stem = base.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80 - ext.length - 1).replace(/-$/, '') || 'file';
  return ext ? `${stem}.${ext}` : stem;
}

module.exports = { MAX, decodeUpload, safeName };
