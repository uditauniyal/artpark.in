# TIR 2026 stories, batch 3 (draft, not published)

> **Update 23 Nov 2026 (see README.md):** Resolved: **Versor** stays as a TIR 2026 story (in the final deck), the Army workshop pilot and the Anekal location are removed (policy: no customer names, funding or test locations), and the old redirect is to be removed by the wiring step; **HEED** is called HEED and its source is heedjets.com; **ROSA** is not held (V3 page 16 is ROSA's own slide; the BlueForge duplicate was in the earlier deck) but stays short; founder approval is **not** required (Nirav); heroes are watercolour placeholders; place line is "<Company>, ARTPARK, Bengaluru". Still open: BloomRehab 10–20× vs 10–30×.


These are the TIR cards at positions 12–17 in `src/data/tir-2026.json`, drafted on 2026-11-22. The source is the
**Final presentation V3** deck (TIR cohort 2026), checked against the repo's card notes. Udita's Story Validation
Tracker was read for house conventions. They follow the schema of the founder stories in `src/data/stories/`.

**Not rendered.** Nothing in `src/pages` reads this folder. To publish a story:
1. Add a `hero` image.
2. Have the founder approve the text, as with the tracker.
3. Move the file to `src/data/stories/`.
4. Point its portfolio card at the story.

**Conventions followed:**
- Every fact comes from the deck page cited, or from the card's existing notes. Nothing is invented.
- No quotes: the deck has none, and drafting quotes caused trouble last round, so none were drafted.
- Team sizes are given qualitatively ("more than 15"). The tracker shows founders asking for this (Comrado).
- The deck's own claims and metrics are labelled as the company's or the team's figures.

| Story | Deck page | Confidence | Gaps and questions for Udita |
|---|---|---|---|
| `bloomrehab` (Anthera Dynamics) | 14 | Medium–high | **No hero image** (the deck has a Therabot photo, but the file isn't extracted, and we need permission). **Repetition figure:** the slide says both "10–20X" (photo caption) and "10–30X" (bullet), so I used the conservative 10–20 and the founder should confirm. Left out "ROI in 3–6 months" as a sales claim. "Bengaluru" comes from the card notes (LinkedIn), not the deck. |
| `viscotrack` | 15 | Medium | **No hero image.** **City not given:** the founder is an IISc researcher, but the deck doesn't say where the company is. The two IISc professors are named as advisors; check that they're happy to appear. A short story: the deck is thin. |
| `rosa-tech` | 16 | **Low** (thin) | The deck says almost nothing beyond the ORION platform, the mission line and the team size. **The "focus industries" aren't named.** No product specs, pilots or city. This needs founder input before it's worth publishing; a listing-only card may be better for now. |
| `versor-robotics` | 17 | High | **Publishing conflict:** `vercel.json` (line ~279) has a **permanent** redirect from `/stories/versor-robotics` to `/portfolio`, from when Versor was dropped from the startup portfolio (batch 2, Oct). Publishing at that address needs the redirect removed, or a different slug. **Check the Army pilot:** the "515 Army Base Workshop" pilot is named. The tracker shows A-THON asking to remove Army material, so confirm it can be published. Prof. Amrutur (ARTPARK Director) is listed as advisor. No hero image. |
| `adwiser` | 18 | High | The metrics panel uses the team's own figures (16 vs 6 robots, 19.26 vs 185.1 ms, MOS 3.91 vs 1.23, 2× / 8× throughput), and the story says they're self-reported, since the deck gives no test set-up. Card name "Adwiser" vs project name "ADWISER": the story uses "ADWISER" only for the IISc project. No hero image. No city (the venture has no site; the website field is the IISc project page). |
| `heed` | 19 | Medium | **No hero image** (the deck shows the ESF09 jetboard render). The deck's "Navel Defence" is corrected to naval defence. "CDO" is left unexpanded because the deck doesn't say what it stands for. Website `heedjets.com` serves Heed Jetboards (see the card notes); the second source is `heedjetboards.com`. No city. |

**Applies to all six:**
- `hero` is `null`. `src/pages/stories.cjs` reads `s.hero.ratio`, so a story **must** get a hero before it moves into
  `src/data/stories/`, or the build will fail.
- No person photos, so the cards show initials tiles. The deck slides have headshots, which could be cropped with the founders' consent.
- The closing TIR line paraphrases the programme page (`src/data/nirav-pages/tir.html`: "Six months, funding and IISc
  infrastructure…").
