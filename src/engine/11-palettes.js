// palettes and accent colours
// ===== palettes: hue per tab / card =====
const PALS = [{ n: '虹彩', h: 346, s: 52, sat: 92, bh: 232 }, { n: '炎', h: 352, s: 9, sat: 92, bh: 350 }, { n: '深海', h: 192, s: 12, sat: 88, bh: 205 }, { n: '毒', h: 112, s: 14, sat: 86, bh: 125 }, { n: '紫電', h: 262, s: 14, sat: 90, bh: 262 }, { n: '夕焼け', h: 8, s: 30, sat: 92, bh: 305 }, { n: 'オーロラ', h: 150, s: 34, sat: 88, bh: 215 }], TABH = { play: 0, src: 1, proc: 2, time: 3, evo: 4, save: 5 };
let PI = 0;
const PAL = { h: 346, d: true };
const dark = () => {
    const t = document.documentElement.dataset.theme;
    return t ? t == 'dark' : !!(window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
};
const hs = (h, s, l, a) => {
    h = ((h % 360) + 360) % 360;
    return a == null ? 'hsl(' + h.toFixed(0) + ',' + s + '%,' + l + '%)' : 'hsla(' + h.toFixed(0) + ',' + s + '%,' + l + '%,' + a + ')';
};
function accent(el, h) {
    const d = dark(), s = PALS[PI].sat, hh = ((h % 360) + 360) % 360, lite = hh > 45 && hh < 190, st = el.style;
    st.setProperty('--ac', hs(h, s, d ? 62 : 47));
    st.setProperty('--ac2', hs(h + 34, Math.min(98, s + 4), d ? 60 : 50));
    st.setProperty('--glow', hs(h, 95, d ? 60 : 45, d ? .45 : .3));
    st.setProperty('--cy', hs(h + 170, 90, 60, .14));
    st.setProperty('--on', lite ? '#0b0d14' : '#fff');
}
function surfaces() {
    const b = PALS[PI].bh, d = dark(), r = document.documentElement.style, v = d ? { bg: hs(b, 30, 4.5), bg2: hs(b, 28, 6.5), card: hs(b, 24, 9), card2: hs(b, 22, 12.5), line: hs(b, 22, 19), mu: hs(b, 12, 62) } : { bg: hs(b, 30, 95), bg2: hs(b, 24, 91), card: hs(b, 40, 99), card2: hs(b, 28, 94), line: hs(b, 18, 82), mu: hs(b, 8, 42) };
    for (const k in v)
        r.setProperty('--' + k, v[k]);
}
const tabHue = id => PALS[PI].h + (TABH[id] || 0) * PALS[PI].s;
function rootAccent(id) {
    const h = tabHue(id);
    accent(document.documentElement, h);
    PAL.h = ((h % 360) + 360) % 360;
    PAL.d = dark();
}
function applyPalette(i) {
    PI = ((i % PALS.length) + PALS.length) % PALS.length;
    const p = PALS[PI];
    surfaces();
    const cnt = {};
    document.querySelectorAll('#cards>[data-g]').forEach(e => {
        const g = e.dataset.g.split(' ')[0], k = cnt[g] = (cnt[g] || 0) + 1;
        if (e.id != 'chain')
            accent(e, tabHue(g) + (k - 1) * Math.max(4, p.s * .18));
    });
    Object.keys(EL).forEach((m, k) => accent(EL[m], tabHue('proc') + k * Math.max(10, p.s * .45)));
    [...$('tabs').children].forEach(b => accent(b, tabHue(b.dataset.t)));
    document.querySelectorAll('#mg .t').forEach((e, k) => accent(e, p.h + k * Math.max(40, p.s * 1.2)));
    rootAccent(document.body.classList.contains('simple') ? 'play' : (document.body.dataset.tab || 'play'));
    try {
        localStorage.setItem('cn_pal', PI);
    }
    catch (e) { }
    const pb = $('palb');
    pb.textContent = '🎨 ' + p.n;
    clearTimeout(pb.h);
    pb.h = setTimeout(() => pb.textContent = '🎨', 1600);
    [...$('palr').children].forEach((b, k) => b.classList.toggle('sel', k == PI));
}
PALS.forEach((p, k) => {
    const b = document.createElement('button');
    b.textContent = p.n;
    b.onclick = () => applyPalette(k);
    $('palr').appendChild(b);
});
$('palb').onclick = () => applyPalette(PI + 1);
