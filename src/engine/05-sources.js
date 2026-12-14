// DSP sources: shared buffers, the low voice, clock, spectral and SU(2) units, the resonator bank
// DSP
const N = 4096, buf = new Float32Array(N), xb = new Int32Array(512);
let w = 0, xw = 0, cv = 0, oph = 0, rph = 0, hold = 0, cc = 0, hp = 0, px_ = 0;
const tr = new Float32Array(8192);
let tw = 0, rd;
const tz3 = new Float32Array(4096).fill(NaN), pt = (a, b, c) => {
    tr[tw * 2] = a;
    tr[tw * 2 + 1] = b;
    tz3[tw] = c === undefined ? NaN : c;
    tw = (tw + 1) & 4095;
};
const sr = () => ctx.sampleRate;
function chaos(S) {
    cv = CL(sel, S);
    return cv;
}
const cl = x => x > 1 ? 1 : x < -1 ? -1 : x;
let s1 = 0, s2 = 0, bp = 0, qw = 1, qx = 0, qy = 0, qz = 0, gc = 0, go = 1;
let lm = 0, lw = 0, llen = 0, lp = 0, lod = 0;
const lb = new Float32Array(96000 * 8);
let bk0 = 0, bk1 = 0, bk2 = 0, bk3 = 0, bk4 = 0, bk5 = 0, bk6 = 0, bn = 0, wp = 0, lfa = 0, lfs = 1, lfo = 1, bt = 0, bl = -1, bv = 0, sph = 0, sy = 0;
let SYN = 0, cclk = 0, cstep = 15, ctick = 0, sbt = 9, sbp = 0, it = 1e9, iph = 0, LF = 0, LS = 0, LSP, LSU;
function clk_(S) {
    const L = S * 15 / P.bpm;
    cclk++;
    ctick = 0;
    if (cclk >= L) {
        cclk -= L;
        ctick = 1;
        cstep = (cstep + 1) & 15;
        if (SEQ2 ? PAT2[cstep] > 0 : cstep == 0) {
            sbt = 0;
            dk = SEQ2 ? PAT2[cstep] : 1;
        }
        if (P.iv > 0) {
            if (SEQ) {
                const v = PAT[cstep];
                if (v) {
                    it = 0;
                    iacc = v == 2 ? 1 : 0;
                }
            }
            else {
                const p = cstep % 4 == 0 ? 1 : cstep % 2 == 0 ? P.ipd : P.ipd * P.ipd;
                if (Math.random() < p) {
                    it = 0;
                    iacc = 0;
                }
            }
        }
    }
}
function low(S) {
    let a = 0;
    if (P.sbl > 0) {
        sbt += 1 / S;
        const f = P.sbf * (1 + P.sbm * cv * .4) * (1 + P.sbg * 3 * dk * Math.exp(-sbt / .25));
        sbp += f / S;
        sbp -= Math.floor(sbp);
        a += P.sbl * Math.tanh(P.sbd * Math.sin(6.2831853 * sbp)) / Math.tanh(P.sbd);
    }
    if (P.iv > 0 && it < 1e8) {
        const ta = it / S, tau = P.idc / 1000 * (iacc ? 1.8 : 1);
        it++;
        if (ta > tau * 9)
            it = 1e9;
        else {
            const am = Math.exp(-ta / tau), f = 40 + P.ifq * Math.exp(-ta / (tau * .25));
            iph += f / S;
            iph -= Math.floor(iph);
            const k = Math.sin(6.2831853 * iph) * am + (Math.random() * 2 - 1) * Math.exp(-ta / .004) * P.ick;
            a += P.iv * (iacc ? 1.5 : 1) * (Math.tanh(3 * k) * 1.1 + (ta === 0 ? 1.5 : 0));
        }
    }
    return a;
}
const RTc = Float32Array.from({ length: 4096 }, (_, i) => Math.cos((i / 4095 - .5) * 6.283185307179586)), RTs = Float32Array.from({ length: 4096 }, (_, i) => Math.sin((i / 4095 - .5) * 6.283185307179586));
const mkSpec = () => {
    const fi = new Float32Array(512), fo = new Float32Array(512), re = new Float32Array(512), im = new Float32Array(512), tr_ = new Float32Array(257), ti_ = new Float32Array(257), mg_ = new Float32Array(257);
    let c = 0;
    return x => {
        const sl = c & 511, dry = fi[sl], wet = fo[sl];
        fo[sl] = 0;
        fi[sl] = x;
        if ((c & 127) == 127 && c >= 511) {
            for (let i = 0; i < 512; i++) {
                re[i] = fi[(c - 511 + i) & 511] * fw[i];
                im[i] = 0;
            }
            fft(re, im);
            let mx = 0;
            for (let k = 0; k <= 256; k++) {
                const m = re[k] * re[k] + im[k] * im[k];
                mg_[k] = m;
                if (m > mx)
                    mx = m;
            }
            const sh = Math.round(P.fs), th = P.fk * P.fk * mx, pr = P.fp;
            for (let k = 0; k <= 256; k++) {
                const q = k + sh;
                let a = 0, b = 0;
                if (q <= 256 && mg_[q] >= th) {
                    a = re[q];
                    b = im[q];
                    if (pr > 0) {
                        const n = (2047.5 + (Math.random() - .5) * 4095 * pr) | 0, cs = RTc[n], sn = RTs[n], t = a * cs - b * sn;
                        b = a * sn + b * cs;
                        a = t;
                    }
                }
                tr_[k] = a;
                ti_[k] = b;
            }
            for (let k = 0; k <= 256; k++) {
                re[k] = tr_[k];
                im[k] = ti_[k];
                if (k > 0 && k < 256) {
                    re[512 - k] = tr_[k];
                    im[512 - k] = -ti_[k];
                }
            }
            im[0] = 0;
            im[256] = 0;
            fft(im, re);
            for (let i = 0; i < 512; i++)
                fo[(c - 511 + i) & 511] += re[i] * fw[i] / 768;
        }
        c++;
        const y = dry * (1 - P.fx) + wet * P.fx;
        return isFinite(y) ? y : 0;
    };
};
const mkSu2 = () => {
    let w0 = 1, x0 = 0, y1 = 0, z0 = 0;
    return x => {
        const th = P.ua + P.ub * x, ch = Math.cos(th / 2), sh = Math.sin(th / 2), z = Math.sqrt(Math.max(.02, 1 - P.uax * P.uax - P.uay * P.uay)) + .5 * cv, nn = Math.sqrt(P.uax * P.uax + P.uay * P.uay + z * z) || 1, rx = P.uax / nn * sh, ry = P.uay / nn * sh, rz = z / nn * sh;
        const w = w0 * ch - x0 * rx - y1 * ry - z0 * rz, i = w0 * rx + x0 * ch + y1 * rz - z0 * ry, j = w0 * ry - x0 * rz + y1 * ch + z0 * rx, k = w0 * rz + x0 * ry - y1 * rx + z0 * ch, m = 1 / Math.sqrt(w * w + i * i + j * j + k * k);
        if (!isFinite(m)) {
            w0 = 1;
            x0 = y1 = z0 = 0;
            return x;
        }
        w0 = w * m;
        x0 = i * m;
        y1 = j * m;
        z0 = k * m;
        return x * (1 - P.uq) + (2 * (y1 * z0 + w0 * x0) + 2 * (x0 * z0 + w0 * y1) + 2 * (x0 * y1 + w0 * z0)) * .55 * P.uq;
    };
};
let iacc = 0, SEQ = 0, dk = 1, SEQ2 = 0, SEQ3 = 0, AG = 1;
const PAT2 = new Array(16).fill(0), PAT3 = new Array(16).fill(1);
const PAT = new Array(16).fill(0), XF = [], XS = [], XSP = [], XSU = [], SV_ = new Float64Array(11);
function mkBank2(seed) {
    const SM = new Float64Array(24), SY = new Float64Array(8), SC = new Float64Array(8);
    let scF = -1, scE = 0, shT = 0, shV = 0, gAcc = 0, gi = 0, vph = 0, cnt = 0, dac = 0, kI = 0, kN = 100;
    const gp = Array.from({ length: 24 }, () => ({ p: 0, f: 0, e: 0, d: 0 })), vz = [[0, 0], [0, 0], [0, 0]], sph = [0, .14, .29, .43, .57, .71, .86].map(v => (v + seed) % 1), mph = new Float64Array(6), mamp = new Float64Array(6), ks = new Float32Array(2048), MR = [1, 2.756, 5.404, 8.933, 13.344, 18.64], MA = [1, .7, .52, .38, .28, .2], DT = [-.012, -.008, -.004, 0, .004, .008, .012];
    return (wn, S, c) => {
        let a = 0;
        if (P.cu > 0)
            a += P.cu * Math.max(-1, Math.min(1, Math.tan(Math.PI * (Math.random() - .5)) * .14));
        if (P.sh > 0) {
            shT += P.shr / S;
            if (shT >= 1) {
                shT -= Math.floor(shT);
                shV = Math.random() * 2 - 1;
            }
            a += P.sh * shV;
        }
        if (P.gr > 0) {
            gAcc += P.gdn / S;
            while (gAcc >= 1) {
                gAcc -= 1;
                const g = gp[gi];
                gi = (gi + 1) % 24;
                g.p = 0;
                g.f = Math.min(.45, P.gpt * Math.pow(2, (Math.random() - .5) * 3) / S);
                g.e = 1;
                g.d = 1 / (S * (.004 + Math.random() * .03));
            }
            let sm = 0;
            for (let i = 0; i < 24; i++) {
                const g = gp[i];
                if (g.e > 0) {
                    sm += Math.sin(6.2831853 * g.p) * g.e * g.e;
                    g.p += g.f;
                    g.e -= g.d;
                }
            }
            a += P.gr * sm * .45;
        }
        if (P.vo > 0) {
            vph += P.vpt * (1 + .02 * (Math.random() - .5)) / S;
            let ex = .15 * wn;
            if (vph >= 1) {
                vph -= 1;
                ex += 1.2;
            }
            const q = 1 / P.vq, F0 = [700, 1220, 2600], G = [1, .7, .4];
            let o = 0;
            for (let i = 0; i < 3; i++) {
                const f = Math.min(S * .2, F0[i] * P.vfs * (1 + .35 * c)), Ff = 2 * Math.sin(Math.PI * f / S), z = vz[i], lo = z[0] + Ff * z[1], hi = ex - lo - q * z[1], bd = z[1] + Ff * hi;
                z[0] = lo;
                z[1] = bd;
                o += bd * G[i] * q;
            }
            a += P.vo * Math.max(-1.5, Math.min(1.5, o * 20));
        }
        if (P.su > 0) {
            const f = P.sfr / S;
            let sm = 0;
            for (let i = 0; i < 7; i++) {
                sph[i] += f * (1 + P.sdt * DT[i] * 8);
                sph[i] -= Math.floor(sph[i]);
                sm += 2 * sph[i] - 1;
            }
            a += P.su * sm / 5;
        }
        if (P.dvl > 0) {
            dac += P.dfr / S;
            while (dac >= 1) {
                dac -= 1;
                cnt = (cnt + 1) & 4095;
            }
            const k = Math.round(P.dbk);
            let sm = 0, wg = 1, tw_ = 0;
            for (let i = 0; i < k; i++) {
                sm += (((cnt >> i) & 1) ? 1 : -1) * wg;
                tw_ += wg;
                wg *= .72;
            }
            a += P.dvl * sm / tw_;
        }
        if (P.ml > 0) {
            if (Math.random() < P.mrt / S) {
                for (let i = 0; i < 6; i++) {
                    mamp[i] = MA[i] * (.6 + Math.random() * .4);
                    mph[i] = Math.random();
                }
            }
            const base = Math.max(20, P.mdc * .001 * S);
            let sm = 0;
            for (let i = 0; i < 6; i++) {
                if (mamp[i] > 1e-4) {
                    sm += Math.sin(6.2831853 * mph[i]) * mamp[i];
                    mph[i] = (mph[i] + Math.min(.45, P.mfr * MR[i] / S)) % 1;
                    mamp[i] *= Math.exp(-(1 + i * .45) / base);
                }
            }
            a += P.ml * sm * .45;
        }
        if (P.kl > 0) {
            const N = Math.max(8, Math.min(2047, Math.round(S / P.kfr)));
            if (Math.random() < P.krt / S) {
                for (let i = 0; i < N; i++)
                    ks[i] = Math.random() * 2 - 1;
                kI = 0;
                kN = N;
            }
            if (kN > N)
                kN = N;
            const nx = (kI + 1) % kN, out = ks[kI];
            ks[kI] = (out + ks[nx]) * .5 * P.kdp;
            kI = nx;
            a += P.kl * out * 1.6;
        }
        if (P.sc > 0) {
            if (P.scf !== scF) {
                scF = P.scf;
                for (let i = 0; i < 8; i++) {
                    const f = Math.min(.45 * S, scF * (Math.pow(i + 1, 1.7) + .13 * Math.sin(i * 7.1 + seed * 9))), w = 2 * Math.PI * f / S, r = Math.exp(-Math.PI * (10 + 8 * i) / S);
                    SM[i] = 2 * r * Math.cos(w);
                    SM[i + 8] = r * r;
                    SM[i + 16] = Math.sin(w);
                }
            }
            let ex = 0;
            if (Math.random() < P.scd * (1 + .9 * c) / S) {
                ex = (Math.random() < .5 ? -1 : 1) * Math.pow(Math.random(), 2.5) * 3;
                scE = 1;
            }
            scE *= .9995;
            ex += (Math.random() * 2 - 1) * .06 * scE;
            let o = 0;
            for (let i = 0; i < 8; i++) {
                const y = SM[i] * SY[i] - SM[i + 8] * SC[i] + ex * SM[i + 16] * (1 - i * .08);
                SC[i] = SY[i];
                SY[i] = y;
                o += y;
            }
            a += P.sc * o * .35;
        }
        return a;
    };
}
