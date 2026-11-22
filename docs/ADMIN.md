# The ARTPARK website admin: a guide

Written 2026-11-22 for Udita. It explains what the admin is, why it doesn't work today, and how to switch it on,
step by step. Each part is in plain words first, then the technical detail. Each new term is explained the first time
it appears.

Status today: **built and tested, but switched off on the live site** (see section 3).

---

## 1. What the admin is

**Plain.** `www.artpark.in/admin` is a private page where someone from marketing can log in and add, change or delete
**events, news items and tenders** using simple forms, without touching code or asking you. When they press Save, the
website saves the change into GitHub, exactly as if you had pushed it yourself. Vercel notices and puts the updated
site live about 1–2 minutes later.

```
Marketing person
   │  logs in at www.artpark.in/admin, fills a form, presses Save
   ▼
Admin server code on Vercel ── checks the edit, test-builds the pages
   │  saves the change as one commit on GitHub (uditauniyal/artpark.in, branch main)
   ▼
GitHub ── Vercel sees the new commit
   │
   ▼
Vercel rebuilds the site ── live on www.artpark.in in about 1–2 minutes
```

**What it can edit:** only the three Outreach lists:
- **Events** (`/events` and each event's own page)
- **News** (`/news`, the press list)
- **Tenders** (`/tenders`)

**What it can't edit:** everything else stays with you, in code. That covers the home page, About, Programs,
portfolio, founder stories, careers, contact, and the "Publications" and "Let's Talk" blocks on the News page.

**Technical.**
- The admin screen is one static page: `public/admin/index.html`, `admin.js` and `admin.css`, in plain JavaScript like
  the rest of the site.
- It talks to three small **serverless functions** in `api/`:
  - `api/login.js` and `api/logout.js` handle signing in and out.
  - `api/content.js` reads and saves the content.
  - `api/rebuild.js` is the nightly job (section 4f).
- A *serverless function* is a small piece of server code that Vercel runs only when someone calls its address
  (e.g. `/api/login`). There is no server running all the time.
- The content itself lives in three files in the repo:
  - `src/data/outreach/events.json`
  - `src/data/outreach/news.json`
  - `src/data/outreach/tenders.json`
- The build turns them into the public pages, the same way as every other page.
- A *commit* is one saved version of the repo in git, with a message saying what changed. Every admin save is exactly
  one commit.

---

## 2. What the marketing person sees

1. **Login.** A centred card asking for email and password.
   - After **5 wrong attempts in a minute** it says "Too many attempts. Wait a minute and try again."
   - A wrong password always gives the same message: "Wrong email or password." It never reveals which part was wrong.
   - A login lasts **8 hours**; after that they sign in again.
2. **Sidebar** (dark ARTPARK blue):
   - the three sections with how many items each has: Events · News · Tenders;
   - the signed-in email, and Log out.
3. **The list.**
   - Each section has a title, a summary line (e.g. "2 upcoming · 16 past"), a **+ New** button and a **search box**
     that filters as you type.
   - Each row shows a small photo (for events), the title, a grey details line and a status badge: Upcoming / Past /
     Active / Closed / RFP.
4. **The edit panel** slides in on the right, so the list stays visible. On a phone it becomes a full-screen sheet.
   - The form is grouped into sections (basics, when & where, photo, links).
   - Save and Cancel stay at the bottom.
   - Delete asks "Delete? Yes, delete / Keep" first.
   - Closing a form with unsaved changes asks before throwing them away.
5. **Events.**
   - **Show on site as: Auto · Upcoming · Past.**
     - *Auto* (the default) shows the event as upcoming until its date (or end date) has passed, then moves it to past.
     - *Upcoming* and *Past* force it there, whatever the date.
   - **Photo rule:** any event that will show as upcoming must have a photo, or Save is refused. This keeps the big
     upcoming cards looking right. Past events can do without one.
   - The first two upcoming events get big photo cards; any more show as compact rows underneath.
   - An event without a "recap" link gets its own detail page at `/events/<its-id>`, built from its description.
6. **News:** headline, outlet, date, article link. The list stays newest first.
7. **Tenders.**
   - Status: **Active / Closed / Request for proposals.** This is the dot and label next to each tender, set by hand.
   - A **phase slider** with 5 steps: Notice published → Pre-bid meeting → Corrigenda → Technical bids opened →
     Price bids opened. Every step up to the chosen one shows as done on the public track.
   - A **"No pre-bid meeting"** tick box hides that step.
   - **Required documents:**
     - the **tender document** is required from the start (except for RFPs);
     - the **result document** is required once the slider reaches "Price bids opened";
     - extra documents (e.g. corrigenda) can be added with a label. Labels containing "Corrigendum" are counted under
       the Corrigenda step ("2 issued").
   - Any document can be an upload or a pasted link (e.g. a Google Drive link).
8. **Uploads.**
   - Tender documents: **PDF or DOCX**. Event photos: **JPG, PNG or WebP**.
   - Up to **3 MB per file**, and 3 MB in total per save. With several big files, save after each one.
   - The type is checked from the file's contents, not just its name.
   - A bigger file can be hosted elsewhere and its link pasted in instead.
9. **After Save:** "Saved. Live on the site in about 1–2 minutes. View the page". The list shows the change right away,
   even before the site has rebuilt.

---

## 3. Why it doesn't work today

**Plain.** The admin needs a few secret settings stored in Vercel, such as the list of who may log in and the key it
uses to save into GitHub. **None were ever added**, so the login page opens but nobody can get in.

**Technical** (checked 2026-11-22):
- `vercel env ls` for the project `artpark.in` shows **no environment variables at all**.
- The live login answers `POST /api/login` → `500 {"error":"Admin is not configured (SESSION_SECRET)."}`.
- The nightly rebuild job (section 4f) fails for the same reason.

An **environment variable** is a named setting, like `SESSION_SECRET=abc123…`. It's stored in Vercel's settings rather
than in the code, so secrets never end up in GitHub. Locally the same settings go in `.env.local`, a file git ignores.

---

## 4. The settings, one by one

All of these go into Vercel → project **artpark.in** → **Settings → Environment Variables**, environment
**Production**. Section 5 gives the order.

### 4a. `ADMIN_USERS`: who may log in
- **Plain:** the guest list, with each person's password **scrambled**.
- **Analogy:** a doorman's list that only has each guest's fingerprint, not their actual password. Even someone who
  reads the list can't tell what the passwords are.
- **The term:** a *hash* is that one-way scrambled version. The server scrambles what you type at login and compares
  the two results. This one uses scrypt with a random "salt", so two people with the same password get different
  hashes.
- **How to make it.** Run this on this laptop, in the repo folder:
  ```
  node tools/admin-hash.cjs '<a password of 12+ characters>' marketing@artpark.in
  ```
  The email defaults to `marketing@artpark.in` if left out. It prints two lines:
  ```
  scrypt$<32 hex characters>$<128 hex characters>
  ADMIN_USERS='[{"email":"marketing@artpark.in","hash":"scrypt$…$…"}]'
  ```
- **What to store:** the JSON list itself, without `ADMIN_USERS=` and without the outer single quotes:
  `[{"email":"marketing@artpark.in","hash":"scrypt$…$…"}]`.
- **More than one person:** make a hash for each and put them in one list:
  `[{"email":"a@artpark.in","hash":"…"},{"email":"b@artpark.in","hash":"…"}]`.
- Passwords shorter than 12 characters are refused.

### 4b. `SESSION_SECRET`: the stamp that proves you're logged in
- **Plain:** after a correct login the browser gets a small ticket (a *session cookie*) saying "this is
  marketing@artpark.in, valid until 18:00". The server signs the ticket with this secret, so nobody can forge or edit
  one.
- **Analogy:** a wax seal only the server owns.
- **How to make it:** any long random string. On this laptop:
  ```
  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  ```
- **Notes:**
  - Use a different value locally and on Vercel.
  - Changing it logs everybody out, which is a quick way to force everyone to sign in again.
- **Technical:**
  - The ticket is signed with HMAC-SHA256 and lasts 8 hours.
  - It's set as `ap_admin=…; HttpOnly; SameSite=Strict; Secure; Path=/`.
  - On every request the server also checks that the email is still in `ADMIN_USERS`, so removing a user locks them out
    straight away.

### 4c. `GITHUB_TOKEN`: the key that lets the admin save into GitHub
- **Plain:** a password-like key made in GitHub. It lets the website save files into **this one repo** and do nothing
  else.
- **The term:** a *fine-grained token* is a GitHub key you can limit to particular repos and particular permissions.
  This one gets exactly one repo and one permission.
- **How to make it** (you, in the browser, logged into GitHub as `uditauniyal`):
  1. GitHub → your photo (top right) → **Settings**.
  2. Bottom of the left menu → **Developer settings** → **Personal access tokens** → **Fine-grained tokens** →
     **Generate new token**.
  3. **Token name:** `artpark-admin`. **Expiration:** pick a date (e.g. one year) and put a reminder in your calendar a
     week before.
  4. **Resource owner:** `uditauniyal`. **Repository access:** *Only select repositories* → `uditauniyal/artpark.in`.
  5. **Permissions → Repository permissions → Contents: Read and write.** Leave everything else at "No access". GitHub
     adds "Metadata: Read-only" automatically; that's normal.
  6. **Generate token** and copy it right away (it starts with `github_pat_`). GitHub shows it only once.
- **When it expires:**
  - The live site keeps working, but the admin can no longer load or save content. It shows "Saving failed. Try again
    in a minute."
  - Fix: make a new token the same way, replace `GITHUB_TOKEN` in Vercel, and redeploy.
- **Technical:**
  - With a token set, `api/_lib/store.js` uses `GitHubStore`. It reads the three JSON files at the latest commit of
    `main`, then writes the changed files (plus any uploads) as one commit through GitHub's Git Data API.
  - Without a token it uses `LocalStore`: it writes to disk and runs the build. That's what happens on your laptop.

### 4d. `GITHUB_REPO` and `GITHUB_BRANCH`: where to save (optional)
- These default to `uditauniyal/artpark.in` and `main`, which is right, so leave them out.
- Set them only if the repo moves, e.g. to an ARTPARK GitHub organisation.

### 4e. `DEPLOY_HOOK_URL`: a "rebuild now" button, as a link
- **Plain:** a secret web address Vercel gives you. Calling it tells Vercel to rebuild and redeploy the site, with
  nobody pushing code.
- **The term:** a *Deploy Hook* is exactly that link.
- **How to make it** (you, in the browser):
  1. Vercel → project **artpark.in** → **Settings** → **Git** → **Deploy Hooks**.
  2. Name: `nightly`. Branch: `main`. **Create Hook**, then copy the URL (it starts with
     `https://api.vercel.com/v1/integrations/deploy/…`).
- **What uses it:** only the nightly job below. Admin saves don't need it, because their GitHub commit already triggers
  a deploy.
- **Keep it secret:** anyone with the link can trigger rebuilds. That's harmless but wasteful. If it leaks, delete the
  hook and make a new one.

### 4f. `CRON_SECRET`: proves the nightly job is really Vercel
- **The nightly job.** A *cron* is a job that runs on a schedule. `vercel.json` asks Vercel to call `/api/rebuild` every
  day at **18:30 UTC = 00:00 IST**. That function calls the Deploy Hook, so the site is rebuilt overnight.
- **Why it matters:** "Upcoming" and "Past" are worked out when the site is built. Without a nightly rebuild, an event
  only moves to Past when somebody next deploys.
- **What the secret does:** Vercel sends it with the call (`Authorization: Bearer <CRON_SECRET>`). The function refuses
  any call without it, so strangers can't trigger rebuilds.
- **How to make it:** another random string, with the same command as 4b. Use a different value.
- **Technical:** without `CRON_SECRET` the function answers 401; without `DEPLOY_HOOK_URL` it answers 500. You can see
  each run under Vercel → project → **Cron Jobs**.

### Summary

| Variable | Who makes it | Required? |
|---|---|---|
| `ADMIN_USERS` | Claude runs `tools/admin-hash.cjs` with the password you choose | Yes |
| `SESSION_SECRET` | Claude (random) | Yes |
| `GITHUB_TOKEN` | You, in GitHub | Yes, on Vercel |
| `GITHUB_REPO`, `GITHUB_BRANCH` | Nobody | No |
| `DEPLOY_HOOK_URL` | You, in Vercel | For the nightly job |
| `CRON_SECRET` | Claude (random) | For the nightly job |

---

## 5. Setup checklist, in order

**A. Decide.**
1. **You:** who gets a login (email addresses), and a password for each (12+ characters). Share passwords with people
   directly, never in the repo or in chat logs you keep.

**B. Try it on your laptop first** (nothing changes on the live site).
2. **Claude:** make the hash with `node tools/admin-hash.cjs '<password>' <email>`. Make a local `SESSION_SECRET`.
   Write both into `.env.local`, which git ignores. It currently only has a Vercel login token.
3. **Claude:** `node tools/build.cjs` then `node tools/serve.cjs dist 3010`, and open http://127.0.0.1:3010/admin/.
   - Locally, saves go straight to the files on disk and rebuild `dist/`; no GitHub token is needed.
   - Undo any test edits afterwards with `git checkout src/data/outreach public`.
4. **Claude:** run the automatic end-to-end check. It logs in, adds and deletes test items, and leaves the content as
   it was:
   ```
   ARTPARK_PLAYWRIGHT=C:/Users/uniya/artpark-playwright/node_modules/playwright-core ADMIN_EMAIL=<email> ADMIN_PASSWORD=<password> node tools/check-admin.cjs
   ```

**C. Switch it on for the live site.**
5. **You (GitHub):** make the fine-grained token (4c).
6. **You (Vercel):** make the Deploy Hook (4e).
7. **Claude (CLI, you watching) or you (dashboard):** add all variables for **Production**.
   - **Dashboard:** Vercel → artpark.in → Settings → Environment Variables → Add → environment *Production* → Save.
   - **Command line** (already logged in on this laptop): run `vercel env add ADMIN_USERS production` and paste the
     value when asked. Repeat for `SESSION_SECRET`, `GITHUB_TOKEN`, `DEPLOY_HOOK_URL` and `CRON_SECRET`.
8. **Redeploy:** new settings only apply to deployments made after they were added. Either push any commit, or in the
   dashboard open Deployments → latest → ⋯ → Redeploy.
9. **Test on the live site:**
   - Log in at www.artpark.in/admin.
   - Add a test news item and check GitHub shows a new commit `admin: add news … (<email>)`.
   - After ~2 minutes, check the item is on www.artpark.in/news.
   - Delete it again.
   - The next morning, check Vercel → Cron Jobs shows a successful run.
10. **You:** turn on two-factor login for Vercel and GitHub (section 7).

---

## 6. Day to day

- **Add a person:**
  1. Make their hash.
  2. Add `{"email":"…","hash":"…"}` to the `ADMIN_USERS` list in Vercel.
  3. Redeploy.
- **Change a password:** replace that person's hash and redeploy.
- **Remove a person:** delete their entry and redeploy. They're locked out immediately, even mid-session, because every
  request checks the list.
- **Log everyone out:** change `SESSION_SECRET` and redeploy.
- **What the history looks like:** every save is one commit on `main` by the token's account. Examples:
  - `admin: add events roscon-india-2027 (marketing@artpark.in)`
  - `admin: update tenders gpu-edge-cloud (marketing@artpark.in)`
  - `admin: delete news some-article-id (marketing@artpark.in)`
- **Undo a bad edit:** find the commit in GitHub or with `git log`, then run `git revert <commit>` and push. The site
  goes back to how it was before that save. Uploaded files stay in the repo unless deleted by hand.
- **Two people saving at the same moment:** the second save notices the first one landed in between and retries once
  on top of it, so neither change is lost. If both edited the *same* item, the later save wins.
- **IDs and addresses:** a new item gets its id (and, for events, its page address `/events/<id>`) from its title.
  It never changes afterwards, even if the title does, so old links keep working.

---

## 7. Safety

**What protects the site:**
- **A bad edit can't break the site.** Before anything is committed, the server rebuilds the Outreach pages from the
  edited content. If they fail, the save is refused with an explanation ("This change would break the page: …") and
  nothing is written. The same happens if someone pastes an old artpark.in link the new site can't map.
- **Every field is checked:**
  - required fields;
  - length limits (e.g. titles 200 characters);
  - real dates, with the end date not before the start;
  - links must be `https://…` or a site path;
  - uploads must really be the file type they claim to be.
- **The GitHub token is boxed in:** one repo, file contents only. It lives only in Vercel's settings and never reaches
  the browser, the repo or the logs.
- **Login protection:**
  - Passwords are stored only as hashes.
  - Wrong passwords are slowed down and capped at 5 a minute per address.
  - The login cookie can't be read by page scripts (HttpOnly), is only sent over HTTPS (Secure), and isn't sent by
    other websites (SameSite=Strict).
  - Every save must also carry a special header (`X-Admin: 1`) that a form on another website can't add.
- **Hidden from search engines:** `/admin` and `/api/*` send `noindex, nofollow` and `Cache-Control: no-store`, and the
  admin page has a `robots` meta tag.

**What can still go wrong:**
- **A leaked GitHub token** could change files in this repo, and so the site, but nothing else in your GitHub account.
  Fix: delete the token in GitHub (it stops working at once), make a new one, and update Vercel.
- **A leaked admin password** lets someone edit events, news and tenders until removed. Every edit is a named commit,
  so it can be found and reverted.
- **Your own Vercel and GitHub accounts are the real keys.** Anyone in them can change everything. Turn on two-factor
  login for both. Vercel's CLI already suggested it for this account.

---

## 8. How it fits with your own workflow

- **Admin saves go live with no review.** Marketing's Save becomes a commit on `main`, and `main` is the live site.
  There's no step where you check it first. That was the choice made on 2026-10-29; it can be revisited.
- **Always `git pull` before you start work.** Once the admin is on, GitHub can have commits your laptop doesn't.
  - If you edit and push without pulling first, git refuses the push, or you build from out-of-date event and tender
    files.
  - Pull, then work, then push. Claude should do the same at the start of each session.
- **Don't hand-edit `src/data/outreach/*.json` while marketing is editing.** That's the one place you can both change
  the same file. If you have to, pull first and push quickly.
- **The Tenders page is still behind the countdown** until 5 Dec. `vercel.json` sends `/tenders` on artpark.in to
  `/work-in-progress/tenders`. Tender edits will be saved and built, but the public won't see them until that redirect
  is removed.
- **Uploads go into the repo:**
  - tender documents in `public/docs/tenders/<tender-id>/`;
  - event photos in `public/assets/events/`.
  They arrive on your laptop with the next `git pull`.

---

## 9. Questions and troubleshooting

| What you see | What it means | What to do |
|---|---|---|
| "Admin is not configured (SESSION_SECRET)." | `SESSION_SECRET` isn't set for this deployment | Add it (4b) and redeploy |
| "Wrong email or password." | Email not in `ADMIN_USERS`, wrong password, or the variable isn't valid JSON | Check the list is valid JSON and the hash was made from that password; redeploy after any change |
| "Too many attempts. Wait a minute and try again." | 5 failed logins in a minute | Wait a minute |
| "Please sign in again." | The 8-hour login ran out, the person was removed, or `SESSION_SECRET` changed | Log in again |
| "Saving failed. Try again in a minute." (also when lists won't load) | GitHub refused: token missing, expired or wrong repo, or GitHub is down | Check `GITHUB_TOKEN` (4c); look at Vercel → project → Logs for "GitHub … 401/403/404" |
| "… is larger than 3 MB …" | File too big, or several files together over 3 MB | Compress it, save one file at a time, or paste a link instead |
| "… is not a PDF or DOCX file." / "… is not a JPG, PNG or WebP image." | Wrong file type (checked from the contents) | Export it in an allowed format |
| "image: a photo is required for upcoming events" | The event will show as upcoming but has no photo | Add a photo, or set *Show on site as* to Past |
| "docs: the result document is required once bidding is done" | Slider at "Price bids opened" with no result document | Upload or link the result |
| "This change would break the page: …" / "This artpark.in link can't be used …" | The safety check stopped a bad edit; nothing was saved | Fix the field it names (often an old artpark.in link: upload the file instead) |
| Saved, but not on the site after 5 minutes | The deploy is still running or failed | Vercel → Deployments: is the newest one Ready? Was the change to Tenders (still behind the countdown)? |
| Events don't move to Past overnight | The nightly job isn't set up | Add `DEPLOY_HOOK_URL` and `CRON_SECRET` (4e, 4f); check Vercel → Cron Jobs |
| Works locally, not live | Local uses `.env.local`; live uses Vercel's settings | Make sure each variable is added for **Production**, then redeploy |

**Where the code is:**

| Part | Files |
|---|---|
| Login | `api/login.js`, `api/_lib/auth.js` |
| Saving | `api/content.js`, `api/_lib/store.js` |
| Uploads | `api/_lib/uploads.js` |
| Safety check | `api/_lib/render-check.js` |
| Field rules | `src/outreach/model.cjs` |
| Admin screen | `public/admin/` |
| Nightly job | `api/rebuild.js`, `vercel.json` (`crons`) |
| Tests | `test/auth.test.cjs`, `content-api.test.cjs`, `store.test.cjs`, `model.test.cjs`, `rebuild.test.cjs`; full browser run with `tools/check-admin.cjs` |
| Original design notes | `docs/superpowers/specs/2026-10-29-outreach-admin-design.md`, `2026-10-29-site-batch-2-design.md` |
