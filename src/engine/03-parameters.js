// the parameter table, module names, systems, and the knob tiles of the deck
// key,label,min,max,def,exp
const SPEC = {
    src: [['k', 'κ(カオスの強さ)', 0, 1, .85, 0], ['k2', 'λ(もうひとつの係数)', 0, 1, .5, 0], ['qd', 'ψ(量子の床の深さ)', 0, 1, .75, 0], ['cr', '更新速度 Hz', 5, 20000, 6000, 1], ['fr', 'OSC Hz', 20, 12000, 55, 1], ['fm', 'FM', 0, 8, 2, 0], ['mc', 'カオス量', 0, 1, .8, 0], ['mo', 'OSC の量', 0, 1, .4, 0], ['nz', '白色雑音', 0, 1, .1, 0]],
    fold: [['fd', '折り畳みの深さ', 1, 40, 6, 1]],
    cheb: [['cn', 'Tₙ の次数', 1, 16, 5, 0]],
    lie: [['la', 'θ(角度 rad)', .001, 3.14, .4, 1], ['lm', 'θ←カオス', 0, 2, .6, 0], ['lax', '回転軸 x', -1, 1, .3, 0], ['lay', '回転軸 y', -1, 1, .5, 0], ['lq', 'ミックス', 0, 1, 1, 0]],
    su2: [['ua', 'θ₀ rad', .001, 1.5, .05, 1], ['ub', 'θ←入力音', 0, 4, 1.5, 0], ['uax', 'n̂ x', -1, 1, .5, 0], ['uay', 'n̂ y', -1, 1, -.3, 0], ['uq', 'ミックス', 0, 1, 1, 0]],
    spec: [['fs', 'bin シフト', 0, 120, 0, 0], ['fk', 'しきい値', 0, 1, .15, 0], ['fp', '位相のランダム化', 0, 1, .3, 0], ['fx', 'ミックス', 0, 1, 1, 0]],
    fork: [['ga', '処理 f', 1, 6, 1, 0], ['gb', '処理 g', 1, 6, 5, 0], ['gm', 'f ↔ g', 0, 1, .5, 0], ['gt', '⊕ → ⊗', 0, 1, .3, 0]],
    gate: [['bg', '頻度 Hz', .5, 60, 8, 1], ['bd', '開く確率', 0, 1, .6, 0], ['bj', '切替(カットアップ)', 0, 1, 0, 0]],
    fuzz: [['zg', 'ドライブ', 1, 300, 40, 1], ['za', '非対称', 0, 1, .5, 0], ['zs', '電圧不足', 0, 1, .1, 0], ['zo', 'オクターブ', 0, 1, 0, 0], ['zt', 'トーン', 0, 1, .45, 0], ['zn', '段数', 1, 3, 2, 0]],
    mix: [['xg', '帰還ゲイン', 0, 2, 1.2, 0], ['xl', 'ループ長 ms', 1, 60, 7, 1], ['xq', 'EQ 周波数 Hz', 60, 9000, 1400, 1], ['xr', 'EQ の鋭さ', .7, 24, 5, 1], ['xh', '手の動き(カオス)', 0, 1, .5, 0], ['xc', '結合', 0, 1, .7, 0], ['xp', 'ループ内の音程 半音', -12, 12, 0, 0], ['xi', '入力', 0, 1, .35, 0], ['xz', 'ループ内の歪み', 1, 40, 1.4, 1]],
    pitch: [['pst', '音程 半音', -24, 24, 12, 0], ['psw', 'うねり(カオス)', 0, 24, 10, 0], ['pmx', 'ミックス', 0, 1, .7, 0]],
    bank: [['ow', 'OSC 波形(∿▲◢▮)', 0, 3, 2, 0], ['pi', 'ピンクノイズ', 0, 1, 0, 0], ['bw', 'ブラウンノイズ', 0, 1, 0, 0], ['vl', 'バイオレットノイズ', 0, 1, 0, 0], ['ck', 'クラックル', 0, 1, 0, 0], ['cd', '密度', .0005, .2, .01, 1], ['lf', 'LFSR', 0, 1, 0, 0], ['lr', 'LFSR Hz', 50, 44100, 8000, 1], ['lt', '短周期モード', 0, 1, 0, 0], ['bb', 'バイトビート', 0, 1, 0, 0], ['bf', '式の番号', 1, 10, 1, 0], ['bs', '進行速度 Hz', 200, 40000, 8000, 1], ['sq', 'FBFM(高域の叫び)', 0, 1, 0, 0], ['sf', '叫びの音高 Hz', 100, 12000, 2000, 1], ['sb', 'フィードバック β', 0, 4, 1.5, 0]],
    bank2: [['cu', 'コーシー・スパイク', 0, 1, 0, 0], ['sh', 'S&H(階段状)', 0, 1, 0, 0], ['shr', 'S&H Hz', 20, 20000, 2000, 1], ['gr', 'グレイン雲', 0, 1, 0, 0], ['gdn', '粒の密度(個/秒)', 5, 2000, 200, 1], ['gpt', '粒の音高 Hz', 100, 8000, 1800, 1], ['vo', '声(母音)', 0, 1, 0, 0], ['vpt', '声の音高 Hz', 50, 800, 130, 1], ['vfs', '母音のずらし', .5, 2, 1, 1], ['vq', 'Q(鋭さ)', 2, 40, 12, 1], ['su', 'スーパーソー', 0, 1, 0, 0], ['sfr', '鋸波 Hz', 30, 2000, 110, 1], ['sdt', 'デチューン', 0, 1, .5, 0], ['dvl', '分周カウンタ', 0, 1, 0, 0], ['dfr', 'カウント Hz', 20, 20000, 3000, 1], ['dbk', 'ビット数', 1, 12, 6, 0], ['ml', '金属(モーダル)', 0, 1, 0, 0], ['mfr', '金属の音高 Hz', 50, 2000, 300, 1], ['mdc', '余韻 ms', 50, 3000, 600, 1], ['mrt', '叩く回数/秒', .2, 20, 2, 1], ['kl', '弦(KS)', 0, 1, 0, 0], ['sc', '擦過(コンタクトマイク)', 0, 1, 0, 0], ['scd', '擦る回数/秒', 2, 4000, 250, 1], ['scf', '金属の音高 Hz', 60, 3000, 420, 1], ['kfr', '弦の音高 Hz', 40, 2000, 220, 1], ['kdp', '減衰', .8, .9995, .99, 0], ['krt', '弾く回数/秒', .2, 20, 2, 1]],
    loop: [['lv', 'ループ音量', 0, 1.5, 1, 0], ['lsp', '再生速度 ×', .25, 4, 1, 1]],
    low: [['sbl', 'SUB 音量', 0, 1, 0, 0], ['sbf', 'SUB Hz', 18, 120, 42, 1], ['sbd', '倍音(ドライブ)', 1, 12, 3, 1], ['sbm', 'ゆらぎ←カオス', 0, 2, .5, 0], ['sbg', 'ドロップ', 0, 1, .3, 0], ['iv', 'IMPACT 音量', 0, 1, 0, 0], ['ipd', '密度', 0, 1, .35, 0], ['ifq', '開始音高 Hz', 60, 2400, 500, 1], ['idc', '減衰 ms', 30, 1500, 220, 1], ['ick', 'クリック', 0, 1, .4, 0], ['lrt', '加工へ送る量', 0, 1, 0, 0]],
    clk: [['bpm', 'BPM', 40, 300, 140, 0]],
    st: [['sw', 'ステレオ幅', 0, 1, .8, 0], ['pnd', '定位のゆらぎ', 0, 1, .4, 0], ['phd', '位相差 ms', 0, 30, 6, 0], ['pcs', 'カオス速度', .05, 20, 1, 1], ['cpl', '軌道の結合', 0, 1, 0, 0], ['cj', '共役の結合', 0, 1, 0, 0], ['cjp', '共役角 ∠', 0, 1, .5, 0], ['cjc', '角度←カオス', 0, 1, .3, 0]],
    padic: [['pp', '素数 p', 2, 11, 3, 0], ['pk', '分解能 n', 4, 2000, 200, 1], ['pm', 'ミックス', 0, 1, 1, 0]],
    xor: [['xd', '遅延 d', 1, 400, 7, 1], ['xm', 'ミックス', 0, 1, 1, 0]],
    crush: [['cb', 'bit', 1, 16, 5, 0], ['cs', '間引き', 1, 60, 3, 1]],
    ring: [['rm', '量(⊗)', 0, 1, .5, 0], ['rf', 'リング周波数 Hz', 20, 5000, 220, 1]],
    trace: [['fbk', 'フィードバック量', 0, 1.6, 1.05, 0], ['dl', '遅延(サンプル)', 8, 3000, 311, 1], ['tj', '遅延のゆらぎ', 0, 1, .25, 0]],
    mst: [['mv', '音量', 0, 1, .15, 0], ['dr', 'DRIVE', 1, 60, 4, 1], ['hc', 'HARD CLIP', 0, 1, .6, 0], ['br', 'BRIGHT', 0, 1, .3, 0], ['rg', 'RAGE 暴走', 0, 1, 0, 0]]
};
const NAME = { fuzz: 'FUZZ ファズ', mix: 'MIXER 帰還ミキサー', pitch: 'PITCH ピッチ', fold: 'FOLD 折り畳み', cheb: 'CHEBYSHEV Tₙ', padic: 'p進 |n|ₚ', xor: 'XOR(GF(2))', crush: 'CRUSH ビット破砕', ring: 'RING リング変調', trace: 'TRACE フィードバック', lie: 'SO(3) 回転', su2: 'SU(2) 四元数', spec: 'FFT スペクトル加工', fork: 'Δ∇ 積・余積', gate: 'GATE 瞬断' };
const SRC = ['ロジスティック', 'Hénon', 'Lorenz', 'Julia', 'ルール30/110/90', 'Rössler', 'Tent', 'Ikeda', 'Chirikov', 'Clifford', 'ガウス写像', 'Collatz', 'Thue–Morse', 'Rudin–Shapiro', 'ゼータ ζ', 'Weierstrass', '素数', 'Thomas', 'Chen', 'Aizawa', 'Halvorsen', 'Chua', 'Duffing', 'Sprott', '量子スピン'];
let order = ['fuzz', 'mix', 'fold', 'cheb', 'lie', 'su2', 'spec', 'fork', 'padic', 'xor', 'crush', 'ring', 'trace', 'pitch', 'gate'];
const toV = (s, t) => s[5] ? s[2] * Math.pow(s[3] / s[2], t) : s[2] + (s[3] - s[2]) * t;
const toT = (s, v) => s[5] ? Math.log(v / s[2]) / Math.log(s[3] / s[2]) : (v - s[2]) / (s[3] - s[2]);
const $ = i => document.getElementById(i);
function tile(par, s) {
    const k = s[0];
    ALL.push(s);
    const d = document.createElement('div');
    d.className = 't';
    d.innerHTML = '<i></i><span>' + s[1] + '</span><b></b>';
    const bar = d.children[0], val = d.children[2];
    let y0, t0, last = 0, on = 0;
    const T = { s, t: 0, set(t) {
            t = Math.max(0, Math.min(1, t));
            T.t = t;
            const v = toV(s, t);
            BASE[k] = v;
            if (!(GACT && k in GT))
                P[k] = v;
            bar.style.height = t * 100 + '%';
            val.textContent = FMT[k] ? FMT[k](v) : v >= 100 ? v.toFixed(0) : v.toFixed(2);
        }, reset() {
            T.set(toT(s, s[4]));
        } };
    d.onpointerdown = e => {
        d.setPointerCapture(e.pointerId);
        on = 1;
        y0 = e.clientY;
        t0 = T.t;
        const n = Date.now();
        if (n - last < 300)
            T.reset();
        last = n;
    };
    d.onpointermove = e => {
        if (on)
            T.set(t0 + (y0 - e.clientY) / 150);
    };
    d.onpointerup = d.onpointercancel = () => on = 0;
    T.reset();
    TM[k] = T;
    if (k != 'mv')
        TL.push(T);
    par.appendChild(d);
}
SPEC.src.forEach(s => tile($('src'), s));
SPEC.bank.forEach(s => tile($('bank'), s));
SPEC.bank2.forEach(s => tile($('bank2'), s));
SPEC.loop.forEach(s => tile($('lt_'), s));
SPEC.low.forEach(s => tile($('low'), s));
SPEC.clk.forEach(s => tile($('clk'), s));
SPEC.st.forEach(s => tile($('stg'), s));
SPEC.mst.forEach(s => tile($('mst'), s));
const EL = {};
order.forEach(m => {
    const c = document.createElement('div');
    c.className = 'card';
    c.innerHTML = '<div class="hd"><span>' + NAME[m] + '</span><span><button class="o">ON</button><button data-d="-1">◀</button><button data-d="1">▶</button></span></div><div class="g"></div>';
    const o = c.querySelector('.o');
    const sync = () => {
        o.className = 'o' + (ON[m] ? ' sel' : '');
        c.className = 'card' + (ON[m] ? '' : ' off');
    };
    sync();
    c.sync = sync;
    c.firstChild.onclick = e => {
        if (e.target == o) {
            ON[m] = !ON[m];
            sync();
            return;
        }
        const d = +e.target.dataset.d;
        if (!d)
            return;
        const k = order.indexOf(m), j = k + d;
        if (j < 0 || j > 11)
            return;
        [order[k], order[j]] = [order[j], order[k]];
        draw();
    };
    SPEC[m].forEach(s => tile(c.querySelector('.g'), s));
    EL[m] = c;
});
function draw() {
    const ch = $('chain');
    ch.innerHTML = '';
    order.forEach(m => ch.appendChild(EL[m]));
}
draw();
