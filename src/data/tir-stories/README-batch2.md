# TIR 2026 stories, batch 2 (drafts, not published)

> **Update 23 Nov 2026 (see README.md):** Resolved: **Kodeus** is confirmed in the cohort (Nirav, 22 Sep), Zyrix and the Bullieverse funding figure are removed; **Gahan AI** customer names removed (policy: no customer names, funding or test locations); **Foucault** "funding round" wording removed; founder approval is **not** required before publishing (Nirav); heroes are watercolour placeholders; place line is "<Company>, ARTPARK, Bengaluru". Still open: source of Foucault's 1,951 figure; Natheon has no website; BlueForge stage (render only).


Entries 6–11 of `src/data/tir-2026.json`: Kodeus, Natheon, Gahan AI, Foucault, Dunlevon and BlueForge Robotics.
Drafted 2026-11-22 from "Final presentation__V3.pdf" (TIR cohort 2026), one slide per venture, plus the existing
`tir-2026.json` fields. Nothing here is rendered: no routes, no links. Each file has `"draft": true` and `deckPages`.

Same conventions as batch 1 (from the ARTPARK Story Validation Tracker):
- **Attributed figures.** Figures are kept to what the slide says and attributed ("the company says", "as presented").
- **No quote blocks.** The deck has no founder quotes, and none were invented.
- **No hero images.** `hero` is `null`; each slide has a usable picture, listed below.
- **Founder review first.** Every story goes to its founder for review before it goes live.
- **No pronouns.** The deck doesn't state anyone's pronouns, so the text uses names and roles instead.

The deck slides don't say where any of these ventures is based. The meta line reads "<Company>, ARTPARK TIR 2026" until
the founders confirm a city.

| Story | Deck page | Confidence | Gaps and questions for Udita |
|---|---|---|---|
| kodeus | 8 (image-only slide, read visually) | High on the product | **Cohort status**: `tir-2026.json` notes say Kodeus was "pending" (not among the selected) in the selection sheet. Confirm it is in the cohort before publishing. The deck gives roles (CEO, CBO, Engineering Head) but not who co-founded, so no "co-founder" titles are used. The customer agents (Warren, Nash, Alpha with Zyrix) are named as on the slide; confirm they may be named. Hero: the runtime diagram on the slide. |
| natheon | 9 | Medium: a short slide, early stage | **Name**: Natheon (venture) vs Shiras (product). The story uses Natheon, with Shiras as the product. No website. The deck title "Innovative Lead" is written as "Innovation Lead"; confirm. The two faculty advisors (AIIMS and IIT Jodhpur) are named in the story, though the portfolio card leaves them out; confirm they are happy to be named. "Under 30 minutes" and "trace amounts" are the team's claims. Hero: the fabricated-sensor photo or the lab set-up photo. |
| gahan-ai | 10 | High | **"World's first single-chip ... PC-FMCW radar SoC"** is the company's claim, attributed as such. **Customer names**: "paid programmes" with Tata Motors, Brakes India, Madras Engineering ("(DT)" on the slide, unclear) and Garrison, plus samples with Netradyne. Confirm the meaning and that they may be named. The 45 nm RF-SOI chip is written as planned; the slide doesn't say it has taped out. Hero: the truck and Tata Motors mount photos. |
| foucault | 11 | High | The "1,951 GNSS interference events in Indian civil aviation over 24 months" figure and the "₹5,000 jammer" are the company's, attributed; ask for the source of the 1,951 figure. The slide's "zero sovereign alternatives" is left out (NavIC is Indian; the point made is that it shares the L-band). Advisors are named only by organisation (DRDO, ADA, HAL, PRL), as on the slide. Hero: the GNSS + LEO + PNT diagram. |
| dunlevon | 12 | High | **Website**: dunlevon.com is not in the deck (it came from the earlier web check in `tir-2026.json`); confirm. The slide's ADAS image is a **simulation**; the story makes no claim of road testing. "Highway Assist" is left unexpanded. Team members Srinivasan and Mathan Kumar are listed by single or short names as on the slide. Hero: the simulation screenshot or the software-stack diagram. |
| blueforge-robotics | 13 | Medium | **Stage unknown**: the slide's fleet picture is an illustration (render), and it gives no pilots, customers or prototypes. The story describes the design only; ask what has been built and tested. The four leaders are listed with roles (CEO, COO, CTO, CIO); the selection sheet lists only Shivam Panwar and Avinash Mishra as founders, so no "co-founder" titles are used. Hero: the fleet render (label it as an illustration). |

Before publishing (all six):
- founder approval;
- hero images (slide crops with permission, or photos the founders send);
- founder photos for the `people` blocks;
- a location for the meta line;
- the page-template decision shared with batches 1 and 3.
