// Contact: ported from .reference/claude-design/Contact.dc.html.
// Manager: "For Contact us page please directly use the design I created."
const { page, esc, honeypot } = require('../lib.cjs');
const { CONTACT_ROLES: ROLES } = require('../data/forms.cjs');

// The intro line, the message label and its placeholder follow the "I am a" choice (public/js/site.js).
const ROLE_COPY = {
  Researcher: ['Working on research that could leave the lab? Tell us about it, and where you want to take it.', 'What research would you like to take further?', 'The problem, where the work stands today, and what would move it forward.'],
  Startup: ['Building a deep-tech startup? Tell us what you\'re building and where you need help.', 'What does your startup need from us?', 'Your product, its stage, and where you\'re stuck: funding, labs, pilots or mentors.'],
  Builder: ['Want to build at ARTPARK? Tell us what you make and what you\'re looking for.', 'What would you like to build with us?', 'Your skills or project, and the kind of team or problem you\'re after.'],
  'Industry partner': ['Looking to work with ARTPARK? Tell us about your organisation and the problem you want solved.', 'How would you like to partner with us?', 'Your organisation, the challenge, and how you\'d like to work together.'],
  Media: ['Writing about ARTPARK? Tell us about your story and your deadline.', 'What is your story about?', 'Your publication, the angle, and your deadline.'],
};
const SENT_TO = ' Messages go straight to the ARTPARK team.';
const [introR, labelR, phR] = ROLE_COPY[ROLES[0]];

const roleChip = (label, on) => `              <button type="button" data-role="${esc(label)}" aria-pressed="${on}" style="border:1px solid ${on ? 'var(--artblack)' : 'var(--line-strong)'};background:${on ? 'var(--artblack)' : 'transparent'};color:${on ? '#fff' : 'var(--ink)'};padding:7px 14px;font-family:var(--font-display);font-weight:700;font-size:12px;letter-spacing:0.06em;border-radius:2px;cursor:pointer;transition:all 150ms ease">${esc(label.toUpperCase())}</button>`;

// Manager (2026-10-25): show the map as on the original site, opening Google Maps on click; both addresses get one.
// His slot (1:1, "Map or photograph") now holds a live Google map; the real photo floats in the corner as a small window.
// Queries resolve to Google's own listings: "ARTPARK: IISc office" and "ArtGarage Entrance".
const gmaps = (q) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
const gdir = (q) => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(q)}`;
const placeCard = ({ q, img, alt, focus, eyebrow, name, lines }) => `        <div class="place-card" style="border:1px solid var(--line);display:flex;flex-direction:column">
          <div class="place-map" style="position:relative;width:100%;aspect-ratio:1/1;background:var(--paper-soft);overflow:hidden">
            <iframe class="place-iframe" title="Map: ${esc(name)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" tabindex="-1" src="https://www.google.com/maps?q=${encodeURIComponent(q)}&amp;z=16&amp;output=embed"></iframe>
            <span class="place-pulse" aria-hidden="true"></span>
            <span class="place-window" aria-hidden="true"><img src="${img}" alt="" loading="lazy" style="object-position:${focus}"></span>
            <a class="place-hit" href="${gmaps(q)}" target="_blank" rel="noopener" aria-label="Open ${esc(name)} in Google Maps"><span class="place-chip">Open in Google Maps <span class="arrow">↗</span></span></a>
          </div>
          <div style="padding:20px 22px;display:flex;flex-direction:column;gap:8px;border-top:1px solid var(--line)"><span class="eyebrow" style="color:var(--artblue)">${esc(eyebrow)}</span><b style="font-family:var(--font-display);font-size:16px">${esc(name)}</b><p style="font-size:14px;line-height:1.6;color:var(--ink-soft)">${lines.map(esc).join('<br>')}</p><a class="place-dir" href="${gdir(q)}" target="_blank" rel="noopener">Directions <span class="arrow">→</span></a></div>
        </div>`;

const body = `
  <section style="padding:clamp(56px,8vw,96px) 0 0">
    <div style="max-width:1180px;margin:0 auto;padding:0 24px">
      <div class="eyebrow-rule">Contact</div>
      <h1 style="font-size:clamp(44px,6.4vw,80px);line-height:1.03;margin-top:20px">Contact us.</h1>
      <p data-role-intro aria-live="polite" style="margin-top:24px;max-width:680px;font-size:18px;line-height:1.7;color:var(--ink-soft)">${esc(introR + SENT_TO)}</p>
    </div>
  </section>

  <div class="contact-grid" style="max-width:1180px;margin:0 auto;padding:56px 24px 112px;display:flex;flex-wrap:wrap;gap:48px">
    <div style="flex:1 1 420px;min-width:0">
      <form id="contact-form" novalidate style="display:flex;flex-direction:column;gap:16px;position:relative">
        <div style="display:flex;flex-direction:column;gap:8px"><span class="eyebrow" id="role-label">I am a</span>
          <div role="group" aria-labelledby="role-label" data-role-group data-value="${ROLES[0]}" data-on='{"bg":"var(--artblack)","ink":"#fff","border":"var(--artblack)"}' data-off='{"bg":"transparent","ink":"var(--ink)","border":"var(--line-strong)"}' style="display:flex;flex-wrap:wrap;gap:8px">
${ROLES.map((r, i) => roleChip(r, i === 0)).join('\n')}
          </div>
        </div>
        <label style="display:flex;flex-direction:column;gap:8px"><span class="eyebrow">Name</span><input class="field" name="name" autocomplete="name" required></label>
        <label style="display:flex;flex-direction:column;gap:8px"><span class="eyebrow">Work email</span><input class="field" name="email" type="email" autocomplete="email" required></label>
        <label style="display:flex;flex-direction:column;gap:8px"><span class="eyebrow" data-role-label>${esc(labelR)}</span><textarea class="field" name="message" rows="5" placeholder="${esc(phR)}"></textarea></label>
        ${honeypot}
        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:14px"><button type="submit" class="btn btn-primary">Send message <span class="arrow">→</span></button><span data-msg role="status" style="font-size:13px;color:var(--ink-dim)"></span></div>
      </form>
      <div id="contact-sent" hidden style="border:1px solid var(--line-strong);padding:28px"><h2 style="font-size:26px">Thank you.</h2><p style="margin-top:8px;font-size:15px;line-height:1.65;color:var(--ink-soft)">We have your message, and a confirmation is on its way to <b data-sent-to></b>. Someone from the ARTPARK team will write back.</p></div>
    </div>
    <div style="flex:1 1 480px;min-width:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px;align-content:start">
${placeCard({
  q: 'ARTPARK, Entrepreneurship Building, Indian Institute of Science, Bengaluru 560012',
  img: '/assets/photos/artpark-office.webp', alt: 'The ARTPARK office, with team members at work beneath the ARTPARK sign', focus: '72% 50%',
  eyebrow: 'Registered address', name: 'Indian Institute of Science',
  lines: ['Ground Floor, Entrepreneurship Building', 'Indian Institute of Science', 'Bengaluru 560012'],
})}
${placeCard({
  q: 'ArtGarage Entrance',
  img: '/assets/photos/artgarage-exterior.webp', alt: 'The entrance of the ARTGarage building at HMT Estate, Jalahalli', focus: '68% 50%',
  eyebrow: 'The garage', name: 'HMT Colony, Jalahalli',
  lines: ['177, HMT Colony, HMT Staff Quarters', 'HMT Estate, Jalahalli', 'Bengaluru, Karnataka 560013'],
})}
    </div>
  </div>
`;

module.exports = {
  route: '/contact',
  html: () => page({
    title: 'Contact — ARTPARK',
    description: "Tell us what you're working on and where you're stuck. Messages go straight to the ARTPARK team.",
    active: 'contact',
    body: body + `<script>window.AP_ROLE_COPY=${JSON.stringify(Object.fromEntries(Object.entries(ROLE_COPY).map(([k, [i, l, p]]) => [k, { intro: i + SENT_TO, label: l, placeholder: p }]))).replace(/</g, '\\u003c')};</script>\n`,
  }),
};
