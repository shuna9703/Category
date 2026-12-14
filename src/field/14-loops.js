// loops under the curve-shortening flow
// ---- loops: a closed curve drawn on the land moves by its own curvature, ∂ₜγ = κN — the curve-shortening flow, the one-dimensional
// sibling of the Ricci flow. Gage–Hamilton and Grayson: every embedded loop turns convex, then round, and shrinks to a point; its area
// falls at exactly 2π per unit time, so a loop of area A lives A/2π. Its shape is the waveform (x to the left ear, y to the right), its
// size the pitch, its corners the overtones: as it rounds off the sound clears toward a sine and rises until it vanishes.
const LOOPS = [], CSR = 1100, LNM = 160, LS1 = new Float64Array(1001), LW = new Float64Array(128);
function lpArea(p, n) {
    let a = 0;
    for (let i = 0, j = n - 1; i < n; j = i++)
        a += p[2 * j] * p[2 * i + 1] - p[2 * i] * p[2 * j + 1];
    return a / 2;
}
function lpLen(p, n) {
    let L = 0;
    for (let i = 0, j = n - 1; i < n; j = i++)
        L += Math.hypot(p[2 * i] - p[2 * j], p[2 * i + 1] - p[2 * j + 1]);
    return L;
}
function lpRes(p, n, o, m) {
    LS1[0] = 0;
    for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        LS1[i + 1] = LS1[i] + Math.hypot(p[2 * j] - p[2 * i], p[2 * j + 1] - p[2 * i + 1]);
    }
    const L = LS1[n] || 1;
    let k = 0;
    for (let q = 0; q < m; q++) {
        const s = L * q / m;
        while (k < n - 1 && LS1[k + 1] < s)
            k++;
        const j = (k + 1) % n, u = (s - LS1[k]) / ((LS1[k + 1] - LS1[k]) || 1);
        o[2 * q] = p[2 * k] + (p[2 * j] - p[2 * k]) * u;
        o[2 * q + 1] = p[2 * k + 1] + (p[2 * j + 1] - p[2 * k + 1]) * u;
    }
}
// on release: did the finger close a loop? (back from the end to the earliest point it returned to; one simple turn, not a sliver)
function loopTry(f, now) {
    const P = f.lp;
    if (!P || P.length < 16)
        return 0;
    // close the stroke where it comes nearest to its own end, so that a hand which overshoots the start
    // still closes one clean turn (the earliest nearby point would leave a reversal at the seam)
    const n = P.length, E = P[n - 1];
    let len = 0, b = -1, bd = 32;
    for (let i = n - 2; i >= 0; i--) {
        len += Math.hypot(P[i + 1].x - P[i].x, P[i + 1].y - P[i].y);
        if (len > 150) {
            const d = Math.hypot(P[i].x - E.x, P[i].y - E.y);
            if (d < bd) {
                bd = d;
                b = i;
            }
        }
    }
    if (b < 0)
        return 0;
    const m = n - b, p = new Float64Array(2 * m);
    for (let i = 0; i < m; i++) {
        p[2 * i] = P[b + i].x;
        p[2 * i + 1] = P[b + i].y;
    }
    const A = Math.abs(lpArea(p, m)), L = lpLen(p, m);
    if (A < 1600 || A / (L * L) < .022)
        return 0;
    let tt = 0;
    for (let i = 0; i < m; i++) {
        const a = i ? i - 1 : m - 1, c = i < m - 1 ? i + 1 : 0, x1 = p[2 * i] - p[2 * a], y1 = p[2 * i + 1] - p[2 * a + 1], x2 = p[2 * c] - p[2 * i], y2 = p[2 * c + 1] - p[2 * i + 1];
        if ((x1 || y1) && (x2 || y2))
            tt += Math.atan2(x1 * y2 - y1 * x2, x1 * x2 + y1 * y2);
    }
    if (Math.abs(Math.round(tt / TAU)) !== 1)
        return 0;
    const used = LOOPS.map(l => l.slot);
    let slot = [0, 1, 2].find(i => !used.includes(i));
    if (slot === undefined) {
        const o = LOOPS.shift();
        CVA[o.slot] = 0;
        slot = o.slot;
    }
    const N = clamp(Math.round(L / 4), 24, LNM), q = new Float64Array(2 * LNM), r = new Float64Array(2 * LNM);
    lpRes(p, m, q, N);
    const re = Math.sqrt(A / Math.PI);
    LOOPS.push({ g0: q.slice(0, 2 * N), gN: N, p: q, q: r, n: N, A0: A, A, born: now, slot, re0: re, f0: clamp(150 * 60 / re, 48, 520), round: 0, cx: 0, cy: 0, mx: 0, my: 0, rem: A / (2 * Math.PI * CSR), h: hueAt(clamp(f.x / VW, 0, 1)), sh: null });
    f.loop = 1;
    seen('loop');
    return 1;
}
function loopEnd(L, now) {
    CVA[L.slot] = 0;
    RIPS.push({ x: L.cx, y: L.cy, t: now, d: .7, R: 42, a: .9, w: 1.4 });
    flash = Math.min(1, flash + .2);
    tapF = 2600;
    tapA = .26;
    tapT = 0;
    burst = Math.max(burst, now + 200);
}
function loopStep(dt, now) {
    for (let i = LOOPS.length - 1; i >= 0; i--) {
        const L = LOOPS[i];
        if (!L.round) {
            let rem = CSR * dt, gd = 0;
            while (rem > 1e-6 && gd++ < 60) {
                const len = lpLen(L.p, L.n), m = clamp(Math.round(len / 4), 24, LNM);
                lpRes(L.p, L.n, L.q, m);
                L.n = m;
                const ds = len / m, h = Math.min(rem, .2 * ds * ds), k = h / (ds * ds), a = L.q, b = L.p;
                for (let j = 0; j < m; j++) {
                    const u = j ? j - 1 : m - 1, v = j < m - 1 ? j + 1 : 0;
                    b[2 * j] = a[2 * j] + k * (a[2 * u] - 2 * a[2 * j] + a[2 * v]);
                    b[2 * j + 1] = a[2 * j + 1] + k * (a[2 * u + 1] - 2 * a[2 * j + 1] + a[2 * v + 1]);
                }
                rem -= h;
            }
            // the area obeys A′ = −2π exactly (Gauss–Bonnet: the total curvature of a simple loop is 2π); hold the polygon to that law
            {
                const Ac = Math.abs(lpArea(L.p, L.n)), At = Math.max(1, (L.At ?? L.A0) - 2 * Math.PI * CSR * dt);
                L.At = At;
                let sx = 0, sy = 0;
                for (let j = 0; j < L.n; j++) {
                    sx += L.p[2 * j];
                    sy += L.p[2 * j + 1];
                }
                sx /= L.n;
                sy /= L.n;
                const k = Math.sqrt(At / Math.max(1, Ac));
                for (let j = 0; j < L.n; j++) {
                    L.p[2 * j] = sx + (L.p[2 * j] - sx) * k;
                    L.p[2 * j + 1] = sy + (L.p[2 * j + 1] - sy) * k;
                }
            }
            L.A = Math.abs(lpArea(L.p, L.n));
            const len = lpLen(L.p, L.n), iso = 4 * Math.PI * L.A / (len * len);
            // once nearly round, the exact solution takes over: a circle under this flow keeps r² = r₁² − 2t
            if ((iso > .985 && len < 280) || len < 84) {
                let sx = 0, sy = 0;
                for (let j = 0; j < L.n; j++) {
                    sx += L.p[2 * j];
                    sy += L.p[2 * j + 1];
                }
                L.cx = sx / L.n;
                L.cy = sy / L.n;
                L.r1 = Math.sqrt(L.A / Math.PI);
                L.t1 = now;
                L.round = 1;
                L.sh = new Float64Array(2 * L.n);
                for (let j = 0; j < L.n; j++) {
                    L.sh[2 * j] = (L.p[2 * j] - L.cx) / L.r1;
                    L.sh[2 * j + 1] = (L.p[2 * j + 1] - L.cy) / L.r1;
                }
            }
        }
        else {
            const r2 = L.r1 * L.r1 - 2 * CSR * (now - L.t1) / 1000;
            if (r2 <= .25) {
                loopEnd(L, now);
                LOOPS.splice(i, 1);
                continue;
            }
            const r = Math.sqrt(r2);
            for (let j = 0; j < L.n; j++) {
                L.p[2 * j] = L.cx + r * L.sh[2 * j];
                L.p[2 * j + 1] = L.cy + r * L.sh[2 * j + 1];
            }
            L.A = Math.PI * r2;
        }
        let sx = 0, sy = 0;
        for (let j = 0; j < L.n; j++) {
            sx += L.p[2 * j];
            sy += L.p[2 * j + 1];
        }
        L.mx = sx / L.n;
        L.my = sy / L.n;
        if (!L.round) {
            L.cx = L.mx;
            L.cy = L.my;
        }
        const re = Math.sqrt(L.A / Math.PI), age = (now - L.born) / 1000;
        L.rem = L.A / (2 * Math.PI * CSR);
        CVF[L.slot] = Math.min(6000, L.f0 * L.re0 / Math.max(.4, re));
        CVA[L.slot] = .2 * Math.min(1, age / .04) * Math.pow(Math.min(1, L.rem / .45), .7);
        lpRes(L.p, L.n, LW, 64);
        let mx = 0, my = 0;
        for (let j = 0; j < 64; j++) {
            mx += LW[2 * j];
            my += LW[2 * j + 1];
        }
        mx /= 64;
        my /= 64;
        const o = L.slot * 128, k = 1 / Math.max(.4, re);
        for (let j = 0; j < 64; j++) {
            CVW[o + j] = (LW[2 * j] - mx) * k;
            CVW[o + 64 + j] = -(LW[2 * j + 1] - my) * k;
        }
    }
}
function loopDraw(now) {
    const g = G;
    for (const L of LOOPS) {
        const n = L.n, p = L.p, re = Math.sqrt(L.A / Math.PI), fade = Math.min(1, L.rem / .3);
        if (n < 3)
            continue;
        g.globalCompositeOperation = 'lighter';
        g.beginPath();
        g.moveTo(p[0], p[1]);
        for (let j = 1; j < n; j++)
            g.lineTo(p[2 * j], p[2 * j + 1]);
        g.closePath();
        g.fillStyle = hs(L.h, 90, 60, .07 * fade);
        g.fill();
        // coloured by curvature against the circle of the same area: corners burn white, flat stretches stay cool
        for (let b = 0; b < 5; b++) {
            g.beginPath();
            let any = 0;
            for (let j = 0; j < n; j++) {
                const u = j ? j - 1 : n - 1, v = j < n - 1 ? j + 1 : 0, x1 = p[2 * j] - p[2 * u], y1 = p[2 * j + 1] - p[2 * u + 1], x2 = p[2 * v] - p[2 * j], y2 = p[2 * v + 1] - p[2 * j + 1], ds = (Math.hypot(x1, y1) + Math.hypot(x2, y2)) / 2 || 1, kp = Math.abs(Math.atan2(x1 * y2 - y1 * x2, x1 * x2 + y1 * y2)) / ds * re, bk = kp < .6 ? 0 : kp < 1.3 ? 1 : kp < 2.5 ? 2 : kp < 5 ? 3 : 4;
                if (bk !== b)
                    continue;
                g.moveTo(p[2 * j], p[2 * j + 1]);
                g.lineTo(p[2 * v], p[2 * v + 1]);
                any = 1;
            }
            if (any) {
                g.strokeStyle = hs(L.h + 40 - 25 * b, 90, 58 + 9 * b);
                g.globalAlpha = .22 * fade;
                g.lineWidth = 6;
                g.stroke();
                g.globalAlpha = .95 * fade;
                g.lineWidth = 1.5;
                g.stroke();
            }
        }
        if (L.g0) {
            const q0 = L.g0;
            g.globalCompositeOperation = 'source-over';
            g.setLineDash([2, 5]);
            g.strokeStyle = hs(L.h, 60, 82);
            g.globalAlpha = .3 * fade;
            g.lineWidth = 1;
            g.beginPath();
            g.moveTo(q0[0], q0[1]);
            for (let j = 1; j < L.gN; j++)
                g.lineTo(q0[2 * j], q0[2 * j + 1]);
            g.closePath();
            g.stroke();
            g.setLineDash([]);
        }
    }
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
}
