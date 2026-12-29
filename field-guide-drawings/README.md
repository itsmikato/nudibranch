# Field-guide drawings

One drawing per Mikatoa species, used by the live specimen (`../living-specimen/`) and the
posters. `01-mint-drifter.svg` is the original Nudibranch drawing and sets the style. `draw.py`
draws the other five with the same strokes: a long stripe along the body, shoulders with a ball
and a joined arm, loose pointed fingers, a mark on the head, and a fine skin that runs on past
every tip. Their poses and anatomy follow Ernst Haeckel's nudibranch plates in *Kunstformen der
Natur* (1904, public domain, via Wikimedia Commons):

| Drawing | Haeckel's species |
|---|---|
| `02-coral-flame.svg` | *Facelina auriculata* |
| `03-lavender-dancer.svg` | *Okenia elegans* |
| `04-leaf-sleeper.svg` | *Hermaea bifida* |
| `05-sand-ember.svg` | *Doto coronata* |
| `06-ink-ghost.svg` | *Ancula gibbosa* |

    python draw.py [folder]     # needs potrace, numpy, scipy; about 5 seconds

Each species is one short function at the end of `draw.py`.

`trace.py` and `haeckel-before-after.png` belong to the first version (October 2026), which traced
Haeckel's contours. Running `trace.py` would overwrite the drawings with that version.
