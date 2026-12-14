// core state: the parameter store, modules switched on, the audio context
const pnear = v => v < 2.5 ? 2 : v < 4 ? 3 : v < 6 ? 5 : v < 9 ? 7 : 11, FMT = { pp: v => 'p = ' + pnear(v), cn: v => 'n = ' + Math.round(v) };
let ctx, node, an, anL, anR, run = false, sel = 0;
const P = {}, TM = {}, TL = [], ALL = [], ON = { fuzz: 1, mix: 1, pitch: 0, su2: 0, spec: 0, fork: 0, gate: 0, fold: 1, cheb: 0, lie: 0, padic: 0, xor: 0, crush: 1, ring: 1, trace: 1 };
