// per-frame control: fingers to sound
// ---- per-frame control
function update(dt, now) {
    const fs = [];
    let np = 0, nf = 0;
    loopStep(dt, now);
    for (const f of PTS.values()) {
        if (f.mode == 'fig' || f.mode == 'dial' || f.mode == 'bell') {
            nf++;
            if (f.tr.length > 4)
                f.tr.splice(0, f.tr.length - 4);
            if (f.mode == 'fig' && !f.pinned && f.mv < 11 && PTS.size == 1 && now - f.t0 > 640) {
                pinAdd(f);
                f.pinned = 1;
            }
            continue;
        }
        if (f.mode == 'play')
            np++;
        fs.push(f);
        if (now - f.lt > 40) {
            const k = Math.exp(-dt * 10);
            f.vx *= k;
            f.vy *= k;
        }
        let it = Math.pow(Math.min(1, Math.hypot(f.vx, f.vy) / DIAG() / 1.1), .75);
        if (f.pen)
            it = Math.max(it, (f.pen - .15) * 1.25);
        const ti = Math.max(.14, it);
        f.I += (ti - f.I) * (ti > f.I ? .45 : .12);
        while (f.tr.length > 2 && now - f.tr[0].t > 650)
            f.tr.shift();
        if (f.tr.length > 90)
            f.tr.splice(0, f.tr.length - 90);
        if (f.mode == 'play' && !f.pinned && f.mv < 11 && PTS.size == 1 && now - f.t0 > 640) {
            pinAdd(f);
            f.pinned = 1;
        }
    }
    if (pinch) {
        const a = PTS.get(pinch.a), b = PTS.get(pinch.b);
        if (a && b) {
            const d = Math.max(10, Math.hypot(b.x - a.x, b.y - a.y)), an_ = Math.atan2(b.y - a.y, b.x - a.x);
            GR = clamp(pinch.r0 * d / pinch.d0, .25, 4);
            GTW = clamp(pinch.t0 + wrapPi(an_ - pinch.a0), -3.1, 3.1);
            GRhold = now + 1200;
            if (Math.abs(Math.log2(GR / pinch.r0)) > .35 || Math.abs(GTW - pinch.t0) > .5)
                seen('pinch');
        }
        else
            pinch = null;
    }
    if (!pinch && now > GRhold) {
        const k = Math.exp(-dt / 1.7);
        GR = Math.pow(GR, k);
        GTW *= k;
    }
    for (let i = COM.length - 1; i >= 0; i--) {
        const c = COM[i];
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        const dm = Math.exp(-.45 * dt);
        c.vx *= dm;
        c.vy *= dm;
        c.E *= Math.exp(-dt / 6);
        let hit = 0;
        if (c.x < 6) {
            c.x = 12 - c.x;
            c.vx = Math.abs(c.vx) * .88;
            hit = 1;
        }
        else if (c.x > VW - 6) {
            c.x = 2 * (VW - 6) - c.x;
            c.vx = -Math.abs(c.vx) * .88;
            hit = 1;
        }
        if (c.y < 6) {
            c.y = 12 - c.y;
            c.vy = Math.abs(c.vy) * .88;
            hit = 1;
        }
        else if (c.y > VH - 6) {
            c.y = 2 * (VH - 6) - c.y;
            c.vy = -Math.abs(c.vy) * .88;
            hit = 1;
        }
        if (hit) {
            c.E *= .84;
            bounce(c);
        }
        c.tr.push({ x: c.x, y: c.y });
        if (c.tr.length > 28)
            c.tr.shift();
        if (c.E < .06 || (Math.hypot(c.vx, c.vy) < 25 && now - c.t > 1500))
            COM.splice(i, 1);
    }
    let ws = 0, wx = 0, wy = 0, rl = 0, tws = 0, I = 0, src = 0;
    if (fs.length) {
        let sx = 0, sy = 0;
        for (const f of fs) {
            if (f.mode == 'grab') {
                sx += f.pin.x * VW;
                sy += f.pin.y * VH;
            }
            else {
                sx += f.x;
                sy += f.y;
            }
            I = Math.max(I, f.I);
        }
        wx += 3 * sx / fs.length / VW;
        wy += 3 * sy / fs.length / VH;
        rl += 3 * Math.log2(GR);
        tws += 3 * GTW;
        ws += 3;
        src = 1;
    }
    for (const c of COM) {
        const w = 1.6 * c.E, ci = Math.min(1, Math.pow(Math.hypot(c.vx, c.vy) / DIAG() / 1.1, .75)) * c.E + .12 * c.E;
        wx += w * c.x / VW;
        wy += w * c.y / VH;
        rl += w * Math.log2(c.r);
        tws += w * c.tw;
        ws += w;
        I = Math.max(I, ci);
        src = 1;
    }
    for (const L of LOOPS) {
        const w = 1.3 * Math.min(1, L.rem / .4 + .2);
        wx += w * L.mx / VW;
        wy += w * L.my / VH;
        rl += w * Math.log2(GR);
        tws += w * GTW;
        ws += w;
        I = Math.max(I, .22);
        src = 1;
    }
    figStep(dt, now, nf);
    const wk = walkStep(dt);
    walkFig(dt, nf);
    if (wk) {
        wx += wk.x;
        wy += wk.y;
        rl += Math.log2(wk.r);
        tws += wk.tw;
        ws += 1;
        I = Math.max(I, wk.I * (.75 + .25 * Math.min(1, Math.abs(hnv) * 1.5)));
        src = 1;
    }
    if (ws > 0) {
        TG.x = wx / ws;
        TG.y = wy / ws;
        TG.r = Math.pow(2, rl / ws);
        TG.tw = tws / ws;
    }
    else {
        TG.r = GR;
        TG.tw = GTW;
    }
    TG.I = src ? I : 0;
    if (nf || figSpin() > .3)
        src = 1;
    const a1 = 1 - Math.exp(-dt / .035), a2 = 1 - Math.exp(-dt / .12), a3 = 1 - Math.exp(-dt / .28);
    gs.x += (TG.x - gs.x) * a1;
    gs.y += (TG.y - gs.y) * a1;
    gs.I += (TG.I - gs.I) * (TG.I > gs.I ? Math.min(1, 2 * a2) : a3);
    gs.r *= Math.pow(TG.r / gs.r, a2);
    gs.tw += (TG.tw - gs.tw) * a2;
    gs.W += ((np >= 3 ? Math.min(1, (np - 2) * .7) : 0) - gs.W) * a2;
    gs.T += ((fs.length ? 1 : 0) - gs.T) * a2;
    if (np >= 3)
        seen('wall');
    const keep = SUST || auto || EVO || SEQ || SEQ2 || SEQ3 || lm > 0, bu = now < burst;
    if (fs.length || nf) {
        PAtk = .005;
        PRel = .45;
    }
    else if (src) {
        PAtk = .02;
        PRel = .45;
    }
    else if (keep && !bu)
        PAtk = .25;
    PET = (src || bu || keep) ? 1 : 0;
    if (run && (src || keep || bu || PEv > .002)) {
        GMAP(gs);
        GACT = 1;
    }
    else
        release();
    for (let i = RIPS.length - 1; i >= 0; i--)
        if (now - RIPS[i].t > RIPS[i].d * 1000)
            RIPS.splice(i, 1);
    for (let i = GHO.length - 1; i >= 0; i--)
        if (now - GHO[i].t > 900)
            GHO.splice(i, 1);
    for (let i = CMP.length - 1; i >= 0; i--)
        if (now - CMP[i].t > 1800)
            CMP.splice(i, 1);
    qUpdate(dt, now, fs);
    return fs;
}
