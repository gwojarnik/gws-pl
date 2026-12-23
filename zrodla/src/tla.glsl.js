// Tła rysowane na całym oknie: granatowe niebo z kometami oraz letnie okno za lnianą firanką.
export const TLO_V = 'varying vec2 v; void main(){ v = position.xy * .5 + .5; gl_Position = vec4(position.xy, 1., 1.); }';
const SZUM = /* glsl */`
float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1., 0.)), f.x), mix(h1(i + vec2(0., 1.)), h1(i + 1.), f.x), f.y); }
float fb(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + 17.3; a *= .5; } return s; }`;
export const NOC_F = /* glsl */`
varying vec2 v; uniform vec2 uR, uMy; uniform float uT; uniform vec4 uStrz; uniform float uSt; ${SZUM}
vec3 gwiazdy(vec2 p, float g, float prog, float sila){
  vec2 c = floor(p * g), f = fract(p * g) - .5; float r = h1(c + g); if (r < prog) return vec3(0.);
  vec2 o = (vec2(h1(c + 3.1), h1(c + 7.7)) - .5) * .7; float d = length(f - o) / g * uR.y, m = (r - prog) / (1. - prog), q = h1(c + 11.3);
  float b = (.35 + 1.5 * pow(m, 5.)) * (.78 + .22 * sin(uT * (.6 + 2. * q) + q * 40.));
  vec3 k = q < .5 ? vec3(.74, .84, 1.) : q < .8 ? vec3(1.) : vec3(1., .86, .70);
  return k * sila * b * (exp(-d * d * .9) + .13 * m * m * exp(-d * .32)); }
float kometa(vec2 p, vec2 a, vec2 b, float t, float dl){
  if (t <= 0. || t >= 1.) return 0.; vec2 d = normalize(b - a), h = mix(a, b, t), q = p - h; float x = dot(q, -d), y = abs(q.x * d.y - q.y * d.x);
  float o = x > 0. ? pow(max(0., 1. - x / dl), 2.2) * exp(-pow(y / (.0016 + .010 * x), 2.)) : 0.; return (o * .85 + exp(-dot(q, q) * 26000.) * 1.4 + exp(-length(q) * 120.) * .35) * smoothstep(0., .12, t) * smoothstep(1., .82, t); }
void main(){
  float as = uR.x / uR.y; vec2 p = vec2(v.x * as, v.y), m = uMy * .012;
  vec3 c = mix(vec3(.040, .078, .200), vec3(.074, .145, .370), smoothstep(1.05, .0, length((v - vec2(.72, .40)) * vec2(1., .95))));
  c = mix(c, vec3(.030, .055, .150), smoothstep(.55, 1.1, v.y) * .5);
  float pas = p.y - .52 - (p.x - as * .55) * .55, dm = exp(-pas * pas * 13.), n = fb(p * 3.2 + 4.), n2 = fb(p * 7. + 9.);
  c += dm * (vec3(.10, .14, .27) * n * n * 1.6 + vec3(.13, .09, .16) * n2 * n * .7);
  c += gwiazdy(p + m * .4, 34., .80, .55) + gwiazdy(p + m * .8, 19., .82, .85) + gwiazdy(p + m * 1.5, 8., .84, 1.25) + gwiazdy(p + 5. + m * .3, 62., mix(.93, .70, dm), .42);
  // rozproszone snopy światła zza strun
  vec2 q = p - vec2(as * .93, 1.35); float kt = atan(q.x, -q.y); for (int i = 0; i < 3; i++) { float f = float(i), kk = -.62 + f * .27 + .035 * sin(uT * .13 + f * 2.); c += vec3(.20, .30, .62) * exp(-pow((kt - kk) / (.030 + .014 * f), 2.)) * .20 * smoothstep(1.9, .1, length(q)); }
  for (int i = 0; i < 3; i++) { float f = float(i), T = 8.5 + f * 3.7, cz = uT / T + f * .37, id = floor(cz), t = fract(cz) * T / 1.9, r = h1(vec2(id, f + 2.)), r2 = h1(vec2(id + 5., f)); vec2 a = vec2(as * (.74 + .40 * r), 1.06), b = a + vec2(-.50 - .2 * r2, -.42 - .22 * r) ; c += vec3(.86, .93, 1.) * kometa(p, a, b, t, .34) * .85; }
  c += vec3(1., .96, .86) * kometa(p, uStrz.xy, uStrz.zw, uSt, .30) * 1.5;
  gl_FragColor = vec4(c + (h1(gl_FragCoord.xy) - .5) / 200., 1.); }`;
export const LATO_F = /* glsl */`
// Złota polska jesień za lnianą zasłoną: rozmyte korony drzew i niskie słońce. Nic tu nie spada i nie przelatuje.
varying vec2 v; uniform vec2 uR, uMy; uniform float uT; ${SZUM}
float fald(float x){ return .56 * sin(x * 31. + 1.5 * sin(x * 5.3 + .5) + .14 * sin(uT * .35 + x * 2.)) + .28 * sin(x * 63. + 2. * sin(x * 8.1 + 1.) + .16 * sin(uT * .28 + 1.)) + .16 * sin(x * 118. + 3. * sin(x * 6.3)); }
void main(){
  float as = uR.x / uR.y, px = 1. / uR.y; vec2 p = vec2(v.x * as, v.y) + uMy * vec2(.010, .004);
  // korony drzew, mocno rozmyte
  float k1 = fb(p * vec2(2.6, 2.2) + 3.), k2 = fb(p * vec2(4.6, 4.0) + 11.), ni = smoothstep(.25, 1.05, v.y + .35 * (k1 - .5));
  vec3 g = mix(vec3(.830, .640, .340), vec3(.950, .815, .500), k2); g = mix(g, vec3(.780, .520, .270), smoothstep(.48, .76, k1) * .62); g = mix(g, vec3(.690, .650, .450), smoothstep(.55, .80, fb(p * 3.1 + 27.)) * .45); g = mix(g, vec3(.975, .945, .880), ni * .80); g = mix(g, vec3(.780, .660, .490), smoothstep(.26, .0, v.y) * .5);
  for (int i = 0; i < 3; i++) { float f = float(i), x0 = as * (.56 + .17 * f) + .02 * sin(v.y * 3. + f), w = .012 + .006 * h1(vec2(f, 4.)); g = mix(g, vec3(.70, .60, .48), .30 * smoothstep(w * 2.2, w * .4, abs(p.x - x0)) * smoothstep(1.05, .3, v.y)); }
  g += vec3(1., .86, .56) * .26 * exp(-length((p - vec2(as * .84, .86)) * vec2(1., 1.15)) * 2.0);
  // len: ciężkie, spokojne fałdy
  float x = p.x + .010 * sin(v.y * 3. + uT * .22) * (1. - v.y), f = fald(x), df = (fald(x + .002) - fald(x - .002)) / .004 * .016;
  float sw = clamp(.84 + .20 * f - .34 * df, 0., 1.16), gest = .56 + .22 * min(1.4, abs(df)) - .12 * f, wt; { vec2 q = p * uR.y / 2.6; wt = (sin(q.x * PIW) + sin(q.y * PIW)) * .005 + (vn(vec2(p.x * 300., p.y * 5.)) - .5) * .024 + (vn(vec2(p.x * 6., p.y * 300.)) - .5) * .016; }
  vec3 len = mix(vec3(.865, .800, .700), vec3(.992, .975, .935), smoothstep(.45, 1.04, sw)) * (.94 + .06 * sw + wt);
  vec3 c = mix(g * (.92 + .1 * sw), len, clamp(gest * mix(1., .66, smoothstep(.36, .80, v.x)) + wt * 2., 0., .93)); c = mix(c, vec3(.965, .945, .905), smoothstep(.52, .0, v.x) * .72);
  gl_FragColor = vec4(c + (h1(gl_FragCoord.xy) - .5) / 220., 1.); }`.replace(/PIW/g, '3.14159');
