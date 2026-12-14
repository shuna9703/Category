// scoring weight sets
// scoring weight sets (purposes)
const WSB = { '壁': [60, 20, -20, 40, 90, -40, 80], '地鳴り': [-30, 90, 20, 20, 50, 10, 20], '絶叫': [95, -40, 60, 50, 30, 30, 60], '瞬断': [50, 10, 95, 30, 10, -60, 40], '漂流': [-10, 40, 30, 80, 20, 50, -60] };
let WSAVE = [];
try {
    WSAVE = JSON.parse(localStorage.getItem('cn_wsets') || '[]').filter(x => x && typeof x.name == 'string' && Array.isArray(x.w)).slice(0, 12);
}
catch (e) { }
function wsSet(w) {
    w.forEach((v, i) => {
        if (v != null && EVS[i]) {
            EVS[i].value = Math.max(-100, Math.min(100, +v || 0));
            EVS[i].oninput();
        }
    });
}
function wsRender() {
    const s = $('wsl');
    s.innerHTML = '';
    WSAVE.forEach((x, i) => s.add(new Option(x.name, i)));
}
function wsStore() {
    try {
        localStorage.setItem('cn_wsets', JSON.stringify(WSAVE));
    }
    catch (e) {
        msg2('保存できません');
    }
}
function wsSave(nm) {
    nm = String(nm || '').trim().slice(0, 12) || ('セット' + (WSAVE.length + 1));
    const w = EVS.slice(0, 8).map(r => +r.value), i = WSAVE.findIndex(x => x.name == nm);
    if (i >= 0)
        WSAVE[i].w = w;
    else {
        if (WSAVE.length >= 12) {
            msg2('保存できるのは12個までです');
            return;
        }
        WSAVE.push({ name: nm, w });
    }
    wsStore();
    wsRender();
    $('wsl').value = WSAVE.findIndex(x => x.name == nm);
    msg2('採点セット「' + nm + '」を保存しました');
}
function wsLoad(i) {
    const x = WSAVE[i];
    if (x) {
        wsSet(x.w);
        msg2('採点セット: ' + x.name);
    }
}
function wsDel(i) {
    const x = WSAVE[i];
    if (x) {
        WSAVE.splice(i, 1);
        wsStore();
        wsRender();
        msg2('「' + x.name + '」を削除しました');
    }
}
Object.keys(WSB).forEach(n => {
    const b = document.createElement('button');
    b.textContent = n;
    b.onclick = () => {
        wsSet(WSB[n]);
        msg2('採点セット: ' + n);
    };
    $('wsb').appendChild(b);
});
$('wss').onclick = () => wsSave($('wsn').value);
$('wsc').onclick = () => wsLoad(+$('wsl').value);
$('wsd').onclick = () => wsDel(+$('wsl').value);
$('wsl').onchange = () => {
    const x = WSAVE[+$('wsl').value];
    if (x)
        $('wsn').value = x.name;
};
wsRender();
