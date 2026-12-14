// composing a frame
function render(dt, now, lv, fs) {
    const fsA = fs;
    fs = fs.filter(f => f.mode != 'fig' && f.mode != 'dial' && f.mode != 'bell');
    const g = G, t = now / 1000, h0 = PALS[PI].h + dynS, bh = PALS[PI].bh;
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    const bk = bh + '|' + VW + '|' + VH;
    if (bk !== bgK) {
        bgK = bk;
        bgG = g.createLinearGradient(0, 0, 0, VH);
        bgG.addColorStop(0, hs(bh, 50, 2.2));
        bgG.addColorStop(YH / VH, hs(bh, 62, 6.5));
        bgG.addColorStop(Math.min(1, YH / VH + .14), hs(bh, 45, 3.2));
        bgG.addColorStop(1, hs(bh, 40, 1.5));
    }
    const lk = Math.round(h0 / 3) + '|' + VW;
    if (lk !== lnK) {
        lnK = lk;
        lnG = g.createLinearGradient(0, 0, VW, 0);
        for (let i = 0; i <= 4; i++)
            lnG.addColorStop(i / 4, hs(h0 + i * 42.5, 92, 62));
    }
    g.fillStyle = bgG;
    g.fillRect(0, 0, VW, VH);
    flash *= Math.exp(-dt * 3.2);
    wave = Math.max(0, wave - dt * 1.1);
    g.save();
    g.translate(VW / 2, YH);
    g.scale(1, .26);
    const hg = g.createRadialGradient(0, 0, 0, 0, 0, VW * .62);
    hg.addColorStop(0, hs(h0, 95, 58, Math.min(.85, .22 + .35 * lv + .5 * flash)));
    hg.addColorStop(1, hs(h0, 95, 40, 0));
    g.fillStyle = hg;
    g.fillRect(-VW, -VW * .9, VW * 2, VW * 1.8);
    g.restore();
    // bumps: fingers lift the terrain where they press; thrown sounds and placed objects lift it a little
    BUMPS = [];
    for (const f of fs) {
        const x = f.mode == 'grab' ? f.pin.x * VW : f.x, y = f.mode == 'grab' ? f.pin.y * VH : f.y;
        BUMPS.push({ x, y, a: .28 + .75 * f.I });
    }
    for (const c of COM)
        BUMPS.push({ x: c.x, y: c.y, a: .4 * c.E });
    for (const p of PINS)
        BUMPS.push({ x: p.x * VW, y: p.y * VH, a: .12 + .1 * p.fl });
    if (walk.pos)
        BUMPS.push({ x: walk.pos[0], y: walk.pos[1], a: .3 });
    qCarpet(lv);
    farey(t, now, h0, lv, fs);
    qFloor(lv, now);
    figure(t, now, h0, lv, [600, 1000, 1400][Q]);
    if (gs.W > .04 && !RMO) {
        g.globalCompositeOperation = 'lighter';
        g.fillStyle = 'rgba(255,255,255,' + (.2 * gs.W).toFixed(3) + ')';
        const n = (120 * gs.W * (Q + 1)) | 0;
        for (let i = 0; i < n; i++)
            g.fillRect(Math.random() * VW, Math.random() * VH, 1 + Math.random() * 2.5, 1);
        g.fillStyle = hs(h0, 80, 60, .05 * gs.W);
        g.fillRect(0, (t * 260) % VH, VW, 24 + 40 * gs.W);
        g.globalCompositeOperation = 'source-over';
    }
    // the ruler on the ground line: where the finger sits on the frequency axis
    if (gs.T > .03) {
        g.globalAlpha = .55 * gs.T;
        g.strokeStyle = '#e9e7f2';
        g.fillStyle = '#e9e7f2';
        g.lineWidth = 1;
        g.font = '11px ' + MATH;
        g.textAlign = 'center';
        g.textBaseline = 'bottom';
        for (const [f, h] of [[100, 10], [300, 5], [1000, 10], [3000, 5]]) {
            const x = Math.log(f / 60) / Math.log(150) * VW;
            g.beginPath();
            g.moveTo(x, VG - h);
            g.lineTo(x, VG + 4);
            g.stroke();
        }
        const cx = gs.x * VW;
        g.globalAlpha = .9 * gs.T;
        g.beginPath();
        g.moveTo(cx, VG + 3);
        g.lineTo(cx - 4.5, VG + 11);
        g.lineTo(cx + 4.5, VG + 11);
        g.closePath();
        g.fill();
        g.globalAlpha = 1;
    }
    // the diagram: objects, arrows, composites, the walker
    const n = PINS.length;
    if (n >= 2) {
        for (let i = 0; i < n; i++) {
            const a = PINS[i], b = PINS[(i + 1) % n], act = walk.edge == i;
            edge(bez(a, b, n == 2 ? .24 : .16), act ? .95 : .42, act ? 1.8 : 1.1, act ? hs(hueAt(a.x), 90, 72) : '#d9d6e6', null);
        }
    }
    for (const c of CMP) {
        const age = (now - c.t) / 1800, al = Math.max(0, 1 - age) * .85;
        if (c.self) {
            const X = c.a.x * VW, Y = c.a.y * VH - 30;
            g.globalAlpha = al;
            g.strokeStyle = hs(h0 + 60, 90, 72);
            g.setLineDash([4, 5]);
            g.lineWidth = 1.2;
            g.beginPath();
            g.arc(X, Y, 14, .75 * Math.PI, 2.25 * Math.PI);
            g.stroke();
            g.setLineDash([]);
            g.globalAlpha = 1;
        }
        else
            edge(bez(c.a, c.c, .36), al, 1.2, hs(h0 + 60, 90, 72), null, [4, 5]);
    }
    for (let i = 0; i < n; i++) {
        const p = PINS[i], X = p.x * VW, Y = p.y * VH, hue = hueAt(p.x), act = walk.at === i ? 1 : 0;
        p.fl *= Math.exp(-dt * 2.5);
        const gl = .22 + .55 * p.fl + .25 * act;
        g.globalCompositeOperation = 'lighter';
        const rg = g.createRadialGradient(X, Y, 0, X, Y, 48);
        rg.addColorStop(0, hs(hue, 95, 64, .55 * gl));
        rg.addColorStop(1, hs(hue, 95, 50, 0));
        g.fillStyle = rg;
        g.fillRect(X - 48, Y - 48, 96, 96);
        g.globalCompositeOperation = 'source-over';
        g.fillStyle = 'rgba(4,3,10,.85)';
        g.beginPath();
        g.arc(X, Y, 16, 0, TAU);
        g.fill();
        g.strokeStyle = hs(hue, 90, 72);
        g.lineWidth = 1.3 + act * .9;
        g.stroke();
        g.fillStyle = '#f4f2f9';
        const kp = i + 1;
        if (kp == 1) {
            g.beginPath();
            g.arc(X, Y, 2.7, 0, TAU);
            g.fill();
        }
        else
            for (let j = 0; j < kp; j++) {
                const a = -Math.PI / 2 + TAU * j / kp;
                g.beginPath();
                g.arc(X + 6 * Math.cos(a), Y + 6 * Math.sin(a), 1.9, 0, TAU);
                g.fill();
            }
    }
    if (walk.pos && n >= 2 && walk.at < 0) {
        const [X, Y] = walk.pos;
        g.globalCompositeOperation = 'lighter';
        const rg = g.createRadialGradient(X, Y, 0, X, Y, 22);
        rg.addColorStop(0, 'rgba(255,255,255,.95)');
        rg.addColorStop(.3, hs(hueAt(X / VW), 95, 65, .5));
        rg.addColorStop(1, hs(hueAt(X / VW), 95, 50, 0));
        g.fillStyle = rg;
        g.fillRect(X - 22, Y - 22, 44, 44);
        g.globalCompositeOperation = 'source-over';
    }
    // thrown sounds
    for (const c of COM) {
        if (c.tr.length < 2)
            continue;
        g.globalCompositeOperation = 'lighter';
        g.beginPath();
        c.tr.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y));
        g.strokeStyle = hs(c.h, 95, 62);
        g.globalAlpha = .3 * c.E;
        g.lineWidth = 7;
        g.stroke();
        g.globalAlpha = .85 * c.E;
        g.lineWidth = 1.6;
        g.stroke();
        const rg = g.createRadialGradient(c.x, c.y, 0, c.x, c.y, 26);
        rg.addColorStop(0, 'rgba(255,255,255,' + (.9 * c.E).toFixed(3) + ')');
        rg.addColorStop(.35, hs(c.h, 95, 62, .45 * c.E));
        rg.addColorStop(1, hs(c.h, 95, 50, 0));
        g.globalAlpha = 1;
        g.fillStyle = rg;
        g.fillRect(c.x - 26, c.y - 26, 52, 52);
        g.globalCompositeOperation = 'source-over';
    }
    // strings: each trace is drawn with the waveform that is sounding now
    for (const q of GHO) {
        const a = 1 - (now - q.t) / 900;
        if (a > 0)
            string(q.tr, (5 + 24 * q.I) * a * (.4 + .6 * lv), q.h, .75 * a, 1.3);
    }
    for (const f of fs) {
        if (f.mode != 'play')
            continue;
        string(f.tr, (5 + 28 * f.I) * (.4 + .6 * lv), hueAt(f.x / VW), .95, 1.6);
    }
    loopDraw(now);
    // fingertips
    for (const f of fs) {
        const x = f.mode == 'grab' ? f.pin.x * VW : f.x, y = f.mode == 'grab' ? f.pin.y * VH : f.y, I = f.I, hue = hueAt(x / VW), R0 = 24 + 44 * I;
        g.globalCompositeOperation = 'lighter';
        const rg = g.createRadialGradient(x, y, 0, x, y, R0);
        rg.addColorStop(0, hs(hue, 100, 82, .85));
        rg.addColorStop(.22, hs(hue, 95, 62, .35));
        rg.addColorStop(1, hs(hue, 90, 50, 0));
        g.fillStyle = rg;
        g.fillRect(x - R0, y - R0, 2 * R0, 2 * R0);
        g.globalCompositeOperation = 'source-over';
        g.strokeStyle = hs(hue, 90, 74);
        g.globalAlpha = .55;
        g.lineWidth = 1.1;
        {
            const R1 = 30 + 14 * I, kk = clamp(+P.k, 0, 1), amp = .6 + 10 * kk * kk, tt = now / 1000;
            g.beginPath();
            for (let j = 0; j <= 96; j++) {
                const a = TAU * j / 96, nz = Math.sin(5 * a + tt * 3.1) * .5 + Math.sin(9 * a - tt * 4.3) * .32 + Math.sin(17 * a + tt * 6.7) * .18 * kk + Math.sin(29 * a - tt * 9.1) * .12 * kk * kk, rr = R1 + amp * nz;
                j ? g.lineTo(x + rr * Math.cos(a), y + rr * Math.sin(a)) : g.moveTo(x + rr * Math.cos(a), y + rr * Math.sin(a));
            }
            g.closePath();
            g.stroke();
            if (f.mode == 'play' && y + R1 < VG - 6) {
                g.globalAlpha = .2;
                g.setLineDash([2, 6]);
                g.beginPath();
                g.moveTo(x, y + R1 + 4);
                g.lineTo(x, VG);
                g.stroke();
                g.setLineDash([]);
            }
        }
        if (f.mode == 'play' && !f.pinned && f.mv < 11 && PTS.size == 1) {
            const p = (now - f.t0 - 160) / 480;
            if (p > 0 && p < 1) {
                g.globalAlpha = .95;
                g.lineWidth = 2.4;
                g.beginPath();
                g.arc(x, y, 40, -Math.PI / 2, -Math.PI / 2 + TAU * p);
                g.stroke();
            }
        }
        g.globalAlpha = 1;
    }
    if (pinch) {
        const a = PTS.get(pinch.a), b = PTS.get(pinch.b);
        if (a && b) {
            g.globalAlpha = .32;
            g.strokeStyle = '#ecebf3';
            g.lineWidth = 1;
            g.setLineDash([2, 6]);
            g.beginPath();
            g.moveTo(a.x, a.y);
            g.lineTo(b.x, b.y);
            g.stroke();
            g.setLineDash([]);
            {
                const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, r0 = 24, r = clamp(r0 * GR, 6, 96);
                g.globalAlpha = .3;
                g.setLineDash([2, 4]);
                g.beginPath();
                g.arc(mx, my, r0, 0, TAU);
                g.stroke();
                g.setLineDash([]);
                g.globalAlpha = .85;
                g.lineWidth = 1.3;
                g.beginPath();
                g.arc(mx, my, r, 0, TAU);
                g.stroke();
                if (Math.abs(GTW) > .03) {
                    g.lineCap = 'round';
                    g.lineWidth = 3;
                    g.beginPath();
                    g.arc(mx, my, r + 7, -Math.PI / 2, -Math.PI / 2 + GTW, GTW < 0);
                    g.stroke();
                    g.lineCap = 'butt';
                }
                g.lineWidth = 1;
                g.globalAlpha = 1;
            }
        }
    }
    for (const f of fsA) {
        if (f.mode != 'fig' && f.mode != 'dial' && f.mode != 'bell')
            continue;
        const rg = G.createRadialGradient(f.x, f.y, 0, f.x, f.y, 30);
        rg.addColorStop(0, 'rgba(255,255,255,.55)');
        rg.addColorStop(1, 'rgba(255,255,255,0)');
        G.globalCompositeOperation = 'lighter';
        G.fillStyle = rg;
        G.fillRect(f.x - 30, f.y - 30, 60, 60);
        G.globalCompositeOperation = 'source-over';
    }
    // ripples
    for (const q of RIPS) {
        const a = (now - q.t) / (q.d * 1000);
        if (a < 0 || a >= 1)
            continue;
        const e = 1 - Math.pow(1 - a, 3);
        g.globalAlpha = q.a * (1 - a);
        g.strokeStyle = '#efedf6';
        g.lineWidth = q.w;
        g.beginPath();
        g.arc(q.x, q.y, q.R * e, 0, TAU);
        g.stroke();
    }
    g.globalAlpha = 1;
}
