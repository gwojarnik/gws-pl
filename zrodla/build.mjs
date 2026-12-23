// Składa stronę główną i podstrony prawne, każdą w jeden plik. node build.mjs zapisuje je w folderze wyżej (strona gws.pl),
// node build.mjs --proba zapisuje dist/podglad.html z trybem testowym.
const PROBA = process.argv.includes('--proba'), CEL = PROBA ? 'dist/podglad.html' : '../index.html';
import { build } from 'esbuild'; import fs from 'fs'; import { strona, SLOWNIK } from './src/strona.mjs'; import * as P from './src/prawne.mjs';
const b = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', write: false, target: 'es2022', legalComments: 'inline', define: { __TEST__: String(PROBA) } }), js = b.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
let ff = '/* Krój pisma: Instrument Sans, Copyright 2022 The Instrument Sans Project Authors, licencja SIL Open Font License 1.1 */\n'; for (const c of ['latin', 'latin-ext']) ff += `@font-face{font-family:"Instrument";font-weight:400 700;font-display:block;src:url(data:font/woff2;base64,${fs.readFileSync(`fonty/instrument-${c}.woff2`).toString('base64')}) format("woff2");unicode-range:${c === 'latin' ? 'U+0020-007E,U+00A0-00FF,U+2013,U+2018-2019,U+201D-201E' : 'U+0104-0107,U+0118-0119,U+0141-0144,U+015A-015B,U+0179-017C'};}\n`;
const css = (n) => fs.readFileSync(`src/${n}.css`, 'utf8');
// twarde spacje po jednoliterowych wyrazach
const tw = (t) => t.replace(/(^|[\s(])([aiouwzAIOUWZ]) /g, '$1$2\u00a0').replace(/(^|[\s(\u00a0])([aiouwzAIOUWZ]) /g, '$1$2\u00a0');
let h = fs.readFileSync('src/index.html', 'utf8').replace('<!--STRONA-->', () => strona).replace(/>([^<>]+)</g, (m, t) => '>' + tw(t) + '<');
h = h.replace('/*SLOWNIK*/', () => JSON.stringify(SLOWNIK.map(([a, b]) => [tw(a), b])).replace(/</g, '\\u003c')); h = h.replace('/*STYL*/', () => ff + css('podstawa') + css('style')).replace('/*SKRYPT*/', () => js); if (PROBA) fs.mkdirSync('dist', { recursive: true }); fs.writeFileSync(CEL, h);
console.log(CEL, (h.length / 1e6).toFixed(2) + ' MB, skrypt ' + (js.length / 1e3 | 0) + ' kB', /[—–]/.test(strona + JSON.stringify(SLOWNIK)) ? 'UWAGA: długi myślnik' : '');
// polityka prywatności i regulamin
if (!PROBA) for (const d of P.DOKUMENTY) {
  const ikona = fs.readFileSync('src/index.html', 'utf8').match(/<link rel="icon".*>/)[0], pol = (s) => s.replace(/<article data-l="pl"[\s\S]*?<\/article>/, (a) => a.replace(/>([^<>]+)</g, (m, x) => '>' + tw(x).replace(/\b(art|ust|lit)\. (?=\S)/g, '$1.\u00a0') + '<'));
  let s = fs.readFileSync('src/prawne.html', 'utf8'); for (const [k, v] of [['/*TYTUL*/', 'gws.pl: ' + d.tyt[0]], ['/*OPIS*/', d.opis], ['/*PLIK*/', d.plik], ['/*IKONA*/', ikona], ['/*TYTULY*/', JSON.stringify(d.tyt)], ['/*STYL*/', ff + css('podstawa') + css('prawne')], ['<!--STRONA-->', pol(P.strona(d))]]) s = s.replace(k, () => v);
  fs.writeFileSync('../' + d.plik, s); console.log('../' + d.plik, (s.length / 1e3 | 0) + ' kB', /[—–]/.test(s) ? 'UWAGA: długi myślnik' : '');
}
