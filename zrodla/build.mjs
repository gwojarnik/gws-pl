// Bezpieczny skrypt budujący w czystym Node.js (bez esbuild, bez three.js, bez sieci).
// Zapisuje wyłącznie ../index.html, ../polityka-prywatnosci.html oraz ../regulamin.html w /Volumes/main/gw/Projects/gws-pl/.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { strona, SLOWNIK } from './src/strona.mjs';
import * as P from './src/prawne.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SITE_ROOT = path.resolve(__dirname, '..');
const AUDIO_DIR = path.join(SITE_ROOT, 'audio');
const ALLOWED_FILES = new Set([
  path.join(SITE_ROOT, 'index.html'),
  path.join(SITE_ROOT, 'polityka-prywatnosci.html'),
  path.join(SITE_ROOT, 'regulamin.html'),
]);

function assertSafeOutput(targetPath) {
  const resolved = path.resolve(targetPath);
  if (resolved === AUDIO_DIR || resolved.startsWith(AUDIO_DIR + path.sep)) {
    throw new Error(`BLOKADA BEZPIECZENSTWA: zakaz zapisu w audio/: ${resolved}`);
  }
  if (!ALLOWED_FILES.has(resolved)) {
    throw new Error(`BLOKADA BEZPIECZENSTWA: nieoczekiwana sciezka wyjsciowa: ${resolved}`);
  }
  return resolved;
}

const MODULES = [
  { id: './util.js', file: 'src/util.js' },
  { id: './tresc.mjs', file: 'src/tresc.mjs' },
  { id: './jezyk.js', file: 'src/jezyk.js' },
  { id: './utwor.js', file: 'src/utwor.js' },
  { id: './harfa.js', file: 'src/harfa.js' },
  { id: './struny.js', file: 'src/struny.js' },
  { id: './separatory.js', file: 'src/separatory.js' },
  { id: './proba.js', file: 'src/proba.js' },
  { id: './konfigurator.js', file: 'src/konfigurator.js' },
  { id: './main.js', file: 'src/main.js' },
];

function esmToCjs(code) {
  let out = code;
  out = out.replace(/^import\s+\{([^}]+)\}\s+from\s+['"]([^'"]+)['"];?\s*$/gm, (_, names, spec) => {
    const mapped = names
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => {
        const m = s.match(/^(\w+)\s+as\s+(\w+)$/);
        return m ? `${m[1]}: ${m[2]}` : s;
      })
      .join(', ');
    return `const { ${mapped} } = __req('${spec}');`;
  });
  out = out.replace(/^import\s+\*\s+as\s+(\w+)\s+from\s+['"]([^'"]+)['"];?\s*$/gm, (_, ns, spec) => {
    return `const ${ns} = __req('${spec}');`;
  });
  const exports = [];
  out = out.replace(/^export\s+(const|let|var)\s+(\w+)\b/gm, (_, kw, name) => {
    exports.push(name);
    return `${kw} ${name}`;
  });
  out = out.replace(/^export\s+function\s+(\w+)\b/gm, (_, name) => {
    exports.push(name);
    return `function ${name}`;
  });
  out = out.replace(/^export\s+class\s+(\w+)\b/gm, (_, name) => {
    exports.push(name);
    return `class ${name}`;
  });
  if (exports.length) {
    out += '\n' + exports.map((n) => `exports.${n} = ${n};`).join('\n') + '\n';
  }
  return out;
}

function bundleJs() {
  const parts = [];
  parts.push('(function(){"use strict";');
  parts.push('const __mods = {}; const __cache = {};');
  parts.push('function __req(id){ if(__cache[id]) return __cache[id].exports; if(!__mods[id]) throw new Error("Brak modulu: "+id); const m = __cache[id] = { exports: {} }; __mods[id](m.exports, __req); return m.exports; }');
  for (const mod of MODULES) {
    const src = fs.readFileSync(path.join(__dirname, mod.file), 'utf8');
    parts.push(`__mods[${JSON.stringify(mod.id)}] = function(exports, __req){\n${esmToCjs(src)}\n};`);
  }
  parts.push('__req("./main.js");');
  parts.push('})();');
  const bundled = parts.join('\n').replace(/<\/script/gi, '<\\/script');
  new Function(bundled);
  return bundled;
}

function buildFontCss() {
  let ff = '/* Krój pisma: Instrument Sans, Copyright 2022 The Instrument Sans Project Authors, licencja SIL Open Font License 1.1 */\n';
  for (const c of ['latin', 'latin-ext']) {
    const b64 = fs.readFileSync(path.join(__dirname, `fonty/instrument-${c}.woff2`)).toString('base64');
    const range = c === 'latin'
      ? 'U+0020-007E,U+00A0-00FF,U+2013,U+2018-2019,U+201C-201E,U+2212'
      : 'U+0104-0107,U+0118-0119,U+0141-0144,U+015A-015B,U+0179-017C';
    ff += `@font-face{font-family:"Instrument";font-weight:400 700;font-display:block;src:url(data:font/woff2;base64,${b64}) format("woff2");unicode-range:${range};}\n`;
  }
  return ff;
}

const css = (n) => fs.readFileSync(path.join(__dirname, `src/${n}.css`), 'utf8');
const tw = (t) => t
  .replace(/(^|[\s(])([aiouwzAIOUWZ]) /g, '$1$2\u00a0')
  .replace(/(^|[\s(\u00a0])([aiouwzAIOUWZ]) /g, '$1$2\u00a0');

const ff = buildFontCss();
const js = bundleJs();

let html = fs.readFileSync(path.join(__dirname, 'src/index.html'), 'utf8');
html = html
  .replace('<!--STRONA-->', () => strona)
  .replace(/>([^<>]+)</g, (m, t) => '>' + tw(t) + '<');
html = html.replace('/*SLOWNIK*/', () => JSON.stringify(SLOWNIK.map(([a, b]) => [tw(a), b])).replace(/</g, '\\u003c'));
html = html.replace('/*STYL*/', () => ff + css('podstawa') + css('struny') + css('style'));
html = html.replace('/*SKRYPT*/', () => js);

const indexPath = assertSafeOutput(path.join(SITE_ROOT, 'index.html'));
fs.writeFileSync(indexPath, html, 'utf8');
console.log('Zapisano:', indexPath, `${(html.length / 1024).toFixed(1)} kB`, `JS ${(js.length / 1024).toFixed(1)} kB`, /[—–]/.test(strona + JSON.stringify(SLOWNIK)) ? 'UWAGA: dlugi myslnik!' : 'OK');

const ikona = fs.readFileSync(path.join(__dirname, 'src/index.html'), 'utf8').match(/<link rel="icon".*>/)[0];
const pol = (s) => s.replace(/<article data-l="pl"[\s\S]*?<\/article>/, (a) => a.replace(/>([^<>]+)</g, (m, x) => '>' + tw(x).replace(/\b(art|ust|lit)\. (?=\S)/g, '$1.\u00a0') + '<'));
for (const d of P.DOKUMENTY) {
  let s = fs.readFileSync(path.join(__dirname, 'src/prawne.html'), 'utf8');
  for (const [k, v] of [
    ['/*TYTUL*/', 'gws.pl: ' + d.tyt[0]],
    ['/*OPIS*/', d.opis],
    ['/*PLIK*/', d.plik],
    ['/*IKONA*/', ikona],
    ['/*TYTULY*/', JSON.stringify(d.tyt)],
    ['/*STYL*/', ff + css('podstawa') + css('prawne')],
    ['<!--STRONA-->', pol(P.strona(d))],
  ]) {
    s = s.replace(k, () => v);
  }
  const docPath = assertSafeOutput(path.join(SITE_ROOT, d.plik));
  fs.writeFileSync(docPath, s, 'utf8');
  console.log('Zapisano:', docPath, `${(s.length / 1024).toFixed(1)} kB`, /[—–]/.test(s) ? 'UWAGA: dlugi myslnik!' : 'OK');
}
