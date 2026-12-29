// specimens.js – shared by the live sketch (sketch.js) and the field-guide posters (poster.html)
//
// The field guide: six species of the invented genus Mikatoa. Each has a body colour and
// a tip colour, calm (pastels from the website) and alarmed (warning colours, chosen to
// blend cleanly into the body colour). Like real nudibranchs, each takes its colour – and
// its warning – from what it eats. Each species has its own drawing in
// field-guide-drawings/ (No. 01 is the original; draw.py draws the others in its style, with
// poses and anatomy after Ernst Haeckel's plates, 1904).
//
// `behaviour` is how a species differs from the calm drifting they share; what each
// setting means is explained at CALM in sketch.js. `states` are the words for its state
// when it's alone and when the pointer is close, `hint` how to meet it. `head` points from
// the middle of the drawing to the head. `after` is the species on Haeckel's plate, `pose`
// how it's bent and turned on its poster.
window.SPECIMENS = [
    {
        drawing: '01-mint-drifter.svg',   // the original drawing (dragon-violet/wing_up.svg)
        latin: 'Mikatoa menthae', name: 'mint drifter', eats: 'sea-grass hydroids',
        line: 'Grazes the hydroids in sea-grass meadows; when touched, its tips light up yellow, a warning it borrowed from its food.',
        calm: ['#7fd8cc', '#f0d890'], alarm: ['#00a896', '#ffd23f'],
        // floats like the blue dragon (Glaucus): rocks in the swell, bends slowly, and closes
        // its fingers one group at a time
        head: [1, -1],
        behaviour: { flex: 0.2, stroke: 0.7, offset: 0.045, turn: 0.13, angle: 0.13, curl: 0.3, speed: 0.9,
                     water: 0.3, grasp: 0.6, every: 1.6, look: 0.15, crawl: 0.012, size: 0.78 },
    },
    {
        drawing: '02-coral-flame.svg', after: 'Facelina auriculata',
        pose: { turn: 0.12, bend: -0.22 },
        latin: 'Mikatoa corallina', name: 'coral flame', eats: 'soft corals',
        line: 'Lives on the soft corals it eats and keeps their sting; disturbed, it burns red from the inside out.',
        calm: ['#ff9a87', '#fbe3dc'], alarm: ['#f2352a', '#ffd000'],
        // crawls like Facelina: busy, the head always searching. Bristles when disturbed:
        // the limbs spread and tremble, the red comes from the spine
        head: [-0.3, -1],
        behaviour: { crawl: 0.055, bouts: [10, 3], look: 0.5, curious: 0.7, angle: 0.15, curl: 0.25, speed: 2.1, length: 2.2,
                     from: 'spine', contract: -0.16, bristle: 0.05, grasp: 0.25 },
    },
    {
        drawing: '03-lavender-dancer.svg', after: 'Okenia elegans',
        pose: { turn: 0.1, bend: 0.5 },
        latin: 'Mikatoa lavandula', name: 'lavender dancer', eats: 'stinging anemones',
        line: 'Feeds on anemones and stores their stinging cells in the tips of its limbs, which turn turquoise the moment it feels threatened.',
        calm: ['#a8a8e6', '#7fe6e0'], alarm: ['#5a3cf0', '#00e0cc'],
        // swims like Melibe: throws head and tail to the same side, then to the other, and
        // glides in between; frightened, it swims harder
        head: [-1, 1],
        behaviour: { crawl: 0.07, bouts: [8, 4], flex: 0.75, stroke: 2.3, look: 0.1, foot: 0.02, offset: 0.03, angle: 0.12, curl: 0.4,
                     lag: 1.1, size: 0.62, contract: 0.12, shrink: 0.04, tense: 0.2, hurry: 1.2 },
    },
    {
        drawing: '04-leaf-sleeper.svg', after: 'Hermaea bifida',
        pose: { turn: -0.1, bend: 0.2 },
        latin: 'Mikatoa foliata', name: 'leaf sleeper', eats: 'green algae',
        line: 'Keeps the green of the algae it eats alive in its body and sleeps folded until light falls on it; disturbed, it flashes cyan.',
        calm: ['#a8f0c0', '#a8a8e6'], alarm: ['#14b85a', '#00c8f0'],
        // sleeps folded; where the pointer's light falls the limbs open, and it crawls after
        // the light, as slugs do that keep living algae. The alarm is a flash
        head: [1, -1],
        behaviour: { sleep: 0.42, crawl: 0.035, look: 0.3, curious: 0.8, speed: 0.8, angle: 0.13, offset: 0.012, turn: 0.03,
                     water: 0.12, grasp: 0.2, every: 5, contract: 0.45, calmDown: 0.3 },
        states: ['asleep', 'awake'], hint: 'come slowly, like light',
    },
    {
        drawing: '05-sand-ember.svg', after: 'Doto coronata',
        pose: { turn: -0.12, bend: -0.25 },
        latin: 'Mikatoa arenaria', name: 'sand ember', eats: 'sponges in sandy shallows',
        line: 'Hides on sandy ground, almost invisible, until something comes too close; then its tips glow like embers.',
        calm: ['#f0d890', '#ff9a87'], alarm: ['#ffab00', '#ff2d6f'],
        // sits still for a long time, then pulls itself on like an inchworm. Nearly paper until
        // someone is close; then it holds still and its embers glow for a long time
        head: [1, -1],
        behaviour: { hide: 0.85, crawl: 0.05, bouts: [6, 7], inch: 1, foot: 0.11, look: 0.35, angle: 0.07, curl: 0.2, speed: 0.8,
                     offset: 0.006, turn: 0.015, water: 0.1, grasp: 0.2, every: 5, shrink: 0.16, calmDown: 0.72 },
        states: ['hidden', 'found'], hint: 'look closely',
    },
    {
        drawing: '06-ink-ghost.svg', after: 'Ancula gibbosa',
        pose: { turn: -0.15, bend: -0.25 },
        latin: 'Mikatoa atramentum', name: 'ink ghost', eats: 'unknown',
        line: 'The rarest of the six. Its food is unknown; at rest it is pure ink, and only its warning shows any colour.',
        calm: ['#141414', '#141414'], alarm: ['#141414', '#ff2d6f'],
        // glides about smoothly; turns away from the pointer and swims off, and shows its
        // colour only briefly
        head: [1, -1],
        behaviour: { flee: 4, crawl: 0.06, bouts: [12, 3], flex: 0.22, stroke: 1.8, look: 0.4, glow: 2.2, size: 0.6, hurry: 2.5,
                     contract: 0.2, shrink: 0.06, calmDown: 0.25, length: 1.3 },
        states: ['calm', 'wary'], hint: 'try to come close',
    },
];
