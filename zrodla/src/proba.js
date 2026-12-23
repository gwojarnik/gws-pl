import { PRZYKLADY, POKAZ } from './tresc.mjs';
import { t, tn } from './jezyk.js';
import { clamp, damp, los } from './util.js';

// Żywa wizualizacja „Od rozmowy do wdrożenia” w lekkim Canvas 2D (bez WebGL i bez three.js).
// Wzorowana na oryginalnym ksztalt.glsl.js / proba.js:
// - 36 strun (1 struna = 1 fakt), 4 źródła u góry, 4 warianty na dole.
// - W spoczynku (krok 0) wszystkie struny swobodnie falują i oddychają.
// - W kroku 1 górne końce skupiają się w 4 kolumnach źródeł.
// - W kroku 2 świetlisty przebieg sprawdza struny po kolei (1..36), prostując je do wariantów.
// - Niepewne fakty („Nie wiadomo”) zachowują subtelne drganie nawet po sprawdzeniu.
// - W krokach 3-4 wybrany/rekomendowany wariant świeci i oddycha z delikatnymi wstęgami tła.
// - Przeciągnięcie kursora po płótnie szarpie struny (tłumione drgania harmoniczne).
// - Jasny motyw: ciepła paleta beży, oliwki, ochry, brązu i bursztynu bez błękitu.
// - Przy prefers-reduced-motion: reduce obraz stoi nieruchomo w stanie końcowym.

const N = 36;
const KOL = [0.125, 0.375, 0.625, 0.875];
const CZAS = [0, 2200, 3900, 4800];
const SEG = 48;

const PALETY = {
  ciemna: {
    spoczynek: [111, 143, 224],
    warianty: [
      [127, 169, 255], // 0: chłodny niebieski
      [255, 190, 108], // 1: złoto / rekomendacja
      [158, 126, 238], // 2: miękki fiolet
      [147, 164, 214], // 3: nie wiadomo (chłodny szarobłękit)
    ],
    blask: [224, 240, 255],
    veilAlpha: 0.085,
    isDark: true,
  },
  jasna: {
    // Ciepłe beże, oliwka, bursztyn, kasztan i piasek (zero błękitu).
    spoczynek: [158, 134, 102],
    warianty: [
      [124, 109, 72],  // 0: oliwkowy brąz
      [180, 104, 14],  // 1: głęboki bursztyn / rekomendacja
      [140, 86, 54],   // 2: palony kasztan
      [130, 110, 88],  // 3: nie wiadomo (ciepły kamień)
    ],
    blask: [255, 240, 200],
    veilAlpha: 0.075,
    isDark: false,
  },
};

const smoothstep = (e0, e1, x) => {
  const u = clamp((x - e0) / (e1 - e0));
  return u * u * (3 - 2 * u);
};
const mix = (a, b, t) => a + (b - a) * t;
const mixRgb = (a, b, t) => [
  Math.round(mix(a[0], b[0], t)),
  Math.round(mix(a[1], b[1], t)),
  Math.round(mix(a[2], b[2], t)),
];

export class Proba {
  constructor(el) {
    this.el = el;
    if (!el) return;
    const $ = (s) => el.querySelector(s);
    const $$ = (s) => [...el.querySelectorAll(s)];
    this.pl = $('.pk-plotno');
    this.kroki = $$('.pr-krok');
    this.wyb = $$('.pk-wybor button');
    this.zr = $$('.pk-zrodla span');
    this.war = $$('.pk-war button');
    this.pyt = $('.pk-pyt');
    this.op = $('.pk-op');
    this.fakty = $('.pk-fakty');
    this.startG = $('.pk-start');
    this.znowuG = $('.pk-znowu');

    this.nr = 0;
    this.krok = 0;
    this.tryb = 'czeka';
    this.wska = -1;
    this.wybrany = -1;
    this.reczny = false;
    this.zeg = 0;
    this.canvasOk = true;
    this.dzwiek = null;
    this.spokoj = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.theme = document.documentElement.dataset.motyw === 'jasna' ? 'jasna' : 'ciemna';

    this.q = [];
    this.niep = 0;
    this.p = PRZYKLADY[0];
    this.uT = 20;
    this.sk = 0;
    this.uZr = 0;
    this.uH = [0.8, 0.8, 0.8, 0.8];
    this.licznik = -1;
    this.wid = true;
    this.raf = 0;
    this.lastNow = 0;
    this.ptrPrev = null;

    // Deterministyczne cechy losowe każdej struny (seed = 41 jak w oryginale proba.js)
    const R = los(41);
    this.rand = Array.from({ length: N }, () => [R(), R()]);
    // Stan szarpnięcia każdej struny: [miejsce s, czas uT, siła]
    this.pluck = Array.from({ length: N }, () => [0.5, -99, 0]);
    this.lastXs = new Float32Array(N);

    this.zbudujCanvas();
    this.podlaczZdarzenia();
    this.przyklad(0);
  }

  zbudujCanvas() {
    try {
      const c = document.createElement('canvas');
      c.className = 'pk-canvas';
      c.setAttribute('aria-hidden', 'true');
      const ctx = c.getContext('2d');
      if (!ctx) throw new Error('no 2d');
      this.canvas = c;
      this.ctx = ctx;
      this.pl.prepend(c);
      this.rozmiar();
      if (typeof ResizeObserver === 'function') {
        this.ro = new ResizeObserver(() => {
          this.rozmiar();
          this.rysuj();
        });
        this.ro.observe(this.pl);
      }
      if (typeof IntersectionObserver === 'function') {
        this.io = new IntersectionObserver((entries) => {
          this.wid = entries[0]?.isIntersecting ?? true;
          if (this.wid) this.ensureLoop();
          else this.stopLoop();
        }, { rootMargin: '120px' });
        this.io.observe(this.pl);
      }
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) this.stopLoop();
        else this.ensureLoop();
      });
    } catch {
      this.canvasOk = false;
      this.pl.classList.add('pk-bez-svg');
    }
  }

  podlaczZdarzenia() {
    this.wyb.forEach((b, i) => b.addEventListener('click', () => {
      this.reczny = true;
      this.przyklad(i);
    }));
    [this.startG, this.znowuG].forEach((b) => b.addEventListener('click', () => {
      this.uruchom();
      if (b === this.znowuG && this.kroki[1]) this.kroki[1].focus({ preventScroll: true });
    }));
    this.kroki.forEach((b, i) => b.addEventListener('click', () => {
      clearTimeout(this.zeg);
      this.reczny = true;
      this.idz(i, true);
    }));
    this.war.forEach((b, i) => {
      const na = (v) => () => {
        if (this.krok < 3) return;
        this.wska = v ? i : -1;
        this.opis();
        if (this.spokoj) this.rysuj();
        else this.ensureLoop();
      };
      b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') na(1)(); });
      b.addEventListener('pointerleave', na(0));
      b.addEventListener('focus', na(1));
      b.addEventListener('blur', na(0));
      b.addEventListener('click', () => {
        if (this.krok < 3) return;
        clearTimeout(this.zeg);
        this.wybrany = i;
        this.krok = 4;
        this.opis();
        const [a, z] = this.zakres(i);
        for (let k = 0; k < 4; k++) {
          const idx = Math.round(a + (z - a) * (k / 3));
          setTimeout(() => this.szarp(idx, 0.5, 0.042, k === 0), k * 85);
        }
        if (this.spokoj) this.rysuj();
        else this.ensureLoop();
      });
    });

    // Przeciągnięcie kursora po płótnie szarpie struny jak w oryginale.
    this.pl.addEventListener('pointermove', (e) => {
      if (!this.canvasOk || this.spokoj) return;
      if (e.target.closest('button')) return;
      const b = this.pl.getBoundingClientRect();
      const x = (e.clientX - b.left) / (b.width || 1);
      const y = clamp((e.clientY - b.top) / (b.height || 1), 0.06, 0.94);
      const now = performance.now();
      if (this.ptrPrev && now - this.ptrPrev.t < 120) {
        const x0 = Math.min(x, this.ptrPrev.x);
        const x1 = Math.max(x, this.ptrPrev.x);
        const dir = x >= this.ptrPrev.x ? 1 : -1;
        if (x1 - x0 > 0.002 && x1 - x0 < 0.35) {
          let played = false;
          for (let i = 0; i < N; i++) {
            const sx = this.lastXs[i];
            if (sx >= x0 && sx <= x1) {
              this.szarp(i, y, clamp(0.022 + (x1 - x0) * 0.25, 0.022, 0.055) * dir, !played);
              played = true;
            }
          }
        }
      }
      this.ptrPrev = { x, y, t: now };
    }, { passive: true });
    this.pl.addEventListener('pointerleave', () => { this.ptrPrev = null; });
  }

  rozmiar() {
    if (!this.canvasOk) return;
    const w = this.pl.clientWidth;
    const h = this.pl.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.cw = w;
    this.ch = h;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  zakres(v) {
    const idxs = this.q.map((o, n) => (o.v === v ? n : -1)).filter((n) => n >= 0);
    return idxs.length ? [idxs[0], idxs[idxs.length - 1]] : [0, 0];
  }

  przyklad(i) {
    this.nr = i;
    const p = this.p = PRZYKLADY[i];
    const q = [];
    p.ile.forEach((w, z) => w.forEach((n, v) => {
      for (let k = 0; k < n; k++) q.push({ z, v, k });
    }));
    const suma = (a) => a.reduce((x, y) => x + y, 0);
    const gz = p.ile.map(suma);
    const gv = [0, 1, 2, 3].map((v) => suma(p.ile.map((w) => w[v])));
    const iz = [0, 0, 0, 0];
    const iv = [0, 0, 0, 0];
    const roz = (n, span) => (n > 1 ? Math.min(0.022, span / (n - 1)) : 0);

    const bundles = new Map();
    q.forEach((o, n) => {
      o.x0 = KOL[o.z] + (iz[o.z]++ - (gz[o.z] - 1) / 2) * roz(gz[o.z], 0.16);
      o.x1 = KOL[o.v] + (iv[o.v]++ - (gv[o.v] - 1) / 2) * roz(gv[o.v], 0.18);
      const key = `${o.z}-${o.v}`;
      if (!bundles.has(key)) bundles.set(key, { z: o.z, v: o.v, list: [] });
      bundles.get(key).list.push(n);
    });
    this.q = q;
    this.bundles = [...bundles.values()].filter((b) => b.list.length >= 2);
    this.niep = gv[3];

    clearTimeout(this.zeg);
    this.tryb = 'czeka';
    this.krok = 0;
    this.wybrany = -1;
    this.wska = -1;
    this.sk = 0;
    this.uZr = 0;
    this.licznik = -1;
    this.uH = [0.8, 0.8, 0.8, 0.8];
    this.wyb.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
    this.napisy();
    this.opis();
    this.rysuj();
    this.ensureLoop();
  }

  ustaw(pierwszy) {
    if (this.reczny || this.tryb !== 'czeka' || pierwszy === undefined) return;
    const n = [2, 1, 0, 2, 2, 0][pierwszy];
    if (n !== undefined && n !== this.nr) this.przyklad(n);
  }

  napisy() {
    this.pyt.textContent = t(this.p.pyt);
    this.zr.forEach((e, i) => { e.textContent = t(this.p.zrodla[i]); });
    this.war.forEach((e, i) => {
      const lbl = t(this.p.war[i]);
      const extra = i === this.p.rek ? ` (${t(POKAZ.rekEtyk)})` : (i === 3 ? ` (${t(POKAZ.brakEtyk)})` : '');
      e.textContent = lbl;
      e.setAttribute('aria-label', lbl + (this.krok >= 3 ? extra : ''));
    });
  }

  uruchom() {
    this.reczny = true;
    if (this.krok >= 3 || this.sk > 0) this.przyklad(this.nr);
    clearTimeout(this.zeg);
    if (this.spokoj) this.idz(3, true);
    else this.idz(1, false);
  }

  idz(i, reka = false) {
    this.krok = i;
    this.tryb = i ? 'gra' : 'czeka';
    this.wska = -1;
    if (i < 4) this.wybrany = -1;
    if (i < 2) this.sk = 0;
    if (i === 2) this.sk = this.spokoj ? 1.2 : 0.001;
    if (i > 2) this.sk = 1.2;
    if (this.spokoj) {
      this.uZr = i >= 1 ? 1 : 0;
      if (i === 2) {
        this.sk = 1.2;
        this.licznik = -1;
      }
      this.aktualizujWyswietlaneWagi(1);
    }
    this.napisy();
    this.opis();
    this.rysuj();
    clearTimeout(this.zeg);
    if (!reka && !this.spokoj && i < 4) {
      this.zeg = setTimeout(() => this.idz(i + 1, false), CZAS[i] || 1200);
    } else if (reka && !this.spokoj && i === 2) {
      this.zeg = setTimeout(() => this.idz(3, true), 2600);
    }
    this.ensureLoop();
  }

  aktualizujWyswietlaneWagi(dt) {
    const wyn = this.krok >= 3;
    const v = this.wska >= 0 ? this.wska : (this.wybrany >= 0 ? this.wybrany : -1);
    for (let i = 0; i < 4; i++) {
      const target = !wyn ? 0.8 : (v >= 0 ? (i === v ? 1 : 0.16) : (i === this.p.rek ? 1 : 0.42));
      this.uH[i] = this.spokoj ? target : damp(this.uH[i], target, 5.2, dt);
    }
  }

  opis() {
    const k = this.krok;
    const p = this.p;
    const v = this.wska >= 0 ? this.wska : (this.wybrany >= 0 ? this.wybrany : p.rek);
    const P = POKAZ;
    const wyn = k >= 3;

    this.el.dataset.krok = String(k);
    this.kroki.forEach((b, i) => {
      if (i === k && this.tryb !== 'czeka') b.setAttribute('aria-current', 'step');
      else b.removeAttribute('aria-current');
    });
    this.startG.hidden = this.tryb !== 'czeka';
    this.znowuG.hidden = !wyn;
    this.op.setAttribute('aria-live', k === 2 ? 'off' : 'polite');

    this.war.forEach((b, i) => {
      b.classList.toggle('rek', wyn && i === p.rek);
      b.classList.toggle('is-brak', wyn && i === 3);
      b.classList.toggle('na', wyn && i === v);
      b.disabled = !wyn;
      b.setAttribute('aria-pressed', String(i === this.wybrany));
    });

    if (k !== 2) {
      if (k === 3) {
        this.op.textContent = t(P.op[3]) + t(p.wniosek).replace(/^./, (c) => c.toLowerCase());
      } else if (k === 4) {
        if (v === 3 && (this.wybrany === 3 || this.wska === 3)) {
          this.op.textContent = t(P.brak).replace('{n}', String(this.niep));
        } else if (this.wybrany >= 0) {
          this.op.textContent = t(P.wybrane).replace('{x}', t(p.war[this.wybrany]).toLowerCase());
        } else {
          this.op.textContent = t(P.op[4]) + ' ' + t(P.wskaz);
        }
      } else {
        this.op.textContent = t(P.op[k]);
      }
    } else {
      this.licznik = -1;
      this.policz();
    }

    this.fakty.replaceChildren(...(wyn ? p.fakty[v].map(([z, pl, en]) => {
      const li = document.createElement('li');
      const a = document.createElement('span');
      const b = document.createElement('small');
      a.textContent = tn([pl, en]);
      b.textContent = t(p.zrodla[z]);
      li.append(a, b);
      return li;
    }) : []));
  }

  policz() {
    const n = Math.round(clamp((this.sk - 0.3) / 0.75) * N);
    if (n === this.licznik) return;
    this.licznik = n;
    this.op.textContent = n >= N
      ? t(POKAZ.gotowe).replace('{n}', String(this.niep))
      : t(POKAZ.op[2]).replace('{x}', String(n));
    if (n && n % 3 === 0 && this.sk < 1.12 && !this.spokoj) {
      this.szarp(n - 1, 0.5, 0.025, true);
    }
  }

  szarp(i, gdzie, sila, glos = true) {
    if (i < 0 || i >= N) return;
    this.pluck[i] = [clamp(gdzie, 0.08, 0.92), this.uT, sila];
    if (glos) this.dzwiek?.(1 - i / (N - 1), 0.38);
  }

  punktStruny(g, s) {
    const o = this.q[g];
    const [rx, ry] = this.rand[g];
    const T = this.uT;
    const v = o.v;
    const isUnknown = v === 3;
    const cz = (this.sk - (g / 35) * 0.75) / 0.45 * 1.5;
    const gt = this.krok >= 2 ? smoothstep(0, 0.44, cz - s) : 0;
    const so = Math.max(gt, this.uZr * (1 - smoothstep(0, 0.38, s)));
    const bl = this.krok >= 2 && cz > 0.02 && cz < 1.3
      ? Math.exp(-Math.pow((s - cz + 0.16) / 0.055, 2))
      : 0;

    // Swobodny, organiczny ruch jak w oryginale (ksztalt.glsl.js: PROBA)
    const xs = mix(o.x0, o.x1, smoothstep(0.14, 0.86, s));
    const xd = 0.5 + (rx * 2 - 1) * 0.42
      + 0.085 * Math.sin(s * 4.6 + ry * 19 + T * (0.45 + 0.35 * ry))
      + 0.042 * Math.sin(s * 8.5 - T * 0.75 + rx * 31);
    let x = mix(xd, xs, so);

    // Niepewne fakty (Nie wiadomo) lekko drżą nawet po sprawdzeniu.
    if (isUnknown && gt > 0.05) {
      x += gt * smoothstep(0.05, 0.5, s) * (
        0.0085 * Math.sin(T * 6.1 + s * 27 + rx * 9) +
        0.0095 * Math.sin(T * 4.3 - s * 18 + ry * 7)
      );
    }

    // Tłumione drgania harmoniczne po szarpnięciu kursorem/kliknięciem.
    const pl = this.pluck[g];
    const tp = T - pl[1];
    if (tp >= 0 && tp < 4.5 && Math.abs(pl[2]) > 0.0001) {
      let q = 0;
      for (let k = 1; k <= 4; k++) {
        q += Math.sin(k * Math.PI * pl[0]) * Math.sin(k * Math.PI * s) / (k * k)
          * Math.cos(k * tp * 11) * Math.exp(-(0.55 + 0.25 * k) * tp);
      }
      x += q * pl[2];
    }

    return { x, gt, bl, h: this.uH[v], v, isUnknown };
  }

  rysuj() {
    if (!this.canvasOk || !this.ctx || !this.cw || !this.ch) return;
    const ctx = this.ctx;
    const w = this.cw;
    const h = this.ch;
    const pal = PALETY[this.theme] || PALETY.ciemna;
    const T = this.uT;

    ctx.clearRect(0, 0, w, h);
    ctx.save();
    if (pal.isDark) ctx.globalCompositeOperation = 'lighter';

    // Delikatne wstęgi tkaniny łączące pakiety tego samego (źródło, wariant) po sprawdzeniu.
    if (this.krok >= 2 && this.bundles) {
      for (let b = 0; b < this.bundles.length; b++) {
        const bn = this.bundles[b];
        const hv = this.uH[bn.v];
        const aVis = smoothstep(0.35, 1.0, this.sk) * hv * hv;
        if (aVis < 0.04) continue;
        const gA = bn.list[0];
        const gB = bn.list[bn.list.length - 1];
        const col = pal.warianty[bn.v];
        ctx.beginPath();
        for (let i = 0; i <= 20; i++) {
          const s = i / 20;
          const p = this.punktStruny(gA, s);
          const px = p.x * w;
          const py = s * h;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        for (let i = 20; i >= 0; i--) {
          const s = i / 20;
          const p = this.punktStruny(gB, s);
          ctx.lineTo(p.x * w, s * h);
        }
        ctx.closePath();
        ctx.fillStyle = `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${(pal.veilAlpha * aVis).toFixed(3)})`;
        ctx.fill();
      }
    }

    // Rysowanie 36 żywych strun faktów.
    for (let g = 0; g < N; g++) {
      const o = this.q[g];
      const [rx, ry] = this.rand[g];
      const v = o.v;
      const isUnknown = v === 3;
      const cz = (this.sk - (g / 35) * 0.75) / 0.45 * 1.5;
      const hVal = this.uH[v];
      const pMid = this.punktStruny(g, 0.5);
      this.lastXs[g] = pMid.x;

      const pts = [];
      let maxBl = 0;
      let maxGt = 0;
      for (let i = 0; i <= SEG; i++) {
        const s = i / SEG;
        const p = this.punktStruny(g, s);
        pts.push(p.x * w, s * h);
        if (p.bl > maxBl) maxBl = p.bl;
        if (p.gt > maxGt) maxGt = p.gt;
      }

      const colorMix = maxGt * Math.min(1, hVal * 1.45);
      const col = mixRgb(pal.spoczynek, pal.warianty[v], colorMix);
      const waveShimmer = this.spokoj ? 0 : 0.08 * Math.sin(T * (0.9 + rx * 0.6) + ry * 24);
      const baseAlpha = pal.isDark
        ? clamp(mix(0.32 + waveShimmer, 0.34 + 0.58 * hVal, maxGt) + maxBl * 0.45, 0.08, 0.96)
        : clamp(mix(0.46 + waveShimmer * 0.6, 0.26 + 0.66 * hVal, maxGt) + maxBl * 0.35, 0.14, 0.95);

      ctx.beginPath();
      ctx.moveTo(pts[0], pts[1]);
      for (let i = 2; i < pts.length; i += 2) {
        ctx.lineTo(pts[i], pts[i + 1]);
      }

      if (isUnknown && maxGt > 0.2) ctx.setLineDash([4, 5]);
      else ctx.setLineDash([]);

      // Miękka poświata pod najmocniejszymi strunami (rekomendacja lub aktywny wariant).
      if ((pal.isDark && (baseAlpha > 0.45 || maxBl > 0.1)) || (!pal.isDark && v === this.p.rek && maxGt > 0.5 && hVal > 0.7)) {
        ctx.lineWidth = pal.isDark ? 4.2 : 3.0;
        ctx.strokeStyle = `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${(baseAlpha * (pal.isDark ? 0.18 : 0.12)).toFixed(3)})`;
        ctx.stroke();
      }

      // Rdzeń struny.
      ctx.lineWidth = (maxGt > 0.3 ? 1.15 + 0.65 * hVal : 1.05) + maxBl * 0.9;
      ctx.strokeStyle = `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${baseAlpha.toFixed(3)})`;
      ctx.stroke();

      // Wędrujący błysk sprawdzanego faktu (krok 2) lub subtelny puls w wybranym wariancie (krok 3-4).
      if (!this.spokoj && ((this.krok === 2 && cz > 0.05 && cz < 1.15) || (this.krok >= 3 && hVal > 0.85))) {
        const pulseS = this.krok === 2
          ? clamp(cz - 0.16, 0.02, 0.98)
          : ((T * (0.22 + 0.08 * rx) + ry * 3.1) % 1);
        const pb = this.punktStruny(g, pulseS);
        const bCol = this.krok === 2 ? pal.blask : pal.warianty[v];
        const rDot = this.krok === 2 ? 3.8 : 2.5;
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(pb.x * w, pulseS * h, rDot, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${bCol[0]}, ${bCol[1]}, ${bCol[2]}, ${this.krok === 2 ? 0.85 : (pal.isDark ? 0.55 : 0.42)})`;
        ctx.fill();
      }
    }

    ctx.setLineDash([]);
    ctx.restore();
  }

  frame(now) {
    this.raf = 0;
    if (!this.canvasOk || this.spokoj || !this.wid || document.hidden) return;
    const raw = this.lastNow ? (now - this.lastNow) / 1000 : 0.016;
    const dt = Math.min(0.05, Math.max(0.001, raw));
    this.lastNow = now;
    this.uT += dt;

    if (this.krok === 2 && this.sk < 1.2) {
      this.sk = Math.min(1.2, this.sk + dt / 2.9);
      this.policz();
    }
    this.uZr = damp(this.uZr, this.krok >= 1 ? 1 : 0, 2.6, dt);
    this.aktualizujWyswietlaneWagi(dt);
    this.rysuj();
    this.raf = requestAnimationFrame((n) => this.frame(n));
  }

  ensureLoop() {
    if (!this.canvasOk || this.spokoj || !this.wid || document.hidden || this.raf) return;
    this.lastNow = 0;
    this.raf = requestAnimationFrame((n) => this.frame(n));
  }

  stopLoop() {
    if (this.raf) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }
    this.lastNow = 0;
  }

  jezyk() {
    this.napisy();
    this.opis();
    this.rysuj();
  }

  setReducedMotion(val) {
    this.spokoj = !!val;
    if (this.spokoj) {
      this.stopLoop();
      if (this.krok === 2) {
        this.sk = 1.2;
        this.policz();
      }
      this.uZr = this.krok >= 1 ? 1 : 0;
      this.aktualizujWyswietlaneWagi(1);
      this.rysuj();
    } else {
      this.ensureLoop();
    }
  }

  motyw(n) {
    this.theme = n === 'jasna' ? 'jasna' : 'ciemna';
    this.rysuj();
  }

  destroy() {
    this.stopLoop();
    clearTimeout(this.zeg);
    this.ro?.disconnect();
    this.io?.disconnect();
  }
}
