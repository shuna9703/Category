// the figure: generators and gestures on the disc
// ---- the figure: the mathematical object of the current system, held in an astrolabe.
// One finger turns it, and the horizontal shadow of the moving point is what you hear; two fingers bend its coefficients;
// a tap kicks the orbit off its attractor; the outer ring changes the system.
const FIG = { vu: 0, c: [0, 0, 0], q: [1, 0, 0, 0], w: [0, 0, 0], idx: 0, reset: 0, fit: 1, kf: 0, lastTap: -1e9, ltx: 0, lty: 0, cK: '', cN: 0, rb: 1, hail: null, hailT: 0, ul: [], pinch: null, var: false };
const FX = new Float32Array(4200), FY = new Float32Array(4200), FZ = new Float32Array(4200), SX = new Float32Array(4200), SY = new Float32Array(4200), SZ = new Float32Array(4200), CX = new Float32Array(1200), CY = new Float32Array(1200);
function qmul(a, b) {
    return [a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3], a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2], a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1], a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]];
}
function qax(x, y, z, an) {
    const l = Math.hypot(x, y, z) || 1, s = Math.sin(an / 2) / l;
    return [Math.cos(an / 2), x * s, y * s, z * s];
}
function qn(q) {
    const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1;
    return [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
}
function qslerp(a, b, t) {
    let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], c = b;
    if (d < 0) {
        d = -d;
        c = [-b[0], -b[1], -b[2], -b[3]];
    }
    if (d > .9995)
        return qn([a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t, a[3] + (c[3] - a[3]) * t]);
    const th = Math.acos(d), s = Math.sin(th), u = Math.sin((1 - t) * th) / s, v = Math.sin(t * th) / s;
    return [a[0] * u + c[0] * v, a[1] * u + c[1] * v, a[2] * u + c[2] * v, a[3] * u + c[3] * v];
}
function qmat(q) {
    const w = q[0], x = q[1], y = q[2], z = q[3];
    return [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y), 2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x), 2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)];
}
const qang = q => 2 * Math.acos(Math.min(1, Math.abs(q[0]))), qinv = q => [q[0], -q[1], -q[2], -q[3]];
function geoA() {
    const por = VW < VH * 1.05, top = por ? 126 : (VH < 520 ? 60 : 126), bot = por ? VH * .6 : VH * .7;
    let Ro = por ? Math.min(VW * .45, (bot - top) / 2) : Math.min(VW * .26, (bot - top) / 2, 320);
    Ro = Math.max(64, Ro);
    return { cx: VW / 2, cy: top + Ro, Ro, Rd: Ro - Math.max(17, Ro * .12) };
}
// families on the dial: flows, maps, sequences, analytic functions
const FAM = i => i == 24 ? 4 : FIA[i] >= 0 ? 0 : (i == 11 || i == 12 || i == 13 || i == 16) ? 2 : (i == 14 || i == 15) ? 3 : 1, FAMH = [150, 40, 215, 290, 95];
// ---- point generators (object space, about unit size)
function norm2(n) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < n; i++) {
        if (CX[i] < x0)
            x0 = CX[i];
        if (CX[i] > x1)
            x1 = CX[i];
        if (CY[i] < y0)
            y0 = CY[i];
        if (CY[i] > y1)
            y1 = CY[i];
    }
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    let m = 1e-9;
    for (let i = 0; i < n; i++) {
        CX[i] -= mx;
        CY[i] -= my;
        const r = Math.hypot(CX[i], CY[i]);
        if (r > m)
            m = r;
    }
    for (let i = 0; i < n; i++) {
        CX[i] /= m;
        CY[i] /= m;
    }
}
function genLive(AN) {
    let n = 0;
    for (let i = 0; i < AN; i++) {
        const idx = (tw - AN + i) & 4095, j = idx * 2, x = tr[j], y = tr[j + 1];
        if (x === 0 && y === 0)
            continue;
        let z = tz3[idx];
        if (z !== z)
            z = tr[((idx - 1) & 4095) * 2];
        FX[n] = x;
        FY[n] = y;
        FZ[n] = z;
        n++;
    }
    return n;
}
// the cellular automaton lives on a ring of 29 cells, so its space-time diagram is drawn in polar form: newest state outermost
function genCA() {
    const rows = Math.min(46, CAW);
    let n = 0;
    for (let j = 0; j < rows; j++) {
        const st = CAH[(CAW - 1 - j) & 63], r = 1 - .78 * j / 46;
        for (let i = 0; i < 29; i++)
            if ((st >>> i) & 1) {
                const a = Math.PI / 2 - i * TAU / 29;
                FX[n] = r * Math.cos(a);
                FY[n] = r * Math.sin(a);
                FZ[n] = 0;
                n++;
            }
    }
    return n;
}
// Thue–Morse as a turtle: turn by π on 0 and by π/3 on 1, then step — the Koch curve appears
function genTM() {
    const s = 1 + 2 * (P.k * 7 | 0), key = 'tm' + s;
    if (FIG.cK !== key) {
        const M = 1024;
        let x = 0, y = 0, th = 0;
        CX[0] = 0;
        CY[0] = 0;
        for (let n = 0; n < M; n++) {
            th += (pcnt(Math.imul(n, s)) & 1) ? Math.PI / 3 : Math.PI;
            x += Math.cos(th);
            y += Math.sin(th);
            CX[n + 1] = x;
            CY[n + 1] = y;
        }
        norm2(M + 1);
        FIG.cK = key;
        FIG.cN = M + 1;
    }
    for (let i = 0; i < FIG.cN; i++) {
        FX[i] = CX[i];
        FY[i] = CY[i];
        FZ[i] = 0;
    }
    return FIG.cN;
}
// Rudin–Shapiro as its polynomial on the unit circle; the dashed circle is the bound √(2N) that makes these polynomials famous
function genRS() {
    const s = 1 + 2 * (P.k * 7 | 0), key = 'rs' + s;
    if (FIG.cK !== key) {
        const N = 64, M = 720, r = new Float32Array(N);
        for (let n = 0; n < N; n++) {
            const m = Math.imul(n, s);
            r[n] = (pcnt(m & (m >>> 1)) & 1) ? -1 : 1;
        }
        for (let j = 0; j <= M; j++) {
            const th = TAU * j / M;
            let re = 0, im = 0;
            for (let n = 0; n < N; n++) {
                re += r[n] * Math.cos(n * th);
                im += r[n] * Math.sin(n * th);
            }
            CX[j] = re;
            CY[j] = im;
        }
        let m = Math.sqrt(2 * N);
        for (let j = 0; j <= M; j++) {
            const v = Math.hypot(CX[j], CY[j]);
            if (v > m)
                m = v;
        }
        for (let j = 0; j <= M; j++) {
            CX[j] /= m;
            CY[j] /= m;
        }
        FIG.rb = Math.sqrt(2 * N) / m;
        FIG.cK = key;
        FIG.cN = M + 1;
    }
    for (let i = 0; i < FIG.cN; i++) {
        FX[i] = CX[i];
        FY[i] = CY[i];
        FZ[i] = 0;
    }
    return FIG.cN;
}
// the Weierstrass function itself on [0, 1]: continuous everywhere, differentiable nowhere
function genW() {
    const k = +P.k, l = +P.k2, b = 3 + 5 * k, a = .55 * Math.pow(2, (l - .5) * .7), nz = (1 - Math.pow(a, 7)) / (1 - a), M = 300;
    for (let i = 0; i < M; i++) {
        const x = i / (M - 1);
        let s = 0, g = 1, f = 1;
        for (let j = 0; j < 7; j++) {
            s += g * Math.cos(TAU * f * x);
            g *= a;
            f *= b;
        }
        FX[i] = x * 2 - 1;
        FY[i] = s / nz * .85;
        FZ[i] = 0;
    }
    return M;
}
// the primes on Ulam's square spiral
let UL = null;
function ulam() {
    if (UL)
        return UL;
    const M = 2401, X = new Float32Array(M + 1), Y = new Float32Array(M + 1), dx = [1, 0, -1, 0], dy = [0, 1, 0, -1];
    let x = 0, y = 0, d = 0, len = 1, n = 1;
    while (n < M) {
        for (let r = 0; r < 2 && n < M; r++) {
            for (let s = 0; s < len && n < M; s++) {
                x += dx[d];
                y += dy[d];
                n++;
                X[n] = x;
                Y[n] = y;
            }
            d = (d + 1) & 3;
        }
        len++;
    }
    const pr = [];
    for (let i = 2; i <= M; i++)
        if (SV[i])
            pr.push(i);
    UL = { X, Y, pr, M };
    return UL;
}
function genUlam() {
    const U = ulam();
    let n = 0;
    for (const p of U.pr) {
        FX[n] = U.X[p] / 24.5;
        FY[n] = U.Y[p] / 24.5;
        FZ[n] = 0;
        n++;
    }
    FIG.ul.push(1 + CL.s.pn % U.M);
    if (FIG.ul.length > 26)
        FIG.ul.shift();
    return n;
}
// Collatz: the hailstone from the current number down to 1 (log scale)
function genHail(now) {
    if (!FIG.hail || now - FIG.hailT > 420) {
        FIG.hailT = now;
        let v = CL.s.cn;
        if (!(v > 1))
            v = 27;
        const q = [v];
        while (v > 1 && q.length < 360) {
            v = v % 2 ? 3 * v + 1 : v / 2;
            q.push(v);
        }
        FIG.hail = q;
    }
    const s = FIG.hail, L = s.length;
    let mx = 2;
    for (const v of s)
        if (v > mx)
            mx = v;
    const lm = Math.log(mx);
    for (let i = 0; i < L; i++) {
        FX[i] = L > 1 ? i / (L - 1) * 2 - 1 : 0;
        FY[i] = Math.log(Math.max(1, s[i])) / lm * 1.5 - .75;
        FZ[i] = 0;
    }
    return L;
}
// maps: a visual twin of the same equation, iterated thousands of times per frame with the live coefficients, so the whole attractor shows;
// the point being heard (from the audio state) is appended last and marked
const FV = { x: .31, y: .12, th: 1, p: .5 };
function mapIter(N) {
    const k = +P.k, l = +P.k2, R = Math.random;
    let n = 0;
    switch (sel) {
        case 0:
        case 6:
        case 10:
            {
                let g = clamp(FV.x, .01, .99), pv = g * 2 - 1, ppv = pv;
                const r = 3.57 + .43 * k, a = .3 + .65 * k, b = 4 * k;
                for (let i = 0; i < N; i++) {
                    g = sel == 0 ? r * g * (1 - g) : sel == 6 ? (g < a ? g / a : (1 - g) / (1 - a)) : (1 / g + b) % 1;
                    if (!(g > 0 && g < 1))
                        g = R() * .9 + .05;
                    const v = g * 2 - 1;
                    FX[n] = pv;
                    FY[n] = v;
                    FZ[n] = ppv;
                    n++;
                    ppv = pv;
                    pv = v;
                }
                FV.x = g;
                break;
            }
        case 1:
            {
                const a = 1.06 + .34 * k, b = .3 * Math.pow(2, (l - .5) * .8);
                let X = FV.x, Y = FV.y, pa = X / 1.3;
                for (let i = 0; i < N; i++) {
                    const nx = 1 - a * X * X + Y;
                    Y = b * X;
                    X = nx;
                    if (!(Math.abs(X) < 3)) {
                        X = R() * .5;
                        Y = 0;
                    }
                    const A = X / 1.3;
                    FX[n] = A;
                    FY[n] = Y / .4;
                    FZ[n] = pa;
                    pa = A;
                    n++;
                }
                FV.x = X;
                FV.y = Y;
                break;
            }
        case 3:
            {
                const R0 = .7885 * Math.pow(2, (l - .5) * .5), an = TAU * k, cr = R0 * Math.cos(an), ci = R0 * Math.sin(an);
                let zr = FV.x, zi = FV.y, pa = zr / 1.6;
                for (let i = 0; i < N; i++) {
                    const wr = zr - cr, wi = zi - ci, m = Math.sqrt(wr * wr + wi * wi);
                    let re = Math.sqrt(.5 * (m + wr)), im = Math.sqrt(Math.max(0, .5 * (m - wr)));
                    if (wi < 0)
                        im = -im;
                    if (R() < .5) {
                        re = -re;
                        im = -im;
                    }
                    zr = re;
                    zi = im;
                    const A = re / 1.6;
                    FX[n] = A;
                    FY[n] = im / 1.6;
                    FZ[n] = pa;
                    pa = A;
                    n++;
                }
                FV.x = zr;
                FV.y = zi;
                break;
            }
        case 7:
            {
                const u = .7 + .2 * k, c6 = 6 * Math.pow(2, (l - .5) * .6);
                let X = FV.x, Y = FV.y, pa = X / 2;
                for (let i = 0; i < N; i++) {
                    const t = .4 - c6 / (1 + X * X + Y * Y), nx = 1 + u * (X * Math.cos(t) - Y * Math.sin(t));
                    Y = u * (X * Math.sin(t) + Y * Math.cos(t));
                    X = nx;
                    if (!(Math.abs(X) < 9)) {
                        X = .1;
                        Y = .1;
                    }
                    const A = X / 2;
                    FX[n] = A;
                    FY[n] = Y / 2;
                    FZ[n] = pa;
                    pa = A;
                    n++;
                }
                FV.x = X;
                FV.y = Y;
                break;
            }
        case 8:
            {
                const K = .97 + 9 * k;
                let th = FV.th, p = FV.p, pa = th / Math.PI - 1;
                for (let i = 0; i < N; i++) {
                    if (i % 160 == 0) {
                        th = R() * TAU;
                        p = (R() * 2 - 1) * Math.PI;
                    }
                    p += K * Math.sin(th);
                    th += p;
                    p = ((p + Math.PI) % TAU + TAU) % TAU - Math.PI;
                    th = (th % TAU + TAU) % TAU;
                    const A = th / Math.PI - 1;
                    FX[n] = A;
                    FY[n] = p / Math.PI;
                    FZ[n] = pa;
                    pa = A;
                    n++;
                }
                FV.th = th;
                FV.p = p;
                break;
            }
        case 9:
            {
                const a = -1.4 - .4 * k, b = 1.6 + .3 * k, d = .7 * Math.pow(2, (l - .5) * 1.4);
                let X = FV.x, Y = FV.y, pa = clamp(X / 2, -1, 1);
                for (let i = 0; i < N; i++) {
                    const nx = Math.sin(a * Y) + Math.cos(a * X);
                    Y = Math.sin(b * X) + d * Math.cos(b * Y);
                    X = nx;
                    const A = clamp(X / 2, -1, 1);
                    FX[n] = A;
                    FY[n] = Y / 2;
                    FZ[n] = pa;
                    pa = A;
                    n++;
                }
                FV.x = X;
                FV.y = Y;
                break;
            }
    }
    // the point being heard
    const idx = (tw - 1) & 4095, x = tr[idx * 2], y = tr[idx * 2 + 1];
    let z = tz3[idx];
    if (z !== z)
        z = tr[((idx - 1) & 4095) * 2];
    FX[n] = x;
    FY[n] = y;
    FZ[n] = z;
    return n + 1;
}
const MAPK = new Set([0, 1, 3, 6, 7, 8, 9, 10]);
function genPoints(AN, now) {
    if (!(ctx && run)) {
        const N = Math.min(AN, 690);
        for (let i = 0; i < N; i++) {
            const j = ((ilw - N + i) % 700 + 700) % 700 * 3;
            FX[i] = IL[j];
            FY[i] = IL[j + 1];
            FZ[i] = IL[j + 2];
        }
        return { n: N, line: 1, unit: 0, cur: -1, style: 'trail' };
    }
    const Z_ = CL.s;
    switch (sel) {
        case 4:
            return { n: genCA(), line: 0, unit: 1, cur: -1, dot: 2.6, style: 'rows' };
        case 11:
            {
                const n = genHail(now);
                return { n, line: 1, unit: 1, cur: Math.min(n - 1, Math.floor((now - FIG.hailT) / 420 * n)), style: 'static' };
            }
        case 12:
            {
                const n = genTM();
                return { n, line: 1, unit: 1, cur: Z_.tm % n, style: 'static' };
            }
        case 13:
            {
                const n = genRS();
                return { n, line: 1, unit: 1, cur: Z_.tm % n, style: 'static' };
            }
        case 15:
            {
                const n = genW();
                return { n, line: 1, unit: 1, cur: Math.round((((Z_.wx % 1) + 1) % 1) * (n - 1)), style: 'static' };
            }
        case 24:
            {
                const n = genLive(AN);
                return { n, line: 1, unit: 1, cur: n - 1, style: 'trail', gen: 1, bloch: 1 };
            }
        case 16:
            return { n: genUlam(), line: 0, unit: 1, cur: -1, dot: 2, style: 'static', ulam: 1 };
    }
    if (MAPK.has(sel)) {
        const n = mapIter([1200, 2400, 3600][Q]);
        return { n, line: 0, unit: 0, cur: n - 1, style: 'cloud', gen: 1, dot: 1.25 };
    }
    const n = genLive(AN);
    return { n, line: LINEK.has(sel), unit: 0, cur: n - 1, style: 'trail', gen: 1 };
}
// ---- gestures on the figure
const figs = () => {
    let n = 0;
    for (const f of PTS.values())
        if (f.mode == 'fig')
            n++;
    return n;
}, figSpin = () => Math.hypot(FIG.w[0], FIG.w[1], FIG.w[2]);
const figHeld = nf => nf > 0 || figSpin() > .3;
function figPinchStart() {
    const a = [];
    for (const f of PTS.values())
        if (f.mode == 'fig')
            a.push(f);
    if (a.length < 2)
        return;
    const p = a[0], q = a[1];
    FIG.pinch = { a: p.id, b: q.id, d0: Math.max(24, Math.hypot(q.x - p.x, q.y - p.y)), a0: Math.atan2(q.y - p.y, q.x - p.x), k0: +BASE.k, l0: +BASE.k2 };
    FIG.w = [0, 0, 0];
}
function figTurn(f, pn) {
    if (!f.lt2 || pn - f.lt2 > 120) {
        f.lx = f.x;
        f.ly = f.y;
        f.lt2 = pn;
        return;
    }
    const dx = f.x - f.lx, dy = f.y - f.ly, d = Math.hypot(dx, dy);
    if (d < .01)
        return;
    const dt = Math.max(.008, (pn - f.lt2) / 1000);
    f.lx = f.x;
    f.ly = f.y;
    f.lt2 = pn;
    const an = d / GA.Rd * 1.25;
    FIG.q = qn(qmul(qax(dy, dx, 0, an), FIG.q));
    const w = Math.min(12, an / dt), ax = [dy / d, dx / d, 0];
    for (let i = 0; i < 3; i++)
        FIG.w[i] += (ax[i] * w - FIG.w[i]) * .35;
    if (f.mv > 12)
        seen('spin');
}
function dialTurn(f) {
    const a = Math.atan2(f.y - GA.cy, f.x - GA.cx), d = wrapPi(a - f.la);
    f.la = a;
    FIG.idx -= d / (TAU / NSRC);
    const i = ((Math.round(FIG.idx) % NSRC) + NSRC) % NSRC;
    if (i !== sel) {
        setSel(i);
        tick(i);
        seen('dial');
    }
}
function tick(i) {
    tapF = 700 + 55 * i;
    tapA = .2;
    tapT = 0;
    burst = Math.max(burst, performance.now() + 140);
    buzz(3);
}
function figTap(x, y, now) {
    if (now - FIG.lastTap < 340 && Math.hypot(x - FIG.ltx, y - FIG.lty) < 46) {
        FIG.reset = 1;
        FIG.w = [0, 0, 0];
        FIG.lastTap = -1e9;
        RIPS.push({ x: GA.cx, y: GA.cy, t: now, d: .7, R: GA.Rd, a: .55, w: 1.2 });
        return;
    }
    FIG.lastTap = now;
    FIG.ltx = x;
    FIG.lty = y;
    if (sel == 4) {
        const M = qmat(FIG.q), sc = GA.Rd * .84, X = (x - GA.cx) / sc, Y = -(y - GA.cy) / sc, det = M[0] * M[4] - M[1] * M[3];
        if (Math.abs(det) > .25) {
            const ox = (M[4] * X - M[1] * Y) / det, oy = (-M[3] * X + M[0] * Y) / det, r = Math.hypot(ox, oy);
            if (r > .86 && r < 1.16) {
                let i = Math.round((Math.PI / 2 - Math.atan2(oy, ox)) / (TAU / 29));
                i = ((i % 29) + 29) % 29;
                CL.s.ca = ((CL.s.ca ^ (1 << i)) & 0x1fffffff) >>> 0 || 1;
                FIG.vu = now + 600;
                RIPS.push({ x, y, t: now, d: .5, R: 26, a: .9, w: 1.4 });
                burst = Math.max(burst, now + 300);
                seen('kick');
                buzz(5);
                return;
            }
        }
    }
    CL.kick(sel);
    CR.kick(selRv);
    FIG.kf = 1;
    if (sel == 24) {
        const o = CL.s.so;
        RIPS.push({ x: GA.cx + o * GA.Rd * .84, y: GA.cy, t: now, d: .6, R: 30, a: 1, w: 1.6 });
    }
    FIG.vu = now + 700;
    RIPS.push({ x, y, t: now, d: .8, R: 90, a: .9, w: 1.6 });
    burst = Math.max(burst, now + 380);
    PRel = .35;
    seen('kick');
    buzz(8);
}
function figStep(dt, now, nf) {
    if (FIG.pinch) {
        const a = PTS.get(FIG.pinch.a), b = PTS.get(FIG.pinch.b);
        if (a && b) {
            const d = Math.max(10, Math.hypot(b.x - a.x, b.y - a.y)), an_ = Math.atan2(b.y - a.y, b.x - a.x), k = clamp(FIG.pinch.k0 + Math.log2(d / FIG.pinch.d0) * .45, 0, 1), l = clamp(FIG.pinch.l0 + wrapPi(an_ - FIG.pinch.a0) / Math.PI * .6, 0, 1);
            if (Math.abs(k - BASE.k) > 1e-4)
                TM.k.set(k);
            if (Math.abs(l - BASE.k2) > 1e-4)
                TM.k2.set(l);
            if (Math.abs(k - FIG.pinch.k0) > .05 || Math.abs(l - FIG.pinch.l0) > .05)
                seen('morph');
        }
        else
            FIG.pinch = null;
    }
    let held = 0;
    for (const f of PTS.values())
        if (f.mode == 'fig') {
            held = 1;
            if (now - f.lt > 60) {
                const k = Math.exp(-dt * 14);
                FIG.w = FIG.w.map(v => v * k);
            }
        }
    if (FIG.reset) {
        FIG.q = qslerp(FIG.q, [1, 0, 0, 0], 1 - Math.exp(-dt / .16));
        if (qang(FIG.q) < .012) {
            FIG.q = [1, 0, 0, 0];
            FIG.reset = 0;
        }
    }
    else if (!held) {
        const w = figSpin();
        if (w > 1e-3) {
            FIG.q = qn(qmul(qax(FIG.w[0], FIG.w[1], FIG.w[2], Math.min(w, 12) * dt), FIG.q));
            const k = Math.exp(-dt / 2.4);
            FIG.w = FIG.w.map(v => v * k);
        }
    }
    FIG.kf *= Math.exp(-dt * 3);
    FVT = (nf > 0 || figSpin() > .3 || now < FIG.vu) ? 1 : 0;
    // the heard projection follows the drawn one
    const M = qmat(FIG.q);
    ROTT[0] = M[0];
    ROTT[1] = M[1];
    ROTT[2] = M[2];
    ROTYT[0] = M[3];
    ROTYT[1] = M[4];
    ROTYT[2] = M[5];
    if (qang(FIG.q) > .004) {
        if (!ROTON) {
            ROT[0] = 1;
            ROT[1] = 0;
            ROT[2] = 0;
            ROTY[0] = 0;
            ROTY[1] = 1;
            ROTY[2] = 0;
            ROTON = 1;
        }
    }
    else if (ROTON && Math.abs(ROT[0] - 1) < .003 && Math.abs(ROT[1]) < .003 && Math.abs(ROT[2]) < .003)
        ROTON = 0;
    let dd = 0;
    for (const f of PTS.values())
        if (f.mode == 'dial')
            dd = 1;
    if (!dd) {
        const tg = sel + NSRC * Math.round((FIG.idx - sel) / NSRC);
        FIG.idx += (tg - FIG.idx) * (1 - Math.exp(-dt / .12));
    }
    FIG.var = false;
    if (PINS.length > 1) {
        const a = PINS[0].fs;
        for (let i = 1; i < PINS.length && !FIG.var; i++) {
            const b = PINS[i].fs;
            if (b.sel !== a.sel || Math.abs(b.k - a.k) > .02 || Math.abs(b.k2 - a.k2) > .02 || qang(qmul(b.q, qinv(a.q))) > .06)
                FIG.var = true;
        }
    }
}
// placed objects that hold different figures carry the figure along the arrows: coefficients and view glide, the system changes halfway
function walkFig(dt, nf) {
    if (!FIG.var || figHeld(nf) || !walk.A || !walk.A.fs)
        return;
    const A = walk.A.fs;
    let k, l, q, s;
    if (walk.B && walk.B.fs) {
        const B = walk.B.fs, e = walk.e;
        k = A.k + (B.k - A.k) * e;
        l = A.k2 + (B.k2 - A.k2) * e;
        q = qslerp(A.q, B.q, e);
        s = e < .5 ? A.sel : B.sel;
    }
    else {
        const a = 1 - Math.exp(-dt / .25);
        k = BASE.k + (A.k - BASE.k) * a;
        l = BASE.k2 + (A.k2 - BASE.k2) * a;
        q = qslerp(FIG.q, A.q, a);
        s = A.sel;
    }
    if (s !== sel)
        setSel(s);
    if (Math.abs(k - BASE.k) > 1e-4)
        TM.k.set(k);
    if (Math.abs(l - BASE.k2) > 1e-4)
        TM.k2.set(l);
    FIG.q = q;
    FIG.w = [0, 0, 0];
}
