// values shared between the audio callback and the field (figure voice, view rotation, gesture glide)
let FVT = 0, FVv = 0, fdl = 0, fdlx = 0, fdr = 0, fdrx = 0;
const fdx = v => {
    const o = v - fdlx + .995 * fdl;
    fdlx = v;
    fdl = Math.abs(o) < 1e-20 ? 0 : o;
    return o;
}, fdxR = v => {
    const o = v - fdrx + .995 * fdr;
    fdrx = v;
    fdr = Math.abs(o) < 1e-20 ? 0 : o;
    return o;
};
const ROT = new Float64Array([1, 0, 0]), ROTT = new Float64Array([1, 0, 0]), CAH = new Uint32Array(64);
let ROTON = 0, CAW = 0;
let DECK = 0, SUST = 0, GACT = 0, PEv = 0, PET = 0, PAtk = .005, PRel = .45, GP = 0, GPt = 0, GCUT = 0, tapT = 1e9, tapF = 200, tapA = 0, tapPh = 0, PRN = 'はじまりの音', onPre = () => { }, onApply = () => { };
const GT = {}, GK = [], BASE = {};
