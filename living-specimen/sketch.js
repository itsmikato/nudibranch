// sketch.js – p5.js
// Living specimen: the Nudibranch field guide's species as creatures in water.
//
// No poses are needed. The motion follows how sea slugs really move:
//  - the body is a flexible chain. The head decides where to go and the rest follows
//    along its path; swimmers bend the whole body from side to side; crawlers stretch
//    and shorten in waves that run along the foot
//  - the limbs (cerata) beat in a wave along the body, a little unevenly, out of step on
//    the two sides; their tips lag behind, water pushes them, and now and then one group
//    closes and opens like a hand
//  - it moves in bouts: it goes, stops, looks around with its head, and goes on
//
// Like a real nudibranch it reacts to being disturbed: stir fast and it pulls its limbs
// in, its pastel colours flare into strong warning colours (nudibranchs warn with colour,
// often of poison taken from their food), then it calms down and slowly unfolds again.
// The colour starts where it was touched and runs through the body, out to the tips.
// Each species does this in its own way (`behaviour` in specimens.js): one bristles, one
// sleeps until your pointer warms it like light, one hides, one flees.
// A click or tap shows the next specimen of the field guide.

// the drawing: set by the page (<body data-drawing="…">), else the original in this repo
// each species has its own drawing (specimens.js); the folder they're in is set by the
// page (<body data-drawings="…">), else this repo's field-guide-drawings/
const DRAWINGS = document.body.dataset.drawings || '../field-guide-drawings/';

// embedded in another page (?embed, e.g. the portfolio's project page): the page must
// still scroll on phones, so only sideways swipes stir there
const EMBEDDED = new URLSearchParams(location.search).has('embed');

// a still for the field-guide posters (?print=3&state=alarm): one fixed pose, no label,
// a transparent background, lines as thick as the canvas is large
const PRINT = new URLSearchParams(location.search).get('print');
const PRINT_TIME = 2.6;         // the moment of the motion the posters show (seconds)
const STEP = 3;                 // sample a point every 3 units along each outline

// the field guide (the six species, their names and colours): specimens.js

// the motion they share; a species' behaviour can change any of it. Lengths are shares of
// the body's length, angles are radians
const CALM = {
    size: 0.7,                  // the body's length as a share of the frame
    // the body
    crawl: 0,                   // speed when it goes, body lengths per second
    bouts: [9, 4],              // seconds it goes, seconds it rests (about)
    flex: 0,                    // how far head and tail bend to the same side, swimming
    stroke: 1,                  // speed of those bends (radians per second)
    foot: 0.03,                 // how much the body stretches and shortens in waves
    inch: 0,                    // 1: it moves in pulls, like an inchworm
    look: 0.3,                  // how far the head turns while it searches
    curious: 0,                 // how much the head turns to a calm pointer
    offset: 0.02, turn: 0.05,   // rocking in the swell
    // the limbs
    angle: 0.17,                // how far they beat
    curl: 0.35,                 // how far their tips bend after them
    length: 1.6,                // waves along the body
    speed: 1.3,                 // radians per second
    stagger: 0.9,               // how far one side runs behind the other
    pulse: 0.05,                // they grow longer and shorter
    lag: 0.8,                   // how much they trail when the body turns
    water: 0.22,                // how much moving water pushes them
    grasp: 0.35,                // how far a group closes, now and then
    every: 3,                   // seconds between two such closings (about)
    glow: 1,                    // how far the tips' colour reaches into the limbs
    // frightened
    contract: 0.38,             // how far the limbs pull in (below 0: they spread)
    shrink: 0.12,               // how much shorter the body gets
    tense: -0.6,                // how the beat changes (-0.6: 60 % smaller)
    hurry: 0,                   // how much faster it beats
    bristle: 0,                 // a fast tremble of the limbs
    calmDown: 0.55,             // how much fear is left after one second
    from: 'touch',              // where the colour starts: 'touch' or 'spine'
    // towards a pointer that comes near slowly
    sleep: 0,                   // how far the limbs are folded until the pointer's light falls on them
    hide: 0,                    // how much it fades into the paper until the pointer is close
    flee: 0,                    // how much faster it goes when it turns away from the pointer
};
// how far each part of the body runs ahead of or behind the wave (radians). It's a shift
// that swings back and forth, never a different speed: different speeds would pull
// neighbouring points further apart every second until the drawing tears
const RHYTHM = 0.7;
const NODES = 33;               // links of the chain, from the head (0) to the tail

// the fright
const STARTLE_SPEED = 900;      // pointer speed (px/s) that starts a fright
const ALARM_RUN = 0.6;          // seconds the colour needs to run along the whole body

// line widths on screen, in pixels: fine, like a pen line (the shapes' line is the finest)
const LINE = { outline: 0.8, shapes: 0.5 };

const PAPER = '#f2efe9';
const INK = '#141414';

// the current species' drawing (all six are read at the start and kept in `drawings`)
let shapes = [];                // { outline, pts: [{ x, y, s, d, r, o1, o2 }] }
let tips = [];                  // the ends of the limbs: { p, reach }
let axis = null;                // centre, direction along the body, and its normal
let bodyLength = 1, maxD = 1;
const drawings = [];
let specimen = 0;
let ways = CALM;                // how the current species behaves
let fear = 0;                   // 0 = calm, 1 = fully frightened
let front = 0;                  // how far the alarm has run from where it started
let touched = null;             // where it started (in the drawing)
let beat = 0;                   // the wave's own clock, so that it can speed up without a jump
let pointer = null;             // the pointer, in the drawing's coordinates
let light = null;               // follows the pointer softly
let near = 0;                   // 0 = nobody there, 1 = the pointer is close
let view = null;                // where the frame's middle is on screen, and the scale
let me = null;                  // the moving body: see born()
let water = { x: 0, y: 0 };     // where the water pushes right now
let wake = { x: 0, y: 0 };      // the water the pointer stirs, and where (it settles after the pointer left)
let stirred = null;
let last = null;                // previous pointer position, to measure its speed
let mouseGone = false;          // the mouse has left the page (or the frame it's embedded in)
let touching = false;           // on touch screens the pointer only counts while a finger is down
const touchScreen = window.matchMedia('(hover: none)').matches;

function setup() {
    const canvas = createCanvas(windowWidth, windowHeight);
    if (EMBEDDED) canvas.elt.style.touchAction = 'pan-y';
    pixelDensity(Math.min(2, window.devicePixelRatio || 1));
    if (PRINT) {
        specimen = Number(PRINT) - 1;
    }
    noiseSeed(7);               // the rhythms are the same on every visit

    Promise.all(SPECIMENS.map((sp) => fetch(DRAWINGS + sp.drawing + '?v=3').then((res) => res.text())))
        .then((texts) => {
            // (a poster only needs its own)
            texts.forEach((text, i) => { if (!PRINT || i === specimen) drawings[i] = readDrawing(text); });
            show(specimen);
        })
        .catch((err) => console.error('Could not load the drawings', err));
}

/* make a species' drawing the current one */
function show(i) {
    ({ shapes, tips, axis, bodyLength, maxD } = drawings[i]);
    ways = { ...CALM, ...SPECIMENS[i].behaviour };
    fear = near = front = 0;
    touched = pointer = light = stirred = null;
    me = born(SPECIMENS[i].head);
    wake = { x: 0, y: 0 };
    if (PRINT) {                // a still: awake, visible, the alarm everywhere
        fear = new URLSearchParams(location.search).get('state') === 'alarm' ? 1 : 0;
        near = 1;
        front = Infinity;
        beat = PRINT_TIME * ways.speed;
    }
    bendBody(PRINT ? PRINT_TIME : millis() / 1000);
    me.slow.set(me.turn);
}

/* every path as a list of points, then the body's axis from all of them */
function readDrawing(svgText) {
    shapes = [];
    const doc = new DOMParser().parseFromString(svgText, 'image/svg+xml');
    // the browser only measures paths that are part of a document
    const holder = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    holder.style.position = 'absolute';
    holder.style.visibility = 'hidden';
    document.body.appendChild(holder);

    doc.querySelectorAll('path').forEach((src) => {
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', src.getAttribute('d'));
        holder.appendChild(path);
        const total = path.getTotalLength();
        const pts = [];
        for (let l = 0; l < total; l += STEP) {
            const p = path.getPointAtLength(l);
            pts.push({ x: p.x, y: p.y });
        }
        shapes.push({ outline: src.id === 'outline', pts });
    });
    holder.remove();

    findAxis();
    return { shapes, tips: findTips(), axis, bodyLength, maxD };
}

/* the ends of the limbs. On a small picture of the silhouette, the thick middle is the
   body; every other spot knows how far it is from the body when you walk inside the
   animal. Where the outline is furthest away, there is a tip */
function findTips() {
    const pts = shapes.flatMap((sh) => sh.pts);
    const x0 = Math.min(...pts.map((p) => p.x)), x1 = Math.max(...pts.map((p) => p.x));
    const y0 = Math.min(...pts.map((p) => p.y)), y1 = Math.max(...pts.map((p) => p.y));
    const unit = Math.max(x1 - x0, y1 - y0) / 220;      // one pixel, in the drawing's units
    const w = Math.ceil((x1 - x0) / unit) + 4, h = Math.ceil((y1 - y0) / unit) + 4;
    const pic = document.createElement('canvas');
    pic.width = w; pic.height = h;
    const g = pic.getContext('2d');
    for (const sh of shapes) {
        g.beginPath();
        for (const p of sh.pts) g.lineTo((p.x - x0) / unit + 2, (p.y - y0) / unit + 2);
        g.closePath();
        g.fill();
        g.stroke();             // thin tips stay connected
    }
    const inside = g.getImageData(0, 0, w, h).data;
    const steps = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
        [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];

    // the way from the given spots to every other one
    const walk = (dist, queue, open) => {
        for (let q = 0; q < queue.length; q++) {
            const i = queue[q], x = i % w, y = (i - x) / w;
            for (const [sx, sy, len] of steps) {
                const nx = x + sx, ny = y + sy, k = ny * w + nx;
                if (nx < 0 || ny < 0 || nx >= w || ny >= h || !open(k)) continue;
                if (dist[i] + len < dist[k] - 0.001) { dist[k] = dist[i] + len; queue.push(k); }
            }
        }
        return dist;
    };
    const isIn = (k) => inside[k * 4 + 3] > 100;
    const thick = new Float32Array(w * h).fill(Infinity), edge = [];
    for (let k = 0; k < w * h; k++) if (!isIn(k)) { thick[k] = 0; edge.push(k); }
    walk(thick, edge, isIn);
    let most = 0;
    for (let k = 0; k < w * h; k++) most = Math.max(most, thick[k]);

    // the body: where it's thick, and the spine up to near its ends
    const far = new Float32Array(w * h).fill(Infinity), body = [];
    for (let k = 0; k < w * h; k++) {
        if (!isIn(k)) continue;
        const x = (k % w - 2) * unit + x0 - axis.cx, y = (Math.floor(k / w) - 2) * unit + y0 - axis.cy;
        const s = x * axis.ux + y * axis.uy, d = x * axis.nx + y * axis.ny;
        const spine = Math.abs(d) < 0.03 * bodyLength && Math.abs(s) < 0.3 * bodyLength;
        if (thick[k] > 0.55 * most || spine) { far[k] = 0; body.push(k); }
    }
    walk(far, body, isIn);
    const farAt = (p) => {
        const v = far[Math.round((p.y - y0) / unit + 2) * w + Math.round((p.x - x0) / unit + 2)];
        return Number.isFinite(v) ? v * unit : 0;
    };

    const found = [];
    const around = Math.max(2, Math.round(0.018 * bodyLength / STEP));
    for (const sh of shapes.filter((o) => o.outline)) {
        const f = sh.pts.map(farAt), n = f.length;
        for (let i = 0; i < n; i++) {
            if (f[i] < 0.05 * bodyLength) continue;
            let top = true;
            for (let j = 1; j <= around && top; j++) {
                top = f[i] >= f[(i + j) % n] && f[i] > f[(i - j + n) % n];
            }
            if (!top) continue;
            // a tip is pointed: the outline turns back there (a bay between two limbs doesn't)
            const p = sh.pts[i], a = sh.pts[(i + around * 2) % n], b = sh.pts[(i - around * 2 + n * 2) % n];
            const ax = a.x - p.x, ay = a.y - p.y, bx = b.x - p.x, by = b.y - p.y;
            if ((ax * bx + ay * by) / (Math.hypot(ax, ay) * Math.hypot(bx, by) || 1) < -0.1) continue;
            found.push({ p: sh.pts[i], reach: Math.min(f[i] * 0.9, 0.2 * bodyLength) });
        }
    }
    return found;
}

/* the body's direction: the main axis of all points (principal component) */
function findAxis() {
    const all = shapes.filter((sh) => !sh.outline).flatMap((sh) => sh.pts);
    const cx = all.reduce((a, p) => a + p.x, 0) / all.length;
    const cy = all.reduce((a, p) => a + p.y, 0) / all.length;
    let xx = 0, xy = 0, yy = 0;
    for (const p of all) {
        const dx = p.x - cx, dy = p.y - cy;
        xx += dx * dx; xy += dx * dy; yy += dy * dy;
    }
    const theta = 0.5 * Math.atan2(2 * xy, xx - yy);
    const ux = Math.cos(theta), uy = Math.sin(theta);
    axis = { cx, cy, ux, uy, nx: -uy, ny: ux };

    // each point's place along the body (s) and distance from the spine (d)
    let maxS = 0;
    maxD = 1;
    for (const sh of shapes) {
        for (const p of sh.pts) {
            const dx = p.x - cx, dy = p.y - cy;
            p.s = dx * ux + dy * uy;
            p.d = dx * axis.nx + dy * axis.ny;
            maxS = Math.max(maxS, Math.abs(p.s));
            maxD = Math.max(maxD, Math.abs(p.d));
        }
    }
    bodyLength = 2 * maxS;
    for (const sh of shapes) {
        for (const p of sh.pts) {
            p.r = Math.abs(p.d) / maxD;
            p.r13 = Math.pow(p.r, 1.3);
            p.side = Math.sign(p.d);
            // the rhythm comes from where a point is, not which shape it belongs to:
            // neighbouring points (a limb and the outline around it) share it
            const nx = p.s / bodyLength * 3, ny = p.d / maxD * 1.5;
            p.o1 = RHYTHM * (noise(nx, ny) * 2 - 1);
            p.o2 = RHYTHM * (noise(nx + 40, ny + 40) * 2 - 1);
        }
    }
}

function rotate2(x, y, a) {
    const c = Math.cos(a), s = Math.sin(a);
    return [x * c - y * s, x * s + y * c];
}

const smooth = (x) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };

/* how alarmed this spot is: nothing until the alarm has run there from where it began */
function alarmAt(p) {
    if (fear < 0.002) return 0;
    if (front === Infinity) return fear;
    const way = ways.from === 'spine' || !touched ? Math.abs(p.d) * 1.6 : Math.hypot(p.x - touched.x, p.y - touched.y);
    return fear * smooth((front - way) / (0.22 * bodyLength));
}

/* how much of the pointer's light falls on this spot */
function lightAt(p) {
    if (PRINT) return 1;
    if (!light) return 0;
    const k = Math.hypot(p.x - light.x, p.y - light.y) / (0.42 * bodyLength);
    return near * Math.exp(-k * k);
}

const rand = (a, b) => a + Math.random() * (b - a);
const ease = (dt, rate) => 1 - Math.exp(-dt * rate);
const between = (x, a, b) => Math.max(a, Math.min(b, x));
/* an angle's shortest way round, -PI to PI */
const wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));

/* a body at rest, as drawn. `head` says to which side of the drawing the head is */
function born(head) {
    const zero = () => new Float64Array(NODES);
    return {
        h: Math.sign(head[0] * axis.ux + head[1] * axis.uy) || 1,   // the axis runs to the head (1) or to the tail
        x: 0, y: 0,             // its middle, from the middle of the frame (drawing units)
        path: zero(),           // each link's direction on the way it goes (0 = as drawn)
        turn: zero(),           // the same with swimming, looking and rocking: what you see
        slow: zero(),           // follows `turn` late: the limbs trail by the difference
        px: zero(), py: zero(), // where the links are
        go: 0, going: false, wait: rand(0.5, 1.5),      // the bouts
        goal: null, goalAge: 0, // the spot it's heading for
        look: 0,                // how far the head is turned
        swim: 0, foot: 0,       // clocks of the swimming strokes and of the foot's waves
        speed: 0,
        grasps: [], next: rand(0.5, 2),
    };
}

/* the direction from the tail to the head at a link */
function forward(turn) {
    return rotate2(axis.ux * me.h, axis.uy * me.h, turn);
}

/* how far its middle may get from the frame's middle, so that it stays in sight */
function room2() {
    const free = (size) => Math.max(0.05, (size / (view.fit * bodyLength) - 0.96) / 2) * bodyLength;
    return { x: free(width), y: free(view.room) };
}

/* the animal's own life for dt seconds: when it goes, where to, and how the chain follows */
function live(t, dt) {
    // bouts of moving; a sleeper only gets up in the light, a hiding one holds still when
    // someone is near, a shy one hurries off
    me.wait -= dt;
    if (me.wait < 0) {
        me.going = !me.going;
        me.wait = ways.bouts[me.going ? 0 : 1] * rand(0.6, 1.4);
    }
    const chased = ways.flee && pointer ? near : 0;
    let drive = me.going ? 1 : 0;
    if (ways.sleep) drive = near > 0.4 ? 1 : 0;
    if (ways.hide) drive *= 1 - near;
    if (ways.flee) drive = Math.max(drive, chased, Math.min(1, fear * 3));
    else if (ways.hurry) drive = Math.max(drive, Math.min(1, fear * 3));    // a swimmer swims harder
    else drive *= 1 - Math.min(1, fear * 2);            // the others stop when frightened
    me.go += (drive - me.go) * ease(dt, drive > me.go ? 1.6 : 0.9);

    // where to: a new spot now and then; towards the light, or away from the pointer
    const free = room2();
    me.goalAge -= dt;
    const at = pointer && pointer.world;
    if (chased > 0.25 && at) {
        const dx = me.x - at.x, dy = me.y - at.y, d = Math.hypot(dx, dy) || 1;
        me.goal = { x: dx / d * free.x * 1.2, y: dy / d * free.y * 1.2 };
        me.goalAge = 2;
    } else if (ways.sleep && at) {
        me.goal = { x: between(at.x, -free.x, free.x), y: between(at.y, -free.y, free.y) };
        me.goalAge = 1;
    } else if (!me.goal || me.goalAge < 0 || Math.hypot(me.goal.x - me.x, me.goal.y - me.y) < 0.06 * bodyLength) {
        const a = rand(0, 2 * Math.PI), far = Math.sqrt(rand(0.2, 1));
        me.goal = { x: Math.cos(a) * far * free.x, y: Math.sin(a) * far * free.y };
        me.goalAge = rand(8, 16);
    }

    // going: inchworms pull, swimmers push with every stroke
    const hurry = 1 + ways.hurry * fear + ways.flee * chased;
    me.foot += (1.1 + 1.6 * me.go) * (ways.inch ? 0.9 : 1) * hurry * dt;
    me.swim += ways.stroke * (0.55 + 0.45 * me.go) * hurry * dt;
    let push = 1;
    if (ways.inch) push = 2 * Math.max(0, Math.sin(me.foot * 1.0 + 0.6));
    else if (ways.flex > 0.3) push = 0.5 + Math.abs(Math.cos(me.swim));
    me.speed = ways.crawl * me.go * push * hurry;

    // the head turns towards the goal; every link takes over the direction of the one
    // before it as the body moves on, so the animal bends along its own path
    const path = me.path;
    const [fx, fy] = forward(path[0]);
    const gx = me.goal.x - me.x, gy = me.goal.y - me.y;
    const off = wrap(Math.atan2(gy, gx) - Math.atan2(fy, fx));
    const steer = between(off * 1.5, -1, 1) * me.speed;
    path[0] += between(steer * 1.7 * dt, -0.05, 0.05);
    const pass = Math.min(0.9, me.speed * dt * (NODES - 1));
    for (let i = NODES - 1; i > 0; i--) path[i] += (path[i - 1] - path[i]) * pass;
    // in water it also swings round as a whole, and slowly straightens
    const mean = path.reduce((a, b) => a + b, 0) / NODES;
    const swing = between(off, -1, 1) * Math.min(me.speed * 3.2, 0.9) * dt;
    for (let i = 0; i < NODES; i++) path[i] += swing + (mean - path[i]) * ease(dt, 0.05);

    // the middle moves as the chain does: along the line from its tail to its head
    const l = (NODES - 1);
    me.x += (me.px[0] - me.px[l]) * me.speed * dt;
    me.y += (me.py[0] - me.py[l]) * me.speed * dt;
    me.x += (between(me.x, -free.x, free.x) - me.x) * ease(dt, 1.5);
    me.y += (between(me.y, -free.y, free.y) - me.y) * ease(dt, 1.5);

    // the head searches while it rests, and turns to a calm visitor
    let look = ways.look * (1 - 0.5 * me.go) * 2.4 * (noise(t * 0.28, 90) * 2 - 1);
    if (ways.curious && at) {
        const [hx, hy] = forward(me.turn[0] - me.look);
        const bearing = wrap(Math.atan2(at.y - me.py[0], at.x - me.px[0]) - Math.atan2(hy, hx));
        look += (between(bearing, -0.8, 0.8) * ways.curious - look) * near * (1 - fear);
    }
    if (ways.sleep) look *= near;
    me.look += (look - me.look) * ease(dt, 1.8);

    // the water: a slow, turning swell, plus what the pointer stirs up
    water = {
        x: (noise(t * 0.16, 10) - 0.5) * 3 + 0.35 * Math.sin(t * 0.8),
        y: (noise(t * 0.16, 50) - 0.5) * 3 + 0.35 * Math.cos(t * 0.63),
    };
    wake.x *= Math.pow(0.12, dt);
    wake.y *= Math.pow(0.12, dt);

    // now and then a group of limbs closes and opens again
    me.next -= dt;
    if (me.next < 0) {
        me.next = ways.every * rand(0.4, 1.6);
        me.grasps.push({ x: rand(-0.75, 0.85), side: Math.random() < 0.5 ? -1 : 1, age: 0, lasts: rand(1.8, 3.2),
                         how: ways.grasp * rand(0.6, 1.2) * (Math.random() < 0.75 ? 1 : -0.6) });
    }
    for (const g of me.grasps) g.age += dt;
    me.grasps = me.grasps.filter((g) => g.age < g.lasts);

    bendBody(t);
    for (let i = 0; i < NODES; i++) me.slow[i] += (me.turn[i] - me.slow[i]) * ease(dt, 2.6);
}

/* the chain as you see it: the path, with swimming, looking and rocking on top */
function bendBody(t) {
    const step = bodyLength / (NODES - 1);
    const rock = PRINT ? 0 : ways.turn * (Math.sin(t * 0.47) + 0.6 * Math.sin(t * 0.29 + 1));
    // a swimmer strokes hard while it goes and only sways while it glides; fright makes a
    // shy one throw itself from side to side
    const flex = PRINT ? 0 : ways.flex * (0.3 + 0.7 * me.go) * (1 + 0.6 * fear * (ways.hurry > 0 ? 1 : 0));
    const pose = { turn: 0, bend: 0, ...SPECIMENS[specimen].pose };     // of the posters
    let mx = 0, my = 0;
    for (let i = 0; i < NODES; i++) {
        const x = 1 - 2 * i / (NODES - 1);              // 1 = head, -1 = tail
        me.turn[i] = me.path[i] + rock + (PRINT ? pose.turn + pose.bend * x : 0)
            + flex * x * Math.sin(me.swim - 0.9 * (1 - x))              // the bend runs from head to tail
            + me.look * smooth((x - 0.1) / 0.9);
        if (i) {
            const wave = Math.sin(me.foot + i / NODES * (ways.inch ? 2.2 : 7));
            const long = PRINT ? 0 : ways.foot * wave * (0.4 + 0.6 * me.go);
            const link = step * (1 + long) * (1 - ways.shrink * fear);
            const [fx, fy] = forward((me.turn[i] + me.turn[i - 1]) / 2);
            me.px[i] = me.px[i - 1] - fx * link;
            me.py[i] = me.py[i - 1] - fy * link;
        } else {
            me.px[0] = me.py[0] = 0;
        }
        mx += me.px[i] / NODES;
        my += me.py[i] / NODES;
    }
    const swell = PRINT ? 0 : ways.offset * bodyLength;
    const dx = me.x - mx + swell * (Math.sin(t * 0.53) + 0.5 * Math.sin(t * 0.31));
    const dy = me.y - my + swell * (Math.cos(t * 0.44) + 0.5 * Math.sin(t * 0.37 + 2));
    for (let i = 0; i < NODES; i++) { me.px[i] += dx; me.py[i] += dy; }
}

/* where a limb or feeler is about to leave the frame, the water carries the animal back */
function stayInSight(box) {
    const w = 0.485 * width / view.fit, h = 0.485 * view.room / view.fit, k = ease(Math.min(0.1, deltaTime / 1000), 5);
    me.x += (Math.max(0, -w - box.x0) - Math.max(0, box.x1 - w)) * k;
    me.y += (Math.max(0, -h - box.y0) - Math.max(0, box.y1 - h)) * k;
}

/* a closing hand: quick to close, slow to open */
function graspAt(p, x) {
    let sum = 0;
    for (const g of me.grasps) {
        if (g.side !== p.side) continue;
        const u = g.age / g.lasts, k = (x - g.x) / 0.3;
        sum += g.how * smooth(u / 0.35) * smooth((1 - u) / 0.6) * Math.exp(-k * k);
    }
    return sum;
}

/* where a point of the drawing is at time t, from the middle of the frame */
function place(p, t) {
    // its spot on the chain
    const x = 2 * p.s * me.h / bodyLength;              // 1 = head, -1 = tail
    const at = between((1 - x) / 2 * (NODES - 1), 0, NODES - 1.001);
    const i = Math.floor(at), f = at - i;
    const mid = (a) => a[i] + (a[i + 1] - a[i]) * f;
    const turn = mid(me.turn);

    // the beat: a wave from the tail to the head, quicker one way than the other, plus a
    // bounded shift that drifts slowly over time
    const alarm = alarmAt(p);
    const folded = ways.sleep * (1 - lightAt(p));
    const shift = p.o1 * Math.sin(t * 0.21) + p.o2 * Math.cos(t * 0.17);
    const phase = -x / 2 * ways.length * 2 * Math.PI - beat + shift + (p.side > 0 ? ways.stagger : 0);
    const uneven = (a) => Math.sin(a + 0.5 * Math.sin(a));
    // (the feelers on the head are held out, they beat much less)
    const feeler = 1 - 0.75 * smooth((x - 0.6) / 0.25);
    const tense = (1 + ways.tense * alarm) * (1 - Math.min(1, folded * 1.6)) * feeler;
    const grasp = graspAt(p, x) * (1 - alarm) * feeler;

    // how long the limb is: it pulses, pulls in when frightened, folds asleep
    const d = p.d * (1 + ways.pulse * tense * Math.sin(phase + 1.2) * p.r)
        * (1 - Math.max(ways.contract * alarm, folded) * Math.pow(p.r, 1.2)
        - (ways.contract < 0 ? ways.contract * alarm * p.r : 0));

    // how the whole limb turns: "back" is towards the tail, on either side
    const back = me.h * p.side;
    let a = back * (ways.angle * tense * uneven(phase) - 0.6 * grasp + between(me.speed, 0, 0.4) * 1.2);
    a += ways.bristle * alarm * Math.sin(t * 34 + p.s / bodyLength * 60);
    // it trails when the body turns, and the water pushes it
    a += between((mid(me.slow) - turn) * ways.lag, -0.6, 0.6);
    let [ox, oy] = rotate2(axis.nx * d, axis.ny * d, turn);
    if (!PRINT) {
        let wx = water.x, wy = water.y;
        if (stirred) {
            const k = Math.hypot(p.x - stirred.x, p.y - stirred.y) / (0.3 * bodyLength), w = Math.exp(-k * k);
            wx += wake.x * w;
            wy += wake.y * w;
        }
        const len = Math.hypot(ox, oy) || 1;
        a += between(ways.water * (1 - folded) * (ox * wy - oy * wx) / len, -0.5, 0.5);
    }
    a *= p.r13;
    [ox, oy] = rotate2(ox, oy, a);

    // beyond the middle of the limb a second bend, a little later: the tip follows
    const knee = 0.45;
    if (p.r > knee) {
        const k = (p.r - knee) / (1 - knee);
        const px = ox * (knee / p.r), py = oy * (knee / p.r);
        const bend = back * (ways.curl * tense * uneven(phase - 1) - 1.3 * grasp) * k * k;
        const [bx, by] = rotate2(ox - px, oy - py, bend);
        ox = px + bx;
        oy = py + by;
    }
    // a fright adds a small shiver
    const shiver = alarm * 0.004 * bodyLength * Math.sin(t * 40 + p.s * 0.05);
    return [mid(me.px) + ox + shiver, mid(me.py) + oy];
}

function draw() {
    if (PRINT) clear();
    else background(PAPER);
    if (!axis || width < 1 || height < 1) return;   // a frame can be 0 wide while its page reflows

    const t = PRINT ? PRINT_TIME : millis() / 1000;
    if (!PRINT) {
        const dt = Math.min(0.1, deltaTime / 1000);
        fear *= Math.pow(ways.calmDown, dt);
        front += bodyLength / ALARM_RUN * dt;
        beat += ways.speed * (0.7 + 0.5 * me.go) * (1 + ways.hurry * fear) * dt;
        if (view) {
            noticePointer(dt);
            live(t, dt);
        }
    }
    // the screen lines are set in pixels; a large print canvas scales them up
    const lineScale = PRINT ? Math.min(width, height) / 700 : 1;

    // the drawing fits into the space above the field-guide entry
    if (!PRINT) drawLabel();
    const room = Math.max(1, height - (label ? label.elt.offsetHeight : 0));
    let fit = Math.min(width, room) * ways.size / bodyLength;
    view = { x: width / 2, y: room / 2, room, fit };
    if (PRINT) {                // a poster: the animal fills the frame
        const spots = shapes.filter((sh) => sh.outline).flatMap((sh) => sh.pts.map((p) => place(p, t)));
        const xs = spots.map((q) => q[0]), ys = spots.map((q) => q[1]);
        const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
        fit = 0.94 * Math.min(width / (x1 - x0), height / (y1 - y0));
        view = { x: width / 2 - (x0 + x1) / 2 * fit, y: height / 2 - (y0 + y1) / 2 * fit, room, fit };
    }
    const ctx = drawingContext;
    push();
    translate(view.x, view.y);
    scale(fit);

    const box = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
    const paths = shapes.map((sh) => {
        const path = new Path2D();
        for (const p of sh.pts) {
            const [x, y] = place(p, t);
            path.lineTo(x, y);
            if (!sh.outline) continue;
            box.x0 = Math.min(box.x0, x); box.x1 = Math.max(box.x1, x);
            box.y0 = Math.min(box.y0, y); box.y1 = Math.max(box.y1, y);
        }
        path.closePath();
        return path;
    });

    if (!PRINT) stayInSight(box);

    // the body's colour, then the limbs' colour over it: strongest at each tip, gone at
    // the limb's base. Only inside the shapes
    const all = new Path2D();
    shapes.forEach((sh, i) => { if (!sh.outline) all.addPath(paths[i]); });
    ctx.save();
    ctx.clip(all);
    paintBody(t);
    for (const tip of tips) {
        const [x, y] = place(tip.p, t);
        const c = colourAt(tip.p, 1, t), reach = tip.reach * ways.glow;
        const glow = ctx.createRadialGradient(x, y, 0, x, y, reach);
        glow.addColorStop(0, rgb(c));
        glow.addColorStop(0.4, rgb(c, 0.75));
        glow.addColorStop(1, rgb(c, 0));
        ctx.fillStyle = glow;
        ctx.fillRect(x - reach, y - reach, 2 * reach, 2 * reach);
    }
    ctx.restore();

    // the black linework
    ctx.strokeStyle = rgb(mix(hex(INK), hex(PAPER), 0.8 * hidden()));
    ctx.lineJoin = 'round';
    shapes.forEach((sh, i) => {
        ctx.lineWidth = (sh.outline ? LINE.outline : LINE.shapes) * lineScale / fit;
        ctx.stroke(paths[i]);
    });
    pop();

    if (PRINT) {
        noLoop();
        document.body.dataset.ready = 'true';   // the poster waits for this
    }
}

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const rgb = (c, alpha = 1) => `rgba(${c.map(Math.round).join(',')},${alpha})`;

/* how much it fades into the paper: only a hiding species, until someone is close */
function hidden() {
    return ways.hide * (1 - Math.max(near, Math.min(1, fear * 2)));
}

/* how far a spot has changed to its warning colour */
const flareAt = (p) => Math.min(1, alarmAt(p) * 1.4);

/* the colour of a spot (part 0 = body, 1 = tip): pastel when calm, a warning colour once
   the alarm has reached it */
function colourAt(p, part, t = 0, flare = flareAt(p)) {
    const sp = SPECIMENS[specimen];
    let c = mix(hex(sp.calm[part]), hex(sp.alarm[part]), flare);
    c = mix(c, hex(PAPER), Math.max(hidden(), 0.6 * ways.sleep * (1 - lightAt(p)) * (1 - flare)));
    // embers: the tips of a hiding species glimmer while it's alarmed
    if (ways.hide && part && !PRINT) c = mix(c, hex(sp.calm[0]), 0.3 * flare * (0.5 + 0.5 * Math.sin(t * 3 + p.s * 0.09)));
    return c;
}

/* the body's colour (inside the shapes, which are clipped): calm, brighter where a
   sleeper lies in the light; over it the alarm, from where it was touched or from the spine */
function paintBody(t) {
    const ctx = drawingContext, big = 2 * bodyLength;
    const fill = (style) => { ctx.fillStyle = style; ctx.fillRect(me.x - big, me.y - big, 2 * big, 2 * big); };
    // rings around a spot of the drawing: the colour depends on how far away it is
    const rings = (spot, colour) => {
        const [x, y] = place(spot, t), size = 1.2 * bodyLength;
        const g = ctx.createRadialGradient(x, y, 0, x, y, size);
        for (let i = 0; i <= 16; i++) g.addColorStop(i / 16, colour({ x: spot.x + i / 16 * size, y: spot.y, d: 0 }));
        return g;
    };
    const plain = { x: Infinity, y: Infinity, d: 0 };
    if (ways.sleep && light && !PRINT) fill(rings(onBody(light), (p) => rgb(colourAt(p, 0, t, 0))));
    else fill(rgb(colourAt(PRINT ? { x: 0, y: 0, d: 0 } : plain, 0, t, 0)));
    if (fear < 0.002) return;

    const alarmed = mix(hex(SPECIMENS[specimen].alarm[0]), hex(PAPER), hidden());
    if (front === Infinity) {
        fill(rgb(alarmed, Math.min(1, fear * 1.4)));
    } else if (ways.from === 'spine' || !touched) {
        // from the spine: ever narrower bands along the chain
        ctx.lineJoin = ctx.lineCap = 'round';
        for (let i = 12; i >= 0; i--) {
            const d = i / 12 * maxD;
            ctx.beginPath();
            for (let k = 0; k < NODES; k++) ctx.lineTo(me.px[k], me.py[k]);
            ctx.lineWidth = 2 * d + 0.06 * bodyLength;
            ctx.strokeStyle = rgb(colourAt({ x: 0, y: 0, d }, 0, t));
            ctx.stroke();
        }
    } else {
        fill(rings(touched, (p) => rgb(alarmed, flareAt(p))));
    }
}

/* a point on screen: where that is from the frame's middle (`world`), and which spot of the
   resting drawing it belongs to, seen from the nearest link of the chain */
function toDrawing(sx, sy) {
    const world = { x: (sx - view.x) / view.fit, y: (sy - view.y) / view.fit };
    let i = 0, best = Infinity;
    for (let k = 0; k < NODES; k++) {
        const d = Math.hypot(world.x - me.px[k], world.y - me.py[k]);
        if (d < best) { best = d; i = k; }
    }
    const [dx, dy] = rotate2(world.x - me.px[i], world.y - me.py[i], -me.turn[i]);
    const s = me.h * (0.5 - i / (NODES - 1)) * bodyLength;
    return { x: axis.cx + axis.ux * s + dx, y: axis.cy + axis.uy * s + dy, world };
}

/* a spot of the drawing with what place() needs to know about it */
function onBody(q) {
    const dx = q.x - axis.cx, dy = q.y - axis.cy;
    const s = dx * axis.ux + dy * axis.uy, d = dx * axis.nx + dy * axis.ny, r = Math.min(1, Math.abs(d) / maxD);
    return { x: q.x, y: q.y, s, d, r, r13: Math.pow(r, 1.3), side: Math.sign(d), o1: 0, o2: 0 };
}

/* the pointer (or finger): fast frightens the specimen, slow and close is company */
function noticePointer(dt) {
    const onCanvas = mouseX > 0 && mouseY > 0 && mouseX < width && mouseY < height;
    const pointerHere = onCanvas && (touching || (!touchScreen && !mouseGone));
    pointer = pointerHere ? toDrawing(mouseX, mouseY) : null;
    if (pointer) stirred = pointer;
    if (pointer && last) {
        const speed = Math.hypot(mouseX - last.x, mouseY - last.y) / Math.max(dt, 0.001);
        // even a slow hand moves the water, and the limbs with it
        wake.x += between((mouseX - last.x) / 90, -0.4, 0.4);
        wake.y += between((mouseY - last.y) / 90, -0.4, 0.4);
        const strength = Math.hypot(wake.x, wake.y);
        if (strength > 2.5) { wake.x *= 2.5 / strength; wake.y *= 2.5 / strength; }
        if (speed > STARTLE_SPEED) {
            if (fear < 0.15) startle();
            fear = Math.min(1, fear + (speed / STARTLE_SPEED) * 0.35 * dt * 10);
        }
    }
    last = pointerHere ? { x: mouseX, y: mouseY } : null;

    // company: it takes a moment to notice, and to forget
    const close = pointer && Math.hypot(pointer.world.x - me.x, pointer.world.y - me.y) < 0.6 * bodyLength;
    near += ((close ? 1 : 0) - near) * (1 - Math.exp(-dt * (close ? 1.6 : 0.6)));
    if (pointer) {
        const k = light ? 1 - Math.exp(-dt * 2.5) : 1;
        light = light || { x: pointer.x, y: pointer.y };
        light.x += (pointer.x - light.x) * k;
        light.y += (pointer.y - light.y) * k;
    }
}

/* a new fright starts at the spot of the animal that's closest to the pointer */
function startle() {
    front = 0;
    let best = Infinity;
    for (const sh of shapes) {
        for (const p of sh.pts) {
            const d = Math.hypot(p.x - pointer.x, p.y - pointer.y);
            if (d < best) { best = d; touched = p; }
        }
    }
}

/* the field guide entry, as HTML over the canvas (so the line wraps and is set in
   italics); only rewritten when the specimen or its state changes */
let label = null, shown = '';

function drawLabel() {
    if (!label) {
        label = createDiv('');
        label.addClass('entry');
        label.parent(document.body);
    }
    const sp = SPECIMENS[specimen];
    const [alone, company] = sp.states || ['calm', 'calm'];
    const state = fear > 0.25 ? 'alarmed' : near > 0.5 ? company : alone;
    const key = specimen + state;
    if (key === shown) return;
    shown = key;
    const no = String(specimen + 1).padStart(2, '0');
    label.html(
        `<p class="entry-meta">No. ${no} · <i>${sp.latin}</i> · ${sp.name}</p>` +
        `<p class="entry-line">${sp.line}</p>` +
        `<p class="entry-meta">eats ${sp.eats} · <span class="entry-state">${state}</span>` +
        `<span class="entry-hint"> · ${sp.hint || 'stir fast to startle'} · tap: next</span></p>`
    );
}

function nextSpecimen() {
    specimen = (specimen + 1) % SPECIMENS.length;
    if (drawings[specimen]) show(specimen);
}

// a click shows the next specimen
function mousePressed() {
    if (!touchScreen) nextSpecimen();
}

// on touch screens a finger stirs while it's down; only a short tap without moving
// shows the next specimen (p5 skips mousePressed for touches once these exist)
let tapStart = null;

function touchStarted() {
    touching = true;
    mouseGone = true;               // a laptop with a touchscreen: the finger counts, not the old mouse
    tapStart = { x: mouseX, y: mouseY, t: millis() };
    if (!EMBEDDED) return false;    // full page: no scrolling or zooming while stirring
}

function touchEnded() {
    touching = false;
    const tap = tapStart && millis() - tapStart.t < 300 && Math.hypot(mouseX - tapStart.x, mouseY - tapStart.y) < 12;
    tapStart = null;
    if (tap) nextSpecimen();
    if (tap || !EMBEDDED) return false;     // else two quick taps zoom the page around it
}

// when the finger turns out to scroll the page, the browser cancels the touch and p5 never
// calls touchEnded: without this the animal would think the finger is still there
window.addEventListener('touchcancel', () => { touching = false; tapStart = null; });

// p5 only knows where the mouse was last, not that it has left
document.documentElement.addEventListener('mouseleave', () => { mouseGone = true; });
document.documentElement.addEventListener('mousemove', () => { mouseGone = false; });

function windowResized() {
    resizeCanvas(windowWidth, windowHeight);
}

// embedded: the page around it handles the arrow keys (switching images) and Esc,
// even once a click has given this frame the keyboard focus
if (EMBEDDED && window.parent !== window) {
    window.addEventListener('keydown', (e) => {
        if (['ArrowLeft', 'ArrowRight', 'Escape'].includes(e.key)) {
            e.preventDefault();
            window.parent.postMessage({ specimenKey: e.key }, location.origin);
        }
    });
}
