// dynamical kernels: flows (RK4), the Riemann–Siegel ζ, the 25 maps and sequences, kicks
// ===== dynamical kernels (one implementation for both channels; ranges chosen from measured Lyapunov exponents) =====
const RK4 = (() => {
    const k1 = new Float64Array(3), k2 = new Float64Array(3), k3 = new Float64Array(3), k4 = new Float64Array(3), w = new Float64Array(3);
    return (f, s, h, t) => {
        f(s, k1, t);
        for (let i = 0; i < 3; i++)
            w[i] = s[i] + .5 * h * k1[i];
        f(w, k2, t + .5 * h);
        for (let i = 0; i < 3; i++)
            w[i] = s[i] + .5 * h * k2[i];
        f(w, k3, t + .5 * h);
        for (let i = 0; i < 3; i++)
            w[i] = s[i] + h * k3[i];
        f(w, k4, t + h);
        for (let i = 0; i < 3; i++)
            s[i] += h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
    };
})();
let FP = 0, FQ = 0;
const FLW = [
    { f: (s, o) => {
            o[0] = 10 * (s[1] - s[0]);
            o[1] = s[0] * (FP - s[2]) - s[1];
            o[2] = s[0] * s[1] - FQ * s[2];
        }, i: [1, 1, 1], v: .2, h: .01, b: 300, p: k => 25 + 35 * k, q: l => 8 / 3 * Math.pow(2, (l - .5) * 1.2), x: s => s[0] / 20, y: s => s[2] / 25 - 1, z: s => s[1] / 25, sym: [-1, -1, 1] },
    { f: (s, o) => {
            o[0] = -s[1] - s[2];
            o[1] = s[0] + FQ * s[1];
            o[2] = .2 + s[2] * (s[0] - FP);
        }, i: [1, 1, .1], v: .3, h: .05, b: 300, p: k => 4.5 + 2.5 * k, q: l => .2 * Math.pow(2, (l - .5) * 1.4), x: s => s[0] / 12, y: s => s[1] / 12, z: s => (s[2] - 8) / 10 },
    { f: (s, o) => {
            o[0] = Math.sin(s[1]) - FP * s[0];
            o[1] = Math.sin(s[2]) - FP * s[1];
            o[2] = Math.sin(s[0]) - FP * s[2];
        }, i: [1, .1, 0], v: .6, h: .15, b: 1e4, p: k => .06 - .04 * k, x: s => s[0] * FP, y: s => s[1] * FP, z: s => s[2] * FP, a: s => Math.sin(s[0]), sym: [-1, -1, -1] },
    { f: (s, o) => {
            o[0] = FQ * (s[1] - s[0]);
            o[1] = (FP - FQ) * s[0] - s[0] * s[2] + FP * s[1];
            o[2] = s[0] * s[1] - 3 * s[2];
        }, i: [1, 1, 1], v: .08, h: .004, b: 300, p: k => 20.5 + 7.5 * k, q: l => 35 * Math.pow(2, (l - .5) * .5), x: s => s[0] / 25, y: s => s[2] / 40 - .5, z: s => s[1] / 25, sym: [-1, -1, 1] },
    { f: (s, o) => {
            const x = s[0], y = s[1], z = s[2];
            o[0] = (z - .7) * x - 3.5 * y;
            o[1] = 3.5 * x + (z - .7) * y;
            o[2] = .6 + FP * z - z * z * z / 3 - (x * x + y * y) * (1 + FQ * z) + .1 * z * x * x * x;
        }, i: [.1, 0, .1], v: .5, h: .02, b: 10, p: k => .95 + .1 * k, q: l => .5 * l, x: s => s[0] / 1.6, y: s => s[2] / 1.6, z: s => s[1] / 1.6 },
    { f: (s, o) => {
            o[0] = -FP * s[0] - 4 * s[1] - 4 * s[2] - s[1] * s[1];
            o[1] = -FP * s[1] - 4 * s[2] - 4 * s[0] - s[2] * s[2];
            o[2] = -FP * s[2] - 4 * s[0] - 4 * s[1] - s[0] * s[0];
        }, i: [1, 0, 0], v: .3, h: .01, b: 60, p: k => 1.25 + .22 * k, x: s => s[0] / 12, y: s => s[2] / 12, z: s => s[1] / 12 },
    { f: (s, o) => {
            const x = s[0], h = -.714 * x + .5 * (-1.143 + .714) * (Math.abs(x + 1) - Math.abs(x - 1));
            o[0] = FP * (s[1] - x - h);
            o[1] = x - s[1] + s[2];
            o[2] = -FQ * s[1];
        }, i: [.1, 0, 0], v: .4, h: .02, b: 30, p: k => 14.5 + 3.5 * k, q: l => 28 * Math.pow(2, (l - .5) * .8), x: s => s[0] / 2.8, y: s => s[2] / 4, z: s => s[1] / .6, sym: [-1, -1, -1] },
    { f: (s, o, t) => {
            o[0] = s[1];
            o[1] = s[0] - s[0] * s[0] * s[0] - .25 * s[1] + FP * Math.cos(FQ * t);
            o[2] = 0;
        }, i: [.1, 0, 0], v: .5, h: .05, b: 8, p: k => .28 + .12 * k, q: l => Math.pow(2, (l - .5) * 2), x: s => s[0] / 1.6, y: s => s[1] / 1.6, z: (s, t) => Math.cos(FQ * t) },
    { f: (s, o) => {
            o[0] = s[1];
            o[1] = -s[0] + s[1] * s[2];
            o[2] = 1 - s[1] * s[1];
        }, i: [0, 5, 0], v: .5, h: .05, b: 80, p: k => k, x: s => s[0] / 4, y: s => s[1] / 4, z: s => s[2] / 4, sym: [-1, -1, 1] }
];
const FIA = [-1, -1, 0, -1, -1, 1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, 2, 3, 4, 5, 6, 7, 8, -1], SYMK = new Set([2, 3, 17, 18, 21, 23, 24]), CPLK = new Set([0, 1, 2, 3, 5, 6, 7, 8, 9, 10, 17, 18, 19, 20, 21, 22, 23, 24]);
function mkFlows(ptf, sd) {
    const st = FLW.map(F => Float64Array.from(F.i, (v, i) => i ? v : v + sd));
    let t = 0, cn = 0, ks = -9;
    const go = (id, S) => {
        const F = FLW[id], s = st[id], k = P.k;
        FP = F.p(k);
        FQ = F.q ? F.q(P.k2) : 0;
        if (id == 8 && Math.abs(k - ks) > .02) {
            ks = k;
            s[0] = 0;
            s[1] = 4.5 + 3.5 * k + sd;
            s[2] = 0;
        }
        const want = P.cr / S * F.v, n = Math.min(8, Math.max(1, Math.ceil(want / F.h))), h = Math.min(want, F.h * n) / n;
        for (let q = 0; q < n; q++) {
            RK4(F.f, s, h, t);
            t += h;
        }
        if (t > 1e4)
            t %= 6.283185307179586;
        if (!(Math.abs(s[0]) < F.b && Math.abs(s[1]) < F.b && Math.abs(s[2]) < F.b)) {
            for (let i = 0; i < 3; i++)
                s[i] = F.i[i] + (i ? 0 : sd);
        }
        const X = F.x(s, t);
        if (ROTON) {
            const Y = F.y(s, t), Zz = F.z(s, t);
            if (++cn % 6 == 0)
                ptf(X, Y, Zz);
            const o = ROT[0] * X + ROT[1] * Y + ROT[2] * Zz;
            go.dc += (o - go.dc) * .0003;
            return cl(o - go.dc);
        }
        if (++cn % 6 == 0)
            ptf(X, F.y(s, t), F.z(s, t));
        return cl(F.a ? F.a(s) : X);
    };
    go.st = st;
    go.dc = 0;
    return go;
}
// Hardy Z-function by the Riemann–Siegel formula; its real zeros are the non-trivial zeros of ζ on the critical line
function mkZeta(sd) {
    let t = 40 + 7 * sd, dir = 1, N = 0, cnt = 0, ld = 0;
    const M = 120, ur = new Float64Array(M), ui = new Float64Array(M), rr = new Float64Array(M), ri = new Float64Array(M), iq = Float64Array.from({ length: M }, (_, n) => n ? 1 / Math.sqrt(n) : 0), TP = 6.283185307179586;
    const sync = dt => {
        for (let n = 1; n <= N; n++) {
            const a = -t * Math.log(n), b = -dt * Math.log(n);
            ur[n] = Math.cos(a);
            ui[n] = Math.sin(a);
            rr[n] = Math.cos(b);
            ri[n] = Math.sin(b);
        }
        ld = dt;
    };
    const g = S => {
        const k = P.k, L0 = 20 + 2000 * k * k, H0 = L0 + 2000;
        if (t < L0)
            t = L0;
        if (t > H0)
            t = H0;
        let dt = P.cr / S * .4;
        if (t + dir * dt > H0)
            dir = -1;
        else if (t + dir * dt < L0)
            dir = 1;
        dt *= dir;
        const NN = Math.min(M - 1, Math.floor(Math.sqrt(t / TP)));
        if (NN !== N || (++cnt & 4095) == 0 || Math.abs(dt - ld) > 1e-4 * Math.abs(dt)) {
            N = NN;
            sync(dt);
        }
        const th = t / 2 * Math.log(t / TP) - t / 2 - Math.PI / 8 + 1 / (48 * t) + 7 / (5760 * t * t * t), c = Math.cos(th), s = Math.sin(th);
        let z = 0;
        for (let n = 1; n <= N; n++) {
            z += (c * ur[n] - s * ui[n]) * iq[n];
            const a = ur[n] * rr[n] - ui[n] * ri[n];
            ui[n] = ur[n] * ri[n] + ui[n] * rr[n];
            ur[n] = a;
        }
        const q = Math.sqrt(t / TP), p = q - Math.floor(q), cp = Math.cos(TP * p), ps = Math.abs(cp) < 1e-9 ? .5 : Math.cos(TP * (p * p - p - 1 / 16)) / cp;
        z = 2 * z + ((N - 1) & 1 ? -1 : 1) * Math.pow(t / TP, -.25) * ps;
        const out = z / (2.2 * Math.sqrt(Math.log(t / TP)));
        mkZeta.last = z;
        mkZeta.t = t;
        mkZeta.th = th;
        t += dt;
        return cl(out);
    };
    g.kick = () => {
        t += (Math.random() - .5) * 600;
    };
    return g;
}
function mkChaos(ptf, sd) {
    const Z = { pa: 0, pb: 0, pc: 0, ppv: 0, dcp: 0, sx: 1 - .2 * sd, sy: sd, sz: 0, so: 1, sb: 0, sg: .37 + .3 * sd, sa: 0, np: 0, nm: 0, gx: .37 + .24 * sd, hx: .1 * sd, hy: 0, jr: .1 + .2 * sd, ji: .1, ca: ((0x1a2b3c4d ^ Math.round(sd * 0x2f1e7b9)) & 0x1fffffff) || 1, tx: .3 + .4 * sd, zx: .1, zy: .1 + .1 * sd, ps: 1, th: 1 + sd, clx: .1, cly: .1 + .1 * sd, gg: .37 + .24 * sd, cn: 27, tm: sd ? 1000 : 0, pn: sd ? 7777 : 0, wx: sd, cph: 0, cv: 0, pv: 0, lc: 0 }, FL = mkFlows(ptf, sd), ZT = mkZeta(sd), TP = 6.283185307179586, isL = sd === 0, p3 = (a, b) => {
        Z.pc = Z.pa;
        Z.pa = a;
        Z.pb = b;
        ptf(a, b);
    };
    const f = (sel, S) => {
        const k = P.k, fi = FIA[sel];
        if (fi >= 0) {
            Z.cv = FL(fi, S);
            return Z.cv;
        }
        if (sel == 14) {
            const v = ZT(S), th = mkZeta.th || 0, zb = v * Math.cos(th), zc = -v * Math.sin(th);
            if (++Z.lc % 3 == 0)
                ptf(v, zb, zc);
            const o = ROTON ? cl(ROT[0] * v + ROT[1] * zb + ROT[2] * zc) : v;
            Z.pv = v;
            Z.cv = o;
            return o;
        }
        if (sel == 15) {
            Z.wx += P.cr / S * .01;
            let a = 0, fq = 1, g = 1;
            const b = 3 + 5 * k;
            const WA = .55 * Math.pow(2, (P.k2 - .5) * .7);
            for (let i = 0; i < 7; i++) {
                a += g * Math.cos(TP * fq * Z.wx);
                g *= WA;
                fq *= b;
            }
            const v = cl(a * (1 - WA) / (1 - Math.pow(WA, 7)));
            if (++Z.lc % 6 == 0)
                ptf(v, Z.pv);
            const o = ROTON ? cl(ROT[0] * v + ROT[1] * Z.pv + ROT[2] * Z.ppv) : v;
            Z.ppv = Z.pv;
            Z.pv = v;
            Z.cv = o;
            return o;
        }
        if (sel == 24) {
            const fL = 40 * Math.pow(64, k), ph = TP * fL / S, ep = Math.min(.999, .004 * Math.pow(250, P.k2));
            Z.sb += 24 / S;
            if (Z.sb >= 1) {
                Z.sb -= 1;
                Z.sg = 3.93 * Z.sg * (1 - Z.sg);
                if (!(Z.sg > .001 && Z.sg < .999))
                    Z.sg = .37;
            }
            Z.sa += (Z.sg - .5 - Z.sa) * .0005;
            if (BEON)
                return bPair(Z, S, isL, fL, ph, ep, ptf);
            const ba = .25 + Z.sa, bx = Math.sin(ba), bz = Math.cos(ba), c = Math.cos(ph), s = Math.sin(ph), x = Z.sx, y = Z.sy, z = Z.sz, d = (bx * x + bz * z) * (1 - c);
            Z.sx = x * c - bz * y * s + bx * d;
            Z.sy = y * c + (bz * x - bx * z) * s;
            Z.sz = z * c + bx * y * s + bz * d;
            const n0 = ROTON ? ROT[0] : 1, n1 = ROTON ? ROT[1] : 0, n2 = ROTON ? ROT[2] : 0;
            Z.cph += P.cr / S;
            if (Z.cph >= 1) {
                Z.cph -= Math.floor(Z.cph);
                const sn = n0 * Z.sx + n1 * Z.sy + n2 * Z.sz, o = Math.random() < .5 * (1 + ep * sn) ? 1 : -1, dn = 1 + o * ep * sn, a = (sn + o * ep) / dn, t = Math.sqrt(1 - ep * ep) / dn;
                Z.sx = n0 * a + (Z.sx - n0 * sn) * t;
                Z.sy = n1 * a + (Z.sy - n1 * sn) * t;
                Z.sz = n2 * a + (Z.sz - n2 * sn) * t;
                Z.so = o;
                if (o > 0)
                    Z.np++;
                else
                    Z.nm++;
            }
            const L = 1 / Math.sqrt(Z.sx * Z.sx + Z.sy * Z.sy + Z.sz * Z.sz);
            if (L > 0 && L < 1e6) {
                Z.sx *= L;
                Z.sy *= L;
                Z.sz *= L;
            }
            else {
                Z.sx = 0;
                Z.sy = 0;
                Z.sz = 1;
            }
            if (++Z.lc >= Math.max(1, Math.round(S / (fL * 48)))) {
                Z.lc = 0;
                ptf(Z.sx, Z.sy, Z.sz);
            }
            const m = n0 * Z.sx + n1 * Z.sy + n2 * Z.sz;
            Z.pv = m;
            Z.cv = cl(m * (1 - ep) + Z.so * ep);
            return Z.cv;
        }
        Z.cph += P.cr / S;
        if (Z.cph < 1)
            return Z.cv;
        Z.cph -= Math.floor(Z.cph);
        let v = Z.cv;
        switch (sel) {
            case 0:
                {
                    Z.gx = (3.57 + .43 * k) * Z.gx * (1 - Z.gx);
                    if (!(Z.gx > 0 && Z.gx < 1))
                        Z.gx = Math.random() * .9 + .05;
                    v = Z.gx * 2 - 1;
                    p3(Z.pv, v);
                    break;
                }
            case 1:
                {
                    const a = 1.06 + .34 * k, n = 1 - a * Z.hx * Z.hx + Z.hy;
                    Z.hy = .3 * Math.pow(2, (P.k2 - .5) * .8) * Z.hx;
                    Z.hx = n;
                    if (!(Math.abs(Z.hx) < 3)) {
                        Z.hx = 0;
                        Z.hy = 0;
                    }
                    v = Z.hx / 1.3;
                    p3(v, Z.hy / .4);
                    break;
                }
            case 3:
                {
                    const a = TP * k, JR = .7885 * Math.pow(2, (P.k2 - .5) * .5), wr = Z.jr - JR * Math.cos(a), wi = Z.ji - JR * Math.sin(a), m = Math.sqrt(wr * wr + wi * wi);
                    let re = Math.sqrt(.5 * (m + wr)), im = Math.sqrt(Math.max(0, .5 * (m - wr)));
                    if (wi < 0)
                        im = -im;
                    if (Math.random() < .5) {
                        re = -re;
                        im = -im;
                    }
                    Z.jr = re;
                    Z.ji = im;
                    v = cl(re / 1.6);
                    p3(re / 1.6, im / 1.6);
                    break;
                }
            case 4:
                {
                    const rule = k < .33 ? 30 : k < .66 ? 110 : 90, c = Z.ca;
                    let n = 0;
                    for (let i = 0; i < 29; i++) {
                        const l = (c >>> (i == 28 ? 0 : i + 1)) & 1, m = (c >>> i) & 1, r = (c >>> (i ? i - 1 : 28)) & 1;
                        n |= ((rule >> ((l << 2) | (m << 1) | r)) & 1) << i;
                    }
                    Z.ca = (n & 0x1fffffff) >>> 0;
                    if (!Z.ca)
                        Z.ca = 0x9e3779b;
                    if (isL) {
                        CAH[CAW & 63] = Z.ca;
                        CAW++;
                    }
                    v = Z.ca / 268435456 - 1;
                    p3(Z.pv, v);
                    break;
                }
            case 6:
                {
                    const a = .3 + .65 * k;
                    Z.tx = Z.tx < a ? Z.tx / a : (1 - Z.tx) / (1 - a);
                    if (!(Z.tx > 0 && Z.tx < 1))
                        Z.tx = Math.random();
                    v = Z.tx * 2 - 1;
                    p3(Z.pv, v);
                    break;
                }
            case 7:
                {
                    const u = .7 + .2 * k, t = .4 - 6 * Math.pow(2, (P.k2 - .5) * .6) / (1 + Z.zx * Z.zx + Z.zy * Z.zy), nx = 1 + u * (Z.zx * Math.cos(t) - Z.zy * Math.sin(t));
                    Z.zy = u * (Z.zx * Math.sin(t) + Z.zy * Math.cos(t));
                    Z.zx = nx;
                    if (!(Math.abs(Z.zx) < 9)) {
                        Z.zx = .1;
                        Z.zy = .1;
                    }
                    v = cl(Z.zx - .6);
                    p3(Z.zx / 2, Z.zy / 2);
                    break;
                }
            case 8:
                {
                    Z.ps += (.97 + 9 * k) * Math.sin(Z.th);
                    Z.th += Z.ps;
                    Z.ps = ((Z.ps + Math.PI) % TP + TP) % TP - Math.PI;
                    Z.th = (Z.th % TP + TP) % TP;
                    v = Z.ps / Math.PI;
                    p3(Z.th / Math.PI - 1, v);
                    break;
                }
            case 9:
                {
                    const a = -1.4 - .4 * k, b = 1.6 + .3 * k, nx = Math.sin(a * Z.cly) + Math.cos(a * Z.clx);
                    Z.cly = Math.sin(b * Z.clx) + .7 * Math.pow(2, (P.k2 - .5) * 1.4) * Math.cos(b * Z.cly);
                    Z.clx = nx;
                    v = cl(Z.clx / 2);
                    p3(v, Z.cly / 2);
                    break;
                }
            case 10:
                {
                    Z.gg = (1 / Z.gg + 4 * k) % 1;
                    if (!(Z.gg > 0 && Z.gg < 1))
                        Z.gg = Math.random();
                    v = Z.gg * 2 - 1;
                    p3(Z.pv, v);
                    break;
                }
            case 11:
                {
                    Z.cn = (Z.cn < 2 || Z.cn > 1e9) ? 100000 + Math.random() * 1e6 | 0 : (Z.cn % 2 ? 3 * Z.cn + 1 : Z.cn / 2);
                    const m = 17 + (k * 480 | 0);
                    v = (Z.cn % m) / m * 2 - 1;
                    p3(Z.pv, v);
                    break;
                }
            case 12:
                {
                    Z.tm++;
                    v = (pcnt(Math.imul(Z.tm, 1 + 2 * (k * 7 | 0))) & 1) * 2 - 1;
                    p3(Z.pv, v);
                    break;
                }
            case 13:
                {
                    Z.tm++;
                    const n = Math.imul(Z.tm, 1 + 2 * (k * 7 | 0));
                    v = (pcnt(n & (n >>> 1)) & 1) * 2 - 1;
                    p3(Z.pv, v);
                    break;
                }
            case 16:
                {
                    Z.pn = (Z.pn + 1 + 2 * (k * 20 | 0)) & 131071;
                    v = SV[Z.pn] ? 1 : -1;
                    p3(Z.pv, v);
                    break;
                }
        }
        Z.pv = v;
        if (ROTON) {
            const o = ROT[0] * Z.pa + ROT[1] * Z.pb + ROT[2] * Z.pc;
            Z.dcp += (o - Z.dcp) * .002;
            Z.cv = cl(o - Z.dcp);
        }
        else
            Z.cv = v;
        return Z.cv;
    };
    // a kick throws the state off its attractor; the dynamics pull it back
    const kick = sl => {
        const fi = FIA[sl];
        if (fi >= 0) {
            const s = FL.st[fi], m = (Math.abs(s[0]) + Math.abs(s[1]) + Math.abs(s[2])) / 3 + .05;
            for (let i = 0; i < 3; i++)
                s[i] += (Math.random() - .5) * 1.4 * m;
            return;
        }
        const R = Math.random;
        switch (sl) {
            case 0:
                Z.gx = .05 + .9 * R();
                break;
            case 1:
                Z.hx += (R() - .5) * .8;
                Z.hy += (R() - .5) * .3;
                break;
            case 3:
                Z.jr += (R() - .5) * 2;
                Z.ji += (R() - .5) * 2;
                break;
            case 4:
                Z.ca = ((Z.ca ^ (R() * 0x1fffffff)) & 0x1fffffff) >>> 0 || 1;
                break;
            case 6:
                Z.tx = R();
                break;
            case 7:
                Z.zx += (R() - .5) * 2;
                Z.zy += (R() - .5) * 2;
                break;
            case 8:
                Z.ps += (R() - .5) * 2;
                Z.th += R() * 3;
                break;
            case 9:
                Z.clx += (R() - .5) * 1.5;
                Z.cly += (R() - .5) * 1.5;
                break;
            case 10:
                Z.gg = R();
                break;
            case 11:
                Z.cn = 100000 + R() * 1e7 | 0;
                break;
            case 12:
            case 13:
                Z.tm += R() * 1e5 | 0;
                break;
            case 14:
                ZT.kick();
                break;
            case 15:
                Z.wx += R() * 50;
                break;
            case 16:
                Z.pn = R() * 131071 | 0;
                break;
            case 24:
                {
                    const n0 = ROTON ? ROT[0] : 1, n1 = ROTON ? ROT[1] : 0, n2 = ROTON ? ROT[2] : 0, o = R() < .5 * (1 + n0 * Z.sx + n1 * Z.sy + n2 * Z.sz) ? 1 : -1;
                    Z.sx = o * n0;
                    Z.sy = o * n1;
                    Z.sz = o * n2;
                    Z.so = o;
                    break;
                }
        }
    };
    f.s = Z;
    f.fl = FL;
    f.zt = ZT;
    f.kick = kick;
    return f;
}
const wrapPi = x => ((x + Math.PI) % 6.283185307179586 + 6.283185307179586) % 6.283185307179586 - Math.PI;
const CL = mkChaos(pt, 0), CR = mkChaos(() => { }, .37), B2 = mkBank2(0), B2R = mkBank2(.31);
