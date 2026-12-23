import { initStruny } from './struny.js';
import { initSeparatory } from './separatory.js';
import { Proba } from './proba.js';
import { Harfa } from './harfa.js';
import { podepnij, dlaStrun, stan } from './konfigurator.js';
import { jezyk, t, J } from './jezyk.js';
import { TYTUL, UI } from './tresc.mjs';

const $ = (s, e = document) => e.querySelector(s);
const $$ = (s, e = document) => [...e.querySelectorAll(s)];
const html = document.documentElement;
const S = JSON.parse($('#slownik').textContent);
const par = new URLSearchParams(location.search);
const spokojMQ = matchMedia('(prefers-reduced-motion: reduce)');
const zapis = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* bez zapisu też działa */ } },
};

// Harfa: opcjonalna, uruchamiana wyłącznie świadomym kliknięciem w sekcji #wspolpraca.
// W gotowym szkicu milknie automatycznie.
const muzBtn = $('.muzyka');
const harfa = new Harfa();
const stopHarfe = () => {
  if (!muzBtn) return;
  muzBtn.setAttribute('aria-pressed', 'false');
  const lbl = t(UI.muzykaOp);
  muzBtn.setAttribute('aria-label', lbl);
  muzBtn.title = lbl;
  harfa.stop();
};
if (muzBtn) {
  muzBtn.addEventListener('click', () => {
    const gra = muzBtn.getAttribute('aria-pressed') !== 'true';
    muzBtn.setAttribute('aria-pressed', String(gra));
    const lbl = t(gra ? UI.muzykaStop : UI.muzykaOp);
    muzBtn.setAttribute('aria-label', lbl);
    muzBtn.title = lbl;
    if (gra) harfa.start();
    else harfa.stop();
  });
}
document.addEventListener('visibilitychange', () => {
  if (muzBtn && muzBtn.getAttribute('aria-pressed') === 'true') {
    if (document.hidden) harfa.stop();
    else harfa.start();
  }
});

// Przykład współpracy działa zawsze bez WebGL i niezależnie od warstwy strun.
const pro = new Proba($('.proba'));
pro.dzwiek = (u, s) => harfa.dotyk(u, s);
spokojMQ.addEventListener('change', () => { pro.setReducedMotion(spokojMQ.matches); });

// Poziome linie (separatory) zachowują się jak struny po przejściu kursorem lub dotknięciem.
let sepCtrl = null;
try {
  sepCtrl = initSeparatory({ onPluck: (u, s) => harfa.dotyk(u, s) });
} catch {
  /* bez animacji SVG zostają standardowe linie CSS */
}

// Warstwa sześciu poziomych pasm (strun): odizolowana przez try/catch, nie wpływa na formularz ani próbę.
// Kliknięcie lub najechanie na pasmo w kroku 1 synchronizuje się dwukierunkowo z prawdziwymi polami wyboru.
const stageEl = $('[data-struny-stage]');
const wrapEl = $('[data-struny-wrap]');
const canvasEl = $('[data-struny-canvas]');
const rowEls = $$('[data-struny-row]');
let strunyCtrl = null;
let kfRef = null;
const aktualizujKlaseGrafiki = (state) => {
  html.classList.toggle('bez-grafiki', state === 'unavailable');
};
try {
  if (stageEl && wrapEl && canvasEl && rowEls.length === 6) {
    strunyCtrl = initStruny({
      stageEl,
      wrapEl,
      canvasEl,
      rowEls,
      onStateChange: aktualizujKlaseGrafiki,
      onToggleRow: (idx) => kfRef?.przelaczObszar(idx),
      onHoverRow: (idx) => kfRef?.podgladObszaru(idx),
    });
  } else if (stageEl) {
    stageEl.setAttribute('data-struny-state', 'unavailable');
    aktualizujKlaseGrafiki('unavailable');
  }
} catch {
  if (stageEl) stageEl.setAttribute('data-struny-state', 'unavailable');
  aktualizujKlaseGrafiki('unavailable');
}

const currentThemeName = () => (html.dataset.motyw === 'jasna' ? 'light' : 'dark');

// Konfigurator („Szkic rozwiązania”): działa niezależnie od powodzenia grafiki.
const kf = kfRef = podepnij(
  (st, animate) => {
    const first = stan.obszary.length ? stan.obszary[0] : undefined;
    pro.ustaw(first);
    if (stageEl) {
      stageEl.classList.toggle('has-summary', st.step === 'summary');
      stageEl.dataset.activeStep = String(st.step);
    }
    strunyCtrl?.update({
      selected: st.selected,
      hovered: st.hovered,
      focused: null,
      step: st.step,
      completed: st.step === 'summary',
      theme: currentThemeName(),
      animate: !!animate,
    });
    if (st.step === 1 && strunyCtrl) {
      requestAnimationFrame(() => strunyCtrl.resize());
    }
  },
  () => {
    stopHarfe();
  }
);

// Motyw: domyślnie ciemny, jasny wyłącznie na wyraźny wybór lub ?theme=light.
const gm = $('.motyw');
const etMotyw = () => {
  if (!gm) return;
  const e = t(html.dataset.motyw === 'ciemna' ? UI.jasna : UI.ciemna);
  gm.setAttribute('aria-label', e);
  gm.title = e;
};
function motyw(n, pamietaj) {
  html.dataset.motyw = n;
  const tc = $('meta[name=theme-color]');
  if (tc) tc.content = n === 'ciemna' ? '#060f23' : '#f3ece0';
  etMotyw();
  if (pamietaj) zapis.set('gws-motyw', n);
  strunyCtrl?.update({ theme: currentThemeName(), animate: false });
  pro.motyw(n);
}
if (gm) gm.addEventListener('click', () => motyw(html.dataset.motyw === 'ciemna' ? 'jasna' : 'ciemna', true));

// Język: domyślnie PL, obsługa ?lang=en.
function mow(i, pamietaj) {
  jezyk(i, S, TYTUL);
  etMotyw();
  if (muzBtn) {
    const gra = muzBtn.getAttribute('aria-pressed') === 'true';
    const lbl = t(gra ? UI.muzykaStop : UI.muzykaOp);
    muzBtn.setAttribute('aria-label', lbl);
    muzBtn.title = lbl;
  }
  kf.rysuj();
  pro.jezyk();
  if (pamietaj) zapis.set('gws-lang', i ? 'en' : 'pl');
  strunyCtrl?.resize();
}
$$('[data-j]').forEach((b) => b.addEventListener('click', () => mow(+b.dataset.j, true)));

// Nawigacja i menu mobilne (w tym skróty do kosztu, poufności i poczty).
const nav = $('#nav');
const mg = $('.menu-g');
const otworzMenu = (v) => {
  if (!nav || !mg) return;
  nav.classList.toggle('otwarte', v);
  mg.setAttribute('aria-expanded', String(v));
};
if (mg) mg.addEventListener('click', () => otworzMenu(!nav.classList.contains('otwarte')));
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && nav && nav.classList.contains('otwarte')) {
    otworzMenu(false);
    mg?.focus();
  }
});
document.addEventListener('click', (e) => {
  if (nav && !e.target.closest('#nav')) otworzMenu(false);
});

const navLinks = $$('#menu > a[href^="#"]');
const navTargets = navLinks.map((a) => $(a.getAttribute('href')));
const pozycja = () => {
  if (!nav) return;
  nav.classList.toggle('tlo', scrollY > 18);
  const y = innerHeight * 0.35;
  let n = -1;
  navTargets.forEach((c, i) => {
    if (c && c.getBoundingClientRect().top <= y) n = i;
  });
  if (scrollY + innerHeight > html.scrollHeight - 40) n = navLinks.length - 1;
  navLinks.forEach((a, i) => {
    if (i === n) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
  });
};
addEventListener('scroll', pozycja, { passive: true });
pozycja();

// Skróty do FAQ (koszt i poufność): otwierają właściwe pytanie i przewijają do niego.
$$('a[href^="#"]').forEach((a) => {
  a.addEventListener('click', (e) => {
    const c = a.getAttribute('href');
    if (!c || c === '#') return;
    e.preventDefault();
    otworzMenu(false);
    const behavior = spokojMQ.matches ? 'auto' : 'smooth';
    if (c === '#gora' || c === '#rozwiazanie') {
      scrollTo({ top: 0, behavior });
      if (a.classList.contains('skip-link')) {
        const pyt = $('#szkic-form .q-pyt, #szkic-form input, #szkic-form h2');
        pyt?.focus({ preventScroll: true });
      }
      return;
    }
    const target = $(c);
    if (!target) return;
    if (target.tagName === 'DETAILS') {
      target.open = true;
      const sum = target.querySelector('summary');
      target.scrollIntoView({ behavior, block: 'center' });
      sum?.focus({ preventScroll: true });
    } else {
      target.scrollIntoView({ behavior, block: 'start' });
    }
  });
});

// Inicjalny język i motyw z URL lub localStorage.
mow({ pl: 0, en: 1 }[par.get('lang') ?? zapis.get('gws-lang')] ?? 0, false);
motyw(par.get('theme') === 'light' || (!par.has('theme') && zapis.get('gws-motyw') === 'jasna') ? 'jasna' : 'ciemna', false);

// Synchronizacja geometrii strun po załadowaniu kroju Instrument Sans.
document.fonts?.ready?.then(() => {
  strunyCtrl?.update({ ...dlaStrun(), theme: currentThemeName(), animate: false });
  strunyCtrl?.resize();
});
