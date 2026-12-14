// drawing the disc, its rim gauges and name
// ---- drawing the astrolabe
function figure(t, now, h0, lv, AN) {
    const g = G, A = GA, cx = A.cx, cy = A.cy, live = !!(ctx && run);
    const lg = g.createRadialGradient(cx, cy, A.Rd * .15, cx, cy, A.Ro);
    lg.addColorStop(0, 'rgba(3,2,8,.42)');
    lg.addColorStop(.86, 'rgba(3,2,8,.74)');
    lg.addColorStop(1, 'rgba(3,2,8,.5)');
    g.fillStyle = lg;
    g.beginPath();
    g.arc(cx, cy, A.Ro, 0, TAU);
    g.fill();
    g.strokeStyle = '#e8e6f1';
    g.lineWidth = 1;
    g.globalAlpha = .22;
    g.beginPath();
    g.arc(cx, cy, A.Ro, 0, TAU);
    g.stroke();
    g.globalAlpha = .13;
    g.beginPath();
    g.arc(cx, cy, A.Rd, 0, TAU);
    g.stroke();
    g.globalAlpha = .09;
    g.beginPath();
    g.moveTo(cx - A.Rd, cy);
    g.lineTo(cx + A.Rd, cy);
    g.stroke();
    const st = TAU / NSRC, rm = (A.Rd + A.Ro) / 2;
    for (let i = 0; i < NSRC; i++) {
        const a = -Math.PI / 2 + (i - FIG.idx) * st, on = i === sel;
        g.globalAlpha = on ? 1 : .55;
        g.fillStyle = hs(h0 + FAMH[FAM(i)], 85, on ? 82 : 62);
        g.beginPath();
        g.arc(cx + rm * Math.cos(a), cy + rm * Math.sin(a), on ? 3.8 : 2, 0, TAU);
        g.fill();
    }
    g.globalAlpha = .6;
    g.fillStyle = '#ecebf3';
    g.beginPath();
    g.moveTo(cx, cy - A.Ro - 3);
    g.lineTo(cx - 4.5, cy - A.Ro - 10);
    g.lineTo(cx + 4.5, cy - A.Ro - 10);
    g.closePath();
    g.fill();
    g.globalAlpha = 1;
    const P_ = genPoints(AN, now), n = P_.n, M = qmat(FIG.q);
    if (n > 0) {
        let m = 1e-6;
        if (!P_.unit) {
            let a = 0, b = 0, c = 0;
            for (let i = 0; i < n; i++) {
                a += FX[i];
                b += FY[i];
                c += FZ[i];
            }
            const k = FIG.fit0 ? .12 : 1;
            FIG.fit0 = 1;
            FIG.c[0] += (a / n - FIG.c[0]) * k;
            FIG.c[1] += (b / n - FIG.c[1]) * k;
            FIG.c[2] += (c / n - FIG.c[2]) * k;
            for (let i = 0; i < n; i++) {
                FX[i] -= FIG.c[0];
                FY[i] -= FIG.c[1];
                FZ[i] -= FIG.c[2];
            }
        }
        for (let i = 0; i < n; i++) {
            const x = FX[i], y = FY[i], z = FZ[i];
            SX[i] = M[0] * x + M[1] * y + M[2] * z;
            SY[i] = M[3] * x + M[4] * y + M[5] * z;
            SZ[i] = M[6] * x + M[7] * y + M[8] * z;
            if (!P_.unit) {
                const r = Math.hypot(x, y, z);
                if (r < FIG.fit * 3 && r > m)
                    m = r;
            }
        }
        if (!P_.unit)
            FIG.fit += (m - FIG.fit) * (m > FIG.fit ? .25 : .03);
        const U = P_.unit ? 1 : Math.max(.05, FIG.fit), sc = A.Rd * .84 / U, D = 4 * U, pr = (x, y, z) => {
            const p = 1 / (1 - z / D);
            return [cx + x * sc * p, cy - y * sc * p];
        };
        for (let i = 0; i < n; i++) {
            const p = 1 / (1 - SZ[i] / D);
            SX[i] = cx + SX[i] * sc * p;
            SY[i] = cy - SY[i] * sc * p;
            SZ[i] /= U;
        }
        g.globalCompositeOperation = 'lighter';
        const CH = P_.line ? 24 : 120, al0 = (live ? 1 : .7) * (.6 + .55 * lv) * (1 + .9 * FIG.kf);
        for (let i0 = 0; i0 < n; i0 += CH) {
            const e = Math.min(n - 1, i0 + CH);
            let zs = 0;
            g.beginPath();
            if (P_.line) {
                if (e <= i0)
                    break;
                g.moveTo(SX[i0], SY[i0]);
                for (let i = i0 + 1; i <= e; i++) {
                    g.lineTo(SX[i], SY[i]);
                    zs += SZ[i];
                }
            }
            else {
                const r = P_.dot || 1.6;
                for (let i = i0; i <= e; i++) {
                    g.rect(SX[i] - r / 2, SY[i] - r / 2, r, r);
                    zs += SZ[i];
                }
            }
            const f = i0 / n, rec = P_.style == 'rows' ? 1 - f : P_.style == 'static' ? .75 : P_.style == 'cloud' ? .42 : f, dz = clamp(zs / (e - i0 + 1) * .6 + .5, 0, 1);
            g.globalAlpha = Math.min(1, (.14 + .55 * rec) * (.5 + .5 * dz) * al0);
            const col = hs(h0 + f * 130, 95, 64);
            if (P_.line) {
                g.strokeStyle = col;
                g.lineWidth = P_.unit ? 1.15 : 1;
                g.stroke();
            }
            else {
                g.fillStyle = col;
                g.fill();
            }
        }
        if (live && sel == 3) {
            const R = .7885 * Math.pow(2, (P.k2 - .5) * .5), a = TAU * P.k, cr = R * Math.cos(a) / 1.6, ci = R * Math.sin(a) / 1.6, c = pr(M[0] * cr + M[1] * ci, M[3] * cr + M[4] * ci, M[6] * cr + M[7] * ci);
            g.globalCompositeOperation = 'source-over';
            g.globalAlpha = .9;
            g.strokeStyle = '#fff';
            g.lineWidth = 1.2;
            g.beginPath();
            g.moveTo(c[0] - 5, c[1]);
            g.lineTo(c[0] + 5, c[1]);
            g.moveTo(c[0], c[1] - 5);
            g.lineTo(c[0], c[1] + 5);
            g.stroke();
            g.globalCompositeOperation = 'lighter';
        }
        if (live && sel == 13) {
            g.globalCompositeOperation = 'source-over';
            g.globalAlpha = .3;
            g.strokeStyle = '#ecebf3';
            g.setLineDash([3, 5]);
            g.lineWidth = 1;
            g.beginPath();
            for (let j = 0; j <= 64; j++) {
                const a = TAU * j / 64, x = FIG.rb * Math.cos(a), y = FIG.rb * Math.sin(a), c = pr(M[0] * x + M[1] * y, M[3] * x + M[4] * y, M[6] * x + M[7] * y);
                j ? g.lineTo(c[0], c[1]) : g.moveTo(c[0], c[1]);
            }
            g.stroke();
            g.setLineDash([]);
            g.globalCompositeOperation = 'lighter';
        }
        if (live && P_.bloch)
            qBloch(M, pr, sc, cx, cy, h0);
        if (live && P_.ulam) {
            const Uu = ulam();
            g.fillStyle = '#fff';
            FIG.ul.forEach((v, j) => {
                const x = Uu.X[v] / 24.5, y = Uu.Y[v] / 24.5, c = pr(M[0] * x + M[1] * y, M[3] * x + M[4] * y, M[6] * x + M[7] * y);
                g.globalAlpha = .25 + .7 * j / FIG.ul.length;
                g.fillRect(c[0] - 1.6, c[1] - 1.6, 3.2, 3.2);
            });
        }
        if (live && P_.cur >= 0 && P_.cur < n) {
            const X = SX[P_.cur], Y = SY[P_.cur], rg = g.createRadialGradient(X, Y, 0, X, Y, 16);
            rg.addColorStop(0, 'rgba(255,255,255,.95)');
            rg.addColorStop(.3, hs(h0 + 60, 95, 70, .5));
            rg.addColorStop(1, hs(h0 + 60, 95, 60, 0));
            g.globalAlpha = 1;
            g.fillStyle = rg;
            g.fillRect(X - 16, Y - 16, 32, 32);
            if (P_.gen) {
                const i = P_.cur, xs = cx + (M[0] * FX[i] + M[1] * FY[i] + M[2] * FZ[i]) * sc;
                g.globalCompositeOperation = 'source-over';
                g.globalAlpha = .32;
                g.strokeStyle = '#ecebf3';
                g.lineWidth = 1;
                g.setLineDash([2, 4]);
                g.beginPath();
                g.moveTo(X, Y);
                g.lineTo(xs, cy);
                g.stroke();
                g.setLineDash([]);
                g.globalAlpha = .95;
                g.fillStyle = '#fff';
                g.fillRect(xs - 1, cy - 7, 2, 14);
            }
        }
        g.globalCompositeOperation = 'source-over';
        g.globalAlpha = 1;
    }
    if (live) {
        figName(cx, cy, A, now);
        rimGauges(cx, cy, A, h0);
    }
}
function figName(cx, cy, A, now) {
    if (sel !== FIG.ls) {
        FIG.ls = sel;
        FIG.nt = now;
    }
    for (const f of PTS.values())
        if (f.mode == 'dial')
            FIG.nt = now;
    const a = clamp(1 - (now - FIG.nt - 1300) / 700, 0, 1);
    if (a <= 0)
        return;
    const g = G;
    g.font = '13px ' + MIN;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#ecebf3';
    g.globalAlpha = .86 * a;
    g.fillText(SRC[sel], cx, cy - A.Rd + 17);
    g.globalAlpha = 1;
}
// κ fills the rim from the bottom toward the left, λ toward the right; a bead marks where each stands
function rimGauges(cx, cy, A, h0) {
    const g = G, r = A.Rd - 8, sp = .95, b0 = Math.PI / 2, k = clamp(+P.k, 0, 1), l = clamp(+P.k2, 0, 1), ck = 'rgba(236,235,243,.8)', cv = 'rgba(236,235,243,.8)', cb = hs(h0, 92, 64);
    g.lineCap = 'round';
    const arc = (a0, a1, ccw, al, w, col) => {
        g.globalAlpha = al;
        g.strokeStyle = col;
        g.lineWidth = w;
        g.beginPath();
        g.arc(cx, cy, r, a0, a1, ccw);
        g.stroke();
    };
    arc(b0 + .08, b0 + .08 + sp, false, .14, 2, '#ecebf3');
    if (k > .002)
        arc(b0 + .08, b0 + .08 + sp * k, false, .85, 2.2, ck);
    arc(b0 - .08, b0 - .08 - sp, true, .14, 2, '#ecebf3');
    if (l > .002)
        arc(b0 - .08, b0 - .08 - sp * l, true, .85, 2.2, cv);
    for (const [a, c] of [[b0 + .08 + sp * k, cb], [b0 - .08 - sp * l, cb]]) {
        g.globalAlpha = 1;
        g.fillStyle = c;
        g.beginPath();
        g.arc(cx + r * Math.cos(a), cy + r * Math.sin(a), 2.7, 0, TAU);
        g.fill();
    }
    g.lineCap = 'butt';
    g.globalAlpha = 1;
}
function string(tr_, amp, hue, al, w) {
    const n = tr_.length;
    if (n < 2)
        return;
    let L = 0;
    SLEN[0] = 0;
    for (let i = 1; i < n && i < 96; i++) {
        L += Math.hypot(tr_[i].x - tr_[i - 1].x, tr_[i].y - tr_[i - 1].y);
        SLEN[i] = L;
    }
    const nn = Math.min(n, 96);
    if (L < 6)
        return;
    const g = G, M = Math.min(160, Math.max(10, L / 4 | 0));
    g.beginPath();
    let k = 1;
    for (let m = 0; m <= M; m++) {
        const s = L * m / M;
        while (k < nn - 1 && SLEN[k] < s)
            k++;
        const a = tr_[k - 1], b = tr_[k], sg = SLEN[k] - SLEN[k - 1] || 1, u = clamp((s - SLEN[k - 1]) / sg, 0, 1), x = a.x + (b.x - a.x) * u, y = a.y + (b.y - a.y) * u, nx = -(b.y - a.y) / sg, ny = (b.x - a.x) / sg, wv = clamp(td[(m * 6) & 1023] * tdN, -1, 1) * amp * Math.sin(Math.PI * m / M);
        m ? g.lineTo(x + nx * wv, y + ny * wv) : g.moveTo(x + nx * wv, y + ny * wv);
    }
    g.globalCompositeOperation = 'lighter';
    g.strokeStyle = hs(hue, 95, 64);
    g.globalAlpha = al * .2;
    g.lineWidth = w * 5;
    g.stroke();
    g.globalAlpha = al;
    g.lineWidth = w;
    g.stroke();
    g.globalCompositeOperation = 'source-over';
}
function edge(E, al, w, col, lab, dash) {
    const g = G, L = Math.hypot(E[4] - E[0], E[5] - E[1]) || 1, u0 = Math.min(.45, 21 / L), u1 = Math.max(.55, 1 - 25 / L);
    g.globalAlpha = al;
    g.strokeStyle = col;
    g.fillStyle = col;
    g.lineWidth = w;
    if (dash)
        g.setLineDash(dash);
    g.beginPath();
    for (let i = 0; i <= 24; i++) {
        const p = bpt(E, u0 + (u1 - u0) * i / 24);
        i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]);
    }
    g.stroke();
    if (dash)
        g.setLineDash([]);
    const p = bpt(E, u1), q = bpt(E, u1 - .03), an_ = Math.atan2(p[1] - q[1], p[0] - q[0]);
    g.beginPath();
    g.moveTo(p[0], p[1]);
    g.lineTo(p[0] - 9 * Math.cos(an_ - .4), p[1] - 9 * Math.sin(an_ - .4));
    g.lineTo(p[0] - 9 * Math.cos(an_ + .4), p[1] - 9 * Math.sin(an_ + .4));
    g.closePath();
    g.fill();
    if (lab) {
        const m = bpt(E, .5), mx = (E[0] + E[4]) / 2, my = (E[1] + E[5]) / 2;
        let ox = E[2] - mx, oy = E[3] - my;
        const ol = Math.hypot(ox, oy) || 1;
        ox /= ol;
        oy /= ol;
        g.font = 'italic 16px ' + MATH;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.globalAlpha = Math.min(1, al * 1.4);
        g.fillStyle = '#f1eff7';
        g.fillText(lab, m[0] + ox * 14, m[1] + oy * 14);
    }
    g.globalAlpha = 1;
}
