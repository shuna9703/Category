// the Schrödinger solver of the quantum floor
// ---- the quantum floor: one particle on the frequency axis (the log axis the finger plays, 60 Hz to 9 kHz).
// iψ' = −ψ'' + Vψ in the box [0, 1], split-step Fourier on the odd extension to [0, 2), so the walls are exact and the
// box energies are exactly (nπ)²: every packet comes back whole at T = 2/π and as q copies at the rational times pT/q.
// Fingers are tweezers (wells, with cooling while held); placed sounds are shallow wells; a tap measures the position.
const QN = 256, QM = 512, QRE = new Float64Array(QM), QIM = new Float64Array(QM), QV = new Float64Array(QN + 1), QPC = new Float64Array(QN + 1), QPS = new Float64Array(QN + 1), QPA = new Float64Array(QN + 1), QKC = new Float64Array(QN + 1), QKS = new Float64Array(QN + 1), QKA = new Float64Array(QN + 1), QDEN = new Float32Array(QN + 1), QPH = new Float32Array(QN + 1), QBR = new Uint16Array(QM), QGD = new Float64Array(QN + 1), QDA = new Float64Array(6), QDB = new Float64Array(6), QTC = new Float64Array(QM / 2), QTS = new Float64Array(QM / 2), QS = { t: 0, tf: 0, g: 0, gT: 0, dt: 0, gk: -1, ek: 0, amp: 1, TR: 2 / Math.PI, rate: .034, free: 1, meas: [], last: 0 };
(function () {
    for (let i = 0; i < QM; i++) {
        let r = 0, v = i;
        for (let b = 0; b < 9; b++) {
            r = (r << 1) | (v & 1);
            v >>= 1;
        }
        QBR[i] = r;
    }
    for (let i = 0; i < QM / 2; i++) {
        QTC[i] = Math.cos(TAU * i / QM);
        QTS[i] = -Math.sin(TAU * i / QM);
    }
})();
function qfft(re, im, inv) {
    const n = QM;
    for (let i = 0; i < n; i++) {
        const j = QBR[i];
        if (j > i) {
            let t = re[i];
            re[i] = re[j];
            re[j] = t;
            t = im[i];
            im[i] = im[j];
            im[j] = t;
        }
    }
    for (let s = 2; s <= n; s <<= 1) {
        const h = s >> 1, st = n / s;
        for (let i = 0; i < n; i += s) {
            for (let k = 0; k < h; k++) {
                const c = QTC[k * st], w = inv ? -QTS[k * st] : QTS[k * st], a = i + k, b = a + h, xr = re[b] * c - im[b] * w, xi = re[b] * w + im[b] * c;
                re[b] = re[a] - xr;
                im[b] = im[a] - xi;
                re[a] += xr;
                im[a] += xi;
            }
        }
    }
    if (inv) {
        const k = 1 / n;
        for (let i = 0; i < n; i++) {
            re[i] *= k;
            im[i] *= k;
        }
    }
}
// keep ψ exactly odd about both walls
function qOdd() {
    QRE[0] = QIM[0] = QRE[QN] = QIM[QN] = 0;
    for (let j = 1; j < QN; j++) {
        QRE[QM - j] = -QRE[j];
        QIM[QM - j] = -QIM[j];
    }
}
function qNorm() {
    let s = 0;
    for (let j = 1; j < QN; j++)
        s += QRE[j] * QRE[j] + QIM[j] * QIM[j];
    s /= QN;
    if (!(s > 1e-30)) {
        qPacket(.5, .05, 0);
        return;
    }
    const k = 1 / Math.sqrt(s);
    for (let i = 0; i < QM; i++) {
        QRE[i] *= k;
        QIM[i] *= k;
    }
}
// a Gaussian packet at x0 of width w, moving with wavenumber k0
function qPacket(x0, w, k0) {
    for (let j = 0; j <= QN; j++) {
        const x = j / QN, e = Math.exp(-(x - x0) * (x - x0) / (4 * w * w));
        QRE[j] = e * Math.cos(k0 * x);
        QIM[j] = e * Math.sin(k0 * x);
    }
    qOdd();
    qNorm();
    QS.tf = 0;
    QS.free = 1;
}
// one substep: V/2, T, V/2 with complex time (1 − iγ)·dt: γ > 0 cools toward the ground state of the wells
function qCoef(dt, g) {
    const ek = dt + '|' + g;
    if (ek === QS.ek)
        return;
    QS.ek = ek;
    for (let j = 0; j <= QN; j++) {
        const E = (Math.PI * j) * (Math.PI * j), a = E * dt;
        QKC[j] = Math.cos(a);
        QKS[j] = -Math.sin(a);
        QKA[j] = Math.exp(-g * Math.min(a, 60));
    }
}
function qPot(dt, g) {
    for (let j = 0; j <= QN; j++) {
        const a = QV[j] * dt * .5;
        QPC[j] = Math.cos(a);
        QPS[j] = -Math.sin(a);
        QPA[j] = Math.exp(-g * Math.max(-30, Math.min(30, a)));
    }
}
function qHalfV() {
    for (let i = 0; i < QM; i++) {
        const j = i <= QN ? i : QM - i, c = QPC[j], s = QPS[j], a = QPA[j], r = QRE[i], m = QIM[i];
        QRE[i] = a * (r * c - m * s);
        QIM[i] = a * (r * s + m * c);
    }
}
function qStepT() {
    qfft(QRE, QIM, 0);
    for (let i = 0; i < QM; i++) {
        const j = i <= QN ? i : QM - i, c = QKC[j], s = QKS[j], a = QKA[j], r = QRE[i], m = QIM[i];
        QRE[i] = a * (r * c - m * s);
        QIM[i] = a * (r * s + m * c);
    }
    qfft(QRE, QIM, 1);
}
function qEvolve(T, nsub) {
    const dt = T / nsub, g = QS.g;
    qCoef(dt, g);
    qPot(dt, g);
    for (let s = 0; s < nsub; s++) {
        qHalfV();
        qStepT();
        qHalfV();
    }
    qOdd();
    qNorm();
}
// the density and phase on the box (for drawing, the bands and the measurement)
function qDensity() {
    let m = 0;
    for (let j = 0; j <= QN; j++) {
        const r = QRE[j], i = QIM[j], d = r * r + i * i;
        QDEN[j] = d;
        QPH[j] = Math.atan2(i, r);
        if (d > m)
            m = d;
    }
    return m;
}
// position measurement with a Gaussian detector g(x) centred at x0: found with probability ∫g|ψ|²,
// then ψ → √g ψ (the particle is here) or √(1−g) ψ (it was not: a hole is cut where we looked)
function qMeasure(x0, w, rnd) {
    let P = 0;
    const G = QGD;
    for (let j = 1; j < QN; j++) {
        const x = j / QN, u = (x - x0) / w;
        G[j] = Math.exp(-.5 * u * u);
        P += G[j] * (QRE[j] * QRE[j] + QIM[j] * QIM[j]);
    }
    P /= QN;
    P = Math.min(1, Math.max(0, P));
    const hit = rnd < P;
    for (let j = 1; j < QN; j++) {
        const k = hit ? Math.sqrt(G[j]) : Math.sqrt(Math.max(0, 1 - G[j]));
        QRE[j] *= k;
        QIM[j] *= k;
    }
    qOdd();
    qNorm();
    QS.tf = 0;
    return { P, hit };
}
// a momentum kick e^{iκx}
function qKick(k0) {
    for (let j = 1; j < QN; j++) {
        const a = k0 * j / QN, c = Math.cos(a), s = Math.sin(a), r = QRE[j], m = QIM[j];
        QRE[j] = r * c - m * s;
        QIM[j] = r * s + m * c;
    }
    qOdd();
    QS.tf = 0;
}
// decoherence: a random smooth phase field (the environment learns a little about where the particle is)
function qDeco(e, rnd) {
    const K = 6, a = QDA, b = QDB;
    let ph = 0;
    for (let k = 0; k < K; k++) {
        a[k] = (rnd() - .5) * e;
        b[k] = rnd() * TAU;
    }
    for (let j = 1; j < QN; j++) {
        const x = j / QN;
        ph = 0;
        for (let k = 0; k < K; k++)
            ph += a[k] * Math.sin((k + 3) * 7.3 * x + b[k]);
        const c = Math.cos(ph), s = Math.sin(ph), r = QRE[j], m = QIM[j];
        QRE[j] = r * c - m * s;
        QIM[j] = r * s + m * c;
    }
    qOdd();
    QS.tf = 0;
}
