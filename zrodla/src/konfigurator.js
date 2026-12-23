import { PYTANIA, SZKIC, UI } from './tresc.mjs';
import { t, tn, J } from './jezyk.js';

const $$ = (s, e = document) => [...e.querySelectorAll(s)];
const $ = (s, e = document) => e.querySelector(s);
const ID = PYTANIA.map((p) => p.id);
const PUSTY = () => ({ obszary: [], dane: -1, waga: -1, skala: -1 });
const KLUCZ = 'gws-dobor';
const WN_PREFIX = 'gws-dobor-v1:';

export const stan = PUSTY();
let otwarte = 0; // 0..3: numer pytania; -1: gotowy szkic
let aktywnyOpis = null; // podgląd z hover/focus na kroku 1 (bez zmiany zaznaczenia)
let ostatniWybor = null; // ostatnio zaznaczony obszar na kroku 1

const odp = (id) => (id === 'obszary' ? stan.obszary.length > 0 : stan[id] >= 0);
const pelne = () => ID.every(odp);

export const dlaStrun = () => ({
  selected: [...stan.obszary],
  hovered: otwarte === 0 ? aktywnyOpis : null,
  step: otwarte < 0 ? 'summary' : otwarte + 1,
  tensionProfile: {
    step2: stan.dane,
    step3: stan.waga,
    step4: stan.skala,
  },
});

function zapisz() {
  const maCos = ID.some(odp);
  const payload = JSON.stringify({ ...stan, otwarte });
  try {
    if (maCos) sessionStorage.setItem(KLUCZ, payload);
    else sessionStorage.removeItem(KLUCZ);
  } catch { /* bez sessionStorage też działa */ }
  try {
    if (maCos) window.name = WN_PREFIX + payload;
    else if (typeof window.name === 'string' && window.name.startsWith(WN_PREFIX)) window.name = '';
  } catch { /* bez window.name też działa */ }
}

function wczytaj() {
  let raw = null;
  try { raw = sessionStorage.getItem(KLUCZ); } catch { raw = null; }
  if (!raw) {
    try {
      if (typeof window.name === 'string' && window.name.startsWith(WN_PREFIX)) {
        raw = window.name.slice(WN_PREFIX.length);
      }
    } catch { raw = null; }
  }
  if (!raw) return;
  try {
    const d = JSON.parse(raw);
    const jest = (i, v) => Number.isInteger(v) && v >= 0 && v < PYTANIA[i].opcje.length;
    if (!d || typeof d !== 'object') return;
    stan.obszary = [...new Set(Array.isArray(d.obszary) ? d.obszary : [])].filter((v) => jest(0, v));
    ID.slice(1).forEach((id, i) => { stan[id] = jest(i + 1, d[id]) ? d[id] : -1; });
    if (stan.obszary.length) ostatniWybor = stan.obszary[stan.obszary.length - 1];
    otwarte = pelne()
      ? (d.otwarte === -1 ? -1 : Number.isInteger(d.otwarte) && d.otwarte >= 0 && d.otwarte < ID.length ? d.otwarte : -1)
      : (Number.isInteger(d.otwarte) && d.otwarte >= 0 && d.otwarte < ID.length ? d.otwarte : Math.max(0, ID.findIndex((x) => !odp(x))));
  } catch {
    Object.assign(stan, PUSTY());
    otwarte = 0;
  }
}

const mala = (s) => (s[0].toLowerCase() + s.slice(1)).replace(' ai', ' AI');

export function szkic() {
  const O = PYTANIA[0].opcje;
  const wyb = stan.obszary.map((i) => t(O[i][0]));
  const E = SZKIC.etyk.map(t);
  const lista = [
    [E[0], wyb.join(', ') + '.'],
    [E[1], t(SZKIC.dane[stan.dane])],
    [E[2], t(SZKIC.waga[stan.waga])],
    [E[3], t(SZKIC.skala[stan.skala])],
  ];
  const proba = (wyb.length === 1 ? t(SZKIC.jeden) : t(SZKIC.kilka).replace('{x}', mala(wyb[0]))) + ' ' + t(SZKIC.rozmowa);
  const tekst = `${t(SZKIC.naglowek)}\n\n${lista.map(([a, b]) => `${a}: ${b}`).join('\n')}\n\n${proba}\n\n${t(SZKIC.opis)}`;
  const temat = t(UI.tematSzkicu);
  const mailto = `mailto:biuro@gws.pl?subject=${encodeURIComponent(temat)}&body=${encodeURIComponent(tekst)}`;
  return { lista, proba, tekst, temat, mailto };
}

function tekstPoprzednich() {
  const cz = [];
  if (otwarte > 0 && stan.obszary.length) {
    cz.push(`${t(UI.podsumZakres)}: ${stan.obszary.map((i) => t(PYTANIA[0].opcje[i][0])).join(', ')}`);
  }
  if (otwarte > 1 && stan.dane >= 0) {
    cz.push(`${t(UI.podsumDane)}: ${t(PYTANIA[1].opcje[stan.dane][0])}`);
  }
  if (otwarte > 2 && stan.waga >= 0) {
    cz.push(`${t(UI.podsumWaga)}: ${t(PYTANIA[2].opcje[stan.waga][0])}`);
  }
  return cz;
}

export function podepnij(zmiana, onComplete) {
  const f = $('#szkic-form');
  if (!f) return { rysuj() {}, ustaw() {} };

  const hintEl = $('[data-struny-hint]', f);
  const ctaWrap = $('.kf-cta-wrap', f);
  const dalejBtn = $('.btn-dalej', f);
  const wsteczBtn = $('.btn-wstecz', f);
  const opisBox = $('.kf-opis', f);
  const opisTyt = $('.kf-opis-tyt', f);
  const opisTxt = $('.kf-opis-txt', f);
  const popEl = $('.kf-poprzednie', f);
  const szkicEl = $('.szkic', f);
  const szLista = $('.sz-lista', f);
  const szProba = $('.sz-proba', f);
  const szPodglad = $('.sz-podglad-tekst', f);
  const szTemat = $('.sz-temat-val', f);
  const szMailto = $('.sz-mailto', f);
  const szKopia = $('.sz-kopia', f);
  const szStatus = $('.sz-status', f);
  const krokInfo = $('.kf-krok-info', f);
  const qList = $$('.q', f);

  let copyTimer = 0;

  const rysujOpisObszaru = () => {
    if (otwarte !== 0) {
      opisBox.hidden = true;
      return;
    }
    const idx = aktywnyOpis !== null
      ? aktywnyOpis
      : (stan.obszary.length ? (stan.obszary.includes(ostatniWybor) ? ostatniWybor : stan.obszary[stan.obszary.length - 1]) : null);
    if (idx === null || !PYTANIA[0].opcje[idx]) {
      opisBox.hidden = true;
      opisTyt.textContent = '';
      opisTxt.textContent = '';
      return;
    }
    opisTyt.textContent = tn(PYTANIA[0].opcje[idx][0]);
    opisTxt.textContent = tn(PYTANIA[0].opcje[idx][1]);
    opisBox.hidden = false;
  };

  const rysuj = (animate = false) => {
    const kon = pelne() && otwarte < 0;
    const step1 = otwarte === 0;
    const maWybor = odp(ID[Math.max(0, otwarte)]);

    f.dataset.krok = kon ? 'summary' : String(otwarte + 1);
    f.classList.toggle('jest-wybor', step1 && stan.obszary.length > 0);
    f.classList.toggle('jest-summary', kon);

    // Wkrocz w stan A1 / A2 / kroki 2-4 / podsumowanie
    qList.forEach((q, i) => {
      const id = ID[i];
      const aktywne = !kon && i === otwarte;
      q.hidden = !aktywne;
      q.classList.toggle('otwarte', aktywne);
      $$('input', q).forEach((inp) => {
        inp.checked = id === 'obszary' ? stan.obszary.includes(+inp.value) : stan[id] === +inp.value;
        const row = inp.closest('[data-struny-row], .op-radio');
        if (row) row.classList.toggle('is-checked', inp.checked);
      });
    });

    // Krok info i podsumowanie poprzednich odpowiedzi
    if (kon || step1) {
      krokInfo.hidden = true;
      popEl.hidden = true;
      popEl.replaceChildren();
    } else {
      krokInfo.hidden = false;
      krokInfo.textContent = `${t(UI.krok)} ${otwarte + 1} ${t(UI.z)} ${ID.length}`;
      const pop = tekstPoprzednich();
      popEl.hidden = pop.length === 0;
      popEl.replaceChildren(...pop.map((line) => {
        const span = document.createElement('span');
        span.textContent = line;
        return span;
      }));
    }

    // Instrukcja strun: widoczna tylko w A1 (krok 1 bez wyboru)
    if (hintEl) hintEl.hidden = kon || !(step1 && stan.obszary.length === 0);

    // Przycisk Dalej: ukryty w A1 przed wyborem (A1 rule!), widoczny w A2 oraz krokach 2-4
    const pokazDalej = !kon && (!step1 || stan.obszary.length > 0);
    ctaWrap.hidden = kon || (!pokazDalej && aktywnyOpis === null);
    dalejBtn.hidden = !pokazDalej;
    dalejBtn.disabled = !maWybor;
    const dalejTxt = $('.btn-dalej-txt', dalejBtn);
    if (dalejTxt) dalejTxt.textContent = otwarte === ID.length - 1 ? t(UI.doSzkicu) : t(UI.dalej);
    wsteczBtn.hidden = kon || step1;

    rysujOpisObszaru();

    // Podsumowanie (szkic)
    szkicEl.hidden = !kon;
    if (kon) {
      const s = szkic();
      szLista.replaceChildren(...s.lista.flatMap(([k, v]) => {
        const dt = document.createElement('dt');
        dt.textContent = k;
        const dd = document.createElement('dd');
        dd.textContent = v;
        return [dt, dd];
      }));
      szProba.textContent = s.proba;
      szTemat.textContent = s.temat;
      szPodglad.value = s.tekst;
      szPodglad.style.height = 'auto';
      szPodglad.style.height = `${Math.max(236, szPodglad.scrollHeight + 6)}px`;
      szMailto.setAttribute('href', s.mailto);
      onComplete?.();
    } else {
      szStatus.textContent = '';
      szStatus.className = 'sz-status';
      szKopia.textContent = t(UI.kopiuj);
    }

    zapisz();
    zmiana?.(dlaStrun(), animate);
  };

  const przewinDo = (el) => {
    if (!el) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const r = el.getBoundingClientRect();
    const headerH = window.innerWidth < 768 ? 72 : 124;
    if (r.top < headerH || r.bottom > window.innerHeight - 24) {
      scrollTo({
        top: Math.max(0, scrollY + r.top - headerH - 12),
        behavior: reduced ? 'auto' : 'smooth',
      });
    }
  };

  const idz = (i, animate = true) => {
    otwarte = i;
    aktywnyOpis = null;
    rysuj(animate);
    const cel = i < 0 ? $('h2', szkicEl) : $('.q-pyt', qList[i]);
    if (cel) {
      cel.focus({ preventScroll: true });
      przewinDo(cel);
    }
  };

  f.addEventListener('change', (e) => {
    const n = e.target;
    if (!(n instanceof HTMLInputElement)) return;
    const id = n.name.replace('kf-', '');
    const v = +n.value;
    if (id === 'obszary') {
      if (n.checked) {
        if (!stan.obszary.includes(v)) stan.obszary = [...stan.obszary, v];
        ostatniWybor = v;
      } else {
        stan.obszary = stan.obszary.filter((x) => x !== v);
        if (ostatniWybor === v) ostatniWybor = stan.obszary.length ? stan.obszary[stan.obszary.length - 1] : null;
        if (stan.obszary.length === 0) aktywnyOpis = null;
      }
    } else {
      stan[id] = v;
    }
    rysuj(true);
  });

  // Hover (mysz) i fokus klawiatury na wierszach kroku 1 pokazują opis bez zmiany zaznaczenia
  const rowsWrap = $('[data-struny-rows]', f);
  if (rowsWrap) {
    rowsWrap.addEventListener('pointerover', (e) => {
      if (e.pointerType !== 'mouse' || otwarte !== 0) return;
      const row = e.target.closest('[data-struny-row]');
      if (!row) return;
      const idx = +row.dataset.strunyRow;
      if (idx !== aktywnyOpis) {
        aktywnyOpis = idx;
        rysujOpisObszaru();
        ctaWrap.hidden = false;
        zmiana?.(dlaStrun(), false);
      }
    });
    rowsWrap.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'mouse' || otwarte !== 0) return;
      if (aktywnyOpis !== null) {
        aktywnyOpis = null;
        rysujOpisObszaru();
        ctaWrap.hidden = stan.obszary.length === 0;
        zmiana?.(dlaStrun(), false);
      }
    });
    rowsWrap.addEventListener('focusin', (e) => {
      if (otwarte !== 0) return;
      if (!(e.target instanceof Element) || !e.target.matches(':focus-visible')) return;
      const row = e.target.closest('[data-struny-row]');
      if (!row) return;
      const idx = +row.dataset.strunyRow;
      if (idx !== aktywnyOpis) {
        aktywnyOpis = idx;
        rysujOpisObszaru();
        ctaWrap.hidden = false;
        zmiana?.(dlaStrun(), false);
      }
    });
    rowsWrap.addEventListener('focusout', (e) => {
      if (otwarte !== 0) return;
      if (!rowsWrap.contains(e.relatedTarget)) {
        aktywnyOpis = null;
        rysujOpisObszaru();
        ctaWrap.hidden = stan.obszary.length === 0;
        zmiana?.(dlaStrun(), false);
      }
    });
  }

  f.addEventListener('click', (e) => {
    if (e.target.closest('.btn-dalej')) {
      if (!odp(ID[otwarte])) return;
      const next = otwarte + 1;
      idz(next < ID.length ? next : (pelne() ? -1 : Math.max(0, ID.findIndex((x) => !odp(x)))), true);
      return;
    }
    if (e.target.closest('.btn-wstecz')) {
      if (otwarte > 0) idz(otwarte - 1, true);
      return;
    }
    if (e.target.closest('.sz-zmien')) {
      idz(0, true);
      return;
    }
    if (e.target.closest('.sz-reset')) {
      Object.assign(stan, PUSTY());
      ostatniWybor = null;
      aktywnyOpis = null;
      idz(0, true);
      return;
    }
    if (e.target.closest('.sz-kopia')) {
      const tekst = szkic().tekst;
      clearTimeout(copyTimer);
      const pokazSukces = () => {
        szKopia.textContent = t(UI.skopiowano);
        szStatus.textContent = t(UI.skopiowano);
        szStatus.className = 'sz-status is-ok';
        copyTimer = setTimeout(() => {
          szKopia.textContent = t(UI.kopiuj);
        }, 2400);
      };
      const pokazBlad = () => {
        szKopia.textContent = t(UI.kopiuj);
        szStatus.textContent = t(UI.kopiujBlad);
        szStatus.className = 'sz-status is-err';
        try {
          szPodglad.focus({ preventScroll: true });
          szPodglad.select();
          szPodglad.setSelectionRange(0, szPodglad.value.length);
        } catch { /* pole i tak pozostaje dostępne do ręcznego zaznaczenia */ }
      };
      const fallbackExec = () => {
        let ta = null;
        try {
          ta = document.createElement('textarea');
          ta.value = tekst;
          ta.setAttribute('readonly', '');
          ta.style.position = 'fixed';
          ta.style.top = '-9999px';
          ta.style.left = '-9999px';
          document.body.append(ta);
          ta.select();
          ta.setSelectionRange(0, tekst.length);
          const ok = typeof document.execCommand === 'function' && document.execCommand('copy') === true;
          ta.remove();
          ta = null;
          if (ok) {
            szKopia.focus({ preventScroll: true });
            pokazSukces();
          } else {
            pokazBlad();
          }
        } catch {
          if (ta) ta.remove();
          pokazBlad();
        }
      };

      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        try {
          Promise.resolve(navigator.clipboard.writeText(tekst)).then(pokazSukces, fallbackExec);
        } catch {
          fallbackExec();
        }
      } else {
        fallbackExec();
      }
    }
  });

  const podgladObszaru = (idx) => {
    if (otwarte !== 0) return;
    const norm = Number.isInteger(idx) && idx >= 0 && idx < PYTANIA[0].opcje.length ? idx : null;
    if (rowsWrap) {
      $$('[data-struny-row]', rowsWrap).forEach((row) => {
        row.classList.toggle('is-struny-hover', norm !== null && +row.dataset.strunyRow === norm);
      });
    }
    if (norm === aktywnyOpis) return;
    aktywnyOpis = norm;
    rysujOpisObszaru();
    ctaWrap.hidden = stan.obszary.length === 0 && aktywnyOpis === null;
  };

  const przelaczObszar = (idx) => {
    if (otwarte !== 0) return;
    if (!Number.isInteger(idx) || idx < 0 || idx >= PYTANIA[0].opcje.length) return;
    const input = $(`#obszar-${idx}`, f);
    if (!input) return;
    input.checked = !input.checked;
    if (input.checked) {
      if (!stan.obszary.includes(idx)) stan.obszary = [...stan.obszary, idx];
      ostatniWybor = idx;
    } else {
      stan.obszary = stan.obszary.filter((x) => x !== idx);
      if (ostatniWybor === idx) ostatniWybor = stan.obszary.length ? stan.obszary[stan.obszary.length - 1] : null;
      if (stan.obszary.length === 0) aktywnyOpis = null;
    }
    rysuj(true);
  };

  wczytaj();
  rysuj(false);

  return {
    rysuj: () => rysuj(false),
    podgladObszaru,
    przelaczObszar,
    ustaw(o, ot) {
      Object.assign(stan, PUSTY(), o);
      ostatniWybor = stan.obszary.length ? stan.obszary[stan.obszary.length - 1] : null;
      otwarte = ot ?? (pelne() ? -1 : Math.max(0, ID.findIndex((x) => !odp(x))));
      rysuj(false);
    },
  };
}
