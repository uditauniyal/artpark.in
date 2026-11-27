// The two emails a Contact or Partnerships submission sends: the enquiry to the ARTPARK team, and a thank-you to
// the sender. Brand colours, type and lockup follow public/_ds/colors_and_type.css. Email clients ignore <style>
// and web fonts unevenly, so every style is inline, the layout is tables, and the fonts fall back to system ones.
const B = {
  blue: '#3213b7', blueDeep: '#1f0a8a', light: '#aafcf0', black: '#242424',
  ink: '#242424', soft: '#4a4a52', dim: '#8a8a92', line: '#e3e3e8', paperSoft: '#f6f6f8',
  display: "'Trebuchet MS','Lucida Grande',Tahoma,sans-serif",
  body: "'Open Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif",
};
const SOCIAL = [
  ['LinkedIn', 'https://www.linkedin.com/company/artpark-in/'],
  ['X', 'https://twitter.com/artparkindia'],
  ['YouTube', 'https://www.youtube.com/channel/UCW_92hCpIIoiYsR5NYebEag'],
  ['Instagram', 'https://www.instagram.com/artpark_india/'],
];
const ADDRESS = 'ARTPARK · Ground Floor, Entrepreneurship Building, Indian Institute of Science, Bengaluru 560012';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const nl2br = (s) => esc(s).replace(/\r?\n/g, '<br>');
const firstName = (n) => String(n).trim().split(/\s+/).filter((w) => !/^(dr|prof|mr|mrs|ms|shri|smt)\.?$/i.test(w))[0] || String(n).trim();
const istNow = () => new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }) + ' IST';

const eyebrow = (t, color = B.blue) => `<div style="font-family:${B.body};font-size:12px;letter-spacing:0.14em;text-transform:uppercase;color:${color};font-weight:600">${esc(t)}</div>`;

// What the person filled in, label above value; empty answers show as a dash.
const rowsTable = (rows) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">${rows.map(([k, v], i) => `
  <tr><td style="padding:12px 0;${i ? `border-top:1px solid ${B.line};` : ''}font-family:${B.body}">
    <div style="font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:${B.dim};font-weight:600">${esc(k)}</div>
    <div style="margin-top:4px;font-size:15px;line-height:1.6;color:${v ? B.ink : B.dim}">${v ? nl2br(v) : '—'}</div>
  </td></tr>`).join('')}
</table>`;

const shell = ({ site, preheader, body }) => `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>ARTPARK</title></head>
<body style="margin:0;padding:0;background:${B.paperSoft}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${B.paperSoft}"><tr><td align="center" style="padding:32px 12px">
  <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border-top:4px solid ${B.blue}">
    <tr><td style="padding:28px 36px 20px;border-bottom:1px solid ${B.line}">
      <a href="${site}" style="text-decoration:none"><img src="${site}/assets/brand/email-lockup.png" width="220" height="44" alt="ARTPARK · AI &amp; Robotics Technology Park @ IISc" style="display:block;border:0;width:220px;height:auto"></a>
    </td></tr>
${body}
    <tr><td style="background:${B.black};padding:24px 36px;font-family:${B.body};font-size:12.5px;line-height:1.7;color:rgba(255,255,255,0.72)">
      <div>${esc(ADDRESS)}</div>
      <div style="margin-top:10px"><a href="${site}" style="color:${B.light};text-decoration:none;font-weight:600">artpark.in</a>${SOCIAL.map(([n, u]) => ` &nbsp;·&nbsp; <a href="${u}" style="color:#ffffff;text-decoration:none">${n}</a>`).join('')}</div>
    </td></tr>
  </table>
</td></tr></table>
</body></html>`;

// To the ARTPARK team. Reply-To is the sender, so a reply goes straight to them.
function notification(e, site) {
  const who = e.org ? `${e.org} (${e.name})` : e.name;
  const subject = `[Website] ${e.formLabel} · ${e.categoryLabel} — ${who}`;
  const meta = [['Form', `${e.formLabel} · ${e.categoryLabel}`], ['Received', istNow()]];
  const html = shell({ site, preheader: `New ${e.formLabel.toLowerCase()} enquiry from ${who}`, body: `
    <tr><td style="padding:32px 36px 8px">
      ${eyebrow(`New enquiry · ${e.formLabel}`)}
      <h1 style="margin:10px 0 0;font-family:${B.display};font-size:26px;line-height:1.2;color:${B.ink}">${esc(e.categoryLabel)}</h1>
      <p style="margin:10px 0 0;font-family:${B.body};font-size:15px;line-height:1.65;color:${B.soft}">From <b style="color:${B.ink}">${esc(who)}</b>, <a href="mailto:${esc(e.email)}" style="color:${B.blue}">${esc(e.email)}</a>. Reply to this email to answer them directly.</p>
    </td></tr>
    <tr><td style="padding:16px 36px 8px">${rowsTable(e.rows)}</td></tr>
    <tr><td style="padding:8px 36px 32px"><div style="background:${B.paperSoft};padding:14px 18px;font-family:${B.body};font-size:13px;line-height:1.7;color:${B.soft}">${meta.map(([k, v]) => `<b style="color:${B.ink}">${esc(k)}:</b> ${esc(v)}`).join('<br>')}</div></td></tr>` });
  const text = [`New ${e.formLabel} enquiry: ${e.categoryLabel}`, `From: ${who} <${e.email}>`, '', ...e.rows.map(([k, v]) => `${k}: ${v || '—'}`), '', ...meta.map(([k, v]) => `${k}: ${v}`)].join('\n');
  return { subject, html, text };
}

// To the sender: thanks, what happens next, and a copy of what they sent.
function thanks(e, site) {
  const hi = firstName(e.name);
  const team = e.form === 'partnership' ? 'partnerships team' : 'ARTPARK team';
  const subject = 'Thanks for reaching out to ARTPARK';
  const links = [['Our programs', `${site}/about/programs`], ['The startups we back', `${site}/portfolio`], ['ARTPARK in the news', `${site}/news`]];
  const html = shell({ site, preheader: `We have your ${e.form === 'partnership' ? 'enquiry' : 'message'}, and the ${team} will write back.`, body: `
    <tr><td style="padding:36px 36px 8px">
      ${eyebrow(`${e.formLabel} · ${e.categoryLabel}`)}
      <h1 style="margin:12px 0 0;font-family:${B.display};font-size:32px;line-height:1.15;color:${B.ink}">Thanks for <span style="color:${B.blue}">reaching out.</span></h1>
      <p style="margin:18px 0 0;font-family:${B.body};font-size:16px;line-height:1.7;color:${B.soft}">Hi ${esc(hi)},</p>
      <p style="margin:10px 0 0;font-family:${B.body};font-size:16px;line-height:1.7;color:${B.soft}">We have your ${e.form === 'partnership' ? 'enquiry' : 'message'}, and it is now with the ${team}. Someone will write back to you at <b style="color:${B.ink}">${esc(e.email)}</b>. If you want to add anything, just reply to this email.</p>
    </td></tr>
    <tr><td style="padding:24px 36px 8px">
      <div style="border:1px solid ${B.line};padding:6px 20px 6px">
        <div style="padding-top:14px">${eyebrow('What you sent', B.dim)}</div>
        ${rowsTable(e.rows)}
      </div>
    </td></tr>
    <tr><td style="padding:24px 36px 36px">
      <div style="background:${B.light};padding:20px 22px">
        <div style="font-family:${B.display};font-weight:700;font-size:17px;color:${B.blueDeep}">While you wait</div>
        <div style="margin-top:8px;font-family:${B.body};font-size:14.5px;line-height:1.9">${links.map(([t, u]) => `<a href="${u}" style="color:${B.blue};font-weight:600;text-decoration:none">${esc(t)} →</a>`).join('<br>')}</div>
      </div>
      <p style="margin:24px 0 0;font-family:${B.body};font-size:15px;line-height:1.7;color:${B.soft}">The ARTPARK team<br><span style="color:${B.dim};font-size:13px">AI &amp; Robotics Technology Park, Indian Institute of Science</span></p>
    </td></tr>
    <tr><td style="padding:0 36px 24px;font-family:${B.body};font-size:12px;line-height:1.6;color:${B.dim}">You are getting this email because this address was entered in a form on artpark.in. If that was not you, you can ignore it.</td></tr>` });
  const text = [`Hi ${hi},`, '', `Thanks for reaching out to ARTPARK. We have your ${e.form === 'partnership' ? 'enquiry' : 'message'}, and it is now with the ${team}. Someone will write back to you at ${e.email}. If you want to add anything, just reply to this email.`, '', 'What you sent:', ...e.rows.map(([k, v]) => `${k}: ${v || '—'}`), '', ...links.map(([t, u]) => `${t}: ${u}`), '', 'The ARTPARK team', ADDRESS].join('\n');
  return { subject, html, text };
}

module.exports = { notification, thanks };
