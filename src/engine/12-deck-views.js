// attractor view, category diagram, recorder, looper, S² pad, morphism matrix, sequencer
// attractor view (3-D, perspective, slowly rotating; drag sideways to turn it)
(function () {
    const c = $('at'), g = c.getContext('2d'), W = c.width, H = c.height, st = getComputedStyle(document.documentElement), FL = new Set([2, 5, 14, 15, 17, 18, 19, 20, 21, 22, 23, 24]), N = 1500, PX = new Float32Array(N), PY = new Float32Array(N), PS = new Float32Array(N), PV = new Uint8Array(N);
    let yaw = 0, vy = 0, drag = 0, lx0 = 0, OX = 0, OY = 0, OS = 0;
    c.style.touchAction = 'pan-y';
    c.onpointerdown = e => {
        drag = 1;
        lx0 = e.clientX;
        c.setPointerCapture(e.pointerId);
    };
    c.onpointermove = e => {
        if (drag) {
            vy = (e.clientX - lx0) * .008;
            yaw += vy;
            lx0 = e.clientX;
        }
    };
    c.onpointerup = c.onpointercancel = () => drag = 0;
    (function f() {
        requestAnimationFrame(f);
        if (!DECK)
            return;
        const now = Date.now() / 1000;
        if (!drag) {
            vy *= .95;
            yaw += .004 + vy;
        }
        const pitch = .42 + .1 * Math.sin(now * .23), cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cam = 3.4, R = 104;
        const pr = (x, y, z) => {
            const x1 = x * cy + z * sy, z1 = -x * sy + z * cy, y1 = y * cp - z1 * sp, z2 = y * sp + z1 * cp, s = cam / (cam + z2);
            OX = W / 2 + x1 * s * R;
            OY = H / 2 + 4 - y1 * s * R;
            OS = s;
        };
        g.clearRect(0, 0, W, H);
        g.strokeStyle = st.getPropertyValue('--mu').trim();
        g.lineWidth = 1;
        for (let k = -3; k <= 3; k++) {
            g.globalAlpha = .3;
            g.beginPath();
            pr(k * .5, -.95, -1.5);
            g.moveTo(OX, OY);
            pr(k * .5, -.95, 1.5);
            g.lineTo(OX, OY);
            pr(-1.5, -.95, k * .5);
            g.moveTo(OX, OY);
            pr(1.5, -.95, k * .5);
            g.lineTo(OX, OY);
            g.stroke();
        }
        g.globalAlpha = 1;
        for (let i = 0; i < N; i++) {
            const idx = (tw - N + i) & 4095, j = idx * 2, x = tr[j], y = tr[j + 1];
            if (x === 0 && y === 0) {
                PV[i] = 0;
                continue;
            }
            let z = tz3[idx];
            if (z !== z)
                z = tr[((idx - 9) & 4095) * 2];
            pr(x, y, z);
            PX[i] = OX;
            PY[i] = OY;
            PS[i] = OS;
            PV[i] = 1;
        }
        const hue = (Date.now() / 28 + (PAL.dyn || 0) * 2) % 360, line = FL.has(sel), dep = s => Math.max(0, Math.min(1, (s - .62) / .7));
        if (line) {
            for (let i = 0; i < N - 1; i += 12) {
                const e = Math.min(i + 12, N - 1), mid = Math.min(i + 6, N - 1);
                if (!PV[mid])
                    continue;
                const d = dep(PS[mid]);
                g.beginPath();
                let on = 0;
                for (let k = i; k <= e; k++) {
                    if (!PV[k]) {
                        on = 0;
                        continue;
                    }
                    if (!on) {
                        g.moveTo(PX[k], PY[k]);
                        on = 1;
                    }
                    else {
                        const k0 = k - 1;
                        if (PV[k0])
                            g.quadraticCurveTo(PX[k0], PY[k0], (PX[k0] + PX[k]) / 2, (PY[k0] + PY[k]) / 2);
                        else
                            g.lineTo(PX[k], PY[k]);
                    }
                }
                g.strokeStyle = 'hsl(' + ((hue + i * .12) % 360).toFixed(0) + ',95%,' + (46 + 16 * d).toFixed(0) + '%)';
                g.globalAlpha = .25 + .75 * d;
                g.lineWidth = .7 + 2.2 * d;
                g.stroke();
            }
        }
        else {
            for (let i = 0; i < N; i++) {
                if (!PV[i])
                    continue;
                const d = dep(PS[i]), sz = 1.2 + 2.6 * d;
                g.fillStyle = 'hsl(' + ((hue + i * .12) % 360).toFixed(0) + ',95%,' + (46 + 16 * d).toFixed(0) + '%)';
                g.globalAlpha = .2 + .8 * d;
                g.fillRect(PX[i] - sz / 2, PY[i] - sz / 2, sz, sz);
            }
        }
        g.globalAlpha = 1;
    })();
})();
// category diagram
const SH = { fuzz: 'Fz', mix: 'Mix', pitch: 'Pit', su2: 'SU₂', spec: 'FFT', fork: 'Δ∇', gate: 'Gate', lie: 'SO₃', fold: 'Fold', cheb: 'Tₙ', padic: '|n|ₚ', xor: '⊕', crush: 'Crsh', ring: '⊗', trace: 'Tr' };
let sig = '';
let dm = null, dc = null, dx = 0, pvo = null, sx = 0;
function dg() {
    const ord = pvo || order, s = sel + ord.map(m => m + ON[m]).join() + (dm ? dm + (dx | 0) : '');
    if (s == sig)
        return;
    sig = s;
    const ST = 600 / ((pvo || order).length + 2), W = ST * .72, G = ST - W, Y = 52, H = 34, cy = Y + H / 2, mk = (i, c) => '<marker id="' + i + '" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L8,4L0,8z" class="' + c + '"/></marker>';
    const box = (m, x, gh) => {
        const on = !SH[m] || ON[m];
        return '<g' + (SH[m] && !gh ? ' data-m="' + m + '"' : '') + '><rect x="' + x + '" y="' + Y + '" width="' + W + '" height="' + H + '" rx="6" class="bx ' + (gh || !on ? 'off' : 'on') + '"/>' + (gh ? '' : '<text x="' + (x + W / 2) + '" y="' + (cy + 5) + '" text-anchor="middle" style="font-size:' + Math.min(11, W / 2.6).toFixed(1) + 'px" class="' + (on ? 'tw' : 'tx') + '">' + (SH[m] || m) + '</text>' + (on ? '' : '<text x="' + (x + W / 2) + '" y="' + (Y + H + 14) + '" text-anchor="middle" class="tx sm">id</text>') + '<circle cx="' + x + '" cy="' + cy + '" r="3.5" class="a1"/><circle cx="' + (x + W) + '" cy="' + cy + '" r="3.5" class="a1"/>') + '</g>';
    };
    let h = '<defs>' + mk('m1', 'a1') + mk('m2', 'a2') + '</defs>', top = '';
    ['S'].concat(ord, ['♪']).forEach((m, i) => {
        const x = i * (W + G);
        if (i)
            h += '<path d="M' + (x - G + 1) + ',' + cy + ' Q' + (x - G / 2) + ',' + (cy + 14) + ' ' + (x - 1) + ',' + cy + '" class="ar" marker-end="url(#m1)"/>';
        if (m == dm) {
            h += box(m, x, 1);
            top = box(m, dx - W / 2, 0);
        }
        else
            h += box(m, x, 0);
        if (m == 'trace' && ON.trace && m != dm)
            h += '<path d="M' + (x + W - 8) + ',' + Y + ' C' + (x + W + 16) + ',4 ' + (x - 16) + ',4 ' + (x + 8) + ',' + Y + '" class="ar tr" marker-end="url(#m2)"/>';
    });
    h += top;
    const a = ord.filter(m => ON[m]).reverse().map(m => SH[m]);
    h += '<text x="0" y="126" class="fm">Out = ' + a.concat(['S']).join(' ∘ ') + '</text><text x="0" y="144" class="fm">S = ' + SRC[sel] + '　(順序で結果が変わります。箱をつかんで動かせます)</text>';
    $('dg').innerHTML = h;
}
const sv = $('dg'), sxp = e => {
    const r = sv.getBoundingClientRect();
    return (e.clientX - r.left) * 600 / r.width;
};
sv.onpointerdown = e => {
    const g = e.target.closest('[data-m]');
    if (!g)
        return;
    dc = g.dataset.m;
    sx = sxp(e);
    sv.setPointerCapture(e.pointerId);
};
sv.onpointermove = e => {
    if (!dc)
        return;
    const x = sxp(e);
    if (!dm) {
        if (Math.abs(x - sx) < 8)
            return;
        dm = dc;
    }
    dx = x;
    const i = Math.max(0, Math.min(order.length - 1, Math.round((x - .36 * 600 / (order.length + 2)) / (600 / (order.length + 2))) - 1));
    pvo = order.filter(m => m != dm);
    pvo.splice(i, 0, dm);
    dg();
};
const endD = ok => {
    if (dc && !dm && ok) {
        ON[dc] = !ON[dc];
        EL[dc].sync();
    }
    if (dm && ok && pvo) {
        order = pvo;
        draw();
    }
    dm = dc = pvo = null;
    sig = '';
    dg();
};
sv.onpointerup = () => endD(1);
sv.onpointercancel = () => endD(0);
setInterval(dg, 200);
dg();
// record
let mr, ch = [], t0, tt, lastRec;
$('rec').onclick = async function () {
    if (mr && mr.state == 'recording') {
        mr.stop();
        return;
    }
    if (!run)
        await $('go').onclick.call($('go'));
    ch = [];
    try {
        mr = new MediaRecorder(rd.stream);
    }
    catch (e) {
        cpuNote('この環境では録音できません');
        return;
    }
    mr.ondataavailable = e => e.data.size && ch.push(e.data);
    mr.onstop = () => {
        clearInterval(tt);
        this.textContent = '● 録音';
        const ty = mr.mimeType || 'audio/webm';
        lastRec = { b: new Blob(ch, { type: ty }), ext: /mp4/.test(ty) ? 'mp4' : 'webm' };
        showRec();
    };
    mr.start();
    t0 = Date.now();
    tt = setInterval(() => {
        const q = (Date.now() - t0) / 1000 | 0;
        this.textContent = '■ ' + (q / 60 | 0) + ':' + String(q % 60).padStart(2, '0');
    }, 250);
};
function showRec() {
    const r = $('rl');
    r.hidden = false;
    r.innerHTML = '<div class="hd">録音</div>';
    const a = document.createElement('audio');
    a.controls = true;
    a.src = URL.createObjectURL(lastRec.b);
    a.style.width = '100%';
    const b = document.createElement('button');
    b.textContent = '⬇ 保存 .' + lastRec.ext;
    b.onclick = async () => {
        try {
            const d = window.claude && await claude.use('downloads');
            if (!d) {
                b.textContent = 'この環境では保存できません';
                return;
            }
            await d.save({ filename: 'category-rec-' + Date.now() + '.' + lastRec.ext, data: lastRec.b });
        }
        catch (e) { }
    };
    r.append(a, b);
}
const NK = ['mv', 'dr', 'hc', 'br', 'rg'];
setInterval(() => {
    const r = P.rg;
    if (r < .02 || Math.random() > r * .7)
        return;
    for (let n = 0; n < 1 + (r * 3 | 0); n++) {
        const t = TL[Math.random() * TL.length | 0];
        if (!NK.includes(t.s[0]))
            t.set(Math.random());
    }
}, 100);
// loop
let lsec = 2;
const lenB = $('ll');
[1, 2, 4, 8].forEach(n => {
    const b = document.createElement('button');
    b.textContent = n + 's';
    b.className = n == 2 ? 'sel' : '';
    b.onclick = () => {
        lsec = n;
        [...lenB.children].forEach(c => c.className = c == b ? 'sel' : '');
    };
    lenB.appendChild(b);
});
const lstart = async (m) => {
    if (!run)
        await $('go').onclick.call($('go'));
    if (m == 1) {
        llen = Math.min(lb.length - 1, Math.round(SYN ? lsec * 240 / P.bpm * sr() : lsec * sr()));
        lw = 0;
        lp = 0;
        lm = SYN ? 4 : 1;
    }
    else if (m == 3 && (lm == 2 || lm == 3)) {
        lod = 0;
        lm = 3;
    }
};
$('lcap').onclick = () => lstart(1);
$('lovr').onclick = () => lstart(3);
$('lstop').onclick = () => {
    if (lm)
        lm = 0;
    else if (llen)
        lm = 2;
};
setInterval(() => {
    $('lst').textContent = ['待機', '● 録音中 ' + ((lw / (llen || 1) * 100) | 0) + '%', '⟳ ループ再生中', '＋重ね録り中', '♩ 次の小節の頭で録音'][lm];
    $('lstop').textContent = lm ? '■ 停止' : '▶ 再開';
}, 200);
// S2 axis pad
let tg = 1, sd = 0;
const spc = $('sp'), sg = spc.getContext('2d'), stl = getComputedStyle(document.documentElement);
[['SU₂', 1], ['SO₃', 2], ['両方', 3]].forEach(([n, v]) => {
    const b = document.createElement('button');
    b.textContent = n;
    b.className = v == 1 ? 'sel' : '';
    b.onclick = () => {
        tg = v;
        [...$('tg').children].forEach(c => c.className = c == b ? 'sel' : '');
    };
    $('tg').appendChild(b);
});
const smv = e => {
    const r = spc.getBoundingClientRect();
    let u = ((e.clientX - r.left) / r.width * 300 - 150) / 146, v = -(((e.clientY - r.top) / r.height * 300 - 150) / 146);
    const m = Math.hypot(u, v);
    if (m > .98) {
        u *= .98 / m;
        v *= .98 / m;
    }
    if (tg & 1) {
        TM.uax.set((u + 1) / 2);
        TM.uay.set((v + 1) / 2);
        if (!ON.su2) {
            ON.su2 = 1;
            EL.su2.sync();
        }
    }
    if (tg & 2) {
        TM.lax.set((u + 1) / 2);
        TM.lay.set((v + 1) / 2);
        if (!ON.lie) {
            ON.lie = 1;
            EL.lie.sync();
        }
    }
};
spc.onpointerdown = e => {
    spc.setPointerCapture(e.pointerId);
    sd = 1;
    smv(e);
};
spc.onpointermove = e => {
    if (sd)
        smv(e);
};
spc.onpointerup = spc.onpointercancel = () => sd = 0;
const qtr = [], cs2 = getComputedStyle(spc);
(function f() {
    requestAnimationFrame(f);
    if (!DECK)
        return;
    const c = 150, R = 146, t = Date.now() / 1000, sp = t * .3, T = .5, cT = Math.cos(T), sT = Math.sin(T), cs = Math.cos(sp), ss = Math.sin(sp), g = sg, ac = cs2.getPropertyValue('--ac').trim(), a2 = cs2.getPropertyValue('--ac2').trim(), mu = stl.getPropertyValue('--mu').trim(), c2 = stl.getPropertyValue('--card2').trim(), b2 = stl.getPropertyValue('--bg2').trim();
    g.clearRect(0, 0, 300, 300);
    const gr = g.createRadialGradient(c - R * .38, c - R * .42, R * .06, c, c, R);
    gr.addColorStop(0, c2);
    gr.addColorStop(1, b2);
    g.fillStyle = gr;
    g.beginPath();
    g.arc(c, c, R, 0, 6.2832);
    g.fill();
    const pf = new Path2D(), pb = new Path2D(), pj = (x, y, z) => {
        const x1 = x * cs + z * ss, z1 = -x * ss + z * cs, y1 = y * cT - z1 * sT, z2 = y * sT + z1 * cT;
        return [c + x1 * R, c - y1 * R, z2];
    }, add = (a, b) => {
        const P = (a[2] + b[2]) > 0 ? pf : pb;
        P.moveTo(a[0], a[1]);
        P.lineTo(b[0], b[1]);
    };
    for (let la = -60; la <= 60; la += 30) {
        const y = Math.sin(la * Math.PI / 180), r = Math.cos(la * Math.PI / 180);
        let pv = pj(r, y, 0);
        for (let k = 1; k <= 40; k++) {
            const l = k / 40 * 6.2832, p = pj(r * Math.cos(l), y, r * Math.sin(l));
            add(pv, p);
            pv = p;
        }
    }
    for (let lo = 0; lo < 180; lo += 30) {
        const l = lo * Math.PI / 180;
        let pv = pj(Math.cos(l) * 0, -1, 0);
        pv = pj(0, -1, 0);
        for (let k = 1; k <= 40; k++) {
            const ph = -1.5708 + k / 40 * 6.2832, p = pj(Math.cos(ph) * Math.cos(l), Math.sin(ph), Math.cos(ph) * Math.sin(l));
            add(pv, p);
            pv = p;
        }
    }
    g.lineWidth = 1;
    g.strokeStyle = mu;
    g.globalAlpha = .1;
    g.stroke(pb);
    g.globalAlpha = .5;
    g.stroke(pf);
    g.globalAlpha = 1;
    g.strokeStyle = mu;
    g.globalAlpha = .6;
    g.beginPath();
    g.arc(c, c, R, 0, 6.2832);
    g.stroke();
    g.globalAlpha = 1;
    const vn = Math.hypot(qx, qy, qz) || 1;
    qtr.push([qx / vn, qy / vn, qz / vn]);
    if (qtr.length > 90)
        qtr.shift();
    for (let i = 0; i < qtr.length; i++) {
        const q = qtr[i], f2 = i / qtr.length, fr = q[2] >= 0;
        g.globalAlpha = (fr ? .75 : .3) * f2;
        g.fillStyle = fr ? ac : a2;
        g.beginPath();
        g.arc(c + q[0] * R, c - q[1] * R, .8 + 2.4 * f2 * (fr ? 1 : .6), 0, 6.2832);
        g.fill();
    }
    g.globalAlpha = 1;
    const tu = (tg & 1) ? P.uax : P.lax, tv = (tg & 1) ? P.uay : P.lay, tz = Math.sqrt(Math.max(0, 1 - tu * tu - tv * tv)), X = c + tu * R, Y = c - tv * R;
    g.strokeStyle = ac;
    g.globalAlpha = .35;
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(c, c);
    g.lineTo(X, Y);
    g.stroke();
    g.globalAlpha = 1;
    const rr = 8 + 5 * tz, pg = g.createRadialGradient(X - rr * .3, Y - rr * .35, 1, X, Y, rr);
    pg.addColorStop(0, '#fff');
    pg.addColorStop(.35, a2);
    pg.addColorStop(1, ac);
    g.shadowColor = ac;
    g.shadowBlur = 14;
    g.fillStyle = pg;
    g.beginPath();
    g.arc(X, Y, rr, 0, 6.2832);
    g.fill();
    g.shadowBlur = 0;
})();
// sync / loop morphisms
const relab = () => [...lenB.children].forEach((b, i) => b.textContent = [1, 2, 4, 8][i] + (SYN ? '小節' : 's'));
$('syn').onclick = function () {
    SYN = !SYN;
    this.className = SYN ? 'sel' : '';
    relab();
};
$('lfft').onclick = function () {
    LF = !LF;
    this.className = LF ? 'sel' : '';
};
$('lsu').onclick = function () {
    LS = !LS;
    this.className = LS ? 'sel' : '';
};
// per-source morphism matrix
const XL = ['カオス', 'OSC', '白色', 'ピンク', 'ブラウン', 'バイオレット', 'クラックル', 'LFSR', 'バイトビート', 'FBFM', '新音源'];
[['FFT', XF], ['SU₂', XS]].forEach(([n, A]) => {
    const r = document.createElement('div');
    r.className = 'row';
    const h = document.createElement('span');
    h.textContent = n;
    h.style.cssText = 'width:34px;color:var(--mu);font-size:11px';
    r.appendChild(h);
    XL.forEach((l, i) => {
        const b = document.createElement('button');
        b.textContent = l;
        b.style.cssText = 'padding:6px 5px;font-size:11px;margin:1px';
        b.onclick = () => {
            if (A === XF && !A[i] && nOn(XF) >= XFMAX) {
                cpuNote('音源ごとの FFT は同時に4つまでです');
                return;
            }
            A[i] = !A[i];
            b.className = A[i] ? 'sel' : '';
        };
        r.appendChild(b);
    });
    $('xm').appendChild(r);
});
// 16-step sequencer: 3 tracks
const TN = ['IMPACT', 'DROP', 'GATE'], PT = [PAT, PAT2, PAT3], tabs = [], SQB = [], sq16 = $('sq16');
let trk = 0;
const sqOn = i => i == 0 ? SEQ : i == 1 ? SEQ2 : SEQ3, sqSet = (i, v) => {
    v = !!v;
    if (i == 0)
        SEQ = v;
    else if (i == 1)
        SEQ2 = v;
    else
        SEQ3 = v;
};
const sqUp = () => {
    tabs.forEach((b, i) => {
        b.className = i == trk ? 'sel' : '';
        b.textContent = (sqOn(i) ? '● ' : '○ ') + TN[i];
    });
    $('seqb').className = sqOn(trk) ? 'sel' : '';
    $('seqb').textContent = sqOn(trk) ? 'ON' : 'OFF';
};
const paint = () => SQB.forEach((b, i) => {
    const v = PT[trk][i];
    b.style.background = v == 2 ? 'linear-gradient(135deg,var(--ac),var(--ac2))' : v == 1 ? 'var(--card2)' : 'var(--bg2)';
    b.style.color = v == 2 ? 'var(--on,#fff)' : v == 1 ? 'var(--fg)' : 'var(--mu)';
    b.style.boxShadow = v == 1 ? 'inset 0 0 0 1.5px var(--ac)' : v == 2 ? '0 0 10px var(--glow)' : 'none';
});
const trkOn = () => {
    sqSet(trk, 1);
    if (trk == 0 && P.iv < .05)
        TM.iv.set(.7);
    if (trk == 1 && P.sbl < .05)
        TM.sbl.set(.7);
    if (trk == 2 && !ON.gate) {
        ON.gate = 1;
        EL.gate.sync();
    }
    sqUp();
};
TN.forEach((n, i) => {
    const b = document.createElement('button');
    b.onclick = () => {
        trk = i;
        paint();
        sqUp();
    };
    tabs.push(b);
    $('sqt').appendChild(b);
});
for (let i = 0; i < 16; i++) {
    const b = document.createElement('button');
    b.textContent = i % 4 ? '·' : i / 4 + 1;
    b.onclick = () => {
        PT[trk][i] = (PT[trk][i] + 1) % 3;
        trkOn();
        paint();
    };
    SQB.push(b);
    sq16.appendChild(b);
}
const PP = { '四つ打ち': [2, 0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 0, 1, 0, 0, 0], 'ブレイク': [2, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 2, 0, 0, 1, 0], '連打': [2, 1, 1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 2, 1, 1, 1], '乱打': null, '消す': null };
Object.keys(PP).forEach(n => {
    const b = document.createElement('button');
    b.textContent = n;
    b.onclick = () => {
        const T = PT[trk];
        if (n == '消す') {
            T.fill(trk == 2 ? 1 : 0);
            sqSet(trk, 0);
            sqUp();
            paint();
            return;
        }
        (PP[n] || Array.from({ length: 16 }, () => Math.random() < .5 ? (Math.random() < .25 ? 2 : 1) : 0)).forEach((v, i) => T[i] = v);
        trkOn();
        paint();
    };
    $('sqp').appendChild(b);
});
$('seqb').onclick = () => {
    if (sqOn(trk)) {
        sqSet(trk, 0);
        sqUp();
    }
    else
        trkOn();
};
function sqLoad(d) {
    SEQ = !!d.seq;
    SEQ2 = !!d.seq2;
    SEQ3 = !!d.seq3;
    [[PAT, d.pat, 0], [PAT2, d.pat2, 0], [PAT3, d.pat3, 1]].forEach(([A, B, df]) => A.forEach((_, i) => A[i] = B && B[i] != null ? Math.max(0, Math.min(2, B[i] | 0)) : df));
    paint();
    sqUp();
}
paint();
sqUp();
setInterval(() => SQB.forEach((b, i) => b.style.outline = i == cstep ? '2px solid var(--ac)' : ''), 40);
