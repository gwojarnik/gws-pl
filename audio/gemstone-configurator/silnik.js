// Silnik obrazu: three.js prowadzi kamerę, tekstury i bufory, a shader liczy bieg światła.
import * as THREE from 'three';
import {vert, trace, plan, pamiec, filtr, wywolaj, zloz, wygladz, pokaz, adaptPrzed, adaptJas, adaptZnacz, adaptStat} from './shader.js';
import {Kroki, czesci} from './kroki.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lin = c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const gam = c => c <= .0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - .055;
const vS = h => V(...rgb(h)), vL = h => V(...rgb(h).map(lin));
// Odwzorowanie tonów lekko nasyca ciemne barwy. Poprawka sprawia, że kolor na kolumnie odpowiada próbce w panelu.
let moc = 1;   // w salonie tony są odwzorowane wierniej, więc poprawka jest mniejsza
const wierny = h => { const c = rgb(h).map(lin), m = Math.min(...c), d = (m < .04 ? Math.sqrt(m / 6.25) : m + .04) - m, w = Math.min(1, Math.max(0, (.45 - m) / .2)) * .55 * moc; return c.map(x => x + d * w); };
const wS = h => V(...wierny(h).map(gam)), wL = h => V(...wierny(h));

// ---------- bryła: ustawienia konfiguratora -> wymiary w mm (wspólne dla obrazu, opisu i PDF)
export const NS = 200, AMT = 122, ODSTEP = 3;
export function bryla(s) {
  const dc = s.glebokosc - s.gruboscF, z1 = s.wysokosc - s.rant, z0 = z1 - s.wysSkrzyni, wc = s.szerokosc / 2 - s.rant, wk = Math.min(s.szerTyl / 2, wc);
  const polowa = y => wc + (wk - wc) * y / dc - s.wygiecie * Math.sin(Math.PI * y / dc);
  let v = 0; const sc = 18, g = dc - sc; for (let i = 0; i < 200; i++) v += 2 * Math.max(0, polowa((i + .5) / 200 * g) - sc); v *= g / 200 * (s.wysSkrzyni - 2 * sc) / 1e6;
  return {dc, z0, z1, wc, wk, polowa, yt: s.gruboscF + dc * 210 / 310, zAmt: s.wysokosc - s.odAmt - AMT / 2, zNs: s.wysokosc - s.odNs - NS / 2, litry: v,
    maska: s.maska === 'front' ? [-wc, s.rant, wc, z1] : [-wc, z0, wc, z1]};
}

// ---------- kadr i plan zdjęciowy z render_cad_v2.py (mm)
export const KADR = {cel: [0, 150, 445], wys: Math.asin(915 / Math.hypot(1220, 1570, 915)), odl: Math.hypot(1220, 1570, 915)};
const KAT = 32 * Math.PI / 180, TAN = Math.tan(KAT / 2), HORYZONT = 657 / 1152;
const poz0 = V(1220, -1420, 1360), przod0 = V(0, 150, 445).sub(poz0).normalize();
const wglab = V(przod0.x, przod0.y, 0).normalize(), prawo = V(wglab.y, -wglab.x, 0);
const promien = przod0.clone().addScaledVector(prawo.clone().cross(przod0), (.5 - HORYZONT) * 2 * TAN);
const styk = poz0.clone().addScaledVector(promien, (-3 - poz0.z) / promien.z);

const POK = (a, b, z) => styk.clone().addScaledVector(prawo, a).addScaledVector(wglab, -b).add(V(0, 0, z));   // współrzędne pokoju
const PLAN = {
  cieple: {podl: '#cbc5bd', sc: '#d0ccc6', tlo: 0, amb: [.29, [.99, .99, 1]], klucz: [62, [1, .975, .94]], dop: 2, kontra: 1.5, gora: .5, tloW: 9},
  studio: {podl: '#a09d96', sc: '#dedede', tlo: 1, amb: [.315, [.97, .985, 1]], klucz: [44, [1, .99, .975]], dop: 3, kontra: 24, gora: 7, tloW: 8},
  salon: {podl: '#ffffff', sc: '#ffffff', tlo: 2, amb: [.2, [1, .99, .98]], klucz: [26, [1, .985, .96]], dop: 95, kontra: 0, gora: 9, tloW: 0, slonce: 4.6},
  odsluch: {podl: '#ffffff', sc: '#ffffff', tlo: 2, wn: 1, amb: [.17, [1, .985, .95]], klucz: [19, [1, .985, .955]], dop: 84, dopK: [1, .99, .965], kontra: 0, gora: 7, tloW: 0, slonce: 4.6, slonceK: [1, .955, .885], odbic: 5},
};
// figowiec i gałązki w wazonie: [nasada, długość], [kierunek, pół szerokości], [normalna, wygięcie]
function liscie() {
  let z = 7; const r = () => { z = (z * 16807) % 2147483647; return z / 2147483647; }, t = [];
  const dodaj = (c, dl, kier, sz, wyg) => { const a = kier.normalize(), b = V(0, 0, 1).cross(a).normalize().applyAxisAngle(a, (r() - .5) * .9), n = a.clone().cross(b).normalize(); t.push(new THREE.Vector4(c.x, c.y, c.z, dl), new THREE.Vector4(a.x, a.y, a.z, sz), new THREE.Vector4(n.x, n.y, n.z, wyg)); };
  for (let i = 0; i < 30; i++) { const s = i / 29, h = 560 + 900 * s ** .9, k = i * 2.39996 + r() * .5, e = -.25 + 1.15 * s ** 1.6 + (r() - .5) * .25, dl = (250 + 70 * r()) * (1 - .38 * s ** 3);
    const x = h < 820 ? 1130 - 12 * (h - 290) / 530 : 1118 + 24 * (h - 820) / 640, y = h < 820 ? 400 - 8 * (h - 290) / 530 : 392 - 12 * (h - 820) / 640;
    const d = V(Math.cos(k) * Math.cos(e), Math.sin(k) * Math.cos(e), Math.sin(e)); dodaj(V(x, y, h).addScaledVector(d, 9 + .16 * dl), dl, d, dl * .33, .28 + .25 * r()); }
  for (let i = 0; i < 20; i++) { const g = i % 3 - 1, s = .25 + .75 * Math.floor(i / 3) / 6, nz = g & 1, k = i * 2.2 + r(), c = V(-1450 + g * 120 * s, 235 + nz * 70 * s, 700 + (260 + nz * 60) * s); dodaj(c, 62 + 26 * r(), V(Math.cos(k) + g * .5, Math.sin(k) * .8, .55), 15 + 5 * r(), .25); }
  // porządek: najpierw połowy wysokości, w nich sektory, żeby sąsiednie liście leżały blisko siebie
  const L = []; for (let i = 0; i < t.length; i += 3) L.push(t.slice(i, i + 3));
  const kat = l => Math.atan2(l[1].y, l[1].x), A = L.slice(0, 15).sort((a, b) => kat(a) - kat(b)), B = L.slice(15, 30).sort((a, b) => kat(a) - kat(b)), G = L.slice(30).sort((a, b) => a[0].x - b[0].x), w = [...A, ...B, ...G], kule = [];
  for (let i = 0; i < w.length; i += 5) { const g = w.slice(i, i + 5), sr = l => V(l[0].x, l[0].y, l[0].z).addScaledVector(V(l[1].x, l[1].y, l[1].z), l[0].w * .42), s = g.reduce((a, l) => a.add(sr(l)), V(0, 0, 0)).multiplyScalar(.2), r = Math.max(...g.map(l => sr(l).distanceTo(s) + l[0].w * .68)); kule.push(new THREE.Vector4(s.x, s.y, s.z, r * r)); }
  return {li: w.flat(), kule};
}
const LISCIE = liscie();
const WGLAB_SC = styk.clone().sub(V(0, 150, 0)).dot(wglab) / 1e3;   // odległość ściany za kolumną w metrach
export const SWIATLO = {kier: -60, wys: 33, odl: 2.28, moc: 100};
function lampy(p, sw) {
  const P = (a, b, z) => V(0, 150, 0).addScaledVector(prawo, a * 1e3).addScaledVector(wglab, b * 1e3).add(V(0, 0, z * 1e3));
  const sr = P(0, 0, .5), b = [1, 1, 1], dom = sw.kier === SWIATLO.kier && sw.wys === SWIATLO.wys && sw.odl === SWIATLO.odl;
  const a = sw.kier * Math.PI / 180, e = sw.wys * Math.PI / 180, h = Math.cos(e) * sw.odl;
  const gl = Math.min(-Math.cos(a) * h, WGLAB_SC - .25), klucz = dom ? P(-1.65, -.95, 1.75) : P(Math.sin(a) * h, gl, .5 + Math.sin(e) * sw.odl);
  const moc = sw.moc / 100 * (dom ? 1 : klucz.clone().sub(sr).lengthSq() / 5.188e6);      // ta sama jasność niezależnie od odległości
  const okno = p.tlo === 2;
  return [ // pozycja, cel, rozmiar [m], moc, barwa, szansa wylosowania
    [klucz, sr, [.95, 1.25], p.klucz[0] * moc, p.klucz[1]],
    okno ? [POK(-800, 6792, 1250), POK(-800, 0, 1250), [3, 2.38], p.dop, p.dopK ?? [.93, .97, 1]] : [P(2.6, -.9, 1.3), sr, [1.6, 1.8], p.dop, b],
    [P(2.1, .15, 1.95), P(.05, .05, .95), [.6, .9], p.kontra, b],
    okno ? [POK(-100, 2500, 2735), POK(-100, 2500, 0), [1.9, .16], p.gora, [1, .93, .82]] : [P(.2, .3, 2.9), P(.1, .1, 0), [1.8, 1.4], p.gora, b],
    [P(.4, 1.35, 2.3), styk.clone().add(V(0, 0, 700)), [2.2, .5], p.tloW, b],
  ].map(([poz, cel, [w, h], moc, kol]) => {
    const n = cel.clone().sub(poz).normalize(), x = n.clone().cross(V(0, 0, 1)).normalize(), y = x.clone().cross(n);
    return {poz, n, u: x.multiplyScalar(w * 500), v: y.multiplyScalar(h * 500), pole: w * h * 1e6, e: V(...kol).multiplyScalar(moc / (Math.PI * w * h)), moc};
  });
}

// ---------- klucz zmian podzielony na grupy pól i jawna tabela zależności „ustawienie -> ID obiektów” (g2.a planu obrazu, szablon_shader.js)
// WYCINKI = 0 wycofuje całą zmianę: każda zmiana ustawień znowu czyści i liczy całe zdjęcie (pełne czysc(S)); ?wycinki=0 robi to samo w przeglądarce.
export const WYCINKI = 1;
const GRUPY = {metal: ['metal'], nozkiKolor: ['nozkiKolor'], tkanina: ['tkanina', 'fakturaMaski'], skrzynia: ['skrzynia', 'fornir', 'lakierS', 'polyskS'],
  front: ['front', 'lakier', 'kamien', 'fornirF', 'polyskF', 'frontJak'],
  geometria: ['nozki', 'wysNozek', 'wysokosc', 'szerokosc', 'glebokosc', 'wysSkrzyni', 'szerTyl', 'wygiecie', 'rant', 'odAmt', 'odNs', 'gruboscF', 'gruboscP', 'maska', 'razem', 'zwrotnica', 'plytkaZw'],
  scena: ['tlo', 'swiatlo', 'kier', 'wys', 'odl', 'moc']};
const W_GRUPACH = new Set(Object.values(GRUPY).flat());
export const ID = {FRONT: 1, BAZA: 2, SKRZ: 3, MASK: 4, TERM: 5, NOGA: 36, ZW_MET: 43};
// Drugi bufor (zestawy.foto, K05): po wycinku pełny kadr liczy się po cichu od nowa, porcjami między klatkami (BUDZET_DOMK ms pracy karty na klatkę),
// a na ekranie zostaje bieżące zdjęcie. Podmiana dopiero przy tej samej liczbie próbek i tych samych przebiegach [start, spp] co zdjęcie główne.
// Zmiana bryły albo sceny przy tym samym kadrze (nie przeciągany suwak) też liczy się w drugim buforze; stare zdjęcie zostaje do gotowości nowego.
// DOMKNIECIE = 0 wycofuje zmianę: grupy z tabeli DOMKNIJ wracają do pełnego czysc(S), a wycinki zostają dla terminali; ?domkniecie=0 robi to samo w przeglądarce.
export const DOMKNIECIE = 1, BUDZET_DOMK = 12;
// grupa -> czy po wycinku domykać tło (uTlo 2 = pokoje z oknem: salon i odsłuch, gdzie sam wycinek zostawiał błędy tła w odbiciach)
export const DOMKNIJ = {skrzynia: () => true, front: () => true, nozkiKolor: tlo => tlo === 2, tkanina: tlo => tlo === 2, metal: () => false};
// Próbkowanie adaptacyjne (K06, uAdaptive): piksele, których średnia przestała się zmieniać, nie dostają dalszych próbek (wzorem Cycles).
// Ocena raz na przebieg dla całego kadru (więc wynik nie zależy od podziału na pasy), dopiero od N_MIN próbek; próg: błąd średniej < PROG_ADAPT · średnia,
// mierzony w jasności sRGB dla bloku 3×3 z dylatacją 3×3 (szczegóły i powód w szablon_shader.js, adaptPrzed; dokumentacja/K06).
// Zbiegłe piksele oznacza szablon (stencil) przy acc, a mT rysuje ze stencilFunc(EQUAL, 0): pomijanie sprzętowe, bez 17. tekstury w mT.
// Statystyki w osobnym, 5. buforze stat (RGBA32F: M2, cnt — RG32F z mieszaniem addytywnym gubi kontekst WebGL w Safari/WebKit). Wymaga EXT_color_buffer_float i EXT_float_blend; bez nich uAdaptive = 0 (powód w ?diag=1).
// ADAPTACJA = 0 albo ?adaptacja=0 wycofuje zmianę: bez bufora stat i szablonu, stałe próbkowanie jak po K05.
// Pełna ocena co k przebiegów (k = B/16, około 37 ocen na 320 próbek), w pozostałych tylko kopia jasności; od N_MIN próbek przebieg może mieć do SPP_ADAPT próbek,
// bo zatrzymane piksele nic nie kosztują, a jeden przebieg na klatkę inaczej nie zamieniłby oszczędności karty na krótszy czas.
// Próg 0,0175 (karta: 0,015, najwyżej 0,03): przy 0,015 odsłuch przyspieszał tylko 1,31×, przy 0,0175 1,50× przy średniej różnicy 0,71/255 (pomiar K06).
// Domknięcie po wycinku (K05) liczy w drugim buforze bez pomijania pikseli: ma dać dokładnie pełne przeliczenie tych samych przebiegów (zgodność ≤ 1/255),
// a adaptacja odbiega od stałych próbek lokalnie o dziesiątki /255. Statystyki stat zbiera dalej (z.tylkoStat), więc po podmianie zdjęcie, które
// nie doszło jeszcze do maks, próbkuje dalej adaptacyjnie. Adaptacja przyspiesza więc pełne zdjęcie (zestaw still), a nie domknięcie tła.
export const ADAPTACJA = 1, N_MIN = 32, PROG_ADAPT = .0175, SPP_ADAPT = 16;
export const oceniaj = (start, B) => start >= N_MIN && B % Math.max(1, Math.floor(B / 16)) === 0;
const CIAGNIECIE = 250;   // ms: krótszy odstęp między zmianami bryły lub sceny = przeciągany suwak, wtedy zwykły ruch z natychmiastowym podglądem
// grupa -> lista grup ID; każda grupa ID dostaje osobny prostokąt wycinka (TERM i NOGA osobno, żeby nie rozciągać jednego prostokąta przez całą kolumnę).
// null: zmiana całej kolumny albo sceny -> pełne przeliczenie. Pola spoza tabeli trafiają do grupy „inne” i też liczą wszystko od nowa.
export const ZALEZNOSCI = {
  metal: s => [[ID.TERM], ...(s.nozkiKolor === 'metal' ? [[ID.NOGA]] : []), ...(s.zwrotnica === 'podstawa' ? [[ID.ZW_MET]] : [])],              // nóżki „jak terminale” i dystanse mają ten sam uMet
  nozkiKolor: () => [[ID.NOGA]],
  tkanina: () => [[ID.MASK]],
  skrzynia: s => [[ID.BAZA, ID.SKRZ], ...(s.front === 'fornir' && s.frontJak && s.skrzynia === 'fornir' ? [[ID.FRONT]] : [])],
  front: (s, maska) => [[ID.FRONT], ...(maska ? [[ID.MASK]] : [])],                       // maskownica zasłania front
  geometria: null, scena: null, inne: null};
const MARGINES = {metal: 18, nozkiKolor: 24, tkanina: 24, skrzynia: 28, front: 24};   // px pełnej rozdzielczości: rozmycie obiektywu i odszumianie wokół części
export function grupyZmian(s) {
  const g = {}; for (const [k, pola] of Object.entries(GRUPY)) g[k] = JSON.stringify(pola.map(p => s[p]));
  g.inne = JSON.stringify(Object.keys(s).filter(p => !W_GRUPACH.has(p) && p !== 'zalozona').sort().map(p => [p, s[p]])); return g;
}
// Prostokąty [x, y, w, h] grup ID są rozkładane na rozłączne kawałki: każda grupa zostaje osobnym wycinkiem (bez jednego wielkiego prostokąta),
// a piksel ze wspólnej części dwóch prostokątów nie jest rysowany dwa razy w jednym przebiegu (dostałby podwójną wagę próbki).
const odejmij = (b, a) => {
  const [bx, by, bw, bh] = b, [ax, ay, aw, ah] = a, bx1 = bx + bw, by1 = by + bh, ax1 = ax + aw, ay1 = ay + ah;
  if (ax >= bx1 || bx >= ax1 || ay >= by1 || by >= ay1) return [b];
  const y0 = Math.max(by, ay), y1 = Math.min(by1, ay1), o = [];
  if (by < ay) o.push([bx, by, bw, ay - by]); if (ay1 < by1) o.push([bx, ay1, bw, by1 - ay1]);
  if (bx < ax) o.push([bx, y0, ax - bx, y1 - y0]); if (ax1 < bx1) o.push([ax1, y0, bx1 - ax1, y1 - y0]);
  return o;
};
const rozlacz = L => { const o = []; for (const r of L) { let k = [r]; for (const a of o) k = k.flatMap(x => odejmij(x, a)); o.push(...k); } return o; };
const tenSamKadr = (a, b) => !!a && !!b && ['cam', 'R', 'U', 'F', 'dol', 'rot'].every(k => a[k].distanceToSquared(b[k]) <= 1e-6) && Math.abs(a.ga - b.ga) <= .01;

// K12 (D01, Opcja 1 warunkowo): mapa otoczenia HDRI CC0 (Poly Haven brown_photostudio_02, tex/hdri/) tylko w odbiciu lustrzanym S, nigdy w świetle I.
// HDRI = 0 zostaje domyślnie, dopóki Grzegorz nie oceni czystej pary z dokumentacja/K12 (D01: „włączamy tylko, jeśli czysta para pokaże zysk”).
// ?hdri=1 włącza mapę w przeglądarce (plik 1 MB pobiera się dopiero wtedy), ?hdri=0 wyłącza. Wycofanie: HDRI = 0, odbicia liczy syntetyczne wOdb().
// HDRI_K: średnia wOdb() po sferze, do niej znormalizowana mapa (skrypty-tekstury/8_hdri_odbicia.py), więc zmienia się rysunek odbić, nie ich energia.
// Mapa działa w ciepłym studiu, tle foto i salonie. Program odsłuchu jej nie ma (zostaje 16/16 jednostek tekstur): zamknięty pokój nie wypuszcza promieni
// poza scenę, więc mapa nie zmieniała tam ani jednego piksela, a połączenie tekstur pokoju w tablicę zmieniało rysunek dywanu (dokumentacja/K12).
export const HDRI = 0, HDRI_K = 1.1096;
export const NOZKI = {odsprzegajace: 1, kolce: 2, smukle: 3};
const JL = 1, SIG = 1.5;
// Bezczynność, uśpienie komputera i zawieszona karta. Silnik nigdy nie czeka na kartę w sposób, który blokuje stronę: każda porcja pracy dostaje
// znacznik gl.fenceSync, a następna rusza dopiero, gdy znacznik wróci. Po skończonym zdjęciu silnik nie wysyła do karty nic (patrz spoczynek).
// PRZERWA: taki odstęp między klatkami to przerwa (uśpienie, ukryta karta, śpiąca pętla), więc pomiary sprzed niej przepadają, a zegary się przesuwają.
// PROBA_PO: po tak długiej przerwie najpierw pusty znacznik; dopóki karta nie odpowie, nie dostaje żadnej pracy. ZAJETA_PO: po tylu ms czekania app.js pokazuje informację.
const PRZERWA = 1000, PROBA_PO = 30000, ZAJETA_PO = 12000;
const POZIOMY = [[.4, .2], [.55, .28], [.75, .34], [1, .42], [1, .52], [1, .66], [1, .85]];   // rozdzielczość planu i światła w ruchu
export class Silnik {
  static odcisk = `${trace(1, 1).length}.${trace(1, 0).length}.3`;   // zmienia się razem z shaderem: app.js zapomina wtedy, które warianty nie działały
  constructor(canvas) {
    let powodKontekstu = '';
    const naBladKontekstu = e => { if (e?.statusMessage) powodKontekstu = e.statusMessage; };
    canvas.addEventListener('webglcontextcreationerror', naBladKontekstu);
    let r;
    try {
      try {
        r = new THREE.WebGLRenderer({canvas, antialias: false, alpha: false, depth: false, powerPreference: 'high-performance'});
      } catch (e1) {
        // Na części telefonów z Androidem high-performance albo wcześniejsza awaria GPU powoduje odrzucenie kontekstu — próbujemy domyślnej polityki.
        r = new THREE.WebGLRenderer({canvas, antialias: false, alpha: false, depth: false});
      }
    } catch (e) {
      const m = powodKontekstu ? `${e?.message ?? e} (${powodKontekstu})` : String(e?.message ?? e);
      throw new Error(m);
    } finally {
      canvas.removeEventListener('webglcontextcreationerror', naBladKontekstu);
    }
    this.r = r;
    this.jestAndroid = /Android/i.test(globalThis.navigator?.userAgent ?? '');
    { const ua = globalThis.navigator?.userAgent ?? ''; this.wprost = /AppleWebKit/.test(ua) && !/Chrome|Chromium|Edg/.test(ua); }   // Safari: kompilacja w wątku strony
    this.lekki = /OPR\//i.test(globalThis.navigator?.userAgent ?? ''); this.oszczedny = this.jestAndroid || this.lekki;   // oszczedny: programy zawsze jeden po drugim; lekki: pokój odsłuchowy w mniejszym programie (LEKKI w shaderze)
    this.powodKontekstu = powodKontekstu || null;
    r.autoClear = false; r.setPixelRatio(1);
    const gl = r.getContext();
    const q = new URLSearchParams(globalThis.location?.search ?? '');
    if (!r.capabilities.isWebGL2) throw new Error('Brak obsługi WebGL 2 (wymagany do shaderów GLSL ES 3.00 i buforów MRT).');
    const maxDraw = gl.getParameter(gl.MAX_DRAW_BUFFERS), maxAttach = gl.getParameter(gl.MAX_COLOR_ATTACHMENTS);
    if (Math.min(maxDraw, maxAttach) < 4) throw new Error(`Za mało równoczesnych buforów wyjściowych MRT (${Math.min(maxDraw, maxAttach)}, wymagane 4).`);
    const maxJedn = gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS);
    if (maxJedn < 14) throw new Error(`Za mało jednostek tekstur w shaderze fragmentów (${maxJedn}, wymagane co najmniej 14).`);
    const extFloat = gl.getExtension('EXT_color_buffer_float'), extBlend = gl.getExtension('EXT_float_blend'), extHalf = gl.getExtension('EXT_color_buffer_half_float');
    const pelna = !!(extFloat && extBlend);
    if (!pelna && !extHalf && !extFloat) throw new Error('Brak obsługi buforów zmiennoprzecinkowych (EXT_color_buffer_float lub EXT_color_buffer_half_float).');
    const wymusPolowke = q.get('polowka') === '1', androidBezpieczny = this.jestAndroid && q.get('pelny') !== '1';
    this.typ = pelna && !wymusPolowke && !androidBezpieczny ? THREE.FloatType : THREE.HalfFloatType;
    this.typBuforaBlad = wymusPolowke ? 'wymuszony tryb 16-bit (?polowka=1)' : androidBezpieczny ? 'tryb 16-bit domyślnie na Androidzie (ochrona pamięci GPU; wymuś 32-bit przez ?pelny=1)' : !pelna ? 'brak EXT_color_buffer_float + EXT_float_blend → używam HalfFloatType (16-bit)' : null;
    this.bufor = this.typ === THREE.FloatType ? new Float32Array(4) : new Uint16Array(4);
    this.shaderBlad = null;
    // Zapamiętujemy parametry GPU od razu, zanim ewentualny webglcontextlost uniemożliwi ich odczyt.
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    this.kartaStala = {
      karta: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
      producent: dbg ? gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR),
      webgl: gl.getParameter(gl.VERSION), isWebGL2: !!r.capabilities.isWebGL2,
      extFloat: !!extFloat, extFloatBlend: !!extBlend, extHalf: !!extHalf,
      maxTex: gl.getParameter(gl.MAX_TEXTURE_SIZE), maxJedn,
      maxDrawBuffers: maxDraw, maxColorAttachments: maxAttach,
      maxFragUniforms: gl.getParameter(gl.MAX_FRAGMENT_UNIFORM_VECTORS), maxVertUniforms: gl.getParameter(gl.MAX_VERTEX_UNIFORM_VECTORS),
    };
    this.kam = new THREE.PerspectiveCamera(32, 1, 10, 1e4); this.kam.up.set(0, 0, 1);
    this.scena = new THREE.Scene(); this.orto = new THREE.Camera();
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    this.plat = new THREE.Mesh(g); this.plat.frustumCulled = false; this.scena.add(this.plat);
    const M = (fragmentShader, u, d = {}) => new THREE.RawShaderMaterial({glslVersion: THREE.GLSL3, vertexShader: vert, fragmentShader, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
      uniforms: Object.fromEntries(Object.entries(u).map(([k, value]) => [k, {value}])), ...d});
    const v = () => V(0, 0, 0), t5 = f => Array.from({length: 5}, f);
    this.mT = M(trace(0), {uRes: new THREE.Vector2(), uStart: 0, uSpp: 1, uMaxB: 4, uCam: v(), uR: v(), uU: v(), uF: v(), uTan: TAN, uLens: 2.85, uDol: new THREE.Vector2(), uFocus: 2e3, uRot: new THREE.Vector2(1, 0), uT: 30, uB: 30,
      uWB: 120, uHB: 900, uDC: 310, uZ0: 400, uZ1: 890, uWc: 110, uWk: 80, uWyg: 10, uOS: 170, uYt: 240, uGr: true, uCav: false, uGa: v(), uGb: v(), uNz: 639, uAz: 809, uSk: new THREE.Vector4(1, 1, 1, 1),
      tFront: null, tKraw: null, tPodst: null, tBokP: null, tCzolo: null, tBok: null, tGora: null, tTyl: null, tProsty: null, tLen: null, tPos: null, tKam: null, tArk: null, tDyw: null, tWn: null, tWz: null, uLi: LISCIE.li, uKu: LISCIE.kule, uJs: 1, uJl: new THREE.Vector2(), uBezEm: false,
      uJ: v(), uS: v(), uC: v(), uKon: 1, uPor: 1, uSmu: 1, uCut: 0, uJ2: v(), uS2: v(), uC2: v(), uK2: v(), uCut2: 0, uFr: 0, uLakKol: v(), uSkL: false, uSkK: v(), uGlS: .3, uGlF: .3, uTk: v(), uMet: v(), uPodl: v(), uSc: v(), uTlo: 0, uLewa: v(),
      uStyk: styk, uPrawo: prawo, uWglab: wglab, lP: t5(v), lU: t5(v), lV: t5(v), lN: t5(v), lE: t5(v), lA: t5(() => 1), lQ: t5(() => .2), uAmb: v(), uSl: v(), uSe: v(), uSq: 0, uNo: 0, uNh: 3, uNcz: false, uZw: 0, uPcb: 0, uTf: 0, uHdri: 0, tHdri: null, uHdriK: HDRI_K, uHdriObr: 0},
      {blending: THREE.CustomBlending, blendSrc: THREE.ConstantAlphaFactor, blendDst: THREE.OneMinusConstantAlphaFactor, blendEquation: THREE.AddEquation, transparent: true});
    this.mG = M(plan(0), {uJit: new THREE.Vector2(), uCamP: v(), uRP: v(), uUP: v(), uFP: v(), uDolP: new THREE.Vector2(), uGaP: 0, uRotP: new THREE.Vector2(1, 0)}); Object.assign(this.mG.uniforms, this.mT.uniforms);   // te same ustawienia sceny
    this.programy = [[this.mT, this.mG]]; this.M = M;    this.mH = M(pamiec, {t0: null, t1: null, t2: null, t3: null, g1: null, h0: null, h1: null, h2: null, uCap: 0, uKl: 0, uStart0: 0, uRusza: false, uJl: new THREE.Vector2()});
    this.mZ = M(zloz, {t0: null, t1: null, t2: null, g0: null, g1: null, g2: null, uStopa: 1});
    this.mA = M(wygladz, {tC: null, tH: null, g1: null, uCap: 0, uKl: 0, uStart0: 0});
    this.mF = M(filtr, {t0: null, t1: null, t2: null, t3: null, uK: 1, uSig: 1, uWl: 0, uPer: false});
    this.mW = M(wywolaj, {t0: null, t1: null, t2: null, t3: null, r0: null, r1: null, uPas: 0, uIsk: false, uStopa: 1});
    this.mP = M(pokaz, {tA: null, tA2: null, tB: null, uMix: 0, uMix2: 0, uCan: new THREE.Vector2()});
    // Direct3D (Chrome, Edge, Opera i Firefox na Windows): śledzenie w małych krokach zamiast jednego wielkiego programu. ?kroki=1 włącza je wszędzie, ?kroki=0 wyłącza.
    this.kr = null; if (q.get('kroki') !== '0' && (q.get('kroki') === '1' || /Direct3D|D3D11/i.test(this.kartaStala.karta)) && this.typ === THREE.FloatType && Math.min(maxDraw, maxAttach) >= 6 && maxJedn >= 16) {
      this.kr = new Kroki(r, q.get('dokladnie') === '1'); this.mT.kroki = this.mG.kroki = {wn: 0, zw: 0}; this.mG.plan = true; }
    this.uAdaptive = ADAPTACJA === 1 && q.get('adaptacja') !== '0' && pelna && !wymusPolowke && !androidBezpieczny && (!this.jestAndroid || q.get('adaptacja') === '1') ? 1 : 0;
    this.adaptBlad = ADAPTACJA === 1 && q.get('adaptacja') !== '0' && this.uAdaptive === 0 ? (wymusPolowke ? 'wyłączone w trybie 16-bit (?polowka=1)' : androidBezpieczny ? 'wyłączone domyślnie na Androidzie (ochrona pamięci GPU)' : 'brak EXT_color_buffer_float + EXT_float_blend (RGBA32F)') : null;
    this.mAp = M(adaptPrzed, {tAcc: null, tStat: null, uB: 0, uN: 0, uProg: PROG_ADAPT, uNmin: N_MIN, uOcen: false});
    this.mAj = M(adaptJas, {tAcc: null});
    this.mAz = M(adaptZnacz, {tPrev: null}, {colorWrite: false, stencilWrite: true, stencilFunc: THREE.AlwaysStencilFunc, stencilRef: 1, stencilFuncMask: 0xff, stencilWriteMask: 0xff, stencilFail: THREE.KeepStencilOp, stencilZFail: THREE.KeepStencilOp, stencilZPass: THREE.ReplaceStencilOp});
    const pomin0 = {stencilWrite: true, stencilFunc: THREE.EqualStencilFunc, stencilRef: 0, stencilFuncMask: 0xff, stencilWriteMask: 0, stencilFail: THREE.KeepStencilOp, stencilZFail: THREE.KeepStencilOp, stencilZPass: THREE.KeepStencilOp};
    this.mAs = M(adaptStat, {tAcc: null, tPrev: null, uN: 0, uW: 1}, {blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, transparent: true, ...pomin0});
    this.pomin0 = pomin0; this.ostatniaAdapt = null;
    this.zestawy = {still: this.zestaw(), foto: this.zestaw()};
    // Sprawdzenie kompletności buforów MRT (na części GPU Androida FloatType 4×RGBA32F albo R32F nie są kompletne).
    const sprawdzFbo = (z, klucze) => { for (const k of klucze) { r.setRenderTarget(z[k]); const st = gl.checkFramebufferStatus(gl.FRAMEBUFFER); if (st !== gl.FRAMEBUFFER_COMPLETE) { r.setRenderTarget(null); return [k, st]; } } r.setRenderTarget(null); return null; };
    if (this.typ === THREE.FloatType) {
      const failAcc = sprawdzFbo(this.zestawy.still, ['acc']);
      if (failAcc) {
        this.typBuforaBlad = `niepełny bufor ${failAcc[0]} FloatType (0x${failAcc[1].toString(16)}) → przełączono na HalfFloatType (16-bit)`;
        this.adaptBlad = this.adaptBlad ?? 'wyłączone po przełączeniu na HalfFloatType';
        this.typ = THREE.HalfFloatType; this.uAdaptive = 0; this.bufor = new Uint16Array(4); if (this.kr) { this.kr = null; delete this.mT.kroki; delete this.mG.kroki; }
        this.zestawy = {still: this.zestaw(), foto: this.zestaw()};
      }
    }
    if (this.uAdaptive === 1) {
      const failAd = sprawdzFbo(this.zestawy.still, ['stat', 'jas']);
      if (failAd) {
        this.adaptBlad = `niepełny bufor ${failAd[0]} (0x${failAd[1].toString(16)})`;
        this.uAdaptive = 0;
        this.zestawy = {still: this.zestaw(), foto: this.zestaw()};
      }
    }
    const failMin = sprawdzFbo(this.zestawy.still, ['acc', 'a', 'b', 'ldr']);
    if (failMin) throw new Error(`Niepełny bufor obrazu ${failMin[0]} (${this.typ === THREE.FloatType ? 'FloatType' : 'HalfFloatType'}, status 0x${failMin[1].toString(16)}).`);
    this.w1 = this.warstwa(); this.w2 = this.warstwa(); this.nr = 0; this.poziom = 3; this.arkusze = {}; this.maskPoz = 0; this.maskJest = true; this.maskAlfa = 1; this.kamienie = {};
    this.koszt = 40;                    // ms na milion próbek, mierzone na bieżąco
    this.zas = 0; this.le = this.pr = this.go = 0; this.widok = {obrot: 0, wys: KADR.wys, odl: KADR.odl, cel: V(...KADR.cel)};
    this.n = 0; this.maks = 320; this.tryb = 'ruch'; this.mix = 0;
    // regulator klatek ruchu (tempo): sufit to najwyższy dozwolony poziom, pomin = ile najbliższych pomiarów pominąć
    this.sufit = POZIOMY.length - 1; this.pomin = 5; this.wolne = 0; this.spokojP = this.spokojS = 0; this.kara = 0; this.podniesiony = -1e9; this.dziennik = [];
    // znaczniki synchronizacji WebGL2: pomiar pracy karty graficznej w ruchu bez blokowania (fallback: odczyt piksela co 4 klatki)
    this.gl = gl; this.fence = typeof gl.fenceSync === 'function'; this.znaczniki = [];
    // martwy: kontekst przepadł, silnik nie dotknie już karty; porcja: znacznik porcji zdjęcia w toku; proba: znacznik próby po przerwie; nowe: gotowy obraz czeka na pokazanie;
    // odlozone: zmiana ustawień czeka na wynik próby; glodna: klatka przyszła przed powrotem znacznika;
    // naZmiane, naWolna i naZajeta podpina app.js (budzenie pętli, następna porcja bez czekania na klatkę ekranu, informacja o niereagującej karcie)
    this.martwy = false; this.porcja = this.proba = null; this.nowe = this.odlozone = this.zajeta = this.glodna = this.fenceDziala = false; this.czeka = this.kompiluje = this.nrPrzerwy = this.tPil = 0; this.przerwy = []; this.naZmiane = this.naWolna = this.naZajeta = null;
    // probne: warianty programu, które się kompilują albo czekają na pierwszy powrót znacznika; gdy kontekst ginie w tym czasie, winny jest wariant.
    // naProbe(wariant, trwa) i naZly(wariant) podpina app.js, które pamięta to między odświeżeniami.
    // naDobry(wariant): karta narysowała nim obraz. kolejka: obietnica końca trwającej kompilacji ciężkiego wariantu, następny czeka na nią. czasyKomp: do raportu.
    this.probne = new Set(); this.sprawdzone = new Set([0]); this.naProbe = this.naZly = this.naDobry = this.kolejka = null; this.czasyKomp = [];
    this.wToku = null; this.gotowyOd = {}; this.pobrane = {od: 0, mam: 0, razem: 0, gotowe: false};   // do paska postępu: wariant w trakcie kompilacji, kiedy który był gotowy, pobrane bajty pokoju
    this.zacznijProbe();   // jeszcze przed kompilacją: jeśli ten znacznik wróci, znaczniki na tym urządzeniu działają i odczyt piksela nie będzie potrzebny
    this.tik = 0; this.okres = 1000 / 60; this.fpsRuch = 0;
    // profil rozdzielczości: ekrany DPR >= 2 startują od 1,5 Mpx; 2,6 Mpx po zmierzeniu szybkiego urządzenia (osobno dla każdego wnętrza) albo w trybie wysokiej jakości
    this.jakosc = 'auto'; this.szybkie = {}; this.czas32 = null;
    // wycinki: mała zmiana (kolor terminali, nóżek, maskownicy, forniru) przelicza tylko prostokąty zmienionych części gotowego zdjęcia
    this.wycinkiWl = WYCINKI === 1 && q.get('wycinki') !== '0'; this.wycinek = null; this.ostatniWycinek = null;
    // drugi bufor: zadanie domknięcia (null = brak), opis ostatniego domknięcia i powód wyłączenia na urządzeniu (karta ?diag=1)
    this.domkWl = DOMKNIECIE === 1 && q.get('domkniecie') !== '0' && (!this.jestAndroid || q.get('domkniecie') === '1'); this.domk = null; this.ostatnieDomk = null; this.domkBlad = null; this.przenik = null; this.odstepZmian = 1e9;
    this.hdriWl = q.has('hdri') ? q.get('hdri') === '1' : HDRI === 1; this.hdriBlad = null;
    if (this.hdriWl) this.hdri(1).catch(e => { this.hdriBlad = String(e); console.error(e); });
  }
  // karta urządzenia do ?diag=1 i ekranu błędu (po webglcontextlost wraca do wartości zapamiętanych przy starcie)
  kartaUrzadzenia() {
    const gl = this.gl, utracony = gl.isContextLost(), lost = this.martwy || utracony, ks = this.kartaStala ?? {};
    const safe = (fn, fb) => { if (lost) return fb ?? 'utracony kontekst'; try { return fn(); } catch (e) { return fb ?? `błąd: ${e?.message ?? e}`; } };
    return {karta: ks.karta ?? safe(() => gl.getParameter(gl.RENDERER)), producent: ks.producent ?? safe(() => gl.getParameter(gl.VENDOR)), webgl: ks.webgl ?? safe(() => gl.getParameter(gl.VERSION)),
      isWebGL2: ks.isWebGL2 ?? !!this.r.capabilities.isWebGL2, contextLost: utracony, glErr: safe(() => gl.getError(), utracony ? 'utracony kontekst' : 'nie sprawdzano'),
      extFloat: ks.extFloat ?? safe(() => !!gl.getExtension('EXT_color_buffer_float')), extFloatBlend: ks.extFloatBlend ?? safe(() => !!gl.getExtension('EXT_float_blend')), extHalf: ks.extHalf ?? safe(() => !!gl.getExtension('EXT_color_buffer_half_float')),
      typBufora: this.typ === THREE.FloatType ? 'FloatType' : 'HalfFloatType', typBuforaBlad: this.typBuforaBlad, adaptacja: this.uAdaptive, hdri: this.mT.uniforms.uHdri.value, hdriBlad: this.hdriBlad, shaderBlad: this.shaderBlad,
      maxTex: ks.maxTex ?? safe(() => gl.getParameter(gl.MAX_TEXTURE_SIZE)), maxJedn: ks.maxJedn ?? safe(() => gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS)),
      maxDrawBuffers: ks.maxDrawBuffers ?? safe(() => gl.getParameter(gl.MAX_DRAW_BUFFERS)), maxColorAttachments: ks.maxColorAttachments ?? safe(() => gl.getParameter(gl.MAX_COLOR_ATTACHMENTS)),
      maxFragUniforms: ks.maxFragUniforms ?? safe(() => gl.getParameter(gl.MAX_FRAGMENT_UNIFORM_VECTORS)), maxVertUniforms: ks.maxVertUniforms ?? safe(() => gl.getParameter(gl.MAX_VERTEX_UNIFORM_VECTORS))};
  }
  // przy uAdaptive acc dostaje bufor szablonu (three.js zakłada go tylko razem z głębią: DEPTH24_STENCIL8), a zestaw 5. bufor stat (RGBA32F, też z szablonem — RG32F+blend gubi kontekst w Safari/WebKit)
  // i jednokanałowy jas (R32F: jasność średniej sprzed przebiegu); bez uAdaptive nic z tego nie powstaje
  zestaw() {
    const f = (count, type, szablon = false, format = THREE.RGBAFormat) => new THREE.WebGLRenderTarget(4, 4, {count, type, format, depthBuffer: szablon, stencilBuffer: szablon, generateMipmaps: false, minFilter: type === THREE.UnsignedByteType ? THREE.LinearFilter : THREE.NearestFilter, magFilter: type === THREE.UnsignedByteType ? THREE.LinearFilter : THREE.NearestFilter});
    const ad = this.uAdaptive === 1;
    return {acc: f(4, this.typ, ad), a: f(2, THREE.HalfFloatType), b: f(2, THREE.HalfFloatType), ldr: f(1, THREE.UnsignedByteType), w: 0, h: 0,
      ...(ad ? {stat: f(1, THREE.FloatType, true, THREE.RGBAFormat), jas: f(1, THREE.FloatType, false, THREE.RedFormat)} : {})};
  }
  // warstwa klatki ruchu: plan obrazu, światło w mniejszej rozdzielczości, pamięć światła i wygładzony obraz
  warstwa() {
    const f = (count, type = THREE.HalfFloatType, filtr = THREE.NearestFilter) => new THREE.WebGLRenderTarget(4, 4, {count, type, depthBuffer: false, generateMipmaps: false, minFilter: filtr, magFilter: filtr});
    return {g: f(3), acc: f(4, this.typ), h: [f(4, this.typ), f(4, this.typ)], a: f(2), b: f(2), c: f(1), t: [f(1, THREE.HalfFloatType, THREE.LinearFilter), f(1, THREE.HalfFloatType, THREE.LinearFilter)], ost: -99, prev: null};
  }
  ustawRozmiar(z, w, h, bezAdapt = false) {
    if (z.w !== w || z.h !== h || (bezAdapt ? z.adaptRoz : z.adaptRoz === false)) {
      z.w = w; z.h = h; z.adaptRoz = !bezAdapt;
      for (const k of ['acc', 'a', 'b', 'ldr']) z[k]?.setSize(w, h);
      for (const k of ['stat', 'jas']) z[k]?.setSize(bezAdapt ? 4 : w, bezAdapt ? 4 : h);
    }
  }
  // Pliki pobiera już skrypt ekranu startowego (window.start.pliki), a programy karty graficznej przygotowują się równocześnie z pobieraniem.
  async wczytaj(czekajNaProsty) {
    const L = {tFront: 'front', tKraw: 'krawedz', tPodst: 'podstawa', tBokP: 'bokpodst', tCzolo: 'czolo', tBok: 'bok', tGora: 'gora', tTyl: 'tyl', tLen: 'len', tPos: 'posadzka'}, U = this.mT.uniforms;
    this.obrazy = {}; const pusta = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); pusta.needsUpdate = true; U.tKam.value = U.tArk.value = U.tProsty.value = pusta;
    const wpisyT = Object.entries(L); let texMam = 0;
    const jeden = async (u, f, liczyc = false) => { const t = await this.tekstura(f); U[u].value = t; this.obrazy[f] = t.image; if (liczyc && gotP >= ileP) window.start?.etap?.(`Przygotowuję materiały (${++texMam}/${wpisyT.length})…`, .05 * (texMam / wpisyT.length)); };
    const listaProg = [[this.mT, 'trace(0)'], [this.mG, 'plan(0)'], [this.mH, 'pamiec'], [this.mF, 'filtr'], [this.mZ, 'zloz'], [this.mA, 'wygladz'], [this.mW, 'wywolaj'], [this.mP, 'pokaz'], ...(this.uAdaptive ? [[this.mAp, 'adaptPrzed'], [this.mAj, 'adaptJas'], [this.mAz, 'adaptZnacz'], [this.mAs, 'adaptStat']] : [])];
    let gotP = 0;
    // małe kroki: zamiast trace(0) i plan(0) kilkanaście drobnych programów, każdy od razu raz użyty
    const drobne = this.kr ? czesci(0) : []; if (this.kr) listaProg.splice(0, 2); const ileP = listaProg.length + drobne.length, mam = () => window.start?.shader?.(++gotP, ileP); window.start?.shader?.(0, ileP);
    const wszystkie = Promise.all(drobne.map(n => this.czesc(n).then(mam))); wszystkie.catch(() => {}); if (this.oszczedny) await wszystkie;
    // Na Androidzie i Operze najpierw kompilujemy shadery po kolei przy pustym VRAM (z chwilą oddechu dla watchdoga GPU), a dopiero potem wgrywamy tekstury.
    if (this.oszczedny) {
      const pauza = this.jestAndroid ? 0 : 20;
      for (const [m, naz] of listaProg) { await this.program(m, naz); mam(); await new Promise(r => setTimeout(r, pauza)); }
      for (const x of wpisyT) await jeden(...x, true);
      this.prosty = jeden('tProsty', 'prosty').then(() => { if (this.s) { this.klucz = null; this.zestawy.still.grupy = null; this.ustaw(this.chce); } });
      this.prosty.catch(() => {}); if (czekajNaProsty) await this.prosty;
      return;
    }
    const programy = Promise.all([wszystkie, ...listaProg.map(([m, naz]) => this.program(m, naz).then(mam))]);
    this.prosty = jeden('tProsty', 'prosty').then(() => { if (this.s) { this.klucz = null; this.zestawy.still.grupy = null; this.ustaw(this.chce); } });   // nowa tekstura: zdjęcie liczy się całe   // słoje proste są potrzebne tylko w części fornirów i wnętrz, więc zwykle dochodzą później
    this.prosty.catch(() => {}); await Promise.all([programy, ...wpisyT.map(x => jeden(...x, true)), czekajNaProsty && this.prosty]);
  }
  // limitMs = 0: bez limitu. Kompilacji nie da się przerwać, więc rezygnacja z czekania niczego nie zwalnia, a następny program tylko dokłada karcie pracy.
  program(m, nazwa = 'shader', limitMs = /OPR\//i.test(globalThis.navigator?.userAgent ?? '') ? 120000 : 60000) {
    const t0 = performance.now(), wpis = {nazwa, s: null, od: t0}; this.czasyKomp.push(wpis);
    return this.kompiluj(m, nazwa, limitMs).then(() => { wpis.s = (performance.now() - t0) / 1000; this.naCzas?.(nazwa, wpis.s); }, e => { wpis.zle = true; wpis.s = (performance.now() - t0) / 1000; throw e; });
  }
  // jeden mały program kroków: kompilacja i pierwsze użycie, oba czasy w raporcie
  czesc(n) {
    return this.kr.przygotuj(n, naz => { const t0 = performance.now(), wpis = {nazwa: naz, s: null, od: t0}; this.czasyKomp.push(wpis); this.kompiluje++;
      return (uz, blad) => { this.kompiluje--; wpis.s = (performance.now() - t0) / 1000; wpis.uz = uz; if (blad) { wpis.zle = true; this.shaderBlad = String(blad.message ?? blad); } }; });
  }
  opisKompilacji() { return this.czasyKomp.filter(w => w.s == null || w.zle || w.s >= .1).map(w => `${w.nazwa} ${w.s == null ? 'trwa' : w.s.toFixed(1).replace('.', ',') + ' s'}${w.uz >= .1 ? ` (użycie ${w.uz.toFixed(1).replace('.', ',')} s)` : ''}${w.zle ? ' (błąd)' : ''}`).join(', ') || '—'; }
  kompiluj(m, nazwa, limitMs) {
    if (this.gl.isContextLost()) return Promise.reject(new Error(`Utracono kontekst WebGL przed kompilacją (${nazwa}).`));
    const sprawdzProgram = () => {
      if (this.gl.isContextLost()) { this.shaderBlad = `utracony kontekst WebGL podczas kompilacji (${nazwa})`; throw new Error(this.shaderBlad); }
      const zly = (this.r.info.programs ?? []).find(pr => pr?.diagnostics && pr.diagnostics.runnable === false);
      if (zly) {
        const log = [zly.diagnostics.programLog, zly.diagnostics.fragmentShader?.log, zly.diagnostics.vertexShader?.log].filter(Boolean).join(' | ').slice(0, 600);
        this.shaderBlad = `Błąd kompilacji ${nazwa}: ${log || 'program nie może się uruchomić'}`;
        throw new Error(this.shaderBlad);
      }
    };
    const siatka = new THREE.Mesh(this.plat.geometry, m), sc = new THREE.Scene(); siatka.frustumCulled = false; sc.add(siatka);
    // W Safari/WebKit compileAsync bez scheduler.yield() potrafi zawisnąć > 2,5 s na rAF; na WebKit i dla małych shaderów kompilujemy wprost.
    const maly = (m.fragmentShader?.length ?? 0) < 8000;
    if (maly) { this.r.compile(sc, this.orto); sprawdzProgram(); return Promise.resolve(); }
    if (this.wprost) return new Promise((ok, zle) => setTimeout(() => { try { this.r.compile(sc, this.orto); sprawdzProgram(); ok(); } catch (e) { zle(e); } }, 0));
    let tm = 0; this.kompiluje++;   // w trakcie kompilacji karta może długo nie odpowiadać i nie jest to awaria
    return Promise.race([
      this.r.compileAsync(sc, this.orto).then(() => { clearTimeout(tm); sprawdzProgram(); }),
      new Promise((_, zle) => {
        if (limitMs) tm = setTimeout(() => {
          this.shaderBlad = this.gl.isContextLost()
            ? `utracony kontekst WebGL podczas compileAsync (${nazwa})`
            : `przekroczono czas kompilacji (${nazwa}) >${Math.round(limitMs / 1000)} s — sprawdź akcelerację sprzętową albo użyj ?adaptacja=0`;
          zle(new Error(this.shaderBlad));
        }, limitMs);
      })
    ]).finally(() => { clearTimeout(tm); this.kompiluje--; });
  }
  // Kroki potrzebne, żeby pokazać wariant idx, w kolejności: {k, idx, stan: 0 czeka, 1 trwa, 2 gotowe, od, s, mam, razem}. Czyta je pasek postępu w app.js.
  // Przeglądarka nie podaje, ile kompilacji już za nią, więc prawdziwy postęp w trakcie kroku mają tylko pobierane pliki.
  kroki(idx) {
    const L = [], prog = j => { for (const k of ['trace', 'plan']) { let w = null; for (const x of this.czasyKomp) if (x.nazwa === `${k}(${j % 3},${j > 2 ? 1 : 0})`) w = x; if (w?.zle) w = null; L.push({k, idx: j, stan: this.programy[j] || w?.s != null ? 2 : w ? 1 : 0, od: w?.od ?? 0, s: w?.s ?? 0}); } };
    // małe kroki: tu postęp jest prawdziwy, bo widać, ile części już gotowych
    const drobne = j => { const N = czesci(j).filter(n => !czesci(0).includes(n) && !(j > 3 && this.programy[j - 3] && czesci(j - 3).includes(n))), L1 = this.czasyKomp.filter(w => N.includes(w.nazwa) && !w.zle); L.push({k: 'czesci', idx: j, stan: this.programy[j] ? 2 : L1.length ? 1 : 0, od: L1[0]?.od ?? 0, s: 0, mam: this.kr.gotowe(N), razem: N.length}); };
    if (idx % 3 === 1) { const p = this.pobrane; L.push({k: 'pliki', idx: 1, stan: this.programy[1] || p.gotowe ? 2 : p.od ? 1 : 0, od: p.od, s: 0, mam: p.mam, razem: p.razem}); (this.kr ? drobne : prog)(1); } if (idx !== 1) (this.kr ? drobne : prog)(idx);
    L.push({k: 'obraz', idx, stan: this.sprawdzone.has(idx) ? 2 : this.programy[idx] ? 1 : 0, od: this.gotowyOd[idx] ?? 0, s: 0}); return L;
  }
  // wariant programu dla (wn: 0=studio, 1=odsłuch, 2=salon; zw: 0=ukryta, 1=odsłonięta zwrotnica w podstawie) — ładowany leniwie przy pierwszym wyborze.
  // Naraz przygotowuje się tylko jeden ciężki wariant, bez limitu czasu; w tym czasie działa dotychczasowy widok. Wariant, który doczekał swojej kolejki, a klient
  // wybrał już coś innego, rezygnuje (błąd z polem pominiety). Wcześniej po 120 s ruszał następny program, choć poprzedni wciąż się kompilował, i Opera traciła kontekst.
  async wariantProg(wn, zw) {
    const idx = wn + zw * 3;
    if (this.programy[idx]) return this.programy[idx];
    this.wProg ??= {};
    return this.wProg[idx] ??= (async () => {
      const przed = this.kr ? null : this.kolejka; let koniec;   // małe programy mają własny limit czterech naraz
      const moja = this.kolejka = new Promise(r => { koniec = r; });
      try {
      if (przed) { await przed; if (!this.chciany(idx)) throw Object.assign(new Error('Wariant już niepotrzebny.'), {pominiety: true}); }
      this.zacznijWariant(idx); if (!this.kr) this.wToku = idx; if (this.wprost) await new Promise(r => setTimeout(r, 120));   // Safari kompiluje w wątku strony, więc pasek postępu musi się narysować wcześniej
      const [a, b] = this.programy[0];
      if (this.kr) {
        const t0 = performance.now(), wspolna = {kroki: {wn, zw}, blendAlpha: 1, stencilWrite: false}; await Promise.all(czesci(idx).map(n => this.czesc(n))); this.naCzas?.(`czesci(${wn},${zw})`, (performance.now() - t0) / 1000);
        this.programy[idx] = [{...wspolna, uniforms: a.uniforms}, {...wspolna, uniforms: b.uniforms, plan: true}]; this.gotowyOd[idx] = performance.now(); this.pomin = Math.max(this.pomin, 5); return this.programy[idx];
      }
      const T = this.M(trace(wn, zw, this.lekki), {}, {blending: a.blending, blendSrc: a.blendSrc, blendDst: a.blendDst, blendEquation: a.blendEquation, transparent: true});
      const G = this.M(plan(wn, zw), {});
      T.uniforms = a.uniforms; G.uniforms = b.uniforms;
      // Zawsze kompilujemy trace i plan po kolei z krótką pauzą — zmniejsza szczyt CPU/RAM i ryzyko zawieszenia FXC/D3D11 (Windows Chrome/Opera) i Mali (Android)
      await this.program(T, `trace(${wn},${zw})`, 0);
      await new Promise(r => setTimeout(r, this.wprost ? 120 : 20));
      await this.program(G, `plan(${wn},${zw})`, 0);
      this.programy[idx] = [T, G]; this.gotowyOd[idx] = performance.now(); this.pomin = Math.max(this.pomin, 5);
      return this.programy[idx];
      } finally { if (this.wToku === idx) this.wToku = null; if (this.kolejka === moja) this.kolejka = null; koniec(); }
    })().catch(e => { delete this.wProg[idx]; if (!e?.pominiety && !this.gl.isContextLost()) { this.skonczWariant(idx); this.naZly?.(idx); } throw e; });   // przy utracie kontekstu wariant zostaje w probne, odczyta go app.js
  }
  // czy obecny wybór klienta potrzebuje tego wariantu; pokój ze zwrotnicą (4) powstaje po samym pokoju (1)
  chciany(idx) { const s = this.chce; if (!s) return true; const p = PLAN[s.tlo], i = (p.wn ? 1 : p.tlo === 2 ? 2 : 0) + (s.zwrotnica === 'podstawa' ? 3 : 0); return idx === i || idx === 1 && i === 4; }
  zacznijWariant(idx) { if (this.sprawdzone.has(idx) || this.probne.has(idx)) return; this.probne.add(idx); this.naProbe?.(idx, true); }
  skonczWariant(idx) { if (this.probne.delete(idx)) this.naProbe?.(idx, false); }
  // karta skończyła pracę programu m, więc wariant działa
  zaliczWariant(m) { for (const idx of this.probne) if (this.programy[idx]?.[0] === m) { this.sprawdzone.add(idx); this.skonczWariant(idx); this.naDobry?.(idx); } }
  // pokój odsłuchowy wczytuje się dopiero po wybraniu: własne tekstury i własny program
  async wnetrze() {
    return this.wWnetrze ??= (async () => {
      const P = this.pobrane = {od: performance.now(), mam: 0, razem: 2466491, gotowe: false}, u = this.mT.uniforms; await Promise.all([['tDyw', 'pokoj/dywan'], ['tWn', 'pokoj/rzeczy'], ['tWz', 'pokoj/wzor']].map(async ([k, f]) => { const t = await this.tekstura(f, n => { P.mam += n; }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; u[k].value = t; })); P.gotowe = true;
      await this.wariantProg(1, 0);
    })().catch(e => { this.wWnetrze = null; throw e; });
  }
  ustaw(s) {                            // stan konfiguratora -> materiały
    s.fornirF ??= s.fornir; this.chce = s; const u = this.mT.uniforms, gotF = f => !f.ark || !!this.arkusze[f.ark], pC = PLAN[s.tlo], wnC = pC.wn ? 1 : pC.tlo === 2 ? 2 : 0, zwC = s.zwrotnica === 'podstawa' ? 1 : 0, idxC = wnC + zwC * 3;
    const brak = [!gotF(s.fornir) && this.arkusz(s.fornir.ark), s.front === 'fornir' && !gotF(s.fornirF) && this.arkusz(s.fornirF.ark), s.front === 'kamien' && s.kamien && !this.kamienie[s.kamien]?.image && this.kamien(s.kamien), wnC === 1 && !this.programy[1] && this.wnetrze(), (wnC !== 1 || this.programy[1]) && !this.programy[idxC] && this.wariantProg(wnC, zwC)].filter(Boolean);
    const pelny = s; if (brak.length) { Promise.all(brak).then(() => { if (this.chce === pelny) this.ustaw(pelny); }, e => { if (!e?.pominiety) console.error(e); }); if (this.s) s = {...s, tlo: wnC && !this.programy[idxC] && !this.programy[wnC] ? this.s.tlo : s.tlo, zwrotnica: !this.programy[idxC] && !this.programy[zwC * 3] ? this.s.zwrotnica : s.zwrotnica, fornir: gotF(s.fornir) ? s.fornir : this.s.fornir, fornirF: gotF(s.fornirF) ? s.fornirF : this.s.fornirF, ...(s.front === 'kamien' && !this.kamienie[s.kamien]?.image ? {front: this.s.front, kamien: this.s.kamien, polyskF: this.s.polyskF} : {})}; }
    if (s.front === 'kamien' && this.kamienie[s.kamien]?.image) u.tKam.value = this.kamienie[s.kamien]; if (s.fornir.ark && this.arkusze[s.fornir.ark]?.image) u.tArk.value = this.arkusze[s.fornir.ark];
    if (s.front === 'fornir' && s.fornirF.ark && this.arkusze[s.fornirF.ark]?.image) u.tKam.value = this.arkusze[s.fornirF.ark];
    const grupy = grupyZmian(s), klucz = Object.values(grupy).join('|'); this.grupy = grupy;
    if (klucz !== this.klucz) { const t = performance.now(); this.odstepZmian = t - (this.tZmiany ?? -1e9); this.tZmiany = t; this.klucz = klucz; this.zmiana = true; }   // klucz zmian = złożenie kluczy grup
    const nz = NOZKI[s.nozki] ?? 0, nh = nz ? s.wysNozek : 3; u.uNo.value = nz; u.uNh.value = nh; u.uNcz.value = s.nozkiKolor === 'czarne'; u.uZw.value = s.zwrotnica === 'podstawa' ? 1 : 0; u.uPcb.value = {mleczna: 0, czarna: 1, zielona: 2}[s.plytkaZw] ?? 0; u.uTf.value = {len: 0, plecionka: 1, jodelka: 2, koszyk: 3, melanz: 4}[s.fakturaMaski] ?? 0; styk.z = -nh - (PLAN[s.tlo].wn && nz ? 3 : 0);   // podłoga obniża się o wysokość nóżek
    const f = s.fornir, p = PLAN[s.tlo], wnC2 = p.wn ? 1 : p.tlo === 2 ? 2 : 0, zwA = s.zwrotnica === 'podstawa' ? 1 : 0;
    const para = this.programy[wnC2 + zwA * 3] ?? this.programy[wnC2] ?? this.programy[zwA * 3] ?? this.programy[0];
    const wnA = this.programy[wnC2 + zwA * 3] || this.programy[wnC2] ? wnC2 : 0;
    [this.mT, this.mG] = para; const iA = this.programy.indexOf(para); this.zacznijWariant(iA); for (const i of this.probne) if (i !== iA && this.programy[i]) this.skonczWariant(i); moc = p.tlo === 2 && wnA === 2 ? .25 : 1;
    if (this.mT !== this.mTbyl || s.tlo !== this.tloByl) { this.mTbyl = this.mT; this.tloByl = s.tlo; this.pomin = Math.max(this.pomin, 5); if (zwA || wnA === 1) this.koszt = Math.max(this.koszt || 40, wnA === 1 ? 150 : 120); }   // wyższy koszt startowy dla zwrotnicy i pokoju odsłuchowego chroni przed watchdogiem GPU w pierwszym przebiegu
    const b = f.wzorzec ? vS : wS; u.uJ.value = b(f.jasny); u.uS.value = b(f.sredni); u.uC.value = b(f.ciemny);
    u.uKon.value = f.kontrast; u.uPor.value = f.pory ?? 1; u.uSmu.value = f.smugi ?? 1; u.uCut.value = f.ark ? 2 : f.prosty ? 1 : 0;
    { const g = s.fornirF, c = g.wzorzec ? vS : wS; u.uJ2.value = c(g.jasny); u.uS2.value = c(g.sredni); u.uC2.value = c(g.ciemny); u.uK2.value = V(g.kontrast, g.pory ?? 1, g.smugi ?? 1); u.uCut2.value = g.ark ? 2 : g.prosty ? 1 : 0; }
    u.uFr.value = {fornir: 0, lakier: 1, kamien: 2}[s.front];
    const lak = h => h === '#000000' ? V(.004, .0041, .0045) : wL(h);
    if (s.front === 'lakier') u.uLakKol.value = lak(s.lakier);
    u.uSkL.value = s.skrzynia === 'lakier'; if (s.skrzynia === 'lakier') u.uSkK.value = lak(s.lakierS);
    const G = this.bryla = bryla(s); this.s = s;
    u.uWB.value = s.szerokosc / 2; u.uHB.value = s.wysokosc; u.uDC.value = G.dc; u.uZ0.value = G.z0; u.uZ1.value = G.z1; u.uWc.value = G.wc; u.uWk.value = G.wk; u.uWyg.value = s.wygiecie;
    u.uOS.value = s.glebokosc / 2; u.uYt.value = G.yt; u.uNz.value = G.zNs; u.uAz.value = G.zAmt;
    u.uSk.value.set(Math.max(1, s.szerokosc / 240, s.wysokosc / 900), Math.max(1, G.dc / 310, s.wysSkrzyni / 490), Math.max(1, s.szerokosc / 240, G.dc / 310), Math.max(1, G.wk / 80, s.wysSkrzyni / 490));
    this.maskownica();
    u.uGlS.value = s.polyskS / 100; u.uGlF.value = s.polyskF / 100; u.uT.value = s.gruboscF; u.uB.value = s.gruboscP;
    u.uTk.value = wS(s.tkanina); u.uMet.value = {zloty: V(.82, .65, .40), srebrny: V(.72, .69, .65), czarny: V(.045, .045, .048)}[s.metal];
    u.uPodl.value = vL(p.podl); u.uSc.value = vL(p.sc); u.uTlo.value = p.tlo; this.lewa = p.tlo ? 0 : .7; u.uMaxB.value = p.odbic ?? (p.tlo === 2 ? 5 : 4);
    u.uAmb.value = V(...p.amb[1]).multiplyScalar(p.amb[0]);
    const L = lampy(p, s.swiatlo), q = L.map(l => l.moc ? Math.max(l.moc, 4) : 0); if (p.tlo === 2) q[1] = 30;
    const sl = p.slonce ? .34 : 0, sum = q.reduce((a, b) => a + b) / (1 - sl);
    const ust = (k, g) => { u[k].value = L.map(g); };
    ust('lP', l => l.poz); ust('lU', l => l.u); ust('lV', l => l.v); ust('lN', l => l.n); ust('lE', l => l.e); ust('lA', l => l.pole); u.lQ.value = q.map(x => x / sum);
    u.uSq.value = sl; if (sl) { u.uSl.value = L[0].n.clone().negate(); u.uSe.value = V(...(p.slonceK ?? [1, .94, .85])).multiplyScalar(p.slonce * s.swiatlo.moc / 100); }
    this.ruszono();
  }
  // maskownica: poz 0 = założona, rośnie wraz z oddalaniem (mm)
  maskownica() {
    const u = this.mT.uniforms, G = this.bryla, [x0, z0, x1, z1] = G.maska, y = this.maskPoz;
    u.uGr.value = this.maskJest; u.uGa.value.set(x0, -12.5 - y, z0); u.uGb.value.set(x1, -2.5 - y, z1); u.uCav.value = !this.maskJest || y > .5;
  }
  // K12: włącza (1) albo wyłącza (0) mapę HDRI w odbiciach S; plik pobiera się przy pierwszym włączeniu. Zmiana liczy zdjęcie od nowa.
  async hdri(wl) {
    const u = this.mT.uniforms;
    if (wl) {
      this.wHdri ??= (async () => {
        const o = await fetch('tex/hdri/brown_photostudio_02.f16'); if (!o.ok) throw new Error(`HDRI: ${o.status}`);
        const t = new THREE.DataTexture(new Uint16Array(await o.arrayBuffer()), 512, 256, THREE.RGBAFormat, THREE.HalfFloatType);   // RGBA16F filtruje się liniowo w każdym WebGL2
        t.colorSpace = THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return t;
      })().catch(e => { this.wHdri = null; throw e; });
      u.tHdri.value = await this.wHdri;
    }
    const v = wl ? 1 : 0; if (u.uHdri.value === v) return; u.uHdri.value = v;
    if (this.s) { this.klucz = null; this.zestawy.still.grupy = null; this.ustaw(this.chce); }
  }
  async kamien(k) { this.kamienie[k] ??= this.tekstura(`kamien/${k}`); try { this.kamienie[k] = await this.kamienie[k]; } catch (e) { delete this.kamienie[k]; throw e; } }   // wczytują się dopiero, gdy są potrzebne
  async arkusz(k) { const c = this.wCzytaniu ??= {}; c[k] ??= this.tekstura(`ark/${k}`); try { this.arkusze[k] = await c[k]; } catch (e) { delete c[k]; throw e; } }
  // plik po kawałku, żeby pasek postępu pokazywał prawdziwe bajty
  async bajty(o, licz) { if (!licz || !o.body?.getReader) return o.blob(); const r = o.body.getReader(), cz = []; for (;;) { const {done, value} = await r.read(); if (done) return new Blob(cz, {type: 'image/jpeg'}); cz.push(value); licz(value.length); } }
  async tekstura(f, licz) {
    let url = `tex/${f}.jpg`;
    try { let b = await window.start?.pliki[f]?.catch(() => null); if (!b) { const o = await fetch(url); if (o.ok) b = await this.bajty(o, licz); } if (b) url = URL.createObjectURL(b); } catch {}   // blob: nie wymaga zgody CORS w ramce
    const t = await new THREE.TextureLoader().loadAsync(url); if (url.startsWith('blob:')) URL.revokeObjectURL(url);
    t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = f === 'posadzka' ? THREE.RepeatWrapping : THREE.MirroredRepeatWrapping;
    t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 1; return t;
  }
  rozmiar(w, h, dpr, dol = 0) {     // dol: wysokość paska zasłaniającego dół kadru
    if (this.martwy) return;
    this.zas = dol / h; this.wym = [w, h, dpr]; if (this.poDlugiej()) this.limitTeraz = null; else this.przelicz(); this.ruszono();   // po długiej przerwie bufory zmienia dopiero klatka ruchu, już po próbie karty
  }
  // limit pikseli bufora: 2,6 Mpx, na ekranach DPR >= 2 najpierw 1,5 Mpx, na Androidzie 0,55 Mpx (lub 0,40 Mpx przy RAM <= 4 GB)
  limit() {
    if (this.jakosc === 'wysoka') return 2.6e6;
    if (this.jestAndroid) { const ram = globalThis.navigator?.deviceMemory; return ram && ram <= 4 ? 0.40e6 : 0.55e6; }
    return !this.wym || this.wym[2] < 2 || this.szybkie[this.s?.tlo] ? 2.6e6 : 1.5e6;
  }
  przelicz() {
    const [w, h, dpr] = this.wym, d = Math.min(dpr, 2), lim = this.limit(), m = d * Math.min(1, Math.sqrt(lim / (w * h * d * d)));
    this.limitTeraz = lim; this.W = Math.max(8, Math.round(w * m)); this.H = Math.max(8, Math.round(h * m));
    this.r.setSize(this.W, this.H, false); this.mP.uniforms.uCan.value.set(this.W, this.H); this.pomin = Math.max(this.pomin, 5);
    this.zestawy.still.prev = null;    // gotowe zdjęcie ma inny rozmiar, więc ruch nie zaczyna od niego
  }
  // po pierwszych 32 próbkach w danym wnętrzu: czy 320 próbek przy 2,6 Mpx zmieści się w 8 s
  ocenProfil(ms, px) {
    if (!this.wym || this.wym[2] < 2 || this.jakosc !== 'auto' || this.s.tlo in this.szybkie) return;
    this.szybkie[this.s.tlo] = ms * this.maks / 32 * 2.6e6 / px <= 8000;
  }
  ruszono() {   // zeZdjecia: ruch zaczyna od gotowego światła
    if (this.martwy) return;
    this.naZmiane?.();   // budzi pętlę w app.js
    if (this.tryb === 'zdjecie' && this.poDlugiej()) { this.odlozone = true; return; }   // po długiej przerwie planowanie czeka na próbę karty, bo mapaId() odczytuje piksele
    // sama zmiana koloru części przy tym samym kadrze: zdjęcie zostaje, liczą się wycinki; zmiana bryły lub sceny: zdjęcie zostaje, nowe liczy się w drugim buforze
    if (this.tryb === 'zdjecie' && (this.wycinkiWl && this.planujWycinki() || this.planujDomkniecie())) return;
    this.doRuchu();
  }
  // obrót, zbliżenie, nowy rozmiar albo zmiana nie do policzenia w tle: od razu płynny tryb ruchu, trwające wycinki i domknięcie przepadają
  doRuchu() { this.wycinek = null; this.domk = null; this.przenik = null; if (this.tryb === 'zdjecie' && this.pokazane) this.zeZdjecia = true; this.tryb = 'ruch'; this.brudne = true; this.czas = performance.now(); }
  // Czy zmianę da się policzyć wycinkami gotowego zdjęcia? Tak, gdy kadr, rozmiar i maskownica są te same, a zmieniły się tylko grupy z jawnej tabeli ZALEZNOSCI.
  planujWycinki() {
    const S = this.zestawy.still;
    if (this.stoi || !S.grupy || !this.grupy || !S.prev || S.w !== this.W || S.h !== this.H || this.maskJest !== S.maskJest || this.wym && this.limit() !== this.limitTeraz) return false;
    const zm = Object.keys(this.grupy).filter(k => this.grupy[k] !== S.grupy[k]);
    if (zm.some(k => !ZALEZNOSCI[k])) return false;   // geometria, scena albo pole spoza tabeli: całe zdjęcie od nowa
    if (!this.domkWl && zm.some(k => DOMKNIJ[k]?.(this.mT.uniforms.uTlo.value))) return false;   // bez drugiego bufora sam wycinek zostawiłby błędy tła: pełne czysc(S)
    this.kamera(S.w, S.h); if (!tenSamKadr(this.stanKamery(), S.prev)) return false;   // obrót, zbliżenie, przesunięcie panelu: zwykły ruch
    // nic nowego: trwające wycinki liczą się dalej (app.js woła ruszono() drugi raz po ustaw()); bez wcześniejszej zmiany koloru zostaje dawne zachowanie
    if (!zm.length) return !!this.wycinek || this.kluczWycinka === this.klucz;
    this.domk = null;                                 // nowa zmiana w trakcie domykania: stare zadanie przepada, nowe zacznie się od czystego drugiego bufora po wycinku
    const t0 = performance.now(), M = this.mapaId(S), prost = [...(this.wycinek?.prost ?? [])], grupy = new Set([...(this.wycinek?.grupy ?? []), ...zm]); let liczba = this.wycinek?.liczba ?? 0;
    for (const k of zm) for (const ids of ZALEZNOSCI[k](this.s, this.maskJest)) {
      let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; for (const i of ids) { const b = M.bb[i]; if (b) { x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]); } }
      if (x1 < 0) continue;                         // części nie widać w kadrze
      const m = MARGINES[k], X0 = Math.max(0, Math.floor(x0 * M.sx) - m), Y0 = Math.max(0, Math.floor(y0 * M.sy) - m), X1 = Math.min(S.w, Math.ceil((x1 + 1) * M.sx) + m), Y1 = Math.min(S.h, Math.ceil((y1 + 1) * M.sy) + m);
      prost.push([X0, Y0, X1 - X0, Y1 - Y0]); liczba++;   // liczba wycinków = widoczne grupy ID; rozlacz() może je pociąć na kilka prostokątów nożyc
    }
    S.grupy = this.grupy; const p = rozlacz(prost);
    // nowa zmiana w trakcie liczenia: wszystkie prostokąty od pierwszego przebiegu, bo część próbek policzono jeszcze ze starymi barwami
    this.wycinek = p.length ? {prost: p, liczba, k: 0, grupy: [...grupy], t0, planMs: performance.now() - t0} : null;
    if (!p.length) S.klucz = this.klucz;
    this.kluczWycinka = this.klucz; return true;
  }
  // mapa ID obiektów dla kadru zdjęcia: tani plan obrazu (mG) w połowie rozdzielczości, g2.a = h.id; liczona raz na zdjęcie
  mapaId(S) {
    if (S.idy) return S.idy;
    const gw = Math.max(8, Math.ceil(S.w / 2)), gh = Math.max(8, Math.ceil(S.h / 2)), u = this.mT.uniforms;
    const rt = this.rtId ??= new THREE.WebGLRenderTarget(4, 4, {count: 3, type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter});
    if (rt.width !== gw || rt.height !== gh) rt.setSize(gw, gh);
    this.kamera(gw, gh); u.uLens.value = 0; u.uJs.value = 0; u.uBezEm.value = true; this.mG.uniforms.uJit.value.set(0, 0);
    this.rys(this.mG, rt); const b = new Uint16Array(gw * gh * 4); this.r.readRenderTargetPixels(rt, 0, 0, gw, gh, b, undefined, 2);
    this.kamera(S.w, S.h);
    const bb = {}; for (let y = 0, i = 3; y < gh; y++) for (let x = 0; x < gw; x++, i += 4) {
      const id = Math.round(THREE.DataUtils.fromHalfFloat(b[i])); if (!id) continue;
      const r = bb[id]; if (r) { if (x < r[0]) r[0] = x; if (x > r[2]) r[2] = x; if (y < r[1]) r[1] = y; r[3] = y; } else bb[id] = [x, y, x, y];
    }
    return S.idy = {bb, sx: S.w / gw, sy: S.h / gh};
  }
  // jedna porcja wycinków: przebiegi zdjęcia odtwarzane w prostokątach z tym samym uStart, uSpp i wagą, więc ziarno losowania i waga próbek
  // zgadzają się z resztą bufora; trwający przebieg (wiersze 0..y) też jest powtarzany. Test nożyc wyłączany zawsze, także po wyjątku.
  krokWycinka() {
    const S = this.zestawy.still, W = this.wycinek, P = S.przebiegi, u = this.mT.uniforms, bLim = this.jestAndroid ? (u.uZw.value ? 7e6 : 9e6) : 30e6, budzet = bLim / (this.koszt || 12), t = performance.now(), ad = this.adaptuje(S); let zrob = 0;
    try {
      if (ad && !W.czyste) { for (const r of W.prost) this.czyscAdapt(S, r); W.czyste = true; }   // adaptacja w prostokątach od nowa, razem z przebiegami
      while (W.k <= P.length && zrob < budzet) {
        const B = W.k, ost = W.k === P.length, [start, spp] = ost ? [this.n, this.spp] : P[W.k]; W.k++;
        if (ost && !this.y) break;
        u.uStart.value = start; u.uSpp.value = spp; this.mT.blendAlpha = spp / (start + spp);
        if (ad) for (const r of W.prost) this.ocen(S, start, B, r);   // całe prostokąty, także wiersze >= this.y, które zdjęcie dopiero policzy w tym przebiegu
        const R = W.prost.map(([x, y, w, h]) => [x, y, w, (ost ? Math.min(y + h, this.y) : y + h) - y]).filter(r => r[3] > 0);
        for (const r of R) { this.pas(S.acc, r, S); this.rysT(S, ad); zrob += r[2] * r[3] * spp; }
        if (ad) for (const r of R) this.dolicz(S, start, spp, r);
      }
      if (zrob) this.zlec(S.acc, W.prost[0][0], W.prost[0][1], t, zrob);
    } finally { this.bezPasa(S); this.r.setScissorTest(false); }
    if (W.k > P.length) { this.wycinek = null; S.klucz = this.klucz; this.ostatniWycinek = {prost: W.prost, liczba: W.liczba, grupy: W.grupy, przebiegi: P.length + (this.y ? 1 : 0), n: this.n, ms: performance.now() - W.t0, planMs: W.planMs}; }
  }
  // Zmiana bryły lub sceny przy tym samym kadrze i pokazanym zdjęciu: nowe zdjęcie liczy się w drugim buforze od zera (świeże przebiegi).
  // Przeciągany suwak (zmiany częściej niż co CIAGNIECIE ms) i zmiany, które da się policzyć samymi wycinkami, idą dawną drogą.
  planujDomkniecie() {
    const S = this.zestawy.still, D = this.domk;
    if (!this.domkWl || this.stoi || !S.grupy || !this.grupy || !S.prev || !this.pokazane || this.mix < 1 || S.w !== this.W || S.h !== this.H || this.maskJest !== S.maskJest || this.wym && this.limit() !== this.limitTeraz) return false;
    this.kamera(S.w, S.h); if (!tenSamKadr(this.stanKamery(), S.prev)) return false;
    if (D?.swieze && D.klucz === this.klucz) return true;    // nic nowego (app.js woła ruszono() drugi raz po ustaw()): zadanie liczy się dalej
    const zm = Object.keys(this.grupy).filter(k => this.grupy[k] !== S.grupy[k]);
    if (!zm.some(k => !ZALEZNOSCI[k]) || this.odstepZmian < CIAGNIECIE) return false;
    this.wycinek = null; this.domk = {swieze: true, klucz: this.klucz, grupy: this.grupy, zm, cel: Math.min(this.maks, 32), t0: performance.now()}; return true;
  }
  // Po wycinku: pełny kadr w drugim buforze z tymi samymi przebiegami [start, spp] co zdjęcie główne (to samo ziarno), zdjęcie główne czeka.
  domknijPo(W) {
    const S = this.zestawy.still;
    if (!this.domkWl || !W.grupy.some(k => DOMKNIJ[k]?.(this.mT.uniforms.uTlo.value))) return;
    if (!this.n) { this.czysc(S); this.y = 0; S.przebiegi = []; return; }   // nie ma jeszcze pełnego przebiegu: taniej policzyć zdjęcie od nowa
    this.domk = {swieze: false, klucz: this.klucz, grupy: W.grupy, przebiegi: S.przebiegi.map(p => [...p]), cel: this.n, t0: performance.now()};
  }
  // Jedna porcja domknięcia: najwyżej BUDZET_DOMK ms pracy karty, pasami wierszy jak zwykłe zdjęcie; postęp zostaje w zadaniu do następnej klatki.
  krokDomkniecia(t) {
    const D = this.domk, S = this.zestawy.still, F = this.zestawy.foto, gl = this.gl;
    if (D.klucz !== this.klucz) { this.domk = null; return; }
    if (!D.start) {                                    // nowe zadanie (albo powtórka po ujęciu do PDF): czysty drugi bufor w rozmiarze zdjęcia
      this.ustawRozmiar(F, S.w, S.h); this.czysc(F); F.przebiegi = []; if (D.przebiegi) F.tylkoStat = F.adapt; Object.assign(D, {start: true, k: 0, y: 0, n: 0, spp: 1, porcje: 0, klatki: 0});   // domknięcie: bez pomijania pikseli (patrz N_MIN)
      if (gl.getError() === gl.OUT_OF_MEMORY) { this.domkWl = false; this.domkBlad = 'brak pamięci karty graficznej na drugi bufor'; console.warn('drugi bufor wyłączony:', this.domkBlad); this.doRuchu(); return; }
    }
    this.kamera(F.w, F.h); D.klatki++;
    const bD = this.jestAndroid ? Math.min(BUDZET_DOMK, 8) : BUDZET_DOMK, bLim = this.jestAndroid ? 9e6 : 30e6, budzet = bD * 1e6 / (this.koszt || 12), cala = F.w * F.h, tP = performance.now(); let zrob = 0;
    while (zrob < budzet) {
      let start, spp;
      if (D.przebiegi) { if (D.k >= D.przebiegi.length) break; [start, spp] = D.przebiegi[D.k]; }
      else { if (!D.y && (D.n >= D.cel || D.n >= 10 && performance.now() - D.t0 > 2500)) break; start = D.n; spp = D.y ? D.spp : D.spp = Math.max(1, Math.min(this.adaptuje(F) && D.n >= N_MIN ? SPP_ADAPT : 4, Math.floor(bLim / (this.koszt || 12) / cala))); }
      const y1 = Math.min(F.h, D.y + Math.max(8, Math.ceil((budzet - zrob) / spp / F.w)));
      this.rysujProbki(F, start, spp, spp / (start + spp), D.y, y1, D.k); zrob += F.w * (y1 - D.y) * spp; D.porcje++; D.y = y1;
      if (y1 === F.h) { D.y = 0; F.przebiegi.push([start, spp]); D.n = start + spp; D.k++; }
    }
    if (zrob) this.zlec(F.acc, 0, 0, tP, zrob);
    const gotowe = D.przebiegi ? D.k >= D.przebiegi.length : !D.y && (D.n >= D.cel || D.n >= 10 && performance.now() - D.t0 > 2500);
    if (gotowe) this.zamien(t);
  }
  // Podmiana: drugi bufor staje się zdjęciem głównym (zamiana obiektów, bez kopiowania). Po wycinku ta sama liczba próbek i te same przebiegi,
  // więc zmienia się tylko tło; nowe zdjęcie bryły lub sceny przenika się ze starym w 420 ms i dalej zbiera próbki jak zwykle.
  zamien(t) {
    const D = this.domk, S = this.zestawy.still, F = this.zestawy.foto;
    this.wywolaj(F, D.n);
    Object.assign(F, {prev: S.prev, maskJest: S.maskJest, klucz: this.klucz, grupy: D.swieze ? D.grupy : S.grupy, idy: D.swieze ? null : S.idy});
    this.zestawy.still = F; this.zestawy.foto = S; F.tylkoStat = false;   // dalsze próbki zdjęcia (gdy n < maks) znów z pomijaniem zbiegłych pikseli
    if (D.swieze) { this.n = D.n; this.n32 = true; this.przenik = S.ldr.texture; this.mix = 0; this.t0 = t; }
    this.y = 0; this.pokazane = this.n;
    this.ostatnieDomk = {rodzaj: D.swieze ? 'nowe zdjęcie' : 'tło po wycinku', grupy: D.swieze ? D.zm : D.grupy, n: D.n, przebiegi: F.przebiegi.length, porcje: D.porcje, klatki: D.klatki, ms: performance.now() - D.t0};
    this.domk = null; this.naEkran();
  }
  kamera(w, h, v = this.widok, zas = this.zas, le = this.le, pr = this.pr, go = this.go) {   // zas, go, le, pr: jaką część kadru zasłania panel u dołu, u góry, z lewej i z prawej
    const u = this.mT.uniforms, asp = w / h; let odl = v.odl * Math.max(1 / (1 - (zas + go) * .9), .75 / (asp * (1 - le - pr))); u.uDol.value.set((le - pr) * asp * TAN, (zas - go) * TAN);
    // poniżej poziomu kolumny aparat sunie tuż nad podłogą i podjeżdża bliżej, dzięki temu widać spód skrzynki
    if (v.wys < 0) odl = Math.min(odl, Math.max(160, (v.cel.z - 22) / Math.sin(-v.wys)));
    if (v === this.widok) this.odlEf = odl / Math.max(1 / (1 - (zas + go) * .9), .75 / (asp * (1 - le - pr)));
    const poz = v.cel.clone().addScaledVector(wglab0, -Math.cos(v.wys) * odl).add(V(0, 0, Math.sin(v.wys) * odl)); poz.z = Math.max(poz.z, 22);
    this.kam.position.copy(poz); this.kam.lookAt(v.cel); this.kam.updateMatrixWorld();
    const e = this.kam.matrixWorld; u.uCam.value.copy(poz);
    u.uR.value.setFromMatrixColumn(e, 0); u.uU.value.setFromMatrixColumn(e, 1); u.uF.value.setFromMatrixColumn(e, 2).negate();
    u.uJs.value = 1; u.uJl.value.set(0, 0); u.uBezEm.value = false; u.uFocus.value = Math.max(150, odl - 110); u.uLens.value = 2.85 * Math.min(1, odl / KADR.odl) ** 1.3; u.uRot.value.set(Math.cos(v.obrot), Math.sin(v.obrot)); u.uRes.value.set(w, h);
    const kraw = asp * TAN * 4150; u.uLewa.value = V(-kraw - 110, -kraw + 590, this.lewa);
  }
  rys(m, rt) { if (m.kroki) return this.kr.rysuj(m, rt); this.plat.material = m; this.r.setRenderTarget(rt); this.r.render(this.scena, this.orto); }
  // dokłada próbki do pasa wierszy y0..y1; koniec pracy karty i jej czas mierzy zlec()
  // B: liczba pełnych przebiegów przed tym (partii próbek, potrzebna do wariancji); y0 = 0 to początek przebiegu, wtedy ocena zbieżności całego kadru
  rysujProbki(z, start, spp, waga, y0, y1, B = 0) {
    const u = this.mT.uniforms, ad = this.adaptuje(z); u.uStart.value = start; u.uSpp.value = spp; this.mT.blendAlpha = waga;
    if (ad && y0 === 0) this.ocen(z, start, B, [0, 0, z.w, z.h]);
    z.acc.scissorTest = true; z.acc.scissor.set(0, y0, z.w, y1 - y0); z.acc.viewport.set(0, 0, z.w, z.h);
    this.rysT(z, ad); if (ad) this.dolicz(z, start, spp, [0, y0, z.w, y1 - y0]);
    this.bezPasa(z); this.r.setScissorTest(false);
  }
  // to samo z czekaniem na kartę odczytem piksela: blokuje stronę, więc tylko dla testów (testy/test.html, test_k12.py)
  probki(z, start, spp, waga, y0, y1, B = 0) { const t = performance.now(); this.rysujProbki(z, start, spp, waga, y0, y1, B); this.odczyt(z.acc, 0, y0, t, z.w * (y1 - y0) * spp); }
  odczyt(rt, x, y, t, px) { this.r.readRenderTargetPixels(rt, x, y, 1, 1, this.bufor); this.zmierzKoszt(performance.now() - t, px); if (this.probne.size) this.zaliczWariant(this.mT); }
  // ms najwyżej 2 s, żeby uśpienie w trakcie porcji nie zepsuło pomiaru na długo; resztka przebiegu (mało pikseli) waży mniej, bo przeważa w niej narzut
  zmierzKoszt(ms, px) { const k = Math.min(ms, 2000) / px * 1e6, w = .3 * (ms > 60 ? 1 : Math.min(1, px * (this.koszt || 0) / 15e6)); this.koszt = this.koszt ? this.koszt * (1 - w) + k * w : k; }
  // ---------- znaczniki karty graficznej: czekanie bez blokowania strony
  // zamyka porcję pracy (px pikselopróbek wysłanych od chwili t) znacznikiem; bez działających znaczników zostaje odczyt piksela
  zlec(rt, x, y, t, px) {
    const gl = this.gl;
    if (this.fence) {
      const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
      if (s) { if (this.porcja) gl.deleteSync(this.porcja.s); this.porcja = {s, t, px, nr: this.nrPrzerwy, ms: null, m: this.mT}; this.pilnuj(); return; }
      if (gl.isContextLost()) return; this.fence = false;
    }
    this.odczyt(rt, x, y, t, px);
  }
  sygnal(s) { const gl = this.gl; if (gl.getSyncParameter(s, gl.SYNC_STATUS) !== gl.SIGNALED) return false; this.fenceDziala = true; this.czeka = 0; if (this.zajeta) { this.zajeta = false; this.naZajeta?.(false); } return true; }
  // krótki zegar mierzy koniec porcji dokładniej niż klatki ekranu (co 17 ms); po 1,5 s przestaje, dalej pyta już tylko klatka
  pilnuj() {
    if (this.tPil) return;
    const krok = () => { this.tPil = 0; const P = this.porcja; if (!P || P.ms != null || this.martwy) return;
      if (this.sygnal(P.s)) { P.ms = performance.now() - P.t; if (this.glodna) this.naWolna?.(); } else if (performance.now() - P.t < 1500) this.tPil = setTimeout(krok, 2); };
    this.tPil = setTimeout(krok, 2);
  }
  porcjaGotowa() {
    const P = this.porcja; if (!P) return true;
    if (P.ms == null) { if (!this.sygnal(P.s)) return false; P.ms = performance.now() - P.t; }
    this.gl.deleteSync(P.s); this.porcja = null; this.glodna = false; if (this.probne.size) this.zaliczWariant(P.m); if (P.nr === this.nrPrzerwy) this.zmierzKoszt(Math.max(P.ms - 4, P.ms / 2), P.px); return true;   // 4 ms: tyle wraca sam pusty znacznik
  }
  // klatka bez pracy, bo karta nie skończyła poprzedniej. Uśpienie nie wlicza się do czekania (najwyżej 100 ms na klatkę).
  czekaj(dt) {
    if (this.kompiluje) return; this.czeka += Math.min(dt, 100);
    if (!this.fenceDziala && this.czeka > 3000) {   // znacznik nie wrócił ani razu od startu: to urządzenie ich nie obsługuje. Po choćby jednym powrocie nigdy tu nie wchodzimy.
      this.zwolnijZnaczniki(); this.fence = false; this.czeka = 0; console.warn('gl.fenceSync nie odpowiada, pomiar przez odczyt piksela');
    } else if (this.czeka > ZAJETA_PO && !this.zajeta) { this.zajeta = true; this.naZajeta?.(true); }
  }
  zacznijProbe() {
    if (!this.fence || this.proba) return; const gl = this.gl, s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); if (s) this.proba = {s, t: performance.now()};
  }
  poDlugiej() { return !!this.tPop && performance.now() - this.tPop > PROBA_PO || !!this.proba && !!this.tPop; }
  // dt ms bez klatek: zegary ustawione przed przerwą przesuwają się o nią, żeby nic nie „przeskoczyło”, a rozpoczęte pomiary przepadają
  poPrzerwie(t, dt) {
    const d = x => x != null && x <= t - dt + 1 ? x + dt : x; this.nrPrzerwy++; this.zwolnijRuch(); this.tRuch = null; this.pomin = Math.max(this.pomin, 5);
    this.czas = d(this.czas); this.start = d(this.start); this.t0 = d(this.t0); for (const x of [this.wycinek, this.domk]) if (x) x.t0 = d(x.t0);
    if (dt > PROBA_PO || this.odlozone) { this.zacznijProbe(); this.notuj(`przerwa ${Math.round(dt / 1000)} s`); }
  }
  notuj(co) { this.przerwy.push(`${new Date().toLocaleTimeString('pl-PL')} ${co}`); if (this.przerwy.length > 8) this.przerwy.shift(); }   // widoczne w ?diag=1 i w raporcie błędu
  // Nic do policzenia ani pokazania: app.js przestaje wtedy prosić o klatki, więc karta i procesor mają wolne aż do ruszono().
  get spoczynek() { return this.tryb === 'zdjecie' && this.n >= this.maks && this.pokazane > 0 && this.mix >= 1 && !(this.wycinek || this.domk || this.porcja || this.proba || this.nowe || this.odlozone || this.znaczniki.length); }
  // Utracony kontekst: silnik kończy pracę i żadna metoda nie dotknie już karty. Powrót tylko przez odświeżenie strony, bo w miejscu
  // wszystkie shadery kompilowałyby się naraz w wątku strony (16 kompilacji w jednej klatce), co na wolnym kompilatorze D3D11 może ją zawiesić.
  zakoncz() { this.martwy = this.stoi = true; clearTimeout(this.tPil); this.tPil = 0; this.znaczniki = []; this.porcja = this.proba = this.wycinek = this.domk = this.przenik = null; this.nowe = this.odlozone = false; }
  wywolaj(z, n) {
    const F = this.mF.uniforms, W = this.mW.uniforms, T = z.acc.textures; let [a, b] = [T[0], T[1]];
    F.t2.value = T[2]; F.t3.value = T[3]; W.uStopa.value = this.mT.uniforms.uTlo.value === 2 ? .25 : 1; const sig = (this.mT.uniforms.uTlo.value === 2 ? 4.6 : 3.2) / Math.sqrt(n); F.uWl.value = Math.min(1, n / 32); F.uPer.value = false;
      [1, 2, 4, 8, 16].forEach((k, i) => { const c = i % 2 ? z.b : z.a; F.t0.value = a; F.t1.value = b; F.uK.value = k; F.uSig.value = sig * (i ? 1 : 1.3); this.rys(this.mF, c); [a, b] = c.textures; }); z.ost = [a, b];
    W.t0.value = a; W.t1.value = b; W.t2.value = T[2]; W.t3.value = T[3]; W.r0.value = T[0]; W.r1.value = T[1]; W.uPas.value = Math.max(0, 1 - n / 64); W.uIsk.value = n < 256; this.rys(this.mW, z.ldr);
  }
  // czyści acc razem z szablonem, a przy uAdaptive także stat (kolor i szablon); z.adapt: czy to zdjęcie liczy się adaptacyjnie (stałe do następnego czyszczenia)
  // Uwaga (WebGL2/Safari): bez scissorTest=false PRZED setRenderTarget oraz przywróconego stencilMask(0xff) gl.clear() nie czyści całego bufora ani szablonu!
  czysc(z) {
    const gl = this.gl, st = this.r.state.buffers.stencil;
    this.bezPasa(z); this.r.setScissorTest(false);
    this.r.state.buffers.color.setMask(true);
    st.setTest(false); st.setMask(0xff); st.setClear(0);
    this.r.setClearColor(0, 0);
    this.r.setRenderTarget(z.acc); gl.disable(gl.SCISSOR_TEST); this.r.clear(true, true, true);
    z.adapt = this.uAdaptive === 1 && !!z.stat; z.tylkoStat = false;
    if (z.stat) { this.r.setRenderTarget(z.stat); gl.disable(gl.SCISSOR_TEST); this.r.clear(true, true, true); this.kr?.czyscMaske(z.acc); }
  }
  // ---------- próbkowanie adaptacyjne (K06)
  adaptuje(z) { return !!z.adapt && !!z.stat; }
  pas(rt, [x, y, w, h], z) { rt.scissorTest = true; rt.scissor.set(x, y, w, h); rt.viewport.set(0, 0, z.w, z.h); }
  bezPasa(z) { for (const k of ['acc', 'stat', 'jas']) if (z[k]) { z[k].scissorTest = false; z[k].scissor.set(0, 0, z.w, z.h); } }
  // mT z testem szablonu stencilFunc(EQUAL, 0): zbiegłe piksele (1) pomija sprzęt; bez uAdaptive zwykłe rysowanie
  rysT(z, ad) { const T = this.mT; if (ad) Object.assign(T, this.pomin0); try { this.rys(T, z.acc); } finally { T.stencilWrite = false; this.r.state.buffers.stencil.setMask(0xff); } }
  // przed przebiegiem [start, …]: jas = jasność średniej, a od N_MIN próbek ocena zbieżności i oznaczenie zbiegłych pikseli w szablonie acc i stat
  // (z.tylkoStat: domknięcie K05, tylko kopia jasności dla statystyk, szablon zostaje zerowy, więc mT liczy wszystkie piksele)
  ocen(z, start, B, r) {
    const ocena = !z.tylkoStat && oceniaj(start, B), m = ocena ? this.mAp : this.mAj, A = m.uniforms; A.tAcc.value = z.acc.textures[3];
    if (ocena) { A.tStat.value = z.stat.texture; A.uB.value = B; A.uN.value = start; A.uOcen.value = true; }
    this.pas(z.jas, r, z); this.rys(m, z.jas);
    if (ocena) { this.mAz.uniforms.tPrev.value = z.jas.texture; for (const rt of [z.acc, z.stat]) { this.pas(rt, r, z); this.rys(this.mAz, rt); } this.kr?.znacz(z.acc, z.jas.texture, r); }
  }
  // po przebiegu: jasność nowej partii z różnicy średnich, M2 i cnt (mieszanie addytywne w stat, szablon stat pomija zbiegłe)
  dolicz(z, start, spp, r) { const S = this.mAs.uniforms; S.tAcc.value = z.acc.textures[3]; S.tPrev.value = z.jas.texture; S.uN.value = start; S.uW.value = spp; this.pas(z.stat, r, z); try { this.rys(this.mAs, z.stat); } finally { this.r.state.buffers.stencil.setMask(0xff); } }
  // wycinek liczy prostokąty od pierwszego przebiegu: w nich stat i szablon od zera (acc nadpisze pierwszy przebieg z wagą 1)
  czyscAdapt(z, r) {
    const st = this.r.state.buffers.stencil; this.r.state.buffers.color.setMask(true); st.setTest(false); st.setMask(0xff); st.setClear(0);
    this.r.setClearColor(0, 0); this.pas(z.stat, r, z); this.r.setRenderTarget(z.stat); this.r.clear(true, false, true);
    this.pas(z.acc, r, z); this.r.setRenderTarget(z.acc); this.r.clear(false, false, true); this.kr?.czyscMaske(z.acc, r);
  }
  // przełącznik uAdaptive (test, ?diag=1): od razu nowe zdjęcie, bo zmiana w połowie zdjęcia pomieszałaby wagi próbek
  ustawAdaptacje(v) { this.uAdaptive = v && this.zestawy.still.stat ? 1 : 0; this.klucz = null; this.zestawy.still.grupy = null; if (this.chce) this.ustaw(this.chce); }
  // ile pikseli zbiegło i średnia liczba próbek na piksel (odczyt całego stat: tylko do testów i ?diag=1)
  statAdaptacji(z = this.zestawy.still) {
    if (!this.adaptuje(z)) return null;
    const gl = this.gl, b = new Float32Array(z.w * z.h * 4); this.r.setRenderTarget(z.stat); gl.readPixels(0, 0, z.w, z.h, gl.RGBA, gl.FLOAT, b); this.r.setRenderTarget(null);
    let zb = 0, suma = 0, mx = 0; for (let i = 1; i < b.length; i += 4) { suma += b[i]; if (b[i] > mx) mx = b[i]; } for (let i = 1; i < b.length; i += 4) if (b[i] < mx) zb++;
    return {zbiegle: zb / (z.w * z.h), srednioProbek: suma / (z.w * z.h), maksProbek: mx};
  }
  naEkran() { const P = this.mP.uniforms, prz = this.przenik && this.mix < 1; P.tA.value = prz ? this.przenik : this.w1.t[0].texture; P.tA2.value = this.w2.t[0].texture; P.uMix2.value = this.dwie && !prz ? 1 - this.maskAlfa : 0; P.tB.value = this.zestawy.still.ldr.texture; P.uMix.value = this.mix; this.rys(this.mP, null); }
  stanKamery() { const u = this.mT.uniforms; return {cam: u.uCam.value.clone(), R: u.uR.value.clone(), U: u.uU.value.clone(), F: u.uF.value.clone(), dol: u.uDol.value.clone(), rot: u.uRot.value.clone(), ga: u.uGa.value.y}; }

  // jedna klatka ruchu: ostry plan + jedna nowa próbka światła dołożona do pamięci + odszumienie + wygładzenie
  klatkaRuchu(z) {
    const u = this.mT.uniforms, S = this.zestawy.still, [qG, qL] = POZIOMY[this.poziom], roz = (t, q) => { const w = Math.max(8, Math.round(this.W * q)), h = Math.max(8, Math.round(this.H * q)); if (t.width !== w || t.height !== h) t.setSize(w, h); return [w, h]; };
    const [gw, gh] = roz(z.g, qG); roz(z.c, qG); roz(z.t[1], qG); const [w, h] = roz(z.acc, qL); for (const t of [z.h[1], z.a, z.b]) roz(t, qL);
    this.kamera(gw, gh); u.uLens.value = 0; u.uJs.value = 0; u.uBezEm.value = true;
    const K = this.stanKamery(), swieza = this.nr - z.ost > 4, jestS = S.prev && this.pokazane >= 8, zeS = jestS && (z === this.w1 && this.zeZdjecia || swieza && S.klucz === this.klucz);
    const hist = zeS || !swieza && z.prev, P = zeS ? S.prev : swieza || !z.prev ? K : z.prev, rozne = (a, b) => a.distanceToSquared(b) > 1e-6;
    const obrot = rozne(P.rot, K.rot), mask = Math.abs(P.ga - K.ga) > .01, aparat = rozne(P.cam, K.cam) || rozne(P.F, K.F), rusza = obrot || mask || aparat || z.zmiana;
    const cap = !hist ? 0 : z.zmiana ? 4 : obrot || mask ? 8 : aparat ? 28 : 64;
    const G = this.mG.uniforms; G.uCamP.value.copy(P.cam); G.uRP.value.copy(P.R); G.uUP.value.copy(P.U); G.uFP.value.copy(P.F); G.uDolP.value.copy(P.dol); G.uRotP.value.copy(P.rot); G.uGaP.value = P.ga;
    const i = this.nr % 16 + 1, hal = b => { let f = 1, r = 0, k = i; while (k) { f /= b; r += f * (k % b); k = Math.floor(k / b); } return r - .5; }; G.uJit.value.set(hal(2), hal(3));
    const jl = rusza ? 0 : JL, jx = (this.nr * .7548777 % 1 - .5) * jl, jy = (this.nr * .5698403 % 1 - .5) * jl;
    this.rys(this.mG, z.g); u.uRes.value.set(w, h); u.uJl.value.set(jx, jy); u.uStart.value = this.nr % 4096; u.uSpp.value = 1; this.mT.blendAlpha = 1; this.r.setRenderTarget(z.acc); this.r.setClearColor(0, 0); this.r.clear(); this.rys(this.mT, z.acc);
    const H = this.mH.uniforms, T = z.acc.textures, [g0, g1, g2] = z.g.textures, h0 = zeS ? [S.ost[0], S.ost[1], S.acc.textures[2]] : z.h[0].textures;
    [H.t0.value, H.t1.value, H.t2.value, H.t3.value] = T; H.g1.value = g1; [H.h0.value, H.h1.value, H.h2.value] = h0; H.uCap.value = cap; H.uKl.value = rusza ? 2 : this.cisza < 3 ? 2.5 : 0; H.uStart0.value = zeS ? 32 : 0; H.uRusza.value = rusza; H.uJl.value.set(jx, jy); this.rys(this.mH, z.h[1]); z.h.reverse();
    const F = this.mF.uniforms, N = z.h[0].textures, salon = u.uTlo.value === 2; let [a, b] = N; F.t2.value = N[2]; F.t3.value = N[3]; F.uPer.value = true;
    [1, 2, 4, 8].forEach((k, i) => { const c = i % 2 ? z.b : z.a; F.t0.value = a; F.t1.value = b; F.uK.value = k; F.uSig.value = SIG * (i ? 1 : 1.4); this.rys(this.mF, c); [a, b] = c.textures; });
    const Z = this.mZ.uniforms; Z.t0.value = a; Z.t1.value = b; Z.t2.value = N[2]; Z.g0.value = g0; Z.g1.value = g1; Z.g2.value = g2; Z.uStopa.value = salon ? .25 : 1; this.rys(this.mZ, z.c);
    const A = this.mA.uniforms; A.tC.value = z.c.texture; A.tH.value = zeS ? S.ldr.texture : z.t[0].texture; A.g1.value = g1; A.uCap.value = !hist ? 0 : z.zmiana ? 2 : rusza ? 7 : this.cisza < 5 ? 4 : 24; A.uKl.value = rusza || this.cisza < 5 ? 1.1 : 0; A.uStart0.value = zeS ? 12 : 0; this.rys(this.mA, z.t[1]); z.t.reverse();
    z.prev = K; z.ost = this.nr; z.zmiana = false;
  }
  klatka(t, poza = false) {             // wołane co klatkę (poza: między klatkami ekranu, zaraz po powrocie znacznika); zwraca postęp 0..1
    if (this.stoi || this.martwy) return 1;
    if (this.gl.isContextLost()) return 0;   // zaraz przyjdzie webglcontextlost
    const dt = t - (this.tPop ?? t); this.tPop = t; this.tik++;
    if (!poza) { const e = t - (this.tEkr ?? t); this.tEkr = t; if (e >= 3) this.okres = Math.min(this.okres, e); }   // okres odświeżania ekranu: najkrótszy odstęp między klatkami
    if (dt > PRZERWA || this.odlozone && !this.proba) this.poPrzerwie(t, dt);
    if (this.proba && this.fence) {
      if (!this.sygnal(this.proba.s)) { this.czekaj(dt); return 0; }
      if (this.przerwy.length) this.notuj(`karta odpowiada po ${Math.round(performance.now() - this.proba.t)} ms`);
      this.gl.deleteSync(this.proba.s);
    }
    this.proba = null; if (this.odlozone) { this.odlozone = false; this.ruszono(); }
    this.znaczniki.length && this.sprawdzZnaczniki(); const wolna = this.porcjaGotowa();
    const S = this.zestawy.still;
    if (this.tryb === 'ruch') {
      this.cisza = this.brudne ? 0 : this.cisza + 1;
      if (this.cisza > 14 || this.cisza > 3 && t - this.czas > 600) {
        this.tryb = 'zdjecie'; this.mix = 0; this.n = 0; this.y = 0; this.pokazane = 0; this.zeZdjecia = false; this.start = t; this.n32 = false; this.ustawRozmiar(S, this.W, this.H); this.kamera(S.w, S.h); this.czysc(S); S.prev = this.stanKamery(); S.klucz = this.klucz;
        S.grupy = this.grupy; S.maskJest = this.maskJest; S.przebiegi = []; S.idy = null; this.wycinek = null; this.domk = null; this.przenik = null; this.kluczWycinka = null; return 0;   // przebiegi [start, spp]: wycinki odtwarzają je w prostokątach
      }
      const ciagly = this.tPoprz === this.tik - 1; this.tPoprz = this.tik;
      if (!ciagly) { this.pomin = Math.max(this.pomin, 2); this.tRuch = null; }   // początek ruchu: karta może jeszcze kończyć porcję zdjęcia
      if (this.znaczniki.length >= 3) { this.czekaj(dt); return 0; }   // karta graficzna nie skończyła trzech poprzednich klatek: nie dokładamy jej pracy
      // odstęp między narysowanymi klatkami ruchu: przy kolejce ograniczonej do 3 klatek pokazuje, ile klatek na sekundę karta naprawdę daje
      const ms = this.tRuch == null ? null : t - this.tRuch; this.tRuch = t;
      if (ms) { const f = 1000 / Math.max(ms, 1); this.fpsRuch = this.fpsRuch ? this.fpsRuch * .9 + f * .1 : f; }   // FPS w ruchu (średnia krocząca)
      if (this.wym && this.limit() !== this.limitTeraz) this.przelicz();   // zmiana profilu rozdzielczości wchodzi na początku klatki ruchu, więc obraz nie mruga
      const t0 = performance.now(); this.brudne = false; this.nr++; this.mix = 0; if (this.zmiana) { this.w1.zmiana = this.w2.zmiana = true; this.zmiana = false; }
      if (this.maskJest !== this.byla) { if (this.byla !== undefined) [this.w1, this.w2] = [this.w2, this.w1]; this.byla = this.maskJest; }   // warstwa bez maskownicy staje się główną i odwrotnie
      const dwie = this.maskJest && this.maskPoz > 0, u = this.mT.uniforms;
      if (dwie && (this.nr - this.w2.ost > 1 || this.maskAlfa < 1 && this.ruchAparatu)) { u.uGr.value = false; this.klatkaRuchu(this.w2); u.uGr.value = true; }
      this.klatkaRuchu(this.w1); this.zeZdjecia = false; this.dwie = dwie && this.maskAlfa < 1; this.naEkran();
      this.zmierz(t0, ms, dwie);
      return 0;
    }
    if (!wolna) { this.glodna = true; this.czekaj(dt); return this.domk?.swieze ? (this.domk.n ?? 0) / this.maks : this.n / this.maks; }   // poprzednia porcja zdjęcia jeszcze się liczy
    if (this.wycinek) {                 // wycinki mają pierwszeństwo przed dalszym próbkowaniem; na ekranie zostaje poprzednie zdjęcie
      const W = this.wycinek; this.krokWycinka();
      if (!this.wycinek) { if (this.pokazane) { this.wywolaj(S, this.n); this.pokazane = this.n; this.naEkran(); } this.domknijPo(W); }
      return this.n / this.maks;
    }
    if (this.domk) {                    // domknięcie w drugim buforze: zdjęcie główne czeka (bez nowych próbek), na ekranie zostaje bez zmian
      const D = this.domk; this.krokDomkniecia(t);
      if (this.domk || D.swieze) { if (this.pokazane) { const m = Math.min(1, (t - this.t0) / 420 + .04); if (m !== this.mix || this.nowe) { this.mix = m; this.nowe = false; this.naEkran(); } } }
      return D.swieze && this.domk ? (D.n ?? 0) / this.maks : this.n / this.maks;
    }
    if (this.n < this.maks) {
      const tP = performance.now(), px = 30e6 / (this.koszt || 12), cala = S.w * S.h, spp = this.y ? this.spp : Math.max(1, Math.min(this.adaptuje(S) && this.n >= N_MIN ? SPP_ADAPT : 4, Math.floor(px / cala))); this.spp = spp;
      const y1 = Math.min(S.h, this.y + Math.max(8, Math.ceil(px / spp / S.w)));
      this.rysujProbki(S, this.n, spp, spp / (this.n + spp), this.y, y1, S.przebiegi?.length ?? 0); this.zlec(S.acc, 0, this.y, tP, S.w * (y1 - this.y) * spp); this.y = y1;
      if (y1 === S.h) { this.y = 0; S.przebiegi?.push([this.n, spp]); this.n += spp;
        if (!this.n32 && this.n >= 32) { this.n32 = true; this.czas32 = {ms: performance.now() - this.start, tlo: this.s.tlo, px: S.w * S.h}; this.ocenProfil(this.czas32.ms, this.czas32.px); }
        if ((this.n >= 32 || this.n >= 10 && t - this.start > 5000) && (this.n >= this.pokazane * 1.4 || this.n >= this.maks)) { this.wywolaj(S, this.n); this.pokazane = this.n; this.nowe = true; if (!this.mix) this.t0 = t; }
        if (this.n >= this.maks) this.ostatniaAdapt = {wl: this.adaptuje(S), ms: performance.now() - this.start, tlo: this.s.tlo, px: S.w * S.h}; }
    }
    if (this.pokazane) { const m = Math.min(1, (t - this.t0) / 420 + .04); if (m !== this.mix || this.nowe) { this.mix = m; this.nowe = false; this.naEkran(); } }   // gotowe zdjęcie idzie na ekran raz, nie co klatkę
    return this.n / this.maks;
  }
  // Pomiar klatki ruchu bez blokowania: znacznik gl.fenceSync sprawdzany w kolejnych klatkach.
  // Gdy znaczniki na urządzeniu nie działają od startu, zostaje odczyt jednego piksela co 4 klatki, który czeka na kartę graficzną.
  zmierz(t0, ms, dwie) {
    const gl = this.gl, cpu = performance.now() - t0;
    if (this.fence) { const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); if (s) { this.znaczniki.push({s, t: performance.now(), ms, cpu, dwie, m: this.mT}); return; } if (gl.isContextLost()) return; this.fence = false; }
    if (this.nr % 4 === 0) this.r.readRenderTargetPixels(this.w1.acc, 0, 0, 1, 1, this.bufor);   // fallback: czekanie co 4 klatki ogranicza kolejkę pracy karty
    if (!this.staly) this.tempo(ms, performance.now() - t0, cpu, dwie);
  }
  sprawdzZnaczniki() {
    while (this.znaczniki.length) {
      const z = this.znaczniki[0]; if (!this.sygnal(z.s)) return;   // spóźniony znacznik (karta po uśpieniu) po prostu czeka: przejście na odczyt piksela blokowałoby stronę do odpowiedzi karty
      this.gl.deleteSync(z.s); this.znaczniki.shift(); if (this.probne.size) this.zaliczWariant(z.m);
      if (this.tryb === 'ruch' && !this.staly) this.tempo(z.ms, performance.now() - z.t, z.cpu, z.dwie);
    }
  }
  zwolnijRuch() { for (const z of this.znaczniki) this.gl.deleteSync(z.s); this.znaczniki = []; }
  zwolnijZnaczniki() { this.zwolnijRuch(); for (const k of ['porcja', 'proba']) if (this[k]) { this.gl.deleteSync(this[k].s); this[k] = null; } }
  // Dobiera dokładność klatek ruchu do szybkości karty graficznej.
  // ms: odstęp między narysowanymi klatkami ruchu; lat: czas od wysłania klatki do potwierdzenia, że karta ją skończyła; cpu: czas przygotowania klatki.
  // Obniżenie dopiero po 3 wolnych klatkach z rzędu; sufit wraca w górę po 1,5 s spokojnego ruchu (dłużej, gdy wcześniejsze podniesienie się nie udało).
  tempo(ms, lat, cpu, dwie) {
    if (ms == null) return;
    if (this.pomin > 0) { this.pomin--; this.sr = 0; return; }
    if (dwie) ms *= .65;
    // B: budżet klatki (co najmniej 60 FPS); pojedynczy skok liczy się najwyżej jak 3 budżety, więc sam nie obniży jakości
    const B = Math.max(this.okres, 1000 / 60), teraz = performance.now(), m3 = Math.min(ms, 3 * B + 4);
    this.sr = this.sr ? this.sr * .8 + m3 * .2 : m3;
    const wolna = this.sr > 2 * B + 4 || lat > 160 || cpu > 40;
    if (wolna) {
      this.spokojP = this.spokojS = 0; const m = Math.max(ms, lat); this.wolneMs = this.wolne ? Math.min(this.wolneMs, m) : m;
      if (++this.wolne < 3 || this.poziom === 0) return;
      const byl = this.poziom; this.poziom = Math.max(0, byl - (this.wolneMs > 160 && byl > 1 ? 2 : 1)); this.sufit = Math.max(this.poziom, byl - 1);
      this.kara = teraz - this.podniesiony < 4000 ? Math.min(3, this.kara + 1) : Math.max(0, this.kara - 1);
      this.wolne = 0; this.pomin = 3; this.zapisz(`${byl}→${this.poziom} (${Math.round(this.wolneMs)} ms)`); return;
    }
    this.wolne = 0; if (this.sr > 1.2 * B + 1 || cpu > 12) return;
    this.spokojP += Math.min(ms, 50); this.spokojS += Math.min(ms, 50);
    if (this.poziom < this.sufit) { if (this.spokojP >= 350) { this.poziom++; this.spokojP = this.spokojS = 0; this.pomin = 3; this.zapisz(`${this.poziom - 1}→${this.poziom}`); } }
    else if (this.sufit < POZIOMY.length - 1 && this.spokojS >= 1500 * 2 ** this.kara) { this.sufit++; this.spokojP = this.spokojS = 0; this.podniesiony = teraz; this.zapisz(`sufit ${this.sufit}`); }
  }
  zapisz(co) { this.dziennik.push(co); if (this.dziennik.length > 10) this.dziennik.shift(); }   // ostatnie zmiany poziomu, widoczne w ?diag=1
  zdjecie() { this.naEkran(); return new Promise(r => this.r.domElement.toBlob(r, 'image/png')); }
  // eksport: czeka na koniec porcji, oddając stronie czas; uśpienie w trakcie liczy się najwyżej jako 1 s czekania
  async koniecPorcji() {
    for (let suma = 0, byl = performance.now(); ;) {
      if (this.martwy || this.gl.isContextLost()) throw new Error('Utracono kontekst WebGL podczas generowania obrazu.');
      if (this.porcjaGotowa()) return;
      const t = performance.now(); suma += Math.min(t - byl, 1000); byl = t; if (suma > 60000) throw new Error('Karta graficzna nie odpowiada.');
      await new Promise(r => setTimeout(r, 2));
    }
  }
  // Wewnętrzny render wysokiej jakości do pliku (PDF / JPG) w drugim buforze, bez próbkowania adaptacyjnego (nie powiększa stat/jas).
  async renderDoPliku(widok, w, h, n, postep = null) {
    if (this.martwy || this.gl.isContextLost()) throw new Error('Utracono kontekst WebGL przed rozpoczęciem eksportu.');
    const maxS = this.r.capabilities.maxTextureSize || 4096;
    const sk = Math.min(1, maxS / Math.max(w, h)); w = Math.max(2, Math.round(w * sk)); h = Math.max(2, Math.round(h * sk));
    const z = this.zestawy.foto, bylo = [this.stoi, this.klucz], android = this.jestAndroid;
    this.stoi = true; this.zwolnijZnaczniki(); this.domk = null;
    try {
      this.zacznijProbe(); this.porcja = this.proba && {...this.proba, px: 0, nr: -1, ms: null}; this.proba = null; await this.koniecPorcji();   // próba karty, zanim dostanie dużą pracę
      this.ustawRozmiar(z, w, h, true);   // bez stat/jas (~100 MB mniej VRAM przy eksporcie!)
      if (this.gl.getError() === this.gl.OUT_OF_MEMORY) throw new Error(`Brak pamięci GPU (OUT_OF_MEMORY) dla obrazu ${w} × ${h} px.`);
      this.kamera(w, h, widok, 0, 0, 0, 0);
      this.czysc(z); z.adapt = false;   // czyste, równomierne śledzenie ścieżek bez artefaktów adaptacji
      const zw = this.mT.uniforms.uZw.value === 1;
      const krokBaz = this.mT.uniforms.uTlo.value === 2 || zw ? (android ? 2 : 4) : (android ? 4 : 8);
      const budzet = android ? (zw ? 6e6 : 8e6) : 28e6, minPas = android ? 8 : 16, pauzaMs = android ? 16 : 25;
      let tTick = performance.now();
      for (let i = 0; i < n;) {
        const krok = Math.min(krokBaz, n - i), waga = krok / (i + krok);
        for (let y = 0; y < h;) {
          if (this.gl.isContextLost()) throw new Error('Utracono kontekst WebGL podczas generowania obrazu.');
          const y1 = Math.min(h, y + Math.max(minPas, Math.ceil(budzet / (this.koszt || 90) / Math.max(1, krok) / w)));
          const tP = performance.now(); this.rysujProbki(z, i, krok, waga, y, y1, i); this.zlec(z.acc, 0, y, tP, w * (y1 - y) * krok); y = y1; await this.koniecPorcji();
          if (performance.now() - tTick > pauzaMs) { await new Promise(r => setTimeout(r)); tTick = performance.now(); }
        }
        i += krok; postep?.(i / n);
      }
      if (this.gl.isContextLost()) throw new Error('Utracono kontekst WebGL przed odczytem obrazu.');
      this.wywolaj(z, n); const b = new Uint8Array(w * h * 4); this.r.readRenderTargetPixels(z.ldr, 0, 0, w, h, b);
      const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), d = x.createImageData(w, h);
      for (let y = 0; y < h; y++) d.data.set(b.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
      x.putImageData(d, 0, 0); return c;
    } finally {
      if (!this.martwy && !this.gl.isContextLost()) this.ustawRozmiar(z, 4, 4, true);   // zwalniamy duży bufor foto natychmiast po eksporcie
      this.stoi = bylo[0]; this.klucz = bylo[1]; this.kamera(this.W, this.H); this.ruszono();
    }
  }
  // osobne ujęcie do PDF: domyślnie bezstratny PNG (najlepsza jakość na wydruku)
  async ujecie(widok, w, h, n, opcje = {}) {
    const mime = opcje.mime ?? 'image/png', c = await this.renderDoPliku(widok, w, h, n, opcje.postep ?? null);
    return mime === 'image/png' ? c.toDataURL('image/png') : c.toDataURL(mime, opcje.jakosc ?? .96);
  }
  // Obraz JPG w jakości co najmniej Full HD (1920 × 1080 w poziomie lub 1080 × 1920 w pionie), z bieżącym kadrem bez wcięć panelu.
  async zdjecieJpg(minW = 1920, minH = 1080, n = 256, jakosc = .95, postep = null) {
    const cw = Math.max(1, this.W || 1280), ch = Math.max(1, this.H || 800), asp = cw / ch;
    let w, h;
    if (asp >= 1) { w = Math.max(minW, Math.ceil(minH * asp)); h = Math.round(w / asp); if (h < minH) { h = minH; w = Math.round(h * asp); } }
    else { h = Math.max(minW, Math.ceil(minH / asp)); w = Math.round(h * asp); if (w < minH) { w = minH; h = Math.round(w / asp); } }
    w = Math.min(w, 3840); h = Math.min(h, 3840);
    const widok = {...this.widok, cel: this.widok.cel.clone()};
    const c = await this.renderDoPliku(widok, w, h, n, postep);
    return new Promise((ok, zle) => c.toBlob(b => b ? ok(b) : zle(new Error('toBlob JPEG failed')), 'image/jpeg', jakosc));
  }
}
const wglab0 = wglab;
