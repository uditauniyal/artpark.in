# artpark.in backlog

What this is: every known problem and improvement for the live site, written so it can be picked up one item at a
time, months from now, without the chat that found it. Each item has a plain explanation first, then the technical
detail. Tick items off by changing **Status**.

Last updated: 2026-11-22 (found during the move to the new laptop; checked against the repo and the live site that day).

## Summary

| # | Item | Priority | Effort | Blocked on |
|---|---|---|---|---|
| 1 | Google is told not to index the site (`noindex`) | P1 | S | Udita's go-ahead |
| 2 | No `robots.txt` or `sitemap.xml` | P1 | S | Search Console access (DNS) |
| 3 | No link previews (Open Graph / Twitter tags), no canonical URLs | P2 | S–M | A default share image |
| 4 | No analytics | P2 | S | Choice of tool, privacy-policy wording |
| 5 | Admin (`/admin`) is down on the live site | P2 | M | Udita: GitHub token, Vercel settings, marketing email |
| 6 | Nightly rebuild (past events) can't run | P2 | S | Same settings as #5 |
| 7 | Countdown pages don't go live by themselves | P1 | S | Nothing (a push per go-live) |
| 8 | Draft founder quotes are live | P1 | S | Founders' approval |
| 9 | Careers is a 24 Oct snapshot, not live | P2 | M | Decision before 5 Dec |
| 10 | Contact and Partnerships forms send email (done 27 Nov); Home quick form and RDI still open the email app | P2 | S | SMTP settings on Vercel |
| 11 | Leaving Squarespace: website plan renews 7 Dec; the domain must move before it is cancelled | P1 | M | Udita/Nirav decision before 7 Dec |
| 12 | Working notes from the old laptop are lost | P3 | S | Old laptop back from repair |
| 13 | Small Windows annoyances in the dev tools | P3 | S | Nothing |
| 14 | Nirav's exports are a stale copy of the whole site | P1 (process) | S | Nothing |
| 15 | Vercel account has no two-factor login | P1 | S | Udita (browser) |
| 16 | Unused Vercel projects | P3 | — | Ignore (Udita) |
| 17 | Hidden stories and pages (Acceleration Robotics, KinesthetIQ, A-Thon) | P3 | S | Founder approval |

P1 = do soon, P2 = do this month, P3 = when convenient. S = under an hour, M = a few hours, L = a day or more.

---

## 1. Google is told not to index the site

**Plain.** Every page on www.artpark.in carries an invisible note saying "search engines, please don't list this page".
It was added while the site was a preview. Now that the site is live, Google will gradually drop artpark.in from search
results, including the old Squarespace pages it used to list, and won't add the new ones.

**Technical.**
- `vercel.json` → `headers` → `{"source": "/(.*)", "headers": [{"key": "X-Robots-Tag", "value": "noindex, nofollow"}]}`.
- Verified 2026-11-22: `curl -sI https://www.artpark.in/` returns `X-Robots-Tag: noindex, nofollow`. The same header is on
  `artparkin.vercel.app`.
- The README already says "remove that header before the real launch".

**Why it matters.** People searching "ARTPARK" or "ARTPARK TIR" may stop finding the site. The ~80 redirects from old
Squarespace URLs only help if Google can follow them and index the new pages.

**Fix.**
1. Remove the catch-all `X-Robots-Tag` block from `vercel.json`.
2. Keep `noindex` where it belongs: add `X-Robots-Tag: noindex, nofollow` to the existing `/admin/(.*)` and `/api/(.*)`
   header blocks. Also add `/work-in-progress/(.*)` and `/404`.
3. Optional: keep the Vercel address out of Google with a host-conditioned header
   (`"has": [{"type": "host", "value": "artparkin.vercel.app"}]`). Better still, redirect artparkin.vercel.app to
   www.artpark.in once nothing depends on it.
4. Do it together with #2 and #3 (sitemap and canonical URLs), then request indexing in Google Search Console.

**Effort.** S. **Needs.** Udita's go-ahead. **Status.** Open.

## 2. No robots.txt or sitemap.xml

**Plain.** Search engines look for two small files: `robots.txt` ("what you may read") and `sitemap.xml` ("here is
every page"). Neither exists, so Google has to discover pages by following links.

**Technical.**
- Verified 2026-11-22: `https://www.artpark.in/robots.txt` and `/sitemap.xml` both return 404.
- `tools/build.cjs` already writes `dist/routes.json` (every route). A sitemap can be generated from the same list.

**Fix.**
1. In `tools/build.cjs`, after the pages are written, write `dist/sitemap.xml` with `https://www.artpark.in<route>` for
   each route. Exclude `/404`, `/work-in-progress*`, `/admin`, and routes that are currently redirected away on the
   live hosts (read the host-conditioned redirects in `vercel.json`, or keep a short exclude list). Add `<lastmod>` from
   the build date or the git date.
2. Add `public/robots.txt`:
   ```
   User-agent: *
   Disallow: /admin
   Disallow: /api/
   Sitemap: https://www.artpark.in/sitemap.xml
   ```
3. Google Search Console: add the property `artpark.in` (domain property). Verify it with a DNS TXT record added in
   **Squarespace Domains**, or use a URL-prefix property verified by an HTML file in `public/`. Then submit the
   sitemap.
4. Add a test in `test/pages.test.cjs` that the sitemap has no redirected or work-in-progress routes.

**Effort.** S. **Needs.** Someone with access to add a DNS TXT record (or use the HTML-file method). **Status.** Open.

## 3. No link previews and no canonical URLs

**Plain.** When someone shares an artpark.in link on LinkedIn, WhatsApp or X, it shows only a bare link or a random
image, because the pages don't say which title, summary and picture to use.

**Technical.**
- `src/lib.cjs` → `page()` writes `<title>`, `<meta name="description">` and the favicon only. There are no `og:*`,
  `twitter:*` or `<link rel="canonical">` tags (checked 2026-11-22).
- Nirav's pages (`src/pages/nirav-pages.cjs`) and every other module go through `page()`, so one change covers the
  whole site.

**Fix.**
1. Give `page()` a `route` (or `url`) and an optional `image`, and add:
   - `og:type`, `og:site_name` = ARTPARK, `og:title`, `og:description`, `og:url`, `og:image` (absolute
     `https://www.artpark.in/...`, 1200×630);
   - `twitter:card` = `summary_large_image`;
   - `<link rel="canonical" href="https://www.artpark.in<route>">`.
2. Make one default share image (`public/assets/brand/share-default.jpg`, ARTPARK + IISc lockup on brand colours).
   Stories and projects can use their hero image.
3. Pages with an empty description (some in `src/data/nirav-pages/*.json`) already get one from `nirav-pages.cjs`.
   Check none are blank.
4. Check with LinkedIn Post Inspector and the WhatsApp preview after deploying.

**Effort.** S–M. **Needs.** Approval of the default share image (Nirav). **Status.** Open.

## 4. No analytics

**Plain.** There's no way to see how many people visit, which pages they read, or where they come from.

**Technical.** No analytics script on the site (checked the live home page 2026-11-22: no gtag, GTM, Plausible or Vercel
Analytics). The privacy policy (`src/pages/legal.cjs`, built from `research/artpark-in/aaprivacypolicy.json`) says:
"I-Hub for Robotics and Autonomous Systems Innovation Foundation does not use cookies for collecting personal
information."

**Options.**
| Tool | How | Cookies | Notes |
|---|---|---|---|
| Vercel Web Analytics | Turn on in the Vercel project, add one script tag (`/_vercel/insights/script.js`) | None | Simplest. The free tier has an event limit; check the plan. |
| Plausible | One script tag, paid service | None | Privacy-friendly, nice dashboard |
| Google Analytics 4 | gtag script + measurement ID | Yes | Most detailed, but contradicts the privacy policy's cookie line: needs a policy update and possibly a consent banner |

**Fix.** Pick one, add it through `page()` in `src/lib.cjs` (production host only), and update the privacy policy if
needed.

**Effort.** S. **Needs.** Udita/Nirav pick the tool. **Status.** Open.

## 5. The admin is down on the live site

Full guide: docs/ADMIN.md

> **Explain this again to Udita when she picks it up.** She said she didn't understand this part. Walk through it
> together and click through the setup with her.

**Plain, what the admin is.** `www.artpark.in/admin` is a private page where the marketing team can add or edit
**events and news** without code. They log in, fill a form and press Save. The website updates itself about
1–2 minutes later. Nothing else on the site is edited there; stories, portfolio, programs and so on stay with us in
code. Tenders moved to the apply portal's Tender Admin on 2026-12-18.

**Plain, why it's down.** The admin needs a few secret settings (passwords and keys) stored in Vercel, not in the code.
None have been added, so login fails. Verified 2026-11-22: `POST /api/login` answers
`{"error":"Admin is not configured (SESSION_SECRET)."}` and `vercel env ls` shows no variables.

**Plain, how saving works.**
1. Marketing presses Save.
2. The admin writes the change into the GitHub repo, exactly as if we had committed it ourselves. Each save is one
   commit, e.g. `admin: update news some-article-id (marketing@artpark.in)`.
3. Vercel sees the new commit and rebuilds the site, the same as when we push.
4. If a save is ever wrong, we undo it with `git revert <commit>`.

**The settings (environment variables), one by one.**
| Variable | Plain meaning | Technical |
|---|---|---|
| `ADMIN_USERS` | The list of people allowed in, with their passwords scrambled so nobody can read them | JSON list of `{email, hash}`, hash = scrypt, made with `node tools/admin-hash.cjs '<password 12+ chars>' <email>` |
| `SESSION_SECRET` | A long random password the server uses to stamp "this person is logged in" so the stamp can't be faked | HMAC key for the 8-hour session cookie. Any long random string, e.g. `openssl rand -hex 32` |
| `GITHUB_TOKEN` | A key that lets the admin save into our GitHub repo, and nothing else | Fine-grained personal access token. Repository access: only `uditauniyal/artpark.in`. Permissions: Contents read and write. Nothing else. |
| `GITHUB_REPO` / `GITHUB_BRANCH` | Which repo and branch to save into | Optional; default `uditauniyal/artpark.in` / `main` |
| `DEPLOY_HOOK_URL` | A secret web address; visiting it tells Vercel "rebuild the site now" | Vercel → Project → Settings → Git → Deploy Hooks, branch `main`. Used by the nightly job (#6). |
| `CRON_SECRET` | A password that proves the nightly job request really comes from Vercel | Random string; Vercel sends it as `Authorization: Bearer …` to `/api/rebuild` |

**What a GitHub fine-grained token is.** A password-like key made in GitHub settings that can be limited to one repo
and one permission. If it leaks, the most it can do is change files in this repo, and it can be deleted at any time.

**What a Vercel Deploy Hook is.** A secret URL Vercel gives you. Sending a request to it starts a fresh build of the
site, without anyone pushing code.

**Setup steps (who clicks what).**
1. Udita: decide the admin users (marketing person's email) and choose a password for each (12+ characters).
2. Claude: run `node tools/admin-hash.cjs` for each and produce the `ADMIN_USERS` line. Generate `SESSION_SECRET` and
   `CRON_SECRET`.
3. Udita (browser): GitHub → Settings → Developer settings → Fine-grained tokens → Generate. Repository access: only
   `uditauniyal/artpark.in`. Permissions: Contents read and write. Expiry: up to a year, with a calendar reminder to
   renew.
4. Udita (browser): Vercel → artpark.in → Settings → Git → Deploy Hooks → create one for `main`, copy the URL.
5. Claude (CLI, with Udita watching) or Udita: add all variables for **Production** with `vercel env add` or the
   Vercel dashboard, then redeploy.
6. Test on the live site: log in, add a test news item, check it appears in ~2 min, delete it. Locally first:
   `ADMIN_EMAIL=… ADMIN_PASSWORD=… node tools/check-admin.cjs`.

**Effort.** M (mostly explaining and clicking). **Needs.** Udita: the marketing email(s), the GitHub token and the
Deploy Hook. **Status.** Open; explain again first.

## 6. The nightly rebuild can't run

Full guide: docs/ADMIN.md

**Plain.** Events move from "Upcoming" to "Past" only when the site is rebuilt. A nightly job is meant to rebuild it
every midnight, but it is missing the two settings it needs, so it is refused every night. Any normal push still
rebuilds the site, so in practice events move whenever we deploy something.

**Technical.**
- `vercel.json` → `crons: [{ path: "/api/rebuild", schedule: "30 18 * * *" }]` = 00:00 IST daily.
- `api/rebuild.js` returns 401 without `CRON_SECRET`, and 500 without `DEPLOY_HOOK_URL`.

**Fix.** Comes for free with #5 steps 4–5. Afterwards, check Vercel → Project → Cron Jobs → the run log.

**Effort.** S. **Needs.** Same as #5. **Status.** Open.

## 7. Countdown pages don't go live by themselves

**Plain.** Pages that aren't ready send visitors to a countdown page. When the countdown reaches zero, nothing happens.
The page shows an empty box and visitors are still sent there, until we change the settings and push.

**Technical.**
- The countdown pages are built from `src/data/nirav-pages/work-in-progress.html`. Each copy gets its date from
  `WIP_READY_BY` in `src/pages/nirav-pages.cjs`:
  - (`programs`, the Programs overview, ArtLabs, Social Impact, `/projects/*` and `/publications/*`: went live on
    22 Nov with Nirav's 22 Nov design; its countdown page is gone and `/work-in-progress/programs` redirects to
    `/about/programs`.)
  - `tenders`: 2026-12-05 18:00;
  - `careers`: 2026-12-05 18:00;
  - `sign-in` (`/apply`): 2026-12-20 18:00.
- The redirects are in `vercel.json`. There are four patterns, each repeated for three hosts (`artpark.in`,
  `www.artpark.in`, `artparkin.vercel.app`), so 12 entries: `/:path(tenders.*)`, `/:path(careers.*)`,
  `/:path(apply.*)` and `/:path(stories/acceleration-robotics)`.
- The `[data-cd-done]` element in the countdown page is empty, so at zero the page is blank where the timer was.

**Fix.**
1. Each go-live: delete that pattern's three redirect entries from `vercel.json`, build, check locally, push when Udita
   says.
2. Fill the done state, e.g. "This page is ready. Taking you there…" plus a link to the page. Or make the countdown
   script send the visitor on to the real page once time is up (the page knows its own key).
3. Optional: build the redirects from one list in code so dates and redirects can't drift apart.

**Effort.** S. **Needs.** Nothing; just the push at each date. **Status.** Open. Programs went live 22 Nov (done by hand, as in step 1); next are Tenders and Careers on 5 Dec.

## 8. Draft founder quotes are live

**Plain.** Ten founder stories have a quote that we wrote as a placeholder. The founders haven't approved them yet, and
nine of them are visible on the live site right now. Each needs the founder's OK, a replacement, or removal.

**Technical.**
- In `src/data/stories/<slug>.json` the quote object has `"draft": true`.
- `src/pages/stories.cjs` shows drafts unless the build runs with `ARTPARK_FINAL=1`. Vercel builds without it, so they
  are live.
- The build prints "9 draft founder quotes are shown". The list used to live in `notes/draft-quotes.md`, which was lost
  (#12).

| Story | Attributed to | Draft quote |
|---|---|---|
| charukesi-health | Vaidyanathan Narayanan, Founder and CEO, Charukesi Health | "Rehabilitation works when it is repeated, often and correctly. A robot that can be configured for each patient lets therapists give more people that care." |
| dexsent-robotics | Praveen Suresh, Director, Dexsent Robotics | "Industrial robots are very good at doing the same thing again and again. We want them to see what is in front of them, and decide what to do about it." |
| guerin-technologies | Suhas Bannur, Co-founder and CEO, Guerin Technologies | "On a launcher, every kilogram and every centimetre costs money. An antenna that folds small and opens itself leaves more room for the mission it is there to serve." |
| hyflex-mobility | Prof. R V Ravikrishna, Co-founder, Hyflex Mobility | "Drones are limited by how long they can stay in the air. Combustion research has a lot to offer there, and we wanted to take it out of the lab and into a product." |
| open-science-stack | Dr. Ajay Sethi, Open Science Stack | "An experiment should not depend on which lab you are in or who happens to run it. If it is written down so that a machine can run it, anyone can repeat it." |
| rootsgoods | Sachin Hegdekudgi, Founder and CEO, RootsGoods | "The price a farmer gets depends on how the crop is graded, and the grading is still done by eye. We want the grade to be something a farmer can see, check and defend." |
| sakar-robotics | Karan Patil, Co-founder, MD and CEO, Sakar Robotics | "Only a small share of the linen was being checked by hand each day. A machine can look at every sheet, every time, and it never gets tired of looking." |
| scivision-ai | Prof. S. Gopalakrishnan, Co-founder and COO, SciVision AI | "Corrosion and cracking give warning signs long before they cause a failure. The physics tells you where to look. The AI lets you look everywhere, all the time." |
| spacyphy | Dr. Vishal Singh, Director, Product Development, SpaCyPhy | "Buildings are still made one at a time, as if each were the first. We want rooms and structures that are designed, made and reused the way products are." |
| kinesthetiq (page hidden) | Prakhar Goel, Founder, KinesthetiQ | "Language models learned from the internet. Robots have no internet of physical work to learn from yet. We are building that library, one recorded interaction at a time." |

**Fix.**
1. Udita/Nirav send each quote to its founder for approval.
2. Approved: remove `"draft": true`, and add `source` if there is one.
3. Rejected or no answer: replace with the founder's own words, or delete the quote block.
4. Option meanwhile: set `ARTPARK_FINAL=1` as a Vercel environment variable (Production) so drafts drop off the live
   site until approved.

**Effort.** S (code), the waiting is on founders. **Needs.** Founders' approval. **Status.** Open.

## 9. Careers is a snapshot, not live

**Plain.** The Careers page lists the jobs that were open on artparkcareers.in on 24 October. It doesn't update itself,
so closed jobs stay and new ones don't appear. Careers goes live on 5 December.

**Technical.**
- `src/data/content.cjs` (Careers section) reads `research/careers-api.json`, a captured response of the
  artparkcareers.in roles feed. Roles link to `https://www.artparkcareers.in/roles/<id>`.
- Nirav's 22 Nov export still lists two roles we no longer build (Natheon research associate, Foucault RF intern);
  `vercel.json` already redirects those two to `/careers`.

**Options.**
- (a) **Refresh at build time:** fetch the feed in `tools/build.cjs`, falling back to the snapshot if it fails. Plus the
  nightly rebuild (#6), so the list is never more than a day old.
- (b) **Load in the browser:** fetch the feed on the Careers page (needs the feed to allow cross-origin requests;
  unverified).
- (c) **Manual:** keep a hand-edited list, or add Careers to the admin.

**Effort.** M. **Needs.** Decision before 5 Dec, and whether the artparkcareers.in feed is stable/public. **Status.**
Open.

## 10. Forms: Contact and Partnerships send email; Home and RDI still open the email app

**Plain.** Since 27 Nov the Contact and Partnerships forms send the enquiry to the team themselves. It goes to
dev@artpark.in, with the form and category in the subject (for example "[Website] Partnerships · Industry — Acme (Name)").
The sender gets a branded "Thanks for reaching out" email with a copy of what they sent. The Home "Start a conversation"
form and the RDI form still open the visitor's email app, addressed to connect@artpark.in.

**Technical.**
- `api/contact.js` sends both emails with Nodemailer (MIT, open source) over SMTP. The fields and categories come from
  `src/data/forms.cjs`, the same list the pages are built from (`api/_lib/enquiry.js`). The email designs are in
  `api/_lib/mail-templates.js`.
- Spam protection: a hidden honeypot field, a minimum fill time of 2.5 s, and at most 5 sends per IP per 10 minutes.
- Settings are in README, "Contact and Partnerships forms". Without `SMTP_HOST` the form says "not set up yet" and
  points people to connect@artpark.in.
- Any SMTP server works. Google Workspace (artpark.in mail already runs on it, with SPF and DKIM in place) is free; the
  Brevo SMTP relay is already allowed by SPF; a self-hosted Postal server is the fully open-source option.

**Still open.**
1. Set the SMTP variables on Vercel (Production) and redeploy.
2. Home quick form (`[data-quick-form]` in `public/js/site.js`) and RDI (`tail` in `src/data/nirav-pages/rdi.json`) can
   move to `/api/contact` once their fields and categories are added to `src/data/forms.cjs`. The RDI pitch deck stays
   a link.

**Status.** Contact and Partnerships done, waiting for SMTP settings. Home and RDI open.

## 11. Leaving Squarespace: the domain must move first

**Plain.** The website no longer runs on Squarespace; it runs on Vercel. But Squarespace still holds two things:
- **the old website plan**, which is no longer used, and **renews on 7 Dec 2026**;
- **the domain name** artpark.in and its address book (DNS), which tells the internet where the website, the
  @artpark.in email and several other ARTPARK teams' services live.

Nirav wants Squarespace cancelled. Cancelling the **website plan** before 7 Dec saves its renewal and is fine, because the
live site is on Vercel. The **domain** must stay paid (it is, until 2030) and later be moved with every record copied
across; if it lapsed, the website, all @artpark.in email and the other teams' subdomains would stop working.
Nothing is cancelled or changed without Udita and Nirav.

**What the Squarespace account shows (read-only check, 2026-11-23).**
- The Squarespace login open in Udita's Chrome is **Udayan Pawar's** account, which has access to the ARTPARK site.
  **Two-factor login is not set up** on it (Squarespace suggests it).
- **Old website:** "ARTPARK @IISc - Leading AI & Robotics startup incubation" (`moose-hexahedron-afa3.squarespace.com`),
  still listing www.artpark.in. **Website plan renews 7 Dec 2026.**
- **Domain artpark.in:** Squarespace Domains, Active. **Renews 26 Feb 2030 for $20, auto-renew on, Domain Lock on.**
  Registrant contact: marketing@artpark.in (Bangalore 560012). The page has "Request transfer code" and "Move Domain"
  for the later move.
- Not yet verified: that cancelling the website plan leaves the domain (a separate Squarespace Domains product)
  untouched. Check Squarespace help or billing before cancelling.

**Technical.**
- Nameservers: `ns-cloud-c1..c4.googledomains.com` (Google Domains, now Squarespace Domains).
- The Vercel project has the domains attached, but their DNS is not managed there (`vercel domains ls` shows 0).

**DNS records on Squarespace (2026-11-23). Every one must be recreated exactly at the new DNS host before nameservers
are switched.**

| Type | Name | Priority | Data | What it is |
|---|---|---|---|---|
| CNAME | `_domainconnect` | | `_domainconnect.domains.squarespace.com` | Squarespace preset; not needed after the move |
| MX | `@` | 1 | `aspmx.l.google.com` | Google Workspace email (critical) |
| MX | `@` | 5 | `alt1.aspmx.l.google.com` | Google Workspace email |
| MX | `@` | 5 | `alt2.aspmx.l.google.com` | Google Workspace email |
| MX | `@` | 10 | `alt3.aspmx.l.google.com` | Google Workspace email |
| MX | `@` | 10 | `alt4.aspmx.l.google.com` | Google Workspace email |
| CNAME | `ka.prismh` | | `ext-sq.squarespace.com` | Squarespace domain forwarding (PRISM-H Karnataka). Find where it forwards to and recreate as a redirect elsewhere |
| CNAME | `wiki.dsih` | | `ext-sq.squarespace.com` | Squarespace domain forwarding (DSIH wiki). Same as above |
| A | `@` | | `216.198.79.1` | Vercel: the main website |
| A | `dashboard.onehealth` | | `65.2.120.144` | Another team's app (AWS Mumbai IP) |
| A | `ka.1h-staging` | | `65.2.120.144` | Another team's app (AWS Mumbai IP) |
| CNAME | `brevo1._domainkey` | | `b1.artpark-in.dkim.brevo.com` | Brevo email signing (DKIM) |
| CNAME | `brevo2._domainkey` | | `b2.artpark-in.dkim.brevo.com` | Brevo email signing (DKIM) |
| CNAME | `dharini` | | `dharinipage.netlify.app` | Dharini (Netlify) |
| CNAME | `qc` | | `cname.vercel-dns.com` | Vercel |
| CNAME | `ventures` | | `2e59d73e70efee77.vercel-dns-017.com` | Vercel |
| CNAME | `www` | | `a91eeaaf6722c8e2.vercel-dns-017.com` | Vercel: www.artpark.in |
| TXT | `@` | | `brevo-code:7b691bbbd487b1108baeb3f1a2721088` | Brevo verification |
| TXT | `@` | | `v=spf1 include:_spf.google.com include:spf.brevo.com mx ~all` | SPF (Google + Brevo) |
| TXT | `_dmarc` | | `v=DMARC1; p=none; rua=mailto:rua@dmarc.brevo.com` | DMARC |
| TXT | `_github-challenge-dsih-artpark-org` | | `a5123adf88` | GitHub org verification (DSIH) |
| TXT | `_vercel` | | `vc-domain-verify=qc.artpark.in,…` | Vercel verification for qc. Copy the full value at migration time |
| TXT | `google._domainkey` | | `v=DKIM1; k=rsa; p=<long key>` | Google Workspace DKIM. Copy the full key from Squarespace at migration time |

**Why it's bigger than the website.** Other ARTPARK teams' services live on artpark.in subdomains: the One Health
dashboard and staging, PRISM-H Karnataka, the DSIH wiki, Dharini, `qc` and `ventures`. The domain move affects all
of them, so their owners need to know before it happens.

**Steps.**
1. **Before 7 Dec:** Udita and Nirav decide whether to cancel the Squarespace website plan. First confirm in Squarespace
   billing or help that the domain stays. Cancel nothing else.
2. **Later:** find where the two Squarespace forwards (`ka.prismh`, `wiki.dsih`) point, and plan replacements.
3. Move DNS to a new host (Vercel DNS or Cloudflare): recreate **every** record above, copying the full long values
   from Squarespace. Tell the subdomain owners, then switch nameservers.
4. Check the website, email (send/receive, SPF/DKIM/DMARC pass), Brevo, and every subdomain.
5. Optionally transfer the registration itself ("Request transfer code" / "Move Domain"; `.in` transfers usually take
   5–7 days). Afterwards, Google Search Console verification (#2) moves along with the TXT records.

**Effort.** M (careful, not hard). **Needs.** Udita and Nirav's decision on the website plan before 7 Dec; later, the
Squarespace login, a choice of DNS host, whoever manages Google Workspace, and the subdomain owners.
**Status.** Open. Website-plan decision due before 7 Dec 2026.

## 12. Working notes from the old laptop are lost

**Plain.** Some notes were kept only on the old laptop and never saved to GitHub, so they're gone for now.

**Technical.** The repo ignores these folders (`.gitignore`), so they were never pushed:
- `notes/`: `corrections-log.md` (where we deviated from Nirav's design and why, referenced in `src/lib.cjs`),
  `draft-copy-log.md` (copy Claude wrote, referenced in `src/data/content.cjs`), `draft-quotes.md` (rebuilt in #8).
- `qa/`: includes the `qa/before` snapshot used by test 28 ("outreach pages unchanged by the migration"), which now
  skips.
- `../.reference/`: Nirav's original Claude Design files (`claude-design`, `claude-design-v2`), used by
  `npm run reference`, `tools/compare.cjs` and `tools/import-series.cjs`.

**Fix.**
1. If the old laptop comes back from repair: copy those three folders over.
2. Going forward, keep working notes in `docs/` (committed) instead of `notes/`, so they survive a laptop change.
   Keep only bulky or private material local.
3. Optionally keep each of Nirav's export zips in a private, dated place (Drive) as the design reference.

**Effort.** S. **Needs.** The old laptop (optional). **Status.** Open.

## 13. Small Windows annoyances in the dev tools

**Plain.** A few helper commands assume a Mac or the old Windows machine and fail here until worked around.

**Technical.**
- `npm test` runs `node --test --test-concurrency=1 test/`. On Windows with Node 22, the directory argument is treated
  as a file and fails. Works: `node --test --test-concurrency=1 "test/*.test.cjs"` (83 pass, 0 fail, 2 skipped on
  2026-11-22).
- `tools/check-links.cjs` writes `qa/external-links.txt` and crashes if `qa/` doesn't exist.
- The Playwright tools (`check-all`, `check-home`, `check-admin`, `compare`, …) default to
  `C:/Users/localadmin/Desktop/artpark-portal-design-system/...`. On this laptop set
  `ARTPARK_PLAYWRIGHT=C:/Users/uniya/artpark-playwright/node_modules/playwright-core`.
- Vercel builds on Node 24.x; this laptop has Node 22.14. Fine so far, since the site uses only built-in modules.

**Fix.**
1. Change the `package.json` test script to `"test/*.test.cjs"`.
2. Make `check-links.cjs` create `qa/` (`fs.mkdirSync(..., { recursive: true })`).
3. Read `ARTPARK_PLAYWRIGHT` from `.env.local` in the tools as well, or fall back to a local `node_modules`.

**Effort.** S. **Needs.** Nothing. **Status.** Open.

## 14. Nirav's exports are a stale copy of the whole site (process)

**Plain.** When Nirav exports from Claude Design, the zip holds the **entire** site. Only the pages he worked on are
new. Everything else is an older copy that misses our later fixes. Copying the whole zip over would undo weeks of
work.

**Technical (checked on the 22 Nov export).**
- Of the pages imported as Nirav's designs (`src/data/nirav-pages/`), only **Programs** and **ArtLabs** changed.
  Social Impact, Approach, TIR, VIP, RDI, Introduction, Team, Focus Areas, Facilities and Home were byte-identical
  after normalising. Work in progress differed only in SVG formatting.
- The rest of the export is stale compared with the live site:
  - it still has `stories/a-thon` and `stories/kinesthetiq`;
  - older founder story text (FloAID, Zenteiq, StrideAide, Flo Mobility…);
  - expired careers (Natheon, Foucault) and older event details;
  - its own copies of `js/*.js`, which differ from ours.

**Procedure for each new drop.**
1. Unzip into a scratch folder, never into the repo.
2. Compare each page body (between `</header></div>` and `<footer`) with `src/data/nirav-pages/<slug>.html` after the
   same link normalisation the import tools use. Only pages that differ are candidates. Confirm the list with
   Udita/Nirav.
3. Write or adapt `tools/import-nirav-<MMDD>.cjs` for only those pages. It checks every `/assets/...` it references
   exists in `public/`.
4. Copy only the **new** asset files into `public/assets/`.
5. Never copy the export's `js/`, `site.css`, stories, careers or events.
6. Build, run tests and checks, and compare screenshots against the export, then push when Udita says.

**Effort.** S per drop. **Needs.** Nothing. **Status.** Process; keep following.

## 15. The Vercel account has no two-factor login

**Plain.** Anyone who gets the Vercel password can change the live website. Two-factor login (a code from your phone)
stops that.

**Technical.** The Vercel CLI warned at login on 2026-11-22 that 2FA isn't enabled for `uditauniyal`. Every push to
`main` deploys production, so the GitHub account matters just as much; check GitHub 2FA too.

**Fix.** Udita: https://vercel.com/account/settings/authentication?setup=authenticator (and GitHub → Settings →
Password and authentication).

**Effort.** S. **Needs.** Udita, in a browser. **Status.** Open.

## 16. Unused Vercel projects

`artpark-in-prototype` and `project-rr719` exist in the same Vercel account. Udita says ignore them. They can be deleted
later if they're certainly unused. **Status.** Won't do for now.

## 17. Hidden stories and pages

**Plain.**
- **Acceleration Robotics** has a story page, but it's hidden until the founder approves it.
- **KinesthetIQ** stays hidden because the startup wants to stay in stealth (Udita confirmed).
- **A-Thon** has left ARTPARK, and its page is gone for good.

**Technical.**
- Acceleration Robotics: `/stories/acceleration-robotics` is built. The host-conditioned redirects in `vercel.json`
  send it to `/work-in-progress` on artpark.in, www.artpark.in and artparkin.vercel.app. Nothing on the site links to
  it.
- KinesthetIQ:
  - there is no `/stories/kinesthetiq` route, and `vercel.json` redirects it to `/portfolio` (temporary);
  - it is still in the portfolio domain lists and one-liners in `src/data/content.cjs`. Check how the card appears
    and that it shows nothing the startup wants hidden.
- A-Thon: the story is removed and `/stories/a-thon` permanently redirects to `/portfolio`.
- **Other addresses:** the deployment and branch addresses (`artpark-<hash>-uditauniyals-projects.vercel.app`,
  `artparkin-git-main-…`, `artparkin-uditauniyals-projects.vercel.app`) don't get the redirects. They are, however,
  behind Vercel's login (Deployment Protection): checked 2026-11-22, they answer 302 to `vercel.com/sso-api`. So
  hidden pages are reachable only by people logged into the Vercel team. That's fine; keep Deployment Protection on.

**Fix.** When the founder approves Acceleration Robotics, remove its three redirect entries and add links where wanted.
Re-check the KinesthetIQ card with Udita.

**Effort.** S. **Needs.** Founder approval. **Status.** Open.
