// Panel ustawień na tle pokoju: lista części po prawej, karta z ustawieniami i punkty na kolumnie. Kontrolki z index.html są tylko przenoszone.
{
const $ = id => document.getElementById(id), main = document.querySelector('main'), U = $('uklad'), mag = $('magazyn'), html = document.documentElement;
const el = (kod, cel) => { const d = document.createElement('div'); d.innerHTML = kod.trim(); const e = d.firstElementChild; cel?.append(e); return e; };
const ik = (p, kl = '') => `<svg class="ik ${kl}" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const I = {
  zestawy: '<rect x="4" y="4" width="6.5" height="16" rx="1"/><rect x="13.5" y="4" width="6.5" height="16" rx="1"/>', wnetrze: '<path d="M4 11v9M4 16h16M20 11v9M7 16v-4h10v4"/><path d="M4 11c2 0 3 1 3 1M20 11c-2 0-3 1-3 1M8 8V5h8v3"/>',
  swiatlo: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/>', maskownica: '<rect x="5" y="4" width="14" height="16" rx="1.5"/><path d="M9 4v16M12 4v16M15 4v16M5 8.5h14M5 12h14M5 15.5h14"/>',
  fornir: '<rect x="5" y="3.5" width="14" height="17" rx="1.5"/><path d="M8 20c0-8 1-12 4-12s4 4 4 12M10.5 20c0-5 .5-8 1.5-8s1.500 3 1.500 8"/>', front: '<path d="M6 3.500h9v17H6zM15 3.500l3.500 2v13l-3.500 2"/>', polysk: '<path d="M12 3.500l1.900 5.600 5.600 1.900-5.600 1.900L12 18.500l-1.900-5.600L4.500 11l5.600-1.900zM19 17v4M17 19h4"/>',
  wymiary: '<rect x="9" y="4" width="10" height="16" rx="1"/><path d="M5 4v16M3.500 4h3M3.500 20h3"/>', glosniki: '<rect x="6" y="3" width="12" height="18" rx="1.500"/><circle cx="12" cy="14.500" r="3.600"/><circle cx="12" cy="7" r="1.500"/>',
  terminale: '<path d="M6 20v-7a2.500 2.500 0 0 1 5 0v7zM13 20v-7a2.500 2.500 0 0 1 5 0v7zM8.500 10.500V5M15.500 10.500V5"/>', zwrotnica: '<rect x="3.5" y="5" width="17" height="14" rx="1.5"/><circle cx="9" cy="12" r="2.8"/><path d="M14.5 9.5h3v5h-3zM6 12h.2M11.8 12h2.7M17.5 12H18"/>', nozki: '<path d="M3.500 6h17v4h-17zM7 10l1 7h1l1-7M14 10l1 7h1l1-7M6 19.500h5M13 19.500h5"/>', plik: '<path d="M12 4v10M8 10.500l4 4 4-4M5 19.500h14"/>',
  pin: '<path d="M9 4h6l-1 6 3 3v1.500H7V13l3-3zM12 14.500V20"/>', pr: '<path d="M6 6l6 6-6 6M13 6l6 6-6 6"/>', le: '<path d="M18 6l-6 6 6 6M11 6l-6 6 6 6"/>', dol: '<path d="M6 6l6 6 6-6M6 13l6 6 6-6"/>', strz: '<path d="M5 9l7 7 7-7"/>', gora: '<path d="M5 15l7-7 7 7"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', ust: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'};
const N = {zestawy: 'Gotowe zestawy', wnetrze: 'Wnętrze', swiatlo: 'Światło', maskownica: 'Maskownica', fornir: 'Skrzynia', front: 'Front', polysk: 'Połysk', wymiary: 'Wymiary', glosniki: 'Głośniki', zwrotnica: 'Zwrotnica', terminale: 'Terminale', nozki: 'Nóżki', plik: 'Zapis i PDF'};
const S = Object.fromEntries([...mag.querySelectorAll('section')].map(s => [s.dataset.s, s])), KON = ['wymiary', 'glosniki'], LISTA = Object.keys(N).filter(k => k !== 'plik');
const STALE = [...mag.children], klasa = k => KON.includes(k) ? ' kon' : '', tryb = () => html.dataset.tryb ?? 'klient';

// ---------- bieżąca wartość każdej sekcji, żeby było ją widać bez otwierania
const wcis = k => S[k].querySelector('[aria-pressed=true]')?.textContent ?? '', txt = id => $(id)?.textContent ?? '';
const WART = {zestawy: () => 'sześć gotowych', wnetrze: () => wcis('wnetrze'), swiatlo: () => `jasność ${txt('o-moc')}`, maskownica: () => konf.stan().zalozona ? txt('nMask') : 'zdjęta', fornir: () => txt('nFornir'), front: () => txt('nFront'), polysk: () => txt('o-polyskF'),
  wymiary: () => { const s = konf.stan(); return `${s.wysokosc} × ${s.szerokosc} × ${s.glebokosc} mm`; }, glosniki: () => `${konf.stan().odAmt} i ${konf.stan().odNs} mm od góry`, zwrotnica: () => txt('nZw') || wcis('zwrotnica'), terminale: () => wcis('terminale'), nozki: () => wcis('nozki')};
const pamProb = {};
function probka(k) {
  const s = konf.stan(), drewno = k => { if (!window.silnik) return ''; const p = $('f-' + k).firstChild; if (!pamProb[k] && p.getContext('2d').getImageData(48, 48, 1, 1).data[3]) pamProb[k] = `url(${p.toDataURL('image/jpeg', .8)})`; return pamProb[k] ?? ''; };
  if (k === 'fornir') return s.skrzynia === 'lakier' ? s.lakierS : drewno(s.fornir); if (k === 'maskownica') return s.tkanina;
  if (k === 'front') return s.front === 'lakier' ? s.lakier : s.front === 'kamien' ? `url(tex/kamien/${s.kamien}_m.jpg)` : drewno(konf.fornirFrontu());
  if (k === 'zwrotnica' && s.zwrotnica === 'podstawa') return {mleczna: '#e3d9c9', czarna: '#141517', zielona: '#144028'}[s.plytkaZw] ?? '#e3d9c9';
  if (k === 'terminale' || k === 'nozki') return k === 'nozki' && s.nozkiKolor === 'czarne' ? '#1c1b1b' : {zloty: 'linear-gradient(135deg,#f0dba6,#b8924e)', srebrny: 'linear-gradient(135deg,#f3f2f0,#9b9894)', czarny: '#1c1b1b'}[s.metal];
  return '';
}
const chip = k => `<i class="chip" data-chip="${k}">${ik(I[k])}</i>`;
function odswiez() {
  if (!window.konf) return;
  for (const e of main.querySelectorAll('[data-wart]')) { const t = WART[e.dataset.wart](); if (e.textContent !== t) e.textContent = t; }
  for (const e of main.querySelectorAll('[data-chip]')) { const c = probka(e.dataset.chip); if (e.c !== c) { e.c = c; e.style.setProperty('--c', c || 'none'); e.classList.toggle('k', !!c); } }
  for (const e of main.querySelectorAll('.wiersz[data-k],.ak[data-k]')) e.classList.toggle('uw', !!S[e.dataset.k]?.querySelector('.ostrz:not(:empty)'));   // ostrzeżenie widać już na liście
  if (tryb() !== odswiez.tryb) { odswiez.tryb = tryb(); akt?.naTryb?.(odswiez.tryb); wciecia(); }
}
addEventListener('stan', () => { odswiez(); clearTimeout(odswiez.t); odswiez.t = setTimeout(odswiez, 900); });   // próbki drewna powstają chwilę po wczytaniu

// ---------- zwijanie: przypięty na stałe / zwinięty / podgląd po najechaniu
const CZEKAJ = 300, ZNIKAJ = 500;
class Skrzydlo {
  constructor(sz, uch, strz, opis) { this.sz = sz; this.uch = uch; this.strz = strz; this.guz = sz.querySelector('.zwin'); this.blok = false;
    this.guz.onclick = () => this.stan === 'podglad' ? this.ustaw('staly') : this.zwin();
    if (uch) { uch.onpointerenter = e => { if (e.pointerType === 'mouse') this.wejdz(); }; uch.onpointerleave = () => { clearTimeout(this.tW); uch.classList.remove('czeka'); };
      for (const b of uch.querySelectorAll('button')) b.onclick = () => this.ustaw('staly'); }
    sz.onpointerenter = () => clearTimeout(this.tZ); sz.onpointerleave = e => { this.poza = true; if (e.pointerType === 'mouse' && !e.buttons) this.wyjdz(); }; sz.addEventListener('pointerover', () => { this.poza = false; });
    this.ustaw('staly', true); }
  ustaw(s, cicho) { clearTimeout(this.tW); clearTimeout(this.tZ); this.uch?.classList.remove('czeka'); this.stan = this.sz.dataset.s = s;
    this.guz.innerHTML = s === 'podglad' ? ik(I.pin) + 'Zostaw na stałe' : ik(I[this.strz]) + 'Zwiń'; this.guz.title = s === 'podglad' ? 'Panel znów będzie stale widoczny (klawisz P)' : 'Schowaj panel (klawisz P)'; this.poZmianie?.(s); if (!cicho) wciecia(); }
  zwin() { this.ustaw('zwiniety'); this.blok = true; }              // po kliknięciu „Zwiń” kursor musi najpierw odjechać od uchwytu
  wejdz(po) { if (this.blok || this.stan !== 'zwiniety') return; this.uch?.classList.add('czeka'); clearTimeout(this.tW); this.tW = setTimeout(() => { this.ustaw('podglad'); po?.(); }, CZEKAJ); }
  wyjdz() { if (this.stan !== 'podglad') return; clearTimeout(this.tZ); this.tZ = setTimeout(() => { if (this.stan === 'podglad' && !(document.activeElement?.type === 'color' && this.sz.contains(document.activeElement))) this.ustaw('zwiniety'); }, ZNIKAJ); }
}
let akt = null, skrz = [];
document.addEventListener('pointermove', e => { for (const s of skrz) if (s.blok && !(s.strefa ?? s.uch).contains(e.target) && !s.sz.contains(e.target)) s.blok = false; }, {passive: true});
document.addEventListener('pointerup', () => { for (const s of skrz) if (s.stan === 'podglad' && s.poza) s.wyjdz(); });
const wewnatrz = (el, e) => !!el && (el.contains(e.target) || e.composedPath?.().includes(el));
document.addEventListener('pointerdown', e => { for (const s of skrz) if (s.stan === 'podglad' && !wewnatrz(s.sz, e) && !wewnatrz(s.karta, e) && !wewnatrz(s.strefa ?? s.uch, e)) s.ustaw('zwiniety'); akt?.klik?.(e); });
const pisze = e => e.target.matches?.('textarea') || e.target.matches?.('input') && e.target.type !== 'range';   // litery w polu tekstowym nie są skrótami
addEventListener('keydown', e => { if ((e.key === 'k' || e.key === 'K') && !e.ctrlKey && !e.metaKey && !e.altKey && !pisze(e)) akt?.punkty?.(); if (e.key === 'Escape') { for (const s of skrz) if (s.stan === 'podglad') s.ustaw('zwiniety'); akt?.esc?.(); }
  if ((e.key === 'p' || e.key === 'P') && !e.ctrlKey && !e.metaKey && !e.altKey && !pisze(e)) { const z = skrz.some(s => s.stan !== 'zwiniety'); for (const s of skrz) s.ustaw(z ? 'zwiniety' : 'staly'); } });

// ---------- kolumna staje pośrodku wolnego miejsca (tylko gdy panel jest przypięty, podgląd nie rusza obrazu)
let dolny = 0, ruch = 0;
window.uklad = {dol: () => 66 + dolny, start: () => wciecia(true)};
function wciecia(odRazu) {
  if (!akt) return; const w = {le: 0, pr: 0, do: 0, go: 0, ...akt.wciecia()}, W = main.clientWidth, H = main.clientHeight, s = window.silnik;
  for (const k of ['le', 'pr', 'do', 'go']) main.style.setProperty('--' + k, w[k] + 'px');
  dolny = w.do; const cel = [w.le / W, w.pr / W, (66 + w.do) / H, w.go / H]; cancelAnimationFrame(ruch);
  if (!s) return; const od = [s.le, s.pr, s.zas, s.go], t0 = performance.now(), ms = odRazu || matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 : 380;
  if (cel.every((c, i) => Math.abs(c - od[i]) < 1e-4)) return;
  const krok = t => { const p = Math.min(1, Math.max(0, (t - t0) / ms)), q = 1 - (1 - p) ** 3; [s.le, s.pr, s.zas, s.go] = od.map((a, i) => a + (cel[i] - a) * q); s.ruszono(); if (p < 1) ruch = requestAnimationFrame(krok); };
  if (ms === 1) krok(t0 + 1); else ruch = requestAnimationFrame(krok);
}
{ const cz = setInterval(() => { if (window.silnik) { clearInterval(cz); wciecia(true); odswiez(); } }, 50); }

// ---------- części wspólne
const WERSJA = '22.12.2026, 13:33';   // odcisk 8019076c39b0; wpisuje narzedzia/oznacz_wersje.py, nie zmieniać ręcznie
const glowa = (t = `<h1>Gemstone Destinatio</h1><small class="wersja" style="display:block;margin-top:3px;font-size:11px;line-height:1.2;font-weight:400;color:var(--mut);white-space:nowrap">wersja ${WERSJA}</small>`) => `<div class="gl"><div style="flex:1">${t}</div><button class="zwin"></button></div>`;
// Ostatni wiersz stopki: „?” rozwija opis obsługi (#info) nad sobą, a „Tryb konstruktora” (D04, K07) to mały przycisk obok.
// Konstruktor włącza też ukryty gest: 5× kliknięcie tytułu; ?konstruktor=1 obsługuje app.js. Zwraca: zmianę napisu po zmianie trybu i chowanie opisu.
const przelaczTryb = () => $(tryb() === 'klient' ? 'trP' : 'trK').click();
function stopkaDolna(sz) {
  const r = el(`<div class="sdol"><button class="pomoc" aria-expanded="false" aria-controls="info" aria-label="Jak obsługiwać" title="Jak obsługiwać">?</button><button class="dkon" role="switch" aria-checked="false"></button></div>`, sz.querySelector('.stopka'));
  const [p, b] = r.children, i = $('info'), pokaz = v => { i.hidden = !v; p.setAttribute('aria-expanded', v); }; let kl = [];
  r.before(i); pokaz(false); p.onclick = () => pokaz(i.hidden); b.onclick = przelaczTryb;
  sz.querySelector('.gl h1').addEventListener('click', () => { const t = performance.now(); kl = [...kl.filter(x => t - x < 2000), t]; if (kl.length >= 5) { kl = []; przelaczTryb(); } });
  return {kon: t => { b.setAttribute('aria-checked', t === 'konstruktor'); b.textContent = t === 'konstruktor' ? 'Zakończ tryb konstruktora' : 'Tryb konstruktora'; }, bezPomocy: () => pokaz(false)};
}
const uchwyt = (gdzie, napis, kl = '') => el(`<div class="uchwyt szklo ${gdzie} ${kl}"><button class="nap" aria-label="${napis}: pokaż na stałe">${ik(I.ust)}<span>${napis}</span></button><button class="pin" aria-label="Pokaż na stałe" title="Pokaż na stałe (klawisz P)">${ik(I.pin)}</button></div>`);
const daj = (cel, ...co) => { for (const c of co) cel.append(typeof c === 'string' ? $(c) ?? S[c] : c); };
const szer = sk => sk.stan === 'staly' ? sk.sz.offsetWidth - 12 : 0;

// ---------- telefon: panel od dołu z rozwijanymi sekcjami
function panel() {
  const kl = 'ciemne';
  const sz = el(`<div class="sz prawy"><div class="cialo szklo ${kl}">${glowa()}<div class="przew">${LISTA.map(k => `<div class="ak${klasa(k)}" data-k="${k}"><button class="akn" aria-expanded="false">${chip(k)}<b>${N[k]}</b><span data-wart="${k}"></span>${ik(I.strz, 's')}</button><div class="akt" hidden></div></div>`).join('')}</div><div class="stopka"></div></div></div>`, U);
  const u = uchwyt('p', 'Ustawienia', kl); U.append(u); daj(sz.querySelector('.gl>div'), 'wym'); daj(sz.querySelector('.stopka'), 'zapis'); daj(sz.querySelector('.przew'), 'plik', 'pobInfo'); const {kon, bezPomocy} = stopkaDolna(sz);
  const otworz = k => { for (const a of sz.querySelectorAll('.ak')) { const o = a.dataset.k === k; a.children[0].setAttribute('aria-expanded', o); a.children[1].hidden = !o; } const a = sz.querySelector(`.ak[data-k="${k}"]`), p = sz.querySelector('.przew'); if (a && a.offsetTop + a.offsetHeight > p.scrollTop + p.offsetTop + p.clientHeight) p.scrollTo({top: a.offsetTop - p.offsetTop - 40}); };
  for (const a of sz.querySelectorAll('.ak')) { a.children[1].append(S[a.dataset.k]); a.children[0].onclick = () => otworz(a.children[1].hidden ? a.dataset.k : ''); }
  otworz('fornir'); const sk = new Skrzydlo(sz, u, 'dol'); skrz = [sk];
  // K10: „Więcej” podnosi panel nad kolumnę (długa lista fornirów), kolumna zostaje tam, gdzie była: wcięcie liczy się z wysokości startowej (45%)
  const wi = el(`<button class="wiecej" aria-expanded="false">${ik(I.gora)}</button>`), rozwin = v => { sz.classList.toggle('duzy', v); main.classList.toggle('pw', v); wi.setAttribute('aria-expanded', v); const t = v ? 'Obniż panel' : 'Podnieś panel wyżej'; wi.title = t; wi.setAttribute('aria-label', t); };
  sz.querySelector('.zwin').before(wi); rozwin(false); wi.onclick = () => rozwin(!sz.classList.contains('duzy')); sk.poZmianie = s => { if (s !== 'staly') rozwin(false); };
  let wys = 0; const startowa = () => { if (!sz.classList.contains('duzy')) wys = sz.offsetHeight; return wys; };
  return {wciecia: () => ({do: sk.stan === 'staly' ? startowa() - 8 : 46}), naTryb: t => { kon(t); otworz(t === 'konstruktor' ? 'wymiary' : 'fornir'); }, esc: bezPomocy};
}
// ---------- komputer: lista części i punkty na kolumnie
function lista() {
  el('<div class="ramka"><span>Tryb konstruktora</span></div>', U);
  const sz = el(`<div class="sz prawy"><div class="cialo szklo ciemne">${glowa()}<button class="przelacz pk" role="switch" title="Klawisz K"><b>Punkty na kolumnie<small>kliknij punkt, aby zmienić część</small></b><i></i></button><div class="przew">${LISTA.map(k => `<button class="wiersz${klasa(k)}" data-k="${k}" aria-expanded="false">${chip(k)}<b>${N[k]}</b><span data-wart="${k}"></span>${ik(I.strz, 's')}</button>`).join('')}</div><div class="stopka"></div></div></div>`, U), u = uchwyt('p', 'Ustawienia', 'ciemne'); U.append(u);
  daj(sz.querySelector('.gl>div'), 'wym'); daj(sz.querySelector('.stopka'), 'zapis', 'plik', 'pobInfo'); const {kon, bezPomocy} = stopkaDolna(sz);
  const P = {maskownica: [0, -1, 0], front: [0, -1, 0], glosniki: [0, -1, 0], fornir: [1, 0, 0], zwrotnica: [0, 0, 1], terminale: [0, 1, .35], nozki: [0, -1, .3], wymiary: [0, 0, 1]};
  const pkt = Object.keys(P).map(k => el(`<button class="pkt niema${klasa(k)}" data-k="${k}" aria-expanded="false" aria-label="${N[k]}"><span>${N[k]}</span></button>`, U));
  const ka = el(`<div class="karta szklo ciemne" hidden><div class="gl"><h2></h2><button class="x" aria-label="Zamknij">${ik(I.x)}</button></div><div class="przew"></div><i class="dziob"></i></div>`, U), kp = ka.querySelector('.przew'); let teraz = '';
  const zamknij = () => { teraz = ''; ka.hidden = true; mag.append(...kp.children); znacz(); if (sk.poza) wy(); wciecia(); }, znacz = () => { for (const b of U.querySelectorAll('.wiersz,.pkt')) b.setAttribute('aria-expanded', b.dataset.k === teraz); };
  // Karta stoi przy swoim wierszu listy, a gdy lista jest zwinięta, przy klikniętym punkcie (po zewnętrznej stronie kolumny). Dziób pokazuje, do czego należy.
  let kotw = null, zLewej = false;
  const ustawKarte = () => { if (ka.hidden) return; const m = main.getBoundingClientRect(), q = kotw.getBoundingClientRect(), w = ka.offsetWidth, h = ka.offsetHeight, pk = kotw.classList.contains('pkt'), cy = q.y - m.y + q.height / 2;
    let x = m.width - sz.offsetWidth - w; if (pk) { const l = q.x - m.x - 12 - w, p = q.right - m.x + 12; x = zLewej && l >= 8 ? l : p + w <= m.width - 8 ? p : Math.max(8, l); }
    const y = Math.max(12, Math.min(m.height - h - 12, cy - 32)); ka.style.left = x + 'px'; ka.style.top = y + 'px'; ka.style.setProperty('--dz', Math.max(18, Math.min(h - 18, cy - y)) + 'px'); ka.classList.toggle('wlewo', pk && x > q.x - m.x); };
  const otworz = (k, b) => { if (k === teraz) return zamknij(); mag.append(...kp.children); kp.append(S[k]); kp.scrollTop = 0; ka.querySelector('h2').textContent = N[k]; ka.hidden = false; teraz = k; znacz();
    kotw = sk.stan === 'zwiniety' ? b : sz.querySelector(`.wiersz[data-k="${k}"]`); if (kotw !== b) kotw.scrollIntoView({block: 'nearest'}); zLewej = b.getBoundingClientRect().x < main.getBoundingClientRect().x + main.clientWidth / 2 - 8; ustawKarte(); wciecia(); };
  sz.querySelector('.przew').addEventListener('scroll', () => { if (kotw && !kotw.classList.contains('pkt')) ustawKarte(); }, {passive: true});
  new ResizeObserver(() => ustawKarte()).observe(ka);
  for (const b of [...sz.querySelectorAll('.wiersz'), ...pkt]) b.onclick = () => otworz(b.dataset.k, b); ka.querySelector('.x').onclick = zamknij;
  const sk = new Skrzydlo(sz, u, 'pr'); sk.karta = ka; sk.poZmianie = s => { if (ka.hidden) return; if (s === 'zwiniety') zamknij(); else { kotw = sz.querySelector(`.wiersz[data-k="${teraz}"]`); ustawKarte(); } }; skrz = [sk]; const wy = sk.wyjdz.bind(sk); sk.wyjdz = () => { if (ka.hidden) wy(); };   // otwarta karta trzyma panel
  const gp = sz.querySelector('.pk'), punktyJak = v => { U.classList.toggle('bez', !v); gp.setAttribute('aria-checked', v); widac = v; try { localStorage.setItem('gws-punkty', v ? '1' : '0'); } catch {} };
  let widac = true; try { widac = localStorage.getItem('gws-punkty') !== '0'; } catch {} punktyJak(widac); gp.onclick = () => punktyJak(!widac);
  // punkty przesuwa pętla z app.js (window.uklad.klatka), więc gdy obraz stoi, one też nie liczą się w kółko
  function punkty(s) {
    const q = konf.stan(), g = q.glebokosc / 2, t = s.mT.uniforms, G = s.bryla, W = main.clientWidth, H = main.clientHeight, [c, n] = [Math.cos(s.widok.obrot), Math.sin(s.widok.obrot)], b = q.szerokosc / 2;
    const zwP = (s.s?.zwrotnica ?? q.zwrotnica) === 'podstawa';   // to, co naprawdę widać (obraz może być lżejszy niż wybór)
    const M = {maskownica: [-b * .5, 0, G.z0 + 70], glosniki: [b * .45, 0, G.zNs + 70], front: [0, 0, G.z0 * .55], fornir: [G.wc - q.wygiecie, q.gruboscF + G.dc * .5, (G.z0 + G.z1) / 2], zwrotnica: [-40, q.gruboscF + G.dc * .55, q.gruboscP + 36], terminale: zwP ? [22, q.gruboscF + G.dc - 36, q.gruboscP + 52] : [22, q.gruboscF + G.dc + 14, G.z0 + 38], nozki: [-b + 24, q.gruboscF / 2, -q.wysNozek * .5], wymiary: [0, g, q.wysokosc]};
    const obr = ([x, y, z], o) => [c * x - n * (y - o), o + n * x + c * (y - o), z], kam = t.uCam.value, dol = t.uDol.value, tan = t.uTan.value, il = (v, a) => v.x * a[0] + v.y * a[1] + v.z * a[2];
    for (const e of pkt) { if (e.dataset.k === 'zwrotnica' && !zwP) { e.classList.add('niema'); continue; } const p = obr(M[e.dataset.k], g), d = [p[0] - kam.x, p[1] - kam.y, p[2] - kam.z]; let nn = P[e.dataset.k]; const z = il(t.uF.value, d), X = (il(t.uR.value, d) / z + dol.x) / tan * H / 2 + W / 2, Y = H / 2 - (il(t.uU.value, d) / z + dol.y) / tan * H / 2;
      const v = obr(nn, 0), dl = Math.hypot(...d), wid = -(v[0] * d[0] + v[1] * d[1] + v[2] * d[2]) / dl / Math.hypot(...nn); e.classList.toggle('niema', z < 50 || wid < .12 || X < 0 || X > W || Y < 0 || Y > H); e.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)`; }
    if (!ka.hidden && kotw.classList.contains('pkt') && !kotw.classList.contains('niema')) ustawKarte();   // karta idzie za punktem, gdy obracasz kolumnę
  }
  window.uklad.klatka = s => { if (s.bryla) punkty(s); }; window.silnik?.naZmiane?.();
  return {wciecia: () => ({pr: szer(sk) + (!ka.hidden && sk.stan === 'staly' && main.clientWidth < 1200 ? ka.offsetWidth : 0)}), naTryb: t => { kon(t); if (t === 'klient' && KON.includes(teraz)) zamknij(); }, esc: () => { zamknij(); bezPomocy(); }, punkty: () => gp.click(), karta: ustawKarte, sprzataj() { window.uklad.klatka = null; },
    klik: e => { if (!ka.hidden && !wewnatrz(ka, e) && !e.composedPath?.().some(n => n?.matches?.('.wiersz,.pkt')) && !e.target.closest?.('.wiersz,.pkt') && e.target.id !== 'plotno') zamknij(); }};
}

// ---------- start: na komputerze lista po prawej, na telefonie panel od dołu
let tel = null;
function buduj() {
  const t = innerWidth < 680; if (t === tel) return; akt?.sprzataj?.(); akt = null; skrz = []; tel = t; main.classList.toggle('tel', t); main.classList.remove('pw'); mag.append(...STALE); U.textContent = '';
  akt = t ? panel() : lista(); odswiez.tryb = null; odswiez(); wciecia();
}
addEventListener('resize', () => { if ((innerWidth < 680) !== tel) buduj(); else { wciecia(true); akt?.karta?.(); } });
buduj();
}
