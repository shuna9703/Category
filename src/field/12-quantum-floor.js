// the floor seen and played; the Bloch sphere
// ---- the floor seen and played
// fingers on the land are tweezers: a Gaussian well under each finger (higher on the screen = narrower and deeper), with cooling
// while it is held, so the particle falls in; placed sounds are shallow wells it tunnels between. Its density, summed over 24 bands
// of the same axis, sets the EQ the engine applies (QG). The density's history climbs inside the great arch, a quantum carpet.
const QX = new Float32Array(QN + 1), QHH = new Float32Array(QN + 1), QPB = new Uint8Array(QN + 1), QACC = new Float32Array(QN + 1), QNR = 200, QCV = document.createElement('canvas'), QMK = [], QFR = [[1 / 4, 1, 4], [1 / 3, 1, 3], [1 / 2, 1, 2], [2 / 3, 2, 3], [3 / 4, 3, 4], [1, 1, 1]];
QCV.width = QN;
QCV.height = QNR;
const QCX = QCV.getContext('2d'), QROW = QCX.createImageData(QN, 1), QRGB = new Float32Array(QN * 3);
let qHead = 0, qRows = 0, qRowT = 0, qAccT = 0, qRgbH = 1e9, qVis = 1, qPrev = 0;
QS.rate = QS.TR / 16;
FIG.sp = .5;
qPacket(.3, .032, 24);
function hsl3(h, s, l, o, j) {
    h = ((h % 360) + 360) % 360 / 360;
    const q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q, f = t => {
        t = (t % 1 + 1) % 1;
        return t < 1 / 6 ? p + (q - p) * 6 * t : t < .5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p;
    };
    o[j] = f(h + 1 / 3) * 255;
    o[j + 1] = f(h) * 255;
    o[j + 2] = f(h - 1 / 3) * 255;
}
function qWell(x0, D, w) {
    const k = -.5 / (w * w), j0 = Math.max(1, Math.floor((x0 - 4 * w) * QN)), j1 = Math.min(QN - 1, Math.ceil((x0 + 4 * w) * QN));
    for (let j = j0; j <= j1; j++) {
        const d = j / QN - x0;
        QV[j] -= D * Math.exp(k * d * d);
    }
}
function qUpdate(dt, now, fs) {
    const H = LHq();
    let nf = 0, I = 0;
    QV.fill(0);
    for (const f of fs) {
        if (f.mode !== 'play' || nf >= 6)
            continue;
        const u = clamp((VG - f.y) / H, 0, 1);
        qWell(clamp(f.x / VW, 0, 1), 1200 + 3800 * u, .11 - .08 * u);
        nf++;
        I = Math.max(I, f.I);
    }
    for (const p of PINS) {
        const u = clamp((VG - p.y * VH) / H, 0, 1);
        qWell(p.x, (1200 + 3800 * u) * .25, (.11 - .08 * u) * .8);
    }
    QS.g += ((nf ? .11 * (1 - .55 * I) : 0) - QS.g) * (1 - Math.exp(-dt / .06));
    if (QS.g < 1e-4)
        QS.g = 0;
    if (gs.W > .03 && QON)
        qDeco(gs.W * 1.1 * Math.sqrt(dt * 60), Math.random);
    const T = dt * QS.rate;
    qEvolve(T, Math.min(12, Math.max(2, Math.ceil(dt / .0042))));
    // in the empty box a prepared packet returns whole at T and as copies of itself at the rational times pT/q: mark those moments
    const fr = !nf && !PINS.length && gs.W < .03;
    if (fr && QS.free) {
        const a = QS.tf / QS.TR;
        QS.tf += T;
        const b = QS.tf / QS.TR;
        for (const [f, pp, qq] of QFR) {
            const m = Math.floor(b - f + 1e-9);
            if (m >= 0 && f + m > a && f + m <= b) {
                QMK.push({ c: qRows, p: pp, q: qq });
                if (QMK.length > 8)
                    QMK.shift();
            }
        }
    }
    else
        QS.tf = 0;
    QS.free = fr;
    // density, phase relative to the density-weighted mean phase (the global phase is not observable), and the 24 band weights
    qDensity();
    let sr = 0, si = 0;
    for (let j = 1; j < QN; j++) {
        const d = QDEN[j];
        sr += QRE[j] * d;
        si += QIM[j] * d;
    }
    const p0 = Math.atan2(si, sr);
    for (let j = 0; j <= QN; j++) {
        let a = QPH[j] - p0;
        a -= TAU * Math.round(a / TAU);
        QPB[j] = Math.min(11, ((a + Math.PI) / TAU * 12) | 0);
    }
    for (let k = 0; k < 24; k++)
        QG[k] = 0;
    for (let j = 1; j < QN; j++)
        QG[Math.min(23, (j * 24 / QN) | 0)] += QDEN[j];
    for (let k = 0; k < 24; k++)
        QG[k] *= 24 / QN;
    for (let j = 0; j <= QN; j++)
        QACC[j] += QDEN[j] * dt;
    qAccT += dt;
    qRowT += dt;
    if (qRowT >= .02) {
        let n = Math.min(4, Math.floor(qRowT / .02));
        qRowT -= n * .02;
        const k = 1 / qAccT;
        for (let j = 0; j <= QN; j++)
            QACC[j] *= k;
        while (n-- > 0)
            qRow(PALS[PI].h + dynS);
        QACC.fill(0);
        qAccT = 0;
    }
    qVis += ((QON ? 1 : 0) - qVis) * (1 - Math.exp(-dt / .25));
    qPrev = now;
}
function qTick(now) {
    const dt = Math.min(.05, Math.max(.001, (now - (qPrev || now)) / 1000));
    qUpdate(dt, now, []);
}
function qRow(h0) {
    if (Math.abs(h0 - qRgbH) > 2) {
        qRgbH = h0;
        for (let j = 0; j < QN; j++)
            hsl3(h0 + j / QN * 170, .95, .6, QRGB, 3 * j);
    }
    const d = QROW.data;
    for (let j = 0; j < QN; j++) {
        const v = Math.pow(1 - Math.exp(-QACC[j] / 2.5), 1.8), o = 4 * j, c = 3 * j;
        d[o] = QRGB[c] * v;
        d[o + 1] = QRGB[c + 1] * v;
        d[o + 2] = QRGB[c + 2] * v;
        d[o + 3] = 255;
    }
    QCX.putImageData(QROW, 0, qHead);
    qHead = (qHead + 1) % QNR;
    qRows++;
}
// a tap measures the position; a flick gives the particle momentum
function qTap(x, y) {
    if (!QON)
        return;
    const r = qMeasure(clamp(x / VW, 0, 1), .045, Math.random());
    QS.meas.push({ x, P: r.P, hit: r.hit, t: performance.now() });
    if (QS.meas.length > 4)
        QS.meas.shift();
    seen('measure');
}
function qFlick(f) {
    if (QON)
        qKick(clamp(f.vx / VW, -3, 3) * 14);
}
const qArch = () => VW < VH * 1.05 ? VG - YH - 4 : VG - GA.cy;
function qCarpet(lv) {
    if (qVis < .01 || !qRows)
        return;
    const g = G, W = VW, G0 = VG, ry = qArch();
    if (ry < 24)
        return;
    g.save();
    g.beginPath();
    g.moveTo(0, G0);
    g.ellipse(W / 2, G0, W / 2, ry, 0, Math.PI, TAU, false);
    g.closePath();
    g.clip();
    // where the great arch rises behind the disc, the figure keeps its own dark ground
    if (VW >= VH * 1.05) {
        g.beginPath();
        g.rect(0, 0, W, VH);
        g.arc(GA.cx, GA.cy, GA.Ro, 0, TAU);
        g.clip('evenodd');
    }
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = .5 * qVis * (.8 + .2 * lv);
    const rh = ry / QNR, top = G0 - ry, a = QNR - qHead;
    if (a > 0)
        g.drawImage(QCV, 0, qHead, QN, a, 0, top, W, a * rh + .5);
    if (qHead > 0)
        g.drawImage(QCV, 0, 0, QN, qHead, 0, top + a * rh, W, qHead * rh);
    g.restore();
}
function qFloor(lv, now) {
    if (qVis < .01)
        return;
    const g = G, W = VW, G0 = VG, Hm = clamp((G0 - YH) * .26, 28, 80), h0 = PALS[PI].h + dynS;
    for (let j = 0; j <= QN; j++) {
        QX[j] = phi(j / QN) * W;
        QHH[j] = Hm * (1 - Math.exp(-QDEN[j] / 2.6));
    }
    g.globalCompositeOperation = 'lighter';
    // the density, as light rising from the ground; hue is the phase (a standing state keeps the palette's own hue)
    for (let b = 0; b < 12; b++) {
        g.beginPath();
        let any = 0;
        for (let j = 1; j < QN; j++) {
            if (QPB[j] !== b)
                continue;
            const h = QHH[j];
            if (h < .8)
                continue;
            const x0 = (QX[j - 1] + QX[j]) / 2, x1 = (QX[j] + QX[j + 1]) / 2;
            g.rect(x0, G0 - h, x1 - x0 + .6, h);
            any = 1;
        }
        if (any) {
            const gr = g.createLinearGradient(0, G0, 0, G0 - Hm), hu = h0 + (b - 6) * 30;
            gr.addColorStop(0, hs(hu, 95, 64, .9));
            gr.addColorStop(.55, hs(hu, 95, 60, .32));
            gr.addColorStop(1, hs(hu, 95, 58, 0));
            g.fillStyle = gr;
            g.globalAlpha = qVis * (.5 + .35 * lv);
            g.fill();
        }
    }
    g.beginPath();
    for (let j = 0; j <= QN; j++) {
        const y = G0 - QHH[j];
        j ? g.lineTo(QX[j], y) : g.moveTo(QX[j], y);
    }
    g.strokeStyle = '#f4f2fa';
    g.globalAlpha = .6 * qVis;
    g.lineWidth = 1.1;
    g.stroke();
    // measurements: a beam where the particle was found, an empty arc where it was not, and the Born probability
    for (let i = QS.meas.length - 1; i >= 0; i--) {
        const m = QS.meas[i], a = (now - m.t) / 1500;
        if (a >= 1 || a < 0) {
            if (a >= 1)
                QS.meas.splice(i, 1);
            continue;
        }
        const X = m.x, e = 1 - a;
        g.globalCompositeOperation = 'lighter';
        if (m.hit) {
            const Hb = Math.min(G0 - YH, Hm * 3.4), gr = g.createLinearGradient(0, G0, 0, G0 - Hb);
            gr.addColorStop(0, 'rgba(255,255,255,' + (.9 * e).toFixed(3) + ')');
            gr.addColorStop(1, 'rgba(255,255,255,0)');
            g.fillStyle = gr;
            g.globalAlpha = 1;
            const w = 2 + 12 * a;
            g.fillRect(X - w / 2, G0 - Hb, w, Hb);
        }
        else {
            g.globalAlpha = .75 * e;
            g.strokeStyle = '#ecebf3';
            g.setLineDash([2, 4]);
            g.lineWidth = 1.2;
            g.beginPath();
            g.arc(X, G0, 10 + 24 * a, Math.PI, TAU);
            g.stroke();
            g.setLineDash([]);
        }
        g.globalCompositeOperation = 'source-over';
        {
            const px = clamp(X, 22, W - 22), py = G0 - Hm - 22, R = 11;
            g.globalAlpha = .8 * e;
            g.fillStyle = 'rgba(3,2,8,.62)';
            g.beginPath();
            g.arc(px, py, R + 4, 0, TAU);
            g.fill();
            g.strokeStyle = '#ecebf3';
            g.lineWidth = 1;
            g.globalAlpha = .5 * e;
            g.beginPath();
            g.arc(px, py, R, 0, TAU);
            g.stroke();
            if (m.P > .004) {
                g.fillStyle = '#ecebf3';
                g.globalAlpha = (m.hit ? .95 : .55) * e;
                g.beginPath();
                g.moveTo(px, py);
                g.arc(px, py, R, -Math.PI / 2, -Math.PI / 2 + TAU * m.P);
                g.closePath();
                g.fill();
            }
            g.globalAlpha = e;
            g.beginPath();
            g.arc(px, py, 3.3, 0, TAU);
            if (m.hit) {
                g.fillStyle = '#fff';
                g.fill();
            }
            else {
                g.fillStyle = 'rgba(3,2,8,.95)';
                g.fill();
                g.strokeStyle = '#fff';
                g.lineWidth = 1.2;
                g.stroke();
            }
        }
    }
    // the rational times, rising with the carpet
    const ry = qArch(), rh = ry / QNR;
    g.globalCompositeOperation = 'source-over';
    for (let i = QMK.length - 1; i >= 0; i--) {
        const m = QMK[i], age = qRows - m.c;
        if (age >= QNR - 3) {
            QMK.splice(i, 1);
            continue;
        }
        const y = G0 - (age + .5) * rh, dy = (G0 - y) / ry, hx = W / 2 * Math.sqrt(Math.max(0, 1 - dy * dy));
        if (hx < 40)
            continue;
        g.globalAlpha = .28 * qVis;
        g.strokeStyle = '#ecebf3';
        g.lineWidth = 1;
        g.setLineDash([2, 5]);
        g.beginPath();
        const dd = y - GA.cy, ch = Math.abs(dd) < GA.Ro ? Math.sqrt(GA.Ro * GA.Ro - dd * dd) : -1;
        if (ch > 0) {
            g.moveTo(W / 2 - hx + 8, y);
            g.lineTo(Math.max(W / 2 - hx + 8, GA.cx - ch - 6), y);
            g.moveTo(Math.min(W / 2 + hx - 8, GA.cx + ch + 6), y);
            g.lineTo(W / 2 + hx - 8, y);
        }
        else {
            g.moveTo(W / 2 - hx + 8, y);
            g.lineTo(W / 2 + hx - 8, y);
        }
        g.stroke();
        g.setLineDash([]);
        for (let k = 0; k < m.q; k++) {
            const X = W / 2 + hx - 16 - (m.q - 1 - k) * 8;
            g.beginPath();
            g.arc(X, y - 6, 2.2, 0, TAU);
            if (k < m.p) {
                g.fillStyle = '#ecebf3';
                g.globalAlpha = .85 * qVis;
                g.fill();
            }
            else {
                g.strokeStyle = '#ecebf3';
                g.globalAlpha = .6 * qVis;
                g.lineWidth = 1;
                g.stroke();
            }
        }
    }
    g.globalAlpha = 1;
}
// the Bloch sphere of the spin kernel: wire circles turned with the figure, the field B, and the measuring axis n, which is
// always the screen's horizontal; |+⟩ and |−⟩ glow by how often each outcome has just come up
function qBloch(M, pr, sc, cx, cy, h0) {
    const g = G, Z_ = CL.s, P3 = (x, y, z) => pr(M[0] * x + M[1] * y + M[2] * z, M[3] * x + M[4] * y + M[5] * z, M[6] * x + M[7] * y + M[8] * z);
    g.globalCompositeOperation = 'source-over';
    g.strokeStyle = '#ecebf3';
    g.lineWidth = 1;
    g.globalAlpha = .2;
    g.beginPath();
    g.arc(cx, cy, sc, 0, TAU);
    g.stroke();
    const ring = f => {
        g.beginPath();
        for (let j = 0; j <= 64; j++) {
            const a = TAU * j / 64, p = f(Math.cos(a), Math.sin(a)), c = P3(p[0], p[1], p[2]);
            j ? g.lineTo(c[0], c[1]) : g.moveTo(c[0], c[1]);
        }
        g.stroke();
    };
    g.globalAlpha = .12;
    ring((c, s) => [c, s, 0]);
    ring((c, s) => [c, 0, s]);
    ring((c, s) => [0, c, s]);
    const ba = .25 + Z_.sa, bx = Math.sin(ba), bz = Math.cos(ba), o = P3(0, 0, 0), b = P3(bx * 1.16, 0, bz * 1.16), bc = hs(h0 + 95, 85, 74);
    g.globalAlpha = .6;
    g.strokeStyle = bc;
    g.lineWidth = 1.3;
    g.beginPath();
    g.moveTo(o[0], o[1]);
    g.lineTo(b[0], b[1]);
    g.stroke();
    {
        const an = Math.atan2(b[1] - o[1], b[0] - o[0]);
        g.fillStyle = bc;
        g.globalAlpha = .85;
        g.beginPath();
        g.moveTo(b[0], b[1]);
        g.lineTo(b[0] - 8 * Math.cos(an - .42), b[1] - 8 * Math.sin(an - .42));
        g.lineTo(b[0] - 8 * Math.cos(an + .42), b[1] - 8 * Math.sin(an + .42));
        g.closePath();
        g.fill();
    }
    const np = Z_.np, nm = Z_.nm;
    Z_.np = Z_.nm = 0;
    if (np + nm > 0)
        FIG.sp += (np / (np + nm) - FIG.sp) * .25;
    g.globalAlpha = .3;
    g.strokeStyle = '#ecebf3';
    g.setLineDash([3, 4]);
    g.beginPath();
    g.moveTo(cx - sc, cy);
    g.lineTo(cx + sc, cy);
    g.stroke();
    g.setLineDash([]);
    for (const s of [1, -1]) {
        const f = s > 0 ? FIG.sp : 1 - FIG.sp, X = cx + s * sc;
        g.globalAlpha = .4 + .6 * f;
        g.beginPath();
        g.arc(X, cy, 2.5 + 4 * f, 0, TAU);
        if (s > 0) {
            g.fillStyle = '#fff';
            g.fill();
        }
        else {
            g.fillStyle = 'rgba(3,2,8,.9)';
            g.fill();
            g.strokeStyle = '#fff';
            g.lineWidth = 1.4;
            g.stroke();
        }
    }
    if (bellOn())
        qPair(P3, sc, cx, cy, h0);
    else {
        const S_ = P3(Z_.sx, Z_.sy, Z_.sz);
        g.globalAlpha = .8;
        g.strokeStyle = '#fff';
        g.lineWidth = 1.4;
        g.beginPath();
        g.moveTo(o[0], o[1]);
        g.lineTo(S_[0], S_[1]);
        g.stroke();
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'lighter';
}
