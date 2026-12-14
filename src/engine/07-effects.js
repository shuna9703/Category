// effect modules: fold, Chebyshev, Lie, p-adic, XOR, crush, ring, trace, fuzz, pitch, mixer, gate, bytebeat, banks
function mkMod() {
    const xb = new Int32Array(512);
    let xw = 0, cc = 0, hold = 0, rph = 0;
    return { fold: x => Math.sin(x * P.fd), cheb: x => Math.cos(Math.round(P.cn) * Math.acos(cl(x))),
        padic: x => {
            const p = pnear(P.pp);
            let n = Math.abs(Math.round(x * P.pk));
            if (!n)
                return 0;
            let v = 0;
            while (n % p == 0 && v < 14) {
                n /= p;
                v++;
            }
            return x * (1 - P.pm) + Math.sign(x) * Math.pow(p, -v) * P.pm;
        },
        xor: x => {
            const a = Math.round(cl(x) * 32767), b = xb[(xw - Math.min(P.xd | 0, 511) + 512) & 511];
            xb[xw] = a;
            xw = (xw + 1) & 511;
            return x * (1 - P.xm) + ((a ^ b) / 32768) * P.xm;
        },
        crush: x => {
            if (--cc <= 0) {
                cc = Math.max(1, P.cs | 0);
                const L = Math.pow(2, Math.max(1, P.cb) - 1);
                hold = Math.round(x * L) / L;
            }
            return hold;
        },
        ring: x => {
            rph += 6.283185307179586 * P.rf / sr();
            if (rph > 6.283185307179586)
                rph -= 6.283185307179586;
            return x * (1 - P.rm) + x * Math.sin(rph) * P.rm;
        } };
}
const FKa = mkMod(), FKb = mkMod(), FKaR = mkMod(), FKbR = mkMod();
// FUZZ: stacked gain stages with coupling caps, asymmetric diode clipping, starved supply (gating), octave-up rectifier, tone control
function mkFuzz() {
    const h = [0, 0, 0], hx = [0, 0, 0];
    let lp = 0, hp = 0, px = 0, dc = 0, dx = 0, lz = -1, ln = 0, g = 1;
    return x => {
        const n = Math.round(P.zn);
        if (P.zg !== lz || n !== ln) {
            lz = P.zg;
            ln = n;
            g = Math.pow(P.zg, 1 / n);
        }
        const a = P.za, z = P.zs * .5;
        let y = x;
        for (let i = 0; i < n; i++) {
            const v = y - hx[i] + .994 * h[i];
            hx[i] = y;
            h[i] = Math.abs(v) < 1e-20 ? 0 : v;
            const u = v * g;
            y = u >= 0 ? Math.tanh(u) : -Math.tanh(-u * (1 + 3 * a)) / (1 + a);
            if (z > 0)
                y = Math.abs(y) < z ? 0 : (y - Math.sign(y) * z) / (1 - z);
        }
        y = y * (1 - P.zo) + (2 * Math.abs(y) - 1) * P.zo;
        lp += .17 * (y - lp);
        hp = .93 * (hp + y - px);
        px = y;
        const o = lp * (1 - P.zt) + hp * P.zt * 1.4, d = o - dx + .995 * dc;
        dx = o;
        dc = Math.abs(d) < 1e-20 ? 0 : d;
        return d;
    };
}
// PITCH: two crossfaded read heads on a delay line (a pedal pitch shifter)
function mkPitch() {
    const L = 4096, b = new Float32Array(L);
    let w = 0, ph = 0, ls = 1e9, r = 1;
    const rd = d => {
        const i = d | 0, f = d - i;
        return b[(w - i + L) & 4095] * (1 - f) + b[(w - i - 1 + L) & 4095] * f;
    };
    return (x, st, mx) => {
        b[w] = x;
        const W = 1400;
        if (Math.abs(st - ls) > 1e-3) {
            ls = st;
            r = Math.pow(2, st / 12);
        }
        ph += 1 - r;
        ph -= W * Math.floor(ph / W);
        const t = ph / W, g = 1 - Math.abs(2 * t - 1), y = rd(ph + 2) * g + rd((ph + W / 2) % W + 2) * (1 - g);
        w = (w + 1) & 4095;
        return x * (1 - mx) + y * mx;
    };
}
// MIXER: three cross-coupled feedback paths (a no-input mixer / pedal feedback rig); each path has its own EQ (TPT state-variable band-pass),
// an optional pitch shifter inside the loop, and preamp saturation. The chaotic "hand" sweeps the EQ like a performer turning knobs.
function mkMix() {
    const L = 4096, B = [0, 1, 2].map(() => new Float32Array(L)), s1 = [0, 0, 0], s2 = [0, 0, 0], G = [.1, .1, .1], R = [1, 1.41, 1.83], PS = [mkPitch(), mkPitch(), mkPitch()], r = [0, 0, 0];
    let w = 0, n = 0, K = .2;
    return (x, c) => {
        const S = sr();
        if ((n++ & 7) == 0) {
            K = 1 / P.xr;
            for (let i = 0; i < 3; i++) {
                const fc = Math.min(.45 * S, P.xq * R[i] * Math.pow(2, 2.5 * P.xh * c * (i == 1 ? -1 : 1)));
                G[i] = Math.tan(Math.PI * fc / S);
            }
        }
        const dl = P.xl * .001 * S;
        let sum = 0;
        for (let i = 0; i < 3; i++) {
            const d = Math.max(2, Math.min(L - 3, dl * R[i])), k = d | 0, f = d - k;
            r[i] = B[i][(w - k + L) & 4095] * (1 - f) + B[i][(w - k - 1 + L) & 4095] * f;
        }
        const m = (r[0] + r[1] + r[2]) * (2 / 3) * P.xc;
        for (let i = 0; i < 3; i++) {
            let v = P.xi * x + P.xg * (r[i] - m);
            const g = G[i], hp = (v - (K + g) * s1[i] - s2[i]) / (1 + g * (K + g)), bp = g * hp + s1[i];
            s1[i] = g * hp + bp;
            const lp = g * bp + s2[i];
            s2[i] = g * bp + lp;
            v = 2 * K * bp + .25 * v;
            if (P.xp)
                v = PS[i](v, P.xp, 1);
            const u = P.xz * v;
            v = u >= 0 ? Math.tanh(u) : -Math.tanh(-1.8 * u) / 1.8;
            B[i][w] = v;
            sum += v;
        }
        w = (w + 1) & 4095;
        return sum / 3;
    };
}
const FZL = mkFuzz(), FZR = mkFuzz(), MXL = mkMix(), MXR = mkMix(), PTL = mkPitch(), PTR = mkPitch();
let hnv = 0, hnt = 0, hnc = 0, hnvR = 0, hntR = 0, hncR = 0;
// cut-up: a gate event may jump to another texture instead of muting (edits between recordings)
const CUTK = ['fd', 'cb', 'cs', 'rf', 'rm', 'fbk', 'dl', 'zg', 'za', 'zt', 'xq', 'xr', 'xl', 'xg', 'pst', 'cr', 'k', 'sf', 'sb', 'sc', 'scf'];
let dirtyOn = 0;
function gateEv() {
    if (P.bj > 0 && Math.random() < P.bj) {
        for (let i = 0; i < 4; i++) {
            const k = CUTK[Math.random() * CUTK.length | 0];
            if (TM[k])
                TM[k].set(Math.random());
        }
        if (Math.random() < .3) {
            const M = ['fold', 'cheb', 'xor', 'crush', 'ring', 'fuzz', 'mix', 'pitch', 'trace'], m = M[Math.random() * M.length | 0];
            ON[m] = ON[m] ? 0 : 1;
            dirtyOn = 1;
        }
        return 1;
    }
    return Math.random() < P.bd ? 1 : 0;
}
const pcnt = n => {
    n = n - ((n >>> 1) & 0x55555555);
    n = (n & 0x33333333) + ((n >>> 2) & 0x33333333);
    return Math.imul((n + (n >>> 4)) & 0x0F0F0F0F, 0x01010101) >>> 24;
};
const SV = new Uint8Array(131072);
(() => {
    SV.fill(1);
    SV[0] = SV[1] = 0;
    for (let i = 2; i * i < 131072; i++)
        if (SV[i])
            for (let j = i * i; j < 131072; j += i)
                SV[j] = 0;
})();
function BB(t, f) {
    let v;
    switch (f) {
        case 1:
            v = t * ((t >> 12 | t >> 8) & 63 & t >> 4);
            break;
        case 2:
            v = (t * 5 & t >> 7) | (t * 3 & t >> 10);
            break;
        case 3:
            v = t & t >> 8;
            break;
        case 4:
            v = t * (42 & t >> 10);
            break;
        case 5:
            v = (t >> 5 | t * 3) & (t >> 7 | t * 5);
            break;
        case 6:
            v = t ^ t >> 8 ^ t >> 3;
            break;
        case 7:
            v = t * (t >> 9 | t >> 13);
            break;
        case 8:
            v = (t & t >> 5) | (t >> 4) | ((t >> 10) & t);
            break;
        case 9:
            v = t * t >> (t >> 10 & 15);
            break;
        default:
            v = ((t >> 10) & 42) * t;
    }
    return (v & 255) / 127.5 - 1;
}
function wv(p) {
    const a = Math.floor(P.ow), f = P.ow - a, g = u => u == 0 ? Math.sin(6.2831853 * p) : u == 1 ? 4 * Math.abs(p - .5) - 1 : u == 2 ? 2 * p - 1 : (p < .5 ? 1 : -1);
    return g(a) * (1 - f) + g(Math.min(a + 1, 3)) * f;
}
function bnk(wn, S) {
    SV_[2] = P.nz * wn;
    if (SYN && ctick) {
        if (cstep == 0) {
            bt = 0;
            bl = -1;
        }
        if (cstep % 4 == 0)
            lfs = 1;
    }
    let v = 0;
    if (P.pi > 0) {
        bk0 = .99886 * bk0 + wn * .0555179;
        bk1 = .99332 * bk1 + wn * .0750759;
        bk2 = .969 * bk2 + wn * .153852;
        bk3 = .8665 * bk3 + wn * .3104856;
        bk4 = .55 * bk4 + wn * .5329522;
        bk5 = -.7616 * bk5 - wn * .016898;
        v = P.pi * (bk0 + bk1 + bk2 + bk3 + bk4 + bk5 + bk6 + wn * .5362) * .11;
        bk6 = wn * .115926;
    }
    SV_[3] = v;
    v = 0;
    if (P.bw > 0) {
        bn = (bn + .02 * wn) / 1.02;
        v = P.bw * bn * 6;
    }
    SV_[4] = v;
    v = 0;
    if (P.vl > 0) {
        v = P.vl * (wn - wp) * .5;
        wp = wn;
    }
    SV_[5] = v;
    v = 0;
    if (P.ck > 0 && (SYN ? ctick && Math.random() < Math.min(1, P.cd * 25) : Math.random() < P.cd))
        v = P.ck * (Math.random() < .5 ? -2 : 2);
    SV_[6] = v;
    v = 0;
    if (P.lf > 0) {
        lfa += P.lr / S;
        while (lfa >= 1) {
            lfa -= 1;
            const f = (lfs ^ (lfs >> (P.lt < .5 ? 1 : 6))) & 1;
            lfs = (lfs >> 1) | (f << 14);
            if (!lfs)
                lfs = 1;
            lfo = lfs & 1 ? 1 : -1;
        }
        v = P.lf * lfo;
    }
    SV_[7] = v;
    v = 0;
    if (P.bb > 0) {
        bt += P.bs / S;
        const t = bt | 0;
        if (t != bl) {
            bl = t;
            bv = BB(t, Math.round(P.bf));
        }
        v = P.bb * bv;
    }
    SV_[8] = v;
    v = 0;
    if (P.sq > 0) {
        sph += P.sf / S;
        sph -= Math.floor(sph);
        sy = Math.sin(6.2831853 * sph + P.sb * sy);
        v = P.sq * sy;
    }
    SV_[9] = v;
}
const FN = 512, FL = ['fold', 'cheb', 'padic', 'xor', 'crush', 'ring'], fw = new Float32Array(FN), rv = new Uint16Array(FN), wc = new Float32Array(FN / 2), ws = new Float32Array(FN / 2);
for (let i = 0; i < FN; i++) {
    fw[i] = .5 - .5 * Math.cos(6.2831853 * i / FN);
    let r = 0;
    for (let b = 0; b < 9; b++)
        r |= ((i >> b) & 1) << (8 - b);
    rv[i] = r;
}
for (let i = 0; i < FN / 2; i++) {
    wc[i] = Math.cos(6.2831853 * i / FN);
    ws[i] = -Math.sin(6.2831853 * i / FN);
}
function fft(re, im) {
    for (let i = 0; i < FN; i++) {
        const j = rv[i];
        if (j > i) {
            let t = re[i];
            re[i] = re[j];
            re[j] = t;
            t = im[i];
            im[i] = im[j];
            im[j] = t;
        }
    }
    for (let len = 2; len <= FN; len <<= 1) {
        const h = len >> 1, st = FN / len;
        for (let i = 0; i < FN; i += len)
            for (let j = 0; j < h; j++) {
                const a = i + j, b = a + h, u = wc[j * st], v = ws[j * st], xr = re[b] * u - im[b] * v, xi = re[b] * v + im[b] * u;
                re[b] = re[a] - xr;
                im[b] = im[a] - xi;
                re[a] += xr;
                im[a] += xi;
            }
    }
}
const F = { fuzz: x => FZL(x), mix: x => MXL(x, hnv), pitch: x => PTL(x, P.pst + P.psw * hnv, P.pmx),
    fold: x => Math.sin(x * P.fd),
    su2: x => {
        const th = P.ua + P.ub * x, ch = Math.cos(th / 2), sh = Math.sin(th / 2), z = Math.sqrt(Math.max(.02, 1 - P.uax * P.uax - P.uay * P.uay)) + .5 * cv, nn = Math.sqrt(P.uax * P.uax + P.uay * P.uay + z * z) || 1, rx = P.uax / nn * sh, ry = P.uay / nn * sh, rz = z / nn * sh;
        const w = qw * ch - qx * rx - qy * ry - qz * rz, i = qw * rx + qx * ch + qy * rz - qz * ry, j = qw * ry - qx * rz + qy * ch + qz * rx, k = qw * rz + qx * ry - qy * rx + qz * ch, m = 1 / Math.sqrt(w * w + i * i + j * j + k * k);
        if (!isFinite(m)) {
            qw = 1;
            qx = qy = qz = 0;
            return x;
        }
        qw = w * m;
        qx = i * m;
        qy = j * m;
        qz = k * m;
        return x * (1 - P.uq) + (2 * (qy * qz + qw * qx) + 2 * (qx * qz + qw * qy) + 2 * (qx * qy + qw * qz)) * .55 * P.uq;
    },
    fork: x => {
        const a = FKa[FL[Math.round(P.ga) - 1]](x), b = FKb[FL[Math.round(P.gb) - 1]](x);
        return (1 - P.gt) * (a * (1 - P.gm) + b * P.gm) * 1.4 + P.gt * a * b * 1.4;
    },
    gate: x => {
        if (SEQ3) {
            const g = PAT3[cstep];
            return x * (g == 2 ? 1.6 : g ? 1 : 0);
        }
        if (SYN) {
            const dv = Math.max(1, Math.round(32 / Math.max(1, P.bg)));
            if (ctick && cstep % dv == 0)
                go = gateEv();
            return x * go;
        }
        if (--gc <= 0) {
            gc = Math.max(8, sr() / P.bg * (.3 + Math.random() * 1.4));
            go = gateEv();
        }
        return x * go;
    },
    cheb: x => Math.cos(Math.round(P.cn) * Math.acos(cl(x))),
    lie: x => {
        const th = P.la + P.lm * cv, c = Math.cos(th), sn = Math.sin(th), zz = Math.sqrt(Math.max(.02, 1 - P.lax * P.lax - P.lay * P.lay)), nn = Math.sqrt(P.lax * P.lax + P.lay * P.lay + zz * zz), ax = P.lax / nn, ay = P.lay / nn, az = zz / nn, d = ax * x + ay * s1 + az * s2, k = 1 - c;
        const r0 = x * c + (ay * s2 - az * s1) * sn + ax * d * k, r1 = s1 * c + (az * x - ax * s2) * sn + ay * d * k, r2 = s2 * c + (ax * s1 - ay * x) * sn + az * d * k;
        s1 = Math.tanh(r1 * .999) + 1e-25;
        s2 = Math.tanh(r2 * .999) + 1e-25;
        return x * (1 - P.lq) + r0 * P.lq;
    },
    padic: x => {
        const p = pnear(P.pp);
        let n = Math.abs(Math.round(x * P.pk));
        if (!n)
            return 0;
        let v = 0;
        while (n % p == 0 && v < 14) {
            n /= p;
            v++;
        }
        return x * (1 - P.pm) + Math.sign(x) * Math.pow(p, -v) * P.pm;
    },
    xor: x => {
        const a = Math.round(cl(x) * 32767), b = xb[(xw - Math.min(P.xd | 0, 511) + 512) & 511];
        xb[xw] = a;
        xw = (xw + 1) & 511;
        return x * (1 - P.xm) + ((a ^ b) / 32768) * P.xm;
    },
    crush: x => {
        if (--cc <= 0) {
            cc = Math.max(1, P.cs | 0);
            const L = Math.pow(2, Math.max(1, P.cb) - 1);
            hold = Math.round(x * L) / L;
        }
        return hold;
    },
    ring: x => {
        rph += 6.2831853 * P.rf / sr();
        if (rph > 6.2831853)
            rph -= 6.2831853;
        return x * (1 - P.rm) + x * Math.sin(rph) * P.rm;
    },
    trace: x => {
        const dd = Math.max(2, Math.min(N - 3, P.dl * (1 + P.tj * cv))), i = dd | 0, f = dd - i, z = Math.tanh(x + P.fbk * (buf[(w - i + N) % N] * (1 - f) + buf[(w - i - 1 + N) % N] * f));
        buf[w] = z;
        w = (w + 1) % N;
        return z;
    } };
F.spec = mkSpec();
LSP = mkSpec();
LSU = mkSu2();
for (let i = 0; i < 11; i++) {
    XSP.push(mkSpec());
    XSU.push(mkSu2());
    XF[i] = 0;
    XS[i] = 0;
}
const bufR = new Float32Array(N), xbR = new Int32Array(512), SV_R = new Float64Array(11), lbR = new Float32Array(96000 * 8);
let selRv = 1, STE = 1, RS = 2, mx_ = 1, my_ = 1, mz_ = 1, dw = 0;
const dlb = new Float32Array(4096), drb = new Float32Array(4096);
let wR = 0, xwR = 0, cvR = 0, ophR = .37, rphR = 0, holdR = 0, ccR = 0, hpR = 0, px_R = 0, s1R = 0, s2R = 0, bpR = 0, qwR = 1, qxR = 0, qyR = 0, qzR = 0, gcR = 0, goR = 1, bk0R = 0, bk1R = 0, bk2R = 0, bk3R = 0, bk4R = 0, bk5R = 0, bk6R = 0, bnR = 0, wpR = 0, lfaR = 0, lfsR = 1, lfoR = 1, btR = 0, blR = -1, bvR = 0, sphR = 0, syR = 0;
function chaosR(S) {
    cvR = CR(selRv, S);
    return cvR;
}
function bnkR(wn, S) {
    SV_R[2] = P.nz * wn;
    if (SYN && ctick) {
        if (cstep == 0) {
            btR = 0;
            blR = -1;
        }
        if (cstep % 4 == 0)
            lfsR = 1;
    }
    let v = 0;
    if (P.pi > 0) {
        bk0R = .99886 * bk0R + wn * .0555179;
        bk1R = .99332 * bk1R + wn * .0750759;
        bk2R = .969 * bk2R + wn * .153852;
        bk3R = .8665 * bk3R + wn * .3104856;
        bk4R = .55 * bk4R + wn * .5329522;
        bk5R = -.7616 * bk5R - wn * .016898;
        v = P.pi * (bk0R + bk1R + bk2R + bk3R + bk4R + bk5R + bk6R + wn * .5362) * .11;
        bk6R = wn * .115926;
    }
    SV_R[3] = v;
    v = 0;
    if (P.bw > 0) {
        bnR = (bnR + .02 * wn) / 1.02;
        v = P.bw * bnR * 6;
    }
    SV_R[4] = v;
    v = 0;
    if (P.vl > 0) {
        v = P.vl * (wn - wpR) * .5;
        wpR = wn;
    }
    SV_R[5] = v;
    v = 0;
    if (P.ck > 0 && (SYN ? ctick && Math.random() < Math.min(1, P.cd * 25) : Math.random() < P.cd))
        v = P.ck * (Math.random() < .5 ? -2 : 2);
    SV_R[6] = v;
    v = 0;
    if (P.lf > 0) {
        lfaR += P.lr / S;
        while (lfaR >= 1) {
            lfaR -= 1;
            const f = (lfsR ^ (lfsR >> (P.lt < .5 ? 1 : 6))) & 1;
            lfsR = (lfsR >> 1) | (f << 14);
            if (!lfsR)
                lfsR = 1;
            lfoR = lfsR & 1 ? 1 : -1;
        }
        v = P.lf * lfoR;
    }
    SV_R[7] = v;
    v = 0;
    if (P.bb > 0) {
        btR += P.bs / S;
        const t = btR | 0;
        if (t != blR) {
            blR = t;
            bvR = BB(t, Math.round(P.bf));
        }
        v = P.bb * bvR;
    }
    SV_R[8] = v;
    v = 0;
    if (P.sq > 0) {
        sphR += P.sf / S;
        sphR -= Math.floor(sphR);
        syR = Math.sin(6.2831853 * sphR + P.sb * syR);
        v = P.sq * syR;
    }
    SV_R[9] = v;
}
const FR = { fuzz: x => FZR(x), mix: x => MXR(x, hnvR), pitch: x => PTR(x, P.pst + P.psw * hnvR, P.pmx),
    fold: x => Math.sin(x * P.fd),
    su2: x => {
        const th = P.ua + P.ub * x, ch = Math.cos(th / 2), sh = Math.sin(th / 2), z = Math.sqrt(Math.max(.02, 1 - P.uax * P.uax - P.uay * P.uay)) + .5 * cvR, nn = Math.sqrt(P.uax * P.uax + P.uay * P.uay + z * z) || 1, rxR = P.uax / nn * sh, ryR = P.uay / nn * sh, rzR = z / nn * sh;
        const wR = qwR * ch - qxR * rxR - qyR * ryR - qzR * rzR, i = qwR * rxR + qxR * ch + qyR * rzR - qzR * ryR, j = qwR * ryR - qxR * rzR + qyR * ch + qzR * rxR, k = qwR * rzR + qxR * ryR - qyR * rxR + qzR * ch, m = 1 / Math.sqrt(wR * wR + i * i + j * j + k * k);
        if (!isFinite(m)) {
            qwR = 1;
            qxR = qyR = qzR = 0;
            return x;
        }
        qwR = wR * m;
        qxR = i * m;
        qyR = j * m;
        qzR = k * m;
        return x * (1 - P.uq) + (2 * (qyR * qzR + qwR * qxR) + 2 * (qxR * qzR + qwR * qyR) + 2 * (qxR * qyR + qwR * qzR)) * .55 * P.uq;
    },
    fork: x => {
        const a = FKaR[FL[Math.round(P.ga) - 1]](x), b = FKbR[FL[Math.round(P.gb) - 1]](x);
        return (1 - P.gt) * (a * (1 - P.gm) + b * P.gm) * 1.4 + P.gt * a * b * 1.4;
    },
    gate: x => {
        if (SEQ3) {
            const g = PAT3[cstep];
            return x * (g == 2 ? 1.6 : g ? 1 : 0);
        }
        if (SYN) {
            const dv = Math.max(1, Math.round(32 / Math.max(1, P.bg)));
            if (ctick && cstep % dv == 0)
                goR = Math.random() < P.bd ? 1 : 0;
            return x * goR;
        }
        if (--gcR <= 0) {
            gcR = Math.max(8, sr() / P.bg * (.3 + Math.random() * 1.4));
            goR = Math.random() < P.bd ? 1 : 0;
        }
        return x * goR;
    },
    cheb: x => Math.cos(Math.round(P.cn) * Math.acos(cl(x))),
    lie: x => {
        const th = P.la + P.lm * cvR, c = Math.cos(th), sn = Math.sin(th), zz = Math.sqrt(Math.max(.02, 1 - P.lax * P.lax - P.lay * P.lay)), nn = Math.sqrt(P.lax * P.lax + P.lay * P.lay + zz * zz), ax = P.lax / nn, ay = P.lay / nn, az = zz / nn, d = ax * x + ay * s1R + az * s2R, k = 1 - c;
        const r0 = x * c + (ay * s2R - az * s1R) * sn + ax * d * k, r1 = s1R * c + (az * x - ax * s2R) * sn + ay * d * k, r2 = s2R * c + (ax * s1R - ay * x) * sn + az * d * k;
        s1R = Math.tanh(r1 * .999) + 1e-25;
        s2R = Math.tanh(r2 * .999) + 1e-25;
        return x * (1 - P.lq) + r0 * P.lq;
    },
    padic: x => {
        const p = pnear(P.pp);
        let n = Math.abs(Math.round(x * P.pk));
        if (!n)
            return 0;
        let v = 0;
        while (n % p == 0 && v < 14) {
            n /= p;
            v++;
        }
        return x * (1 - P.pm) + Math.sign(x) * Math.pow(p, -v) * P.pm;
    },
    xor: x => {
        const a = Math.round(cl(x) * 32767), b = xbR[(xwR - Math.min(P.xd | 0, 511) + 512) & 511];
        xbR[xwR] = a;
        xwR = (xwR + 1) & 511;
        return x * (1 - P.xm) + ((a ^ b) / 32768) * P.xm;
    },
    crush: x => {
        if (--ccR <= 0) {
            ccR = Math.max(1, P.cs | 0);
            const L = Math.pow(2, Math.max(1, P.cb) - 1);
            holdR = Math.round(x * L) / L;
        }
        return holdR;
    },
    ring: x => {
        rphR += 6.2831853 * P.rf / sr();
        if (rphR > 6.2831853)
            rphR -= 6.2831853;
        return x * (1 - P.rm) + x * Math.sin(rphR) * P.rm;
    },
    trace: x => {
        const dd = Math.max(2, Math.min(N - 3, P.dl * (1 + P.tj * cvR))), i = dd | 0, f = dd - i, z = Math.tanh(x + P.fbk * (bufR[(wR - i + N) % N] * (1 - f) + bufR[(wR - i - 1 + N) % N] * f));
        bufR[wR] = z;
        wR = (wR + 1) % N;
        return z;
    } };
