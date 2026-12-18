# artpark.in, rebuilt from the manager's Claude Design

A static site: the manager's page designs (`../.reference/claude-design/*.dc.html`) ported to plain HTML,
filled with verified ARTPARK content. No framework; the one npm dependency is nodemailer, for the form emails.

## Run it

```
node tools/build.cjs           # writes dist/
node tools/serve.cjs dist 3010 # http://127.0.0.1:3010/
```

Compare with the manager's original: `node tools/serve.cjs ../.reference/claude-design 4400`, then
`node tools/compare.cjs http://127.0.0.1:4400/Contact.dc.html http://127.0.0.1:3010/contact qa/contact`.

## Where things are

- `src/lib.cjs`: header, footer, page shell and shared components (all from his markup).
- `src/pages/*.cjs`: one module per page group (home, contact, about, outreach, portfolio, stories, legal).
- `src/data/`: content. `content.cjs` (people, portfolio, partners, events, news, careers),
  `programs.cjs` (programmes and facilities), `stories.json` (home carousel and collage),
  `stories/<slug>.json` (one founder or project story each), `*media*.json` (every image with its source).
- `public/`: CSS, JS, design-system tokens (`_ds/`), images (`assets/`).
- `research/artpark-in/`: captured artpark.in page text (the legal pages are built from it). Other research stays local.
- `tools/`: build, serve, image processing, screenshots, checks.
- `notes/`: working notes, kept locally only (not in the GitHub repo).

## Checks

- `node tools/check-links.cjs`: internal links, images, forbidden emails, placeholder text.
- `node tools/check-home.cjs`: homepage interactions and mobile menu (server must be running).
- `node --test test/`: content model, admin login, saving and uploads.

## Admin: events and news

The marketing team edits the Events and News pages at `/admin`, with no code involved. The content lives in
`src/data/outreach/{events,news}.json`, and the admin writes to those files.

**How saving works:**
- **On Vercel:** each save is one commit to `main`, with a message like `admin: update news some-article-id (marketing@artpark.in)`. Vercel redeploys it in about 1 to 2 minutes.
- **Locally:** each save writes the files and rebuilds `dist/` straight away.
- **Bad edits can't break the site:** an edit that would stop the pages rendering is refused before anything is written.

**Run it locally:**
1. `node tools/admin-hash.cjs '<a password of 12+ characters>' marketing@artpark.in` prints an `ADMIN_USERS=...` line.
2. Create `.env.local` (it is gitignored) containing that line and `SESSION_SECRET=<random, e.g. openssl rand -hex 32>`.
3. `node tools/build.cjs && node tools/serve.cjs dist 3010`, then open http://127.0.0.1:3010/admin/.
4. Check the whole flow: `ARTPARK_PLAYWRIGHT=<path to playwright-core> ADMIN_EMAIL=... ADMIN_PASSWORD=... node tools/check-admin.cjs`.
   - It adds and deletes test items, and leaves the content as it was.

**Vercel environment variables** (Project → Settings → Environment Variables, Production):

| Variable | Value |
|---|---|
| `ADMIN_USERS` | the JSON list from `tools/admin-hash.cjs` |
| `SESSION_SECRET` | a long random string (different from the local one) |
| `GITHUB_TOKEN` | a fine-grained personal access token. Repository access: **only** `uditauniyal/artpark.in`. Permissions: **Contents: Read and write**, nothing else. |
| `GITHUB_REPO` / `GITHUB_BRANCH` | optional; default `uditauniyal/artpark.in` / `main` |
| `DEPLOY_HOOK_URL` | Project → Settings → Git → Deploy Hooks, for branch `main` |
| `CRON_SECRET` | a random string; Vercel sends it to the nightly `/api/rebuild` cron, which redeploys so passed events move to "Past events" |

**Managing users and edits:**
- **Add a user:** add another `{"email","hash"}` entry to `ADMIN_USERS` and redeploy.
- **Change a password:** replace that user's hash and redeploy.
- **Undo an admin edit:** `git revert <commit>` and push. Every admin save is its own commit.

**Limits:**
- Event photos are JPG, PNG or WebP, up to 3 MB each.
- Upcoming events need a photo.

## Tenders

Tenders are issued in the apply portal (apply.artpark.in → Tender Admin), not here. `/tenders` keeps its design, but
its rows come from `GET https://api.artpark.in/public/tenders` when the page opens (`public/js/site.js`), so a
published tender shows at once, with no rebuild.

- **Vendors register on `/tenders/register`** (`src/pages/vendor-register.cjs`, `public/js/tenders-register.js`): their
  email, a 6-digit code, then the company's details, documents and a password. The tender admin approves them in the
  portal; approved vendors sign in at apply.artpark.in and bid there.
- **Testing against another API:** both pages read the API address from their `data-api` attribute.
  `ARTPARK_API=http://127.0.0.1:4555 node tools/build.cjs` builds them pointing at a local API or mock, which must
  allow the site's origin (CORS).

## Contact and Partnerships forms: email

Both forms post to `/api/contact`.

**What gets sent:**
- **To the team:** one email to `CONTACT_TO` (default `dev@artpark.in`), with the form and category in the subject, for example `[Website] Partnerships · Industry — Acme (Priya Sharma)` or `[Website] Contact · Startup — Rahul Menon`. Reply-To is the sender.
- **To the sender:** a branded "Thanks for reaching out" email with a copy of what they sent. Reply-To is the team.

**Where the code is:**
- Fields and categories: `src/data/forms.cjs`. The pages are built from it, and the API accepts nothing else.
- Email designs: `api/_lib/mail-templates.js`. The logo is `public/assets/brand/email-lockup.png`, a PNG because many email clients can't show WebP.

**Sending:** Nodemailer (MIT) over SMTP, so any SMTP server works:
- Google Workspace (artpark.in mail already runs on it): `smtp.gmail.com`, port 465, a Workspace user with 2-Step Verification and an app password. Limit 2,000 messages a day.
- Brevo SMTP relay (already allowed by the domain's SPF record): `smtp-relay.brevo.com`, port 587, SMTP login and SMTP key. Limit 300 a day on the free plan.
- A self-hosted Postal server, if everything has to be open source.

| Variable | Value |
|---|---|
| `SMTP_HOST` | the mail server. Without it the form answers "not set up yet" and points people to connect@artpark.in |
| `SMTP_PORT` | `465` (TLS, the default) or `587` (STARTTLS) |
| `SMTP_USER` / `SMTP_PASS` | the SMTP login (for Google, the Workspace address and its app password) |
| `MAIL_FROM` | e.g. `ARTPARK <noreply@artpark.in>`. Google only sends as the user or one of its aliases. Default: `ARTPARK <SMTP_USER>` |
| `CONTACT_TO` | optional; where enquiries go. Default `dev@artpark.in` |
| `SITE_URL` | optional; for links and the logo in the emails. Default `https://artpark.in` |

**Spam protection:**
- A hidden field that bots fill in.
- A minimum fill time of 2.5 seconds.
- At most 5 sends per IP address per 10 minutes.
- Bots get a normal "sent" reply, so they learn nothing, and no email is sent.

**Try it locally without sending real mail:**
1. `brew install mailpit && mailpit`. Mailpit is open source and catches the mail at http://127.0.0.1:8025.
2. `SMTP_HOST=127.0.0.1 SMTP_PORT=1025 node tools/serve.cjs dist 3010`.
3. Send the form, then open http://127.0.0.1:8025 to read both emails.

## Deploying (the user deploys; nothing here deploys)

On Vercel, import the GitHub repo uditauniyal/artpark.in with Root Directory left at the repo root and Framework Preset "Other". `vercel.json` builds with
`node tools/build.cjs`, serves `dist/` with clean URLs, and redirects old artpark.in paths.
It also sends `X-Robots-Tag: noindex` so previews are not indexed: remove that header before the real launch.
