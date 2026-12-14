// deck visuals: ridge terrain and scope
function ridge(g, W, H, rows, ac, a2, bg2, fg) {
    const n = rows.length, NB = rows[0].length, hb = PAL.h + (PAL.dyn || 0), L = PAL.d ? 62 : 48;
    for (let r = n - 1; r >= 0; r--) {
        const d = n > 1 ? r / (n - 1) : 0, xs = W * (1 - .42 * d), x0 = (W - xs) / 2, yb = H * (.96 - .6 * d), A = H * (.5 - .3 * d), row = rows[r], lg = g.createLinearGradient(x0, 0, x0 + xs, 0);
        lg.addColorStop(0, hs(hb, 92, L));
        lg.addColorStop(.35, hs(hb + 55, 92, L));
        lg.addColorStop(.7, hs(hb + 110, 92, L));
        lg.addColorStop(1, hs(hb + 170, 92, L));
        g.beginPath();
        g.moveTo(x0, yb);
        for (let j = 0; j < NB; j++)
            g.lineTo(x0 + j / (NB - 1) * xs, yb - row[j] * A);
        g.lineTo(x0 + xs, yb);
        g.closePath();
        if (r == 0) {
            g.globalAlpha = .55;
            g.fillStyle = lg;
        }
        else {
            g.globalAlpha = 1;
            g.fillStyle = bg2;
        }
        g.fill();
        g.beginPath();
        for (let j = 0; j < NB; j++) {
            const x = x0 + j / (NB - 1) * xs, y = yb - row[j] * A;
            j ? g.lineTo(x, y) : g.moveTo(x, y);
        }
        g.strokeStyle = r == 0 ? fg : lg;
        g.globalAlpha = r == 0 ? .95 : Math.max(.14, .95 - .9 * d);
        g.lineWidth = r == 0 ? 1.6 : 1.2;
        g.stroke();
    }
    g.globalAlpha = 1;
}
function scope() {
    const c = $('sc'), g = c.getContext('2d'), W = c.width, H = c.height, d = new Float32Array(1024), u = new Uint8Array(an.frequencyBinCount), NB = 56, RW = 15, live = new Float32Array(NB), hist = [], rg = [], hdr = $('top'), bgE = $('bgglow'), st = getComputedStyle(document.documentElement);
    let lvS = 0, bsS = 0, fr = 0, dynS = 0;
    for (let j = 0; j < NB; j++) {
        const a = Math.max(1, Math.round(Math.pow(511, j / NB))), b = Math.max(a + 1, Math.round(Math.pow(511, (j + 1) / NB)));
        rg.push([a, Math.min(511, b)]);
    }
    (function f() {
        requestAnimationFrame(f);
        if (!DECK)
            return;
        an.getFloatTimeDomainData(d);
        an.getByteFrequencyData(u);
        fr++;
        const ac = st.getPropertyValue('--ac').trim(), a2 = st.getPropertyValue('--ac2').trim(), fg = st.getPropertyValue('--fg').trim(), bg2 = st.getPropertyValue('--bg2').trim();
        for (let j = 0; j < NB; j++) {
            let m = 0;
            for (let k = rg[j][0]; k < rg[j][1]; k++)
                if (u[k] > m)
                    m = u[k];
            live[j] = m / 255;
        }
        let cs_ = 0, cw_ = 0;
        for (let k = 1; k < 512; k++) {
            const w = u[k];
            cs_ += w * Math.log2(k + 1);
            cw_ += w;
        }
        dynS += (Math.max(-70, Math.min(70, ((cw_ > 0 ? cs_ / cw_ / 9 : .6) - .6) * 180)) - dynS) * .06;
        PAL.dyn = dynS;
        if (fr % 3 == 0) {
            hist.unshift(Float32Array.from(live));
            if (hist.length > RW - 1)
                hist.pop();
        }
        g.clearRect(0, 0, W, H);
        let ss = 0;
        g.lineWidth = 1.2;
        g.strokeStyle = fg;
        g.globalAlpha = .3;
        g.beginPath();
        for (let i = 0; i < 1024; i++) {
            const x = i * W / 1024, y = H * .3 - d[i] * H * .28;
            ss += d[i] * d[i];
            i ? g.lineTo(x, y) : g.moveTo(x, y);
        }
        g.stroke();
        g.globalAlpha = 1;
        ridge(g, W, H, [live].concat(hist), ac, a2, bg2, fg);
        const rms = Math.sqrt(ss / 1024);
        let bs = 0;
        for (let k = 1; k <= 6; k++)
            bs += u[k];
        bs /= 1530;
        lvS = Math.max(rms, lvS * .92);
        bsS = Math.max(bs, bsS * .85);
        hdr.style.setProperty('--lv', Math.min(1, rms * 7).toFixed(2));
        bgE.style.opacity = (.3 + Math.min(.7, lvS * 9)).toFixed(2);
        bgE.style.transform = 'scale(' + (1 + bsS * .16).toFixed(3) + ')';
        if (fr % 3 == 0) {
            const h = PAL.h + dynS, dk = PAL.d, sa = PALS[PI].sat, hh = ((h % 360) + 360) % 360, gl = hs(h, 95, dk ? 60 : 45, dk ? .45 : .3), hst = hdr.style;
            hst.setProperty('--ac', hs(h, sa, dk ? 62 : 47));
            hst.setProperty('--ac2', hs(h + 34, Math.min(98, sa + 4), dk ? 60 : 50));
            hst.setProperty('--glow', gl);
            hst.setProperty('--on', hh > 45 && hh < 190 ? '#0b0d14' : '#fff');
            bgE.style.setProperty('--glow', gl);
            bgE.style.setProperty('--cy', hs(h + 170, 90, 60, .14));
        }
        const r = pad.clientWidth, h2 = pad.clientHeight;
        dot.style.left = TM[px.value].t * r + 'px';
        dot.style.top = (1 - TM[py.value].t) * h2 + 'px';
    })();
}
setInterval(() => {
    const r = pad.clientWidth, h = pad.clientHeight;
    dot.style.left = TM[px.value].t * r + 'px';
    dot.style.top = (1 - TM[py.value].t) * h + 'px';
}, 100);
