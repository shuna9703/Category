// actions: taps, flicks, placed sounds, the walker
// ---- actions
function seen(k) {
    SEEN.add(k);
    if (SEEN.size >= 4)
        hintHide();
}
function tap(x, y, s) {
    tapF = 70 * Math.pow(2, 5.5 * clamp(x / VW, 0, 1));
    tapA = .95 * s;
    tapT = 0;
    burst = performance.now() + 150;
    PRel = .1;
    PAtk = .004;
    RIPS.push({ x, y, t: performance.now(), d: .7, R: 70 + 90 * s, a: .9, w: 1.6 });
    flash = Math.min(1, flash + .45 * s);
    seen('tap');
    buzz(6);
    qTap(x, y);
}
function buzz(ms) {
    try {
        if (navigator.vibrate)
            navigator.vibrate(ms);
    }
    catch (e) { }
}
function walkReset() {
    walk.i = 0;
    walk.ph = 0;
    walk.t = 0;
    walk.dur = .6;
    walk.at = -1;
    walk.pos = null;
    walk.hist = [];
    walk.edge = -1;
}
function pinAdd(f) {
    if (PINS.length >= 6)
        PINS.shift();
    PINS.push({ x: clamp(f.x / VW, 0, 1), y: clamp(f.y / VH, 0, 1), I: Math.max(.3, f.I), r: GR, tw: GTW, W: gs.W, fl: 1, fs: { sel, k: +BASE.k, k2: +BASE.k2, q: FIG.q.slice() } });
    walkReset();
    const now = performance.now();
    RIPS.push({ x: f.x, y: f.y, t: now, d: 1.1, R: 120, a: 1, w: 2 }, { x: f.x, y: f.y, t: now + 90, d: 1.1, R: 70, a: .7, w: 1 });
    buzz(14);
    seen('pin');
}
function pinDel(p) {
    const i = PINS.indexOf(p);
    if (i < 0)
        return;
    PINS.splice(i, 1);
    walkReset();
    tap(p.x * VW, p.y * VH, .55);
}
function comet(f, sp) {
    const m = Math.min(1, 3.2 * DIAG() / sp);
    COM.push({ x: f.x, y: f.y, vx: f.vx * m, vy: f.vy * m, E: 1, r: GR, tw: GTW, tr: [], t: performance.now(), h: hueAt(f.x / VW) });
    if (COM.length > 3)
        COM.shift();
    seen('flick');
    qFlick(f);
}
function bounce(c) {
    GCUT = Math.round((ctx ? ctx.sampleRate : 48000) * (.012 + .05 * Math.random()));
    hnt = Math.random() * 2 - 1;
    hntR = Math.random() * 2 - 1;
    RIPS.push({ x: c.x, y: c.y, t: performance.now(), d: .5, R: 46, a: .8 * c.E, w: 1.2 });
}
function bez(a, b, k) {
    const ax = a.x * VW, ay = a.y * VH, bx = b.x * VW, by = b.y * VH, dx = bx - ax, dy = by - ay;
    return [ax, ay, (ax + bx) / 2 + dy * k, (ay + by) / 2 - dx * k, bx, by];
}
function bpt(E, u) {
    const v = 1 - u;
    return [v * v * E[0] + 2 * v * u * E[2] + u * u * E[4], v * v * E[1] + 2 * v * u * E[3] + u * u * E[5]];
}
const beat = () => 60 / Math.max(40, P.bpm), pst = p => ({ x: p.x, y: p.y, I: p.I, r: p.r, tw: p.tw, W: p.W });
function composite(e1, e2) {
    const n = PINS.length, a = PINS[e1 % n], c = PINS[(e2 + 1) % n];
    if (!a || !c)
        return;
    CMP.push({ a: { x: a.x, y: a.y }, c: { x: c.x, y: c.y }, self: a === c, t: performance.now() });
    if (CMP.length > 3)
        CMP.shift();
}
// the walker: the sound travels the arrows between the placed objects; the chaotic hand sets its pace
function walkStep(dt) {
    const n = PINS.length;
    walk.A = walk.B = null;
    if (!n) {
        walk.pos = null;
        walk.at = -1;
        return null;
    }
    if (walk.i >= n)
        walk.i = 0;
    const ch = Math.min(1, Math.abs(hnv) * 1.5);
    walk.t += dt;
    if (n == 1) {
        walk.at = 0;
        walk.edge = -1;
        walk.A = PINS[0];
        walk.pos = [PINS[0].x * VW, PINS[0].y * VH];
        return pst(PINS[0]);
    }
    if (walk.ph == 0) {
        walk.at = walk.i;
        walk.edge = -1;
        const p = PINS[walk.i];
        walk.A = p;
        walk.pos = [p.x * VW, p.y * VH];
        if (walk.t >= walk.dur) {
            walk.ph = 1;
            walk.t = 0;
            walk.dur = SYN ? beat() * (Math.random() < .5 ? 1 : 2) : .7 + 1.9 * Math.random() * (1 - .5 * ch);
        }
        return pst(p);
    }
    const j = (walk.i + 1) % n, a = PINS[walk.i], b = PINS[j], u = Math.min(1, walk.t / walk.dur), e = u * u * (3 - 2 * u), pp = bpt(bez(a, b, n == 2 ? .24 : .16), e);
    walk.at = -1;
    walk.edge = walk.i;
    walk.pos = pp;
    walk.A = a;
    walk.B = b;
    walk.e = e;
    const o = { x: pp[0] / VW, y: pp[1] / VH, I: a.I + (b.I - a.I) * e, r: Math.pow(2, Math.log2(a.r) * (1 - e) + Math.log2(b.r) * e), tw: a.tw + (b.tw - a.tw) * e, W: a.W + (b.W - a.W) * e };
    if (u >= 1) {
        walk.hist.push(walk.i);
        if (walk.hist.length > 2)
            walk.hist.shift();
        if (walk.hist.length == 2)
            composite(walk.hist[0], walk.hist[1]);
        walk.i = j;
        walk.ph = 0;
        walk.t = 0;
        walk.dur = SYN ? beat() * (Math.random() < .6 ? 1 : 2) : .3 + 1.7 * Math.random() * (.35 + .65 * ch);
        b.fl = 1;
    }
    return o;
}
