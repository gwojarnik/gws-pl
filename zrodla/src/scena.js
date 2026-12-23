import * as THREE from 'three';
import { clamp, damp, los } from './util.js';
import { KSZTALT, DL } from './ksztalt.glsl.js';
import { strunaV, STRUNA_NOC, STRUNA_LATO, STRUNA_CIEN, tkaninaV, TK_NOC, TK_LATO, TK_CIEN } from './struny.glsl.js';
import { TLO_V, NOC_F, LATO_F } from './tla.glsl.js';
import { MOTYWY } from './motywy.js';
import { listwa, szklo } from './rama.js';

const ILE = [10, 10, 10, 10, 10, 10, 12, 12, 12];           // strun w każdej części
const N = ILE.reduce((a, b) => a + b, 0), SEG = 210;
export const rgb = (h) => new THREE.Vector3((h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255);
const KAT = .56, DYST = 19, FOV = 30;

// mieszanie jak światło na ekranie: nakładające się struny nie prześwietlają obrazu
export const EKRAN = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneMinusDstColorFactor, blendDst: THREE.OneFactor, depthWrite: false, depthTest: false };
// jeden przepis na materiały dla wszystkich strun na stronie; kier: w którą stronę odchyla się szarpnięta struna
export function przepis(K, poziomo, kier = 'z', grubosc = '1.') {
  const V = strunaV(K), T = tkaninaV(K), D = { KIER: kier, GRUBOSC: grubosc, WZDLUZ: poziomo ? '(ob * 1.3 - .15 - vS)' : '(vS - (1.15 - ob * 1.3))', STALA: poziomo ? '1.' : '0.', GESTOSC: poziomo ? '700.' : (DL * 34).toFixed(1) };
  const mat = (vs, fs, u, o = {}, d = {}) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: u, side: THREE.DoubleSide, transparent: true, defines: { ...D, ...d }, ...o });
  const ekran = EKRAN;
  return { ciemna: (u) => [mat(V, STRUNA_NOC, { ...u, uGr: { value: 6.2 }, uMinPx: { value: 2.6 } }, ekran), mat(T, TK_NOC, u, ekran)], jasna: (u) => [mat(V, STRUNA_LATO, { ...u, uGr: { value: 1.1 }, uMinPx: { value: .5 } }, { depthWrite: false }, { GLADKA: 1 }), mat(T, TK_LATO, u, { depthWrite: false })],
    cienie: (u) => [mat(T, TK_CIEN, u, { depthWrite: false, depthTest: false }, { CIEN: 1 }), mat(V, STRUNA_CIEN, { ...u, uGr: { value: 5 }, uMinPx: { value: 2.4 } }, { depthWrite: false, depthTest: false }, { CIEN: 1 })] };
}
// wstążka zwrócona do widza: x = położenie wzdłuż struny, y = bok
export function geoStrun(S, P, seg = SEG) {
  const g = new THREE.InstancedBufferGeometry(), V = new Float32Array((seg + 1) * 6), I = []; for (let i = 0; i <= seg; i++) { V.set([i / seg, -1, 0, i / seg, 1, 0], i * 6); if (i < seg) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  g.setAttribute('position', new THREE.BufferAttribute(V, 3)); g.setIndex(I); g.instanceCount = S.length / 4; g.setAttribute('iS', new THREE.InstancedBufferAttribute(S, 4)); const aP = new THREE.InstancedBufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('iP', aP); return [g, aP];
}
export function geoTkanin(ile, a = 28, b = 130) { const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1, a, b); g.setAttribute('position', p.attributes.position); g.setAttribute('uv', p.attributes.uv); g.setIndex(p.index); g.instanceCount = ile; g.setAttribute('iT', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: ile }, (_, i) => [i, 0]).flat()), 2)); return g; }

export class Scena {
  constructor(r) {
    this.r = r; const s = this.scena = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(FOV, 1, .1, 120); this.g = new THREE.Group(); s.add(this.g);
    const f = (n) => ({ value: new Array(n).fill(0) }), v3 = (n) => ({ value: Array.from({ length: n }, () => new THREE.Vector3()) });
    this.w = { uT: { value: 0 }, uSzum: { value: 1 }, uSzer: { value: 10 }, uX: f(9), uB: f(9), uG: f(6), uW: f(9), uD: f(9), uCz: f(9), uKO: v3(6), uKW: v3(9), uK0: { value: new THREE.Vector3() }, uCelX: f(12), uJest: { value: 0 }, uWiele: { value: 0 }, uNaj: f(9), uPx: { value: .01 }, uDpr: { value: 1 } };
    this.t = { uT: this.w.uT, uR: { value: new THREE.Vector2(1, 1) }, uMy: { value: new THREE.Vector2() }, uStrz: { value: new THREE.Vector4() }, uSt: { value: 0 } };
    const tlo = new THREE.BufferGeometry(); tlo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    const mt = (fr) => new THREE.ShaderMaterial({ vertexShader: TLO_V, fragmentShader: fr, uniforms: this.t, depthTest: false, depthWrite: false });
    this.tlo = new THREE.Mesh(tlo, null); this.tlo.frustumCulled = false; this.tlo.renderOrder = -100; s.add(this.tlo); this.mTlo = { ciemna: mt(NOC_F), jasna: mt(LATO_F) };

    const R = los(11), S = new Float32Array(N * 4); this.zP = new Float32Array(N * 3); this.mapa = []; let n = 0; ILE.forEach((ile, z) => { for (let j = 0; j < ile; j++, n++) { S.set([z, j, R(), R()], n * 4); this.zP.set([.5, -99, 0], n * 3); this.mapa.push([z, j]); } });
    const [wst, aP] = geoStrun(S, this.zP), tk = geoTkanin(9), P = przepis(KSZTALT, false); this.aP = aP;
    this.rzedy = [0, 1, 2].map((k) => {
      const uR = { value: k ? 0 : 1 }, u = { ...this.w, uR, uRz: { value: k } }, st = new THREE.Mesh(wst, null), tka = new THREE.Mesh(tk, null); st.frustumCulled = tka.frustumCulled = false; this.g.add(st, tka);
      const o = { st, tka, uR, m: { ciemna: P.ciemna(u), jasna: P.jasna(u) }, cien: null }; if (!k) { o.cien = P.cienie(u).map((m, i) => { const c = new THREE.Mesh(i ? wst : tk, m); c.frustumCulled = false; c.renderOrder = -90 + i; this.g.add(c); return c; }); } return o;
    });
    this.listwy(); this.stan = { obszary: [0, 0, 0, 0, 0, 0], dane: -1, waga: -1, skala: -1, ile: 0, otwarte: 0 }; this.ray = new THREE.Raycaster(); this.pl = new THREE.Plane(); this.v = new THREE.Vector3(); this.pp = null; this.strz = 9; this.opoz = [];
  }
  // rama strun: dwie proste listwy (tylko wersja jasna)
  listwy() {
    this.rama = new THREE.Group(); this.g.add(this.rama); const m = szklo(); this.belki = [-1, 1].map((z) => { const b = new THREE.Mesh(new THREE.BufferGeometry(), m); b.position.y = z * DL / 2; b.renderOrder = 30; this.rama.add(b); return b; });
  }
  motyw(n) {
    const M = this.M = MOTYWY[n], noc = n === 'ciemna'; this.nazwa = n; this.tlo.material = this.mTlo[n]; M.obszary.forEach((h, i) => this.w.uKO.value[i].copy(rgb(h))); [...M.dane, ...M.waga, ...M.skala].forEach((h, i) => this.w.uKW.value[i].copy(rgb(h))); this.w.uK0.value.copy(rgb(M.spoczynek));
    this.rzedy.forEach((q, k) => { [q.st.material, q.tka.material] = q.m[n]; const b = 20 - k * 6; q.st.renderOrder = b + 2; q.tka.renderOrder = b + 1; q.cien?.forEach((c) => { c.visible = !noc; }); }); this.rama.visible = !noc;
  }
  // lewy: ułamek szerokości okna zajęty przez panel. Na ekranie szerszym niż Full HD struny kończą się tam, gdzie treść, a niebo idzie dalej.
  rozmiar(w, h, dpr, lewy) {
    const a = w / h, t = Math.tan(FOV * Math.PI / 360) * a, c = Math.cos(KAT), s = Math.sin(KAT), waski = this.waski = w < 860, D = this.D = waski ? 18.6 : DYST, nL = waski ? -.97 : lewy * 2 - 1 + .05, ram = Math.min(1, 1920 / w), nP = waski ? .97 : .985 * ram;
    const S = this.S = t * D * (nP - nL) / (c + t * s * (nP + nL) / 2); this.cam.aspect = a; this.cam.updateProjectionMatrix(); this.g.rotation.y = -KAT; this.g.position.set(nL * t * (D + s * S / 2) + c * S / 2, 0, 0); this.cam.position.set(0, .25, D); this.cam.lookAt(0, 0, 0); this.g.updateMatrixWorld(true);
    const j = S / (6 + 3 * 1.3 + 5 * .24 + 3 * .42 + .3); let x = -S / 2 + .15 * j; ILE.forEach((_, z) => { const b = (z < 6 ? 1 : 1.3) * j; this.w.uX.value[z] = x + b / 2; this.w.uB.value[z] = b; x += b + (z < 5 ? .24 : .42) * j; });
    this.w.uSzer.value = S; this.w.uPx.value = 2 * Math.tan(FOV * Math.PI / 360) / (h * Math.min(1, dpr)); this.w.uDpr.value = Math.max(1, dpr); this.t.uR.value.set(w * dpr, h * dpr); this.xs = this.mapa.map(([z, k]) => this.w.uX.value[z] + (k / (ILE[z] - 1) - .5) * this.w.uB.value[z]);
    this.belki.forEach((b) => { b.geometry.dispose(); b.geometry = listwa(S + .45); });
    this.wys = h; this.szer = w; this.lewy = lewy;
  }
  ustaw(s) {
    const p = this.stan; this.stan = s; if (!this.M || s.cicho) return; const ruch = [];
    s.obszary.forEach((v, i) => { if (v !== p.obszary[i]) ruch.push([i, v]); }); ['dane', 'waga', 'skala'].forEach((k, i) => { if (s[k] !== p[k]) ruch.push([6 + i, s[k] >= 0]); });
    for (const [z, wl] of ruch) { if (this.nazwa === 'ciemna' && wl && ruch.length === 1) this.strzal(z); this.opoz.push([z, this.w.uT.value + (this.nazwa === 'ciemna' && wl && ruch.length === 1 ? .42 : .02)]); }
  }
  // kometa wpada z góry nieba w wybraną część strun
  strzal(z) { const q = this.naEkran(this.w.uX.value[z], DL * .46, 0), a = this.szer / this.wys; this.t.uStrz.value.set(Math.min(a * 1.02, q[0] / this.wys + .62), 1.12, q[0] / this.wys - .035, 1 - q[1] / this.wys - .02); this.strz = 0; }
  naEkran(x, y, z) { const v = this.v.set(x, y, z).applyMatrix4(this.g.matrixWorld).project(this.cam); return [(v.x + 1) / 2 * this.szer, (1 - v.y) / 2 * this.wys]; }
  // miejsce na płaszczyźnie strun pod punktem ekranu (0-1) i numer części strun, która tam jest
  punkt(x, y) { this.ray.setFromCamera({ x: x * 2 - 1, y: 1 - y * 2 }, this.cam); this.pl.setFromNormalAndCoplanarPoint(this.v.set(0, 0, 1).applyQuaternion(this.g.quaternion), this.g.position); const h = this.ray.ray.intersectPlane(this.pl, new THREE.Vector3()); return h && this.g.worldToLocal(h); }
  grupa(h) { if (!h || Math.abs(h.y) > DL / 2) return -1; let m = .25, k = -1; this.w.uX.value.forEach((x, i) => { const d = Math.abs(h.x - x) - this.w.uB.value[i] / 2; if (d < m) { m = d; k = i; } }); return k; }
  szarp(i, gdzie, sila, glos = true) { this.zP.set([clamp(gdzie, .06, .94), this.w.uT.value, sila], i * 3); this.aP.needsUpdate = true; if (glos) this.dzwiek?.(i / (N - 1), Math.min(.8, Math.abs(sila) * 1.7)); }
  klatka(s) {
    const { dt } = s, z = this.stan, W = this.w; W.uT.value += s.spokoj ? 0 : Math.min(dt, .05); const t = W.uT.value;
    const pred = s.spokoj ? 99 : dt / 1.05, idz = (o, i, cel) => { const v = o.value[i]; o.value[i] = v < cel ? Math.min(cel, v + pred) : Math.max(cel, v - pred * 1.3); };
    const gotowa = (c) => !this.opoz.some((q) => q[0] === c && q[1] > t) || s.spokoj; this.opoz = this.opoz.filter((q) => { if (q[1] > t && !s.spokoj) return true; W.uD.value[q[0]] = 1; const od = ILE.slice(0, q[0]).reduce((a, b) => a + b, 0); for (let k = 0; k < 3; k++) setTimeout(() => this.dzwiek?.((od + k * 4) / (N - 1), .4), k * 110); return false; });
    for (let i = 0; i < 6; i++) if (gotowa(i)) idz(W.uG, i, z.obszary[i] ? 1 : 0); [z.dane, z.waga, z.skala].forEach((v, q) => { if (gotowa(6 + q)) for (let k = 0; k < 3; k++) idz(W.uW, q * 3 + k, v === k ? 1 : 0); });
    for (let i = 0; i < 9; i++) { W.uD.value[i] = s.spokoj ? 0 : damp(W.uD.value[i], 0, 2.6, dt); const czeka = i < 6 ? z.otwarte === 0 : z.otwarte === i - 5; W.uCz.value[i] = damp(W.uCz.value[i], czeka ? .75 + .25 * Math.sin(t * 2.2 - i * .35) : 0, 4, dt); }
    W.uSzum.value = damp(W.uSzum.value, 1 - z.ile * .10, 2, dt); const wy = z.obszary.map((v, i) => (v ? i : -1)).filter((i) => i >= 0); W.uJest.value = damp(W.uJest.value, wy.length ? 1 : 0, 1.6, dt); W.uWiele.value = damp(W.uWiele.value, wy.length > 1 ? 1 : 0, 2, dt);
    // konektory rozdzielają się równo między wybrane obszary
    const ce = wy.length ? wy : [0, 1, 2, 3, 4, 5]; for (let k = 0; k < 12; k++) { const q = Math.floor(k * ce.length / 12), od = Math.ceil(q * 12 / ce.length), ile = Math.ceil((q + 1) * 12 / ce.length) - od, c = W.uX.value[ce[q]] + (ile > 1 ? ((k - od) / (ile - 1) - .5) * W.uB.value[ce[q]] * .9 : 0); W.uCelX.value[k] = s.spokoj ? c : damp(W.uCelX.value[k], c, 2.6, dt); }
    this.rzedy.forEach((q, k) => { if (k) q.uR.value = damp(q.uR.value, k <= z.skala ? 1 : 0, 2.2, dt); q.st.visible = q.tka.visible = q.uR.value > .01; });
    this.strz += dt / .5; this.t.uSt.value = s.spokoj ? 0 : clamp(this.strz, 0, 1); const mx = s.jest && !this.waski ? s.x - .5 : 0, my = s.jest && !this.waski ? s.y - .5 : 0; this.t.uMy.value.x = damp(this.t.uMy.value.x, mx, 2.5, dt); this.t.uMy.value.y = damp(this.t.uMy.value.y, my, 2.5, dt);
    this.cam.position.x = this.t.uMy.value.x * 1.1; this.cam.lookAt(0, 0, 0); this.cam.updateMatrixWorld();
    this.naj = -1; if (s.jest) { const h = this.punkt(s.x, s.y); if (h) { const y = h.y / DL + .5; this.naj = this.grupa(h); if (this.pp !== null && y > .02 && y < .98 && s.t - this.pt < .12 && Math.abs(h.x - this.pp) < 4) { const a = Math.min(h.x, this.pp), b = Math.max(h.x, this.pp); let co = 0; this.xs.forEach((q, i) => { if (q > a && q <= b) this.szarp(i, y, clamp(.12 + (b - a) * .3, .12, .30) * Math.sign(h.x - this.pp), co++ % 4 === 0); }); } this.pp = h.x; this.pt = s.t; } else this.pp = null; }
    for (let i = 0; i < 9; i++) W.uNaj.value[i] = s.spokoj ? +(i === this.naj) : damp(W.uNaj.value[i], i === this.naj ? 1 : 0, i === this.naj ? 7 : 3.2, dt);
    this.r.render(this.scena, this.cam);
  }
}
