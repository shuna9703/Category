// the audio callback: mixing, stereo stage, limiter, CPU guard, ignition
FR.spec = mkSpec();
const XSPR = [], XSUR = [], LSPR = mkSpec(), LSUR = mkSu2();
for (let i = 0; i < 11; i++) {
    XSPR.push(mkSpec());
    XSUR.push(mkSu2());
}
let hD = 0, hA = 0, CKS = 1, clipN = 0, clipT = 0, SAFE = 1, FI = 1, refBusy = 0;
const lim = v => SAFE ? .45 * Math.tanh(v / .45) : v;
const HH = new Float32Array(31);
for (let k = 0; k < 31; k++) {
    const m = k - 15;
    HH[k] = (m & 1) ? 2 / (Math.PI * m) * (.54 + .46 * Math.cos(Math.PI * m / 16)) : 0;
}
const HA = [.6304233399, .9470549019, .9895782705, .9988151013], HB = [.2439001973, .8553647074, .9786298131, .9953663748], hsA = new Float64Array(16), hsB = new Float64Array(16);
let hdl = 0;
function apc(c, st, x) {
    for (let i = 0; i < 4; i++) {
        const o = i * 4, y = c[i] * (x + st[o + 3]) - st[o + 1];
        st[o + 1] = st[o];
        st[o] = x;
        st[o + 3] = st[o + 2];
        st[o + 2] = y;
        x = y;
    }
    return x;
}
function hilb(x) {
    x += 1e-18;
    const a = apc(HA, hsA, x);
    hA = apc(HB, hsB, x);
    hD = hdl;
    hdl = a;
}
function coupleK(e, s) {
    const k = sel, a = CL.s, b = CR.s, fi = FIA[k], g = s < 0 && SYMK.has(k);
    if (fi >= 0) {
        const A = CL.fl.st[fi], B = CR.fl.st[fi], sy = FLW[fi].sym;
        for (let i = 0; i < 3; i++)
            B[i] += e * ((g ? sy[i] : 1) * A[i] - B[i]);
        return;
    }
    if (k == 0)
        b.gx += e * (a.gx - b.gx);
    else if (k == 1) {
        b.hx += e * (a.hx - b.hx);
        b.hy += e * (a.hy - b.hy);
    }
    else if (k == 3) {
        const q = g ? -1 : 1;
        b.jr += e * (q * a.jr - b.jr);
        b.ji += e * (q * a.ji - b.ji);
    }
    else if (k == 6)
        b.tx += e * (a.tx - b.tx);
    else if (k == 7) {
        b.zx += e * (a.zx - b.zx);
        b.zy += e * (a.zy - b.zy);
    }
    else if (k == 8) {
        b.ps += e * wrapPi(a.ps - b.ps);
        b.th += e * wrapPi(a.th - b.th);
    }
    else if (k == 9) {
        b.clx += e * (a.clx - b.clx);
        b.cly += e * (a.cly - b.cly);
    }
    else if (k == 10)
        b.gg += e * (a.gg - b.gg);
    else if (k == 24) {
        const q = g ? -1 : 1;
        b.sx += e * (q * a.sx - b.sx);
        b.sy += e * (q * a.sy - b.sy);
        b.sz += e * (q * a.sz - b.sz);
    }
}
function dly(b, d) {
    const i = Math.floor(d), f = d - i;
    return b[(dw - i) & 4095] * (1 - f) + b[(dw - i - 1) & 4095] * f;
}
// the field's performance envelope, the tap voice and the gesture glide all run inside the audio callback
function tapv(S) {
    if (tapT >= 1e8)
        return 0;
    const ta = tapT / S;
    tapT++;
    if (ta > .8) {
        tapT = 1e9;
        return 0;
    }
    const f = 32 + tapF * Math.exp(-ta / .04);
    tapPh += f / S;
    tapPh -= Math.floor(tapPh);
    return tapA * Math.exp(-ta / .14) * (Math.tanh(2.6 * Math.sin(6.2831853 * tapPh)) + (Math.random() * 2 - 1) * Math.exp(-ta / .005) * .9);
}
function gStep(a) {
    for (let i = 0; i < GK.length; i++) {
        const k = GK[i];
        P[k] += (GT[k] - P[k]) * a;
    }
    GP += (GPt - GP) * a;
}
function proc(e) {
    const T0 = performance.now(), ob = e.outputBuffer, oL = ob.getChannelData(0), oR = ob.numberOfChannels > 1 ? ob.getChannelData(1) : null, S = sr(), n = oL.length;
    selRv = sel == 24 ? 24 : RS ? RS - 1 : sel;
    BEON = sel == 24 && STE ? 1 : 0;
    const ga = 1 - Math.exp(-64 / (S * .03)), pa = 1 - Math.exp(-1 / (S * PAtk)), pr = 1 - Math.exp(-1 / (S * PRel)), fa = 1 - Math.exp(-1 / (S * .06));
    for (let q = 0; q < n; q++) {
        if (!(q & 63)) {
            qBlk(S, ga);
            if (GACT)
                gStep(ga);
            if (ROTON) {
                ROT[0] += (ROTT[0] - ROT[0]) * ga;
                ROT[1] += (ROTT[1] - ROT[1]) * ga;
                ROT[2] += (ROTT[2] - ROT[2]) * ga;
                ROTY[0] += (ROTYT[0] - ROTY[0]) * ga;
                ROTY[1] += (ROTYT[1] - ROTY[1]) * ga;
                ROTY[2] += (ROTYT[2] - ROTY[2]) * ga;
            }
            BTH += wrapPi(BTHT - BTH) * ga;
            BEv += (BEON - BEv) * ga;
        }
        PEv += (PET - PEv) * (PET > PEv ? pa : pr);
        if (PEv < 1e-7)
            PEv = 0;
        FVv += (FVT - FVv) * fa;
        if (FVv < 1e-6)
            FVv = 0;
        clk_(S);
        const lo_ = low(S) + tapv(S);
        const c = chaos(S);
        if (++hnc >= S * .08) {
            hnc = 0;
            hnt = c;
        }
        hnv += .0025 * (hnt - hnv);
        oph += P.fr * (1 + P.fm * c * 8) / S;
        oph -= Math.floor(oph);
        const wn = Math.random() * 2 - 1;
        bnk(wn, S);
        SV_[0] = P.mc * c;
        SV_[1] = P.mo * wv(oph);
        SV_[10] = B2(wn, S, c);
        let x = lo_ * P.lrt;
        for (let i = 0; i < 11; i++) {
            let v = SV_[i];
            if (XF[i])
                v = XSP[i](v);
            if (XS[i])
                v = XSU[i](v);
            x += v;
        }
        for (let j = 0; j < order.length; j++) {
            const m = order[j];
            if (ON[m])
                x = F[m](x);
        }
        let y0 = x - px_ + .995 * hp;
        px_ = x;
        hp = Math.abs(y0) < 1e-20 ? 0 : y0;
        if (QD > 0)
            y0 = qeq(y0, 0);
        const y = (y0 + P.br * 3 * (y0 - bp)) * P.dr;
        bp = y0;
        clipT++;
        if (y > 1 || y < -1)
            clipN++;
        const fvL = fdx(c);
        let sL = cl(((((1 - P.hc) * Math.tanh(y * 1.5) + P.hc * cl(y)) * (1 - .75 * FVv) + FVv * 1.05 * Math.tanh(1.6 * fvL)) + lo_ * (1 - P.lrt)) * P.mv), sR = sL;
        // the voices of the drawn loops: their two coordinates in stereo, folded to one in mono
        cvox(S);
        if (!STE) {
            sL += (CVL + CVR) * .5;
            sR = sL;
        }
        if (STE) {
            if (P.cpl > 0 && (RS == 0 || RS - 1 == sel))
                coupleK(.2 * P.cpl * P.cpl * P.cpl, CKS);
            const cR = chaosR(S);
            if (++hncR >= S * .08) {
                hncR = 0;
                hntR = cR;
            }
            hnvR += .0025 * (hntR - hnvR);
            ophR += P.fr * (1 + P.fm * cR * 8) / S;
            ophR -= Math.floor(ophR);
            const wnR = Math.random() * 2 - 1;
            bnkR(wnR, S);
            SV_R[0] = P.mc * cR;
            SV_R[1] = P.mo * wv(ophR);
            SV_R[10] = B2R(wnR, S, cR);
            let xR = lo_ * P.lrt;
            for (let i = 0; i < 11; i++) {
                let v = SV_R[i];
                if (XF[i])
                    v = XSPR[i](v);
                if (XS[i])
                    v = XSUR[i](v);
                xR += v;
            }
            for (let j = 0; j < order.length; j++) {
                const m = order[j];
                if (ON[m])
                    xR = FR[m](xR);
            }
            let y0R = xR - px_R + .995 * hpR;
            px_R = xR;
            hpR = Math.abs(y0R) < 1e-20 ? 0 : y0R;
            if (QD > 0)
                y0R = qeq(y0R, 2 * NQF);
            const yR = (y0R + P.br * 3 * (y0R - bpR)) * P.dr;
            bpR = y0R;
            clipT++;
            if (yR > 1 || yR < -1)
                clipN++;
            sR = cl(((((1 - P.hc) * Math.tanh(yR * 1.5) + P.hc * cl(yR)) * (1 - .75 * FVv) + FVv * 1.05 * Math.tanh(1.6 * fdxR(cR))) + lo_ * (1 - P.lrt)) * P.mv);
            sL += CVL;
            sR += CVR;
            const dt = Math.min(P.pcs * .8 / S, .02), dx = 10 * (my_ - mx_), dy = mx_ * (28 - mz_) - my_, dz = mx_ * my_ - 8 / 3 * mz_;
            mx_ += dx * dt;
            my_ += dy * dt;
            mz_ += dz * dt;
            if (!(Math.abs(mx_) < 80)) {
                mx_ = 1;
                my_ = 1;
                mz_ = 1;
            }
            const nx = cl(mx_ / 20), ny = cl(my_ / 25), nz = cl((mz_ - 25) / 20);
            hilb(sL);
            if (P.cj > 0) {
                sL = hD;
                const ph = Math.PI * (P.cjp + .5 * P.cjc * ny);
                sR = (1 - P.cj) * sR + P.cj * (Math.cos(ph) * hD + Math.sin(ph) * hA);
            }
            const M = (sL + sR) * .5, D = (sL - sR) * .5 * P.sw, th = Math.max(0, Math.min(1, nx * P.pnd * .5 + .5 + GP)) * 1.5708;
            sL = (M + D) * Math.cos(th) * 1.4142;
            sR = (M - D) * Math.sin(th) * 1.4142;
            dlb[dw] = sL;
            drb[dw] = sR;
            const D0 = P.phd * .001 * S * (1 - BEv);
            sL = dly(dlb, D0 * (.5 + .5 * ny));
            sR = dly(drb, D0 * (.5 + .5 * nz));
            dw = (dw + 1) & 4095;
        }
        let L = 0, LR = 0;
        if (lm == 4 && ctick && cstep == 0) {
            lm = 1;
            lw = 0;
        }
        if (lm == 1) {
            lb[lw] = sL;
            lbR[lw] = sR;
            lw++;
            if (lw >= llen) {
                lm = 2;
                lp = 0;
            }
        }
        else if (lm == 2 || lm == 3) {
            const i = lp | 0, f = lp - i, i2 = i + 1 < llen ? i + 1 : 0;
            L = lb[i] * (1 - f) + lb[i2] * f;
            LR = lbR[i] * (1 - f) + lbR[i2] * f;
            if (LF) {
                L = LSP(L);
                LR = LSPR(LR);
            }
            if (LS) {
                L = LSU(L);
                LR = LSUR(LR);
            }
            if (lm == 3) {
                lb[i] = cl(lb[i] + sL * .7);
                lbR[i] = cl(lbR[i] + sR * .7);
                lod += P.lsp;
                if (lod >= llen)
                    lm = 2;
            }
            lp += P.lsp;
            if (lp >= llen)
                lp -= llen;
        }
        if (FI < 1)
            FI = Math.min(1, FI + .4 / S);
        let og = AG * FI * PEv;
        if (GCUT > 0) {
            GCUT--;
            og = 0;
        }
        oL[q] = cl(lim((sL + L * P.lv) * og));
        if (oR)
            oR[q] = cl(lim((sR + LR * P.lv) * og));
    }
    guard(performance.now() - T0, n / S * 1000);
}
const XFMAX = 4;
let ovl = 0, cpuMsg = '', cpuT = 0;
const nOn = a => a.reduce((x, v) => x + (v ? 1 : 0), 0), cpuNote = t => {
    cpuMsg = t;
    cpuT = Date.now();
};
function capXF() {
    while (nOn(XF) > XFMAX) {
        for (let i = 10; i >= 0; i--)
            if (XF[i]) {
                XF[i] = false;
                break;
            }
    }
}
function guard(ms, budget) {
    if (ms > .8 * budget) {
        if (++ovl >= 3) {
            ovl = 0;
            shed();
        }
    }
    else if (ovl > 0)
        ovl--;
}
function shed() {
    let w = '';
    const i = XF.findIndex(v => v);
    if (i >= 0) {
        XF[i] = false;
        w = '「音源ごとの FFT」を一つ';
    }
    else {
        const j = XS.findIndex(v => v);
        if (j >= 0) {
            XS[j] = false;
            w = '「音源ごとの SU₂」を一つ';
        }
        else if (LF) {
            LF = 0;
            w = '「ループの FFT」を';
        }
        else if (STE) {
            STE = 0;
            w = '「ステレオ」を';
        }
        else if (ON.spec) {
            ON.spec = 0;
            w = '「FFT モジュール」を';
        }
        else if (QON) {
            QON = 0;
            w = '「量子の床」を';
        }
    }
    if (w)
        cpuNote('処理が重いため' + w + '止めました');
}
$('go').onclick = async function () {
    if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        node = ctx.createScriptProcessor(2048, 1, 2);
        node.onaudioprocess = proc;
        an = ctx.createAnalyser();
        an.fftSize = 1024;
        an.minDecibels = -88;
        an.maxDecibels = -24;
        node.connect(an);
        const spl = ctx.createChannelSplitter(2), zg = ctx.createGain();
        zg.gain.value = 0;
        anL = ctx.createAnalyser();
        anR = ctx.createAnalyser();
        anL.fftSize = anR.fftSize = 1024;
        node.connect(spl);
        spl.connect(anL, 0);
        spl.connect(anR, 1);
        anL.connect(zg);
        anR.connect(zg);
        zg.connect(ctx.destination);
        an.connect(ctx.destination);
        rd = ctx.createMediaStreamDestination();
        an.connect(rd);
        scope();
    }
    if (!run) {
        FI = 0;
        await ctx.resume();
        run = true;
        this.textContent = '■ 沈黙';
    }
    else {
        await ctx.suspend();
        run = false;
        this.textContent = '▶ 点火';
    }
};
