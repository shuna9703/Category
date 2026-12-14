// automatic selection: features, scoring, archive, reference sounds
// auto selection (EVOLVE)
const EVS = [], evs = $('evs');
let EVO = 0, evI = 0, evT0 = 0, evAcc = null, evPrev = null, evSc = [], evHist = [], evTimer, bestEver = null, CYC = 0, EVCH = 1, evRot = -1, CYN = 0, evRef = null;
evs.innerHTML = '<div style="color:var(--mu);font-size:11px;margin-top:4px">右に動かすとその性質を好み、左に動かすと避けます</div>';
function evSl(l, v, mn, mx) {
    const lab = document.createElement('label'), b = document.createElement('b'), r = document.createElement('input');
    lab.style.cssText = 'display:block;color:var(--mu);font-size:11px';
    b.style.cssText = 'float:right;color:var(--fg);font-weight:normal';
    lab.textContent = l;
    lab.appendChild(b);
    r.type = 'range';
    r.min = mn;
    r.max = mx;
    r.value = v;
    r.oninput = () => b.textContent = r.value;
    b.textContent = v;
    evs.append(lab, r);
    EVS.push(r);
}
[['荒さ(高域)', 50], ['重さ(低域)', 30], ['動き(変化)', 50], ['広がり(左右)', 30], ['密度(厚み)', 40], ['周期性(規則)', -20], ['クリップ率', 0], ['お手本への近さ(お手本の追加後に有効)', 0]].forEach(([l, v]) => evSl(l, v, -100, 100));
evSl('1体あたりの試聴(秒)', 4, 2, 12);
evSl('最大世代', 10, 3, 40);
const evsl = $('evsl');
[['x', '保存しない'], ['0', 'スロットAに保存'], ['1', 'スロットBに保存'], ['2', 'スロットCに保存'], ['3', 'スロットDに保存'], ['rot', 'A→Dへ順に保存']].forEach(([v, l]) => evsl.add(new Option(l, v)));
evsl.value = '3';
const rfs = $('rfs');
['A', 'B', 'C', 'D'].forEach((l, i) => rfs.add(new Option('スロット ' + l, i)));
$('evch').className = 'sel';
$('evch').onclick = function () {
    EVCH = !EVCH;
    this.className = EVCH ? 'sel' : '';
    if (!EVCH) {
        CYC = 0;
        $('evcy').className = '';
    }
};
$('evcy').onclick = function () {
    CYC = !CYC;
    this.className = CYC ? 'sel' : '';
    if (CYC) {
        EVCH = 1;
        $('evch').className = 'sel';
    }
};
const fa_ = new Float32Array(512), ta_ = new Float32Array(1024), tl_ = new Float32Array(1024), tr_2 = new Float32Array(1024), BAND = new Uint8Array(512);
{
    const e = [1];
    for (let j = 1; j <= 16; j++)
        e[j] = Math.max(e[j - 1] + 1, Math.round(Math.pow(511, j / 16)));
    e[16] = 512;
    for (let j = 0; j < 16; j++)
        for (let k = e[j]; k < e[j + 1] && k < 512; k++)
            BAND[k] = j;
}
function evFeatCore(ta, fa, tl, trr, prev, cr, bh) {
    let ss = 0, sa = 0, mxA = 1e-9;
    for (let i = 0; i < 1024; i++) {
        const v = ta[i], a = Math.abs(v);
        ss += v * v;
        sa += a;
        if (a > mxA)
            mxA = a;
    }
    const rms = Math.sqrt(ss / 1024), thick = Math.min(1, sa / 1024 / mxA * 1.6);
    let best = 0;
    for (let lag = 24; lag <= 480; lag++) {
        let sm = 0;
        for (let i = 0; i + lag < 1024; i++)
            sm += ta[i] * ta[i + lag];
        const v = sm / ((ss + 1e-12) * (1 - lag / 1024));
        if (v > best)
            best = v;
    }
    const kl = Math.ceil(150 / bh), kh = Math.floor(3000 / bh), cur = new Float32Array(512), bE = new Float64Array(16);
    let tot = 0, lo = 0, hi = 0, fl = 0, am = 0, mxd = -200, occ = 0;
    for (let k = 1; k < 512; k++)
        if (fa[k] > mxd)
            mxd = fa[k];
    for (let k = 1; k < 512; k++) {
        const p = Math.pow(10, fa[k] / 10);
        tot += p;
        bE[BAND[k]] += p;
        if (k < kl)
            lo += p;
        if (k >= kh)
            hi += p;
        if (fa[k] > mxd - 40)
            occ++;
        const a = Math.sqrt(p);
        cur[k] = a;
        am += a;
        if (prev)
            fl += Math.abs(a - prev[k]);
    }
    let sxy = 0, sxx = 0, syy = 0;
    for (let i = 0; i < 1024; i++) {
        sxy += tl[i] * trr[i];
        sxx += tl[i] * tl[i];
        syy += trr[i] * trr[i];
    }
    return { rms, hi: tot > 0 ? hi / tot : 0, lo: tot > 0 ? lo / tot : 0, fl: am > 0 ? fl / am : 0, w: 1 - Math.abs(sxy / Math.sqrt(sxx * syy + 1e-12)), den: .6 * occ / 511 + .4 * thick, per: Math.max(0, Math.min(1, best)), clip: cr, sp: Array.from(bE, v => tot > 0 ? v / tot : 0), cur };
}
function evFeat() {
    an.getFloatTimeDomainData(ta_);
    an.getFloatFrequencyData(fa_);
    anL.getFloatTimeDomainData(tl_);
    anR.getFloatTimeDomainData(tr_2);
    const cr = clipT > 0 ? clipN / clipT : 0;
    clipN = 0;
    clipT = 0;
    const f = evFeatCore(ta_, fa_, tl_, tr_2, evPrev, cr, ctx.sampleRate / an.fftSize);
    evPrev = f.cur;
    return f;
}
function evMean() {
    const n = Math.max(1, evAcc.n), m = {};
    ['rms', 'hi', 'lo', 'fl', 'w', 'den', 'per', 'clip'].forEach(k => m[k] = evAcc[k] / n);
    m.sp = Array.from(evAcc.sp, v => v / n);
    return m;
}
const evF7 = m => [m.hi, m.lo, Math.tanh(2 * m.fl), m.w, m.den, m.per, Math.min(1, m.clip * 2)];
function evSim(F7, sp, ref) {
    let d = 0;
    for (let i = 0; i < 7; i++)
        d += Math.abs(F7[i] - ref.F7[i]);
    let l1 = 0;
    for (let j = 0; j < 16; j++)
        l1 += Math.abs(sp[j] - ref.sp[j]);
    return .5 * (1 - d / 7) + .5 * (1 - l1 / 2);
}
function evScore(m) {
    const F = evF7(m), w = EVS.slice(0, 8).map(r => +r.value);
    if (evRef)
        F.push(evSim(F, m.sp, evRef));
    else {
        F.push(.5);
        w[7] = 0;
    }
    const ws = w.reduce((x, y) => x + Math.abs(y), 0);
    let sc = ws ? w.reduce((x, y, i) => x + Math.abs(y) * (y > 0 ? F[i] : 1 - F[i]), 0) / ws : 1;
    return sc * Math.min(1, m.rms / .04);
}
function evLoad(i) {
    CUR = i;
    apply(KID[i]);
    showKids();
    evT0 = Date.now();
    evAcc = { n: 0, s: 0, rms: 0, hi: 0, lo: 0, fl: 0, w: 0, den: 0, per: 0, clip: 0, sp: new Float32Array(16) };
    evPrev = null;
}
function evDraw() {
    const g = $('evc').getContext('2d');
    g.clearRect(0, 0, 600, 80);
    if (!evHist.length)
        return;
    const n = Math.max(evHist.length, 2), mx = Math.max(.05, ...evHist.map(h => h[0]));
    [[0, '--ac'], [1, '--mu']].forEach(([j, col]) => {
        g.strokeStyle = getComputedStyle($('evc')).getPropertyValue(col).trim();
        g.lineWidth = 2;
        g.beginPath();
        evHist.forEach((h, i) => {
            const x = 10 + i / (n - 1) * 580, y = 70 - h[j] / mx * 60;
            i ? g.lineTo(x, y) : g.moveTo(x, y);
        });
        g.stroke();
    });
}
function evDone() {
    const b = bestEver;
    if (!b)
        return;
    CYN++;
    apply(b.kid);
    const sl = $('evsl').value;
    let slot = -1;
    if (sl == 'rot') {
        evRot = (evRot + 1) % 4;
        slot = evRot;
    }
    else if (sl != 'x')
        slot = +sl;
    if (slot >= 0) {
        try {
            localStorage.setItem(sk(slot), JSON.stringify(b.kid));
            SBU.forEach(f => f());
        }
        catch (e) {
            slot = -1;
        }
    }
    $('evm').textContent = '完了 · 最高 ' + b.sc.toFixed(2) + (slot >= 0 ? ' → ' + 'ABCD'[slot] : '');
    msg2(slot >= 0 ? 'スロット' + 'ABCD'[slot] + 'に保存しました' : '最優秀の個体を呼び出しました');
    if (EVCH)
        autoStart(true, { n: CYN, sc: b.sc, kid: b.kid });
}
function evStop(fin) {
    EVO = 0;
    clearInterval(evTimer);
    $('evgo').textContent = '🧪 自動淘汰を開始';
    if (fin)
        evDone();
    else
        $('evm').textContent = '停止';
}
function evFinishGen() {
    const idx = evSc.map((s, i) => i).sort((a, b) => evSc[b] - evSc[a]);
    RATE = KID.map(() => 0);
    idx.forEach((i, r) => RATE[i] = [3, 2, 2, 1, 1, 0][r] || 0);
    evHist.push([evSc[idx[0]], evSc.reduce((x, y) => x + y, 0) / evSc.length]);
    evDraw();
    if (GEN >= +EVS[9].value) {
        evStop(1);
        return;
    }
    nextGen();
    evSc = [];
    evI = 0;
    evLoad(0);
}
function evStep() {
    if (!EVO)
        return;
    const now = Date.now(), dur = EVS[8].value * 1000, st = dur * .35;
    if (evI >= KID.length) {
        evFinishGen();
        return;
    }
    const t = now - evT0;
    if (t >= st) {
        if (!evAcc.s) {
            evAcc.s = 1;
            clipN = 0;
            clipT = 0;
            evPrev = null;
        }
        else {
            const f = evFeat();
            evAcc.n++;
            for (const k in f) {
                if (k == 'sp') {
                    for (let j = 0; j < 16; j++)
                        evAcc.sp[j] += f.sp[j];
                }
                else
                    evAcc[k] += f[k];
            }
        }
    }
    if (t >= dur) {
        const m = evMean();
        const sc = evScore(m);
        evSc[evI] = sc;
        if (!bestEver || sc > bestEver.sc)
            bestEver = { sc, kid: KID[evI] };
        evI++;
        if (evI < KID.length)
            evLoad(evI);
    }
    $('evm').textContent = '世代 ' + GEN + '/' + EVS[9].value + ' · 子 ' + Math.min(evI + 1, KID.length) + '/' + KID.length + (evHist.length ? ' · 最高 ' + evHist[evHist.length - 1][0].toFixed(2) : '');
}
async function evStart(keepRef) {
    if (EVO) {
        evStop(0);
        return;
    }
    if (refBusy) {
        msg2('お手本を測定中です');
        return;
    }
    if (!KID.length) {
        firstGen();
        if (!KID.length)
            return;
    }
    if (!run)
        await $('go').onclick.call($('go'));
    if (auto)
        stopAuto(0);
    if (+EVS[7].value != 0 && !evRef)
        msg2('お手本を追加してください');
    an.smoothingTimeConstant = .2;
    EVO = 1;
    evSc = [];
    evHist = [];
    bestEver = null;
    $('evgo').textContent = '■ 自動淘汰を停止';
    evI = 0;
    evLoad(0);
    evTimer = setInterval(evStep, 100);
}
function evCycle() {
    const a = bestEver ? bestEver.kid : snap(), b = rndPatch(), mu = Math.max(.25, muGet());
    KID = Array.from({ length: 6 }, (_, i) => i ? breed(a, b, mu) : a);
    GEN = 1;
    RATE = KID.map(() => 0);
    CUR = -1;
    showKids();
    evStart(true);
}
$('evgo').onclick = () => evStart(false);
// archive: auto-record each cycle
let ARC = 1, mr2 = null, ch2 = [], arTimer = 0;
const RECS = [];
[['30', '30秒'], ['60', '1分'], ['180', '3分'], ['0', '全体']].forEach(([v, l]) => $('evrl').add(new Option(l, v)));
$('evrl').value = '60';
$('evrc').className = 'sel';
$('evrc').onclick = function () {
    ARC = !ARC;
    this.className = ARC ? 'sel' : '';
};
function arcStop() {
    clearTimeout(arTimer);
    if (mr2 && mr2.state == 'recording') {
        try {
            mr2.stop();
        }
        catch (e) { }
    }
}
function arcStart(info) {
    arcStop();
    if (!rd || typeof MediaRecorder == 'undefined')
        return;
    ch2 = [];
    let m;
    try {
        m = new MediaRecorder(rd.stream);
    }
    catch (e) {
        return;
    }
    mr2 = m;
    const t0 = Date.now();
    m.ondataavailable = e => {
        if (e.data && e.data.size)
            ch2.push(e.data);
    };
    m.onstop = () => {
        const ty = m.mimeType || 'audio/webm', blob = new Blob(ch2, { type: ty });
        $('arm').textContent = RECS.length + '件';
        if (blob.size < 500)
            return;
        arAdd({ blob, ext: /mp4/.test(ty) ? 'mp4' : 'webm', info, dur: (Date.now() - t0) / 1000, at: new Date() });
    };
    m.start();
    const lim = +$('evrl').value;
    if (lim > 0)
        arTimer = setTimeout(arcStop, lim * 1000);
    $('arm').textContent = '● 録音中';
}
function arAdd(it) {
    it.url = URL.createObjectURL(it.blob);
    RECS.unshift(it);
    while (RECS.length > 10) {
        const o = RECS.pop();
        try {
            URL.revokeObjectURL(o.url);
        }
        catch (e) { }
    }
    $('arm').textContent = RECS.length + '件';
    arRender();
}
function arRender() {
    const L = $('arl');
    L.innerHTML = '';
    RECS.forEach(it => {
        const w = document.createElement('div');
        w.style.cssText = 'margin-top:6px;padding:6px;background:var(--bg);border-radius:6px';
        const t = document.createElement('div');
        t.style.cssText = 'font-size:11px;color:var(--mu)';
        t.textContent = '第' + it.info.n + '周 · 最高 ' + it.info.sc.toFixed(2) + ' · ' + fmt(it.dur) + ' · ' + it.at.toTimeString().slice(0, 5);
        const a = document.createElement('audio');
        a.controls = true;
        a.src = it.url;
        a.style.cssText = 'width:100%;margin-top:4px';
        const r = document.createElement('div'), b1 = document.createElement('button'), b2 = document.createElement('button');
        r.className = 'row';
        b1.textContent = '⬇ 保存 .' + it.ext;
        b1.onclick = async () => {
            try {
                const d = window.claude && await claude.use('downloads');
                if (!d) {
                    $('arm').textContent = '保存できません';
                    return;
                }
                await d.save({ filename: 'category-cycle-' + it.info.n + '-' + Date.now() + '.' + it.ext, data: it.blob });
            }
            catch (e) {
                $('arm').textContent = '保存できません';
            }
        };
        b2.textContent = '↺ この音を呼び出す';
        b2.onclick = () => {
            apply(it.info.kid);
            msg2('呼び出しました');
        };
        r.append(b1, b2);
        w.append(t, a, r);
        L.appendChild(w);
    });
}
$('arclr').onclick = () => {
    arcStop();
    RECS.forEach(o => {
        try {
            URL.revokeObjectURL(o.url);
        }
        catch (e) { }
    });
    RECS.length = 0;
    arRender();
    $('arm').textContent = '';
};
// reference from an audio file
let evFileRef = null, fft1k = null;
function evShowRef() {
    const r = evRef;
    $('evrfv').textContent = r ? '目標の特徴: ' + ['荒さ', '重さ', '動き', '広がり', '密度', '周期性', 'クリップ'].map((l, i) => l + Math.round(r.F7[i] * 100)).join(' ') : '';
}
function mkFft(N) {
    const bits = Math.round(Math.log2(N)), rv = new Uint16Array(N), wc = new Float32Array(N / 2), ws = new Float32Array(N / 2);
    for (let i = 0; i < N; i++) {
        let r = 0;
        for (let b = 0; b < bits; b++)
            r |= ((i >> b) & 1) << (bits - 1 - b);
        rv[i] = r;
    }
    for (let i = 0; i < N / 2; i++) {
        wc[i] = Math.cos(2 * Math.PI * i / N);
        ws[i] = -Math.sin(2 * Math.PI * i / N);
    }
    return (re, im) => {
        for (let i = 0; i < N; i++) {
            const j = rv[i];
            if (j > i) {
                let t = re[i];
                re[i] = re[j];
                re[j] = t;
                t = im[i];
                im[i] = im[j];
                im[j] = t;
            }
        }
        for (let len = 2; len <= N; len <<= 1) {
            const h = len >> 1, st = N / len;
            for (let i = 0; i < N; i += len)
                for (let j = 0; j < h; j++) {
                    const a = i + j, b = a + h, u = wc[j * st], v = ws[j * st], xr = re[b] * u - im[b] * v, xi = re[b] * v + im[b] * u;
                    re[b] = re[a] - xr;
                    im[b] = im[a] - xi;
                    re[a] += xr;
                    im[a] += xi;
                }
        }
    };
}
const BW = new Float32Array(1024);
for (let i = 0; i < 1024; i++)
    BW[i] = .42 - .5 * Math.cos(2 * Math.PI * i / 1023) + .08 * Math.cos(4 * Math.PI * i / 1023);
function frameFeat(c0, c1, p, sr, prev, fa, ta, tl, tr) {
    let cc = 0;
    for (let j = 0; j < 1024; j++) {
        const a = c0[p + j], b = c1[p + j];
        tl[j] = a;
        tr[j] = b;
        ta[j] = .5 * (a + b);
        if (a >= .98 || a <= -.98)
            cc++;
        if (b >= .98 || b <= -.98)
            cc++;
    }
    const re = new Float32Array(1024), im = new Float32Array(1024);
    for (let j = 0; j < 1024; j++)
        re[j] = ta[j] * BW[j];
    fft1k(re, im);
    for (let k = 0; k < 512; k++)
        fa[k] = 10 * Math.log10((re[k] * re[k] + im[k] * im[k]) / 1048576 + 1e-20);
    return evFeatCore(ta, fa, tl, tr, prev, cc / 2048, sr / 1024);
}
async function evAnalyze(buf, name, prog) {
    if (!fft1k)
        fft1k = mkFft(1024);
    const sr = buf.sampleRate, n = buf.length, c0 = buf.getChannelData(0), c1 = buf.numberOfChannels > 1 ? buf.getChannelData(1) : c0, gap = Math.round(sr * .1), span = n - gap - 1025;
    if (span < sr * 1.5)
        throw new Error('音が短すぎます(2秒以上にしてください)');
    const P = Math.min(240, Math.floor(span / (sr * .25))), acc = { rms: 0, hi: 0, lo: 0, fl: 0, w: 0, den: 0, per: 0, clip: 0 }, spa = new Float64Array(16), fa = new Float32Array(512), ta = new Float32Array(1024), tl = new Float32Array(1024), tr = new Float32Array(1024);
    for (let i = 0; i < P; i++) {
        const p = Math.floor(i * span / P), A = frameFeat(c0, c1, p, sr, null, fa, ta, tl, tr), B = frameFeat(c0, c1, p + gap, sr, A.cur, fa, ta, tl, tr);
        for (const k in acc)
            acc[k] += B[k];
        B.sp.forEach((v, j) => spa[j] += v);
        if (i % 10 == 9) {
            if (prog)
                prog(Math.round((i + 1) / P * 100));
            await new Promise(r => setTimeout(r, 0));
        }
    }
    const m = {};
    for (const k in acc)
        m[k] = acc[k] / P;
    m.sp = Array.from(spa, v => v / P);
    return { F7: evF7(m), sp: m.sp, name, dur: n / sr };
}
async function evFileLoad(file) {
    if (!file)
        return;
    const fm = $('evrfm');
    if (file.size > 8e6) {
        fm.textContent = 'ファイルが大きすぎます(8MBまで。使う部分だけを切り出してください)';
        return;
    }
    fm.textContent = '読み込み中…';
    const mine = !ctx, dc = ctx || new (window.AudioContext || window.webkitAudioContext)();
    try {
        const ab = await file.arrayBuffer(), buf = await new Promise((res, rej) => dc.decodeAudioData(ab, res, rej));
        evFileRef = await evAnalyze(buf, file.name, pc => {
            fm.textContent = '解析中 ' + pc + '%';
        });
        refPush({ name: file.name.slice(0, 16), F7: evFileRef.F7, sp: evFileRef.sp, w: 50 });
        fm.textContent = '';
    }
    catch (e) {
        fm.textContent = e && e.message && e.message.indexOf('短') >= 0 ? e.message : '読み込めません(ファイル形式をご確認ください)';
    }
    if (mine) {
        try {
            dc.close();
        }
        catch (e) { }
    }
}
$('evfb').onclick = () => $('evfl').click();
$('evfl').onchange = e => {
    const f = e.target.files[0];
    e.target.value = '';
    evFileLoad(f);
};
// multiple references (interpolation)
const REFS = [];
function xfSync() {
    const f = $('rfx');
    if (f && REFS.length == 2)
        f.value = Math.round(100 * REFS[1].w / Math.max(1, REFS[0].w + REFS[1].w));
}
function refPush(it) {
    if (REFS.length >= 4) {
        msg2('お手本は4つまでです');
        return;
    }
    REFS.push(it);
    if (+EVS[7].value == 0) {
        EVS[7].value = 60;
        EVS[7].oninput();
    }
    refRender();
    refUpdate();
}
function refUpdate() {
    const T = REFS.reduce((a, r) => a + r.w, 0);
    if (!REFS.length || T <= 0) {
        evRef = null;
        evShowRef();
        return;
    }
    const F7 = Array(7).fill(0), sp = Array(16).fill(0);
    REFS.forEach(r => {
        const k = r.w / T;
        r.F7.forEach((v, i) => F7[i] += v * k);
        r.sp.forEach((v, j) => sp[j] += v * k);
    });
    evRef = { F7, sp };
    evShowRef();
}
function refRender() {
    const L = $('rfl');
    L.innerHTML = '';
    REFS.forEach((r, i) => {
        const w = document.createElement('div'), t = document.createElement('div'), nm = document.createElement('span'), x = document.createElement('button'), sm = document.createElement('div'), s = document.createElement('input');
        w.style.cssText = 'margin-top:4px;padding:4px 6px;background:var(--bg);border-radius:6px';
        t.style.cssText = 'display:flex;justify-content:space-between;align-items:center;font-size:11px';
        nm.textContent = String.fromCharCode(65 + i) + ' · ' + r.name;
        x.textContent = '✕';
        x.style.cssText = 'padding:2px 8px;margin:0';
        x.onclick = () => {
            REFS.splice(i, 1);
            refRender();
            refUpdate();
        };
        t.append(nm, x);
        sm.style.cssText = 'font-size:10px;color:var(--mu)';
        sm.textContent = ['荒さ', '重さ', '動き', '広がり', '密度', '周期性', 'クリップ'].map((l, k) => l + Math.round(r.F7[k] * 100)).join(' ');
        s.type = 'range';
        s.min = 0;
        s.max = 100;
        s.value = r.w;
        s.oninput = () => {
            r.w = +s.value;
            refUpdate();
            xfSync();
        };
        w.append(t, sm, s);
        L.appendChild(w);
    });
    if (REFS.length == 2) {
        const f = document.createElement('div'), s = document.createElement('input');
        f.style.cssText = 'margin-top:6px;font-size:11px;color:var(--mu)';
        f.textContent = 'A ⇄ B の補間';
        s.type = 'range';
        s.min = 0;
        s.max = 100;
        s.id = 'rfx';
        s.value = Math.round(100 * REFS[1].w / Math.max(1, REFS[0].w + REFS[1].w));
        s.oninput = () => {
            REFS[0].w = 100 - s.value;
            REFS[1].w = +s.value;
            [...L.querySelectorAll('input[type=range]')].forEach((q, k) => {
                if (k < 2)
                    q.value = REFS[k].w;
            });
            refUpdate();
        };
        f.appendChild(s);
        L.appendChild(f);
    }
}
async function refMeasure(patch, label) {
    if (EVO) {
        msg2('淘汰中はお手本を追加できません');
        return;
    }
    if (refBusy)
        return;
    if (REFS.length >= 4) {
        msg2('お手本は4つまでです');
        return;
    }
    refBusy = 1;
    try {
        if (!run)
            await $('go').onclick.call($('go'));
        if (auto)
            stopAuto(0);
        const keep = snap(), dur = +EVS[8].value * 1000, wait = ms => new Promise(r => setTimeout(r, ms)), fm = $('evrfm');
        fm.textContent = '測定中…';
        apply(patch);
        an.smoothingTimeConstant = .2;
        await wait(dur * .35);
        clipN = 0;
        clipT = 0;
        evPrev = null;
        const acc = { n: 0, rms: 0, hi: 0, lo: 0, fl: 0, w: 0, den: 0, per: 0, clip: 0, sp: new Float32Array(16) }, t0 = Date.now();
        while (Date.now() - t0 < dur * .65) {
            await wait(100);
            const f = evFeat();
            acc.n++;
            for (const k in f) {
                if (k == 'sp')
                    f.sp.forEach((v, j) => acc.sp[j] += v);
                else if (k != 'cur')
                    acc[k] += f[k];
            }
        }
        apply(keep);
        const n = Math.max(1, acc.n), m = {};
        ['rms', 'hi', 'lo', 'fl', 'w', 'den', 'per', 'clip'].forEach(k => m[k] = acc[k] / n);
        m.sp = Array.from(acc.sp, v => v / n);
        fm.textContent = '';
        refPush({ name: label, F7: evF7(m), sp: m.sp, w: 50 });
    }
    finally {
        refBusy = 0;
    }
}
$('rfn').onclick = () => refMeasure(snap(), 'いまの音');
$('rfsb').onclick = () => {
    const i = +$('rfs').value;
    let p = null;
    try {
        const j = localStorage.getItem(sk(i));
        p = j ? JSON.parse(j) : null;
    }
    catch (e) { }
    if (!p) {
        msg2('スロットが空です');
        return;
    }
    refMeasure(p, 'スロット ' + 'ABCD'[i]);
};
