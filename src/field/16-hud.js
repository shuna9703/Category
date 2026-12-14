// HUD, guide, keys
// ---- HUD
const PN = Object.keys(PRE);
function loadPreset(i) {
    const b = $('pre').children[i];
    if (b)
        b.click();
}
function stepPreset(d) {
    let i = PN.indexOf(PRN);
    i = i < 0 ? (d > 0 ? 0 : PN.length - 1) : (i + d + PN.length) % PN.length;
    loadPreset(i);
}
function listOpen(o) {
    const L = $('hlist');
    if (!L)
        return;
    if (o) {
        L.innerHTML = '';
        const mk = (tx, fn, on) => {
            const b = document.createElement('button');
            b.className = 'chip' + (on ? ' on' : '');
            b.textContent = tx;
            b.onclick = () => {
                fn();
                listOpen(0);
            };
            L.appendChild(b);
        };
        mk('🎲 ダイス', () => $('dice').onclick(), 0);
        PN.forEach((n, i) => mk(n, () => loadPreset(i), n == PRN));
        L.hidden = false;
        const c = L.querySelector('.on');
        if (c)
            L.scrollLeft = c.offsetLeft - L.clientWidth / 2 + c.offsetWidth / 2;
    }
    else
        L.hidden = true;
    $('hname').setAttribute('aria-expanded', o ? 'true' : 'false');
}
function toast(m, act, fn) {
    const T = $('htoast'), B = $('hta');
    $('htt').textContent = m;
    if (act) {
        B.hidden = false;
        B.textContent = act;
        B.onclick = () => {
            T.classList.remove('show');
            fn();
        };
    }
    else
        B.hidden = true;
    T.classList.add('show');
    hintHide();
    clearTimeout(toastT);
    toastT = setTimeout(() => T.classList.remove('show'), act ? 6500 : 3200);
}
function hintShow() {
    $('hhint').classList.add('show');
    clearTimeout(hintT);
    hintT = setTimeout(hintHide, 15000);
}
function hintHide() {
    $('hhint').classList.remove('show');
}
function setDeck(o) {
    DECK = o ? 1 : 0;
    lastF = 0;
    const d = $('deck');
    d.classList.toggle('open', !!o);
    d.setAttribute('aria-hidden', o ? 'false' : 'true');
    HUD.style.visibility = o ? 'hidden' : '';
    FC.style.visibility = o ? 'hidden' : '';
    if (o) {
        // keep focused or scrolled-to controls clear of the sticky header
        d.style.setProperty('--toph', $('top').offsetHeight + 'px');
        PTS.clear();
        pinch = null;
        listOpen(0);
        PAtk = .3;
        PET = 1;
        release();
    }
    else {
        const a = document.activeElement;
        if (a && a.blur)
            a.blur();
        tPrev = performance.now();
    }
}
function openRec() {
    setDeck(1);
    setTab('play');
    setTimeout(() => {
        const r = $('rl');
        if (r && !r.hidden)
            r.scrollIntoView({ block: 'center' });
    }, 380);
}
let pnT = 0;
function hudSync() {
    GATE.classList.toggle('gone', !!run);
    document.body.classList.toggle('gated', !run);
    {
        const pn = $('hpn');
        if (pn.textContent !== PRN) {
            pn.textContent = PRN;
            if (run) {
                pn.classList.add('show');
                clearTimeout(pnT);
                pnT = setTimeout(() => pn.classList.remove('show'), 1800);
            }
        }
        const D = $('hdots'), ix = PN.indexOf(PRN);
        if (D.childElementCount !== PN.length)
            D.innerHTML = '<i></i>'.repeat(PN.length);
        [...D.children].forEach((d, i) => d.classList.toggle('on', i === ix));
    }
    const rec = !!(mr && mr.state == 'recording');
    $('hrec').classList.toggle('on', rec);
    $('hrec').setAttribute('aria-pressed', rec ? 'true' : 'false');
    {
        const m_ = String($('rec').textContent).match(/(\d+):(\d+)/), sec = m_ ? (+m_[1] * 60 + +m_[2]) : 0;
        $('hrec').style.setProperty('--rp', rec ? ((sec % 60) / 60 + .004).toFixed(3) : '0');
    }
    $('hsus').classList.toggle('on', !!SUST);
    $('hsus').setAttribute('aria-pressed', SUST ? 'true' : 'false');
    $('hclr').hidden = !PINS.length;
    $('hqm').classList.toggle('on', !!QON);
    $('hqm').setAttribute('aria-pressed', QON ? 'true' : 'false');
    if (lastRec !== seenRec) {
        seenRec = lastRec;
        if (lastRec && !DECK)
            toast('録音しました', '保存する', openRec);
    }
    const h = PALS[PI].h + dynS, hh = ((h % 360) + 360) % 360, st = HUD.style;
    st.setProperty('--ac', hs(h, 92, 60));
    st.setProperty('--ac2', hs(h + 34, 96, 58));
    st.setProperty('--glow', hs(h, 95, 60, .45));
    st.setProperty('--on', hh > 45 && hh < 190 ? '#0b0d14' : '#fff');
}
onPre = n => {
    PRN = n;
    home();
    hudSync();
};
onApply = () => {
    PRN = '呼び出した音';
    home();
};
{
    const d0 = $('dice').onclick;
    $('dice').onclick = () => {
        d0();
        PRN = 'ランダムな音';
        home();
        hudSync();
    };
}
$('hpal').onclick = () => applyPalette(PI + 1);
$('hsus').onclick = () => {
    SUST = SUST ? 0 : 1;
    hudSync();
};
$('hrec').onclick = () => {
    if (typeof MediaRecorder == 'undefined') {
        toast('この環境では録音できません');
        return;
    }
    $('rec').onclick.call($('rec'));
};
$('hpow').onclick = () => {
    if (run)
        $('go').onclick.call($('go'));
};
$('hprev').onclick = () => stepPreset(-1);
$('hnext').onclick = () => stepPreset(1);
$('hname').onclick = () => listOpen($('hlist').hidden ? 1 : 0);
$('hdeck').onclick = () => setDeck(1);
$('back').onclick = () => setDeck(0);
$('hqm').onclick = () => {
    QON = QON ? 0 : 1;
    hudSync();
};
$('hclr').onclick = () => {
    PINS.length = 0;
    walkReset();
    CMP.length = 0;
    hudSync();
};
const fg = $('fguide'), openGuide = () => {
    fg.hidden = false;
    $('gclose').focus();
}, closeGuide = () => {
    fg.hidden = true;
};
$('hhelp').onclick = openGuide;
$('glk').onclick = openGuide;
$('gclose').onclick = closeGuide;
fg.onclick = e => {
    if (e.target === fg)
        closeGuide();
};
$('ign').onclick = async () => {
    if (!run) {
        try {
            await $('go').onclick.call($('go'));
        }
        catch (e) { }
    }
    if (!run)
        return;
    GATE.classList.add('gone');
    document.body.classList.remove('gated');
    PAtk = .02;
    PRel = .6;
    burst = performance.now() + 650;
    RIPS.push({ x: VW / 2, y: VH * .55, t: performance.now(), d: 1.6, R: Math.max(VW, VH) * .75, a: .8, w: 1.4 });
    flash = 1;
    wave = 1;
    hintShow();
    {
        const pn = $('hpn');
        pn.classList.add('show');
        clearTimeout(pnT);
        pnT = setTimeout(() => pn.classList.remove('show'), 2200);
    }
};
HUD.addEventListener('click', () => setTimeout(() => {
    const a = document.activeElement;
    if (a && a.closest && a.closest('#hud'))
        a.blur();
}, 0));
addEventListener('keydown', e => {
    const tg_ = e.target;
    if (tg_ && tg_.closest && tg_.closest('input,textarea,select'))
        return;
    if (e.key == 'Escape') {
        if (!fg.hidden)
            closeGuide();
        else if (DECK)
            setDeck(0);
        else
            listOpen(0);
        return;
    }
    if (DECK || !fg.hidden || !run)
        return;
    if (e.key == 'ArrowRight') {
        stepPreset(1);
        e.preventDefault();
    }
    else if (e.key == 'ArrowLeft') {
        stepPreset(-1);
        e.preventDefault();
    }
    else if (e.key == 'ArrowUp' || e.key == 'ArrowDown') {
        e.preventDefault();
        const i = (sel + (e.key == 'ArrowUp' ? 1 : NSRC - 1)) % NSRC;
        setSel(i);
        tick(i);
    }
    else if (e.key == 'r' || e.key == 'R') {
        FIG.reset = 1;
        FIG.w = [0, 0, 0];
    }
    else if (e.key == ' ') {
        e.preventDefault();
        $('hsus').onclick();
    }
    else if (e.key == 'q' || e.key == 'Q')
        $('hqm').onclick();
    else if ((e.key == ',' || e.key == '.') && bellOn()) {
        BTHT = wrapPi(BTHT + (e.key == '.' ? .2618 : -.2618));
        seen('bell');
    }
});
// pictograms for the gestures
const pic = (b) => '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + b + '</svg>', pdot = (x, y) => '<circle cx="' + x + '" cy="' + y + '" r="3.6" fill="currentColor" stroke="none"/>';
const PIC = { trace: pic('<path d="M5 31c5-1 6-9 11-9s5 7 10 5 4-12 8-15" opacity=".55"/>' + pdot(34, 12)),
    pinch: pic(pdot(8, 20) + pdot(32, 20) + '<path d="M14 20h4m-2.5-3 2.5 3-2.5 3M26 20h-4m2.5-3-2.5 3 2.5 3" opacity=".75"/>'),
    twist: pic('<circle cx="20" cy="20" r="12" opacity=".35" stroke-dasharray="2 3"/>' + pdot(11.5, 11.5) + pdot(28.5, 28.5) + '<path d="M28 9.5a12 12 0 0 1 3.5 5.5m0 0 1.8-3.4M31.5 15l-3.6-.9" opacity=".8"/>'),
    hold: pic(pdot(20, 20) + '<circle cx="20" cy="20" r="8.5" opacity=".45"/><path d="M20 6a14 14 0 1 1-13.3 9.7" opacity=".9"/>'),
    flick: pic(pdot(9, 31) + '<path d="M14 26 31 9m-7 0h7v7" opacity=".85"/><path d="M8 21l6-6M19 33l6-6" opacity=".35"/>'),
    tap: pic(pdot(20, 20) + '<path d="M20 7v5m0 16v5M7 20h5m16 0h5M10.8 10.8l3.5 3.5m11.4 11.4 3.5 3.5m0-18.4-3.5 3.5M14.3 25.7l-3.5 3.5" opacity=".6"/>'),
    three: pic(pdot(10, 16) + pdot(20, 12) + pdot(30, 16) + '<path d="M6 26h28M6 30h28M6 34h28" opacity=".45"/>'),
    rot: pic('<ellipse cx="20" cy="21" rx="15" ry="7" opacity=".45"/><path d="M27.5 14.6 33 15.4l-2.4 5" opacity=".9"/><path d="M8 18.5a15 7 0 0 1 24-3.4" opacity=".9"/>' + pdot(20, 21)),
    morph: pic('<path d="M20 6c9 3 13 9 8 14s-14 4-14 9 5 6 9 5" opacity=".55"/>' + pdot(9, 12) + pdot(31, 30) + '<path d="M13 15.5 9.5 12m18 14.5 3.5 3.5" opacity=".8"/>'),
    arch: pic('<path d="M4 33h32" opacity=".7"/><path d="M4 33a16 16 0 0 1 32 0" opacity=".9"/><path d="M4 33a8 8 0 0 1 16 0M20 33a8 8 0 0 1 16 0" opacity=".65"/><path d="M4 33a5.3 5.3 0 0 1 10.7 0M14.7 33a2.7 2.7 0 0 1 5.3 0M20 33a2.7 2.7 0 0 1 5.3 0M25.3 33a5.3 5.3 0 0 1 10.7 0" opacity=".4"/>'),
    psi: pic('<path d="M3 31h34" opacity=".45"/><path d="M5 31c4 0 6-1 8-5s3-13 7-13 5 9 7 13 4 5 8 5" opacity=".9"/><path d="M14 31v-3m3 3v-9m3 9v-13m3 13v-9m3 9v-3" opacity=".45"/>'),
    trap: pic('<path d="M3 12c7 0 9 1 11 8s3 10 6 10 4-3 6-10 4-8 11-8" opacity=".8"/>' + pdot(20, 25.5) + '<path d="M20 4v7m-3-3 3 3 3-3" opacity=".55"/>'),
    measure: pic('<path d="M20 3v22" opacity=".4" stroke-dasharray="2 3"/><path d="M11 34a9 9 0 0 1 18 0" opacity=".85"/>' + pdot(20, 27) + '<path d="M5 34h30" opacity=".45"/>'),
    tunnel: pic('<path d="M3 13c5 0 6 15 9 15s3-8 5-8h6c2 0 2 8 5 8s4-15 9-15" opacity=".8"/><path d="M10 24.5h18" stroke-dasharray="2 2.5" opacity=".75"/><path d="M25 21.5l3 3-3 3" opacity=".8"/>'),
    carpet: pic('<rect x="6" y="6" width="28" height="28" rx="2" opacity=".35"/><path d="M6 34 34 6M6 6l28 28M6 20 20 6l14 14-14 14z" opacity=".7"/>'),
    spin: pic('<circle cx="20" cy="20" r="14" opacity=".45"/><ellipse cx="20" cy="20" rx="14" ry="5" opacity=".3"/><path d="M5 20h30" opacity=".35" stroke-dasharray="2 3"/><path d="M20 20 29 10" opacity=".95"/><path d="M24.4 9.7 29 10l-.3 4.6" opacity=".95"/>'),
    bell: pic('<circle cx="20" cy="20" r="14" opacity=".35"/><path d="M5 20h30" opacity=".85"/><path d="M8.7 28.2 31.3 11.8" stroke-dasharray="3 2.5" opacity=".85"/><path d="M27 20a7 7 0 0 0-1.3-4.1" opacity=".9"/><circle cx="31.3" cy="11.8" r="3" opacity=".95"/>'),
    loop: pic('<path d="M9 23c-3-7 3-15 11-14s14 4 12 11-7 13-14 12-8-3-9-9z" opacity=".45"/><circle cx="20" cy="20" r="4.5" opacity=".95"/><path d="M29.5 12.5 25.8 16.2M10.5 27.5l3.7-3.7M30 27l-3.6-3" opacity=".7"/>'),
    dial: pic('<circle cx="20" cy="20" r="14" opacity=".4"/><circle cx="20" cy="20" r="8" opacity=".25"/>' + pdot(20, 6) + '<circle cx="32" cy="13" r="1.6" fill="currentColor" stroke="none" opacity=".6"/><circle cx="32" cy="27" r="1.6" fill="currentColor" stroke="none" opacity=".6"/><circle cx="8" cy="27" r="1.6" fill="currentColor" stroke="none" opacity=".6"/><circle cx="8" cy="13" r="1.6" fill="currentColor" stroke="none" opacity=".6"/>') };
const mvd = (p, d) => '<circle r="3.6" fill="currentColor" stroke="none"><animateMotion dur="' + d + 's" repeatCount="indefinite" path="' + p + '" keyPoints="0;1;1" keyTimes="0;.75;1" calcMode="linear"/></circle>', apart = (x0, y0, x1, y1) => '<circle r="3.6" fill="currentColor" stroke="none"><animate attributeName="cx" values="' + x0 + ';' + x1 + ';' + x0 + '" dur="1.8s" repeatCount="indefinite"/><animate attributeName="cy" values="' + y0 + ';' + y1 + ';' + y0 + '" dur="1.8s" repeatCount="indefinite"/></circle>', PICA = { rot: pic('<ellipse cx="20" cy="21" rx="15" ry="7" opacity=".4"/><path d="M8 18.5a15 7 0 0 1 24-3.4" opacity=".3"/>' + mvd('M8 18.5a15 7 0 0 1 24-3.4', 1.8)),
    morph: pic('<circle cx="20" cy="20" r="14" opacity=".3"/>' + apart(15, 15, 9, 9) + apart(25, 25, 31, 31)),
    dial: pic('<circle cx="20" cy="20" r="14" opacity=".4"/><circle cx="20" cy="20" r="8" opacity=".2"/>' + mvd('M20 6a14 14 0 0 1 14 14', 1.8)),
    trace: pic('<path d="M5 31c5-1 6-9 11-9s5 7 10 5 4-12 8-15" opacity=".3"/>' + mvd('M5 31c5-1 6-9 11-9s5 7 10 5 4-12 8-15', 2)),
    hold: pic('<circle cx="20" cy="20" r="3.6" fill="currentColor" stroke="none"/><circle cx="20" cy="20" r="11" opacity=".22"/><circle cx="20" cy="20" r="11" stroke-dasharray="69.2" stroke-dashoffset="69.2" transform="rotate(-90 20 20)"><animate attributeName="stroke-dashoffset" values="69.2;0;0" keyTimes="0;.7;1" dur="1.8s" repeatCount="indefinite"/></circle>'),
    measure: pic('<path d="M4 33h32" opacity=".45"/><path d="M20 24V5" opacity="0"><animate attributeName="opacity" values="0;.85;0;0" keyTimes="0;.1;.45;1" dur="1.6s" repeatCount="indefinite"/></path><circle cx="20" cy="28" r="3.6" fill="currentColor" stroke="none"/><circle cx="20" cy="28" r="4"><animate attributeName="r" values="4;13" dur="1.6s" repeatCount="indefinite"/><animate attributeName="opacity" values=".8;0" dur="1.6s" repeatCount="indefinite"/></circle>') };
$('hhint').innerHTML = ['rot', 'morph', 'dial', 'trace', 'hold', 'measure'].map(k => '<figure>' + (RMO ? PIC[k] : PICA[k]) + '</figure>').join('');
const gi = ([k, b, t]) => '<div class="gi">' + PIC[k] + '<div><b>' + b + '</b><span>' + t + '</span></div></div>';
$('gitems').innerHTML = '<h3 class="gh">円の中では、図形にさわる</h3>' + [['rot', '回す', '一本指でなぞると、方程式の図形が回る。点が左右に揺れる動きが、そのまま音の波形になる。勢いよく回すと、しばらく回り続ける。'], ['morph', '変える', '二本指でひろげる・つまむと、係数が変わって図形が姿を変える。ひねると、もうひとつの係数が変わる。円の下のふちに沿う左の弧がひとつめの係数、右の弧がもうひとつの係数の大きさ。'],
    ['tap', 'つつく', 'つつくと軌道がはじき出され、また引き戻される。二度つつくと向きが元に戻る。セル・オートマトンでは、外周のセルをつつくと白黒が反転する。'], ['dial', '外側の輪', '輪をなぞって回すと、別の図形に移る。移った瞬間だけ、その名前が浮かぶ。']].map(gi).join('') +
    '<h3 class="gh">円の外では、有理数のアーチを弾く</h3>' + [['arch', 'アーチ', 'となり合う分数どうしを弧で結んだファレイ分割。どのアーチも、自分がまたぐ音域の強さで光る。指の上に重なるアーチの列は、その位置の連分数の近似をたどっている。'], ['trace', 'なぞる', '音が指についてくる。左右で音域、上下で荒さが変わり、速く動かすほど激しく鳴る。荒いほど、指を囲む輪がささくれる。'], ['pinch', 'つまむ・ひろげる', '二本指で。つまむと鋭く高く、ひろげると深く低くなる。指のあいだの輪がはじめの点線の輪より小さければ高く、大きければ低く鳴っている。'], ['twist', 'ひねる', '二本指を回すと、音が左右に回る。回した角度だけ、輪の外に弧がのびる。'],
    ['hold', '長押し', 'その場所の音を置く。いまの図形も一緒に覚える。点の中の粒の数が、置いた順番。二つ以上置くと、音が矢印をたどって巡る。置いた点はたたくと消え、ドラッグで動かせる。'], ['flick', 'はじく', '勢いよく離すと音が飛んでいき、画面の端で跳ね返るたびに途切れる。'], ['tap', 'たたく', '一撃。続けてたたけばリズムになる。'], ['three', '三本指', '音が壁になる。足もとの粒子は、まわりに見られつづけて干渉の縞を失う。']].map(gi).join('') +
    '<h3 class="gh">量子のふるまい</h3>' + [['psi', '量子の床', 'アーチの足もとに灯る光は、ひとつの粒子の波動関数。高さは粒子がそこにいる確率、色は位相。粒子のいる音域ほど強く鳴る。左下の ψ で止められる。'],
    ['trap', 'つかまえる', '触れた指の下に井戸ができ、粒子が落ちてくる。上の方で触れるほど細く鋭くつかまえる。指を離すと、粒子は波になって広がる。'],
    ['measure', '観測する', 'たたくと、その場所に粒子がいるかを確かめる。小さな円に塗られた扇の広さが、そこにいる確率。いれば中心が満ちて粒子はそこへ縮み、いなければ中心は空のまま、波にはそこだけ穴があく。'],
    ['tunnel', 'トンネル', '置いた音は浅い井戸になる。近くに二つ置くと、粒子は壁をすり抜けて、井戸と井戸を行き来する。'],
    ['carpet', '量子のじゅうたん', '何もない箱の中では、粒子はおよそ16秒の周期 T で元の形へ戻る。T/2 には鏡に映した位置に、T/3 や T/4 には分身して現れる。アーチの中を昇る模様がその記録で、分数の時刻には右端に点が並ぶ。三つに分かれたら、点も三つ。'],
    ['spin', '量子スピン', '輪で選べる系のひとつ。球の上でスピンが首を振り、画面の横向きに測られる。右端の塗りの点が ＋、左端の白抜きの点が − の結果で、出た回数だけ大きくなる。ひねってもうひとつの係数を上げるほど強く測られ、首振りが凍りついて ＋ と − のあいだを跳ぶ音になる。'],
    ['bell', '量子もつれ', 'ステレオでは、量子スピンが左右の耳にまたがる一対になる。左耳は画面の横向き、右耳はそこから角 θ だけ回した軸で測る。その軸の端を指で動かすと、球を囲む四つの弧の光り方が変わる。暖色の弧は左右の結果が揃う組み合わせ、寒色の弧は食い違う組み合わせで、左右の相関は −cos θ に従う。']].map(gi).join('') +
    '<h3 class="gh">描いた形が、流れる</h3>' + [['loop', '輪を描く', '閉じた輪を描いて離すと、輪は自分の曲がり具合に押されて縮みはじめる(曲線短縮流)。どんな形もやがて円になり、面積を一定の速さで失って一点に消える。描いたときの形は点線で残り、その内側で縮んでいく。角は倍音になり、丸くなるほど音が澄んでいく。']].map(gi).join('');
hudSync();
// a read-only window into the field for tests and the console (live values through getters)
window.__field = {
    LOOPS, loopTry, QS, QDEN, QCV, QV, QMK, FIG, PINS, COM, PTS, CMP, gs, walk,
    QG: () => QG,
    get bEc() { return bEc; },
    get qRows() { return qRows; },
    get qHead() { return qHead; },
    get qVis() { return qVis; },
    get FRB() { return FRB; },
    get VG() { return VG; },
    get GA() { return GA; },
    get Q() { return Q; },
    get frE() { return frE; },
    get gapE() { return gapE; },
    get GR() { return GR; },
    get GTW() { return GTW; }
};
