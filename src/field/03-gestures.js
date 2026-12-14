// gesture state
// ---- gesture state
const PTS = new Map(), PINS = [], COM = [], GHO = [], RIPS = [], CMP = [], SEEN = new Set();
let GR = 1, GTW = 0, GRhold = 0, pinch = null, burst = 0;
const gs = { x: .5, y: .5, I: 0, r: 1, tw: 0, W: 0, T: 0 }, TG = { x: .5, y: .5, I: 0, r: 1, tw: 0 };
const walk = { i: 0, ph: 0, t: 0, dur: 1, at: -1, pos: null, hist: [], edge: -1 };
const hueAt = x => PALS[PI].h + dynS + x * 170;
const xHome = () => clamp(Math.log(Math.max(60, BASE.xq) / 60) / Math.log(150), 0, 1);
const LHq = () => VW < VH * 1.05 ? Math.max(60, VG - YH) : Math.max(60, VG - 50), yHome = () => (VG - .5 * LHq()) / VH;
function home() {
    if (!PTS.size) {
        gs.x = TG.x = xHome();
        gs.y = TG.y = yHome();
    }
    wave = 1;
}
home();
// gesture → parameters: every target is the knob's own value at the "home" point, so the field never fights the preset
function GMAP(c) {
    const B = BASE, x = clamp(c.x, 0, 1), u = clamp((VG - c.y * VH) / LHq(), 0, 1), du = u - .5, I = c.I, W = c.W, lr = Math.log2(c.r), dx = x - xHome(), L = (k, v) => {
        const s = TM[k].s, a = Math.min(s[2], s[3]), b = Math.max(s[2], s[3]);
        GT[k] = v < a ? a : v > b ? b : v;
    }, X = (k, o) => L(k, B[k] * Math.pow(2, o));
    L('xq', 60 * Math.pow(150, x));
    L('xh', B.xh * (1 - .45 * c.T));
    L('xg', B.xg * (1 + .45 * du + .3 * I) + .35 * W);
    X('xz', 2.2 * du + 1.4 * I);
    X('xl', lr);
    X('zg', 3 * du + 1.8 * I);
    L('zt', B.zt + .5 * dx);
    L('k', FIA[sel] == 8 ? B.k : B.k + .45 * du);
    X('cr', 3 * dx + .8 * I);
    L('sc', Math.max(B.sc, .32 * Math.pow(I, 1.5) * c.T));
    X('scd', 4 * I + du);
    X('scf', 2.5 * dx);
    X('rf', 3 * dx);
    X('fr', 3 * dx);
    X('sf', 3 * dx);
    X('fd', 1.5 * du + .9 * I);
    X('dr', 1.1 * du + .7 * I + .8 * W);
    L('pst', B.pst - 12 * lr);
    X('dl', lr);
    L('fbk', B.fbk + .12 * I);
    X('bg', 1.6 * I);
    L('bd', B.bd + (1 - B.bd) * W);
    L('nz', B.nz + .55 * W);
    L('pi', B.pi + .4 * W);
    L('bw', B.bw + .4 * W);
    L('ck', B.ck + .5 * W);
    L('la', B.la + .8 * c.tw);
    L('sbl', B.sbl + .45 * W * (1 - x));
    GPt = clamp(c.tw / Math.PI * .6, -.5, .5);
    if (!GK.length)
        for (const k in GT)
            GK.push(k);
}
function release() {
    if (GACT) {
        GACT = 0;
        for (const k of GK)
            P[k] = BASE[k];
        GP = GPt = 0;
    }
}
