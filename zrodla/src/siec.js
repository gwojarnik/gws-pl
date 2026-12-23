import * as THREE from 'three';
import { SIEC as KSZT } from './ksztalt.glsl.js';
import { MOTYWY } from './motywy.js';
import { SIEC } from './tresc.mjs';
import { tn, J } from './jezyk.js';
import { clamp, damp, los } from './util.js';
import { przepis, geoStrun, rgb, EKRAN } from './scena.js';
// Sieć neuronowa ze strun przy serwisie naukowym. Kliknięty neuron wysyła sygnał przez kolejne warstwy do jednego
// z działów serwisu, a potem ta sama droga wraca wstecz i wzmacnia użyte połączenia.
const FOV = 30, D = 19, POZA = [.27, -.43], PX = 9.6, TRW = .76, KROK = .70;
const WARSTWY = [[1, 4], [3, 3], [3, 3], [1, 4]], OST = WARSTWY.length - 1, WYS = 6.4, GLEB = 4.2, SZER = [3, 4, 1], miejsce = (l) => (l / OST - .5) * 2 * PX;   // [w głąb, w górę]; ile neuronów świeci w kolejnych warstwach
const NEURON_V = /* glsl */`
attribute vec4 iN, iF; attribute vec2 iG; uniform float uT, uPx, uDpr; varying vec2 vU; varying float vB, vH, vO, vR;
float blysk(float t0, float si){ float t = uT - t0; return si * smoothstep(0., .16, t) * exp(-max(0., t) * 1.25); }
void main(){ vec4 m = modelViewMatrix * vec4(iN.xyz, 1.); vB = min(1.2, blysk(iF.x, iF.y) + .8 * blysk(iF.z, iF.w)); vH = iG.x; float t = uT - iF.x; vO = t > 0. ? t : 9.; vR = iF.y; float r = iN.w * (1. + .30 * vB + .16 * vH + .05 * sin(uT * 1.3 + iG.y * 40.)); vU = position.xy * 4.2; m.xy += position.xy * 4.2 * max(r, 2.6 * uPx * -m.z); m.z += .06; gl_Position = projectionMatrix * m; }`;
const NEURON_F = /* glsl */`
varying vec2 vU; varying float vB, vH, vO, vR; uniform vec3 uK0, uKS, uKD, uTlo;
void main(){ float d = length(vU), w = fwidth(d) * 1.1, a = clamp(max(vB, vH * .85), 0., 1.), ob = 1. - smoothstep(0., w + .10, abs(d - 1.)), sr = 1. - smoothstep(.72 - w, .72 + w, d), fr = vO * 2.6 + 1., fa = exp(-pow((d - fr) / .22, 2.)) * exp(-vO * 2.4) * vR; vec3 k = mix(uK0, mix(uKS, uKD, clamp(vH, 0., 1.)), min(1., a * 1.6));
  #ifdef NOC
  gl_FragColor = vec4(k * (ob * (.50 + .5 * a) + sr * (.10 + .95 * a) + exp(-d * d * .42) * (.07 + .42 * a) + fa * .38) + sr * a * .30, 1.);
  #else
  float tl = 1. - smoothstep(1. - w, 1. + w, d); vec3 c = mix(uTlo, k * .92, sr * a); c = mix(c, k * mix(.72, .62, a), ob); float al = max(max(tl, ob), fa * .42 + exp(-d * d * .5) * .22 * a); if (tl + ob < .01) c = k; gl_FragColor = vec4(c, al);
  #endif
}`;
// warstwa: cienka, prawie przezroczysta tafla, na której siedzą neurony
const TAFLA_V = 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const TAFLA_F = /* glsl */`varying vec2 vU; uniform vec3 uK0, uKS; uniform vec2 uR; uniform float uB, uSila;
void main(){ vec2 q = abs(vU - .5) * uR * 2. - uR + .55; float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .55, w = fwidth(d), sr = smoothstep(w, -w, d), br = smoothstep(w * 1.4, 0., abs(d + w)); float a = sr * (.045 + .10 * uB) * (.55 + .45 * vU.y) + br * (.20 + .45 * uB); vec3 k = mix(uK0, uKS, uB);
  #ifdef NOC
  gl_FragColor = vec4(k * a * uSila, 1.);
  #else
  gl_FragColor = vec4(k, a * 1.6 * uSila);
  #endif
}`;
export class Siec {
  constructor(el) {
    this.el = el; this.pl = el.querySelector('.siec'); this.wynik = el.querySelector('.s-wynik'); this.dz = [...el.querySelectorAll('.s-dzial')]; this.wid = false; this.kol = 0; this.art = null; this.zeg = []; this.klucz = ''; this.nad = -1; this.obr = [0, 0]; this.cel = [0, 0];
    this.budowa(); this.trojwymiar(); this.opis();
    this.pl.addEventListener('pointermove', (e) => { const b = this.pl.getBoundingClientRect(); this.cel = [(e.clientX - b.left) / b.width - .5, (e.clientY - b.top) / b.height - .5]; if (e.pointerType === 'mouse') { this.nad = e.target.closest('a') ? -1 : e.target.closest('button') ? 0 : this.najblizszy(e, 30); this.pl.classList.toggle('reka', this.nad >= 0); } }); this.pl.addEventListener('pointerleave', () => { this.nad = -1; this.cel = [0, 0]; });
    this.pl.addEventListener('click', (e) => { if (!e.target.closest('a, button')) this.pobudz(this.najblizszy(e, 9999)); }); this.start = el.querySelector('.s-start'); this.start.addEventListener('click', () => this.pobudz(0));
    this.dz.forEach((a, i) => { a.addEventListener('pointerenter', () => { this.nad = this.od[OST] + i; }); a.addEventListener('pointerleave', () => { this.nad = -1; }); });
    new IntersectionObserver((e) => { this.wid = e[0].isIntersecting; }, { rootMargin: '100px' }).observe(this.pl);
  }
  budowa() {
    const R = this.R = los(77), n = this.n = [], P = this.pol = []; this.od = []; WARSTWY.forEach(([g, w], l) => { this.od.push(n.length); const wys = WYS; for (let k = 0; k < w; k++) for (let i = 0; i < g; i++) n.push({ l, k, i, p: new THREE.Vector3(miejsce(l), (.5 - k / (w - 1)) * wys, g > 1 ? (i / (g - 1) - .5) * GLEB : 0) }); });
    n.forEach((a, i) => n.forEach((b, j) => { if (b.l === a.l + 1 && (WARSTWY[a.l][0] === 1 || WARSTWY[b.l][0] === 1 || Math.abs(a.k - b.k) + Math.abs(a.i - b.i) < 2)) P.push({ a: i, b: j, w: .10 + .35 * R(), h: 0, hc: 0, r: R() }); })); n.forEach((q) => { q.h = q.hc = 0; });
  }
  trojwymiar() {
    const r = this.r = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); r.domElement.className = 'rysunek'; r.domElement.setAttribute('aria-hidden', 'true'); this.pl.prepend(r.domElement); this.scena = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(FOV, 1, .1, 100); this.cam.position.set(0, 0, D); this.g = new THREE.Group(); this.scena.add(this.g);
    const v3 = () => ({ value: new THREE.Vector3() }), w = this.w = { uT: { value: 30 }, uSzum: { value: 1 }, uRz: { value: 0 }, uR: { value: 1 }, uPx: { value: .01 }, uDpr: { value: 1 }, uK0: v3(), uKS: v3(), uKD: v3(), uTlo: v3(), uTrw: { value: TRW }, uPolX: { value: PX } }, P = this.pol, n = this.n;
    const ia = (d, k, dyn) => { const a = new THREE.InstancedBufferAttribute(d, k); if (dyn) a.setUsage(THREE.DynamicDrawUsage); return a; }, S = new Float32Array(P.length * 4), Z = new Float32Array(P.length * 3); P.forEach((c, i) => { S.set([99, i, c.r, .4 + .5 * this.R()], i * 4); Z.set([.5, -99, 0], i * 3); });
    const [gs, aP] = geoStrun(S, Z, 44); this.aP = aP; gs.setAttribute('iA', ia(new Float32Array(P.flatMap((c) => n[c.a].p.toArray())), 3)); gs.setAttribute('iB', ia(new Float32Array(P.flatMap((c) => n[c.b].p.toArray())), 3)); this.sF = ia(new Float32Array(P.flatMap(() => [-99, 0, -99, 0])), 4, 1); this.sG = ia(new Float32Array(P.flatMap((c) => [c.w, 0])), 2, 1); gs.setAttribute('iF', this.sF); gs.setAttribute('iG', this.sG);
    const gn = new THREE.InstancedBufferGeometry(), kw = new THREE.PlaneGeometry(2, 2); gn.setAttribute('position', kw.attributes.position); gn.setIndex(kw.index); gn.instanceCount = n.length; gn.setAttribute('iN', ia(new Float32Array(n.flatMap((q, i) => [...q.p.toArray(), q.l === OST || !i ? .34 : .27])), 4)); this.nF = ia(new Float32Array(n.flatMap(() => [-99, 0, -99, 0])), 4, 1); this.nG = ia(new Float32Array(n.flatMap(() => [0, this.R()])), 2, 1); gn.setAttribute('iF', this.nF); gn.setAttribute('iG', this.nG);
    const M = przepis(KSZT, true, 'y', '(1. + 1.25 * o.a)'), mat = (v, f, u, noc) => new THREE.ShaderMaterial({ vertexShader: v, fragmentShader: f, uniforms: u, transparent: true, side: THREE.DoubleSide, defines: noc ? { NOC: 1 } : {}, ...(noc ? EKRAN : { depthWrite: false, depthTest: false }) });
    this.tafle = WARSTWY.map((q, l) => [q, l]).filter(([[g]]) => g > 1).map(([, l]) => { const a = new THREE.Vector2(GLEB / 2 + .85, WYS / 2 + .85), geo = new THREE.PlaneGeometry(a.x * 2, a.y * 2), u = { uK0: w.uK0, uKS: w.uKS, uR: { value: a }, uB: { value: 0 }, uSila: { value: 1 } }, m = new THREE.Mesh(geo, null); m.rotation.y = Math.PI / 2; m.position.x = miejsce(l); m.l = l; m.renderOrder = 0; m.m = { ciemna: mat(TAFLA_V, TAFLA_F, u, true), jasna: mat(TAFLA_V, TAFLA_F, u, false) }; m.u = u; m.t0 = -99; this.g.add(m); return m; });
    this.st = new THREE.Mesh(gs, null); this.ne = new THREE.Mesh(gn, null); this.st.frustumCulled = this.ne.frustumCulled = false; this.st.renderOrder = 1; this.ne.renderOrder = 2; this.g.add(this.st, this.ne); this.mS = { ciemna: M.ciemna(w)[0], jasna: M.jasna(w)[0] }; this.mS.ciemna.uniforms.uGr.value = 4.4; this.mS.jasna.uniforms.uGr.value = .9; this.mN = { ciemna: mat(NEURON_V, NEURON_F, w, true), jasna: mat(NEURON_V, NEURON_F, w, false) };
  }
  motyw(n) { this.nazwa = n; const M = MOTYWY[n], tlo = new THREE.Color(getComputedStyle(document.documentElement).getPropertyValue('--tlo2').trim()), w = this.w; w.uK0.value.copy(rgb(M.spoczynek)); w.uKS.value.copy(rgb(M.siec[0])); w.uKD.value.copy(rgb(M.siec[1])); { const c = tlo.getHex(); w.uTlo.value.copy(rgb(c)); } this.st.material = this.mS[n]; this.ne.material = this.mN[n]; this.tafle.forEach((q) => { q.material = q.m[n]; }); this.r.setClearColor(tlo, 1); this.opis(); }
  jezyk() { this.opis(); }
  adres(a) { return `https://wojarnik.com/sites/${a[1]}/?lang=${J.i ? 'en' : 'pl'}&theme=${this.nazwa === 'jasna' ? 'light' : 'dark'}`; }
  opis() {
    const a = this.art; this.dz.forEach((d, i) => d.classList.toggle('na', !!a && i === a[0])); if (!a) { this.wynik.replaceChildren(); return; }
    const d = document.createElement('small'), l = document.createElement('a'); d.textContent = SIEC.dzialy[a[0]][1 + J.i]; l.href = this.adres(a); l.target = '_blank'; l.rel = 'noopener'; l.setAttribute('aria-describedby', 'nk'); l.textContent = tn([a[2], a[3]]); this.wynik.replaceChildren(d, l);
  }
  // kolejny artykuł; kliknięcie w neuron działu wybiera następny artykuł z tego działu
  nastepny(dzial) { const A = SIEC.artykuly, n = A.length; for (let q = 0; q < n; q++) { const i = (this.kol + q) % n; if (dzial === undefined ? true : A[i][0] === dzial) { if (dzial === undefined) this.kol = i + 1; else if (A[i] === this.art && A.filter((x) => x[0] === dzial).length > 1) continue; else this.kol = i + 1; return A[i]; } } return A.find((x) => x[0] === dzial); }
  pobudz(start, spokoj = this.spokoj) {
    const n = this.n, P = this.pol, T = this.w.uT.value, wyj = n[start].l === OST, art = this.nastepny(wyj ? start - this.od[OST] : undefined), cel = this.od[OST] + art[0]; this.zeg = []; this.start.classList.add('uzyte', 'gra'); P.forEach((c) => { c.hc = 0; }); n.forEach((q) => { q.hc = 0; });
    if (wyj) start = Math.floor(this.R() * this.od[1]); const L0 = n[start].l, zw = wyj ? .75 : 0, cz = (l) => T + zw + (l - L0) * KROK; let akt = new Map([[start, 1]]); const uzyte = [], swieci = [[start, cz(L0), 1]];
    for (let l = L0; l < OST; l++) {
      const kand = new Map(); P.forEach((c, i) => { if (akt.has(c.a)) { const s = (c.w + .55 * this.R()) * akt.get(c.a); kand.set(c.b, (kand.get(c.b) ?? 0) + s); } }); const wyb = l === OST - 1 ? [cel] : [...kand].sort((x, y) => y[1] - x[1]).slice(0, SZER[l]).map((q) => q[0]), nast = new Map(wyb.map((j, q) => [j, 1 - .10 * q]));
      P.forEach((c, i) => { if (!akt.has(c.a)) return; const dalej = nast.has(c.b), s = dalej ? 1 : .34; this.sF.array.set([cz(l), s * (.55 + .45 * akt.get(c.a)), -99, 0], i * 4); if (dalej) uzyte.push([i, l]); else if (l < OST - 1 || this.R() < .5) swieci.push([c.b, cz(l + 1), .22]); }); nast.forEach((s, j) => swieci.push([j, cz(l + 1), s])); akt = nast;
    }
    const kon = cz(OST), wst = (l) => kon + .35 + (OST - 1 - l) * KROK * .8; uzyte.forEach(([i, l]) => { this.sF.array[i * 4 + 2] = wst(l); this.sF.array[i * 4 + 3] = .9; });
    if (wyj) P.forEach((c, i) => { if (c.b === cel) { this.sF.array[i * 4 + 2] = T; this.sF.array[i * 4 + 3] = .7; } });
    const naj = new Map(); swieci.forEach(([j, q, s]) => { if (!naj.has(j) || naj.get(j)[1] < s) naj.set(j, [q, s]); }); naj.forEach(([q, s], j) => { this.nF.array.set([q, s, s > .5 ? wst(n[j].l - .1) : -99, s > .5 ? .7 : 0], j * 4); }); if (wyj) { this.nF.array.set([T, 1, -99, 0], cel * 4); }
    this.tafle.forEach((q) => { if (q.l >= L0) q.t0 = cz(q.l); });
    // ślad drogi zostaje, a użyte połączenia robią się mocniejsze
    const slad = () => { uzyte.forEach(([i]) => { P[i].hc = 1; P[i].w = Math.min(1, P[i].w + .22); }); P.forEach((c) => { if (!c.hc) c.w = Math.max(.08, c.w * .97); }); n.forEach((q, j) => { q.hc = (naj.get(j)?.[1] ?? 0) > .5 ? 1 : 0; }); }, gotowe = () => { this.art = art; this.opis(); this.start.classList.remove('gra'); };
    if (spokoj) { slad(); gotowe(); P.forEach((c) => { c.h = c.hc; }); n.forEach((q) => { q.h = q.hc; }); this.sF.array.fill(0); this.nF.array.fill(0); } else { this.dz.forEach((d) => d.classList.remove('na')); const za = (c, f) => this.zeg.push([c, f]); for (let l = L0; l <= OST; l++) za(cz(l), () => this.dzwiek?.(.92 - l * .24, .55)); za(kon, gotowe); za(kon + .35 + KROK * .9, slad); }
    this.sF.needsUpdate = this.nF.needsUpdate = true;
  }
  // cicha iskra, gdy gra muzyka
  iskra(m, v) { const j = Math.round(clamp((88 - m) / 55) * (this.od[OST] - 1)), i = j * 4; if (this.w.uT.value - this.nF.array[i] < 3) return; this.nF.array.set([this.w.uT.value, .25 + .5 * v, -99, 0], i); this.nF.needsUpdate = true; }
  naEkran(p) { const v = this.v ??= new THREE.Vector3(); v.copy(p).applyMatrix4(this.g.matrixWorld).project(this.cam); return [(v.x + 1) / 2 * this.pl.clientWidth, (1 - v.y) / 2 * this.pl.clientHeight]; }
  najblizszy(e, max) { const b = this.pl.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let m = max, k = max > 999 ? 0 : -1; this.n.forEach((q, i) => { const s = this.naEkran(q.p), d = Math.hypot(s[0] - x, s[1] - y); if (d < m) { m = d; k = i; } }); return k; }
  rozmiar(max) {
    const w = this.pl.clientWidth, h = this.pl.clientHeight, dpr = Math.min(devicePixelRatio || 1, max, Math.sqrt(3e6 / (w * h || 1))), et = Math.max(...this.dz.map((d) => d.offsetWidth)), k = [w, h, dpr.toFixed(2), et].join(); if (!w || !h || k === this.klucz) return; this.klucz = k; this.r.setPixelRatio(dpr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld();
    const s = Math.tan(FOV * Math.PI / 360), pol = s * D * w / h, jp = 2 * pol / w, wolne = 2 * pol - (et + 50) * jp, sk = Math.min(wolne / (2 * PX + 2), s * D * 2 / 12.2); this.g.scale.set(sk, sk * clamp(s * D * 2 / 12.2 / sk, 1, 1.9), sk); this.odst = .34 / jp + 8; this.g.position.y = 0; this.g.position.x = -pol + PX * sk; this.w.uPx.value = 2 * s / (h * Math.min(1, dpr));
    // góra sieci leży w linii --gora z arkusza stylów, czyli równo z górą napisu „Serwis naukowy”, a pierwszy punkt dotyka lewego brzegu
    const st = getComputedStyle(this.pl), cel = parseFloat(st.getPropertyValue('--gora')), lewo = parseFloat(st.getPropertyValue('--lewo')) + 10, v = new THREE.Vector3(); this.g.rotation.set(...POZA, 0); for (let k = 0; k < 3; k++) { this.g.updateMatrixWorld(true); const q = this.naEkran(this.n[0].p), gora = Math.min(q[1] - 10, ...this.tafle.flatMap((t) => [-1, 1].map((z) => this.naEkran(v.set(t.position.x, t.u.uR.value.y, z * (t.u.uR.value.x - .5)))[1]))); this.g.position.y += (gora - cel) * jp; this.g.position.x += (lewo - q[0]) * jp; }
     this.w.uDpr.value = Math.max(1, dpr);
  }
  klatka(dt, spokoj, max) {
    this.spokoj = spokoj; if (!this.wid || !this.st.material) return; this.rozmiar(max); const W = this.w; W.uT.value += spokoj ? 0 : dt; const T = W.uT.value; if (this.zeg.length) { const go = this.zeg.filter((z) => z[0] <= T); this.zeg = this.zeg.filter((z) => z[0] > T); go.forEach((z) => z[1]()); }
    const c = spokoj ? [0, 0] : this.cel; this.obr[0] = damp(this.obr[0], c[0], 2.2, dt); this.obr[1] = damp(this.obr[1], c[1], 2.2, dt); this.g.rotation.set(POZA[0] + this.obr[1] * .16, POZA[1] + this.obr[0] * .22 + (spokoj ? 0 : .06 * Math.sin(T * .21)), 0); this.g.updateMatrixWorld(true);
    this.pol.forEach((q, i) => { q.h = damp(q.h, q.hc, q.hc ? 2.6 : 1.8, dt); this.sG.array[i * 2] = q.wp = damp(q.wp ?? q.w, q.w, 1.6, dt); this.sG.array[i * 2 + 1] = q.h; }); this.sG.needsUpdate = true; this.n.forEach((q, i) => { const ce = i === this.nad ? .8 : q.hc; q.h = damp(q.h, ce, i === this.nad ? 9 : 2.4, dt); this.nG.array[i * 2] = q.h; }); this.nG.needsUpdate = true;
    this.tafle.forEach((q) => { const d = T - q.t0; q.u.uB.value = d > 0 && !spokoj ? Math.min(1, d / .12) * Math.exp(-d * 1.5) : 0; }); { const s = this.naEkran(this.n[0].p); this.start.style.transform = `translate(${s[0].toFixed(1)}px,${s[1].toFixed(1)}px)`; } this.dz.forEach((d, i) => { const s = this.naEkran(this.n[this.od[OST] + i].p); d.style.transform = `translate(${(s[0] + this.odst).toFixed(1)}px,${s[1].toFixed(1)}px) translateY(-50%)`; });
    this.r.render(this.scena, this.cam);
  }
}
