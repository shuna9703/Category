#!/usr/bin/env node
// A quick health check of the sound engine, without a browser: loads index.html's script into a sandbox with
// stand-ins for the page, then renders every system and every preset through the real audio callback and checks
// that the output is finite, audible, and within the safety limiter.
// Usage: node tools/check.mjs [seconds per case, default 1]
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(root, 'index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*)<\/script>/)[1];
const SR = 44100, SECS = +(process.argv[2] || 1);

// anything the page touches that is not under test: a callable, indexable nothing
function nothing() {
    const f = function () { };
    const p = new Proxy(f, {
        get(t, k) { return k === Symbol.iterator ? function* () { } : k === Symbol.toPrimitive ? () => 0 : k === 'length' ? 0 : p; },
        apply() { return p; }, construct() { return p; }, set() { return true; }
    });
    return p;
}
function load() {
    const D = nothing();
    const sb = {
        window: {}, console, Blob, URL, Date, Math, performance, navigator: {},
        innerWidth: 390, innerHeight: 844, devicePixelRatio: 1,
        getComputedStyle: () => ({ getPropertyValue: () => ' #fff' }),
        setInterval() { }, clearInterval() { }, setTimeout() { return 0; }, clearTimeout() { },
        requestAnimationFrame() { }, addEventListener() { }, removeEventListener() { },
        Path2D: function () { return D; }, Option: function () { return D; },
        localStorage: { m: {}, getItem(k) { return this.m[k] ?? null; }, setItem(k, v) { this.m[k] = String(v); } },
        matchMedia: () => ({ matches: false, addEventListener() { } })
    };
    sb.document = new Proxy({}, { get: (t, k) => k === 'querySelectorAll' ? () => [] : (k === 'getElementById' || k === 'createElement' || k === 'querySelector') ? () => D : D });
    sb.globalThis = sb;
    vm.createContext(sb);
    // a running context, no CPU guard, and the hand held down so that every system sounds
    vm.runInContext(script + '\n;ctx={sampleRate:' + SR + '};guard=function(){};PET=1;PEv=1;', sb);
    return sb;
}
function render(sb, n) {
    let peak = 0, sum = 0, bad = 0, done = 0;
    const L = new Float32Array(2048), R = new Float32Array(2048);
    const buf = { numberOfChannels: 2, getChannelData: k => k ? R : L };
    while (done < n) {
        sb.proc({ outputBuffer: buf });
        for (const ch of [L, R]) for (let i = 0; i < 2048; i++) {
            const v = ch[i];
            if (!Number.isFinite(v)) { bad++; continue; }
            const a = Math.abs(v); if (a > peak) peak = a; sum += v * v;
        }
        done += 2048;
    }
    return { peak, rms: Math.sqrt(sum / (2 * done)), bad };
}
const cases = [];
const [systems, presets] = vm.runInContext('[SRC.slice(), Object.keys(PRE)]', load());
systems.forEach((s, i) => cases.push({ name: i + ' ' + s, setup: `setSel(${i});RS=0;` }));
cases.push({ name: '24 ' + systems[24] + ' (stereo pair)', setup: 'setSel(24);RS=0;STE=1;' });
presets.forEach(p => cases.push({ name: p, setup: `applyPreset(${JSON.stringify(p)});` }));

// pad by display width, so that Japanese names line up in a terminal
const pad = (t, w) => t + ' '.repeat(Math.max(1, w - [...t].reduce((n, ch) => n + (/[\u1100-\uffdc]/.test(ch) && !/[\u2010-\u2027\u0370-\u03ff]/.test(ch) ? 2 : 1), 0)));
let fails = 0;
for (const c of cases) {
    const sb = load();
    vm.runInContext(c.setup, sb);
    render(sb, SR / 2);                       // let the system settle
    const r = render(sb, SR * SECS);
    const why = r.bad ? 'non-finite samples' : r.peak > .46 ? 'louder than the limiter allows' : r.rms < 1e-4 ? 'silent' : '';
    if (why) fails++;
    console.log((why ? '✗ ' : '✓ ') + pad(c.name, 30) + ' peak ' + r.peak.toFixed(3) + '  rms ' + r.rms.toFixed(4) + (why ? '  ← ' + why : ''));
}
console.log(fails ? fails + ' of ' + cases.length + ' cases failed' : 'all ' + cases.length + ' cases passed');
process.exit(fails ? 1 : 0);
