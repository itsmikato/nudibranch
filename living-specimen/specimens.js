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
// when it's alone and when the pointer is close, `hint` how to meet it.
window.SPECIMENS = [
    {
        drawing: '01-mint-drifter.svg',   // the original drawing (dragon-violet/wing_up.svg)
        latin: 'Mikatoa menthae', name: 'mint drifter', eats: 'sea-grass hydroids',
        line: 'Grazes the hydroids in sea-grass meadows; when touched, its tips light up yellow, a warning it borrowed from its food.',
        calm: ['#7fd8cc', '#f0d890'], alarm: ['#00a896', '#ffd23f'],
        behaviour: { curl: 0.34 },   // drifts; its long tips would cross with more
    },
    {
        drawing: '02-coral-flame.svg',   // after Haeckel's Facelina auriculata
        latin: 'Mikatoa corallina', name: 'coral flame', eats: 'soft corals',
        line: 'Lives on the soft corals it eats and keeps their sting; disturbed, it burns red from the inside out.',
        calm: ['#ff9a87', '#fbe3dc'], alarm: ['#f2352a', '#ffd000'],
        // bristles: the limbs spread and tremble, the red comes from the spine
        behaviour: { from: 'spine', contract: -0.16, tense: -0.6, bristle: 0.05, curl: 0.3, speed: 1.2 },
    },
    {
        drawing: '03-lavender-dancer.svg',   // after Haeckel's Okenia elegans
        latin: 'Mikatoa lavandula', name: 'lavender dancer', eats: 'stinging anemones',
        line: 'Feeds on anemones and stores their stinging cells in the tips of its limbs, which turn turquoise the moment it feels threatened.',
        calm: ['#a8a8e6', '#7fe6e0'], alarm: ['#5a3cf0', '#00e0cc'],
        // dances: long, slow, large waves; frightened, it swims harder
        behaviour: { angle: 0.2, curl: 0.7, length: 1.1, speed: 0.75, sway: 0.045, offset: 0.09, turn: 0.2,
                     size: 0.76, contract: 0.12, tense: 0.35, hurry: 2 },
    },
    {
        drawing: '04-leaf-sleeper.svg',   // after Haeckel's Hermaea bifida
        latin: 'Mikatoa foliata', name: 'leaf sleeper', eats: 'green algae',
        line: 'Keeps the green of the algae it eats alive in its body and sleeps folded until light falls on it; disturbed, it flashes cyan.',
        calm: ['#a8f0c0', '#a8a8e6'], alarm: ['#14b85a', '#00c8f0'],
        // sleeps folded; where the pointer's light falls, the limbs open. The alarm is a flash
        behaviour: { sleep: 0.42, speed: 0.6, breathe: 0.05, offset: 0.015, turn: 0.03, contract: 0.45, calmDown: 0.3 },
        states: ['asleep', 'awake'], hint: 'come slowly, like light',
    },
    {
        drawing: '05-sand-ember.svg',   // after Haeckel's Doto coronata
        latin: 'Mikatoa arenaria', name: 'sand ember', eats: 'sponges in sandy shallows',
        line: 'Hides on sandy ground, almost invisible, until something comes too close; then its tips glow like embers.',
        calm: ['#f0d890', '#ff9a87'], alarm: ['#ffab00', '#ff2d6f'],
        // hides: nearly paper until someone is close; then its embers glow for a long time
        behaviour: { hide: 0.85, angle: 0.06, curl: 0.3, speed: 0.6, offset: 0.01, turn: 0.02, calmDown: 0.72 },
        states: ['hidden', 'found'], hint: 'look closely',
    },
    {
        drawing: '06-ink-ghost.svg',   // after Haeckel's Ancula gibbosa
        latin: 'Mikatoa atramentum', name: 'ink ghost', eats: 'unknown',
        line: 'The rarest of the six. Its food is unknown; at rest it is pure ink, and only its warning shows any colour.',
        calm: ['#141414', '#141414'], alarm: ['#141414', '#ff2d6f'],
        // shy: keeps away from the pointer and shows its colour only briefly
        behaviour: { flee: 0.3, glow: 2.2, size: 0.6, hurry: 2.5, contract: 0.2, calmDown: 0.2, length: 1.5 },
        states: ['calm', 'wary'], hint: 'try to come close',
    },
];
