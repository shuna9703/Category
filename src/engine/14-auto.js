// auto performance, stereo UI and goniometer
// auto performance
const AX = new Set(['mv', 'rg', 'bpm', 'lv', 'lsp']), AT = TL.filter(t => !AX.has(t.s[0]));
let auto = 0, aStart = 0, aEnd = 0, aDur = 0, aNext = 0, aTk = 0, aStruct = 1, aSpeed = () => .2 + $('asp').value / 100 * 2.8, aSpread = () => .04 + $('aiw').value / 100 * .5;
const aCen = [], aTgt = [], aNx = [], aLs = [], aHold = [], aW = [], fmt = t => (t / 60 | 0) + ':' + String(t % 60 | 0).padStart(2, '0');
const adB = $('adur');
[['∞', 0], ['3分', 3], ['10分', 10], ['30分', 30]].forEach(([n, m], i) => {
    const b = document.createElement('button');
    b.textContent = n;
    b.className = i ? '' : 'sel';
    b.onclick = () => {
        aDur = m;
        [...adB.children].forEach(c => c.className = c == b ? 'sel' : '');
    };
    adB.appendChild(b);
});
$('ast').className = 'sel';
$('ast').onclick = function () {
    aStruct = !aStruct;
    this.className = aStruct ? 'sel' : '';
};
const asv = () => {
    $('asv').textContent = $('asp').value;
    $('aiv').textContent = $('aiw').value;
};
$('asp').oninput = asv;
$('aiw').oninput = asv;
asv();
const DRV = ['乱数', 'ロジスティック', 'Hénon', 'Lorenz', 'Rössler', 'Thomas'], aXs = [], aYs = [], aRW = [];
let aDrv = 0, aKap = .85, FS = [1, 1, 1];
function aInit() {
    const now = Date.now();
    AT.forEach((T, i) => {
        aCen[i] = T.t;
        aTgt[i] = T.t;
        aLs[i] = T.t;
        aNx[i] = now + Math.random() * 3000;
        aHold[i] = 0;
        aW[i] = .3 + Math.random() * .7;
        aXs[i] = .1 + Math.random() * .8;
        aYs[i] = 0;
        if (!aRW[i]) {
            const v = [0, 0, 0].map(() => gauss()), n = Math.hypot(...v) || 1;
            aRW[i] = v.map(x => x / n);
        }
    });
}
function flowStep(sp) {
    const id = aDrv == 3 ? 0 : aDrv == 4 ? 1 : 2, F = FLW[id], n = Math.max(1, Math.round(3 * sp)), h = id == 0 ? .008 : id == 1 ? .02 : .05;
    FP = F.p(aKap);
    for (let q = 0; q < n; q++)
        RK4(F.f, FS, h, 0);
    if (!FS.every(v => Math.abs(v) < F.b))
        FS = F.i.slice();
    return [F.x(FS), F.y(FS), F.z(FS)];
}
const adc = $('adv'), adg = adc.getContext('2d'), trail = [];
function aDraw(p) {
    trail.push(p);
    if (trail.length > 140)
        trail.shift();
    adg.clearRect(0, 0, 600, 110);
    if (trail.length < 2)
        return;
    adg.strokeStyle = getComputedStyle(adc).getPropertyValue('--ac').trim();
    adg.lineWidth = 1.5;
    adg.beginPath();
    trail.forEach((q, i) => {
        const x = (Math.max(-1, Math.min(1, q[0])) * .5 + .5) * 600, y = (.5 - Math.max(-1, Math.min(1, q[1])) * .5) * 110;
        i ? adg.lineTo(x, y) : adg.moveTo(x, y);
    });
    adg.stroke();
}
const adr = $('adr');
DRV.forEach((n, i) => {
    const b = document.createElement('button');
    b.textContent = n;
    b.style.cssText = 'padding:7px 8px;font-size:11px;margin:1px';
    b.className = i ? '' : 'sel';
    b.onclick = () => {
        aDrv = i;
        FS = i == 4 ? [1, 1, .1] : i == 5 ? [1, .1, 0] : [1, 1, 1];
        trail.length = 0;
        [...adr.children].forEach(c => c.className = c == b ? 'sel' : '');
    };
    adr.appendChild(b);
});
$('ack').oninput = () => {
    aKap = $('ack').value / 100;
    $('akv').textContent = $('ack').value;
};
$('akv').textContent = $('ack').value;
function autoEvent() {
    const r = Math.random();
    if (r < .28) {
        const m = order[Math.random() * order.length | 0], n = order.filter(x => ON[x]).length;
        if (!ON[m] || n > 2) {
            ON[m] = ON[m] ? 0 : 1;
            EL[m].sync();
        }
    }
    else if (r < .46) {
        const i = Math.random() * (order.length - 1) | 0;
        [order[i], order[i + 1]] = [order[i + 1], order[i]];
        draw();
    }
    else if (r < .6)
        setSel(Math.random() * SRC.length | 0);
    else if (r < .78) {
        const i = Math.random() * 3 | 0, T = PT[i];
        for (let n = 0; n < 3; n++)
            T[Math.random() * 16 | 0] = Math.random() * 3 | 0;
        if (!sqOn(i) && Math.random() < .5) {
            const o = trk;
            trk = i;
            trkOn();
            trk = o;
        }
        paint();
        sqUp();
    }
    else if (r < .9) {
        const A = Math.random() < .5 ? XF : XS, i = Math.random() * 11 | 0;
        A[i] = !A[i];
        if (A === XF && A[i] && nOn(XF) > XFMAX)
            A[i] = false;
        const xr = [...$('xm').querySelectorAll('.row')];
        [XF, XS].forEach((B, j) => [...(xr[j] ? xr[j].querySelectorAll('button') : [])].forEach((b, k) => b.className = B[k] ? 'sel' : ''));
    }
    else if (KID.length) {
        apply(KID[Math.random() * KID.length | 0]);
        aInit();
    }
}
function stopAuto(end) {
    auto = 0;
    AG = 1;
    arcStop();
    $('ago').textContent = '▶ 自動演奏';
    $('am').textContent = end ? '終了' : '';
    if (end && run)
        $('go').onclick.call($('go'));
}
function aTick() {
    if (!auto)
        return;
    const now = Date.now(), sp = aSpeed(), sd = aSpread();
    aTk++;
    const nrm = aDrv >= 3 ? flowStep(sp) : null;
    AT.forEach((T, i) => {
        if (i % 2 != aTk % 2)
            return;
        if (Math.abs(T.t - aLs[i]) > 1e-4) {
            aHold[i] = now + 5000;
            aCen[i] = T.t;
            aTgt[i] = T.t;
            aLs[i] = T.t;
            return;
        }
        if (now < aHold[i])
            return;
        let nt;
        if (nrm) {
            const r = Math.max(-1, Math.min(1, (aRW[i][0] * nrm[0] + aRW[i][1] * nrm[1] + aRW[i][2] * nrm[2]) * 1.4));
            nt = Math.max(0, Math.min(1, aCen[i] + r * sd * aW[i] * 1.6));
        }
        else {
            if (now > aNx[i]) {
                let u, tn;
                if (aDrv == 1) {
                    aXs[i] = (3.55 + .45 * aKap) * aXs[i] * (1 - aXs[i]);
                    if (!(aXs[i] > 0 && aXs[i] < 1))
                        aXs[i] = Math.random() * .8 + .1;
                    u = aXs[i] * 2 - 1;
                    tn = aXs[i];
                }
                else if (aDrv == 2) {
                    const hx = aXs[i], n = 1 - (1 + .4 * aKap) * hx * hx + aYs[i];
                    aYs[i] = .3 * hx;
                    aXs[i] = Math.abs(n) < 3 ? n : .1;
                    u = Math.max(-1, Math.min(1, aXs[i] / 1.3));
                    tn = Math.max(0, Math.min(1, (aYs[i] + .4) / .8));
                }
                else {
                    u = Math.random() * 2 - 1;
                    tn = Math.random();
                }
                aTgt[i] = Math.max(0, Math.min(1, aCen[i] + u * sd * aW[i]));
                aNx[i] = now + (1200 + 7000 * tn) / sp;
            }
            nt = T.t + (aTgt[i] - T.t) * (1 - Math.exp(-.16 * sp * .9));
        }
        if (Math.abs(nt - T.t) > .0008) {
            T.set(nt);
            aLs[i] = T.t;
        }
    });
    aDraw(nrm ? [nrm[0], nrm[2]] : [AT[0].t * 2 - 1, AT[1].t * 2 - 1]);
    if (aStruct && now > aNext && (!SYN || cstep == 0)) {
        autoEvent();
        aNext = now + (9000 + Math.random() * 16000) / sp;
    }
    let tx = fmt((now - aStart) / 1000);
    if (aEnd) {
        const rem = (aEnd - now) / 1000;
        tx += ' / ' + fmt((aEnd - aStart) / 1000);
        if (rem < 8)
            AG = Math.max(0, rem / 8);
        if (rem <= 0) {
            if (CYC) {
                stopAuto(0);
                evCycle();
            }
            else
                stopAuto(1);
            return;
        }
    }
    $('am').textContent = tx;
}
setInterval(aTick, 80);
async function autoStart(rec, info) {
    if (auto) {
        stopAuto(0);
        return;
    }
    if (!run)
        await $('go').onclick.call($('go'));
    aInit();
    auto = 1;
    aStart = Date.now();
    aEnd = aDur ? aStart + aDur * 60000 : (CYC ? aStart + 300000 : 0);
    aNext = aStart + 8000;
    AG = 1;
    $('ago').textContent = '■ 自動演奏を停止';
    if (rec && ARC)
        arcStart(info);
}
$('ago').onclick = () => autoStart(false);
// stereo UI + goniometer
const stb = $('stb');
stb.className = 'sel';
stb.onclick = () => {
    STE = !STE;
    stb.className = STE ? 'sel' : '';
};
const sr_ = $('selr');
['左と同じ'].concat(SRC).forEach((n, i) => sr_.add(new Option(n, i)));
sr_.value = RS;
sr_.onchange = () => {
    RS = +sr_.value;
};
(function () {
    const c = $('gon'), g = c.getContext('2d'), dL = new Float32Array(1024), dR = new Float32Array(1024), st2 = getComputedStyle($('gon'));
    let pkv = .1;
    (function f() {
        requestAnimationFrame(f);
        if (!DECK)
            return;
        g.globalAlpha = .25;
        g.fillStyle = st2.getPropertyValue('--card').trim();
        g.fillRect(0, 0, 300, 300);
        g.globalAlpha = 1;
        g.strokeStyle = st2.getPropertyValue('--mu').trim();
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(150, 10);
        g.lineTo(150, 290);
        g.moveTo(10, 150);
        g.lineTo(290, 150);
        g.stroke();
        if (!anL)
            return;
        anL.getFloatTimeDomainData(dL);
        anR.getFloatTimeDomainData(dR);
        let m = .02, sLR = 0, sL2 = 0, sR2 = 0;
        for (let i = 0; i < 1024; i++) {
            m = Math.max(m, Math.abs(dL[i]), Math.abs(dR[i]));
            sLR += dL[i] * dR[i];
            sL2 += dL[i] * dL[i];
            sR2 += dR[i] * dR[i];
        }
        pkv = pkv * .9 + m * .1;
        const k = 130 / pkv;
        g.fillStyle = st2.getPropertyValue('--ac').trim();
        for (let i = 0; i < 1024; i += 2) {
            const x = 150 + (dR[i] - dL[i]) * .7071 * k, y = 150 - (dL[i] + dR[i]) * .7071 * k;
            g.fillRect(x - 1, y - 1, 2, 2);
        }
        $('gcor').textContent = '相関 ' + (sLR / Math.sqrt(sL2 * sR2 + 1e-12)).toFixed(2);
    })();
})();
// conjugate sign
$('cks').onclick = function () {
    CKS = -CKS;
    this.className = CKS < 0 ? 'sel' : '';
};
