# TIR 2026 stories, batch 1 (drafts, not published)

> **Update 23 Nov 2026 (see README.md):** Resolved: **AxD** co-founder is Maithili Deshmukh (V3), and Abhay is dropped; **xSpecies** Ola Krutrim figure removed; **Noetics** customer names removed (policy: no customer names, funding or test locations); founder approval is **not** required before publishing (Nirav); heroes are watercolour placeholders until Akshay sends photos; place line is "<Company>, ARTPARK, Bengaluru". Still open: SUTRA vs Yantrik Infotech public name; Hardstone has no website or logo.


Entries 0–5 of `src/data/tir-2026.json`. Drafted 2026-11-22 from "Final presentation__V3.pdf" (TIR cohort 2026 final
presentations) plus the existing `tir-2026.json` fields. Nothing here is rendered: no routes, no links. Each file has
`"draft": true` and `deckPages`.

Conventions taken from the ARTPARK Story Validation Tracker (founders' feedback on the portfolio stories):
- founders correct specific numbers, brand names and emphasis, so figures are attributed ("the team reports", "as
  presented") and kept to what the deck says;
- no invented quotes (an earlier batch of placeholder quotes is still awaiting approval), so these drafts have **no
  quote blocks**;
- no photos of people or sites without the company's OK (A-Thon asked to remove an Army photo), so **`hero` is null**;
- every story needs the founder's review before it goes live, as with the portfolio stories.

| Story | Deck page | Confidence | Gaps and questions for Udita |
|---|---|---|---|
| hardstone-electric | 2 | Medium: the slide is short | No website or logo. Little detail beyond the product line, so the story is short (about 2 min). The registration (Hardstone Electric (OPC) Pvt Ltd, Sept 2024) comes from `tir-2026.json` notes (Tracxn). Check the "Bengaluru" location (ROC Bangalore). Hero: the slide's thermal image, if the founder agrees. |
| xspecies-ai | 3 | High: rich slide | The 85% pick success / 1,500 SKUs figure is from Ola Krutrim (the CEO's former employer), worded as "the team reports"; confirm it may be cited. The design partner is unnamed in the deck (kept unnamed). The heads of mechanical and electronics are unnamed. Hero: the slide's Handy V1 photo. Location unknown. |
| axd | 4 | High | **Co-founder conflict**: V3 says Maithili Deshmukh (CSO); the selection sheet says Abhay Deshmukh. V3 used. Location unknown (the website domain is axd-us.com: India or US base?). Hero: FutureFix screenshots on the slide. |
| sutra | 5 | High on the product, low on identity | **Public name unconfirmed**: SUTRA (product) vs Yantrik Infotech (logo in the deck) vs yantrik.io ("Smart MES, coming soon"). The card uses the Yantrik Infotech logo. Story written as "SUTRA"; rename once confirmed. No website. Hero: the five-layer diagram could be redrawn. |
| ometaura-ai | 6 | Medium | 3PL (V3) vs 2PL (deck) market wording, so "logistics warehouses" is used. "10x simpler assembly" is kept as the team's claim. The sensor labels are read from small text on the render (360° lidar, RGB-D camera). Hero: the Omi-1 render. Location unknown. |
| noetics-technologies | 7 | High | **Customer names** (CONCOR, ZF, Paketta) are as presented; confirm they may be named publicly. "$0 per new use case" is rewritten as "no added cost". Prof. Bharadwaj Amrutur is ARTPARK's own Director: fine as an advisor, but Nirav may want it phrased carefully. Hero: platform screenshots on the slide. |

Before publishing (all six): founder approval; hero images (deck crops with permission, or photos the founders send);
founder photos for the `people` blocks; locations where unknown; and a page template decision (same as the founder
stories, under `/stories/<slug>`, linked from the TIR cards on the Portfolio).
