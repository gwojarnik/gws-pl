// Interfejs konfiguratora: stan, kontrolki, animacja maskownicy i sterowanie kamerą. Obraz liczy silnik.js.
import {Silnik, KADR, SWIATLO, bryla, NS, AMT, ODSTEP, DOMKNIJ} from './silnik.js';
const $ = id => document.getElementById(id), ogr = (x, a, b) => Math.min(b, Math.max(a, x));

// Barwy słojów (sRGB): jasny / średni / ciemny ton, siła rysunku, widoczność porów i smug.
// Dwa pierwsze dęby mają wartości wprost z render_cad_v2.py.
const FORNIRY = {
  dab: {n: 'Dąb naturalny', jasny: '#cfab87', sredni: '#b7926e', ciemny: '#704b32', kontrast: 1.2, wzorzec: true},
  wedzony: {n: 'Dąb wędzony', jasny: '#746358', sredni: '#5b4b41', ciemny: '#1e1714', kontrast: 1.35, wzorzec: true},
  bielony: {n: 'Dąb bielony', jasny: '#e6dccd', sredni: '#d3c6b3', ciemny: '#a08d77', kontrast: 1.05},
  czarny: {n: 'Dąb czarny', jasny: '#45403d', sredni: '#2c2826', ciemny: '#0d0b0a', kontrast: 1.35},
  jesion: {n: 'Jesion', jasny: '#ecd9ba', sredni: '#d9bf98', ciemny: '#9a774f', kontrast: 1.3, smugi: .8},
  orzech: {n: 'Orzech', jasny: '#99704f', sredni: '#74503a', ciemny: '#36221a', kontrast: 1.05, pory: .55, smugi: 2.1},
  palisander: {n: 'Palisander', jasny: '#96553a', sredni: '#673523', ciemny: '#200e0a', kontrast: 1.5, pory: .5, smugi: 2.3},
  mahon: {n: 'Mahoń', jasny: '#a55a3a', sredni: '#81402a', ciemny: '#3d1a12', kontrast: .8, pory: .7, smugi: 1.9, prosty: true},
  tek: {n: 'Tek', jasny: '#b8844f', sredni: '#966638', ciemny: '#4b2e17', kontrast: 1.1, pory: .5, smugi: 1.7},
  wenge: {n: 'Wenge', jasny: '#6b4d3a', sredni: '#443025', ciemny: '#150e0b', kontrast: 1.6, pory: .9, prosty: true},
  zebrano: {n: 'Zebrano', ark: 'zebra', jasny: '#d6ae7c', sredni: '#b98a58', ciemny: '#3a2418', kontrast: 1.45, pory: .8},
  makassar: {n: 'Heban makassar', ark: 'makassar', jasny: '#a07650', sredni: '#6b452e', ciemny: '#140d0a', kontrast: 1.45, pory: .7, smugi: 1.2},
  tygrysie: {n: 'Tygrysie drewno', ark: 'tygrys', jasny: '#d08a50', sredni: '#ad6535', ciemny: '#2d140c', kontrast: 1.3, pory: .8, smugi: 1.3},
  bubinga: {n: 'Bubinga falista', ark: 'fala', jasny: '#b9603f', sredni: '#93422a', ciemny: '#431a12', kontrast: 1.1, pory: 1.2, smugi: 1.5},
  okotygrysa: {n: 'Klon „oko tygrysa”', ark: 'oczka', jasny: '#c77a36', sredni: '#9a4f20', ciemny: '#3b170b', kontrast: 1.15, pory: 1.15, smugi: 1.6},
  ptasie: {n: 'Klon ptasie oczko', ark: 'oczka', jasny: '#f2d8bc', sredni: '#e6c3a0', ciemny: '#a87450', kontrast: 1},
  falisty: {n: 'Klon falisty', ark: 'fala', jasny: '#f0d2b2', sredni: '#deb78e', ciemny: '#9c6845', kontrast: .9, pory: .8, smugi: 1.2},
  eukaliptus: {n: 'Eukaliptus dymiony', ark: 'fala', jasny: '#85715f', sredni: '#665445', ciemny: '#2a201a', kontrast: 1.1, pory: 1, smugi: 1.6},
  czorzech: {n: 'Czeczot orzechowy', ark: 'czeczot', jasny: '#a87a50', sredni: '#7b5236', ciemny: '#24130c', kontrast: 1.45, pory: 1, smugi: 1.5},
  cwiaz: {n: 'Czeczot wiązu', ark: 'czeczot', jasny: '#d3a473', sredni: '#b27c4e', ciemny: '#5a331e', kontrast: 1.3, pory: .95, smugi: 1.4},
  amboina: {n: 'Amboina', ark: 'czeczot', jasny: '#d98a4c', sredni: '#b55f2c', ciemny: '#54200e', kontrast: 1.3, pory: .95, smugi: 1.5},
  vavona: {n: 'Vavona (sekwoja)', ark: 'czeczot', jasny: '#b86a4a', sredni: '#8e4631', ciemny: '#3a1712', kontrast: 1.3, pory: .95, smugi: 1.4},
  mappa: {n: 'Mappa (topola)', ark: 'mappa', jasny: '#f0d1ae', sredni: '#dfb68e', ciemny: '#8a5a38', kontrast: 1.25, pory: 1.1, smugi: 1.5},
};
const GRUPY_F = {'Klasyczne': ['dab', 'bielony', 'wedzony', 'czarny', 'jesion', 'orzech', 'mahon', 'tek'], 'Egzotyczne': ['palisander', 'wenge', 'zebrano', 'makassar', 'tygrysie', 'bubinga'],
  'Z rysunkiem i czeczoty': ['okotygrysa', 'ptasie', 'falisty', 'eukaliptus', 'czorzech', 'cwiaz', 'amboina', 'vavona', 'mappa']};
const LAKIERY = [['#000000', 'czarny'], ['#f1efea', 'biały'], ['#8f8d89', 'szary'], ['#3b3d40', 'grafitowy'], ['#1c2b45', 'granatowy'], ['#23382e', 'butelkowa zieleń'], ['#6e1f1c', 'bordowy']];
const MASKI = [['#c4bdb4', 'len naturalny'], ['#e0dad2', 'len jasny'], ['#9b9a97', 'szara'], ['#4d4d4f', 'grafitowa'], ['#1f1f20', 'czarna'], ['#6d6c50', 'oliwkowa'], ['#a35a38', 'ruda'], ['#33435f', 'granatowa']];
const GRUPY_K = {
  'Beton': {beton_jasny: 'beton jasny', beton: 'beton szary', beton_antracyt: 'beton antracytowy', beton_deskowany: 'beton deskowany', beton_surowy: 'beton z porami'},
  'Spieki': {spiek_beton_piasek: 'spiek betonowy piaskowy', spiek_cement: 'spiek cementowy zacierany', spiek_beton_oksyd: 'spiek betonowy z rdzą', spiek_rdzawy: 'spiek rdzawy (oksydowana stal)', spiek_trawertyn: 'spiek trawertyn', spiek_calacatta: 'spiek Calacatta złota', spiek_pietra: 'spiek grafitowy z żyłą'},
  'Kamień i lastryko': {marmur_bialy: 'marmur biały', marmur_czarny: 'marmur czarny', marmur_zielony: 'marmur zielony', marmur_brazowy: 'marmur brązowy', granit_szary: 'granit szary', granit_czarny: 'granit czarny', granit_labrador: 'granit niebieski', lupek: 'łupek', lastryko_jasne: 'lastryko jasne', lastryko_ciemne: 'lastryko ciemne'}};
const KAMIENIE = Object.assign({}, ...Object.values(GRUPY_K));
const NOGI = {odsprzegajace: 'odsprzęgające', kolce: 'kolce na talerzykach', smukle: 'smukłe kolce'}, NOGI_KOLOR = {metal: 'jak terminale', czarne: 'czarne'};
const METALE = {zloty: 'złote', srebrny: 'srebrne', czarny: 'czarne'}, ZWROTNICE = {ukryta: 'ukryta', podstawa: 'w podstawie'}, PLYTKI = {mleczna: 'mleczna', czarna: 'czarna', zielona: 'zielona'}, FAKTURY = {len: 'len', plecionka: 'plecionka', jodelka: 'jodełka', koszyk: 'koszyk', melanz: 'melanż'}, WNETRZA = {cieple: 'ciepłe studio', studio: 'tło fotograficzne', salon: 'salon', odsluch: 'pokój odsłuchowy'}, FRONTY = {fornir: 'fornir', lakier: 'lakier', kamien: 'kamień'}, SKRZYNIE = {fornir: 'fornir', lakier: 'lakier'};

const BAZA = {skrzynia: 'fornir', fornir: 'dab', frontJak: true, fornirF: 'dab', lakierS: '#f1efea', front: 'fornir', lakier: '#000000', kamien: 'marmur_czarny', tkanina: '#c4bdb4', fakturaMaski: 'len', polyskS: 29, polyskF: 29, gruboscF: 30, gruboscP: 30, razem: false, metal: 'zloty', zwrotnica: 'ukryta', plytkaZw: 'mleczna', tlo: 'cieple',
  zalozona: true, maska: 'skrzynka', wysokosc: 900, szerokosc: 240, glebokosc: 340, wysSkrzyni: 490, szerTyl: 160, wygiecie: 10, rant: 10, odAmt: 30, odNs: 161, kier: SWIATLO.kier, wys: SWIATLO.wys, odl: SWIATLO.odl, moc: SWIATLO.moc, nozki: 'odsprzegajace', nozkiKolor: 'metal', wysNozek: 40};
const ZESTAWY = [['Skandynawski dąb', {...BAZA}],
  ['Czarny połysk', {...BAZA, fornir: 'wedzony', front: 'lakier', tkanina: '#e0dad2', polyskS: 36, polyskF: 100, metal: 'srebrny', tlo: 'studio', nozki: 'kolce'}],
  ['Marmur w salonie', {...BAZA, fornir: 'orzech', front: 'kamien', polyskS: 70, polyskF: 100, metal: 'czarny', tlo: 'salon', zalozona: false, nozkiKolor: 'czarne'}],
  ['Oko tygrysa', {...BAZA, fornir: 'okotygrysa', front: 'lakier', tkanina: '#1f1f20', polyskS: 88, polyskF: 100, metal: 'srebrny', tlo: 'salon', zalozona: false, nozki: 'smukle'}],
  ['Beton i eukaliptus', {...BAZA, fornir: 'eukaliptus', front: 'kamien', kamien: 'beton_deskowany', tkanina: '#4d4d4f', polyskS: 34, polyskF: 12, metal: 'czarny', tlo: 'salon', zalozona: false, nozkiKolor: 'czarne'}],
  ['Czeczot i grafit', {...BAZA, fornir: 'czorzech', front: 'kamien', kamien: 'spiek_pietra', tkanina: '#4d4d4f', polyskS: 80, polyskF: 60, metal: 'zloty', tlo: 'cieple', zalozona: false, nozki: 'kolce'}]];

// suwaki: klucz, opis, od, do, krok, zapis wartości
const mm = v => `${v} mm`, polysk = g => `${g < 12 ? 'mat' : g < 40 ? 'satyna' : g < 70 ? 'półpołysk' : g < 92 ? 'połysk' : 'wysoki'} ${g}%`;
const SUWAKI = {
  sPolysk: [['polyskF', 'Front', 0, 100, 1, polysk], ['polyskS', 'Skrzynia i podstawa', 0, 100, 1, polysk]],
  sWymiary: [['wysokosc', 'Wysokość frontu', 800, 1100, 5, mm], ['szerokosc', 'Szerokość frontu', 220, 350, 1, mm], ['glebokosc', 'Głębokość kolumny', 250, 450, 5, mm], ['wysSkrzyni', 'Wysokość skrzyni', 350, 600, 5, mm],
    ['szerTyl', 'Szerokość z tyłu', 150, 220, 1, mm], ['wygiecie', 'Wygięcie boków', 0, 15, .5, v => v ? `−${String(v).replace('.', ',')} mm` : 'proste'], ['rant', 'Rant przy froncie', 0, 20, 1, mm], ['gruboscF', 'Grubość frontu', 16, 60, 1, mm], ['gruboscP', 'Grubość podstawy', 16, 60, 1, mm]],
  sNozki: [['wysNozek', 'Wysokość nóżek', 10, 50, 1, mm]],
  sGlosniki: [['odAmt', 'Wysokotonowy', 0, 100, 1, mm], ['odNs', 'Nisko-średniotonowy', 0, 100, 1, mm]],
  sSwiatlo: [['kier', 'Kierunek', -180, 180, 1, v => `${v}°`], ['wys', 'Wysokość', 5, 80, 1, v => `${v}°`], ['odl', 'Odległość', 1.2, 3.2, .02, v => `${v.toFixed(1).replace('.', ',')} m`], ['moc', 'Jasność', 30, 200, 5, v => `${v}%`]],
};
const WSZ = Object.values(SUWAKI).flat(), DEF = Object.fromEntries(WSZ.map(x => [x[0], x]));

// ---------- zależności między wymiarami: co najwyżej i co najmniej wolno
function zakres(s, k) {
  const [, , a, b] = DEF[k], dno = s.rant + s.wysSkrzyni - 2;
  if (k === 'szerTyl') return [a, Math.max(a, s.szerokosc - 2 * s.rant)];
  if (k === 'odAmt') return [s.rant + 2, dno - NS - ODSTEP - AMT];
  if (k === 'odNs') return [s.rant + 2 + AMT + ODSTEP, dno - NS];
  return [a, b];
}
function porzadek(s, zm = {}) {
  for (const k in DEF) if (!['szerTyl', 'odAmt', 'odNs'].includes(k)) s[k] = ogr(s[k], DEF[k][2], DEF[k][3]);
  for (const k of ['szerTyl', 'odAmt', 'odNs']) s[k] = ogr(s[k], ...zakres(s, k));
  if ('odNs' in zm) s.odAmt = Math.min(s.odAmt, s.odNs - AMT - ODSTEP); else s.odNs = Math.max(s.odNs, s.odAmt + AMT + ODSTEP);   // głośniki odpychają się, zamiast nachodzić
  return s;
}
const KLUCZ = 'gws-konfigurator-1', KLUCZ_K = 'gws-konfigurator-konstrukcja-1', LISTY = {skrzynia: SKRZYNIE, fornir: FORNIRY, fornirF: FORNIRY, front: FRONTY, kamien: KAMIENIE, metal: METALE, zwrotnica: ZWROTNICE, plytkaZw: PLYTKI, fakturaMaski: FAKTURY, nozki: NOGI, nozkiKolor: NOGI_KOLOR, tlo: WNETRZA, maska: {skrzynka: 1, front: 1}};
function poprawny(s) {
  const o = {...BAZA}; if (!s) return o;
  for (const k in o) if (typeof s[k] === typeof o[k] && s[k] === s[k]) o[k] = s[k];
  if (!('fornirF' in s)) o.fornirF = o.fornir;   // zapis sprzed osobnego forniru frontu
  for (const k in LISTY) if (!Object.hasOwn(LISTY[k], o[k])) o[k] = BAZA[k];
  for (const k of ['lakier', 'lakierS', 'tkanina']) if (!/^#[0-9a-f]{6}$/i.test(o[k])) o[k] = BAZA[k];
  return porzadek(o);
}
let stan = poprawny(), hist = [], silnik;
window.konf = {stan: () => stan, fornirFrontu: () => fornirFrontu(), tryb: () => tryb};   // dla uklad.js i testów

// ---------- dwa widoki: klient decyduje tylko o wyglądzie, konstruktor o wszystkim
const KONSTRUKCJA = ['wysokosc', 'szerokosc', 'glebokosc', 'wysSkrzyni', 'szerTyl', 'wygiecie', 'rant', 'gruboscF', 'gruboscP', 'razem', 'odAmt', 'odNs', 'wysNozek'];
let tryb = 'klient', odlozone = null;   // odlozone: historia konstruktora na czas widoku klienta
const bezKonstrukcji = s => Object.fromEntries(Object.entries(s).filter(([k]) => !KONSTRUKCJA.includes(k)));
const konstrukcja = s => Object.fromEntries(KONSTRUKCJA.map(k => [k, s[k]]));
const dlaTrybu = s => tryb === 'klient' ? bezKonstrukcji(s) : s;   // „Cofnij” i „Od nowa” u klienta nie ruszają wymiarów
function ustawTryb(t) {
  if (t === tryb) return;
  if (t === 'klient') { odlozone = {hist, stan: JSON.stringify(stan)}; hist = []; }
  else { hist = odlozone?.hist ?? []; if (odlozone && odlozone.stan !== JSON.stringify(stan)) hist.push(odlozone.stan); odlozone = null; }   // zmiany klienta konstruktor cofa jednym krokiem
  tryb = t; zmien.trwa = false; $('pobInfo').textContent = ''; $('toast').classList.remove('jest'); pokaz();
}
// wygląd zapamiętuje się sam, parametry konstrukcyjne dopiero po kliknięciu „Zapisz”
let zapisane = JSON.stringify(konstrukcja(BAZA)), toastT = 0;
function toast(t, napis, fn, ms = napis ? 20000 : 10000) {   // napis i fn: przycisk w komunikacie; ms = 0: zostaje do odwołania
  const e = $('toast'); clearTimeout(toastT); e.textContent = t; e.style.pointerEvents = napis ? '' : 'none'; e.classList.add('jest'); if (ms) toastT = setTimeout(() => e.classList.remove('jest'), ms); if (!napis) return;
  const b = document.createElement('button'); b.textContent = napis; b.style.cssText = 'margin-left:10px;border:1px solid #ffffff66;background:none;border-radius:7px;padding:4px 10px'; b.onclick = () => { e.classList.remove('jest'); fn(); }; e.append(b);
}
function zapisz() {
  const k = JSON.stringify(konstrukcja(stan));
  try { localStorage.setItem(KLUCZ_K, k); if (localStorage.getItem(KLUCZ_K) !== k) throw 0; zapisane = k; toast('Zapisano zmiany'); }
  catch { toast('Nie udało się zapisać. Przeglądarka blokuje zapis danych tej strony.'); }
  pokaz();
}
function wczytajZapis() {
  const czyt = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, w = czyt(KLUCZ); let k = czyt(KLUCZ_K);
  if (!k && w && 'wysokosc' in w) { k = konstrukcja(poprawny(w)); try { localStorage.setItem(KLUCZ_K, JSON.stringify(k)); } catch {} }   // zapis z wcześniejszej wersji strony
  const s = poprawny({...w, ...k}); zapisane = JSON.stringify(konstrukcja(s)); return s;
}

// ---------- zmiany stanu
function zmien(zm, ciag) {
  if (!ciag || !zmien.trwa) hist.push(JSON.stringify(stan)); zmien.trwa = !!ciag; if (hist.length > 60) hist.shift();
  const przed = [stan.wysokosc, stan.glebokosc]; Object.assign(stan, zm); if (stan.razem) stan['gruboscP' in zm && !('gruboscF' in zm) ? 'gruboscF' : 'gruboscP'] = stan['gruboscP' in zm && !('gruboscF' in zm) ? 'gruboscP' : 'gruboscF'];
  porzadek(stan, zm); kadrPo(przed); pokaz();
}
function kadrPo([h, g]) { if (!silnik) return; const w = silnik.widok, a = stan.wysokosc / h, b = stan.glebokosc / g; if (a !== 1 || b !== 1) { w.cel.z *= a; w.cel.y *= b; w.odl = ogr(w.odl * a, 420, 3600); } }
const nazwa = (L, k) => L.find(x => x[0] === k)?.[1] ?? 'własny kolor';
const nazwaSkrzyni = () => stan.skrzynia === 'lakier' ? 'lakier ' + nazwa(LAKIERY, stan.lakierS) : FORNIRY[stan.fornir].n;
const jakSkrzynia = () => stan.skrzynia === 'fornir' && stan.frontJak, fornirFrontu = () => jakSkrzynia() ? stan.fornir : stan.fornirF;   // przy lakierowanej skrzyni front ma zawsze własny fornir
const nazwaFrontu = () => stan.front === 'fornir' ? jakSkrzynia() ? 'jak skrzynia' : FORNIRY[stan.fornirF].n : stan.front === 'lakier' ? 'lakier ' + nazwa(LAKIERY, stan.lakier) : KAMIENIE[stan.kamien];
// ostrzeżenia konstrukcyjne: [suwak, przy którym stoi ostrzeżenie, treść]; progi i treść bez zmian (D09)
function ostrzezenia() {
  const G = bryla(stan), u = [], wn = Math.round(2 * G.wc - 36);
  if (2 * G.wc < NS + 2) u.push(['szerokosc', `Skrzynia ma ${Math.round(2 * G.wc)} mm szerokości, a kosz głośnika 200 mm. Poszerz front albo zmniejsz rant.`]);
  else if (wn < 176) u.push(['szerokosc', `Przy ściankach 18 mm za frontem zostaje ${wn} mm, a otwór pod głośnik ma 176 mm. Potrzebne cieńsze ścianki albo szerszy front.`]);
  if (G.polowa(G.yt - stan.gruboscF) < 56) u.push(['szerTyl', 'Kołnierz bas-refleksu (104 mm) nie mieści się w spodzie skrzyni.']);
  return u;
}
const uwagi = () => ostrzezenia().map(x => x[1]);   // lista dla PDF
// ---------- widoki za ciężkie dla tej przeglądarki
// Program graficzny każdego wnętrza kompiluje karta. Jeśli przy którymś kontekst przepadł, kompilacja się nie udała albo przeglądarkę trzeba było zamknąć, zapamiętujemy go
// i pokazujemy lżejszy widok. Inaczej zapisane ustawienia wywoływałyby tę samą awarię po każdym odświeżeniu. Zapis znika po 14 dniach, po zmianie shadera albo wersji przeglądarki.
// Zamiennikiem jest tylko widok, który w tej przeglądarce już kiedyś zadziałał (dobre), a gdy takiego nie ma, zwykłe studio. Nigdy nowy ciężki program: wcześniej za pokój
// wchodził salon, jego kompilacja nakładała się na trwającą kompilację pokoju i karta traciła kontekst.
const KLUCZ_W = 'gws-programy', ZNAK_W = `${Silnik.odcisk}|${navigator.userAgent}`, NAZWY_W = ['studio', 'pokój odsłuchowy', 'salon', 'studio ze zwrotnicą w podstawie', 'pokój odsłuchowy ze zwrotnicą w podstawie', 'salon ze zwrotnicą w podstawie'];
let ciezkie = {z: ZNAK_W, t: Date.now(), zle: [], dobre: [], proba: {}}, padly = [], mowione = '';   // proba: {wariant: początek kompilacji}; padly: na czym właśnie przepadł kontekst
try { const c = JSON.parse(localStorage.getItem(KLUCZ_W)); if (c?.z === ZNAK_W && Date.now() - c.t < 14 * 864e5 && Array.isArray(c.zle)) ciezkie = {...c, zle: [...new Set([...c.zle, ...Object.keys(c.proba ?? {}).map(Number)])], dobre: Array.isArray(c.dobre) ? c.dobre : [], proba: {}}; } catch {}
const zapiszW = () => { try { if (ciezkie.zle.length || ciezkie.dobre.length || Object.keys(ciezkie.proba).length) localStorage.setItem(KLUCZ_W, JSON.stringify(ciezkie)); else localStorage.removeItem(KLUCZ_W); } catch {} };
function naProbe(i, trwa) { if (trwa) ciezkie.proba[i] = Date.now(); else delete ciezkie.proba[i]; zapiszW(); }
function naDobry(i) { ciezkie.zle = ciezkie.zle.filter(x => x !== i); if (i && !ciezkie.dobre.includes(i)) ciezkie.dobre.push(i); zapiszW(); }
function oznaczZle(L) { for (const i of L) { delete ciezkie.proba[i]; if (i && !ciezkie.zle.includes(i)) ciezkie.zle.push(i); ciezkie.dobre = ciezkie.dobre.filter(x => x !== i); } ciezkie.t = Date.now(); zapiszW(); }
zapiszW(); addEventListener('pagehide', () => { const P = Object.entries(ciezkie.proba); if (!P.length) return; const dlugo = P.filter(([, t]) => Date.now() - t > 300000).map(([i]) => +i); ciezkie.proba = {}; oznaczZle(dlugo); });   // zwykłe zamknięcie strony w trakcie kompilacji to nie awaria, chyba że trwała już ponad 5 minut
// stan -> to, co ta przeglądarka naprawdę pokaże; wybór klienta w panelu i w PDF zostaje bez zmian
const wariantStanu = s => (s.tlo === 'odsluch' ? 1 : s.tlo === 'salon' ? 2 : 0) + (s.zwrotnica === 'podstawa' ? 3 : 0);
function wykonalny(s) {
  const zly = i => ciezkie.zle.includes(i) || i === 4 && ciezkie.zle.includes(1), i = wariantStanu(s); if (!zly(i)) return {tlo: s.tlo, zwrotnica: s.zwrotnica};
  const j = (i > 3 ? [i - 3, 3] : []).find(j => !zly(j) && ciezkie.dobre.includes(j)) ?? 0;   // najpierw to samo wnętrze bez zwrotnicy, potem zwrotnica w studiu, na końcu samo studio
  return {tlo: j % 3 || s.tlo === 'studio' ? s.tlo : 'cieple', zwrotnica: j > 2 ? 'podstawa' : 'ukryta'};
}
function powiedzCiezkie() {
  const w = wykonalny(stan), inne = w.tlo !== stan.tlo, bez = w.zwrotnica !== stan.zwrotnica, k = inne || bez ? `${stan.tlo}|${stan.zwrotnica}` : ''; if (k === mowione) return; mowione = k; if (!k) return;
  toast(`Ta przeglądarka nie poradziła sobie z widokiem: ${NAZWY_W[wariantStanu(stan)]}. Pokazuję ${inne ? 'ciepłe studio' : 'go'}${bez ? ' bez zwrotnicy' : ''}.`, 'Spróbuj jeszcze raz', () => { ciezkie.zle = []; zapiszW(); mowione = ''; pokaz(); });
}
// ---------- pasek postępu przy pierwszym wejściu do salonu, pokoju odsłuchowego i przy odsłonięciu zwrotnicy
// Dotychczasowy widok działa dalej, a karta u góry mówi, który krok trwa. Pobieranie plików ma prawdziwy postęp. Kompilacji programu przeglądarka nie mierzy, więc w jej trakcie
// pasek idzie według czasu: zapamiętanego z tej przeglądarki albo szacowanego z wielkości programu (WIELKOSC, tys. instrukcji). Zwalnia, gdy trwa dłużej, i nie dochodzi do końca kroku przed czasem.
const KLUCZ_CZ = 'gws-czas-widokow', WIELKOSC = [18, 55.7, 27.4, 25.8, 44.6, 35.1], CO_WCZYTUJE = ['', 'pokój odsłuchowy', 'salon', 'zwrotnicę w podstawie', 'pokój odsłuchowy ze zwrotnicą', 'salon ze zwrotnicą'], POKAZ_WCZ = 400;
let czasyW = {}; try { const c = JSON.parse(localStorage.getItem(KLUCZ_CZ)); if (c && typeof c === 'object') czasyW = c; } catch {}
// Zapisujemy tylko kroki od 1 s w górę: krótszy znaczy, że program był w pamięci przeglądarki, a za tydzień może go tam nie być.
function zapamietajCzas(nazwa, s) { const m = /^(trace|plan|czesci)\((\d),(\d)\)$/.exec(nazwa), k = m && m[1] + (+m[2] + 3 * m[3]); if (!k || !(s >= 1) || czasyW[k] === (s = +s.toFixed(1))) return; czasyW[k] = s; try { localStorage.setItem(KLUCZ_CZ, JSON.stringify(czasyW)); } catch {} }
function szacuj(k, i) {   // ile sekund potrwa krok
  if (k === 'pliki') return 2; if (czasyW[k + i] > 0) return czasyW[k + i]; if (k === 'obraz') return 1.5; if (k === 'czesci') return 5;
  const zn = WIELKOSC.map((w, j) => czasyW['trace' + j] / w).filter(x => x > 0), baza = aktywnySilnik?.czasyKomp.find(w => w.nazwa === 'trace(0)' && w.s >= 1); if (baza) zn.push(baza.s / WIELKOSC[0]);
  return Math.max(1, WIELKOSC[i] * (zn.length ? zn.reduce((a, b) => a + b) / zn.length : .25)) * (k === 'plan' ? .35 : 1);
}
const poCzasie = x => x < .8 ? x : .8 + .17 * (1 - Math.exp((.8 - x) / .6));   // x = 1: minął szacowany czas
function opisKroku(q) {
  const mb = x => (x / 1e6).toFixed(1).replace('.', ',');
  return q.k === 'kolejka' ? `kończę poprzedni widok (${NAZWY_W[q.idx]})` : q.k === 'pliki' ? `pobieram wyposażenie pokoju${q.mam ? `, ${mb(Math.min(q.mam, q.razem))} z ${mb(q.razem)} MB` : ''}`
    : q.k === 'trace' ? `przygotowuję grafikę ${['studia', 'pokoju', 'salonu', 'zwrotnicy', 'zwrotnicy', 'salonu ze zwrotnicą'][q.idx]}` : q.k === 'czesci' ? `przygotowuję grafikę ${['studia', 'pokoju', 'salonu', 'zwrotnicy', 'zwrotnicy', 'salonu ze zwrotnicą'][q.idx]}${q.razem > 1 ? ` (część ${Math.min(q.mam + 1, q.razem)} z ${q.razem})` : ''}` : q.k === 'plan' ? 'przygotowuję mapę części kolumny' : 'liczę pierwszy obraz';
}
// Postęp całości: {p: 0..1, n, z, opis, koniec}. sesja.bez: kroki gotowe, zanim klient poprosił o widok; nie liczą się do paska.
function stanWczytywania(sesja) {
  const s = aktywnySilnik, t = performance.now(), K = s.kroki(sesja.i); sesja.bez ??= new Set(K.filter(q => q.stan === 2).map(q => q.k + q.idx)); const L = K.filter(q => !sesja.bez.has(q.k + q.idx));
  if (sesja.czeka === undefined) { const j = s.wToku, moj = j == null || K.some(q => q.idx === j); sesja.czeka = moj ? null : {k: 'kolejka', idx: j, od: t, est: Math.max(2, ...s.kroki(j).filter(q => q.stan === 1).map(q => szacuj(q.k, j) - (t - q.od) / 1000))}; }
  if (sesja.czeka) L.unshift({...sesja.czeka, stan: s.wToku === sesja.czeka.idx ? 1 : 2});
  let suma = 0, mam = 0, ter = null; L.forEach((q, n) => { const est = q.est ?? szacuj(q.k, q.idx); suma += est;
    mam += est * (q.stan === 2 ? 1 : q.stan === 1 ? q.k === 'pliki' ? Math.min(.98, q.mam / q.razem || 0) : q.k === 'czesci' ? Math.min(.98, (q.mam + poCzasie((t - q.od) / 1000 / est) * .9) / (q.razem + .9)) : poCzasie((t - q.od) / 1000 / est) : 0); if (!ter && q.stan < 2) ter = [q, n + 1]; });
  return {p: suma ? mam / suma : 1, n: ter?.[1] ?? L.length, z: L.length, opis: ter ? opisKroku(ter[0]) : 'gotowe', koniec: !ter};
}
const wK = document.createElement('div'); wK.id = 'wczyt'; wK.innerHTML = '<p><strong></strong><span aria-hidden="true"></span></p><i role="progressbar" aria-valuemin="0" aria-valuemax="100"><b></b></i><p><span role="status"></span><span aria-hidden="true"></span></p><small></small>'; $('toast').before(wK);
const [wCo, wProc, wOpis, wCzas] = ['strong', 'p:first-child>span', '[role=status]', 'p:nth-of-type(2)>span:last-child'].map(q => wK.querySelector(q)), wPas = wK.querySelector('i'), wDop = wK.querySelector('small'), pisz = (e, t) => { if (e.textContent !== t) e.textContent = t; };
let wcz = null, wczZnika = 0;
function rysujWczyt(co, p, opis, sek) { const pr = Math.min(p >= 1 ? 100 : 99, Math.floor(p * 100)); pisz(wCo, co); pisz(wProc, pr + '%'); wPas.setAttribute('aria-valuenow', pr); wPas.setAttribute('aria-label', co); wK.style.setProperty('--p', p); pisz(wOpis, opis); pisz(wCzas, sek >= 1 ? sek + ' s' : '');
  pisz(wDop, sek < 20 ? 'Kolumnę możesz w tym czasie obracać i zmieniać.' : 'Za pierwszym razem może to potrwać nawet kilka minut. Kolumnę możesz w tym czasie obracać i zmieniać.'); }
function koniecWczytywania(gotowe) {
  if (!wcz) return; const w = wcz; clearInterval(w.iv); wcz = null; pisz($('nWn'), ''); clearTimeout(wczZnika); const schowaj = () => { wK.classList.remove('jest'); $('toast').parentNode.classList.remove('wczytuje'); };
  if (!w.widac) return; if (!gotowe) return schowaj(); rysujWczyt(w.co, 1, 'Gotowe', 0); wczZnika = setTimeout(schowaj, 700);
}
function pilnujWczytywania() {
  const s = silnik, i = wariantStanu(wykonalny(stan)); if (wcz?.i === i) return; const widac = !!wcz?.widac;
  if (!s || s.martwy || s.programy[i]) return koniecWczytywania(false); if (wcz) clearInterval(wcz.iv); clearTimeout(wczZnika);
  const w = wcz = {i, od: performance.now(), max: 0, widac, co: 'Wczytuję ' + CO_WCZYTUJE[i > 3 && s.programy[i - 3] ? 3 : i], iv: 0};
  const krok = () => {
    if (s.martwy) return koniecWczytywania(false); const q = stanWczytywania(w); if (q.koniec) return koniecWczytywania(true); const t = performance.now() - w.od, sek = Math.floor(t / 1000);
    const wn = i % 3; pisz($('nWn'), wn && !s.programy[wn] && !s.programy[i] ? `wczytuję ${wn === 1 ? 'pokój' : 'salon'}…${sek >= 3 ? ` (${sek} s)` : ''}` : '');
    w.max = Math.max(w.max, q.p); if (!w.widac && t < POKAZ_WCZ && !s.wprost) return;   // krótkie wczytanie z pamięci przeglądarki nie błyska kartą
    rysujWczyt(w.co, w.max, `Krok ${q.n} z ${q.z}: ${q.opis}`, sek); if (!w.widac || !wK.classList.contains('jest')) { w.widac = true; wK.classList.add('jest'); $('toast').parentNode.classList.add('wczytuje'); }
  };
  w.iv = setInterval(krok, 200); krok();
}
const doSilnika = () => ({...stan, ...wykonalny(stan), fornir: FORNIRY[stan.fornir], fornirF: FORNIRY[fornirFrontu()], swiatlo: {kier: stan.kier, wys: stan.wys, odl: stan.odl, moc: stan.moc}});
function pokaz() {
  const wci = (id, b) => $(id).setAttribute('aria-pressed', b);
  document.documentElement.dataset.tryb = tryb; wci('trK', tryb === 'klient'); wci('trP', tryb === 'konstruktor');
  $('wym').textContent = `${stan.wysokosc} × ${stan.szerokosc} × ${stan.glebokosc} mm, z nóżkami ${stan.wysokosc + stan.wysNozek} mm`; $('nNozki').textContent = stan.nozkiKolor === 'metal' ? METALE[stan.metal] : 'czarne';
  for (const [id, k] of Object.entries({noO: 'odsprzegajace', noK: 'kolce', noS: 'smukle'})) wci(id, stan.nozki === k); wci('nkM', stan.nozkiKolor === 'metal'); wci('nkC', stan.nozkiKolor === 'czarne');
  const ost = ostrzezenia(); $('uwagi').textContent = ost.map(x => x[1]).join(' ');   // każde ostrzeżenie stoi pod swoim suwakiem
  for (const [k] of WSZ) { const t = ost.filter(x => x[0] === k).map(x => x[1]).join(' '), e = $('u-' + k); if (e.textContent !== t) e.textContent = t; }
  $('nLitry').textContent = `wnętrze ok. ${bryla(stan).litry.toFixed(0)} l`;
  $('nFornir').textContent = nazwaSkrzyni(); wci('skF', stan.skrzynia === 'fornir'); wci('skL', stan.skrzynia === 'lakier'); $('lakieryS').hidden = stan.skrzynia !== 'lakier';
  $('fornirFrontu').hidden = stan.front !== 'fornir'; $('jakWiersz').hidden = stan.skrzynia === 'lakier'; $('jakSkrzynia').checked = stan.frontJak; $('fornirySF').hidden = jakSkrzynia();
  $('nFront').textContent = nazwaFrontu(); $('nMask').textContent = `${nazwa(MASKI, stan.tkanina)}, ${FAKTURY[stan.fakturaMaski]}`;
  for (const [id, k] of Object.entries({tfL: 'len', tfP: 'plecionka', tfJ: 'jodelka', tfK: 'koszyk', tfM: 'melanz'})) wci(id, stan.fakturaMaski === k);
  for (const k in FORNIRY) { wci('f-' + k, k === stan.fornir); wci('g-' + k, k === stan.fornirF); } for (const k in KAMIENIE) wci('k-' + k, k === stan.kamien);
  wci('frF', stan.front === 'fornir'); wci('frL', stan.front === 'lakier'); wci('frK', stan.front === 'kamien'); $('lakiery').hidden = stan.front !== 'lakier'; $('kamienie').hidden = stan.front !== 'kamien';
  wci('meZ', stan.metal === 'zloty'); wci('meS', stan.metal === 'srebrny'); wci('meC', stan.metal === 'czarny'); wci('stC', stan.tlo === 'cieple'); wci('stN', stan.tlo === 'studio'); wci('stS', stan.tlo === 'salon'); wci('stO', stan.tlo === 'odsluch');
  wci('zwU', stan.zwrotnica === 'ukryta'); wci('zwP', stan.zwrotnica === 'podstawa'); $('plytkaRow').hidden = stan.zwrotnica !== 'podstawa';
  wci('pcM', stan.plytkaZw === 'mleczna'); wci('pcC', stan.plytkaZw === 'czarna'); wci('pcZ', stan.plytkaZw === 'zielona');
  $('nZw').textContent = stan.zwrotnica === 'podstawa' ? `w podstawie (${stan.plytkaZw})` : 'ukryta';
  wci('maS', stan.maska === 'skrzynka'); wci('maF', stan.maska === 'front'); $('zdejmij').textContent = stan.zalozona ? 'Zdejmij maskownicę' : 'Załóż maskownicę';
  for (const [id, k] of [['lakiery', 'lakier'], ['lakieryS', 'lakierS'], ['maski', 'tkanina']]) { let jest = false; for (const b of $(id).querySelectorAll('button')) { const t = b.dataset.k === stan[k]; jest ||= t; b.setAttribute('aria-pressed', t); }
    $(id).querySelector('label').setAttribute('aria-pressed', !jest); $(id).querySelector('input').value = stan[k]; }
  for (const [k, , , , , f] of WSZ) { const e = $(k), [a, b] = zakres(stan, k); e.min = a; e.max = b; e.value = stan[k]; e.style.setProperty('--p', (stan[k] - a) / (b - a || 1) * 100 + '%'); $('o-' + k).textContent = f(stan[k]); }
  $('razem').checked = stan.razem; $('nZapis').textContent = JSON.stringify(konstrukcja(stan)) === zapisane ? 'Konstrukcja zapisana' : 'Niezapisane zmiany konstrukcji'; $('cofnij').disabled = !hist.length; tarcza();
  if (silnik && wykonalny(stan).tlo === 'odsluch' && !silnik.programy[1]) silnik.wnetrze().catch(e => {
    if (e?.pominiety) return; console.error(e); const m = String(e?.message ?? e), i = wariantStanu(wykonalny(stan)); if (i % 3 !== 1) return;   // po nieudanej kompilacji zamiennik wszedł już przez naZly
    koniecWczytywania(false); $('nWn').textContent = 'nie udało się wczytać pokoju'; toast(`Pokój odsłuchowy niedostępny na tym urządzeniu (${m.slice(0, 140)}).`, '', null, 6500); });
  if (silnik) { silnik.ustaw(doSilnika()); silnik.ruszono(); maskownica(); powiedzCiezkie(); pilnujWczytywania(); }
  try { localStorage.setItem(KLUCZ, JSON.stringify(bezKonstrukcji(stan))); localStorage.setItem('gws-bez-zmian', +(JSON.stringify(stan) === JSON.stringify({...BAZA}))); } catch {}
  dispatchEvent(new Event('stan'));
}

// ---------- maskownica: odsuwa się od kolumny i znika albo wraca z oddali na swoje miejsce
const spokoj = matchMedia('(prefers-reduced-motion:reduce)'); let mas = 0, masCel = 0, masT = 0;   // 0 = założona, 1 = zdjęta
function ustawMas(x) { mas = x; const s = silnik; s.maskPoz = 760 * x * x * (1.6 - .6 * x); s.maskAlfa = 1 - ogr((x - .42) / .5, 0, 1); s.maskJest = x < .93; s.maskownica(); s.ruszono(); }
function maskownica(natychmiast) { const c = stan.zalozona ? 0 : 1; if (c === masCel && !natychmiast) return; masCel = c; masT = performance.now(); if (natychmiast || spokoj.matches) ustawMas(c); }

// ---------- kontrolki
$('zestawy').innerHTML = ZESTAWY.map((z, i) => `<button id="z${i}">${z[0]}</button>`).join(''); ZESTAWY.forEach((z, i) => { $('z' + i).onclick = () => zmien(bezKonstrukcji(z[1])); });
for (const id in SUWAKI) {
  $(id).innerHTML = SUWAKI[id].map(([k, n, a, b, st]) => `<div class="suw"><label><span>${n}</span><input id="${k}" type="range" min="${a}" max="${b}" step="${st}"><output id="o-${k}" for="${k}"></output></label></div><p id="u-${k}" class="ostrz kon" role="status"></p>`).join('');
  for (const [k] of SUWAKI[id]) { const e = $(k); e.oninput = () => zmien({[k]: +e.value}, true); e.onchange = () => { zmien.trwa = false; }; }
}
const paleta = p => Object.entries(GRUPY_F).map(([g, l]) => `<h3>${g}</h3><div class="prob">${l.map(k => `<button id="${p}-${k}" title="${FORNIRY[k].n}" aria-label="${FORNIRY[k].n}"><canvas width="96" height="96"></canvas></button>`).join('')}</div>`).join('');
$('forniry').innerHTML = paleta('f'); $('fornirySF').innerHTML = paleta('g');
$('kamienie').innerHTML = Object.entries(GRUPY_K).map(([g, l]) => `<h3>${g}</h3><div class="prob">${Object.entries(l).map(([k, n]) => `<button id="k-${k}" title="${n}" aria-label="${n}" style="--k:url(tex/kamien/${k}_m.jpg)"></button>`).join('')}</div>`).join('');
for (const [p, pole] of [['f', 'fornir'], ['g', 'fornirF']]) for (const k in FORNIRY) { const b = $(`${p}-${k}`), a = FORNIRY[k].ark; b.onclick = () => zmien({[pole]: k}); if (a) b.onpointerenter = () => silnik?.arkusz(a).catch(() => {}); }   // wzór dociąga się już przy najechaniu
for (const k in KAMIENIE) { const b = $('k-' + k); b.onclick = () => zmien({kamien: k}); b.onpointerenter = () => silnik?.kamien(k).catch(() => {}); }
for (const [id, L, k] of [['lakiery', LAKIERY, 'lakier'], ['lakieryS', LAKIERY, 'lakierS'], ['maski', MASKI, 'tkanina']]) {
  $(id).innerHTML = L.map(([c, n]) => `<button data-k="${c}" style="--k:${c}" title="${n}" aria-label="${n}"></button>`).join('') + `<label title="własny kolor"><input type="color" id="${k}W" aria-label="własny kolor"></label>`;
  for (const b of $(id).querySelectorAll('button')) b.onclick = () => zmien({[k]: b.dataset.k});
  $(k + 'W').oninput = e => zmien({[k]: e.target.value}, true); $(k + 'W').onchange = () => { zmien.trwa = false; };
}
const klik = {frF: () => ({front: 'fornir', polyskF: stan.front === 'fornir' ? stan.polyskF : stan.skrzynia === 'fornir' ? stan.polyskS : BAZA.polyskF}),
  skF: () => ({skrzynia: 'fornir', polyskS: stan.skrzynia === 'fornir' ? stan.polyskS : BAZA.polyskS}), skL: () => ({skrzynia: 'lakier', fornirF: jakSkrzynia() ? stan.fornir : stan.fornirF, polyskS: stan.skrzynia === 'fornir' ? 100 : stan.polyskS}), frL: () => ({front: 'lakier', polyskF: stan.front === 'fornir' ? 100 : stan.polyskF}), frK: () => ({front: 'kamien', polyskF: stan.front === 'fornir' ? 80 : stan.polyskF}),
  meZ: () => ({metal: 'zloty'}), meS: () => ({metal: 'srebrny'}), meC: () => ({metal: 'czarny'}), zwU: () => ({zwrotnica: 'ukryta'}), zwP: () => ({zwrotnica: 'podstawa'}), pcM: () => ({plytkaZw: 'mleczna'}), pcC: () => ({plytkaZw: 'czarna'}), pcZ: () => ({plytkaZw: 'zielona'}), noO: () => ({nozki: 'odsprzegajace'}), noK: () => ({nozki: 'kolce'}), noS: () => ({nozki: 'smukle'}), nkM: () => ({nozkiKolor: 'metal'}), nkC: () => ({nozkiKolor: 'czarne'}), stC: () => ({tlo: 'cieple'}), stN: () => ({tlo: 'studio'}), stS: () => ({tlo: 'salon'}), stO: () => ({tlo: 'odsluch'}),
  maS: () => ({maska: 'skrzynka', zalozona: true}), maF: () => ({maska: 'front', zalozona: true}), tfL: () => ({fakturaMaski: 'len'}), tfP: () => ({fakturaMaski: 'plecionka'}), tfJ: () => ({fakturaMaski: 'jodelka'}), tfK: () => ({fakturaMaski: 'koszyk'}), tfM: () => ({fakturaMaski: 'melanz'}), zdejmij: () => ({zalozona: !stan.zalozona})};
for (const id in klik) $(id).onclick = () => zmien(klik[id]());
// pokój odsłuchowy dociąga się dopiero po kliknięciu (hover wywoływał ciężką kompilację w tle i przycinał D3D11)
$('jakSkrzynia').onchange = e => zmien(e.target.checked ? {frontJak: true} : {frontJak: false, fornirF: stan.fornir});   // po odznaczeniu front zaczyna od forniru skrzyni
$('razem').onchange = e => zmien({razem: e.target.checked, gruboscF: stan.gruboscF});
const cofnij = () => { if (hist.length) { const p = [stan.wysokosc, stan.glebokosc]; stan = poprawny({...stan, ...dlaTrybu(JSON.parse(hist.pop()))}); zmien.trwa = false; kadrPo(p); pokaz(); } };
$('cofnij').onclick = cofnij; $('zeruj').onclick = () => { zmien(dlaTrybu({...BAZA})); ujecie(0); };
$('trK').onclick = () => ustawTryb('klient'); $('trP').onclick = () => ustawTryb('konstruktor'); $('zapisz').onclick = zapisz;
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey && !e.target.matches?.('textarea')) { e.preventDefault(); cofnij(); } });   // w polu kodu Ctrl+Z cofa tekst
// palec: dotknięty element rośnie i chwilę zostaje duży
let duzy = null, gasnie = 0;
document.querySelector('aside').addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; const d = e.target.closest('.suw,.prob>*,#tarcza'); clearTimeout(gasnie); if (duzy !== d) duzy?.classList.remove('akt'); duzy = d; d?.classList.add('akt'); });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (e.pointerType === 'mouse' || !duzy) return; clearTimeout(gasnie); gasnie = setTimeout(() => { duzy?.classList.remove('akt'); if (duzy?.contains(document.activeElement)) document.activeElement.blur(); duzy = null; }, 3500); });

// ---------- tarcza światła: widok z góry, kolumna w środku, u dołu widz, u góry ściana
// Elementy SVG powstają raz — aktualizacja atrybutów nie odłącza klikniętej kropki od DOM podczas pointerdown (karta nie znika).
function zbudujTarcze() {
  const T = $('tarcza'); if (T.querySelector('.kropka')) return T;
  T.innerHTML = `<circle r="48" fill="var(--fill)" stroke="var(--line)"/><path d="M-34-33.9A48 48 0 0 1 34-33.9" fill="none" stroke="var(--mut)" stroke-width="2"/><rect x="-5" y="-6" width="10" height="13" rx="1.5" fill="var(--mut)"/><path class="promien" stroke="var(--acc)" stroke-width=".8" opacity=".6"/><circle class="kropka" r="6.5" fill="var(--acc)" stroke="var(--bg)" stroke-width="1.5"/>`;
  return T;
}
function tarcza() {
  const T = zbudujTarcze(), a = stan.kier * Math.PI / 180, r = 12 + (stan.odl - 1.2) / 2 * 32, x = Math.sin(a) * r, y = Math.cos(a) * r;
  T.querySelector('.promien').setAttribute('d', `M${x} ${y}L-5 7M${x} ${y}L5 -6`);
  const k = T.querySelector('.kropka'); k.setAttribute('cx', x); k.setAttribute('cy', y);
}
const naTarczy = e => { const q = $('tarcza').getBoundingClientRect(), x = (e.clientX - q.x) / q.width * 100 - 50, y = (e.clientY - q.y) / q.height * 100 - 50; zmien({kier: Math.round(Math.atan2(x, y) * 180 / Math.PI), odl: +ogr(1.2 + (Math.hypot(x, y) - 12) / 32 * 2, 1.2, 3.2).toFixed(2)}, true); };
$('tarcza').onpointerdown = e => { $('tarcza').setPointerCapture(e.pointerId); naTarczy(e); }; $('tarcza').onpointermove = e => { if ($('tarcza').hasPointerCapture(e.pointerId)) naTarczy(e); }; $('tarcza').onpointerup = $('tarcza').onpointercancel = $('tarcza').onlostpointercapture = () => { zmien.trwa = false; };
$('tarcza').onkeydown = e => { const k = {ArrowLeft: {kier: stan.kier - 8}, ArrowRight: {kier: stan.kier + 8}, ArrowUp: {odl: stan.odl - .1}, ArrowDown: {odl: stan.odl + .1}}[e.key]; if (k) { e.preventDefault(); if (k.kier) k.kier = (k.kier + 540) % 360 - 180; zmien(k); } };

// ---------- próbki forniru z tych samych słojów, które widać na kolumnie
async function probki(obrazy) {
  const mini = {}; await Promise.all([...new Set(Object.values(FORNIRY).map(f => f.ark).filter(Boolean))].map(async a => { try { mini[a] = await createImageBitmap(await (await fetch(`tex/ark/${a}_m.jpg`)).blob()); } catch {} }));
  for (const [k, f] of Object.entries(FORNIRY)) {
    const c = $('f-' + k).firstChild, x = c.getContext('2d', {willReadFrequently: true}), N = 96;
    if (f.ark) { if (!mini[f.ark]) continue; x.drawImage(mini[f.ark], 0, 0, N, N); } else f.prosty ? x.drawImage(obrazy.prosty, 100, 900, 480, 480, 0, 0, N, N) : x.drawImage(obrazy.bok, 390, 900, 480, 480, 0, 0, N, N);
    const d = x.getImageData(0, 0, N, N), p = d.data, B = [f.ciemny, f.sredni, f.jasny].map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
    for (let i = 0; i < p.length; i += 4) {
      const t = Math.min(1, Math.max(0, .6 - f.kontrast * (.36 * p[i] / 255 + .34 * Math.min(p[i + 1] / 255 * 1.6, 1.4) * (f.pory ?? 1)) + (p[i + 2] / 255 - .5) * .9 * (f.smugi ?? 1)));
      const [a, b, q] = t < .5 ? [B[0], B[1], t * 2] : [B[1], B[2], t * 2 - 1]; for (let j = 0; j < 3; j++) p[i + j] = a[j] + (b[j] - a[j]) * q;
    }
    x.putImageData(d, 0, 0); $('g-' + k).firstChild.getContext('2d').drawImage(c, 0, 0);
  }
}

// ---------- kamera: poziomo obraca się kolumna (jak na obrotnicy w studiu), pionowo aparat, także pod poziom skrzynki
const R = Math.PI / 180, W = () => silnik.widok, c = $('plotno'), pal = new Map(); let pred = [0, 0], anim = null, uszczyp = 0, srod = null;
const UJECIA = ['Całość', 'Front', 'Bok', 'Tył', 'Spód', 'Głośniki', 'Nóżki'];
function kadr(i) { // [obrót, wysokość aparatu, odległość, cel] dla bieżących wymiarów
  const h = stan.wysokosc, g = stan.glebokosc, s = h / 900, G = bryla(stan), sr = [0, g * .441, h * .489];
  const obr = (o, y, z) => [-Math.sin(o) * (y - g / 2), g / 2 + Math.cos(o) * (y - g / 2), z];   // punkt na osi kolumny po jej obrocie
  return [[0, KADR.wys, KADR.odl * s, [0, g * .441, h * .4944]], [37.8 * R, .07, 2150 * s, sr], [-52.2 * R, .12, 2150 * s, sr], [-142.2 * R, .3, 2200 * s, sr], [146 * R, -.56, 1500, obr(146 * R, G.yt - 25, G.z0 + 14)], [14 * R, .16, 1050, obr(14 * R, 0, (G.zAmt + G.zNs) / 2 - 15)],
    [0, .16, 760 * Math.max(1, stan.szerokosc / 260), [10, g * .38, 50 - stan.wysNozek * .3]]][i];
}
const doWidoku = ([obrot, wys, odl, cel]) => ({obrot, wys, odl, cel: W().cel.clone().set(...cel)});
function rusz(dx, dy) { W().obrot += dx; W().wys = ogr(W().wys + dy, -.82, 1.25); silnik.ruszono(); }
function zblizenie(k) { const w = W(); w.odl = ogr(Math.min(w.odl, w.wys < 0 ? silnik.odlEf * 1.02 : 1e9) * k, w.wys < 0 ? 170 : 420, 3600); silnik.ruszono(); }
function przesun(dx, dy) { const u = silnik.mT.uniforms, k = W().odl * .573 / c.clientHeight, t = W().cel; t.addScaledVector(u.uR.value, -dx * k).addScaledVector(u.uU.value, dy * k);
  t.set(ogr(t.x, -260, 260), ogr(t.y, -80, 520), ogr(t.z, 20, 1100)); silnik.ruszono(); }
function ujecie(i) { const [o, wys, odl, cel] = kadr(i), w = W(); pred = [0, 0]; if (i === 5 && stan.zalozona) zmien({zalozona: false}); let d = o - w.obrot; d -= Math.round(d / 2 / Math.PI) * 2 * Math.PI;
  anim = {t: performance.now(), a: [w.obrot, w.wys, w.odl, ...w.cel.toArray()], b: [w.obrot + d, wys, odl, ...cel], ms: spokoj.matches ? 1 : 750}; budz(); }
$('widoki').innerHTML = UJECIA.map((u, i) => `<button id="u${i}">${u}</button>`).join(''); UJECIA.forEach((u, i) => { $('u' + i).onclick = () => ujecie(i); });
$('blizej').onclick = () => zblizenie(.8); $('dalej').onclick = () => zblizenie(1.25);
c.oncontextmenu = e => e.preventDefault();
c.onpointerdown = e => { c.setPointerCapture(e.pointerId); pal.set(e.pointerId, [e.clientX, e.clientY]); pred = [0, 0]; anim = null; uszczyp = 0; srod = null; };
c.onpointermove = e => { const p = pal.get(e.pointerId); if (!p || !silnik) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY;
  if (pal.size === 2) { const [a, b] = [...pal.values()], r = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (uszczyp) { zblizenie(uszczyp / r); przesun(m[0] - srod[0], m[1] - srod[1]); } uszczyp = r; srod = m; return; }
  if (e.shiftKey || e.buttons & 6) przesun(dx, dy); else { const k = .0062; rusz(dx * k, dy * k * .7); pred = [dx * k, dy * k * .7, performance.now()]; } };
c.onpointerup = c.onpointercancel = e => { pal.delete(e.pointerId); uszczyp = 0; if (performance.now() - (pred[2] ?? 0) > 60) pred = [0, 0]; budz(); };
c.addEventListener('wheel', e => { e.preventDefault(); anim = null; if (silnik) zblizenie(Math.exp(ogr(e.deltaY * (e.deltaMode ? 30 : 1), -120, 120) * (e.ctrlKey ? .01 : .0016))); }, {passive: false});
c.ondblclick = () => ujecie(0);
c.onkeydown = e => { const k = {ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, .07], ArrowDown: [0, -.07]}[e.key]; if (k) { e.preventDefault(); rusz(...k); } else if (e.key === '+' || e.key === '=') zblizenie(.88); else if (e.key === '-') zblizenie(1.14); };

// ---------- dyskretny podpis postępu (K08): pojawia się dopiero, gdy wyostrzanie trwa dłużej niż POKAZ_PO, więc krótkie wycinki (terminale) wyglądają na natychmiastowe.
// Zmiana koloru części: wycinek (K04), a po nim ciche domykanie tła w drugim buforze (K05) liczą się jako jeden postęp, wycinek 0–15%, tło 15–100%
// (w K05 wycinek trwał ok. 1/7 czasu domknięcia). Nie łapie kliknięć (pointer-events: none) i łagodnie gaśnie po skończeniu.
const POKAZ_PO = 500, pst = {od: 0, ile: 0, faza: '', widac: false};
function ileTeraz(s, p) {   // [postęp 0..1, faza, napis]
  const D = s.domk, W = s.wycinek, n = s.zestawy.still.przebiegi?.length ?? 0;
  if (D?.przebiegi) return [.15 + .85 * (D.start ? (D.k + D.y / (s.zestawy.foto.h || 1)) / D.przebiegi.length : 0), 'zmiana', 'Wyostrzam tło…'];
  if (W && p >= 1) { const f = Math.min(1, W.k / (n + 1)), tlo = s.domkWl && W.grupy.some(k => DOMKNIJ[k]?.(s.mT.uniforms.uTlo.value)); return [tlo ? .15 * f : f, 'zmiana', 'Wyostrzam…']; }
  return [p, 'zdjecie', 'Wyostrzam…'];
}
function postep(p, t) {
  const s = silnik, e = $('stan'), zajety = !s.stoi && s.tryb !== 'ruch' && (p < 1 || !!s.wycinek || !!s.domk);
  if (!zajety) { pst.od = 0; pst.faza = ''; if (pst.widac) { pst.widac = false; $('stanProc').textContent = '100%'; e.style.setProperty('--p', 1); e.classList.remove('jest'); } return; }
  if (!pst.od) pst.od = t;
  const [cz, faza, tx] = ileTeraz(s, p); pst.ile = faza === pst.faza ? Math.max(pst.ile, cz) : cz; pst.faza = faza;   // w obrębie fazy liczba tylko rośnie
  if (t - pst.od < POKAZ_PO) return;
  if (!pst.widac) { pst.widac = true; e.classList.add('jest'); }
  const pr = Math.min(99, Math.floor(pst.ile * 100)) + '%';
  if ($('stanProc').textContent !== pr) { $('stanProc').textContent = pr; e.style.setProperty('--p', pst.ile); }
  if ($('stanTekst').textContent !== tx) $('stanTekst').textContent = tx;
}

// ---------- pętla
// Klatki idą tylko wtedy, gdy jest co liczyć albo pokazać. Po skończonym zdjęciu pętla zasypia i strona nie obciąża karty ani procesora;
// budzi ją każda zmiana (silnik.ruszono() przez naZmiane), ujęcie, puszczenie kolumny w ruchu i powrót na kartę przeglądarki.
let klatkaId = 0;
const rozped = () => !pal.size && (Math.abs(pred[0]) > 4e-4 || Math.abs(pred[1]) > 4e-4);
function budz() { if (!klatkaId && silnik && !silnik.martwy && !document.hidden) klatkaId = requestAnimationFrame(t => petla(t)); }
function uspij() { cancelAnimationFrame(klatkaId); klatkaId = 0; }
function wznow() { if (!silnik || silnik.martwy) return; silnik.nowe = true; budz(); }   // po powrocie gotowy obraz idzie na ekran jeszcze raz
document.addEventListener('visibilitychange', () => document.hidden ? uspij() : wznow());
addEventListener('pagehide', uspij); addEventListener('pageshow', e => { if (e.persisted) wznow(); });
function odRazu() { if (klatkaId) { uspij(); petla(performance.now(), true); } }   // karta skończyła porcję po klatce ekranu: następna rusza bez czekania na kolejną
function petla(t, poza = false) {
  klatkaId = 0; if (silnik.martwy) return;
  try { krokPetli(t, poza); } catch (e) { silnik.zakoncz(); blad(e, etapStart); return; }   // wcześniej wyjątek po cichu zatrzymywał obraz
  if (!silnik.stoi && !(silnik.spoczynek && !anim && mas === masCel && !rozped())) budz();   // eksport (stoi) kończy się ruszono(), które budzi pętlę
}
function krokPetli(t, poza) {
  if (!silnik.stoi) {
    if (mas !== masCel) { const p = ogr((t - masT) / 1150, 0, 1); ustawMas(p >= 1 ? masCel : masCel ? p : 1 - p); }
    if (anim) { const s = ogr((t - anim.t) / anim.ms, 0, 1), q = 1 - (1 - s) ** 3, v = anim.a.map((x, i) => x + (anim.b[i] - x) * q), w = W(); [w.obrot, w.wys, w.odl] = v; w.cel.set(v[3], v[4], v[5]); silnik.ruszono(); if (s >= 1) anim = null; }
    else if (rozped()) { pred[0] *= .92; pred[1] *= .9; rusz(pred[0], pred[1]); }
    const p = silnik.klatka(t, poza); if (p > .3) zapamietajWidok(); postep(p, t); window.uklad.klatka?.(silnik);
  }
}
// Gotowe zdjęcie zostaje w przeglądarce i przy następnym wejściu od razu pojawia się na ekranie startowym
let zdjKlucz = null;
function zapamietajWidok() {
  const w = W(), d = kadr(0), k = window.start?.klucz(); if (!k || k === zdjKlucz || silnik.mix < 1 || anim || Math.abs(w.obrot - d[0]) > .002 || Math.abs(w.wys - d[1]) > .002 || Math.abs(w.odl / d[2] - 1) > .002) return; zdjKlucz = k;
  try { const m = Math.min(1, 1440 / silnik.W), x = document.createElement('canvas'); x.width = silnik.W * m; x.height = silnik.H * m; silnik.naEkran(); x.getContext('2d').drawImage(c, 0, 0, x.width, x.height); localStorage.setItem('gws-podglad-1', JSON.stringify({k, w: c.clientWidth, h: c.clientHeight, obraz: x.toDataURL('image/jpeg', .84)})); } catch {}
}
let cpu = ''; navigator.userAgentData?.getHighEntropyValues?.(['architecture', 'bitness', 'wow64']).then(v => { cpu = `${v.architecture || '?'} ${v.bitness || '?'}-bit${v.wow64 ? ', przeglądarka 32-bitowa' : ''}`; }).catch(() => {});   // do raportu: czy to Windows na ARM
// Znak wyniku ∞ − ∞ zależy od procesora, dla którego skompilowano przeglądarkę: x86 daje minus, ARM plus. System Windows na ARM podaje „arm” także przeglądarce emulowanej.
const kodCpu = () => { const f = new Float32Array(1), b = new Uint8Array(f.buffer); f[0] = Infinity; f[0] = f[0] - f[0]; return b[3] === 255 ? 'program x86' : b[3] === 127 ? 'program ARM' : 'program nieznany'; };
let etapStart = 'inicjalizacja', aktywnySilnik = null, dziala = false;   // dziala: pierwsza klatka już była, więc późniejsza utrata kontekstu to nie błąd startu
function urlZParam(zmiany) {
  const u = new URL(location.href);
  for (const [k, v] of Object.entries(zmiany)) { if (v == null) u.searchParams.delete(k); else u.searchParams.set(k, v); }
  return u.toString();
}
function sondujWebGL(s) {
  if (s) { try { return s.kartaUrzadzenia(); } catch {} }
  const out = {isWebGL2: false, webgl: 'brak', statusMessage: null, karta: 'brak', producent: 'brak', extFloat: false, extFloatBlend: false, extHalf: false, maxTex: null, maxJedn: null, maxDrawBuffers: null, maxColorAttachments: null, maxFragUniforms: null, maxVertUniforms: null, typBufora: '—', typBuforaBlad: null, adaptacja: null, shaderBlad: null, contextLost: false, glErr: null};
  let gl = null;
  try {
    const cv = document.createElement('canvas');
    cv.addEventListener('webglcontextcreationerror', e => { if (e?.statusMessage) out.statusMessage = e.statusMessage; });
    const g2 = cv.getContext('webgl2', {failIfMajorPerformanceCaveat: false});
    gl = g2 || cv.getContext('webgl', {failIfMajorPerformanceCaveat: false});
    if (!gl) return out;
    const d = gl.getExtension('WEBGL_debug_renderer_info');
    out.isWebGL2 = !!g2;
    out.webgl = gl.getParameter(gl.VERSION);
    out.karta = d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    out.producent = d ? gl.getParameter(d.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR);
    out.extFloat = !!gl.getExtension('EXT_color_buffer_float');
    out.extFloatBlend = !!gl.getExtension('EXT_float_blend');
    out.extHalf = !!gl.getExtension('EXT_color_buffer_half_float');
    out.maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    out.maxJedn = gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS);
    out.maxFragUniforms = gl.getParameter(gl.MAX_FRAGMENT_UNIFORM_VECTORS);
    out.maxVertUniforms = gl.getParameter(gl.MAX_VERTEX_UNIFORM_VECTORS);
    if (g2) { out.maxDrawBuffers = gl.getParameter(gl.MAX_DRAW_BUFFERS); out.maxColorAttachments = gl.getParameter(gl.MAX_COLOR_ATTACHMENTS); }
    out.glErr = gl.getError();
  } catch (ex) { out.webgl = `błąd testu: ${ex?.message ?? ex}`; }
  finally { try { gl?.getExtension('WEBGL_lose_context')?.loseContext(); } catch {} }
  return out;
}
function opisPrzyczyny(txt, k) {
  const t = txt.toLowerCase();
  if (!k.isWebGL2) return 'Ta przeglądarka nie udostępnia WebGL 2.';
  if (t.includes('utracony kontekst') || t.includes('context lost') || k.contextLost) return 'System lub przeglądarka zamknęły kontekst graficzny WebGL (często z powodu braku pamięci GPU lub limitu czasu shadera na telefonie).';
  if (t.includes('bufor') && t.includes('zmiennoprzecink')) return 'Karta graficzna nie obsługuje wymaganych buforów zmiennoprzecinkowych (float/half-float).';
  if (t.includes('mrt') || t.includes('buforów wyjściowych')) return 'Karta graficzna nie obsługuje 4 równoczesnych buforów wyjściowych (MRT).';
  if (t.includes('jednostek tekstur')) return 'Karta graficzna udostępnia za mało jednostek tekstur dla shadera.';
  if (t.includes('kompilacji') || t.includes('shader')) return 'Nie udało się skompilować programu graficznego (shadera) na tym układzie GPU.';
  if (t.includes('niepełny bufor')) return 'Karta graficzna nie zaakceptowała formatu bufora obrazu (framebuffer incomplete).';
  if (t.includes('fetch') || t.includes('network') || t.includes('404')) return 'Nie udało się pobrać plików lub tekstur konfiguratora.';
  return 'Nie udało się uruchomić grafiki 3D na tym urządzeniu.';
}
function blad(e, etap = etapStart) {
  console.error('[blad]', etap, e);
  window.__bladZgloszony = true;
  window.start?.zatrzymaj?.();
  const sEl = $('start'), box = $('bladSzczegoly');
  sEl.hidden = false; sEl.style.display = ''; sEl.style.opacity = 1; sEl.classList.add('blad');
  $('pasek').parentNode.hidden = $('startProc').hidden = $('startDopisek').hidden = true;
  const msg = String(e?.message ?? e ?? 'nieznany błąd');
  const k = sondujWebGL(aktywnySilnik || silnik);
  const wPracy = (dziala || padly.length > 0) && !!aktywnySilnik?.martwy;   // strona już działała: klient dostaje zwykły komunikat i przycisk, a dane techniczne niżej
  const powod = padly.length ? `Ta przeglądarka nie poradziła sobie z przygotowaniem widoku: ${padly.map(i => NAZWY_W[i]).join(', ')}. Ustawienia są zapisane. Kliknij „Odśwież”, a pokażę lżejszy widok.` : wPracy ? `${k.contextLost ? 'Karta graficzna przerwała pracę konfiguratora. Zdarza się to po uśpieniu komputera, wygaszeniu ekranu, dłuższej przerwie albo przy bardzo obciążonej karcie.' : 'Konfigurator zatrzymał się z powodu błędu.'} Wygląd kolumny jest zapisany, kliknij „Odśwież”, żeby wrócić.${tryb === 'konstruktor' && JSON.stringify(konstrukcja(stan)) !== zapisane ? ' Niezapisane wymiary konstrukcji trzeba będzie ustawić ponownie.' : ''}` : opisPrzyczyny(msg, k);
  $('startTekst').textContent = powod;

  const takNie = v => v === true ? 'tak' : v === false ? 'NIE' : String(v ?? '—');
  const linie = [
    `Etap: ${etap}`,
    `Błąd: ${msg}`,
    ...(k.shaderBlad && k.shaderBlad !== msg ? [`Shader: ${k.shaderBlad}`] : []),
    `Ekran: ${innerWidth} × ${innerHeight} px, DPR ${devicePixelRatio || 1}`,
    `Wnętrze: ${WNETRZA[stan?.tlo] ?? stan?.tlo ?? '—'}`,
    `WebGL: ${k.webgl} (WebGL 2: ${takNie(k.isWebGL2)})`,
    ...(k.statusMessage ? [`Powód odrzucenia WebGL: ${k.statusMessage}`] : []),
    `Karta GPU: ${k.karta}`,
    `Producent: ${k.producent}`,
    `Bufor: ${k.typBufora}${k.typBuforaBlad ? ' (' + k.typBuforaBlad + ')' : ''}`,
    `Adaptacja: ${k.adaptacja === 1 ? 'włączona (RGBA32F)' : k.adaptacja === 0 ? 'wyłączona' : '—'}${aktywnySilnik?.adaptBlad ? ' (' + aktywnySilnik.adaptBlad + ')' : ''}`,
    `EXT_color_buffer_float: ${takNie(k.extFloat)} | EXT_float_blend: ${takNie(k.extFloatBlend)} | EXT_color_buffer_half_float: ${takNie(k.extHalf)}`,
    `MAX_DRAW_BUFFERS: ${k.maxDrawBuffers ?? '—'} | MAX_COLOR_ATTACHMENTS: ${k.maxColorAttachments ?? '—'}`,
    `MAX_TEXTURE_SIZE: ${k.maxTex ?? '—'} | MAX_TEXTURE_IMAGE_UNITS: ${k.maxJedn ?? '—'}`,
    `MAX_FRAGMENT_UNIFORM_VECTORS: ${k.maxFragUniforms ?? '—'} | MAX_VERTEX_UNIFORM_VECTORS: ${k.maxVertUniforms ?? '—'}`,
    `contextLost: ${takNie(k.contextLost)} | gl.getError: ${k.glErr ?? '—'}`,
    ...(aktywnySilnik ? [`Od otwarcia: ${Math.round(performance.now() / 60000)} min | pomiar: ${aktywnySilnik.fence ? 'znaczniki' : 'odczyt piksela'} | przerwy: ${aktywnySilnik.przerwy.join(', ') || 'brak'}`] : []),
    `Programy odrzucone: ${ciezkie.zle.map(i => NAZWY_W[i]).join(', ') || 'brak'} | sprawdzone: ${ciezkie.dobre.map(i => NAZWY_W[i]).join(', ') || 'brak'}`,
    ...(aktywnySilnik ? [`Śledzenie: ${aktywnySilnik.kr ? 'małe kroki' : 'jeden program'} | Kompilacje: ${aktywnySilnik.opisKompilacji()}`] : []),
    `Procesor: ${cpu || '—'}, przeglądarka działa jako ${kodCpu()} | ${document.querySelector('.wersja')?.textContent ?? ''}`,
    `Przeglądarka: ${navigator.userAgent}`,
    `Adres: ${location.href}`,
  ];
  const raport = linie.join('\n');

  const mk = (tag, cls, tx) => { const el = document.createElement(tag); if (cls) el.className = cls; if (tx != null) el.textContent = tx; return el; };
  const wierszWym = (stanWym, tx) => {
    const li = mk('li'), b = mk('b', stanWym === 'ok' ? 'bladOk' : stanWym === 'zle' ? 'bladZle' : 'bladUwa', stanWym === 'ok' ? '✓' : stanWym === 'zle' ? '✕' : '•');
    li.append(b, tx); return li;
  };
  const floatOk = k.extFloat === true || k.extHalf === true;
  const mrt = k.maxDrawBuffers != null && k.maxColorAttachments != null ? Math.min(k.maxDrawBuffers, k.maxColorAttachments) : null;
  const h1 = mk('h3', '', 'Wykryta konfiguracja');
  const pre = mk('pre', 'bladBox', raport);
  const h2 = mk('h3', '', 'Wymagania do działania konfiguratora');
  const ul = mk('ul', 'bladLista');
  ul.append(
    wierszWym(k.isWebGL2 ? 'ok' : 'zle', 'Obsługa WebGL 2 i akceleracja sprzętowa GPU (aktualny Chrome 89+, Safari 16.4+, Edge lub Firefox).'),
    wierszWym(floatOk ? 'ok' : 'zle', 'Bufory zmiennoprzecinkowe: EXT_color_buffer_float (zalecane, z EXT_float_blend) lub EXT_color_buffer_half_float.'),
    wierszWym(mrt == null ? 'uwa' : mrt >= 4 ? 'ok' : 'zle', `Co najmniej 4 równoczesne bufory wyjściowe MRT (wykryto: ${mrt ?? 'brak danych'}).`),
    wierszWym(k.maxJedn == null ? 'uwa' : k.maxJedn >= 16 ? 'ok' : k.maxJedn >= 14 ? 'uwa' : 'zle', `Co najmniej 14 jednostek tekstur (16 dla pokoju odsłuchowego; wykryto: ${k.maxJedn ?? 'brak danych'}).`),
    wierszWym(k.maxFragUniforms == null ? 'uwa' : k.maxFragUniforms >= 260 ? 'ok' : 'uwa', `Do pokoju odsłuchowego ok. 260 wektorów uniformów fragmentów (wykryto: ${k.maxFragUniforms ?? 'brak danych'}).`),
    wierszWym('uwa', 'Na Androidzie po komunikacie „Error creating WebGL context” (często po awarii GPU): całkowicie zamknij Chrome z listy aplikacji i otwórz stronę w nowej karcie albo incognito; sprawdź w chrome://gpu, czy WebGL2 ma status „Hardware accelerated”.'),
  );

  const ak = mk('div', 'bladAkcje');
  const kop = mk('button', 'gl', 'Kopiuj raport');
  kop.onclick = async () => {
    try { await navigator.clipboard.writeText(raport); kop.textContent = 'Skopiowano raport'; }
    catch { const r = document.createRange(); r.selectNodeContents(pre); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); kop.textContent = 'Zaznaczono tekst'; }
  };
  const bAd = mk('button', '', 'Spróbuj bez adaptacji');
  bAd.onclick = () => { location.href = urlZParam({adaptacja: '0'}); };
  const b16 = mk('button', '', 'Tryb 16-bit (mniej pamięci)');
  b16.onclick = () => { location.href = urlZParam({adaptacja: '0', polowka: '1'}); };
  const od = mk('button', '', 'Odśwież');
  od.onclick = () => { if (padly.length) location.replace(urlZParam({adaptacja: null, polowka: null})); else location.reload(); };   // te dwa tryby nie pomagają na kompilację, tylko pogarszają obraz
  box.hidden = false;
  if (wPracy) {
    od.id = 'odswiez'; od.className = 'gl'; kop.className = ''; ak.append(od, kop, ...(padly.length || aktywnySilnik?.kr ? [] : [bAd, b16]));
    const st = mk('p', '', ''); st.id = 'kartaStan'; st.setAttribute('role', 'status'); box.replaceChildren(ak, st, h1, pre); od.focus();
  } else { ak.append(kop, bAd, b16, od); box.replaceChildren(h1, pre, h2, ul, ak); }
}
// Kontekst przepadł (uśpienie, reset sterownika, awaria procesu grafiki). Najpierw silnik i zegary stają, dopiero potem powstaje karta; nic tu nie pyta karty graficznej.
function utrata(e) {
  e.preventDefault(); padly = [...(aktywnySilnik?.probne ?? [])]; oznaczZle(padly); aktywnySilnik?.zakoncz?.(); uspij(); koniecWczytywania(false); $('toast').classList.remove('jest');
  blad(new Error('utracony kontekst WebGL (webglcontextlost)'), etapStart);
}
// Przeglądarka oddaje kontekst, ale pusty: bez tekstur, buforów i programów. three.js odtworzyłoby je w środku klatki, kompilując shadery w wątku strony
// (na D3D11 może to zawiesić przeglądarkę), dlatego zdarzenie do niego nie dociera, a powrót idzie przez odświeżenie strony.
function odzyskanie(e) { e.stopImmediatePropagation(); const p = $('kartaStan'); if (p) p.textContent = 'Karta graficzna znów działa, możesz odświeżyć stronę.'; }
// Karta od kilkunastu sekund nie kończy zleconej pracy: strona działa dalej, tylko obraz czeka.
function zajeta(tak) { if (tak) toast('Karta graficzna długo nie odpowiada. Obraz wróci sam, gdy skończy pracę.', 'Odśwież stronę', () => location.reload(), 0); else { clearTimeout(toastT); $('toast').classList.remove('jest'); } }

const CZEKAM_NA_WIDOK = 8000;
async function start(zap) {
  window.__appStart = true;
  if (zap?.stan) { stan = poprawny(zap.stan); hist = zap.hist ?? []; tryb = zap.tryb === 'konstruktor' ? 'konstruktor' : 'klient'; odlozone = zap.odlozone ?? null; zapisane = zap.zapisane ?? zapisane; }
  else { stan = wczytajZapis(); }
  pokaz(); if (!zap?.stan && PARAM('konstruktor') === '1') ustawTryb('konstruktor');   // ?konstruktor=1 tylko jako dodatek (K07): w ramce artefaktu może nie dotrzeć
  try {
    etapStart = 'tworzenie silnika WebGL';
    window.start?.etap?.('Tworzę silnik WebGL…', .03);
    c.addEventListener('webglcontextlost', utrata); c.addEventListener('webglcontextrestored', odzyskanie);   // przed three.js, które podpina się w konstruktorze silnika
    const s = new Silnik(c); aktywnySilnik = s; s.naZmiane = budz; s.naWolna = odRazu; s.naZajeta = zajeta; s.naProbe = naProbe; s.naDobry = naDobry; s.naCzas = zapamietajCzas; s.naZly = i => { oznaczZle([i]); mowione = ''; if (silnik) pokaz(); };
    etapStart = 'wczytywanie tekstur i kompilacja shaderów';
    // Pokój, salon albo zwrotnica z zapisanych ustawień: ekran startowy czeka na ten program najwyżej 8 s, potem klient dostaje studio z paskiem postępu, a jego widok wchodzi, gdy będzie gotowy.
    const naStart = wariantStanu(wykonalny(stan)), zPokojem = naStart % 3 === 1, czekajNa = x => {
      const w = {i: naStart}, mow = () => { const q = stanWczytywania(w); if (!q.koniec) window.start?.etap?.(`${CO_WCZYTUJE[naStart].replace(/^./, l => l.toUpperCase())}: ${q.opis}`, .05); }, iv = setInterval(mow, 200); mow();
      return Promise.race([x, new Promise(r => setTimeout(r, CZEKAM_NA_WIDOK, 2))]).finally(() => clearInterval(iv)); }, wczytajPokoj = () => s.wnetrze().then(() => 1, err => { console.warn('Pokój odsłuchowy niedostępny na starcie:', err); return 0; });
    const pokoj = zPokojem && !s.oszczedny ? wczytajPokoj() : 0;   // Opera i Android: dopiero po podstawowych programach, żeby dwie ciężkie kompilacje nie szły naraz
    await s.wczytaj(stan.tlo === 'salon' || stan.tlo === 'odsluch' || !!(FORNIRY[stan.fornir].prosty || FORNIRY[fornirFrontu()].prosty));
    if (zPokojem) { if (!await czekajNa(pokoj || wczytajPokoj()) && !ciezkie.zle.includes(1)) stan.tlo = 'cieple'; }
    else if (naStart) { await czekajNa(s.wariantProg(naStart % 3, naStart > 2 ? 1 : 0).catch(err => console.warn('Widok niedostępny na starcie:', err))); }
    etapStart = 'konfiguracja sceny';
    window.start?.etap?.('Konfiguruję scenę…', .07);
    s.prosty.catch(() => {}).then(() => probki(s.obrazy)).then(() => dispatchEvent(new Event('stan'))); silnik = s; window.silnik = s; if (naStart && !s.programy[naStart] && !(zPokojem && s.programy[1])) s.ustaw({...doSilnika(), tlo: stan.tlo === 'studio' ? 'studio' : 'cieple', zwrotnica: 'ukryta'}); s.ustaw(doSilnika());
    const r = c.parentNode.getBoundingClientRect(); s.rozmiar(r.width, r.height, devicePixelRatio || 1, window.uklad.dol()); window.uklad.start();
    Object.assign(s.widok, doWidoku(kadr(0))); masCel = stan.zalozona ? 0 : 1; ustawMas(masCel); pokaz();
    const roz = new ResizeObserver(() => { const r = c.parentNode.getBoundingClientRect(); if (r.width > 8 && r.height > 8) s.rozmiar(r.width, r.height, devicePixelRatio || 1, window.uklad.dol()); }); roz.observe(c.parentNode);
    etapStart = 'pierwsza klatka';
    window.start?.etap?.('Renderuję pierwszą klatkę…', .08);
    requestAnimationFrame(t => {
      try {
        uspij(); petla(t); if (!silnik.martwy) { dziala = true; etapStart = 'praca konfiguratora'; }
        requestAnimationFrame(() => window.start?.gotowe(() => silnik.mix >= 1));
      } catch (err) { blad(err, 'pierwsza klatka'); }
    });
    if (PARAM('jakosc') === 'wysoka') s.jakosc = 'wysoka';
    if (PARAM('diag') === '1') diag();
  } catch (e) { if (!aktywnySilnik?.martwy) blad(e, etapStart); }   // po utracie kontekstu karta już jest na ekranie
}

// ---------- karta urządzenia: ?diag=1 (także #diag=1) albo trzy szybkie kliknięcia w opis pod panelem. Dane do zrzutu ekranu z prawdziwego tabletu.
function PARAM(k) { try { return new URLSearchParams(location.search).get(k) ?? new URLSearchParams(location.hash.slice(1)).get(k); } catch { return null; } }
let klikiInfo = [];
$('info').addEventListener('click', () => { const t = performance.now(); klikiInfo = [...klikiInfo.filter(x => t - x < 700), t]; if (klikiInfo.length >= 3) { klikiInfo = []; diag(); } });
function diag() {
  if (!silnik || $('diag')) return;
  const k = silnik.kartaUrzadzenia(), p = document.createElement('div'), tresc = document.createElement('div'), przyc = document.createElement('div');
  p.id = 'diag'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Karta urządzenia');
  p.style.cssText = 'position:fixed;left:8px;top:8px;z-index:60;width:min(370px,calc(100vw - 16px));max-height:calc(100vh - 16px);overflow:auto;background:rgba(18,18,20,.9);color:#eee;font:12px/1.45 ui-monospace,Menlo,Consolas,monospace;padding:10px 12px;border-radius:10px;box-shadow:0 4px 18px rgba(0,0,0,.4)';
  przyc.style.cssText = 'display:flex;gap:6px;margin-top:8px;flex-wrap:wrap';
  const guzik = (napis, fn) => { const b = document.createElement('button'); b.textContent = napis; b.style.cssText = 'font:inherit;padding:3px 8px;border-radius:6px;border:1px solid #666;background:#2a2a2e;color:#eee;cursor:pointer'; b.onclick = fn; przyc.append(b); return b; };
  const polowkowa = k.typBufora !== 'FloatType', liczba = x => x.toLocaleString('pl-PL', {maximumFractionDigits: 2});
  const wiersze = () => {
    const s = silnik, c = s.czas32, fps = s.fpsRuch ? liczba(Math.round(s.fpsRuch)) : '— (obróć kolumnę)';
    return [['Karta urządzenia', ''], ['karta', k.karta], ['producent', k.producent], ['WebGL', k.webgl],
      ['typBufora', polowkowa ? `${k.typBufora} — UWAGA: połówkowa precyzja (${k.typBuforaBlad || 'możliwy rozjazd kolorów'})` : k.typBufora, polowkowa ? '#b3261e' : '#1e6b34'],
      ['EXT_color_buffer_float', k.extFloat ? 'tak' : 'NIE', k.extFloat ? '' : '#8a6d00'], ['EXT_float_blend', k.extFloatBlend ? 'tak' : 'NIE', k.extFloatBlend ? '' : '#8a6d00'], ['EXT_color_buffer_half_float', k.extHalf ? 'tak' : 'nie'],
      ['MAX_DRAW_BUFFERS / ATTACH', `${k.maxDrawBuffers} / ${k.maxColorAttachments}`, Math.min(k.maxDrawBuffers, k.maxColorAttachments) < 4 ? '#b3261e' : ''],
      ['MAX_FRAGMENT_UNIFORM_VECTORS', k.maxFragUniforms, k.maxFragUniforms < 260 ? '#8a6d00' : ''],
      ['MAX_TEXTURE_SIZE', k.maxTex], ['MAX_TEXTURE_IMAGE_UNITS', k.maxJedn, k.maxJedn < 16 ? '#8a6d00' : ''], ['DPR', devicePixelRatio], ['rozmiar bufora', `${s.W} × ${s.H} (${liczba(s.W * s.H / 1e6)} Mpx)`],
      ...(k.shaderBlad ? [['shaderBlad', k.shaderBlad, '#b3261e']] : []),
      ['profil', `${s.jakosc === 'wysoka' ? 'wysoka jakość' : 'auto'}, limit ${liczba(s.limit() / 1e6)} Mpx`], ['poziom / sufit', `${s.poziom} / ${s.sufit}`], ['FPS w ruchu', fps],
      ['zmiany poziomu', s.dziennik.join(', ') || '—'], ['kompilacje', s.opisKompilacji()], ['procesor', `${cpu || '—'}, ${kodCpu()}`], ['śledzenie światła', s.kr ? 'w małych krokach (Direct3D)' : 'jednym programem'], ['pomiar ruchu', s.fence ? 'gl.fenceSync' : 'odczyt piksela co 4 klatki'], ['praca teraz', klatkaId ? 'liczę obraz' : 'odpoczywam (obraz gotowy, karta bez pracy)'], ['przerwy', s.przerwy.join(', ') || 'brak'], ['odświeżanie ekranu (szac.)', `ok. ${Math.round(1000 / s.okres)} Hz`],
      ['32 próbki', c ? `${liczba(c.ms / 1000)} s (${WNETRZA[c.tlo] ?? c.tlo}, ${liczba(c.px / 1e6)} Mpx)` : '— (czekam na zdjęcie)'], ['wnętrze', WNETRZA[s.s.tlo]],
      ['domknięcie tła (2. bufor)', s.domkBlad ? `wyłączone: ${s.domkBlad}` : !s.domkWl ? 'wyłączone' : s.domk ? 'liczy się w tle' : s.ostatnieDomk ? `włączone, ostatnio ${s.ostatnieDomk.rodzaj}: ${s.ostatnieDomk.n} próbek w ${liczba(s.ostatnieDomk.ms / 1000)} s (${s.ostatnieDomk.klatki} klatek)` : 'włączone', s.domkBlad ? '#8a6d00' : ''],
      ['próbkowanie adaptacyjne', s.adaptBlad ? `wyłączone (uAdaptive = 0): ${s.adaptBlad}` : !s.uAdaptive ? 'wyłączone (uAdaptive = 0)' : s.ostatniaAdapt?.wl ? `włączone (RGBA32F), ostatnie pełne zdjęcie ${liczba(s.ostatniaAdapt.ms / 1000)} s` : 'włączone (RGBA32F)', s.adaptBlad ? '#8a6d00' : ''], ['przeglądarka', navigator.userAgent]];
  };
  const tekst = () => wiersze().map(([a, b]) => b === '' ? a : `${a}: ${b}`).join('\n');
  const odswiez = () => {
    if (!p.isConnected) return clearInterval(zegar);
    tresc.replaceChildren(...wiersze().map(([a, b, tlo]) => { const w = document.createElement('div'); if (b === '') { w.textContent = a; w.style.cssText = 'font-weight:700;margin-bottom:4px'; return w; }
      const x = document.createElement('span'); x.textContent = a + ': '; x.style.color = '#aaa'; w.append(x, String(b)); if (tlo) w.style.cssText = `background:${tlo};color:#fff;padding:1px 4px;border-radius:4px;margin:1px -4px`; return w; }));
  };
  const zegar = setInterval(odswiez, 500);
  const hq = guzik('', () => { silnik.jakosc = silnik.jakosc === 'wysoka' ? 'auto' : 'wysoka'; silnik.ruszono(); napisHq(); odswiez(); }), napisHq = () => { hq.textContent = silnik.jakosc === 'wysoka' ? 'Profil automatyczny' : 'Wysoka jakość (2,6 Mpx)'; }; napisHq();
  guzik('Kopiuj tekst', async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(tekst()); b.textContent = 'Skopiowano'; } catch { b.textContent = 'Kopiowanie zablokowane — zrób zrzut ekranu'; } });
  guzik('Zamknij', () => { clearInterval(zegar); p.remove(); });
  p.append(tresc, przyc); document.body.append(p); odswiez();
}
start();

// ---------- PDF i obraz
const tabela = () => { const l = k => DEF[k][5](stan[k]); return [['Skrzynia i podstawa', stan.skrzynia === 'lakier' ? `lakier ${nazwa(LAKIERY, stan.lakierS)} ${stan.lakierS}` : FORNIRY[stan.fornir].n], ['Front', FRONTY[stan.front]], ['Wzór lub kolor frontu', stan.front === 'fornir' ? nazwaFrontu() : stan.front === 'lakier' ? `${nazwa(LAKIERY, stan.lakier)} ${stan.lakier}` : KAMIENIE[stan.kamien]], ['Połysk frontu', l('polyskF')], ['Połysk skrzyni i podstawy', l('polyskS')],
  ['Maskownica', stan.maska === 'front' ? 'na cały front' : 'na skrzynię'], ['Tkanina maskownicy', `${FAKTURY[stan.fakturaMaski]}, ${nazwa(MASKI, stan.tkanina)} ${stan.tkanina}`], ['Zwrotnica', stan.zwrotnica === 'podstawa' ? `odsłonięta w podstawie (${stan.plytkaZw})` : 'ukryta (terminale z tyłu skrzyni)'], ['Terminale', METALE[stan.metal]], ['Nóżki', NOGI[stan.nozki]], ['Kolor nóżek', stan.nozkiKolor === 'metal' ? METALE[stan.metal] : 'czarne'],
  ...['wysokosc', 'szerokosc', 'glebokosc', 'wysSkrzyni', 'szerTyl', 'wygiecie', 'rant', 'gruboscF', 'gruboscP'].map(k => [DEF[k][1], l(k)]), ['Wysokość nóżek', l('wysNozek')], ['Wysokość z nóżkami', mm(stan.wysokosc + stan.wysNozek)], ['Wysokotonowy od góry', l('odAmt')], ['Nisko-średniotonowy od góry', l('odNs')], ['Wnętrze (ścianki 18 mm)', `ok. ${bryla(stan).litry.toFixed(1).replace('.', ',')} l`]]; };
const kolor = (L, k) => L.some(x => x[0] === k) ? nazwa(L, k) : `własny ${k}`;
const tabelaKlienta = () => tabela().slice(0, 11).map(([a, b]) => [a, a === 'Skrzynia i podstawa' && stan.skrzynia === 'lakier' ? 'lakier ' + kolor(LAKIERY, stan.lakierS) : a === 'Tkanina maskownicy' ? `${FAKTURY[stan.fakturaMaski]}, ${kolor(MASKI, stan.tkanina)}` : a === 'Wzór lub kolor frontu' && stan.front === 'lakier' ? kolor(LAKIERY, stan.lakier) : b]);
async function pdf() {
  const s = silnik, bylo = [s.maskPoz, s.maskAlfa, s.maskJest], etapByl = etapStart, info = p => { $('pobInfo').textContent = p < 1 ? `Przygotowuję PDF: ${Math.round(p * 100)}%` : 'PDF jest gotowy do zapisania.'; }; info(0);
  etapStart = 'generowanie PDF';
  try { const {zrobPdf} = await import('./pdf.js'); const u = i => doWidoku(kadr(i));
    if (tryb === 'klient') return await zrobPdf(s, stan, tabelaKlienta(), [], [['Front', u(1)], ['Bok', u(2)], ['Tył', u(3)], ['Zbliżenie', u(5)]], info, true);
    return await zrobPdf(s, stan, tabela(), uwagi(), [['Front', doWidoku(kadr(1))], ['Bok', doWidoku(kadr(2))], ['Tył', doWidoku(kadr(3))], ['Spód z bas-refleksem', doWidoku(kadr(4))]], info); }
  finally { etapStart = etapByl; [s.maskPoz, s.maskAlfa, s.maskJest] = bylo; s.stoi = false; s.maskownica(); s.ruszono(); }
}
window.zrobPdf = pdf;
// Bezpośrednie pobieranie prawdziwego pliku PDF i obrazu JPG w przeglądarce z opisową nazwą wariantu.
const slugPl = s => String(s).replace(/ł/g, 'l').replace(/Ł/g, 'L').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
function nazwaPliku(roz) {
  const s = stan, skrz = s.skrzynia === 'lakier' ? `lakier-${kolor(LAKIERY, s.lakierS)}` : FORNIRY[s.fornir].n;
  const fr = s.front === 'fornir' ? (s.frontJak ? '' : `front-${FORNIRY[fornirFrontu()].n}`) : s.front === 'lakier' ? `front-lakier-${kolor(LAKIERY, s.lakier)}` : `front-${KAMIENIE[s.kamien]}`;
  const d = new Date(), p = n => String(n).padStart(2, '0'), czas = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
  return `${slugPl(['gemstone-destinatio', skrz, fr, WNETRZA[s.tlo], tryb === 'konstruktor' ? 'konstruktor' : ''].filter(Boolean).join('-'))}-${czas}.${roz}`;
}
const napis = t => { $('pobInfo').textContent = t; };
function pobierzBlob(blob, nazwa) {
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = nazwa; a.style.display = 'none';
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
async function obrazJpg() {
  const s = silnik, bylo = [s.maskPoz, s.maskAlfa, s.maskJest], etapByl = etapStart;
  const info = p => napis(p < 1 ? `Przygotowuję obraz: ${Math.round(p * 100)}%` : 'Obraz JPG jest gotowy.'); info(0);
  etapStart = 'generowanie obrazu JPG';
  try { return await s.zdjecieJpg(1920, 1080, 256, .95, info); }
  finally { etapStart = etapByl; [s.maskPoz, s.maskAlfa, s.maskJest] = bylo; s.stoi = false; s.maskownica(); s.ruszono(); }
}
const pobieranie = (id, roz, zrob) => { $(id).onclick = async () => { $('pdf').disabled = $('png').disabled = true; try { const blob = await zrob(), nazwa = nazwaPliku(roz); pobierzBlob(blob, nazwa); napis(roz === 'pdf' ? `Pobrano PDF: ${nazwa}` : `Pobrano JPG: ${nazwa}`); } catch (e) { console.error(e); napis('Nie udało się przygotować pliku. Spróbuj jeszcze raz.'); } finally { $('pdf').disabled = $('png').disabled = false; } }; };
pobieranie('pdf', 'pdf', pdf); pobieranie('png', 'jpg', obrazJpg);
