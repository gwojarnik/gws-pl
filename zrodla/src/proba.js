import * as THREE from 'three';
import { PROBA } from './ksztalt.glsl.js';
import { MOTYWY } from './motywy.js';
import { PRZYKLADY, POKAZ } from './tresc.mjs';
import { t, tn } from './jezyk.js';
import { clamp, damp, los } from './util.js';
import { przepis, geoStrun, geoTkanin, rgb } from './scena.js';
// Próba na przykładzie: od falujących strun do rekomendacji, której każda struna prowadzi do źródła.
const N = 36, FOV = 30, D = 19, KOL = [-.75, -.25, .25, .75], CZAS = [0, 2600, 4300, 5200];
export class Proba {
  constructor(el) {
    this.el = el; const $ = (s) => el.querySelector(s), $$ = (s) => [...el.querySelectorAll(s)]; this.pl = $('.pk-plotno'); this.kroki = $$('.pr-krok'); this.wyb = $$('.pk-wybor button'); this.zr = $$('.pk-zrodla span'); this.war = $$('.pk-war button'); this.pyt = $('.pk-pyt'); this.op = $('.pk-op'); this.fakty = $('.pk-fakty'); this.startG = $('.pk-start'); this.znowuG = $('.pk-znowu');
    this.nr = 0; this.krok = 0; this.tryb = 'czeka'; this.wska = -1; this.wybrany = -1; this.reczny = false; this.wid = false; this.sk = 0; this.zeg = 0; this.licznik = -1;
    this.wyb.forEach((b, i) => b.addEventListener('click', () => { this.reczny = true; this.przyklad(i); })); [this.startG, this.znowuG].forEach((b) => b.addEventListener('click', () => { this.uruchom(); if (b === this.znowuG) this.kroki[1].focus({ preventScroll: true }); })); this.kroki.forEach((b, i) => b.addEventListener('click', () => { clearTimeout(this.zeg); this.reczny = true; this.idz(i, true); }));
    this.war.forEach((b, i) => { const na = (v) => () => { if (this.krok < 3) return; this.wska = v ? i : -1; this.opis(); }; b.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && na(1)()); b.addEventListener('pointerleave', na(0)); b.addEventListener('focus', na(1)); b.addEventListener('blur', na(0)); b.addEventListener('click', () => { if (this.krok < 3) return; clearTimeout(this.zeg); this.wybrany = i; this.krok = 4; this.opis(); const [a, z] = this.zakres(i); for (let k = 0; k < 4; k++) setTimeout(() => this.szarp(Math.round(a + (z - a) * k / 3), .5, .34), k * 95); }); });
    new IntersectionObserver((e) => { this.wid = e[0].isIntersecting; }, { rootMargin: '100px' }).observe(this.pl); this.trojwymiar(); this.przyklad(0);
  }
  trojwymiar() {
    const r = this.r = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); r.domElement.className = 'rysunek'; r.domElement.setAttribute('aria-hidden', 'true'); this.pl.prepend(r.domElement); this.scena = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(FOV, 1, .1, 100); this.cam.position.set(0, 0, D); this.g = new THREE.Group(); this.scena.add(this.g);
    const f = (n) => ({ value: new Array(n).fill(0) }); this.w = { uT: { value: 20 }, uSzum: { value: 1 }, uRz: { value: 0 }, uR: { value: 1 }, uPx: { value: .01 }, uDpr: { value: 1 }, uK0: { value: new THREE.Vector3() }, uKV: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) }, uPol: { value: 6 }, uWys: { value: 5.02 }, uZr: { value: 0 }, uSk: { value: 0 }, uQ: { value: Array.from({ length: N }, () => new THREE.Vector4()) }, uH: { value: [1, 1, 1, 1] }, uFs: f(16), uFn: f(16) };
    const S = new Float32Array(N * 4), R = los(41); this.zP = new Float32Array(N * 3); for (let i = 0; i < N; i++) { S.set([99, i, R(), R()], i * 4); this.zP.set([.5, -99, 0], i * 3); } const [gs, aP] = geoStrun(S, this.zP, 180), P = przepis(PROBA, true, 'x'); this.aP = aP; this.m = { ciemna: P.ciemna(this.w), jasna: P.jasna(this.w) }; this.st = new THREE.Mesh(gs, null); this.tk = new THREE.Mesh(geoTkanin(16, 10, 90), null); this.st.frustumCulled = this.tk.frustumCulled = false; this.st.renderOrder = 1; this.g.add(this.st, this.tk); this.klucz = '';
  }
  motyw(n) { const M = MOTYWY[n]; this.w.uK0.value.copy(rgb(M.spoczynek)); M.warianty.forEach((h, i) => this.w.uKV.value[i].copy(rgb(h))); [this.st.material, this.tk.material] = this.m[n]; this.r.setClearColor(new THREE.Color(getComputedStyle(document.documentElement).getPropertyValue('--tlo').trim()), 1); }
  // struny ułożone tak, żeby nie krzyżowały się bez potrzeby: u góry według wariantu, na dole według źródła
  przyklad(i) {
    this.nr = i; const p = this.p = PRZYKLADY[i], q = [], W = this.w; p.ile.forEach((w, z) => w.forEach((n, v) => { for (let k = 0; k < n; k++) q.push({ z, v, k }); })); const suma = (a) => a.reduce((x, y) => x + y, 0), gz = p.ile.map(suma), gv = [0, 1, 2, 3].map((v) => suma(p.ile.map((w) => w[v]))), iz = [0, 0, 0, 0], iv = [0, 0, 0, 0], roz = (n, m) => Math.min(.044, m / n);
    const fs = new Array(16).fill(0), fn = new Array(16).fill(0); q.forEach((o, n) => { const f = o.z * 4 + o.v; if (!fn[f]) fs[f] = n; fn[f]++; o.x0 = KOL[o.z] + (iz[o.z]++ - (gz[o.z] - 1) / 2) * roz(gz[o.z], .36); }); q.forEach((o) => { o.x1 = KOL[o.v] + (iv[o.v]++ - (gv[o.v] - 1) / 2) * roz(gv[o.v], .44); }); q.forEach((o, n) => W.uQ.value[n].set(o.x0, o.x1, o.v, o.v === 3 ? 1 : 0)); W.uFs.value = fs; W.uFn.value = fn; this.q = q; this.niep = gv[3];
    clearTimeout(this.zeg); this.tryb = 'czeka'; this.krok = 0; this.wybrany = this.wska = -1; this.sk = 0; W.uSk.value = 0; W.uZr.value = 0; this.wyb.forEach((b, k) => b.setAttribute('aria-pressed', k === i)); this.napisy(); this.opis();
  }
  // gdy ktoś wybrał już obszar u góry, przykład dopasowuje się do niego
  ustaw(s, pierwszy) { if (this.reczny || this.tryb !== 'czeka' || pierwszy === undefined) return; const n = [2, 1, 0, 2, 2, 0][pierwszy]; if (n !== this.nr) this.przyklad(n); }
  zakres(v) { const i = this.q.map((o, n) => (o.v === v ? n : -1)).filter((n) => n >= 0); return [i[0], i.at(-1)]; }
  napisy() { this.pyt.textContent = t(this.p.pyt); this.zr.forEach((e, i) => { e.textContent = t(this.p.zrodla[i]); }); this.war.forEach((e, i) => { e.textContent = t(this.p.war[i]); }); }
  uruchom() { this.reczny = true; if (this.krok >= 3 || this.sk > 0) { const i = this.nr; this.przyklad(i); } clearTimeout(this.zeg); this.idz(1); }
  idz(i, reka = false) {
    this.krok = i; this.tryb = i ? 'gra' : 'czeka'; this.wska = -1; if (i < 4) this.wybrany = -1; if (i < 2) this.sk = 0; if (i === 2 && (reka || this.sk >= 1.2)) this.sk = .001; if (i > 2) this.sk = 1.2; if (i === 2 && !this.sk) this.sk = .001; this.opis(); clearTimeout(this.zeg); if (!reka && i < 4) this.zeg = setTimeout(() => this.idz(i + 1), CZAS[i]); else if (reka && i === 2) this.zeg = setTimeout(() => this.idz(3, true), CZAS[2]);
  }
  opis() {
    const k = this.krok, p = this.p, v = this.wska >= 0 ? this.wska : this.wybrany >= 0 ? this.wybrany : p.rek, P = POKAZ, wyn = k >= 3; this.el.dataset.krok = k; this.kroki.forEach((b, i) => (i === k && this.tryb !== 'czeka' ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')));
    this.startG.hidden = this.tryb !== 'czeka'; this.znowuG.hidden = !wyn; this.op.setAttribute('aria-live', k === 2 ? 'off' : 'polite'); this.war.forEach((b, i) => { b.classList.toggle('rek', wyn && i === p.rek); b.classList.toggle('na', wyn && i === v); b.disabled = !wyn; b.setAttribute('aria-pressed', i === this.wybrany); });
    if (k !== 2) this.op.textContent = k === 3 ? t(P.op[3]) + t(p.wniosek).replace(/^./, (c) => c.toLowerCase()) : k === 4 ? (v === 3 && (this.wybrany === 3 || this.wska === 3) ? t(P.brak).replace('{n}', this.niep) : this.wybrany >= 0 ? t(P.wybrane).replace('{x}', t(p.war[this.wybrany]).toLowerCase()) : t(P.op[4]) + ' ' + t(P.wskaz)) : t(P.op[k]); else { this.licznik = -1; this.policz(); }
    this.fakty.replaceChildren(...(wyn ? p.fakty[v].map(([z, pl, en]) => { const l = document.createElement('li'), a = document.createElement('span'), b = document.createElement('small'); a.textContent = tn([pl, en]); b.textContent = t(p.zrodla[z]); l.append(a, b); return l; }) : []));
  }
  policz() { const n = Math.round(clamp((this.sk - .3) / .75) * N); if (n === this.licznik) return; this.licznik = n; this.op.textContent = n >= N ? t(POKAZ.gotowe).replace('{n}', this.niep) : t(POKAZ.op[2]).replace('{x}', n); if (n && n % 3 === 0 && this.sk < 1.12) this.szarp(n - 1, .5, .20); }
  jezyk() { this.napisy(); this.opis(); }
  szarp(i, gdzie, sila) { this.zP.set([gdzie, this.w.uT.value, sila], i * 3); this.aP.needsUpdate = true; this.dzwiek?.(1 - i / (N - 1), .45); }
  rozmiar(max) {
    const w = this.pl.clientWidth, h = this.pl.clientHeight, dpr = Math.min(devicePixelRatio || 1, max, Math.sqrt(2.6e6 / (w * h || 1))), k = [w, h, dpr.toFixed(2)].join(); if (!w || !h || k === this.klucz) return; this.klucz = k; this.r.setPixelRatio(dpr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); const s = Math.tan(FOV * Math.PI / 360); this.w.uPol.value = s * D * w / h * .985; this.w.uPx.value = 2 * s / (h * Math.min(1, dpr)); this.w.uDpr.value = Math.max(1, dpr);
  }
  klatka(dt, spokoj, max) {
    if (!this.wid || !this.st.material) return; this.rozmiar(max); const W = this.w, k = this.krok, wyn = k >= 3; W.uT.value += spokoj ? 0 : dt; if (k === 2 && this.sk < 1.2) { this.sk = spokoj ? 1.2 : Math.min(1.2, this.sk + dt / 3.4); this.policz(); } W.uSk.value = k >= 2 ? this.sk : 0; W.uZr.value = spokoj ? +(k >= 1) : damp(W.uZr.value, k >= 1 ? 1 : 0, 2.4, dt);
    const v = this.wska >= 0 ? this.wska : this.wybrany >= 0 ? this.wybrany : -1; for (let i = 0; i < 4; i++) { const c = !wyn ? .8 : v >= 0 ? (i === v ? 1 : .16) : i === this.p.rek ? 1 : .42; W.uH.value[i] = spokoj ? c : damp(W.uH.value[i], c, 5, dt); } this.r.render(this.scena, this.cam);
  }
}
