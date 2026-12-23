import * as THREE from 'three';
import { Scena } from './scena.js';
import { Proba } from './proba.js';
import { Siec } from './siec.js';
import { Harfa } from './harfa.js';
import { podepnij, dlaSceny, stan, odpowiedz } from './konfigurator.js';
import { jezyk, t, J } from './jezyk.js';
import { TYTUL, UI } from './tresc.mjs';
import { clamp } from './util.js';
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)], html = document.documentElement, S = JSON.parse($('#slownik').textContent);
const par = new URLSearchParams(location.search), test = __TEST__ && par.has('test'), spokoj = matchMedia('(prefers-reduced-motion: reduce)');
const st = { t: 0, dt: 0, x: .5, y: .5, jest: false, spokoj: spokoj.matches }; spokoj.addEventListener('change', () => { st.spokoj = spokoj.matches; });
const zapis = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* bez zapisu też działa */ } } };
let r = null, pl = null, sc = null, pro = null, sie = null, dpr = 1, dprMax = 2, klucz = ''; const okno = $('.scena'), panel = $('.kf'), nazwy = $$('.nazwa'), nav = $('.nav');

// harfa: gra po naciśnięciu przycisku, a struny na ekranie drgają razem z nią
const harfa = new Harfa((m, v) => { const u = clamp((88 - m) / 55), sila = .10 + .30 * v; if (sc && naEkranie(okno)) sc.szarp(Math.round(u * (sc.xs.length - 1)), .32 + .3 * ((m * .37) % 1), sila, false); else if (pro?.wid) pro.szarp(Math.round(u * 35), .2 + .6 * ((m * .37) % 1), sila * .8, false); else if (sie?.wid) sie.iskra(m, v); }), dzwiek = (u, s) => harfa.dotyk(u, s), muz = $('.muzyka');
const naEkranie = (e) => { const b = e.getBoundingClientRect(); return b.bottom > 80 && b.top < innerHeight; };
muz.addEventListener('click', () => { const gra = muz.getAttribute('aria-pressed') !== 'true'; muz.setAttribute('aria-pressed', gra); if (gra) harfa.start(); else harfa.stop(); });
document.addEventListener('visibilitychange', () => { if (muz.getAttribute('aria-pressed') === 'true') { if (document.hidden) harfa.stop(); else harfa.start(); } });

try { r = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); r.toneMapping = THREE.NeutralToneMapping; pl = r.domElement; pl.className = 'rysunek'; pl.setAttribute('aria-hidden', 'true'); okno.prepend(pl); sc = new Scena(r); sc.dzwiek = dzwiek; pro = new Proba($('.proba')); pro.dzwiek = dzwiek; sie = new Siec($('.nauka')); sie.dzwiek = dzwiek; } catch (e) { html.classList.add('bez3d'); if (test) throw e; }

// wersja kolorystyczna: zawsze zaczyna ciemna, jasna tylko po świadomym wyborze (te same klucze co na obecnej stronie)
const gm = $('.motyw'); function motyw(n, pamietaj) { html.dataset.motyw = n; $('meta[name=theme-color]').content = n === 'ciemna' ? '#0b1638' : '#f7f1e6'; etMotyw(); if (pamietaj) { zapis.set('gws-theme', n === 'ciemna' ? 'dark' : 'light'); zapis.set('gws-theme-explicit', '1'); } sc?.motyw(n); pro?.motyw(n); sie?.motyw(n); if (sc && klucz) { st.dt = 0; sc.klatka(st); } }
const etMotyw = () => { const e = t(html.dataset.motyw === 'ciemna' ? UI.jasna : UI.ciemna); gm.setAttribute('aria-label', e); gm.title = e; }; gm.addEventListener('click', () => motyw(html.dataset.motyw === 'ciemna' ? 'jasna' : 'ciemna', true));

let wybT = 0, wyb = -1, nadT = 0, nad = -1;
const kf = podepnij((s) => { sc?.ustaw(s); pro?.ustaw(s, stan.obszary[0]); nazwy.forEach((e, z) => { if (z > 5) $('small', e).textContent = odpowiedz(z); }); }, (z) => { wyb = z; clearTimeout(wybT); wybT = setTimeout(() => { wyb = -1; }, 2600); });
function mow(i, pamietaj) { jezyk(i, S, TYTUL); etMotyw(); kf.rysuj(); pro?.jezyk(); sie?.jezyk(); if (pamietaj) zapis.set('gws-lang', i ? 'en' : 'pl'); }
$$('[data-j]').forEach((b) => b.addEventListener('click', () => mow(+b.dataset.j, true)));

function rozmiar(sila) {
  if (!sc) return; const w = okno.clientWidth, h = okno.clientHeight; if (!w || !h) return; dpr = Math.min(devicePixelRatio || 1, dprMax, Math.sqrt(5.2e6 / (w * h))); const pw = panel.getBoundingClientRect(), lewy = w < 860 ? 0 : (pw.right + 18) / w, k = [w, h, dpr.toFixed(3), lewy.toFixed(3)].join(); if (!sila && k === klucz) return; klucz = k; r.setPixelRatio(dpr); r.setSize(w, h, false); sc.rozmiar(w, h, dpr, lewy);
}
// nazwa części strun pokazuje się u góry, przed strunami, gdy kursor jest nad nią albo gdy właśnie ją wybrano
let wcis = null; okno.addEventListener('pointerdown', (e) => { wcis = [e.clientX, e.clientY]; }); okno.addEventListener('click', (e) => { if (!sc || (wcis && Math.hypot(e.clientX - wcis[0], e.clientY - wcis[1]) > 10)) return; const b = okno.getBoundingClientRect(), z = sc.grupa(sc.punkt((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height)); if (z >= 0 && z < 6) kf.przelacz(z); });
function etykiety(dt) {
  okno.classList.toggle('reka', sc.naj >= 0 && sc.naj < 6);
  if (sc.naj >= 0) { nad = sc.naj; nadT = .45; } else if ((nadT -= dt) < 0) nad = -1; const z = nad >= 0 ? nad : wyb; if (z < 0) { nazwy.forEach((e) => e.classList.remove('jest')); return; }
  const e = nazwy[z], x = sc.w.uX.value[z], b = sc.w.uB.value[z] / 2, a = sc.naEkran(x - b, 2.4, 0)[0], c = sc.naEkran(x + b, 2.4, 0)[0], sr = (a + c) / 2, pol = e.offsetWidth / 2, lewa = sc.waski ? 14 : sc.lewy * sc.szer + 6, y = sc.waski ? 12 : Math.max(96, panel.getBoundingClientRect().top - okno.getBoundingClientRect().top - 4), tx = clamp(sr, lewa + pol, sc.szer - 14 - pol);
  e.style.transform = `translate(${(tx - pol).toFixed(1)}px,${y.toFixed(1)}px)`; e.style.setProperty('--x', (sr - tx).toFixed(1) + 'px'); e.style.setProperty('--w', (c - a + 10).toFixed(1) + 'px'); nazwy.forEach((q) => q.classList.toggle('jest', q === e));
}
let pop = 0, ostr = 0, wolne = 0;
function krok(dt) { st.dt = dt; st.t += dt; rozmiar(false); sc.klatka(st); etykiety(dt); }
function petla(c) { requestAnimationFrame(petla); const sur = c - pop, dt = Math.min(.05, sur / 1000 || .016); pop = c; if (document.hidden || !sc) return; pro.klatka(dt, st.spokoj, dprMax); sie.klatka(dt, st.spokoj, dprMax); if (!naEkranie(okno)) return; krok(dt); ostr++; if (ostr > 30 && sur < 400) { wolne = wolne * .95 + sur * .05; if (wolne > 27 && dprMax > .75 && ostr > 90) { dprMax = Math.max(.75, dpr * .8); ostr = 0; wolne = 0; rozmiar(true); } } }
addEventListener('pointermove', (e) => { const b = okno.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height; st.x = x; st.y = y; st.jest = !!e.target.closest?.('.tor') && !e.target.closest('.kf') && x >= 0 && x <= 1 && y >= 0 && y <= 1; }, { passive: true });
document.addEventListener('pointerleave', () => { st.jest = false; }); addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') setTimeout(() => { st.jest = false; }, 900); }); addEventListener('resize', () => rozmiar(false));

// menu: zawsze na ekranie, po przewinięciu dostaje tło
const mg = $('.menu-g'), otworz = (v) => { nav.classList.toggle('otwarte', v); mg.setAttribute('aria-expanded', v); }; mg.addEventListener('click', () => otworz(!nav.classList.contains('otwarte'))); addEventListener('keydown', (e) => { if (e.key === 'Escape') otworz(false); }); document.addEventListener('click', (e) => { if (!e.target.closest('.nav')) otworz(false); });
const linki = $$('nav a'), cele = linki.map((a) => $(a.getAttribute('href'))), pozycja = () => { nav.classList.toggle('tlo', scrollY > 24); const y = innerHeight * .4; let n = -1; cele.forEach((c, i) => { if (c.getBoundingClientRect().top <= y) n = i; }); if (scrollY + innerHeight > html.scrollHeight - 40) n = linki.length - 1; linki.forEach((a, i) => (i === n ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))); }; addEventListener('scroll', pozycja, { passive: true }); pozycja();
$$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); otworz(false); const c = a.getAttribute('href'); if (c === '#gora' || c === '#rozwiazanie') scrollTo({ top: 0, behavior: st.spokoj ? 'auto' : 'smooth' }); else $(c)?.scrollIntoView({ behavior: st.spokoj ? 'auto' : 'smooth', block: 'start' }); }));

// linie między wierszami też są strunami
$$('.d-poz, .f-lista details').forEach((li, i) => {
  const N = 'http://www.w3.org/2000/svg', s = document.createElementNS(N, 'svg'), p = document.createElementNS(N, 'path'); for (const [a, b] of [['class', 'linia'], ['aria-hidden', 'true'], ['viewBox', '0 0 1000 40'], ['preserveAspectRatio', 'none']]) s.setAttribute(a, b); p.setAttribute('d', 'M0 20 L1000 20'); s.append(p); (li.querySelector('summary') ?? li).prepend(s);
  let a = 0, t0 = 0, x = 500, w = 0; li.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'mouse' || st.spokoj) return; const b = li.getBoundingClientRect(); x = clamp((e.clientX - b.left) / b.width, .08, .92) * 1000; a = 11; t0 = performance.now(); dzwiek((i * .13) % 1, .5); if (w) return; w = 1; requestAnimationFrame(function f(n) { const u = (n - t0) / 1000, y = 20 + a * Math.exp(-u * 3.1) * Math.cos(u * 34); p.setAttribute('d', u > 1.9 ? 'M0 20 L1000 20' : `M0 20 Q${x} ${(y * 2 - 20).toFixed(2)} 1000 20`); if (u > 1.9) w = 0; else requestAnimationFrame(f); }); });
});
mow({ pl: 0, en: 1 }[par.get('lang') ?? zapis.get('gws-lang')] ?? 0); motyw(par.get('theme') === 'light' || (!par.has('theme') && zapis.get('gws-theme-explicit') === '1' && zapis.get('gws-theme') === 'light') ? 'jasna' : 'ciemna');
document.fonts.ready.then(() => { rozmiar(true); if (sc) krok(.016); if (!__TEST__ || !test) requestAnimationFrame(petla); else window.__gws = { sc, pro, sie, st, kf, motyw, mow, harfa, J, stan: dlaSceny, krok(n, dt = 1 / 60, d = false) { const T = d === 'p' ? pro : sie, R = d ? T.r : r, q = R.render; R.render = () => {}; const f = d ? () => { T.wid = true; T.klatka(dt, st.spokoj, 2); } : () => krok(dt); for (let i = 0; i < n - 1; i++) f(); R.render = q; f(); const g = R.getContext(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); } }; });
