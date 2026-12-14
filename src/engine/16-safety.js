// first-run guide, safety limiter, portable downloads
// first-run guide + safety
const gd = $('guide');
try {
    if (localStorage.getItem('cn_guide') == '0')
        gd.open = false;
}
catch (e) { }
gd.ontoggle = () => {
    try {
        localStorage.setItem('cn_guide', gd.open ? '1' : '0');
    }
    catch (e) { }
};
try {
    if (localStorage.getItem('cn_safe') == '0')
        SAFE = 0;
}
catch (e) { }
const sfb = $('safe');
sfb.className = SAFE ? 'sel' : '';
sfb.onclick = () => {
    SAFE = SAFE ? 0 : 1;
    sfb.className = SAFE ? 'sel' : '';
    try {
        localStorage.setItem('cn_safe', SAFE);
    }
    catch (e) { }
};
// portable save: when not hosted with the downloads capability, fall back to a plain download
if (!window.claude) {
    window.claude = { use: async () => ({ save: async (o) => {
                const u = URL.createObjectURL(o.data), a = document.createElement('a');
                a.href = u;
                a.download = o.filename;
                document.body.appendChild(a);
                a.click();
                a.remove();
                setTimeout(() => URL.revokeObjectURL(u), 4000);
            } }) };
}
