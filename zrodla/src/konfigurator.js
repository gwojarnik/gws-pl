import { PYTANIA, SZKIC, UI } from './tresc.mjs';
import { t, J } from './jezyk.js';
const $$ = (s, e = document) => [...e.querySelectorAll(s)], $ = (s, e = document) => e.querySelector(s);
const ID = PYTANIA.map((p) => p.id), PUSTY = () => ({ obszary: [], dane: -1, waga: -1, skala: -1 });
export const stan = PUSTY(); let otwarte = 0;                 // otwarte: numer pytania albo -1, gdy widać szkic
const odp = (id) => (id === 'obszary' ? stan.obszary.length > 0 : stan[id] >= 0), pelne = () => ID.every(odp);
export const dlaSceny = () => ({ obszary: PYTANIA[0].opcje.map((_, i) => (stan.obszary.includes(i) ? 1 : 0)), dane: stan.dane, waga: stan.waga, skala: stan.skala, ile: ID.filter(odp).length, otwarte });
// Odpowiedzi żyją tyle co otwarta karta: przetrwają zajrzenie do polityki prywatności, a znikają po zamknięciu karty albo po „zacznij od nowa".
const KLUCZ = 'gws-dobor', zapisz = () => { try { if (ID.some(odp)) sessionStorage.setItem(KLUCZ, JSON.stringify({ ...stan, otwarte })); else sessionStorage.removeItem(KLUCZ); } catch { /* bez zapisu też działa */ } };
function wczytaj() {
  try {
    const d = JSON.parse(sessionStorage.getItem(KLUCZ)), jest = (i, v) => Number.isInteger(v) && v >= 0 && v < PYTANIA[i].opcje.length; if (!d) return;
    stan.obszary = [...new Set(d.obszary)].filter((v) => jest(0, v)); ID.slice(1).forEach((id, i) => { stan[id] = jest(i + 1, d[id]) ? d[id] : -1; });
    otwarte = pelne() ? -1 : Number.isInteger(d.otwarte) && d.otwarte >= 0 && d.otwarte < ID.length ? d.otwarte : ID.findIndex((x) => !odp(x));
  } catch { Object.assign(stan, PUSTY()); otwarte = 0; }
}
const mala = (s) => (s[0].toLowerCase() + s.slice(1)).replace(' ai', ' AI');
const odmiana = (n) => (J.i ? n + ' areas' : n < 5 ? n + ' obszary' : n + ' obszarów');
export function szkic() {
  const O = PYTANIA[0].opcje, wyb = stan.obszary.map((i) => t(O[i][0])), E = SZKIC.etyk.map(t);
  const lista = [[E[0], wyb.join(', ') + '.'], [E[1], t(SZKIC.dane[stan.dane])], [E[2], t(SZKIC.waga[stan.waga])], [E[3], t(SZKIC.skala[stan.skala])]];
  const proba = (wyb.length === 1 ? t(SZKIC.jeden) : t(SZKIC.kilka).replace('{x}', mala(wyb[0]))) + ' ' + t(SZKIC.rozmowa);
  return { lista, proba, tekst: `${t(SZKIC.naglowek)}\n\n${lista.map(([a, b]) => a + ': ' + b).join('\n')}\n\n${proba}\n\n${t(SZKIC.opis)}` };
}
// nazwa części strun: obszar albo pytanie z wybraną odpowiedzią
export const odpowiedz = (z) => { const p = z > 5 && PYTANIA[z - 5]; return p && stan[p.id] >= 0 ? t(p.opcje[stan[p.id]][0]) : ''; };
export function podepnij(zmiana, podpis) {
  const f = $('.kf');
  const rysuj = () => {
    const s = pelne() ? szkic() : null, kon = !!s && otwarte < 0;
    $$('.q', f).forEach((q, i) => {
      const id = ID[i], o = i === otwarte; q.classList.toggle('otwarte', o); q.classList.toggle('gotowe', odp(id)); $('.q-tyt', q).setAttribute('aria-expanded', o); $('.q-tresc', q).inert = !o; $('.dalej', q).disabled = !odp(id);
      $('.q-odp', q).textContent = !odp(id) ? '' : id === 'obszary' ? (stan.obszary.length === 1 ? t(PYTANIA[0].opcje[stan.obszary[0]][0]) : odmiana(stan.obszary.length)) : t(PYTANIA[i].opcje[stan[id]][0]);
      $$('input', q).forEach((n) => { n.checked = id === 'obszary' ? stan.obszary.includes(+n.value) : stan[id] === +n.value; });
    });
    $('.szkic', f).hidden = !kon; f.classList.toggle('pelne', kon); if (s) { $('.sz-lista', f).innerHTML = s.lista.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join(''); $('.sz-proba', f).textContent = s.proba; }
    zapisz(); zmiana(dlaSceny());
  };
  const przewin = (el) => { const b = f.getBoundingClientRect(), g = innerWidth < 860 ? innerHeight * .38 + 66 : 88; if (el && b.top < g - 4) requestAnimationFrame(() => scrollTo({ top: scrollY + f.getBoundingClientRect().top - g, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })); };
  const idz = (i) => { otwarte = i; rysuj(); const c = i < 0 ? $('.szkic h2', f) : $(`.q:nth-of-type(${i + 1}) input:checked, .q:nth-of-type(${i + 1}) input`, f); c?.focus({ preventScroll: true }); przewin(c); };
  f.addEventListener('change', (e) => {
    const n = e.target, id = n.name.replace('kf-', ''), v = +n.value; if (id === 'obszary') stan.obszary = n.checked ? [...stan.obszary, v] : stan.obszary.filter((x) => x !== v); else stan[id] = v;
    rysuj(); if (n.checked) podpis?.(id === 'obszary' ? v : 5 + ID.indexOf(id));
  });
  f.addEventListener('click', (e) => {
    const ty = e.target.closest('.q-tyt'); if (ty) { const i = $$('.q', f).indexOf(ty.closest('.q')); otwarte = otwarte === i ? (pelne() ? -1 : i) : i; rysuj(); return; }
    // „Dalej" jest w każdej sekcji i zawsze prowadzi do następnej
    if (e.target.closest('.dalej')) { const i = otwarte + 1; idz(i < ID.length ? i : pelne() ? -1 : ID.findIndex((x) => !odp(x))); }
    if (e.target.closest('.sz-zmien')) idz(0);
    if (e.target.closest('.sz-reset')) { Object.assign(stan, PUSTY()); idz(0); }
    const k = e.target.closest('.sz-kopia'); if (k) { const ok = () => { k.textContent = t(UI.skopiowano); setTimeout(() => { k.textContent = t(UI.kopiuj); }, 2200); }, T = szkic().tekst; (navigator.clipboard?.writeText(T) ?? Promise.reject()).then(ok, () => { const a = document.createElement('textarea'); a.value = T; document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); k.focus(); ok(); }); }
  });
  // kliknięcie w struny obszaru działa jak zaznaczenie opcji w panelu
  const przelacz = (z) => { const jest = stan.obszary.includes(z); stan.obszary = jest ? stan.obszary.filter((x) => x !== z) : [...stan.obszary, z]; otwarte = 0; rysuj(); if (!jest) podpis?.(z); };
  wczytaj(); rysuj(); return { rysuj, przelacz, ustaw(o, ot) { Object.assign(stan, PUSTY(), o); otwarte = ot ?? (pelne() ? -1 : ID.findIndex((x) => !odp(x))); rysuj(); } };
}
