// the frame loop
// ---- frame
function frame(now) {
    requestAnimationFrame(frame);
    if (DECK) {
        qTick(now);
        return;
    }
    const dt = Math.min(.05, Math.max(.001, (now - tPrev) / 1000));
    tPrev = now;
    frN++;
    const tS = performance.now();
    let lv = 0;
    if (an && run) {
        an.getByteFrequencyData(u8);
        an.getFloatTimeDomainData(td);
        let ss = 0, pk = .02;
        for (let i = 0; i < 1024; i += 2) {
            const v = td[i];
            ss += v * v;
            const a = v < 0 ? -v : v;
            if (a > pk)
                pk = a;
        }
        lv = Math.sqrt(ss / 512) / Math.max(.02, P.mv * .6);
        tdN = 1 / pk;
        let cs = 0, cw = 0;
        for (let k = 2; k < 400; k += 2) {
            const w_ = u8[k];
            cs += w_ * Math.log2(k + 1);
            cw += w_;
        }
        dynS += (clamp(((cw > 0 ? cs / cw / 9 : .6) - .6) * 180, -70, 70) - dynS) * .04;
        PAL.dyn = dynS;
    }
    else {
        idleLorenz();
        td.fill(0);
    }
    lvS = Math.max(Math.min(1, lv), lvS * .92);
    const fs = update(dt, now);
    specCols(now / 1000, !!(an && run));
    render(dt, now, lvS, fs);
    if (frN % 15 == 0)
        hudSync();
    const ms = performance.now() - tS;
    frE += (ms - frE) * .05;
    if (lastF)
        gapE += (Math.min(100, now - lastF) - gapE) * .03;
    lastF = now;
    if ((frE > 9 || (gapE > 27 && frN > 120)) && Q > 0) {
        if (++slowN > 60) {
            Q--;
            slowN = 0;
            frE = 5;
            gapE = 16.7;
            size();
        }
    }
    else
        slowN = Math.max(0, slowN - 1);
    if (frE < 3 && gapE < 18.5 && Q < 2) {
        if (++fastN > 400) {
            Q++;
            fastN = 0;
            size();
        }
    }
    else
        fastN = 0;
}
requestAnimationFrame(frame);
