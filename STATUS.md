# Nudibranch – status

Updated: 2026-12-30

## State
- `living-specimen/`: six species that move like real sea slugs, on a flexible spine: the head leads and the body follows
  its path, limbs trail in the water. Mint floats and closes its fingers, coral crawls and searches, lavender swims in
  bends, leaf sleeps until the pointer's light falls on it, sand pulls itself on like an inchworm, ink glides away.
- `field-guide-drawings/`: No. 02-06 redrawn in the style of the original No. 01 (`draw.py`).
- Posters redrawn (`render-posters.mjs`, 16 s): bigger animal, posed per species (`pose`), footer credits Haeckel and says
  mikato.studio · 2026.
- Copied into the local portfolio (`public/specimen/`, `v=17` in `projects.ts`, posters, shop pictures, link previews, case-study
  text, shop year 2026), **left uncommitted there on purpose**: a commit on its `main` would go live with the next push
  from any session. Commit and push it when Mika says so.
- The live site still shows the October version.
- Checked: all six in the browser (stay in the frame, about 1 ms per frame) and in Simulator Safari; code review done.

## Open items
- Mika looks at localhost:3000/nudibranch and /shop, reads the two new case-study texts, and says whether it goes live.
- Not tried on a real phone.
- Live piece in the posters' fonts; a real change between species instead of a cut.

## Decisions
- 2026-12-29: the original drawing sets the style; the other five follow it (Mika), so all six read as one family.
- 2026-12-29: behaviour is data in `specimens.js`, on top of shared values (`CALM` in `sketch.js`).
- 2026-12-30: movement imitates the real animals instead of a shared wave (Mika); posters and site go live together.

## Verify
`node --check living-specimen/sketch.js`, then `python3 -m http.server 8765` and open `localhost:8765/living-specimen/`;
stills: `living-specimen/index.html?print=1…6&state=calm|alarm`.
