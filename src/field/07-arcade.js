// the Farey arcade on the frequency axis
// ---- drawing
// ---- the land: the Farey tessellation of the hyperbolic plane, standing on the frequency axis.
// Every arch joins two neighbouring fractions p/q < r/s (qr − ps = 1); the arches never cross, and each ideal triangle
// (p/q, (p+r)/(q+s), r/s) nests two smaller ones. Each arch is lit by the energy of the band it spans, so the spectrum
// shows at every resolution at once: wide arches for broad bands, small ones for fine detail.
// A finger bends the boundary line around itself; the arches follow, and the tessellation stays a tessellation.
const NC = 128, SPC = new Float32Array(NC), SPP = new Float64Array(NC + 1), PH0 = new Float32Array(8), PHA = new Float32Array(8), PHW = new Float32Array(8);
let EM = new Float32Array(1), lnG2 = null, lnK2 = '', FRB = null, PHN = 0, SCI = null, SCSR = 0, EXA = new Float32Array(1), EXB = new Float32Array(1), EVE = new Float32Array(1), EXC = new Float32Array(1);
function fareyBuild(Qm) {
    const ea = [], eb = [], eq = [], ta = [], tc = [], tb = [], te = [], tp = [], lf = [];
    (function rec(p, q, r, s) {
        const i = ea.length;
        ea.push(p / q);
        eb.push(r / s);
        eq.push(Math.max(q, s));
        const m = q + s;
        if (m > Qm) {
            lf.push(i);
            return;
        }
        ta.push(p / q);
        tc.push((p + r) / m);
        tb.push(r / s);
        te.push(i);
        tp.push((p + r) & 1);
        rec(p, q, p + r, m);
        rec(p + r, m, r, s);
    })(0, 1, 1, 1);
    const n = ea.length, E = { n, Qm, a: Float32Array.from(ea), b: Float32Array.from(eb), q: Uint16Array.from(eq), j0: new Uint16Array(n), j1: new Uint16Array(n), e: new Float32Array(n),
        t: { n: ta.length, a: Float32Array.from(ta), c: Float32Array.from(tc), b: Float32Array.from(tb), e: Uint16Array.from(te), p: Uint8Array.from(tp) }, lf: Uint16Array.from(lf) };
    for (let i = 0; i < n; i++) {
        E.j0[i] = Math.min(NC - 1, Math.floor(E.a[i] * (NC - 1)));
        E.j1[i] = Math.max(E.j0[i], Math.min(NC - 1, Math.ceil(E.b[i] * (NC - 1))));
    }
    EXA = new Float32Array(n);
    EXB = new Float32Array(n);
    EVE = new Float32Array(n);
    EXC = new Float32Array(E.t.n);
    EM = new Float32Array(n);
    return E;
}
// the spectrum on the same log axis as the finger (60 Hz to 9 kHz), with prefix sums so any band's mean costs O(1)
function specCols(t, live) {
    if (live) {
        const s = ctx.sampleRate;
        if (!SCI || SCSR !== s) {
            SCI = new Int16Array(NC * 2);
            const bw = s / 1024;
            for (let j = 0; j < NC; j++) {
                const f0 = 60 * Math.pow(150, (j - .5) / (NC - 1)), f1 = 60 * Math.pow(150, (j + .5) / (NC - 1)), a = clamp(Math.round(f0 / bw), 1, 511);
                SCI[2 * j] = a;
                SCI[2 * j + 1] = clamp(Math.round(f1 / bw), a, 511);
            }
            SCSR = s;
        }
        for (let j = 0; j < NC; j++) {
            let m = 0;
            for (let k = SCI[2 * j]; k <= SCI[2 * j + 1]; k++)
                if (u8[k] > m)
                    m = u8[k];
            const v = (m / 255 - .3) / .6;
            SPC[j] = v > 0 ? Math.pow(v, 1.2) : 0;
        }
    }
    else
        for (let j = 0; j < NC; j++)
            SPC[j] = Math.max(0, .16 + .12 * Math.sin(j * .11 + t * 1.1) + .07 * Math.sin(j * .37 - t * .7));
    SPP[0] = 0;
    for (let j = 0; j < NC; j++)
        SPP[j + 1] = SPP[j] + SPC[j];
}
// a smooth, increasing map of the boundary onto itself: each touch widens the line around it
function phiSet() {
    PHN = 0;
    const H = LHq();
    for (const B of BUMPS) {
        if (PHN >= 8)
            break;
        const u = clamp((VG - B.y) / H, 0, 1);
        PH0[PHN] = B.x / VW;
        PHA[PHN] = Math.min(1.8, B.a * 1.8);
        PHW[PHN] = .035 + .16 * u;
        PHN++;
    }
    let s = 0;
    for (let i = 0; i < PHN; i++)
        s += PHA[i];
    if (s > 2) {
        const k = 2 / s;
        for (let i = 0; i < PHN; i++)
            PHA[i] *= k;
    }
}
function phi(x) {
    let y = x;
    for (let i = 0; i < PHN; i++) {
        const d = x - PH0[i], u = d / PHW[i];
        if (u > -4 && u < 4)
            y += PHA[i] * d * Math.exp(-u * u);
    }
    return y;
}
function farey(t, now, h0, lv, fs) {
    const g = G, Qm = [14, 22, 32][Q];
    if (!FRB || FRB.Qm !== Qm)
        FRB = fareyBuild(Qm);
    const E = FRB, T = E.t, n = E.n, W = VW, G0 = VG, SYv = (VW < VH * 1.05 ? G0 - YH - 4 : G0 - GA.cy) / (W / 2);
    phiSet();
    // energies: attack fast, fall slowly; the arches above each touch light up — they are the Farey intervals that converge to it
    const lq = Math.log(Qm), wv = wave > 0 ? 1 - wave : -9;
    for (let i = 0; i < n; i++) {
        const j0 = E.j0[i], j1 = E.j1[i], v = (SPP[j1 + 1] - SPP[j0]) / (j1 - j0 + 1);
        E.e[i] += (v - E.e[i]) * (v > E.e[i] ? .5 : .07);
        let x = E.e[i] * (.8 + .35 * lv) + .3 * gs.W + .25 * flash;
        if (wv > -1) {
            const d = (Math.log(E.q[i]) / lq - wv) / .12;
            x += .9 * wave * Math.exp(-d * d);
        }
        let lift = 1;
        for (let b = 0; b < BUMPS.length && b < 8; b++) {
            const x0 = BUMPS[b].x / W;
            if (x0 > E.a[i] && x0 < E.b[i]) {
                x += .32 * BUMPS[b].a;
                if (E.q[i] > 2)
                    lift += .4 * BUMPS[b].a * Math.min(1, E.q[i] / 7);
            }
        }
        EM[i] = Math.min(1.9, lift);
        EVE[i] = x;
        EXA[i] = phi(E.a[i]) * W;
        EXB[i] = phi(E.b[i]) * W;
    }
    for (let k = 0; k < T.n; k++)
        EXC[k] = phi(T.c[k]) * W;
    const lk2 = Math.round(h0 / 3) + '|' + W;
    if (lk2 !== lnK2) {
        lnK2 = lk2;
        lnG2 = g.createLinearGradient(0, 0, W, 0);
        for (let i = 0; i <= 4; i++)
            lnG2.addColorStop(i / 4, hs(h0 + i * 42.5 + 95, 90, 58));
    }
    g.globalCompositeOperation = 'lighter';
    g.strokeStyle = lnG;
    // stained glass: every ideal triangle, tinted by the band of its outer arch
    const NBk = 7;
    for (let par = 0; par < 2; par++) {
        g.fillStyle = par ? lnG2 : lnG;
        for (let bk = 1; bk < NBk; bk++) {
            g.beginPath();
            let any = 0;
            for (let k = 0; k < T.n; k++) {
                if (T.p[k] !== par)
                    continue;
                const ei = T.e[k];
                if (Math.min(NBk - 1, (EVE[ei] * NBk) | 0) !== bk)
                    continue;
                const xa = EXA[ei], xb = EXB[ei], xc = EXC[k], rab = Math.max(.01, (xb - xa) / 2), rac = Math.max(.01, (xc - xa) / 2), rcb = Math.max(.01, (xb - xc) / 2), ia = ei;
                g.moveTo(xa, G0);
                g.ellipse(xa + rab, G0, rab, rab * SYv * EM[ia], 0, Math.PI, TAU, false);
                g.ellipse(xc + rcb, G0, rcb, rcb * SYv, 0, TAU, Math.PI, true);
                g.ellipse(xa + rac, G0, rac, rac * SYv, 0, TAU, Math.PI, true);
                g.closePath();
                any = 1;
            }
            if (any) {
                g.globalAlpha = Math.min(.7, (.03 + .3 * Math.pow(bk / (NBk - 1), 1.5)) * (.75 + .4 * lv));
                g.fill();
            }
        }
    }
    // the arches with nothing nested beneath: their own panes, so the ground is never bare
    g.fillStyle = lnG;
    for (let bk = 1; bk < NBk; bk++) {
        g.beginPath();
        let any = 0;
        for (let j = 0; j < E.lf.length; j++) {
            const i = E.lf[j];
            if (Math.min(NBk - 1, (EVE[i] * NBk) | 0) !== bk)
                continue;
            const xa = EXA[i], r = Math.max(.01, (EXB[i] - xa) / 2);
            g.moveTo(xa, G0);
            g.ellipse(xa + r, G0, r, r * SYv * EM[i], 0, Math.PI, TAU, false);
            g.closePath();
            any = 1;
        }
        if (any) {
            g.globalAlpha = Math.min(.7, (.03 + .3 * Math.pow(bk / (NBk - 1), 1.5)) * (.75 + .4 * lv));
            g.fill();
        }
    }
    // the arches themselves (the leading between the glass)
    for (let sz = 0; sz < 2; sz++)
        for (let bk = 0; bk < 8; bk++) {
            g.beginPath();
            let any = 0;
            for (let i = 0; i < n; i++) {
                if ((E.q[i] <= 5 ? 0 : 1) !== sz)
                    continue;
                if (Math.min(7, (EVE[i] * 8) | 0) !== bk)
                    continue;
                const xa = EXA[i], r = Math.max(.01, (EXB[i] - xa) / 2);
                g.moveTo(xa, G0);
                g.ellipse(xa + r, G0, r, r * SYv * EM[i], 0, Math.PI, TAU, false);
                any = 1;
            }
            if (any) {
                g.globalAlpha = Math.min(1, (.07 + .85 * Math.pow(bk / 7, 1.3)));
                g.lineWidth = sz ? .55 + .6 * bk / 7 : 1 + 1.5 * bk / 7;
                g.stroke();
            }
        }
    // the great arches (denominators up to 3) sing: they carry the waveform that is sounding now
    for (let i = 0; i < n; i++) {
        if (E.q[i] > 3)
            continue;
        const xa = EXA[i], r = Math.max(.01, (EXB[i] - xa) / 2), cx = xa + r, ry = r * SYv * EM[i], amp = (1 + 6.5 * lv) * (.5 + Math.min(1, EVE[i]));
        g.beginPath();
        for (let m = 0; m <= 72; m++) {
            const th = Math.PI + Math.PI * m / 72, j_ = (m * 7 + i * 97) & 1023, d = clamp((td[j_] + td[(j_ + 1) & 1023] + td[(j_ + 2) & 1023] + td[(j_ + 3) & 1023]) * .25 * tdN, -1, 1) * amp * Math.sin(Math.PI * m / 72), x = cx + (r + d) * Math.cos(th), y = G0 + (ry + d) * Math.sin(th);
            m ? g.lineTo(x, y) : g.moveTo(x, y);
        }
        g.globalAlpha = Math.min(1, .22 + .5 * EVE[i]);
        g.lineWidth = 1.3;
        g.stroke();
    }
    // the boundary: the real line, with a tick at each fraction (taller for smaller denominators)
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = .55;
    g.lineWidth = 1.1;
    g.beginPath();
    g.moveTo(0, G0);
    g.lineTo(W, G0);
    g.stroke();
    g.globalAlpha = .4;
    g.lineWidth = 1;
    g.beginPath();
    for (let i = 0; i < n; i++) {
        const q = E.q[i];
        if (q > 16)
            continue;
        const x = EXB[i], h = 14 / q;
        g.moveTo(x, G0);
        g.lineTo(x, G0 + h);
    }
    g.stroke();
    g.globalAlpha = 1;
}
let BUMPS = [];
