// the idle attractor before ignition
// ---- an idle attractor for the sky before ignition
const IL = new Float32Array(700 * 3);
let ilw = 0, ilx = 1, ily = 1, ilz = 1;
function idleLorenz() {
    for (let k = 0; k < 5; k++) {
        const h = .006, dx = 10 * (ily - ilx), dy = ilx * (28 - ilz) - ily, dz = ilx * ily - 8 / 3 * ilz;
        ilx += dx * h;
        ily += dy * h;
        ilz += dz * h;
        IL[ilw * 3] = ilx / 20;
        IL[ilw * 3 + 1] = ilz / 25 - 1;
        IL[ilw * 3 + 2] = ily / 25;
        ilw = (ilw + 1) % 700;
    }
}
const LINEK = new Set([2, 5, 14, 15, 17, 18, 19, 20, 21, 22, 23, 24]), NSRC = SRC.length;
