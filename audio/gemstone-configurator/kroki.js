// Śledzenie promieni w małych krokach (Windows, Direct3D). Opis kroków i powód: szablon_shader.js, „to samo śledzenie w małych krokach”.
// Ten moduł kompiluje małe programy, trzyma tekstury ze stanem promieni i wykonuje kroki wprost przez WebGL, z pominięciem three.js (kilkadziesiąt rysowań na próbkę).
// Silnik widzi go jak zwykły materiał: rys(m, rt) z m.kroki = {wn, zw} trafia do rysuj(). Bufory zdjęcia, mieszanie i szablon są te same co dla trace().
import {kroki as TRESC} from './shader.js';
const WSPOLNE = ['start', 'startPlan', 'brylaKolumna', 'cienKolumna', 'matKolumna', 'pierwszy', 'swiatlo', 'dodaj', 'dalej', 'koniec', 'zlozenie', 'zlozPlan', 'maska'];
const OTOCZENIE = [['brylaStudio', 'matStudio'], ['brylaPokoj', 'matPokoj'], ['brylaSalon', 'matSalon']], ZWROTNICA = ['brylaZwrotnica', 'matZwrotnica', 'akryl'];
// programy potrzebne do wariantu (te same numery co programy[] w silniku: 0 studio, 1 pokój, 2 salon, +3 zwrotnica)
export const czesci = idx => [...WSPOLNE, ...OTOCZENIE[idx % 3], ...(idx > 2 ? ZWROTNICA : [])];
const KAFEL = 1 << 19;   // piksele kafla: ok. 350 bajtów stanu na piksel, czyli ok. 180 MB pamięci karty
const plaska = v => typeof v === 'number' ? [v] : typeof v === 'boolean' ? [+v] : v == null ? [0] : v.toArray ? v.toArray() : Array.isArray(v) ? v.flatMap(plaska) : [...v];
const WLASNE = new Set(['uPrz', 'uOdb', 'uIx', 'uBaza', 'uCien', 'uPierw', 'uPlan', 'uAk', 'uKaf', 'uOds']);

export class Kroki {
  constructor(r, dokladnie = false) {
    const gl = this.gl = r.getContext(); this.r = r; this.dokladnie = dokladnie; this.P = {}; this.obietnice = {}; this.zestaw = null; this.maski = new WeakMap(); this.rown = gl.getExtension('KHR_parallel_shader_compile');
    this.vao = gl.createVertexArray(); this.naraz = 0; this.czekaja = []; this.kafel = KAFEL;
    const jedna = d => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(d)); return t; };
    this.pusta = jedna([0, 0, 0, 0]); this.szara = jedna([128, 128, 128, 255]); r.resetState();
  }
  gotowe(nazwy) { return nazwy.filter(n => this.P[n]).length; }
  // Kompiluje program i raz go używa na jednym pikselu. Sterownik tłumaczy program na kod karty dopiero przy pierwszym użyciu i blokuje wtedy grafikę przeglądarki;
  // rozłożone na małe programy trwa to krótko, a czas trafia do raportu. zapis(nazwa) zwraca funkcję kończącą wpis: (sekundy użycia, błąd).
  przygotuj(n, zapis) { return this.obietnice[n] ??= this.kompiluj(n, zapis).catch(e => { delete this.obietnice[n]; throw e; }); }
  async kompiluj(n, zapis) {
    while (this.naraz >= 4) await new Promise(r => this.czekaja.push(r));   // cztery naraz: kompilator Direct3D pracuje w osobnych wątkach
    this.naraz++; const koniec = zapis?.(n), gl = this.gl, zgin = () => { if (gl.isContextLost()) throw new Error(`Utracono kontekst WebGL podczas przygotowania (${n}).`); };
    try {
      zgin(); const p = gl.createProgram(), sh = (typ, t) => { const s = gl.createShader(typ); gl.shaderSource(s, '#version 300 es\n' + t); gl.compileShader(s); gl.attachShader(p, s); return s; };
      const a = sh(gl.VERTEX_SHADER, 'void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}'), b = sh(gl.FRAGMENT_SHADER, TRESC[n]()); gl.linkProgram(p);
      while (this.rown && !gl.getProgramParameter(p, this.rown.COMPLETION_STATUS_KHR)) { await new Promise(r => setTimeout(r, 12)); zgin(); }
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { zgin(); throw new Error(`Błąd kompilacji ${n}: ${(gl.getShaderInfoLog(b) || gl.getShaderInfoLog(a) || gl.getProgramInfoLog(p) || 'nieznany').slice(0, 500)}`); }
      gl.deleteShader(a); gl.deleteShader(b); const P = {n, p, u: {}, tex: []}; gl.useProgram(p);
      for (let i = 0, ile = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < ile; i++) {
        const w = gl.getActiveUniform(p, i), naz = w.name.replace(/\[0\]$/, ''), loc = gl.getUniformLocation(p, w.name);
        if (w.type === gl.SAMPLER_2D) { gl.uniform1i(loc, P.tex.length); P.tex.push(naz); } else P.u[naz] = {loc, typ: w.type, ile: w.size, ost: null};
      }
      const t = performance.now(); this.rozgrzej(P); const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); this.r.resetState();
      while (s && gl.getSyncParameter(s, gl.SYNC_STATUS) !== gl.SIGNALED) { await new Promise(r => setTimeout(r, 4)); zgin(); }
      gl.deleteSync(s); this.P[n] = P; koniec?.((performance.now() - t) / 1000);
    } catch (e) { koniec?.(0, e); throw e; } finally { this.naraz--; this.czekaja.shift()?.(); }
  }
  rozgrzej(P) {
    const gl = this.gl, Z = this.bufory(this.zestaw?.w ?? 64, this.zestaw?.h ?? 64);
    const cel = {start: Z.S[0], startPlan: Z.S[0], dalej: Z.S[1], pierwszy: Z.F, akryl: Z.K, swiatlo: Z.L, dodaj: Z.I, koniec: Z.I, zlozenie: Z.M, maska: Z.K}[P.n] ?? (P.n.startsWith('mat') ? Z.M : P.n.startsWith('bryla') || P.n.startsWith('cien') ? P.n.startsWith('cien') ? Z.C : Z.H : null);
    if (!cel) return; this.poczatek(); gl.viewport(0, 0, 1, 1); this.rys(P, cel.fb, {});
  }
  // tekstury stanu dla kafla w x h. Liczba wyjść programu zawsze równa się liczbie buforów celu: inaczej ANGLE kompiluje program drugi raz, w wątku grafiki.
  bufory(w, h) {
    if (this.zestaw?.w === w && this.zestaw.h === h) return this.zestaw; const gl = this.gl, st = this.zestaw; if (st) { for (const t of st.tex) gl.deleteTexture(t); for (const f of st.fbo) gl.deleteFramebuffer(f); gl.deleteRenderbuffer(st.gl); }
    const Z = this.zestaw = {w, h, tex: [], fbo: []}, F = gl.RGBA32F, P = this.dokladnie ? F : gl.RGBA16F; gl.activeTexture(gl.TEXTURE0);
    const tx = f => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, f, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); Z.tex.push(t); return t; };
    const cel = (...L) => { const fb = gl.createFramebuffer(), t = L.map(tx); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); t.forEach((x, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, x, 0)); gl.drawBuffers(t.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); Z.fbo.push(fb); return {fb, t}; };
    Z.H = cel(F, F); Z.gl = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, Z.gl); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT32F, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, Z.gl);
    Z.S = [cel(F, F, F, F), cel(F, F, F, F)]; Z.M = cel(P, P, F, F); Z.F = cel(F, F); Z.L = cel(F, F, P, P, P, P); Z.C = cel(gl.R8, gl.R8); Z.I = cel(F, F); Z.K = cel(F);
    for (const f of Z.fbo) { gl.bindFramebuffer(gl.FRAMEBUFFER, f); const s = gl.checkFramebufferStatus(gl.FRAMEBUFFER); if (s !== gl.FRAMEBUFFER_COMPLETE && !gl.isContextLost()) throw new Error(`Niepełny bufor kroków (0x${s.toString(16)}).`); }
    this.jedn = []; if (h > 64 && gl.getError() === gl.OUT_OF_MEMORY) { this.kafel >>= 1; return this.bufory(w, h >> 1); }   // za mało pamięci karty: mniejsze kafle
    return Z;
  }
  poczatek() {
    const gl = this.gl; gl.bindVertexArray(this.vao); for (const k of [gl.BLEND, gl.DEPTH_TEST, gl.STENCIL_TEST, gl.SCISSOR_TEST, gl.CULL_FACE, gl.POLYGON_OFFSET_FILL, gl.SAMPLE_ALPHA_TO_COVERAGE]) gl.disable(k);
    gl.colorMask(true, true, true, true); gl.depthMask(true); gl.depthFunc(gl.LESS); gl.clearDepth(1); gl.blendEquation(gl.FUNC_ADD); this.jedn = []; this.akt = null;
  }
  ust(P, k, v) {   // jedna zmienna programu, tylko gdy się zmieniła; program musi być włączony
    const u = P.u[k]; if (!u) return; const gl = this.gl, a = plaska(v), o = u.ost; if (o && o.length === a.length) { let i = 0; while (i < a.length && a[i] === o[i]) i++; if (i === a.length) return; } u.ost = a;
    if (u.typ === gl.FLOAT) gl.uniform1fv(u.loc, a); else if (u.typ === gl.FLOAT_VEC2) gl.uniform2fv(u.loc, a); else if (u.typ === gl.FLOAT_VEC3) gl.uniform3fv(u.loc, a); else if (u.typ === gl.FLOAT_VEC4) gl.uniform4fv(u.loc, a); else gl.uniform1iv(u.loc, a);
  }
  rys(P, fb, wej, wl = null) {
    const gl = this.gl; if (this.akt !== P) { gl.useProgram(P.p); this.akt = P; } if (wl) for (const k in wl) this.ust(P, k, wl[k]); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    P.tex.forEach((n, i) => { const t = wej[n] ?? this.zewn?.[n] ?? this.pusta; if (this.jedn[i] !== t) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); this.jedn[i] = t; } }); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  // ---------- piksele zbiegłe (próbkowanie adaptacyjne): kopia znaczników szablonu, którą może czytać krok start
  maskaDla(rt) {
    const gl = this.gl; let m = this.maski.get(rt); if (m && m.w === rt.width && m.h === rt.height) return m; if (m) { gl.deleteTexture(m.t); gl.deleteFramebuffer(m.fb); }
    m = {w: rt.width, h: rt.height, t: gl.createTexture(), fb: gl.createFramebuffer()}; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, m.t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R8, m.w, m.h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, m.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, m.t, 0); gl.disable(gl.SCISSOR_TEST); gl.colorMask(true, true, true, true); gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 0]); this.maski.set(rt, m); return m;
  }
  czyscMaske(rt, p = null) { const gl = this.gl, m = this.maskaDla(rt); gl.bindFramebuffer(gl.FRAMEBUFFER, m.fb); gl.colorMask(true, true, true, true); if (p) { gl.enable(gl.SCISSOR_TEST); gl.scissor(...p); } else gl.disable(gl.SCISSOR_TEST); gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 0]); this.r.resetState(); }
  znacz(rt, poprz, p) { const gl = this.gl, m = this.maskaDla(rt); this.poczatek(); gl.enable(gl.SCISSOR_TEST); gl.scissor(...p); gl.viewport(0, 0, m.w, m.h); this.rys(this.P.maska, m.fb, {tPrev: this.r.properties.get(poprz).__webglTexture}); this.r.resetState(); }
  // ---------- jedno wywołanie materiału: uSpp próbek od uStart w obszarze nożyc bufora rt
  rysuj(m, rt) {
    const {gl, r} = this, U = m.uniforms, {wn, zw} = m.kroki; if (gl.isContextLost()) return; r.setRenderTarget(rt); const cel = r.properties.get(rt).__webglFramebuffer;
    const [X, Y, W, H] = rt.scissorTest ? [rt.scissor.x, rt.scissor.y, rt.scissor.z, rt.scissor.w] : [0, 0, rt.width, rt.height]; if (W <= 0 || H <= 0) return;
    const [bOt, mOt] = OTOCZENIE[wn], Q = n => this.P[n], bryly = [Q(zw ? 'brylaZwrotnica' : 'brylaKolumna'), Q(bOt)], cienie = [Q('cienKolumna'), Q(bOt)], maty = [Q('matKolumna'), ...(zw ? [Q('matZwrotnica')] : []), Q(mOt)];
    const uzyte = [...new Set([...(m.plan ? [Q('startPlan'), Q('zlozPlan')] : [Q('start'), Q('pierwszy'), Q('swiatlo'), Q('dodaj'), Q('dalej'), Q('koniec'), Q('zlozenie'), ...(zw ? [Q('akryl')] : []), ...cienie]), ...bryly, ...maty])];
    // tekstury materiałów wczytuje three.js
    const zewn = {}; for (const P of uzyte) for (const n of P.tex) if (!(n in zewn) && U[n]) { const t = U[n].value; if (!t?.image) { zewn[n] = this.szara; continue; } const w = r.properties.get(t); if (!w.__webglTexture || w.__version !== t.version) r.initTexture(t); zewn[n] = r.properties.get(t).__webglTexture ?? this.szara; } this.zewn = zewn;
    // kafel: pasy pełnej szerokości bufora, najwyżej KAFEL pikseli
    const kw = Math.max(this.zestaw?.w ?? 0, W), kh = Math.max(16, Math.floor(this.kafel / kw)); const Z = this.bufory(kw, kh); this.poczatek();
    for (const P of uzyte) { gl.useProgram(P.p); this.akt = P; for (const k in P.u) if (!WLASNE.has(k) && U[k]) this.ust(P, k, k === 'uHdri' && wn === 1 ? 0 : U[k].value); this.ust(P, 'uOds', wn === 1); }
    const maska = m.stencilWrite ? this.maski.get(rt)?.t ?? this.pusta : this.pusta, start = U.uStart.value, spp = m.plan ? 1 : U.uSpp.value, waga = m.blendAlpha ?? 1, n0 = spp * (1 - waga) / waga, odb = U.uMaxB.value, tlo2 = U.uTlo.value === 2;
    const [H0, H1] = Z.H.t, [m0, m1, m2, m3] = Z.M.t, [f0, f1] = Z.F.t, [l0, l1, l2, l3, l4, l5] = Z.L.t, [i0, i1] = Z.I.t;
    for (let y = 0; y < H; y += Z.h) {
      const w = W, h = Math.min(Z.h, H - y), prz = [X, Y + y]; for (const P of uzyte) { gl.useProgram(P.p); this.akt = P; this.ust(P, 'uPrz', prz); this.ust(P, 'uKaf', prz); }
      const trafienie = (st, plan, b) => {
        gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.ALWAYS); for (const P of bryly) { this.rys(P, Z.H.fb, {tRo: st[0], tRd: st[1]}, {uCien: false, uPierw: plan || b === 0}); gl.depthFunc(gl.LESS); } gl.disable(gl.DEPTH_TEST);
        for (const P of maty) this.rys(P, Z.M.fb, {s1: st[1], s2: st[2], s3: st[3], hA: H0, hB: H1}, {uPlan: plan, uOdb: b});
      };
      const doCelu = () => { gl.viewport(0, 0, rt.width, rt.height); gl.enable(gl.SCISSOR_TEST); gl.scissor(X, Y + y, w, h); };
      if (m.plan) {
        gl.viewport(0, 0, w, h); this.rys(Q('startPlan'), Z.S[0].fb, {}); trafienie(Z.S[0].t, true, 0);
        doCelu(); this.rys(Q('zlozPlan'), cel, {s1: Z.S[0].t[1], hA: H0, hB: H1, m0, m3}); gl.disable(gl.SCISSOR_TEST); continue;
      }
      for (let s = 0; s < spp; s++) {
        const los = {uIx: start + s, uBaza: start}; let a = 0, st = Z.S[0].t; gl.viewport(0, 0, w, h); this.rys(Q('start'), Z.S[0].fb, {tMaska: maska}, los);
        gl.blendFunc(gl.ONE, gl.ONE);
        for (let b = 0; b < odb; b++) {
          trafienie(st, false, b); const T = {s0: st[0], s1: st[1], s2: st[2], s3: st[3], hA: H0, hB: H1, m0, m1, m2, m3, f0, k0: Z.K.t[0]};
          if (b === 0) { this.rys(Q('pierwszy'), Z.F.fb, T); if (zw) this.rys(Q('akryl'), Z.K.fb, T); }
          this.rys(Q('swiatlo'), Z.L.fb, T, {...los, uOdb: b, uAk: !!zw});
          for (const P of cienie) this.rys(P, Z.C.fb, {tRo: l1, tRd: l0}, {uCien: true, uPierw: false});
          if (b) gl.enable(gl.BLEND); this.rys(Q('dodaj'), Z.I.fb, {l0, l2, l3, l4, l5, tCien: Z.C.t[0]}); gl.disable(gl.BLEND);
          if (b < odb - 1 || tlo2) { a = 1 - a; this.rys(Q('dalej'), Z.S[a].fb, T, {...los, uOdb: b, uAk: !!zw}); st = Z.S[a].t; }
        }
        gl.enable(gl.BLEND); if (tlo2) this.rys(Q('koniec'), Z.I.fb, {s1: st[1], s2: st[2], s3: st[3]});
        gl.blendColor(0, 0, 0, 1 / (n0 + s + 1)); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); doCelu();
        if (m.stencilWrite) { gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP); gl.stencilMask(0); }
        this.rys(Q('zlozenie'), cel, {i0, i1, f0, f1}); gl.disable(gl.BLEND); gl.disable(gl.STENCIL_TEST); gl.stencilMask(255); gl.disable(gl.SCISSOR_TEST);
      }
    }
    r.resetState();
  }
}
