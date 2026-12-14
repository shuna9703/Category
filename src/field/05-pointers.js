// pointer input
// ---- pointers
const plays = () => {
    let n = 0;
    for (const f of PTS.values())
        if (f.mode == 'play')
            n++;
    return n;
};
function pinchStart() {
    const a = [];
    for (const f of PTS.values())
        if (f.mode == 'play')
            a.push(f);
    if (a.length < 2)
        return;
    const p = a[0], q = a[1];
    pinch = { a: p.id, b: q.id, d0: Math.max(24, Math.hypot(q.x - p.x, q.y - p.y)), a0: Math.atan2(q.y - p.y, q.x - p.x), r0: GR, t0: GTW };
}
// a phone may suspend the audio when the page is hidden or a call comes in: wake it with the next touch
function wake() {
    if (run && ctx && ctx.state !== 'running') {
        const w = ctx.resume();
        if (w && w.catch)
            w.catch(() => { });
    }
}
document.addEventListener('visibilitychange', () => {
    if (!document.hidden)
        wake();
});
FC.addEventListener('pointerdown', e => {
    if (!run || DECK)
        return;
    e.preventDefault();
    wake();
    listOpen(0);
    try {
        FC.setPointerCapture(e.pointerId);
    }
    catch (_) { }
    const x = e.clientX, y = e.clientY, now = performance.now();
    let pin = null;
    for (let i = PINS.length - 1; i >= 0; i--) {
        const p = PINS[i];
        if (Math.hypot(p.x * VW - x, p.y * VH - y) < 30) {
            pin = p;
            break;
        }
    }
    const rA = Math.hypot(x - GA.cx, y - GA.cy), bk = pin ? 0 : bellHit(x, y), mode = pin ? 'grab' : bk ? 'bell' : rA <= GA.Rd ? 'fig' : rA <= GA.Ro + 14 ? 'dial' : 'play';
    PTS.set(e.pointerId, { id: e.pointerId, x, y, x0: x, y0: y, t0: now, lt: now, vx: 0, vy: 0, I: .14, tr: [{ x, y, t: now }], lp: [{ x, y }], bk, mode, pin, mv: 0, pinned: 0, pen: e.pointerType == 'pen' ? (e.pressure || 0) : 0, lx: x, ly: y, la: Math.atan2(y - GA.cy, x - GA.cx) });
    if (mode == 'fig') {
        FIG.w = [0, 0, 0];
        FIG.reset = 0;
        if (figs() == 2)
            figPinchStart();
    }
    RIPS.push({ x, y, t: now, d: .6, R: 54, a: .55, w: 1 });
    if (plays() == 2 && !pinch)
        pinchStart();
    else if (plays() > 2)
        pinch = null;
});
FC.addEventListener('pointermove', e => {
    const f = PTS.get(e.pointerId);
    if (!f)
        return;
    const L = e.getCoalescedEvents ? e.getCoalescedEvents() : null, list = L && L.length ? L : [e], pn = performance.now();
    for (const v of list) {
        const x = v.clientX, y = v.clientY;
        let t = v.timeStamp;
        if (!(t > 0) || Math.abs(t - pn) > 1000)
            t = pn;
        const dt = Math.max(4, t - f.lt), ivx = (x - f.x) / dt * 1000, ivy = (y - f.y) / dt * 1000;
        f.vx += (ivx - f.vx) * .5;
        f.vy += (ivy - f.vy) * .5;
        f.x = x;
        f.y = y;
        f.lt = Math.max(f.lt, t);
        f.tr.push({ x, y, t: pn });
        if (f.mode == 'play') {
            const q = f.lp[f.lp.length - 1];
            if (Math.hypot(x - q.x, y - q.y) >= 3) {
                f.lp.push({ x, y });
                if (f.lp.length > 900)
                    f.lp.shift();
            }
        }
    }
    f.mv = Math.max(f.mv, Math.hypot(f.x - f.x0, f.y - f.y0));
    if (f.pen)
        f.pen = e.pressure || f.pen;
    if (f.mode == 'bell') {
        bellTurn(f);
        return;
    }
    if (f.mode == 'fig') {
        if (!FIG.pinch && figs() == 1)
            figTurn(f, pn);
        return;
    }
    if (f.mode == 'dial') {
        dialTurn(f);
        return;
    }
    if (f.mv > 40)
        seen('trace');
    if (f.mode == 'grab' && f.mv > 8) {
        f.pin.x = clamp(f.x / VW, 0, 1);
        f.pin.y = clamp(f.y / VH, 0, 1);
    }
});
function up(e, cancel) {
    const f = PTS.get(e.pointerId);
    if (!f)
        return;
    PTS.delete(e.pointerId);
    const now = performance.now(), dur = now - f.t0;
    if (f.mode == 'bell')
        return;
    if (f.mode == 'fig' || f.mode == 'dial') {
        if (!cancel && f.mode == 'fig' && !f.pinned && f.mv < 10 && dur < 260)
            figTap(f.x, f.y, now);
        if (FIG.pinch && (FIG.pinch.a == f.id || FIG.pinch.b == f.id))
            FIG.pinch = null;
        if (figs() == 2)
            figPinchStart();
        return;
    }
    if (!cancel) {
        if (f.mode == 'grab') {
            if (f.mv < 10 && dur < 350)
                pinDel(f.pin);
        }
        else if (!f.pinned && !(f.mode == 'play' && f.mv > 60 && loopTry(f, now))) {
            const T_ = f.tr, lp = T_[T_.length - 1];
            let q = T_.length - 1;
            while (q > 0 && lp.t - T_[q - 1].t < 95)
                q--;
            const dtq = (lp.t - T_[q].t) / 1000;
            if (dtq > .02) {
                f.vx = (lp.x - T_[q].x) / dtq;
                f.vy = (lp.y - T_[q].y) / dtq;
            }
            const sp = Math.hypot(f.vx, f.vy);
            if (f.mv < 12 && dur < 260)
                tap(f.x, f.y, 1);
            else if (now - f.lt < 110 && sp > Math.max(600, .65 * DIAG()) && f.mv > 36)
                comet(f, sp);
        }
    }
    if (f.tr.length > 2 && !f.loop)
        GHO.push({ tr: f.tr, t: now, I: f.I, h: hueAt(f.x / VW) });
    if (pinch && (pinch.a == f.id || pinch.b == f.id)) {
        pinch = null;
        GRhold = now + 1200;
    }
    if (plays() == 2 && !pinch)
        pinchStart();
}
FC.addEventListener('pointerup', e => up(e, 0));
FC.addEventListener('pointercancel', e => up(e, 1));
FC.addEventListener('lostpointercapture', e => up(e, 1));
FC.addEventListener('contextmenu', e => e.preventDefault());
FC.addEventListener('wheel', e => {
    if (!run || DECK)
        return;
    e.preventDefault();
    const dy = e.deltaMode == 1 ? e.deltaY * 30 : e.deltaY, dx = e.deltaMode == 1 ? e.deltaX * 30 : e.deltaX;
    if (Math.hypot(e.clientX - GA.cx, e.clientY - GA.cy) <= GA.Ro) {
        if (e.shiftKey || Math.abs(dx) > Math.abs(dy))
            TM.k2.set(clamp(BASE.k2 - (e.shiftKey ? dy || dx : dx) / 900, 0, 1));
        else
            TM.k.set(clamp(BASE.k - dy / 900, 0, 1));
        burst = Math.max(burst, performance.now() + 450);
        FIG.vu = performance.now() + 700;
        seen('morph');
        return;
    }
    if (e.shiftKey || Math.abs(dx) > Math.abs(dy))
        GTW = clamp(GTW + (e.shiftKey ? dy || dx : dx) / 320, -3.1, 3.1);
    else
        GR = clamp(GR * Math.pow(2, -dy / 480), .25, 4);
    GRhold = performance.now() + 6000;
    seen('pinch');
}, { passive: false });
addEventListener('gesturestart', e => {
    if (!DECK)
        e.preventDefault();
}, { passive: false });
addEventListener('blur', () => {
    PTS.clear();
    pinch = null;
});
