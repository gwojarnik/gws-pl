// Głos harfy liczony w przeglądarce, bez pobierania nagrań. Każda nuta to suma drgań własnych szarpanej struny:
// opuszek blisko środka struny, miękki atak, wysokie składowe gasną szybciej, dwa kierunki drgań dają lekkie falowanie.
import { utwor } from './utwor.js';
export function nuta(m, sr) {
  const f0 = 440 * 2 ** ((m - 69) / 12), t0 = Math.min(9.5, 5.7 * 2 ** (-(m - 60) / 17)), n = Math.floor(sr * Math.min(7, t0 * .95 + .3)), o = new Float32Array(n), B = 2.4e-5 * 2 ** ((m - 48) / 14), beta = .40 - .0012 * (m - 60), fc = 1850 + 17 * m; let z = m * 7919 + 1; const los = () => (z = (z * 16807) % 2147483647) / 2147483647;
  for (let k = 1; k <= 48; k++) {
    const f = k * f0 * Math.sqrt(1 + B * k * k); if (f > Math.min(9500, sr * .45)) break;
    const a = Math.max(.10, Math.abs(Math.sin(k * Math.PI * beta))) / k ** 1.12 * Math.exp(-((f / fc) ** 1.15) * .62) * (f * f / (f * f + 150 * 150)) * (1 + .5 * Math.exp(-(((f - 240) / 90) ** 2))), s = 6.91 / t0 * (1 + .20 * (k - 1)) + 1.5e-7 * f * f;
    for (const [c, sg, df] of [[.78, s * 1.25, 0], [.22, s * .50, .12 + .22 * los()]]) { const w = 2 * Math.PI * (f + df) / sr, r = Math.exp(-sg / sr), b1 = 2 * r * Math.cos(w), b2 = -r * r, A = a * c; if (A < 1e-5) continue; const ile = Math.min(n, Math.ceil(Math.log(A / 2e-5) / sg * sr)); const ph = los() * .5; let y1 = A * Math.sin(ph - w) / r, y2 = A * Math.sin(ph - 2 * w) / (r * r); for (let i = 0; i < ile; i++) { const y = b1 * y1 + b2 * y2; o[i] += y; y2 = y1; y1 = y; } }
  }
  // drewno pudła: krótkie, ciche stuknięcie pod nutą
  for (const [f, g] of [[172, .030], [247, .024], [338, .016]]) for (let i = 0; i < sr * .16; i++) o[i] += g * Math.sin(2 * Math.PI * f * i / sr) * Math.exp(-i / sr * 34);
  const at = Math.round(sr * (.0042 - .00002 * (m - 40))); for (let i = 0; i < at; i++) o[i] *= .5 - .5 * Math.cos(Math.PI * i / at); const za = Math.round(sr * .06); for (let i = 0; i < za; i++) o[n - 1 - i] *= i / za;
  let e = 0; const ok = Math.min(n, Math.round(sr * .35)); for (let i = 0; i < ok; i++) e += o[i] * o[i]; const g = .125 / Math.sqrt(e / ok) * (m < 50 ? .92 : m > 78 ? .80 : 1); for (let i = 0; i < n; i++) o[i] *= g; return o;
}
// pogłos: spokojna sala, wysokie tony gasną wcześniej
export function sala(sr, kan) { const n = Math.round(sr * 2.9), o = new Float32Array(n); let z = 991 + kan * 7717, lp = 0; const los = () => (z = (z * 16807) % 2147483647) / 1073741823.5 - 1, pre = Math.round(sr * (.017 + kan * .004)); for (let i = pre; i < n; i++) { const t = (i - pre) / sr, a = .55 * Math.exp(-t * 7.5) + .05; lp += (los() - lp) * a; o[i] = lp * Math.exp(-t * 2.35) * Math.min(1, t / .02); } let e = 0; for (const v of o) e += v * v; const g = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) o[i] *= g; return o; }
export const poz = (m) => (m - 62) / 62, filtr = (v) => 900 + 6200 * v ** 1.25, MOKRE = .34, SUCHE = .86;

export class Harfa {
  constructor(naNute) { this.naNute = naNute; this.u = utwor(); this.bufy = new Map(); this.gra = false; }
  // nuty liczone po jednej, w przerwach między klatkami
  bufor(m) { let b = this.bufy.get(m); if (!b) { const d = nuta(m, this.ac.sampleRate); b = this.ac.createBuffer(1, d.length, this.ac.sampleRate); b.copyToChannel(d, 0); this.bufy.set(m, b); } return b; }
  async start() {
    if (this.gra) return; this.gra = true; const S = window.AudioContext || window.webkitAudioContext; if (!this.ac) { const ac = this.ac = new S({ latencyHint: 'playback' }); this.wyj = ac.createGain(); this.wyj.gain.value = 0; const kom = ac.createDynamicsCompressor(); kom.threshold.value = -14; kom.ratio.value = 2.5; kom.attack.value = .02; kom.release.value = .4; this.szyna = ac.createGain(); const su = ac.createGain(), mo = ac.createGain(), c = ac.createConvolver(); su.gain.value = SUCHE; mo.gain.value = MOKRE; const ir = ac.createBuffer(2, Math.round(ac.sampleRate * 2.9), ac.sampleRate); ir.copyToChannel(sala(ac.sampleRate, 0), 0); ir.copyToChannel(sala(ac.sampleRate, 1), 1); c.normalize = false; c.buffer = ir; this.szyna.connect(su).connect(kom); this.szyna.connect(c).connect(mo).connect(kom); kom.connect(this.wyj).connect(ac.destination); }
    await this.ac.resume(); if (!this.gra) return; const t = this.ac.currentTime; this.wyj.gain.cancelScheduledValues(t); this.wyj.gain.setValueAtTime(this.wyj.gain.value, t); this.wyj.gain.linearRampToValueAtTime(1.45, t + 1.6);
    const kol = [...new Set(this.u.nuty.map((q) => q.m))]; for (const m of kol.slice(0, 7)) this.bufor(m); const licz = (i) => { if (!this.gra || i >= kol.length) return; this.bufor(kol[i]); setTimeout(licz, 40, i + 1); }; setTimeout(licz, 40, 7);
    this.t0 = this.ac.currentTime + .25 - (this.miejsce ?? 0); this.i = this.u.nuty.findIndex((q) => q.t >= (this.miejsce ?? 0)); if (this.i < 0) this.i = 0; clearInterval(this.zegar); this.zegar = setInterval(() => this.planuj(), 60); this.planuj();
  }
  stop() { if (!this.gra) return; this.gra = false; clearInterval(this.zegar); const t = this.ac.currentTime; this.miejsce = Math.max(0, (t - this.t0) % this.u.dlugosc); this.wyj.gain.cancelScheduledValues(t); this.wyj.gain.setValueAtTime(this.wyj.gain.value, t); this.wyj.gain.linearRampToValueAtTime(0, t + .9); setTimeout(() => { if (!this.gra) this.ac.suspend(); }, 1100); }
  zagraj(m, v, t, stop) { const s = this.ac.createBufferSource(), g = this.ac.createGain(), f = this.ac.createBiquadFilter(), p = this.ac.createStereoPanner(); s.buffer = this.bufor(m); f.type = 'lowpass'; f.frequency.value = filtr(v); f.Q.value = .3; g.gain.setValueAtTime(v, t); if (stop) { g.gain.setValueAtTime(v, stop); g.gain.setTargetAtTime(0, stop, .22); } p.pan.value = Math.max(-.5, Math.min(.5, poz(m))); s.connect(f).connect(g).connect(p).connect(this.szyna); s.start(t); if (stop) s.stop(stop + 1.6); }
  // w ukrytej karcie zegar chodzi rzadziej, więc plan sięga dalej do przodu
  planuj() { const teraz = this.ac.currentTime, dalej = document.hidden ? 2.6 : .5, U = this.u; for (;;) { if (this.i >= U.nuty.length) { this.i = 0; this.t0 += U.dlugosc; } const q = U.nuty[this.i], t = this.t0 + q.t; if (t > teraz + dalej) break; if (t > teraz - .05) { const c = Math.max(t, teraz + .005); this.zagraj(q.m, q.v, c, q.stop ? this.t0 + q.stop : 0); setTimeout(() => this.gra && this.naNute?.(q.m, q.v), Math.max(0, (c - teraz) * 1000)); } this.i++; } }
  // dotknięcie struny na stronie: dźwięk z harmonii, która właśnie brzmi
  dotyk(u, sila) { if (!this.gra || !this.ac) return; const t = (this.ac.currentTime - this.t0) % this.u.dlugosc, T = this.u.takty, k = [...T].reverse().find((q) => q[0] <= Math.max(0, t)) ?? T[0], g = k[1].map((x) => x % 12); let m = 86 - Math.round(u * 36); while (!g.includes(m % 12)) m--; this.zagraj(m, Math.min(.42, sila * .5), this.ac.currentTime + .004, 0); }
}
