// quantum DSP: the floor’s band EQ, the entangled spin pair, the drawn loops’ voices
const NQF = 26, QG = new Float32Array(24).fill(1), QGv = new Float64Array(24).fill(1), QSV = new Float64Array(NQF * 4), QCO = new Float64Array(NQF * 4);
let QON = 1, QD = 0, QAG = 1, QCS = 0, QAI = 0, QAO = 0, QPI = 0, QPO = 0;
function qeqCoef(S) {
    QCS = S;
    for (let k = 0; k < NQF; k++) {
        const f = k < 24 ? 60 * Math.pow(150, (k + .5) / 24) : k == 24 ? 55 : 9500, q = k < 24 ? 4 : .7071, g = Math.tan(Math.PI * Math.min(f, S * .45) / S), kk = 1 / q, a1 = 1 / (1 + g * (g + kk));
        QCO[4 * k] = a1;
        QCO[4 * k + 1] = g * a1;
        QCO[4 * k + 2] = g * g * a1;
        QCO[4 * k + 3] = kk;
    }
}
function qeq(x, o) {
    let s = 0;
    for (let k = 0; k < NQF; k++) {
        const c = 4 * k, i = o + 2 * k, z1 = QSV[i], z2 = QSV[i + 1], v3 = x - z2, v1 = QCO[c] * z1 + QCO[c + 1] * v3, v2 = z2 + QCO[c + 1] * z1 + QCO[c + 2] * v3;
        QSV[i] = 2 * v1 - z1;
        QSV[i + 1] = 2 * v2 - z2;
        s += k < 24 ? QGv[k] * QCO[c + 3] * v1 : k == 24 ? -QGv[0] * v2 : -QGv[23] * (x - QCO[c + 3] * v1 - v2);
    }
    if (o === 0) {
        QAI += x * x;
        QAO += s * s;
    }
    return x + QD * (s * QAG - x);
}
function qBlk(S, a) {
    if (QCS !== S)
        qeqCoef(S);
    const t = QON ? P.qd : 0;
    QD += (t - QD) * a;
    if (QD < 1e-4 && !t) {
        QD = 0;
        QAI = QAO = 0;
        return;
    }
    for (let k = 0; k < 24; k++)
        QGv[k] += (QG[k] - QGv[k]) * a;
    QPI += (QAI - QPI) * .08;
    QPO += (QAO - QPO) * .08;
    QAI = QAO = 0;
    QAG += (Math.min(4, Math.max(.1, Math.sqrt((QPI + 1e-12) / (QPO + 1e-12)))) - QAG) * .05;
    for (let i = 0; i < NQF * 4; i++)
        if (Math.abs(QSV[i]) < 1e-25)
            QSV[i] = 0;
}
const BE = new Float64Array([0, 0, Math.SQRT1_2, 0, -Math.SQRT1_2, 0, 0, 0]), BEB = new Float64Array([.25, .25]), BRV = new Float64Array(3), BPA = [0, 2, 1, 3], BPB = [0, 1, 2, 3], ROTY = new Float64Array([0, 1, 0]), ROTYT = new Float64Array([0, 1, 0]), BTB = new Float32Array(3072);
let BEON = 0, BEv = 0, BEP = 40, BTH = 1.0472, BTHT = 1.0472, BLA = 1, BCS = 0, BCN = 0, BTW = 0, BAV = 0, BXL = 0, BXR = 0, BXC = 0;
function bApply(q, ar, ai, br, bi, cr, ci, dr, di) {
    const p = q ? BPB : BPA;
    for (let k = 0; k < 4; k += 2) {
        const u = 2 * p[k], v = 2 * p[k + 1], ur = BE[u], ui = BE[u + 1], vr = BE[v], vi = BE[v + 1];
        BE[u] = ar * ur - ai * ui + br * vr - bi * vi;
        BE[u + 1] = ar * ui + ai * ur + br * vi + bi * vr;
        BE[v] = cr * ur - ci * ui + dr * vr - di * vi;
        BE[v + 1] = cr * ui + ci * ur + dr * vi + di * vr;
    }
}
function bRed(q) {
    const p = q ? BPB : BPA;
    let a = 0, b = 0, xr = 0, xi = 0;
    for (let k = 0; k < 4; k += 2) {
        const u = 2 * p[k], v = 2 * p[k + 1];
        a += BE[u] * BE[u] + BE[u + 1] * BE[u + 1];
        b += BE[v] * BE[v] + BE[v + 1] * BE[v + 1];
        xr += BE[u] * BE[v] + BE[u + 1] * BE[v + 1];
        xi += BE[u + 1] * BE[v] - BE[u] * BE[v + 1];
    }
    BRV[0] = 2 * xr;
    BRV[1] = -2 * xi;
    BRV[2] = a - b;
}
function bNorm() {
    let s = 0;
    for (let i = 0; i < 8; i++)
        s += BE[i] * BE[i];
    if (!(s > 1e-30)) {
        BE.fill(0);
        BE[2] = Math.SQRT1_2;
        BE[4] = -Math.SQRT1_2;
        return;
    }
    s = 1 / Math.sqrt(s);
    for (let i = 0; i < 8; i++)
        BE[i] *= s;
}
function bMeas(q, n0, n1, n2, ep) {
    bRed(q);
    const sn = n0 * BRV[0] + n1 * BRV[1] + n2 * BRV[2], o = Math.random() < .5 * (1 + ep * sn) ? 1 : -1, cp = Math.sqrt((1 + o * ep) / 2), cm = Math.sqrt((1 - o * ep) / 2), al = (cp + cm) / 2, be = (cp - cm) / 2;
    bApply(q, al + be * n2, 0, be * n0, -be * n1, be * n0, be * n1, al - be * n2, 0);
    bNorm();
    return o;
}
function bPair(Z, S, isL, fL, ph, ep, ptf) {
    const r0 = ROTON ? ROT[0] : 1, r1 = ROTON ? ROT[1] : 0, r2 = ROTON ? ROT[2] : 0;
    let n0 = r0, n1 = r1, n2 = r2;
    if (isL) {
        BEB[0] = .25 + Z.sa;
        const c = Math.cos(ph / 2), s = Math.sin(ph / 2);
        for (let q = 0; q < 2; q++) {
            const bx = Math.sin(BEB[q]), bz = Math.cos(BEB[q]);
            bApply(q, c, -s * bz, 0, -s * bx, 0, -s * bx, c, s * bz);
        }
        const cr = (BE[2] - BE[4]) * Math.SQRT1_2, ci = (BE[3] - BE[5]) * Math.SQRT1_2, cm = Math.hypot(cr, ci), er = cm > 1e-9 ? cr / cm : 1, ei = cm > 1e-9 ? ci / cm : 0, h = Math.min(.5, BEP / S), hs2 = h * Math.SQRT1_2;
        for (let i = 0; i < 8; i++)
            BE[i] *= 1 - h;
        BE[2] += hs2 * er;
        BE[3] += hs2 * ei;
        BE[4] -= hs2 * er;
        BE[5] -= hs2 * ei;
        bNorm();
    }
    else {
        BEB[1] = .25 + Z.sa;
        const c = Math.cos(BTH), s = Math.sin(BTH), y0 = ROTON ? ROTY[0] : 0, y1 = ROTON ? ROTY[1] : 1, y2 = ROTON ? ROTY[2] : 0;
        n0 = c * r0 + s * y0;
        n1 = c * r1 + s * y1;
        n2 = c * r2 + s * y2;
    }
    const q = isL ? 0 : 1;
    Z.cph += P.cr / S;
    if (Z.cph >= 1) {
        Z.cph -= Math.floor(Z.cph);
        if (isL && Math.random() < ep * ep) {
            BE.fill(0);
            BE[2] = Math.SQRT1_2;
            BE[4] = -Math.SQRT1_2;
        }
        const o = bMeas(q, n0, n1, n2, ep);
        Z.so = o;
        if (isL) {
            BLA = o;
            if (o > 0)
                Z.np++;
            else
                Z.nm++;
        }
        else {
            BCS += o * BLA;
            BCN++;
        }
    }
    bRed(q);
    const m = n0 * BRV[0] + n1 * BRV[1] + n2 * BRV[2];
    if (isL && ++Z.lc >= Math.max(1, Math.round(S / (fL * 48)))) {
        Z.lc = 0;
        ptf(BRV[0], BRV[1], BRV[2]);
        bRed(1);
        const w = 3 * BTW;
        BTB[w] = BRV[0];
        BTB[w + 1] = BRV[1];
        BTB[w + 2] = BRV[2];
        BTW = (BTW + 1) & 1023;
    }
    Z.pv = m;
    Z.cv = cl(m * (1 - ep) + Z.so * ep);
    if (isL)
        BAV = Z.cv;
    else {
        BXL += BAV * BAV;
        BXR += Z.cv * Z.cv;
        BXC += BAV * Z.cv;
    }
    return Z.cv;
}
const CVW = new Float32Array(384), CVF = new Float64Array(3), CVA = new Float64Array(3), CVAv = new Float64Array(3), CVP = new Float64Array(3);
let CVL = 0, CVR = 0;
function cvox(S) {
    let l = 0, r = 0;
    for (let i = 0; i < 3; i++) {
        const t = CVA[i];
        CVAv[i] += (t - CVAv[i]) * (t > CVAv[i] ? .004 : .0015);
        const a = CVAv[i];
        if (a < 1e-5) {
            CVAv[i] = 0;
            continue;
        }
        CVP[i] += Math.min(.45, CVF[i] / S);
        CVP[i] -= Math.floor(CVP[i]);
        const u = CVP[i] * 64, j = u | 0, f = u - j, j2 = (j + 1) & 63, o = i * 128;
        l += a * (CVW[o + j] + (CVW[o + j2] - CVW[o + j]) * f);
        r += a * (CVW[o + 64 + j] + (CVW[o + 64 + j2] - CVW[o + 64 + j]) * f);
    }
    CVL = l;
    CVR = r;
}
