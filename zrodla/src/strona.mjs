import * as T from './tresc.mjs';

export const SLOWNIK = [];
const nr = (p) => SLOWNIK.push(p) - 1;
const x = (p) => ` data-t="${nr(p)}">${p[0]}`;
const at = (a, p) => ` ${a}="${p[0]}" data-ta="${a}:${nr(p)}"`;
const U = T.UI;

export const NK = ' target="_blank" rel="noopener" aria-describedby="nk"';
export const znak = '<svg viewBox="0 0 32 32" aria-hidden="true"><g stroke="currentColor" stroke-width="1.4" opacity=".55"><path d="M8 9 23 6.5M8 9 9.5 23M23 6.5 22.5 22M9.5 23 22.5 22M8 9 22.5 22"/></g><circle cx="8" cy="9" r="2.6" fill="currentColor"/><circle cx="23" cy="6.5" r="2.1" fill="currentColor"/><circle cx="9.5" cy="23" r="2.1" fill="currentColor"/><circle cx="22.5" cy="22" r="4" fill="var(--mark-dot)"/></svg>';

const skip = `<a class="skip-link" href="#rozwiazanie"${x(U.przejdzDoSzkicu)}</a>`;

const nav = `<header class="nav" id="nav"><div class="nav-inner">
  <a class="znak" href="#gora">${znak}<span>gws.pl</span></a>
  <nav id="menu"${at('aria-label', U.menu)}>
    ${T.MENU.map(([h, p]) => `<a href="${h}"${x(p)}</a>`).join('')}
    <div class="menu-skroty">
      <a href="#faq-0" data-faq-jump="0"><span${x(U.skrotKoszt)}</span> <span aria-hidden="true">↘</span></a>
      <a href="#faq-1" data-faq-jump="1"><span${x(U.skrotDane)}</span> <span aria-hidden="true">↘</span></a>
      <a href="mailto:biuro@gws.pl">biuro@gws.pl <span aria-hidden="true">↗</span></a>
    </div>
  </nav>
  <div class="narz">
    <div class="jezyk" role="group"${at('aria-label', U.jezyk)}>
      <button type="button" data-j="0" lang="pl" aria-pressed="true">PL</button>
      <button type="button" data-j="1" lang="en" aria-pressed="false">EN</button>
    </div>
    <button type="button" class="motyw" aria-label="${U.jasna[0]}" title="${U.jasna[0]}"><svg viewBox="0 0 20 20" aria-hidden="true"><path class="ks" d="M15.8 12.1A6.6 6.6 0 0 1 7.9 4.2 6.6 6.6 0 1 0 15.8 12.1Z"/><g class="sl"><circle cx="10" cy="10" r="3.4"/><path d="M10 1.8v2M10 16.2v2M1.8 10h2M16.2 10h2M4.2 4.2l1.4 1.4M14.4 14.4l1.4 1.4M4.2 15.8l1.4-1.4M14.4 5.6l1.4-1.4"/></g></svg></button>
    <span class="nav-div" aria-hidden="true"></span>
    <button type="button" class="menu-g" aria-expanded="false" aria-controls="menu"${x(U.menu)}</button>
  </div>
</div></header>`;

const pytanieObszary = () => {
  const p = T.PYTANIA[0];
  return `<fieldset class="q q-obszary otwarte" data-q="obszary">
    <legend class="q-pyt" tabindex="-1"${x(p.q)}</legend>
    <ul class="a-opcje" data-struny-rows>
      ${p.opcje.map(([a, b], j) => `<li data-struny-row="${j}">
        <label class="op" for="obszar-${j}">
          <input type="checkbox" id="obszar-${j}" name="kf-obszary" value="${j}" aria-describedby="obszar-desc-${j}">
          <span class="cb" data-struny-anchor aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M3.2 8.4 6.5 11.6 12.8 4.8"/></svg></span>
          <span class="op-txt"${x(a)}</span>
          <span class="sr-only" id="obszar-desc-${j}"${x(b)}</span>
        </label>
      </li>`).join('')}
    </ul>
  </fieldset>`;
};

const pytanieRadio = (p) => `<fieldset class="q q-radio" data-q="${p.id}" role="radiogroup" hidden>
  <legend class="q-pyt" tabindex="-1"${x(p.q)}</legend>
  <ul class="op-radio-lista">
    ${p.opcje.map(([a, b], j) => `<li class="op-radio">
      <label class="op op-r" for="${p.id}-${j}">
        <input type="radio" id="${p.id}-${j}" name="kf-${p.id}" value="${j}">
        <span class="cb cb-radio" aria-hidden="true"></span>
        <span class="op-r-txt">
          <b${x(a)}</b>
          <small${x(b)}</small>
        </span>
      </label>
    </li>`).join('')}
  </ul>
</fieldset>`;

const formSzkic = `<form class="kf" id="szkic-form"${at('aria-label', U.doborEt)} onsubmit="return false">
  <p class="eyebrow eyebrow-szkic"><span${x(U.szkicEtyk)}</span></p>
  <div class="kf-meta">
    <span class="kf-krok-info" hidden></span>
    <div class="kf-poprzednie" hidden></div>
  </div>
  ${pytanieObszary()}
  ${T.PYTANIA.slice(1).map(pytanieRadio).join('')}
  <div class="kf-dol">
    <p class="kf-hint" data-struny-hint${x(U.dobor)}</p>
    <div class="kf-cta-wrap" hidden>
      <div class="kf-btns">
        <button type="button" class="btn-wstecz" hidden><span aria-hidden="true">←</span> <span${x(U.wstecz)}</span></button>
        <button type="button" class="btn-dalej" hidden disabled><span class="btn-dalej-txt"${x(U.dalej)}</span> <span aria-hidden="true">→</span></button>
      </div>
      <div class="kf-opis" aria-live="polite" hidden>
        <strong class="kf-opis-tyt"></strong>
        <span class="kf-opis-txt"></span>
      </div>
    </div>
  </div>
  <div class="szkic" hidden aria-live="polite">
    <h2 tabindex="-1"${x(U.gotowe)}</h2>
    <dl class="sz-lista"></dl>
    <p class="sz-proba"></p>
    <div class="sz-podglad">
      <div class="sz-podglad-nag">${`<span${x(U.podgladWiadomosci)}</span>`}</div>
      <div class="sz-podglad-meta">
        <span><b${x(U.adresat)}</b>: biuro@gws.pl</span>
        <span><b${x(U.temat)}</b>: <span class="sz-temat-val">${U.tematSzkicu[0]}</span></span>
      </div>
      <label class="sr-only" for="sz-podglad-tekst"${x(U.podgladWiadomosci)}</label>
      <textarea id="sz-podglad-tekst" class="sz-podglad-tekst" readonly rows="8"></textarea>
    </div>
    <div class="sz-cta">
      <a class="btn-dalej sz-mailto" href="mailto:biuro@gws.pl"><span${x(U.otworzMail)}</span> <span aria-hidden="true">↗</span></a>
      <button type="button" class="btn-sec sz-kopia"${x(U.kopiuj)}</button>
    </div>
    <p class="sz-status" role="status" aria-live="polite"></p>
    <p class="sz-dop"><span${x(U.wklej)}</span> <a href="mailto:biuro@gws.pl">biuro@gws.pl</a>.</p>
    <p class="sz-uw"><button type="button" class="sz-zmien"${x(U.zmien)}</button> <span${x(U.albo)}</span> <button type="button" class="sz-reset"${x(U.reset)}</button>. <span${x(U.uw)}</span></p>
  </div>
</form>`;

const poz = ([a, b]) => `<li class="d-poz"><h4${x(a)}</h4><p${x(b)}</p></li>`;

export const strona = `${skip}${nav}<main id="gora">
  <section class="hero" id="rozwiazanie">
    <div class="hero-inner a-struny-stage" data-struny-stage data-struny-state="ready">
      <div class="hero-autor">
        <p class="eyebrow"><span${x(U.autor)}</span></p>
        <h1><span class="h1-l1"${x(U.h1L1)}</span> <span class="h1-l2"${x(U.h1L2)}</span></h1>
        <p class="hero-lead"${x(U.pod)}</p>
        <p class="hero-free hero-free-desk"${x(U.bezOplat)}</p>
      </div>
      <div class="hero-szkic">
        ${formSzkic}
        <p class="hero-free hero-free-mob"${x(U.bezOplat)}</p>
      </div>
      <div class="a-struny-wrap" data-struny-wrap aria-hidden="true">
        <canvas class="a-struny-canvas" data-struny-canvas></canvas>
      </div>
      <div class="hero-skroty">
        <div class="hero-skroty-l">
          <a href="#faq-0" data-faq-jump="0"><span${x(U.skrotKoszt)}</span> <span aria-hidden="true">↘</span></a>
          <a href="#faq-1" data-faq-jump="1"><span${x(U.skrotDane)}</span> <span aria-hidden="true">↘</span></a>
        </div>
        <a class="hero-mail" href="mailto:biuro@gws.pl">biuro@gws.pl <span aria-hidden="true">↗</span></a>
      </div>
    </div>
  </section>

  <section class="sekcja proba" id="wspolpraca">
    <div class="sekcja-inner proba-grid">
      <div class="pr-glowa">
        <h2${x(U.proba)}</h2>
        <p><span${x(U.probaPod[0])}</span> <span class="etyk"${x(T.POKAZ.etyk)}</span> <span${x(U.probaPod[1])}</span></p>
      </div>
      <ol class="pr-kroki">${T.PROBA.map(([a, b], i) => `<li><button type="button" class="pr-krok" data-k="${i}"><b${x(a)}</b><span${x(b)}</span></button></li>`).join('')}</ol>
      <div class="pokaz">
        <div class="pk-gora">
          <div class="pk-rzad">
            <div class="pk-wybor" role="group"${at('aria-label', T.POKAZ.wybor)}>${T.PRZYKLADY.map((p, i) => `<button type="button" data-p="${i}" aria-pressed="${!i}"${x(p.nazwa)}</button>`).join('')}</div>
            <div class="pk-narz">
              <button type="button" class="muzyka" aria-pressed="false" aria-label="${U.muzykaOp[0]}" title="${U.muzykaOp[0]}">
                <svg class="nuta" viewBox="0 0 18 18" aria-hidden="true"><path d="M7 13.6V3.4l8-1.6v9.9"/><ellipse cx="4.9" cy="13.7" rx="2.2" ry="1.8"/><ellipse cx="12.9" cy="11.8" rx="2.2" ry="1.8"/></svg>
                <span class="muzyka-txt"${x(U.muzyka)}</span>
              </button>
              <button type="button" class="pk-znowu" hidden${x(T.POKAZ.znowu)}</button>
            </div>
          </div>
          <p class="pk-pyt"></p>
        </div>
        <div class="pk-zrodla" aria-hidden="true"><span></span><span></span><span></span><span></span></div>
        <div class="pk-plotno"><button type="button" class="btn-dalej pk-start"${x(T.POKAZ.start)}</button></div>
        <div class="pk-war" role="group"${at('aria-label', T.POKAZ.wariantyEtyk)}><button type="button"></button><button type="button"></button><button type="button"></button><button type="button"></button></div>
        <div class="pk-dol"><p class="pk-op" aria-live="polite"></p><ul class="pk-fakty"></ul></div>
      </div>
      <p class="drobne"><span${x(T.POKAZ.uw)}</span> <span${x(U.probaUw)}</span></p>
    </div>
  </section>

  <section class="sekcja stol">
    <div class="sekcja-inner">
      <h2${x(U.stol)}</h2>
      <ul class="st-warstwy">${T.STOL.map(([a, b]) => `<li><h3${x(a)}</h3><p${x(b)}</p></li>`).join('')}</ul>
    </div>
  </section>

  <section class="sekcja doradztwo" id="doradztwo">
    <div class="sekcja-inner">
      <div class="d-glowa"><h2${x(U.doradztwo)}</h2><p${x(U.doradztwoPod)}</p></div>
      <div class="d-kol">
        <div><h3${x(U.strat)}</h3><ul class="d-lista">${T.STRATEGIA.map(poz).join('')}</ul></div>
        <div><h3${x(U.prakt)}</h3><div class="d-lista">${T.PRAKTYKA.map(([a, b, c, d]) => `<details class="d-poz"><summary><h4${x(a)}</h4><p${x(b)}</p></summary><dl><dt${x(U.dlaKogo)}</dt><dd${x(c)}</dd><dt${x(U.forma)}</dt><dd${x(d)}</dd></dl></details>`).join('')}</div></div>
      </div>
    </div>
  </section>

  <section class="sekcja pytania" id="pytania">
    <div class="sekcja-inner pytania-grid">
      <h2${x(U.pytania)}</h2>
      <div class="f-lista">${T.FAQ.map(([a, b], i) => `<details id="faq-${i}"><summary><span${x(a)}</span></summary><p${x(b)}</p></details>`).join('')}</div>
    </div>
  </section>

  <section class="sekcja dodatkowe" id="dodatkowe">
    <div class="sekcja-inner">
      <h2${x(U.dodatkowe)}</h2>
      <div class="x-para">${T.DODATKOWE.map(([a, b, c, u]) => `<div class="x-poz"><h3${x(a)}</h3><p${x(b)}</p>${c ? `<a href="${u}"${NK}>${c}</a>` : ''}</div>`).join('')}</div>
    </div>
  </section>

  <footer class="sekcja kontakt" id="kontakt">
    <div class="sekcja-inner kontakt-grid">
      <div class="k-ja"><h2${x(T.KONTAKT.imie)}</h2><p class="k-kim"${x(T.KONTAKT.kim)}</p></div>
      <div class="k-poz"><h3${x(T.KONTAKT.tyt)}</h3><p><a class="k-mail" href="mailto:biuro@gws.pl">biuro@gws.pl</a></p><p${x(T.KONTAKT.rozmowa)}</p></div>
      <div class="k-poz">
        <h3${x(T.KONTAKT.nauka)}</h3>
        <p><a class="k-mail"${at('href', T.KONTAKT.naukaUrl)}${NK}>wojarnik.com</a></p>
        <p${x(T.KONTAKT.naukaOp)}</p>
        <ul class="k-dzialy">${T.SIEC.dzialy.map(([k, a, b]) => `<li><a${at('href', [0, 1].map((j) => `https://wojarnik.com/?lang=${['pl', 'en'][j]}&group=${k}`))}${NK}${x([a, b])}</a></li>`).join('')}</ul>
      </div>
      <p class="k-link"><a href="https://linkedin.com/in/grzegorz-wojarnik"${NK}>LinkedIn</a><a href="https://fsaim.wojarnik.pl"${NK}>FSAIM</a><a href="https://hifigrail.com"${NK}>HiFi-Grail</a><a href="polityka-prywatnosci.html"${x(T.KONTAKT.prywatnosc)}</a><a href="regulamin.html"${x(T.KONTAKT.regulamin)}</a></p>
      <span id="nk" hidden${x(U.nowaKarta)}</span>
    </div>
  </footer>
</main>`;
