// Materiały wspólne dla czołówki, przykładu próby i sieci neuronowej.
export const strunaV = (K) => /* glsl */`
attribute vec4 iS; attribute vec3 iP; uniform float uPx, uGr, uMinPx, uDpr; varying vec3 vK; varying float vV, vS, vA, vR, vC, vW, vPx, vP, vO; ${K}
vec3 pkt(float s, out Nic o){ o = krzywa(iS.x, iS.y, iS.zw, s); vec3 p = o.p; float t = uT - iP.y;
  if (t < 9. && uRz < .5) { float q = 0.; for (int n = 1; n < 7; n++) { float k = float(n); q += sin(k * PI * iP.x) * sin(k * PI * s) / (k * k) * cos(k * t * 11.) * exp(-(.55 + .22 * k) * t); } p.KIER += q * iP.z; } return p; }
void main(){ float s = position.x; Nic o, o2; vec3 a = pkt(s, o), b = pkt(s + (s > .995 ? -.004 : .004), o2); if (s > .995) b = a + (a - b);
  #ifdef CIEN
  float ga = a.z + 3.4, gb = b.z + 3.4; a = vec3(a.x + ga * .30, a.y - ga * .22, -3.4); b = vec3(b.x + gb * .30, b.y - gb * .22, -3.4);
  #endif
  vec4 A = modelViewMatrix * vec4(a, 1.), B = modelViewMatrix * vec4(b, 1.); vec3 T = normalize(B.xyz - A.xyz), E = normalize(-A.xyz), Q = normalize(cross(T, E));
  vC = czeka(int(iS.x + .5)); float px = -A.z * uPx, gr = (iS.w < .34 ? .0165 : iS.w < .7 ? .0095 : .0125) * uGr * GRUBOSC; float r = max(gr, uMinPx * px), pd = px / uDpr;
  #ifdef GLADKA
  // promień w pikselach ekranu plus jeden piksel zapasu na wygładzenie brzegu
  vPx = max(gr / pd, .5); r = (vPx + 1.) * pd; vW = clamp(gr / pd / .5, .45, 1.);
  #else
  vPx = r / pd; vW = 1.;
  #endif
  A.xyz += Q * position.y * r + E * .05; vK = o.k; vV = position.y; vS = s; vA = o.a; vR = iS.z; { int zp = int(iS.x + .5); vP = puls(zp, iS.y, iS.zw, s); vO = blysk(zp); } gl_Position = projectionMatrix * A; }`;
// noc: struna jest cienkim promieniem światła, po wybranych czasem przebiega gładki błysk
export const STRUNA_NOC = /* glsl */`
varying vec3 vK; varying float vV, vS, vA, vR, vC, vW, vPx, vP, vO; uniform float uT, uR, uRz;
void main(){ float v2 = vV * vV, ez = min(60., vPx * vPx / .62), rd = exp(-v2 * ez) * mix(1., sqrt(ez / 60.), .45), po = exp(-v2 * 6.) - .0025;
  float ob = fract(uT * (.07 + .05 * vR) + vR * 7.31), x = WZDLUZ, og = x > 0. ? pow(max(0., 1. - x / .22), 2.4) : exp(x * 160.);
  float moc = mix(.30 + .05 * sin(uT * (.7 + vR) + vR * 30.) + .18 * vC, .54 + .80 * vP, vA), kon = smoothstep(0., .05, vS) * smoothstep(1., .95, vS) * .8 + .2;
  vec3 c = vK * (rd * mix(.95, .84, vA) + po * mix(.20, .060 + .11 * vP, vA)) * moc + (vK * .5 + .5) * rd * vA * vP * .16 + (vK * .45 + .55) * og * vO * vA * step(.70, vR) * (rd * .75 + po * .22);
  gl_FragColor = vec4(c * kon * uR * (1. - .40 * uRz), 1.); }`;
// lato: gładka struna, cienka i jasna
export const STRUNA_LATO = /* glsl */`
varying vec3 vK; varying float vV, vS, vA, vR, vC, vW, vPx, vP, vO; uniform float uT, uR, uRz;
void main(){ float od = abs(vV) * (vPx + 1.), kr = clamp(vPx + .5 - od, 0., 1.); if (kr * uR < .02) discard; float vv = clamp(vV * (vPx + 1.) / vPx, -1., 1.), h = sqrt(max(0., 1. - vv * vv));
  vec3 b = vR < .5 ? vec3(.735, .650, .535) : vec3(.800, .725, .600), k = mix(mix(b, vec3(.66, .50, .33), .20 * vC), mix(vK * .94, vK * vK * .96, .82 * min(1., vP)), vA);
  float d = .76 + .28 * clamp(-.48 * vv + .80 * h, 0., 1.), sp = pow(clamp(-.40 * vv + .915 * h, 0., 1.), 30.);
  vec3 c = k * d + vec3(1., .96, .86) * sp * (.20 + .22 * vA * vP); c = mix(c, vec3(.965, .940, .895), .34 * uRz); gl_FragColor = vec4(c, smoothstep(0., .022, vS) * smoothstep(1., .978, vS) * kr * uR * vW * mix(.84, .74 + .26 * min(1., vP), vA) * (1. - .30 * uRz)); }`;
export const STRUNA_CIEN = 'varying vec3 vK; varying float vV, vS, vA, vR, vC, vW, vPx, vP, vO; uniform float uR; void main(){ float a = exp(-vV * vV * 4.) - .018; gl_FragColor = vec4(.44, .32, .20, a * .055 * uR * smoothstep(0., .25, vS) * smoothstep(1., .72, vS)); }';

export const tkaninaV = (K) => /* glsl */`
attribute vec2 iT; varying vec3 vK, vN, vE; varying vec2 vU; varying float vA, vZ, vSz, vP; ${K}
vec3 pk(float u, float s, out Nic o){ o = krzywa(iT.x, u * ostatnia(int(iT.x + .5)), vec2(.5), s); vec3 p = o.p;
  #ifdef CIEN
  float g = p.z + 3.4; p = vec3(p.x + g * .30, p.y - g * .22, -3.4);
  #endif
  return p; }
void main(){ float u = uv.x, s = uv.y; Nic o, n; int z = int(iT.x + .5); vU = uv; vZ = iT.x; vSz = szerTk(z); if (czynne(z) <= 0.) { gl_Position = vec4(2., 2., 2., 1.); vK = vN = vE = vec3(0.); vA = vP = 0.; return; }
  vP = puls(z, u * ostatnia(z), vec2(.5), s);
  vec3 a = pk(u, s, o), b = pk(u + .02, s, n), c = pk(u, s + .004, n); vN = normalMatrix * normalize(cross(b - a, c - a) + vec3(0., 0., 1e-6)); vec4 m = modelViewMatrix * vec4(a, 1.); vE = -m.xyz; vK = o.k; vA = o.t; gl_Position = projectionMatrix * m; }`;
const TK = 'varying vec3 vK, vN, vE; varying vec2 vU; varying float vA, vZ, vSz, vP; uniform float uT, uR, uRz; float hh(float x){ return fract(sin(x * 127.1) * 43758.5); } float nn(float x){ float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(hh(i), hh(i + 1.), f); }';
// noc: zorza, delikatna zasłona światła
export const TK_NOC = /* glsl */`${TK}
void main(){ if (vA * uR < .01) discard; float c = max(.22, abs(dot(normalize(vN), normalize(vE)))), u = vU.x * 9. + vZ * 13., s = vU.y;
  float sm = .45 + .55 * nn(u * 1.1 + uT * .18 + s * .8) * (.6 + .7 * nn(u * 3.3 - uT * .26 + s * 1.7)), pi = smoothstep(0., .16, s) * smoothstep(1., .62, s) * .72 + .28 * smoothstep(0., .03, s) * smoothstep(1., .97, s);
  gl_FragColor = vec4(vK * min(.30, .085 / c) * sm * mix(pi, 1., STALA) * (.40 + 1.25 * vP) * vA * uR * (1. - .45 * uRz), 1.); }`;
// lato: cienki, jasny len; półprzezroczysty, ale z ciężarem
export const TK_LATO = /* glsl */`${TK}
void main(){ if (vA * uR < .01) discard; vec3 N = normalize(vN), E = normalize(vE); if (dot(N, E) < 0.) N = -N; float c = max(.16, dot(N, E));
  vec2 q = vec2(vU.x * vSz * 34., vU.y * GESTOSC), f = fwidth(q); float pr = sin(q.x * 6.283) * smoothstep(.5, .2, f.x), wa = sin(q.y * 6.283) * smoothstep(.5, .2, f.y), sl = (nn(floor(q.x) * 1.7 + 3.) - .5) * .5 + (nn(q.y * .06 + floor(q.x) * 9.1) - .5) * .3;
  float d = dot(N, normalize(vec3(-.45, .50, .74))), sw = .90 + .14 * smoothstep(-.35, 1., d);
  vec3 k = mix(vK, vec3(1., .985, .950), .30) * (sw + .022 * (pr + wa) + .035 * sl) + vec3(1.) * pow(1. - c, 1.6) * .05;
  float al = 1. - pow(1. - .50, 1. / max(c, .40)); al += .03 * pr * wa + .05 * sl;
  gl_FragColor = vec4(mix(k, vec3(.965, .940, .895), .34 * uRz), clamp(al, 0., .88) * (.52 + .48 * min(1., vP)) * vA * uR * (1. - .35 * uRz) * smoothstep(0., .012, vU.y) * smoothstep(1., .988, vU.y)); }`;
export const TK_CIEN = `${TK} void main(){ gl_FragColor = vec4(mix(vK, vec3(.55, .40, .25), .35), .11 * vA * uR * smoothstep(0., .16, vU.x) * smoothstep(1., .84, vU.x) * smoothstep(0., .3, vU.y) * smoothstep(1., .7, vU.y)); }`;
