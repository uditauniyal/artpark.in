// Founder and project stories: his Story-01-Light-Bulb.dc.html article layout, one page per story.
// Story content lives in src/data/stories/<slug>.json (sources listed in each file).
const fs = require('fs');
const path = require('path');
const { esc, page, R } = require('../lib.cjs');

const DIR = path.join(__dirname, '..', 'data', 'stories');
// Companies no longer with ARTPARK: their story is not published, and vercel.json sends the old address to the
// portfolio. Nirav (2026-11-20): A-Thon is no longer with ARTPARK. The story file stays in src/data/stories/ as a record.
const RETIRED = new Set(['a-thon']);
// Founders who asked for a listing only (name, logo and tagline on the portfolio, no story); the story file stays as a
// record and the old address goes to the portfolio. KinesthetiQ (tracker, 2026-11-20): "Want to be stealth".
const LISTING_ONLY = new Set(['kinesthetiq']);
const all = (fs.existsSync(DIR) ? fs.readdirSync(DIR).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'))) : []).filter((s) => !RETIRED.has(s.slug) && !LISTING_ONLY.has(s.slug));

// Technology Innovators in Residence, 2026 cohort (Nirav, 2026-11-22: they go live without waiting for approval).
// One story per venture in src/data/tir-stories/<slug>.json, in the same layout as the founder stories. The hero picture
// comes from the story itself or from src/data/tir-stories/heroes.json (slug -> hero), a painted placeholder until the
// innovators' own photos arrive. A story with no hero picture yet is not built (a note says which), so the build never
// breaks on one. Order follows the Innovations cards (src/data/tir-2026.json).
const TIR_DIR = process.env.ARTPARK_TIR_DIR || path.join(__dirname, '..', 'data', 'tir-stories'); // tests point this at fixtures
const PUBLIC = path.join(__dirname, '..', '..', 'public');
const readJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const TIR_HEROES = fs.existsSync(path.join(TIR_DIR, 'heroes.json')) ? readJson(path.join(TIR_DIR, 'heroes.json')) : {};
const TIR_ORDER = (() => { const f = path.join(__dirname, '..', 'data', 'tir-2026.json'); return fs.existsSync(f) ? readJson(f).map((t) => t.slug) : []; })();
// A draft marked "hold": true (with "holdReason") is not built either, and its Innovations card stays unlinked.
const tirMissing = [], tirHeld = [];
const tir = (fs.existsSync(TIR_DIR) ? fs.readdirSync(TIR_DIR).filter((f) => f.endsWith('.json') && f !== 'heroes.json') : [])
  .map((f) => readJson(path.join(TIR_DIR, f)))
  .map((s) => ({ ...s, tir: true, hero: s.hero || TIR_HEROES[s.slug] || null }))
  .filter((s) => {
    if (s.hold) { tirHeld.push(s.slug + (s.holdReason ? ` (${s.holdReason})` : '')); return false; }
    const ok = s.hero && s.hero.image && fs.existsSync(path.join(PUBLIC, s.hero.image.replace(/^\//, '')));
    if (!ok) tirMissing.push(s.slug);
    return ok;
  })
  .sort((a, b) => (TIR_ORDER.indexOf(a.slug) + 1 || 999) - (TIR_ORDER.indexOf(b.slug) + 1 || 999));
if (tirMissing.length) console.warn(`Note: ${tirMissing.length} TIR stories not built yet, no hero picture: ${tirMissing.join(', ')}.`);
if (tirHeld.length) console.warn(`Note: ${tirHeld.length} TIR stories on hold, not built: ${tirHeld.join('; ')}.`);

// "Further reading" shows articles a reader would open, never where the facts were collected (user, 2026-12-26). Each
// story's `sources` stays complete in its JSON as our own record; only entries that pass isArticle are shown, and a
// quote is linked only when its source passes. Left out: notes without a link, ARTPARK's and the company's own pages
// (their blog posts and case studies stay), company registries and databases, social profiles, PDFs and documents.
const NOT_ARTICLES = /(^|\.)(artpark\.in|tracxn\.com|tofler\.in|thecompanycheck\.com|indiafilings\.com|registerkaro\.in|quickcompany\.in|cbinsights\.com|crunchbase\.com|nanosats\.eu|docs\.google\.com|drive\.google\.com|github\.com|huggingface\.co|substack\.com|youtube\.com|mail-archive\.com|news\.ycombinator\.com|ai-expo\.net|uasbagriinnovationcenter\.in|fsid-iisc\.in|icc\.adelaide\.edu\.au|(aero|mecheng|eecs|cds|cni)\.iisc\.ac\.in|rosconindia\.in)$/;
const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
const isArticle = (url, website) => {
  if (!/^https?:/.test(url || '')) return false;
  const host = hostOf(url), p = new URL(url).pathname;
  if (NOT_ARTICLES.test(host) || /\.pdf$/i.test(p)) return false;
  if (host.endsWith('linkedin.com')) return p.startsWith('/pulse/'); // articles, not profiles or posts
  if (/^\/(company|companies)\//.test(p)) return false; // company profiles on news sites
  if (website && host === hostOf(website)) return /\/(blog|case-studies)\/[^/]+/.test(p);
  return true;
};
let WEBSITE = ''; // the story being rendered: its own site is not an article
const reading = (s) => (s.sources || []).filter(([, url]) => isArticle(url, s.website));

// Inline markup allowed in story text: **bold**, _italic_. Everything else is escaped.
const md = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|\W)_(.+?)_(?=\W|$)/g, '$1<i>$2</i>');

const fig = (f) => `      <figure style="margin:16px 0;display:flex;flex-direction:column;gap:10px">
        <div style="position:relative;width:100%;aspect-ratio:${f.ratio || '3/2'};background:var(--paper-soft);overflow:hidden"><img src="${f.image}" alt="${esc(f.alt || '')}" loading="lazy" style="position:absolute;inset:0;width:100%;height:100%;object-fit:${f.fit || 'cover'};object-position:${f.pos || '50% 50%'};display:block"></div>
        <figcaption style="font-size:13px;line-height:1.5;color:var(--ink-dim)">${md(f.caption || '')}</figcaption>
      </figure>`;

const quoteBlock = (q) => `      <blockquote style="margin:16px 0;padding:28px 0;border-top:1px solid var(--line-strong);border-bottom:1px solid var(--line-strong);font-family:var(--font-display);font-weight:700;font-size:clamp(24px,3vw,32px);line-height:1.25;color:var(--artblue-deep);text-wrap:balance">“${md(q.text)}”<footer style="margin-top:14px;font-family:var(--font-body);font-weight:600;font-size:15px;line-height:1.5;color:var(--ink-soft)">${esc(q.who)}${isArticle(q.source, WEBSITE) ? ` · <a href="${q.source}" target="_blank" rel="noopener" style="font-weight:600">${esc(q.sourceLabel || 'source')}</a>` : ''}</footer></blockquote>`;

const keyDates = (rows) => `      <div style="border:1px solid var(--line);margin:16px 0">
        <div style="padding:16px 22px;border-bottom:1px solid var(--line)"><span class="eyebrow">Key dates</span></div>
${rows.map(([d, t], i) => `        <div style="display:grid;grid-template-columns:96px 1fr;gap:14px;padding:12px 22px;font-size:15px;line-height:1.55;${i < rows.length - 1 ? 'border-bottom:1px solid var(--line);' : ''}${i % 2 ? 'background:var(--paper-soft)' : ''}"><b style="font-family:var(--font-display)">${esc(d)}</b><span>${md(t)}</span></div>`).join('\n')}
      </div>`;

// Panel colours follow his story themes (Story 01 black 0.78/0.18, Story 02 ARTBlue 0.88/0.25).
let PANEL = { bg: 'var(--artblack)', ink: 'rgba(255,255,255,0.78)', rule: 'rgba(255,255,255,0.18)' };
const panel = (p) => `      <div style="background:${PANEL.bg};color:#fff;padding:28px clamp(20px,3vw,32px);margin:8px 0;border-radius:2px">
        <span style="font-family:var(--font-display);font-weight:700;font-size:12px;letter-spacing:0.14em;color:var(--artlight)">${esc(p.title.toUpperCase())}</span>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:0 28px;margin-top:16px">
${p.items.map(([h, t]) => `          <div style="padding:14px 0;border-top:1px solid ${PANEL.rule}"><b style="font-family:var(--font-display);font-size:16px">${esc(h)}</b><p style="font-size:14.5px;line-height:1.55;color:${PANEL.ink};margin-top:4px">${md(t)}</p></div>`).join('\n')}
        </div>
      </div>`;

// Every card in a grid looks the same: when some people have a photo and others do not, the ones without get an
// initials tile of the same size (user, 2026-11-16: mixed grids looked broken). Grids with no photos stay text-only.
const initials = (n) => n.replace(/^(Prof|Dr|Mr|Ms|Mrs)\.?\s+/i, '').split(/\s+/).filter((w) => /^[A-Za-z]/.test(w)).map((w) => w[0]).filter((c, i, a) => i === 0 || i === a.length - 1).join('').toUpperCase();
const monogram = (p) => `<div aria-hidden="true" style="position:relative;width:100%;aspect-ratio:4/5;background:var(--artlight);display:flex;align-items:center;justify-content:center"><span style="font-family:var(--font-display);font-weight:700;font-size:clamp(28px,3vw,40px);color:var(--artblue);letter-spacing:0.04em">${esc(initials(p.name))}</span></div>`;
const people = (list) => { const anyPhoto = list.some((p) => p.photo); return `      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:20px 16px;margin:8px 0 16px">
${list.map((p) => `        <div style="display:flex;flex-direction:column;gap:10px">${p.photo ? `<div style="position:relative;width:100%;aspect-ratio:4/5;background:var(--paper-soft);overflow:hidden"><img src="${p.photo}" alt="${esc(p.name)}" loading="lazy" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:${p.pos || '50% 25%'};display:block"></div>` : anyPhoto ? monogram(p) : ''}<div><div style="font-family:var(--font-display);font-weight:700;font-size:16px;line-height:1.3">${esc(p.name)}</div><div style="font-size:13.5px;line-height:1.45;color:var(--ink-dim);margin-top:2px">${esc(p.role)}</div></div></div>`).join('\n')}
      </div>`; };

const block = (b) => {
  if (typeof b === 'string') return `      <p>${md(b)}</p>`;
  if (b.figure) return fig(b.figure);
  if (b.quote) return b.quote.draft && process.env.ARTPARK_FINAL ? '' : quoteBlock(b.quote);
  if (b.dates) return keyDates(b.dates);
  if (b.panel) return panel(b.panel);
  if (b.people) return people(b.people);
  return '';
};

// His three story heroes (Story-01/02/03.dc.html): black, ARTBlue, violet, each with its own type values.
const THEME = {
  'Build the enterprise': { panel: { bg: 'var(--artblue)', ink: 'rgba(255,255,255,0.88)', rule: 'rgba(255,255,255,0.25)' }, bg: 'var(--artblue)', kick: 'rgba(255,255,255,0.8)', h1: 'clamp(42px,6.6vw,84px);line-height:1.03', w: 1000, lede: 'rgba(255,255,255,0.9)', meta: 'rgba(255,255,255,0.72)' },
  'Enable the ecosystem': { bg: 'var(--accent-violet)', kick: '#fff', h1: 'clamp(42px,6.6vw,84px);line-height:1.03', w: 1000, lede: '#fff', meta: '#fff' },
};
const DEF = { panel: { bg: 'var(--artblack)', ink: 'rgba(255,255,255,0.78)', rule: 'rgba(255,255,255,0.18)' }, bg: 'var(--artblack)', kick: 'rgba(255,255,255,0.7)', h1: 'clamp(44px,7vw,88px);line-height:1.02', w: 980, lede: 'rgba(255,255,255,0.86)', meta: 'rgba(255,255,255,0.6)' };
const SERIES = new Set(['algofet', 'qosmic', 'vaani']);
// Slugs whose founder must approve first: nothing links to them. Empty since Acceleration Robotics went live (user, 2026-12-26).
const AWAITING_APPROVAL = new Set([]);
// His story endings: "Next in the series" card (Story 01 → 02 ARTBlue, 02 → 03 violet, 03 → "After the series" black).
// Founder stories use the same card, ARTBlue, pointing to the next founder story.
const nextCard = (s) => {
  const by = (slug) => all.find((x) => x.slug === slug);
  if (s.slug === 'algofet') return { eyebrow: 'Next in the series', href: R.stories + '/qosmic', bg: 'var(--artblue)', kicker: '02 · BUILD THE ENTERPRISE', title: by('qosmic').title, cta: 'Read Story 02' };
  if (s.slug === 'qosmic') return { eyebrow: 'Next in the series', href: R.stories + '/vaani', bg: 'var(--accent-violet)', kicker: '03 · ENABLE THE ECOSYSTEM', title: by('vaani').title, cta: 'Read Story 03' };
  if (s.slug === 'vaani') return { eyebrow: 'After the series', href: R.home + '#believe', bg: 'var(--artblack)', kicker: 'SYSTEM · ENTERPRISE · ECOSYSTEM', title: 'What the three stories add up to.', cta: 'Read what we believe' };
  // TIR stories lead to the next TIR story (in Innovations order), never into the founder chain, and vice versa.
  if (s.tir) {
    const n = tir[(tir.indexOf(s) + 1) % tir.length];
    if (n === s) return { eyebrow: 'More innovators', href: R.portfolio, bg: 'var(--artblue)', kicker: 'TECHNOLOGY INNOVATORS IN RESIDENCE · 2026', title: 'See every TIR 2026 innovator in the portfolio.', cta: 'Open the portfolio' };
    return { eyebrow: 'Next TIR story', href: R.stories + '/' + n.slug, bg: 'var(--artblue)', kicker: (n.company || n.slug).toUpperCase() + ' · ' + String(n.kicker || '').toUpperCase(), title: n.title, cta: 'Read the story' };
  }
  // Stories awaiting the founder's approval are hidden on the public sites (vercel.json), so no card leads to them.
  const founders = all.filter((x) => !SERIES.has(x.slug) && (x === s || !AWAITING_APPROVAL.has(x.slug)));
  const n = founders[(founders.indexOf(s) + 1) % founders.length];
  return { eyebrow: 'Next founder story', href: R.stories + '/' + n.slug, bg: 'var(--artblue)', kicker: (n.company || n.slug).toUpperCase() + ' · ' + n.kicker.toUpperCase(), title: n.title, cta: 'Read the story' };
};
const storyPage = (s, T = THEME[s.kicker] || DEF) => ({
  route: `${R.stories}/${s.slug}`,
  html: () => (PANEL = T.panel || DEF.panel, WEBSITE = s.website || '', page({
    title: `${s.title} — ARTPARK Stories`, description: s.standfirst, active: SERIES.has(s.slug) ? 'home' : 'portfolio',
    body: `
  <div aria-hidden="true" data-progress style="position:fixed;top:0;left:0;height:3px;width:0;background:var(--artblue);z-index:60"></div>
  <section data-screen-label="Story hero" style="background:${T.bg};color:#fff">
    <div style="max-width:1180px;margin:0 auto;padding:clamp(56px,8vw,104px) 24px clamp(48px,6vw,72px)">
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:12px;font-size:12px;font-weight:600;letter-spacing:0.14em;text-transform:uppercase;color:${T.kick}">
        <span style="background:var(--artlight);color:var(--artblue);padding:3px 8px;font-family:var(--font-display);font-weight:700;letter-spacing:0.06em">${esc(s.tir ? 'TIR 2026 · Innovator' : s.tag)}</span>
        <span>${esc(s.kicker)}</span>
      </div>
      <h1 style="color:#fff;font-size:${T.h1};letter-spacing:-0.015em;margin-top:24px;max-width:${T.w}px">${esc(s.title)}</h1>
      <p style="margin-top:28px;max-width:720px;font-size:clamp(18px,2vw,22px);line-height:1.6;color:${T.lede};text-wrap:pretty">${md(s.standfirst)}</p>
      <div style="margin-top:32px;display:flex;flex-wrap:wrap;gap:8px 24px;font-size:13px;color:${T.meta}">
        ${s.meta.map((m) => `<span>${esc(m)}</span>`).join('')}${s.website ? `<a href="${s.website}" target="_blank" rel="noopener" style="color:var(--artlight)">${esc(s.website.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''))} ↗</a>` : ''}
      </div>
    </div>
  </section>

  <figure style="max-width:1180px;margin:0 auto;padding:0 24px">
    <div style="position:relative;width:100%;aspect-ratio:${s.hero.ratio || '21/9'};background:var(--paper-soft);margin-top:-1px;overflow:hidden"><img src="${s.hero.image}" alt="${esc(s.hero.alt)}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:${s.hero.fit || 'cover'};object-position:${s.hero.pos || '50% 50%'};display:block"></div>
    <figcaption style="margin-top:10px;font-size:13px;line-height:1.5;color:var(--ink-dim)">${md(s.hero.caption || '')}</figcaption>
  </figure>

  <div class="story-layout" style="max-width:1180px;margin:0 auto;padding:clamp(48px,7vw,88px) 24px;display:flex;flex-wrap:wrap;gap:48px 72px;align-items:flex-start">
    <aside class="story-toc" style="flex:0 1 220px;position:sticky;top:132px;display:flex;flex-direction:column;gap:10px">
      <span class="eyebrow">In this story</span>
${s.sections.map((x, i) => `      <a href="#s${i + 1}" style="font-size:14px;line-height:1.4;color:var(--ink-soft);text-decoration:none">${esc(x.toc || x.h2.replace(/\.$/, ''))}</a>`).join('\n')}
${reading(s).length ? `      <a href="#further-reading" style="font-size:14px;line-height:1.4;color:var(--ink-soft);text-decoration:none">Further reading</a>` : ''}
    </aside>

    <article style="flex:1 1 560px;min-width:0;max-width:700px;display:flex;flex-direction:column;gap:24px;font-size:19px;line-height:1.75;color:var(--ink);text-wrap:pretty">
${(s.lead || []).map((p, i) => i === 0 ? `      <p style="font-size:22px;line-height:1.65">${md(p)}</p>` : block(p)).join('\n')}
${s.sections.map((x, i) => `
      <h2 id="s${i + 1}" style="font-size:clamp(28px,3.2vw,34px);line-height:1.15;margin-top:32px;scroll-margin-top:132px">${esc(x.h2)}</h2>
${x.blocks.map(block).join('\n')}`).join('\n')}

${reading(s).length ? `      <section id="further-reading" style="margin-top:40px;border-top:1px solid var(--line-strong);padding-top:28px;scroll-margin-top:96px;display:flex;flex-direction:column;gap:12px">
        <span class="eyebrow">Further reading</span>
        <ol style="margin:0;padding-left:20px;display:flex;flex-direction:column;gap:8px;font-size:14.5px;line-height:1.6;color:var(--ink-soft)">
${reading(s).map(([label, url]) => `          <li>${esc(label)}. <a href="${url}" target="_blank" rel="noopener">${esc(hostOf(url))}</a></li>`).join('\n')}
        </ol>
      </section>` : ''}
    </article>
  </div>

  <section style="border-top:1px solid var(--line)">
    <div style="max-width:1180px;margin:0 auto;padding:56px 24px 72px">
      <span class="eyebrow">${nextCard(s).eyebrow}</span>
      <a href="${nextCard(s).href}" style="margin-top:16px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:24px;background:${nextCard(s).bg};color:#fff;padding:36px clamp(24px,3vw,40px);text-decoration:none;border-radius:2px">
        <div style="flex:1 1 420px">
          <span style="font-family:var(--font-display);font-weight:700;font-size:12px;letter-spacing:0.12em;color:var(--artlight)">${esc(nextCard(s).kicker)}</span>
          <p style="font-family:var(--font-display);font-weight:700;font-size:clamp(26px,3.4vw,40px);line-height:1.1;margin-top:12px;color:#fff">${esc(nextCard(s).title)}</p>
        </div>
        <span style="font-family:var(--font-display);font-weight:700;font-size:15px;color:#fff">${esc(nextCard(s).cta)} →</span>
      </a>
    </div>
  </section>`,
  })),
});

const drafts = all.reduce((n, st) => n + JSON.stringify(st).split('"draft":true').length - 1, 0);
if (drafts && !process.env.ARTPARK_FINAL) console.warn(`Note: ${drafts} draft founder quotes are shown (see notes/draft-quotes.md). Build with ARTPARK_FINAL=1 to drop them.`);
module.exports = [...all, ...tir].map((s) => storyPage(s));
module.exports.all = all;
// Built TIR stories only (held or picture-less drafts are left out), for the Innovations cards on the portfolio.
module.exports.tir = tir;
module.exports.AWAITING_APPROVAL = AWAITING_APPROVAL;
