// Opis kształtu strun. Z tego samego wzoru korzystają struny, tkanina między nimi i ich cienie,
// a czołówka, przykład próby i sieć neuronowa różnią się tylko funkcją krzywa().
export const DL = 9.0;
const WSP = /* glsl */`
#define PI 3.14159265
uniform float uT, uSzum, uRz; uniform vec3 uK0;
struct Nic { vec3 p; vec3 k; float a; float t; };
float szmer(vec2 r, float s){ return sin(s * (11. + 8. * r.x) + uT * (3.1 + 3.6 * r.y) + r.x * 40.) + .6 * sin(s * (26. + 9. * r.y) - uT * (4.6 + 3. * r.x) + r.y * 70.); }
float hx(float a, float b){ return fract(sin(a * 12.9898 + b * 78.233) * 43758.5453); }
// Każdy obszar ma swój gest światła i swój rytm (w uderzeniach, tych samych co w muzyce). Struny pozostają proste.
float rytm(int z, float u, float j, vec2 r, float s){
  float b = uT / .9375;
  if (z == 0) { float q = abs(fract(b / 8.) * 2. - 1.) * 1.3 - .65; return exp(-pow((u - q) / .15, 2.)); }                                   // rynek: przeczesywanie w tę i z powrotem
  if (z == 1) { float n = floor(b / 2.), f = smoothstep(0., .5, fract(b / 2.)), i = floor(j + .5), h = .18 + .74 * mix(hx(i, n - 1.), hx(i, n), f); return .92 * smoothstep(h + .012, h - .012, s) + .45 * exp(-pow((s - h) / .022, 2.)); } // finanse: słupki wykresu
  if (z == 2) { return .5 + .5 * clamp(2.6 * sin(b * PI / 4.), -1., 1.) * clamp(u * 9., -1., 1.); }                                           // prawo: dwie szale, raz jedna, raz druga
  if (z == 3) { float d = abs(u) * 2., q = fract(b / 3.) * 1.5; return exp(-pow((d - q) / .24, 2.)); }                                         // strategia: od środka ku wariantom
  if (z == 4) { float c = 4. + 5. * r.x, f = fract(b / c + r.y), g = f * c; return exp(-g * 1.5) * (.55 + .45 * smoothstep(0., .4, s)) + .9 * exp(-pow((s - g * .8) / .08, 2.)) * exp(-g * .5); } // okazje: iskry
  float y = .5 + .5 * cos(b * PI / 3.5); return exp(-pow((s - y) / .075, 2.));                                                                 // audyt: skaner
}`;

// Czołówka. Części strun: 0-5 obszary (po 10 strun), 6 dane, 7 waga decyzji, 8 skala organizacji (po 12).
export const KSZTALT = /* glsl */`${WSP}
const float L = ${DL.toFixed(1)};
uniform float uSzer; uniform float uX[9], uB[9], uG[6], uW[9], uD[9], uCz[9]; uniform vec3 uKO[6], uKW[9]; uniform float uCelX[12], uJest, uWiele, uNaj[9];
float front(float v, float s){ return smoothstep(0., .32, v * 1.32 - (1. - s)); }   // zmiana spływa po strunie z góry na dół
vec3 mieszaj(vec3 p, vec3 a, vec3 b, vec3 c, vec3 w){ float q = max(1., w.x + w.y + w.z); return p * (1. - (w.x + w.y + w.z) / q) + (a * w.x + b * w.y + c * w.z) / q; }
float czynne(int z){ return z < 6 ? uG[z] : uW[(z - 6) * 3] + uW[(z - 6) * 3 + 1] + uW[(z - 6) * 3 + 2]; }
float ostatnia(int z){ return z < 6 ? 9. : z == 8 ? 11. : z == 6 ? 11. + step(.5, uW[2]) : 12.; }
float szerTk(int z){ return uB[z]; }
float czeka(int z){ return uCz[z] + uNaj[z]; }   // pod kursorem: przymiarka, czyli kolor i rytm obszaru, zanim ktoś go wybierze
float blysk(int z){ return z < 6 ? 0. : 1.; }
float puls(int z, float j, vec2 r, float s){ return z < 6 ? min(1.25, rytm(z, j / 9. - .5, j, r, s) + uWiele * exp(-fract(uT / .9375 / 16.) * 14.)) : .62 + .10 * sin(uT * 1.1 + j * .5); }
Nic krzywa(float zb, float j, vec2 r, float s){
  Nic o; int z = int(zb + .5); float n = z < 6 ? 10. : 12., u = j / (n - 1.) - .5, w = uB[z], cx = uX[z], y = (s - .5) * L, e = sin(PI * s), ob = smoothstep(0., .2, s) * smoothstep(1., .8, s);
  vec3 p = vec3(cx + u * w, y, 0.);
  if (z < 6) {
    // obszar: po wyborze struny się prostują i napinają; zmienia się tylko światło
    float a = front(uG[z], s); o.p = p; o.k = mix(uK0, uKO[z], max(a, uNaj[z])); o.a = max(a, .62 * uNaj[z]); o.t = a;
  } else {
    int b = (z - 6) * 3; vec3 v = vec3(front(uW[b], s), front(uW[b + 1], s), front(uW[b + 2], s)), A, B, C, t; float fi = 2. * PI * j / 12.;
    if (z == 6) {
      // dane: arkusz obrócony do widza, konektory sięgające wybranych obszarów, zamknięty klosz
      A = vec3(cx + u * w * 1.10, y, u * w * .80 + .22 * ob * sin(PI * s));
      B = mix(vec3(uCelX[int(clamp(j, 0., 11.) + .5)], 0., -.55), vec3(cx + u * w * .55, 0., 0.), smoothstep(0., 1., s)); B.y = y;
      float R = w * .60, h = .95; C = mix(vec3(cx + R * cos(fi - h), 0., R * sin(fi - h)), vec3(cx + R * cos(fi + h), 0., R * sin(fi + h)), s); C.y = y; t = vec3(.8, .0, .7);
    } else if (z == 7) {
      // waga: luźne wrzeciono, wrzeciono z łagodną talią, zwarty skręt
      float R = w * .60, d = uT * .10, ra = R * (.30 + .70 * e), rb = R * (.92 - .50 * exp(-pow((s - .5) / .17, 2.)) - .25 * (1. - ob)), rc = R * .50 * (1. + .25 * pow(abs(2. * s - 1.), 2.));
      A = vec3(cx + ra * cos(fi + d), y, ra * sin(fi + d)); B = vec3(cx + rb * cos(fi - d + s * 1.1), y, rb * sin(fi - d + s * 1.1)); C = vec3(cx + rc * cos(fi + s * 2.9), y, rc * sin(fi + s * 2.9)); t = vec3(.55, .6, .5);
    } else {
      // skala: wąska wstęga, trzy kolumny, szeroka rozpięta powierzchnia
      A = vec3(cx + u * w * .42, y, .16 * e * sin(u * 2.));
      float ko = floor(j / 4.) - 1., bi = mod(j, 4.) / 3. - .5; B = vec3(cx + ko * w * .44 + bi * w * .24, y, ko * w * .14);
      C = mix(vec3(cx + u * w * .40, 0., u * w * 1.35), vec3(cx + u * w * 1.45, 0., -u * w * .3), s); C.y = y; C.x += e * w * .06 * sin(uT * .5); t = vec3(.7, .0, .85);
    }
    o.p = mieszaj(p, A, B, C, v); o.k = mieszaj(uK0, uKW[b], uKW[b + 1], uKW[b + 2], v); o.a = min(1., v.x + v.y + v.z); o.t = dot(t, v);
  }
  // falowanie jak łan na wietrze: jedna szeroka fala idzie przez wszystkie struny, które czekają na odpowiedź
  float fa = uSzum * (1. - o.a) * e * mix(1., z < 6 ? .50 : 1., uJest);
  o.p.z += fa * (.62 * sin(s * 4.1 - uT * .85 + p.x * .62) + .26 * sin(s * 7.3 + uT * .55 + p.x * 1.1)); o.p.x += fa * (.20 * sin(s * 3.4 - uT * .70 + p.x * .5) + .018 * szmer(r, s));
  o.p.z += uD[z] * .16 * sin(PI * s * (1. + mod(j, 3.))) * sin(uT * 21. + j * 1.7);
  o.p.z -= uRz * 2.6; o.p.x -= uRz * .45; return o;
}`;

export const PROBA = /* glsl */`${WSP}
uniform float uPol, uWys, uZr, uSk; uniform vec4 uQ[36]; uniform float uH[4], uFs[16], uFn[16]; uniform vec3 uKV[4];
// każda struna jest sprawdzana osobno, jedna po drugiej: światło schodzi po niej z góry i prostuje ją za sobą
float idx(float z, float j){ return z > 50. ? j : uFs[int(z + .5)] + j; } float czolo(float g){ return (uSk - g / 35. * .75) / .45 * 1.5; } float swiatlo(float s, float c){ return exp(-pow((s - c + .16) / .05, 2.)) * step(.02, c) * step(c, 1.3); }
float czynne(int z){ return step(1.5, uFn[z]) * step(.02, uSk); } float ostatnia(int z){ return uFn[z] - 1.; } float szerTk(int z){ return 1.; } float czeka(int z){ return 1.7; } float blysk(int z){ return 1.; }
float puls(int z, float j, vec2 r, float s){ return .50 + 1.1 * swiatlo(s, czolo(idx(float(z), j))); }
Nic krzywa(float zb, float j, vec2 r, float s){
  Nic o; float g = idx(zb, j), cz = czolo(g); int i0 = int(clamp(floor(g), 0., 35.)), i1 = min(i0 + 1, 35); vec4 q = mix(uQ[i0], uQ[i1], zb > 50. ? 0. : fract(g)); int v = int(uQ[i0].z + .5);
  float gt = smoothstep(0., .44, cz - s), so = max(gt, uZr * (1. - smoothstep(.0, .36, s))), h = uH[v], bl = swiatlo(s, cz);
  float xs = uPol * mix(q.x, q.y, smoothstep(.14, .86, s)), xd = uPol * (r.x * 2. - 1.) * .90 + .62 * sin(s * 4.6 + r.y * 19. + uT * (.45 + .35 * r.y)) + .30 * sin(s * 8.5 - uT * .75 + r.x * 31.);
  float x = mix(xd, xs, so), z = mix(.95 * sin(s * 4. + uT * .6 + r.x * 25.), (float(v) - 1.5) * .34 * sin(PI * s), so);
  x += q.w * gt * smoothstep(.05, .5, s) * (.040 * sin(uT * 6.1 + s * 27. + r.x * 9.) + .045 * sin(uT * 4.3 - s * 18. + r.y * 7.));
  o.p = vec3(x, (.5 - s) * 2. * uWys, z); o.a = clamp(max(gt * h, bl), 0., 1.); o.k = mix(uK0, uKV[v], gt * min(1., h * 1.6)); o.t = smoothstep(.7, 1., gt) * h * h * .8; return o;
}`;

// Sieć neuronowa przy serwisie naukowym. Struna łączy neuron warstwy z neuronem następnej: iA, iB to jej końce,
// iF = (czas i siła sygnału w przód, czas i siła powrotu), iG = (waga połączenia, ślad ostatniej odpowiedzi).
export const SIEC = /* glsl */`${WSP}
attribute vec3 iA, iB; attribute vec4 iF; attribute vec2 iG; uniform vec3 uKS, uKD; uniform float uTrw, uPolX;
float czynne(int z){ return 0.; } float ostatnia(int z){ return 0.; } float szerTk(int z){ return 1.; } float blysk(int z){ return 0.; } float czeka(int z){ return -.75 + 3. * iG.x * iG.x; }
float droga(float t0, float s){ return (uT - t0) / uTrw * 1.12 - s; }
float swiatlo(float t0, float si, float s){ return si * smoothstep(0., .12, droga(t0, s)) * exp(-max(0., uT - t0 - s * uTrw) * 1.5); }
float glowa(float t0, float si, float s){ return si * exp(-pow(droga(t0, s) / .075, 2.)); }
float puls(int z, float j, vec2 r, float s){ return .42 + 1.5 * glowa(iF.x, iF.y, s) + 1.2 * glowa(iF.z, iF.w, 1. - s) + .25 * iG.y; }
Nic krzywa(float zb, float j, vec2 r, float s){
  Nic o; vec3 p = vec3(mix(iA.x, iB.x, s), mix(iA.yz, iB.yz, mix(s, smoothstep(0., 1., s), .72))); p.y += .035 * sin(PI * s) * sin(uT * (.8 + .6 * r.x) + r.y * 40.);
  float f = swiatlo(iF.x, iF.y, s), b = swiatlo(iF.z, iF.w, 1. - s), od = fract(uT / 7.5) * 1.7 - .35, od2 = exp(-pow((p.x / (2. * uPolX) + .5 - od) / .10, 2.));   // sieć oddycha: słaba fala przechodzi przez warstwy
  o.p = p; o.a = clamp(max(max(f, b), (.78 + .10 * sin(uT * 1.6 - s * 5.)) * iG.y) + .24 * od2 * r.x, 0., 1.); o.k = mix(uK0, mix(uKS, uKD, clamp(max(b * 1.4, iG.y), 0., 1.)), min(1., o.a * 1.7)); o.t = 0.; return o; }`;
