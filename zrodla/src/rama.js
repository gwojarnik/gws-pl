import * as THREE from 'three';
// Rama strun w jasnej wersji: dwie takie same, proste i smukłe listwy, u góry i na dole. Półprzezroczyste jak miodowe szkło:
// środek prawie znika, widać brzegi, odblask i końce strun w środku.
export function listwa(dl) {
  const X = 160, K = 40, P = [], I = [], n = 2 / 3.2, pkt = (i, j) => {
    const u = i / X, x = (u - .5) * dl, a = j / K * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), t = Math.min(1, Math.min(i, X - i) / X * dl / .30), q = Math.sqrt(Math.max(0, 1 - (1 - t) ** 2)), wys = .125;
    return [x, Math.sign(s) * Math.abs(s) ** n * wys * q, Math.sign(c) * Math.abs(c) ** n * .20 * q]; };
  for (let i = 0; i <= X; i++) for (let j = 0; j <= K; j++) { P.push(...pkt(i, j)); if (i < X && j < K) { const a = i * (K + 1) + j, b = a + K + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  { const N = g.attributes.normal, v = new THREE.Vector3(), w = new THREE.Vector3(); for (let i = 0; i <= X; i++) { const a = i * (K + 1), b = a + K; v.fromBufferAttribute(N, a).add(w.fromBufferAttribute(N, b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); } } return g;   // bez szwu na obwodzie
}
export function szklo() {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vN, vE, vO; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); vN = normalMatrix * normal; vE = -m.xyz; vO = position; gl_Position = projectionMatrix * m; }',
    fragmentShader: /* glsl */`varying vec3 vN, vE, vO; float gh(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float gn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(gh(i), gh(i + vec2(1,0)), f.x), mix(gh(i + vec2(0,1)), gh(i + vec2(1,1)), f.x), f.y); }
      void main(){ vec3 N = normalize(vN), E = normalize(vE); if (dot(N, E) < 0.) N = -N; float br = pow(1. - dot(N, E), 2.1), sl = gn(vec2(vO.x * .30, (vO.y + vO.z) * 26.)); vec3 H = normalize(normalize(vec3(-.35, .85, .55)) + E);
        float od = pow(max(0., dot(N, H)), 46.) * (gl_FrontFacing ? 1. : .35); vec3 k = mix(vec3(.915, .815, .660), vec3(.690, .515, .335), br) * (.97 + .06 * sl);
        gl_FragColor = vec4(mix(k, vec3(1., .985, .945), od * .85), clamp(.10 + .040 * sl + .46 * br + .55 * od, 0., .92)); }` });
}
