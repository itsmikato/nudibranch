# Nudibranch – status

Updated: 2026-12-29

## State
- `living-specimen/`: six species, each with its own behaviour: mint drifts, coral bristles, lavender dances, leaf
  sleeps until the pointer's light opens it, sand hides, ink flees. Colour runs from limb base to tip; the alarm
  spreads from the touched spot (coral: from the spine).
- `field-guide-drawings/`: No. 02-06 redrawn in the style of the original No. 01 (`draw.py`).
- The portfolio (`public/specimen/`), the posters and the shop pictures still show the October version.

## Open items
- Mika looks at the new version; then copy it to the portfolio (raise `?v=` there and in `projects.ts`).
- Render the posters again (`node living-specimen/render-posters.mjs`); their footer still says itsmikato.github.io.
- Credit Haeckel on the project page and the posters.
- Live piece in the posters' fonts; a real change between species instead of a cut.
- Not tried on a real phone or in the Simulator.

## Decisions
- 2026-12-29: the original drawing sets the style; the other five follow it (Mika), so all six read as one family.
- 2026-12-29: behaviour is data in `specimens.js`, on top of shared values (`CALM` in `sketch.js`).

## Verify
`node --check living-specimen/sketch.js`, then `python3 -m http.server 8765` and open `localhost:8765/living-specimen/`;
stills: `living-specimen/index.html?print=1…6&state=calm|alarm`.
