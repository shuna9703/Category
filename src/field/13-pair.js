// the entangled pair on the sphere
// ---- the entangled pair on the sphere. With stereo on, the spin system is a pair across the two ears: L (Alice) measures along the
// screen's horizontal, R (Bob) along that axis turned by θ in the screen plane — grab either end of R to turn it. Each spin alone is in a
// mixed state (its Bloch vector sinks toward the centre, which glows with the entanglement); what they share is the correlation E ≈ −cos θ.
const bellOn = () => sel === 24 && !!STE;
let bEc = 0;
function bellHit(x, y) {
    if (!bellOn() || !run)
        return 0;
    const sc = GA.Rd * .84, c = Math.cos(BTHT), s = Math.sin(BTHT);
    for (const k of [1, -1])
        if (Math.hypot(x - (GA.cx + k * sc * c), y - (GA.cy - k * sc * s)) < 26)
            return k;
    return 0;
}
function bellTurn(f) {
    let a = Math.atan2(GA.cy - f.y, f.x - GA.cx);
    if (f.bk < 0)
        a += Math.PI;
    BTHT = wrapPi(a);
    seen('bell');
}
function bConc() {
    const ar = BE[0] * BE[6] - BE[1] * BE[7] - (BE[2] * BE[4] - BE[3] * BE[5]), ai = BE[0] * BE[7] + BE[1] * BE[6] - (BE[2] * BE[5] + BE[3] * BE[4]);
    return Math.min(1, 2 * Math.hypot(ar, ai));
}
function qPair(P3, sc, cx, cy, h0) {
    const g = G, bc = hs(h0 + 200, 85, 72), c = Math.cos(BTHT), s = Math.sin(BTHT), o = P3(0, 0, 0);
    if (BXL > 0 && BXR > 0)
        bEc += (BXC / Math.sqrt(BXL * BXR) - bEc) * .12;
    BXL = BXR = BXC = 0;
    const C = bConc(), rg = g.createRadialGradient(cx, cy, 0, cx, cy, sc * .55);
    rg.addColorStop(0, hs(h0 + 200, 90, 70, .42 * C));
    rg.addColorStop(1, hs(h0 + 200, 90, 60, 0));
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = rg;
    g.fillRect(cx - sc * .55, cy - sc * .55, sc * 1.1, sc * 1.1);
    // R's own (reduced) state: its trail and its vector
    g.strokeStyle = bc;
    g.lineWidth = 1;
    g.beginPath();
    for (let i = 0; i < 700; i++) {
        const w = 3 * ((BTW - 700 + i + 1024) & 1023), p = P3(BTB[w], BTB[w + 1], BTB[w + 2]);
        i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]);
    }
    g.globalAlpha = .5;
    g.stroke();
    const wl = 3 * ((BTW - 1) & 1023), pb = P3(BTB[wl], BTB[wl + 1], BTB[wl + 2]);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = .9;
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(o[0], o[1]);
    g.lineTo(pb[0], pb[1]);
    g.stroke();
    // the four arcs of the rim: L's ends and R's ends alternate around it; same-sign arcs warm, opposite-sign arcs cool
    {
        const th = BTHT, P_ = [[0, 1, 0], [Math.PI, -1, 0], [-th, 1, 1], [Math.PI - th, -1, 1]].map(([a, sg, w]) => [((a % TAU) + TAU) % TAU, sg, w]).sort((u, v) => u[0] - v[0]), Rr = sc + 6;
        g.globalCompositeOperation = 'lighter';
        g.lineCap = 'round';
        for (let i = 0; i < 4; i++) {
            const u = P_[i], v = P_[(i + 1) % 4];
            if (u[2] === v[2])
                continue;
            const ag = u[1] === v[1], pr = (1 + (ag ? 1 : -1) * bEc) / 4, e = v[0] + (i == 3 ? TAU : 0);
            if (e - u[0] < .02)
                continue;
            g.strokeStyle = ag ? hs(h0 + 30, 95, 66) : hs(h0 + 200, 90, 68);
            g.globalAlpha = clamp(pr * 2.4, .05, .95);
            g.lineWidth = 2 + 3 * pr * 4 / 2;
            g.beginPath();
            g.arc(cx, cy, Rr, u[0], e);
            g.stroke();
        }
        g.lineCap = 'butt';
        g.globalCompositeOperation = 'source-over';
        g.strokeStyle = bc;
    }
    // R's axis with a handle at each end, and the angle θ from L's axis
    g.globalAlpha = .6;
    g.lineWidth = 1;
    g.setLineDash([3, 4]);
    g.beginPath();
    g.moveTo(cx - sc * c, cy + sc * s);
    g.lineTo(cx + sc * c, cy - sc * s);
    g.stroke();
    g.setLineDash([]);
    for (const k of [1, -1]) {
        const X = cx + k * sc * c, Y = cy - k * sc * s;
        g.globalAlpha = 1;
        g.fillStyle = 'rgba(3,2,8,.85)';
        g.beginPath();
        g.arc(X, Y, 7, 0, TAU);
        g.fill();
        g.strokeStyle = bc;
        g.lineWidth = 1.5;
        g.stroke();
    }
    const ar = sc * .2;
    g.globalAlpha = .8;
    g.lineWidth = 1.1;
    g.beginPath();
    g.arc(cx, cy, ar, 0, -BTHT, BTHT > 0);
    g.stroke();
}
