// canvas, constants, layout
const FC = $('field'), G = FC.getContext('2d'), HUD = $('hud'), GATE = $('gate'), TAU = 6.283185307179586, MATH = '"STIX Two Text","Cambria","Times New Roman","Latin Modern Roman",serif', MIN = '"Hiragino Mincho ProN","Yu Mincho","YuMincho","Noto Serif JP","Noto Serif CJK JP","Source Han Serif JP",serif', RMO = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
let VW = 1, VH = 1, DPR = 1, Q = 2, YH = 1, VG = 1, SAB = 0, GA = { cx: 0, cy: 0, Ro: 1, Rd: 1 }, bgG = null, bgK = '', lnG = null, lnK = '', frE = 5, gapE = 16.7, lastF = 0, slowN = 0, fastN = 0, frN = 0, tPrev = performance.now(), flash = 0, wave = 0, dynS = 0, lvS = 0, tdN = 10, hintT = 0, toastT = 0, seenRec = null;
function size() {
    VW = Math.max(1, FC.clientWidth || innerWidth);
    VH = Math.max(1, FC.clientHeight || innerHeight);
    let r = Math.min([1, 1.25, 1.5][Q], window.devicePixelRatio || 1);
    if (VW * VH * r * r > 3.4e6)
        r = Math.sqrt(3.4e6 / (VW * VH));
    DPR = Math.max(.6, r);
    FC.width = Math.round(VW * DPR);
    FC.height = Math.round(VH * DPR);
    GA = geoA();
    YH = Math.min(VH * .74, GA.cy + GA.Ro + 16);
    {
        const pr = document.getElementById('sabp');
        SAB = pr ? pr.offsetHeight || 0 : 0;
    }
    VG = VW < VH * 1.05 ? Math.max(YH + 60, VH - 72 - SAB) : VH - 66 - SAB;
    bgK = '';
    lnK = '';
    {
        const gt = document.getElementById('gate');
        if (gt) {
            gt.style.setProperty('--gx', GA.cx + 'px');
            gt.style.setProperty('--gy', GA.cy + 'px');
        }
    }
}
size();
addEventListener('resize', size);
const DIAG = () => Math.hypot(VW, VH);
