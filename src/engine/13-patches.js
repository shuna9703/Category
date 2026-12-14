// patch save/load and breeding
// patch save / load
const snap = () => {
    const t = {};
    for (const k in TM)
        if (k != 'mv')
            t[k] = +TM[k].t.toFixed(4);
    return { v: 1, t, on: Object.assign({}, ON), o: order.slice(), sel, syn: +!!SYN, seq: +!!SEQ, seq2: +!!SEQ2, seq3: +!!SEQ3, pat: PAT.slice(), pat2: PAT2.slice(), pat3: PAT3.slice(), xf: XF.map(Number), xs: XS.map(Number), lf: +!!LF, ls: +!!LS, lsec, selr: RS, ste: +STE, cks: +(CKS < 0) };
};
const msg = t => {
    $('pm').textContent = t;
    clearTimeout(msg.h);
    msg.h = setTimeout(() => $('pm').textContent = '', 2500);
};
function apply(d) {
    if (!d || d.v !== 1 || typeof d.t !== 'object')
        return false;
    for (const k in d.t) {
        const t = +d.t[k];
        if (TM[k] && k != 'mv' && isFinite(t))
            TM[k].set(t);
    }
    if (d.on)
        for (const m in ON)
            ON[m] = d.on[m] ? 1 : 0;
    if (Array.isArray(d.o) && d.o.length == order.length && new Set(d.o).size == order.length && d.o.every(m => m in ON))
        order = d.o.slice();
    draw();
    order.forEach(m => EL[m].sync());
    setSel(Math.max(0, Math.min(SRC.length - 1, d.sel | 0)));
    SYN = !!d.syn;
    $('syn').className = SYN ? 'sel' : '';
    relab();
    sqLoad(d);
    for (let i = 0; i < 11; i++) {
        XF[i] = !!(d.xf && d.xf[i]);
        XS[i] = !!(d.xs && d.xs[i]);
    }
    capXF();
    const xr = [...$('xm').querySelectorAll('.row')];
    [XF, XS].forEach((A, r) => [...(xr[r] ? xr[r].querySelectorAll('button') : [])].forEach((b, i) => b.className = A[i] ? 'sel' : ''));
    LF = !!d.lf;
    LS = !!d.ls;
    $('lfft').className = LF ? 'sel' : '';
    $('lsu').className = LS ? 'sel' : '';
    if (d.selr != null) {
        RS = Math.max(0, Math.min(SRC.length, d.selr | 0));
        $('selr').value = RS;
    }
    if (d.ste != null) {
        STE = !!d.ste;
        $('stb').className = STE ? 'sel' : '';
    }
    if (d.cks != null) {
        CKS = d.cks ? -1 : 1;
        $('cks').className = CKS < 0 ? 'sel' : '';
    }
    if ([1, 2, 4, 8].includes(d.lsec))
        lsec = d.lsec;
    [...lenB.children].forEach((b, i) => b.className = [1, 2, 4, 8][i] == lsec ? 'sel' : '');
    macroReset();
    onApply();
    return true;
}
const SBU = [], sk = i => 'cn_slot_' + i, have = i => {
    try {
        return !!localStorage.getItem(sk(i));
    }
    catch (e) {
        return false;
    }
};
['呼び出し', '保存'].forEach((n, r) => {
    const row = $(r ? 'ps2' : 'ps1'), h = document.createElement('span');
    h.textContent = n;
    h.style.cssText = 'width:60px;color:var(--mu);font-size:11px';
    row.appendChild(h);
    'ABCD'.split('').forEach((c, i) => {
        const b = document.createElement('button');
        b.style.padding = '8px 16px';
        const up = () => b.textContent = (have(i) ? '● ' : '○ ') + c;
        b.onclick = () => {
            try {
                if (r) {
                    localStorage.setItem(sk(i), JSON.stringify(snap()));
                    msg('スロット' + c + 'に保存しました');
                }
                else {
                    const j = localStorage.getItem(sk(i));
                    msg(j && apply(JSON.parse(j)) ? 'スロット' + c + 'を呼び出しました' : 'スロットが空です');
                }
            }
            catch (e) {
                msg('この環境では使えません');
            }
            SBU.forEach(f => f());
        };
        SBU.push(up);
        up();
        row.appendChild(b);
    });
});
$('pex').onclick = async () => {
    try {
        const d = window.claude && await claude.use('downloads');
        if (!d) {
            msg('書き出せません。「コード表示」をお使いください');
            return;
        }
        await d.save({ filename: 'category-patch-' + Date.now() + '.json', data: new Blob([JSON.stringify(snap())], { type: 'application/json' }) });
        msg('書き出しました');
    }
    catch (e) {
        msg('書き出せません');
    }
};
$('pim').onclick = () => $('pf').click();
$('pf').onchange = e => {
    const f = e.target.files[0];
    if (!f)
        return;
    const r = new FileReader();
    r.onload = () => {
        try {
            msg(apply(JSON.parse(r.result)) ? '読み込みました' : '形式が違います');
        }
        catch (x) {
            msg('読み込めません');
        }
    };
    r.readAsText(f);
    e.target.value = '';
};
$('pcd').onclick = () => {
    const t = $('pj');
    t.value = JSON.stringify(snap());
    t.focus();
    t.select();
};
$('pap').onclick = () => {
    try {
        msg(apply(JSON.parse($('pj').value)) ? '適用しました' : '形式が違います');
    }
    catch (x) {
        msg('読み込めません');
    }
};
const DEF = snap();
$('pdef').onclick = () => {
    apply(DEF);
    msg('初期化');
};
// breeding
let KID = [];
const gauss = () => {
    let u = 0;
    for (let i = 0; i < 4; i++)
        u += Math.random();
    return (u - 2) * 1.73;
};
const msg2 = t => {
    $('bm').textContent = t;
    clearTimeout(msg2.h);
    msg2.h = setTimeout(() => $('bm').textContent = '', 2500);
};
[$('b1'), $('b2')].forEach((e, j) => {
    [['now', 'いまの音'], ['0', 'A'], ['1', 'B'], ['2', 'C'], ['3', 'D'], ['rnd', 'ランダムなパッチ']].forEach(([v, l]) => e.add(new Option(l, v)));
    e.value = j ? 'rnd' : 'now';
});
function rndPatch() {
    const t = {};
    for (const k in TM)
        if (k != 'mv')
            t[k] = Math.random();
    const on = {};
    order.forEach(m => on[m] = Math.random() < .6 ? 1 : 0);
    return { v: 1, t, on, o: order.slice().sort(() => Math.random() - .5), sel: Math.random() * SRC.length | 0, syn: 0, seq: 0, pat: PAT.map(() => Math.random() * 3 | 0), xf: XF.map(() => +(Math.random() < .1)), xs: XS.map(() => +(Math.random() < .1)), lf: 0, ls: 0, lsec, selr: Math.random() * (SRC.length + 1) | 0, ste: 1, cks: +(Math.random() < .3) };
}
const parent = v => {
    if (v == 'now')
        return snap();
    if (v == 'rnd')
        return rndPatch();
    try {
        const j = localStorage.getItem(sk(+v));
        return j ? JSON.parse(j) : null;
    }
    catch (e) {
        return null;
    }
};
function breed(a, b, mu) {
    const pk = (x, y) => Math.random() < .5 ? x : y, fl = (v, p) => Math.random() < p ? 1 - v : v, c = { v: 1, t: {}, on: {} };
    for (const k in TM) {
        if (k == 'mv')
            continue;
        const x = a.t[k] ?? b.t[k] ?? .5, y = b.t[k] ?? a.t[k] ?? .5, r = Math.random();
        let v = r < .4 ? x : r < .8 ? y : (x + y) / 2;
        if (Math.random() < mu)
            v += gauss() * .25;
        if (Math.random() < mu * .12)
            v = Math.random();
        c.t[k] = Math.max(0, Math.min(1, v));
    }
    for (const m in ON)
        c.on[m] = fl(+!!pk(a.on && a.on[m], b.on && b.on[m]), mu * .3);
    const oa = Array.isArray(a.o) ? a.o : order, ob = Array.isArray(b.o) ? b.o : order, i0 = Math.random() * oa.length | 0, i1 = i0 + (Math.random() * (oa.length - i0) | 0), mid = oa.slice(i0, i1 + 1), rest = ob.filter(m => !mid.includes(m));
    c.o = rest.slice(0, i0).concat(mid, rest.slice(i0));
    if (Math.random() < mu) {
        const p = Math.random() * c.o.length | 0, q = Math.random() * c.o.length | 0;
        [c.o[p], c.o[q]] = [c.o[q], c.o[p]];
    }
    c.sel = Math.random() < mu * .4 ? Math.random() * SRC.length | 0 : pk(a.sel, b.sel) | 0;
    c.syn = pk(a.syn, b.syn) | 0;
    c.seq = pk(a.seq, b.seq) | 0;
    c.seq2 = pk(a.seq2, b.seq2) | 0;
    c.seq3 = pk(a.seq3, b.seq3) | 0;
    ['pat', 'pat2', 'pat3'].forEach((n, j) => c[n] = Array.from({ length: 16 }, (_, i) => Math.random() < mu * .25 ? Math.random() * 3 | 0 : pk(a[n] && a[n][i], b[n] && b[n][i]) ?? (j == 2 ? 1 : 0)));
    ['xf', 'xs'].forEach(n => c[n] = Array.from({ length: 11 }, (_, i) => fl(+!!pk(a[n] && a[n][i], b[n] && b[n][i]), mu * .2)));
    c.lf = fl(+!!pk(a.lf, b.lf), mu * .1);
    c.ls = fl(+!!pk(a.ls, b.ls), mu * .1);
    c.lsec = pk(a.lsec, b.lsec);
    c.selr = Math.random() < mu * .3 ? Math.random() * (SRC.length + 1) | 0 : pk(a.selr, b.selr) ?? 2;
    c.ste = pk(a.ste, b.ste) ?? 1;
    c.cks = pk(a.cks, b.cks) ?? 0;
    return c;
}
const kids = $('kids');
let GEN = 0, RATE = [], CUR = -1, ANN = 0, muGet = () => $('bmu').value / 100;
const stars = n => n ? '★'.repeat(n) : '☆';
const kInfo = () => {
    $('bgn').textContent = GEN ? '世代 ' + GEN + ' · ★付き ' + RATE.filter(r => r > 0).length + '/6' : '';
};
function showKids() {
    kids.innerHTML = '';
    KID.forEach((d, i) => {
        const w = document.createElement('div');
        w.style.cssText = 'display:flex;gap:2px';
        const a = document.createElement('button'), r = document.createElement('button');
        a.textContent = (GEN > 1 && i == 0 ? '♛ ' : '') + '子' + (i + 1);
        a.style.cssText = 'flex:1;margin:0;padding:9px 4px';
        a.className = i == CUR ? 'sel' : '';
        a.onclick = () => {
            CUR = i;
            apply(d);
            showKids();
        };
        r.textContent = stars(RATE[i]);
        r.style.cssText = 'margin:0;padding:9px 6px';
        r.onclick = () => {
            RATE[i] = (RATE[i] + 1) % 4;
            r.textContent = stars(RATE[i]);
            kInfo();
        };
        w.append(a, r);
        kids.appendChild(w);
    });
    kInfo();
}
function firstGen() {
    const a = parent($('b1').value), b = parent($('b2').value);
    if (!a || !b) {
        msg2('空のスロットです');
        return;
    }
    const mu = muGet();
    KID = Array.from({ length: 6 }, () => breed(a, b, mu));
    GEN = 1;
    RATE = KID.map(() => 0);
    CUR = -1;
    showKids();
    msg2('第1世代');
}
function nextGen() {
    if (!KID.length) {
        msg2('まず「子を産む」を押してください');
        return;
    }
    const w = RATE.map(r => r * r), tot = w.reduce((x, y) => x + y, 0);
    if (!tot) {
        msg2('★を付けてから押してください');
        return;
    }
    const pick = () => {
        let r = Math.random() * tot;
        for (let i = 0; i < w.length; i++) {
            r -= w[i];
            if (r <= 0 && w[i] > 0)
                return i;
        }
        return w.indexOf(Math.max(...w));
    };
    const best = RATE.indexOf(Math.max(...RATE)), mu = muGet(), nk = [KID[best]];
    while (nk.length < 6)
        nk.push(breed(KID[pick()], KID[pick()], mu));
    KID = nk;
    GEN++;
    RATE = KID.map(() => 0);
    CUR = -1;
    if (ANN) {
        $('bmu').value = Math.max(3, Math.round($('bmu').value * .88));
        $('bmu').oninput();
    }
    showKids();
    msg2('第' + GEN + '世代');
}
$('bgo').onclick = firstGen;
$('bnx').onclick = nextGen;
$('bnl').onclick = function () {
    ANN = !ANN;
    this.className = ANN ? 'sel' : '';
};
$('bmu').oninput = () => $('bmv').textContent = $('bmu').value + '%';
$('bmv').textContent = $('bmu').value + '%';
