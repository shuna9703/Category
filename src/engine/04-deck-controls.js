// system buttons and the XY pad of the deck
// source select
const seg = $('seg');
SRC.forEach((n, i) => {
    const b = document.createElement('button');
    b.textContent = n;
    b.onclick = () => setSel(i);
    seg.appendChild(b);
});
function setSel(i) {
    sel = i;
    [...seg.children].forEach((b, j) => b.className = j == i ? 'sel' : '');
}
setSel(0);
// pad
const px = $('px'), py = $('py');
ALL.forEach(s => {
    if (s[0] != 'mv') {
        px.add(new Option(s[1], s[0]));
        py.add(new Option(s[1], s[0]));
    }
});
px.value = 'cr';
py.value = 'fbk';
const pad = $('pad'), dot = pad.firstChild;
let pd = 0;
const mv = e => {
    const r = pad.getBoundingClientRect();
    TM[px.value].set((e.clientX - r.left) / r.width);
    TM[py.value].set(1 - (e.clientY - r.top) / r.height);
};
pad.onpointerdown = e => {
    pad.setPointerCapture(e.pointerId);
    pd = 1;
    mv(e);
};
pad.onpointermove = e => {
    if (pd)
        mv(e);
};
pad.onpointerup = pad.onpointercancel = () => pd = 0;
