// dice, presets and the A/B morph
// dice / presets
const sync = () => order.forEach(m => EL[m].sync());
$('dice').onclick = () => {
    TL.forEach(t => t.set(Math.random()));
    ['mc', 'mo'].forEach(k => TM[k].set(.4 + Math.random() * .6));
    order.forEach(m => ON[m] = Math.random() < .6);
    order.sort(() => Math.random() - .5);
    setSel(Math.random() * SRC.length | 0);
    draw();
    sync();
    macroReset();
};
const PRE = { 'ハーシュ': [2, ['fuzz', 'mix', 'crush', 'gate'], { k: .8, cr: 5000, mc: .7, mo: .2, nz: .2, sc: .5, scd: 300, zg: 120, za: .6, zs: .1, zn: 3, zt: .6, xg: 1.2, xl: 6, xq: 1800, xr: 3, xh: 1, xc: .7, xi: .4, xz: 25, xp: 7, cb: 5, cs: 2, bg: 6, bd: .85, bj: .25, dr: 20, hc: .8, br: .4 }],
    'HNW 静止の壁': [5, ['fuzz', 'crush'], { k: .3, cr: 300, mc: .1, mo: 0, nz: .6, bw: .8, pi: .6, ck: 1, cd: .12, sc: .2, scd: 3000, scf: 150, zg: 300, za: .2, zs: .15, zn: 3, zt: .2, cb: 8, cs: 3, dr: 40, hc: 1, br: 0 }],
    'カットアップ': [9, ['fuzz', 'mix', 'crush', 'ring', 'gate'], { cr: 8000, mc: .6, mo: .3, nz: .2, zg: 80, zn: 2, xg: 1.1, xh: .7, xz: 15, xp: 5, bg: 9, bd: .7, bj: .6, dr: 18, hc: .8 }],
    'パワーエレクトロニクス': [2, ['fuzz', 'mix'], { k: .6, cr: 2000, mc: .15, mo: .9, ow: 0, fr: 3800, fm: .4, nz: .05, sbl: .8, sbf: 38, sbd: 5, sbm: .8, iv: .5, ipd: .3, zg: 25, zn: 2, zt: .55, xg: .95, xl: 3, xq: 3800, xr: 8, xh: .5, xi: .5, xz: 8, dr: 12, hc: .6 }],
    'ノーインプット': [17, ['mix'], { k: .5, cr: 400, mc: .02, mo: 0, nz: .01, xg: 1.05, xl: 4, xq: 900, xr: 14, xh: .45, xc: .2, xi: .05, dr: 6, hc: .2, br: .2 }],
    'コンタクトマイク': [8, ['fuzz', 'mix', 'pitch'], { mc: .05, mo: 0, nz: 0, sc: 1, scd: 400, scf: 520, zg: 120, zn: 3, zt: .55, xg: .9, xl: 12, xq: 2200, xr: 4, xh: .6, xi: .7, xz: 10, pst: -5, psw: 7, pmx: .35, dr: 14, hc: .7 }],
    '金切り声': [3, ['fuzz', 'mix', 'pitch'], { cr: 6000, mc: .5, mo: .3, zg: 90, zn: 3, xg: 1.3, xl: 2, xq: 4500, xr: 8, xh: .9, xp: 7, pst: 12, psw: 18, pmx: .8, dr: 16, hc: .8, br: .6 }],
    '灼熱': [0, ['fold', 'crush', 'ring', 'trace'], { k: .9, cr: 6000, fd: 25, cb: 3, cs: 2, rm: .7, rf: 1800, fbk: 1.15, dl: 97 }],
    '砂嵐': [4, ['xor', 'crush', 'trace'], { k: .1, cr: 12000, nz: .6, mc: .5, xd: 7, cb: 2, cs: 4, fbk: 1.1, dl: 20 }],
    '素数': [1, ['cheb', 'padic', 'trace'], { k: .8, cr: 300, cn: 7, pp: 3, pk: 300, fbk: 1.2, dl: 41 }],
    'ローレンツ': [2, ['fold', 'ring', 'trace'], { cr: 3000, fd: 12, rf: 90, rm: .9, fbk: 1.0, dl: 700 }],
    '回転': [2, ['lie', 'fold', 'trace'], { cr: 2500, la: .9, lm: 1.6, lax: .7, lay: -.4, fd: 9, fbk: 1.1, dl: 233 }],
    '瞬断': [0, ['fold', 'trace', 'gate'], { k: .95, cr: 15000, fr: 7000, fm: 6, mc: .4, mo: .9, nz: .1, fd: 30, bg: 14, bd: .45, fbk: 1.3, dl: 31, dr: 20, hc: .8, br: .7 }],
    '壁': [4, ['ring', 'fold', 'crush', 'trace'], { k: .1, cr: 20000, nz: .5, mc: .6, mo: .6, fr: 900, rm: .8, rf: 3000, fd: 30, cb: 4, cs: 1, fbk: 1.2, dl: 150, dr: 30, hc: .7 }],
    '絶叫': [3, ['lie', 'xor', 'fold', 'gate'], { k: .3, cr: 9000, la: 1.5, lm: 2, xd: 3, fd: 40, bg: 25, bd: .7, rg: .6, dr: 25, br: .9 }],
    '渦': [2, ['spec', 'su2', 'trace'], { cr: 2500, fs: 12, fk: .1, fp: .7, ua: .05, ub: 2.5, fbk: 1.02, dl: 700, tj: .6, dr: 8, hc: .3 }],
    '断片': [1, ['fork', 'crush', 'trace', 'gate'], { k: .9, cr: 5000, ga: 1, gb: 5, gm: .5, gt: .5, cb: 3, cs: 3, bg: 9, bd: .55, fbk: 1.15, dl: 77, dr: 18, hc: .7 }],
    'バイトビート': [16, ['fold', 'crush', 'trace'], { bb: 1, bf: 4, bs: 12000, mc: .2, mo: 0, nz: 0, cr: 400, fd: 15, cb: 4, cs: 2, fbk: 1.1, dl: 63, dr: 15, hc: .6 }],
    'ζの絶叫': [14, ['cheb', 'fold', 'trace'], { cr: 3000, cn: 9, fd: 20, sq: .6, sf: 3000, sb: 2.6, mo: 0, nz: 0, fbk: 1.1, dl: 44, dr: 20, hc: .7 }],
    'LFSR砂': [11, ['xor', 'gate'], { lf: 1, lr: 22000, lt: .1, ck: .5, cd: .05, bg: 30, bd: .6, xd: 5, mc: .3, mo: 0, dr: 15, hc: .8 }],
    '地を這う': [2, ['fold', 'trace'], { cr: 60, mc: .15, mo: 0, nz: 0, sbl: 1, sbf: 34, sbd: 4, sbm: .6, sbg: .5, iv: .6, ipd: .2, ifq: 300, idc: 500, ick: .2, lrt: .15, fd: 5, fbk: .9, dl: 2000, dr: 5, hc: .3 }],
    '衝撃波': [0, ['crush', 'gate'], { k: .9, cr: 12000, mc: .3, mo: .2, iv: 1, ipd: .6, ifq: 900, idc: 120, ick: .8, sbl: .7, sbf: 50, sbd: 6, bg: 8, bd: .7, dr: 22, hc: .8 }],
    '金属': [20, ['fold', 'trace'], { mc: .1, mo: 0, nz: 0, ml: 1, mfr: 180, mdc: 900, mrt: 3, vo: .4, vpt: 90, vq: 20, fd: 6, fbk: 1.0, dl: 900, dr: 8, hc: .4 }],
    'グレイン雲': [21, ['ring', 'trace'], { mc: .1, mo: 0, nz: 0, gr: 1, gdn: 400, gpt: 2400, sh: .3, shr: 3000, rm: .6, rf: 700, fbk: 1.1, dl: 300, dr: 8, hc: .5 }],
    '声': [19, ['fold', 'crush'], { mc: .2, mo: 0, nz: .05, vo: 1, vpt: 120, vfs: 1, vq: 10, su: .3, sfr: 55, sdt: .6, fd: 8, cb: 6, dr: 10, hc: .6 }],
    '弦暴走': [22, ['trace', 'gate'], { mc: .1, mo: 0, nz: 0, kl: 1, kfr: 110, kdp: .995, krt: 6, dvl: .4, dfr: 1500, dbk: 5, fbk: 1.2, dl: 60, bg: 12, bd: .7, dr: 14, hc: .7 }],
    'コーシー嵐': [23, ['xor', 'crush'], { mc: .3, mo: 0, cu: 1, sh: .6, shr: 9000, xd: 11, cb: 3, cs: 2, dr: 20, hc: .8 }],
    'ゼノンの矢': [24, ['fuzz', 'crush', 'trace'], { k: .48, k2: 1, cr: 1800, mc: .9, mo: 0, nz: .01, cb: 5, cs: 3, fbk: 1.04, dl: 180, dr: 12, hc: .75 }] };
// a preset: the system, the modules switched on (in chain order), and knob values
function applyPreset(n) {
    const [s, on, v] = PRE[n];
    TL.forEach(t => t.reset());
    setSel(s);
    order.forEach(m => ON[m] = on.includes(m));
    order = on.concat(order.filter(m => !on.includes(m)));
    draw();
    sync();
    for (const k in v)
        TM[k].set(toT(TM[k].s, v[k]));
    macroReset();
    onPre(n);
}
Object.keys(PRE).forEach(n => {
    const b = document.createElement('button');
    b.textContent = n;
    b.onclick = () => applyPreset(n);
    $('pre').appendChild(b);
});
// morph
let A = TL.map(t => t.t), B = A.slice(), oA = order.slice(), oB = order.slice(), useO = 0;
$('sa').onclick = () => {
    A = TL.map(t => t.t);
    oA = order.slice();
};
$('sb').onclick = () => {
    B = TL.map(t => t.t);
    oB = order.slice();
};
$('ob').onclick = function () {
    useO = !useO;
    this.className = useO ? 'sel' : '';
};
$('mo').oninput = e => {
    const t = e.target.value / 1000;
    TL.forEach((T, i) => T.set(A[i] + (B[i] - A[i]) * t));
    if (useO) {
        order = (t < .5 ? oA : oB).slice();
        draw();
    }
};
