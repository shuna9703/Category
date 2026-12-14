// idle visual, tabs, simple mode, palette restore, CPU notes
// idle visual (before ignition): a slow ridge terrain
(function () {
    const c = $('sc'), g = c.getContext('2d'), st = getComputedStyle(document.documentElement);
    let t = 0;
    (function f() {
        if (an)
            return;
        requestAnimationFrame(f);
        if (!DECK)
            return;
        t += .02;
        const ac = st.getPropertyValue('--ac').trim(), a2 = st.getPropertyValue('--ac2').trim(), fg = st.getPropertyValue('--fg').trim(), bg2 = st.getPropertyValue('--bg2').trim();
        const rows = Array.from({ length: 12 }, (_, r) => Float32Array.from({ length: 56 }, (_, j) => .06 + .1 * (1 + Math.sin(j * .42 + t * 1.4 - r * .55)) * (1 - j / 56 * .55) * (1 + .3 * Math.sin(j * .13 - t + r))));
        g.clearRect(0, 0, c.width, c.height);
        ridge(g, c.width, c.height, rows, ac, a2, bg2, fg);
        $('bgglow').style.opacity = (.38 + .07 * Math.sin(t * 1.3)).toFixed(2);
    })();
})();
// tabs
const TABS = [['play', '演奏', '🎛'], ['src', '音源', '〰'], ['proc', '加工', '⛓'], ['time', '時間', '⏱'], ['evo', '進化', '🧬'], ['save', '保存', '💾']], nav = $('tabs');
TABS.forEach(([id, l, ic]) => {
    const b = document.createElement('button');
    b.dataset.t = id;
    b.innerHTML = '<i>' + ic + '</i><span>' + l + '</span>';
    b.onclick = () => setTab(id, true);
    nav.appendChild(b);
});
function setTab(id, sc) {
    document.body.dataset.tab = id;
    rootAccent(id);
    [...nav.children].forEach(b => b.classList.toggle('on', b.dataset.t == id));
    if (sc) {
        const dk = $('deck');
        if (dk)
            dk.scrollTop = 0;
    }
    try {
        localStorage.setItem('cn_tab', id);
    }
    catch (e) { }
}
let tab0 = 'play';
try {
    tab0 = localStorage.getItem('cn_tab') || 'play';
}
catch (e) { }
setTab(TABS.some(t => t[0] == tab0) ? tab0 : 'play', false);
// simple mode: macro knobs (relative nudges on top of the current sound)
const MAC = [{ n: '荒さ', g: { fd: .5, cb: -.5, dr: .5, hc: .4, br: .4, cs: .3, fbk: .15 }, on: ['fold', 'crush'] }, { n: '重さ', g: { sbl: .6, sbf: -.2, sbd: .2, iv: .4, lrt: -.3, br: -.3 } }, { n: '密度', g: { nz: .4, pi: .5, bw: .4, mo: .3, mc: .2, ck: .3, fbk: .2, cr: .3 } }, { n: '動き', g: { k: .5, cr: .3, rg: .6, pcs: .4, fm: .3, bg: .4 } }];
function mApply(M, nm) {
    nm = Math.max(0, Math.min(1, nm));
    const dl = nm - M.m;
    M.m = nm;
    if (M.draw)
        M.draw();
    if (!dl)
        return;
    for (const k in M.g)
        if (TM[k])
            TM[k].set(TM[k].t + dl * M.g[k]);
    if (dl > 0 && M.on)
        M.on.forEach(x => {
            if (!ON[x]) {
                ON[x] = 1;
                EL[x].sync();
            }
        });
}
function macroReset() {
    MAC.forEach(M => {
        M.m = .5;
        if (M.draw)
            M.draw();
    });
}
MAC.forEach(M => {
    M.m = .5;
    const d = document.createElement('div');
    d.className = 't';
    d.innerHTML = '<i></i><span>' + M.n + '</span><b></b>';
    const bar = d.children[0], val = d.children[2];
    let y0, m0, on = 0, last = 0;
    M.draw = () => {
        bar.style.height = M.m * 100 + '%';
        const o = Math.round((M.m - .5) * 200);
        val.textContent = (o > 0 ? '+' : o < 0 ? '−' : '±') + Math.abs(o);
    };
    d.onpointerdown = e => {
        d.setPointerCapture(e.pointerId);
        on = 1;
        y0 = e.clientY;
        m0 = M.m;
        const n = Date.now();
        if (n - last < 300)
            mApply(M, .5);
        last = n;
    };
    d.onpointermove = e => {
        if (on)
            mApply(M, m0 + (y0 - e.clientY) / 150);
    };
    d.onpointerup = d.onpointercancel = () => on = 0;
    M.draw();
    $('mg').appendChild(d);
});
const modeb = $('modeb');
function setMode(sm) {
    document.body.classList.toggle('simple', sm);
    rootAccent(sm ? 'play' : (document.body.dataset.tab || 'play'));
    modeb.textContent = sm ? 'くわしく ▸' : '◂ かんたん';
    if (sm)
        $('mvs').value = Math.round(TM.mv.t * 100);
    try {
        localStorage.setItem('cn_mode', sm ? 's' : 'a');
    }
    catch (e) { }
}
let sm0 = true;
try {
    if (localStorage.getItem('cn_mode') == 'a')
        sm0 = false;
}
catch (e) { }
setMode(sm0);
modeb.onclick = () => setMode(!document.body.classList.contains('simple'));
$('mvs').oninput = () => TM.mv.set($('mvs').value / 100);
// apply the saved palette (after tabs and knobs exist)
{
    let pi0 = 0;
    try {
        pi0 = +localStorage.getItem('cn_pal') || 0;
    }
    catch (e) { }
    applyPalette(pi0);
    const mq = window.matchMedia && matchMedia('(prefers-color-scheme: dark)');
    if (mq) {
        const f = () => applyPalette(PI);
        if (mq.addEventListener)
            mq.addEventListener('change', f);
        else if (mq.addListener)
            mq.addListener(f);
    }
}
// CPU guard notes and flag sync
setInterval(() => {
    const el = $('cpu');
    if (cpuMsg && Date.now() - cpuT < 5000) {
        el.style.display = 'block';
        el.textContent = '⚠ ' + cpuMsg;
    }
    else
        el.style.display = 'none';
    const xr = [...$('xm').querySelectorAll('.row')];
    [XF, XS].forEach((A, r) => [...(xr[r] ? xr[r].querySelectorAll('button') : [])].forEach((b, i) => {
        const c = A[i] ? 'sel' : '';
        if (b.className != c)
            b.className = c;
    }));
    {
        const same = RS == 0 || RS - 1 == sel, Y = { 2: '(x,y,z)→(−x,−y,z)', 3: 'z→−z', 17: '(x,y,z)→(−x,−y,−z)', 18: '(x,y,z)→(−x,−y,z)', 21: '(x,y,z)→(−x,−y,−z)', 23: '(x,y,z)→(−x,−y,z)', 24: '(x,y,z)→(−x,−y,−z)' };
        $('cksn').textContent = !CPLK.has(sel) ? 'この系は数列なので、軌道の結合は働きません' : !same ? '軌道の結合は、左右が同じ系のときだけ働きます' : SYMK.has(sel) ? '逆位相: 対称性 ' + Y[sel] + ' で写した軌道に引き寄せます' : 'この系には対称性がないため、逆位相は同期と同じになります';
    }
    if (dirtyOn) {
        dirtyOn = 0;
        order.forEach(m => EL[m].sync());
    }
    $('lfft').className = LF ? 'sel' : '';
    $('stb').className = STE ? 'sel' : '';
    if (EL.spec)
        EL.spec.sync();
}, 500);
