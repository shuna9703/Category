#!/usr/bin/env node
// Builds index.html from src/.
//   src/page.html    the page, with two markers: /*@css*/ and //@js
//   src/css/*.css    stylesheets, in name order
//   src/engine/*.js  the sound engine and the deck (shared top-level scope), in name order
//   src/field/*.js   the playing surface, in name order, wrapped together in one closure
// Usage: node tools/build.mjs            write index.html
//        node tools/build.mjs --check    fail if index.html is not what src/ builds
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = p => readFileSync(join(root, p), 'utf8');
const parts = (d, ext) => readdirSync(join(root, d)).filter(f => f.endsWith(ext)).sort().map(f => read(join(d, f)));

export function build() {
    const css = parts('src/css', '.css').join('\n');
    const js = parts('src/engine', '.js').join('\n')
        + '// ===== the field: the whole screen is one instrument (touch → sound; the knobs live in the deck) =====\n'
        + '(function () {\n' + parts('src/field', '.js').join('\n') + '})();\n';
    if (/<\/script/i.test(js)) throw new Error('a script contains "</script", which would end the page’s script early');
    const page = read('src/page.html');
    for (const m of ['/*@css*/', '//@js'])
        if (page.split(m).length !== 2) throw new Error('src/page.html must contain ' + m + ' exactly once');
    // replacement functions, so that "$" in the sources is never read as a replacement pattern
    return page.replace('/*@css*/', () => css).replace('//@js', () => js);
}

if (import.meta.url === 'file://' + process.argv[1] || process.argv[1]?.endsWith('build.mjs')) {
    const html = build(), out = join(root, 'index.html');
    if (process.argv.includes('--check')) {
        const ok = existsSync(out) && readFileSync(out, 'utf8') === html;
        console.log(ok ? 'index.html is up to date' : 'index.html is out of date: run  node tools/build.mjs');
        process.exit(ok ? 0 : 1);
    }
    writeFileSync(out, html);
    console.log('wrote index.html (' + Math.round(html.length / 1024) + ' KB)');
}
