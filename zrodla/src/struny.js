// Moduł rysowania sześciu żywych poziomych pasm (strun) dla wariantu A „Strojenie”.
// Transpozycja 1:1 pionowych wizualizacji z oryginału gws-pl (ksztalt.glsl.js, struny.glsl.js,
// scena.js, motywy.js) na otwarty układ poziomy wariantu A, BEZ ściskania w „pęczek” / węzeł.
//
// Zasada kształtu i koloru:
// - W spoczynku (A1/A3): sześć falujących pasm wokół geometrii wzorce/README.md („łan na wietrze”).
// - Po zaznaczeniu (lub przymiarce na hover):
//   * Aktywacja spływa frontem od wiersza (t=0) do prawej krawędzi (t=1):
//     front(v, s) = smoothstep(0, 0.32, v * 1.32 - s) (narastanie ~1.05 s, opadanie ~0.8 s).
//   * Zaznaczona wstęga PROSTUJE SIĘ W OTWARTĄ, RÓWNOLEGŁĄ WSTĘGĘ 30 NITEK (13 na telefonie),
//     jak na oryginale (zero ściskania w węzły / zero pęczków!).
//   * Pod każdą aktywną wstęgą leży subtelna zasłona światła (odpowiednik TK_NOC / TK_LATO).
//   * Na każdej z 30 nitek rysowany jest 22-stopniowy gradient realizujący pełny rytm z ksztalt.glsl.js:
//     0 Rozpoznanie rynku: przeczesywanie wiązką światła w poprzek wstęgi (góra-dół).
//     1 Dane i finanse: słupki wykresu z jasnymi/głębokimi wierzchołkami (różna długość każdej nitki).
//     2 Wsparcie analizy prawnej: dwie szale wagi (naprzemienne pulsowanie górnej i dolnej połowy).
//     3 Strategia i inwestycje: symetryczna fala rozbłysku od środka ku krawędziom wstęgi.
//     4 Nowe okazje biznesowe: niezależne iskry z ogonem pędzące wzdłuż poszczególnych nitek.
//     5 Audyt używanej już AI: pionowy pasek skanera sunący płynnie tam i z powrotem.
// - Motyw ciemny: globalCompositeOperation 'lighter' dla świetlistych wstęg + kolory MOTYWY.ciemna.obszary
//   (dla pasma 1 zachowane złoto #ffb459 z A2).
// - Motyw jasny: ciepła paleta złotej polskiej jesieni bez błękitu (0 niebieskich pikseli!),
//   source-over i głębsze barwy dla aktywnych rytmów, żeby były równie wyraźne na kremowym papierze.
// - Pełna interakcja dwukierunkowa (krok 1, gdy !completed), klamra grupy .a-struny-klamra (2.6 s),
//   ochrona U2 w krokach 2-4 i gotowym szkicu, prefers-reduced-motion: reduce (statyczny czytelny kadr).
// - Bez zewnętrznych zależności i dynamicznych importów (gotowy do złożenia do IIFE).

const SEED_START = 344;
const PRNG_MULT = 16807;
const PRNG_MOD = 2147483647;
const BEAT_SEC = 0.9375;
const BRACKET_HOLD_MS = 2600;
const STATIC_PREVIEW_TIME = 1.65; // reprezentatywna zamrożona faza dla prefers-reduced-motion po wyborze
const ACTIVE_GRAD_STOPS = 22;
const MOBILE_QUERY = '(max-width: 767px)';
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

const IDLE_GRADIENT_STOPS = [
  [0.0, 0.09],
  [0.12, 0.42],
  [0.4, 0.7],
  [0.61, 0.3],
  [0.85, 0.85],
  [1.0, 0.44],
];

const PALETTE = {
  dark: {
    bands: [
      [142, 178, 255], // 0: spoczynek A1
      [115, 211, 255], // 1
      [183, 181, 255], // 2
      [158, 195, 255], // 3
      [87, 192, 226],  // 4
      [192, 177, 255], // 5
    ],
    // Własne kolory zaznaczenia wg MOTYWY.ciemna.obszary (dla pasma 1 zachowane złoto A2 #ffb459).
    selectedBands: [
      [63, 120, 255],  // 0: #3f78ff królewski błękit (rynek)
      [255, 180, 89],  // 1: #ffb459 złoto A2 (dane i finanse)
      [207, 219, 255], // 2: #cfdbff chłodna biel/błękit (prawo)
      [242, 195, 145], // 3: #f2c391 ciepły miód/piasek (strategia)
      [240, 145, 90],  // 4: #f0915a bursztyn/miedź (nowe okazje)
      [232, 101, 106], // 5: #e8656a koral/czerwień (audyt AI)
    ],
    // Jasne rdzenie / wierzchołki impulsów dla każdej z 6 usług.
    hotBands: [
      [198, 226, 255], // 0
      [255, 240, 200], // 1
      [248, 251, 255], // 2
      [255, 242, 220], // 3
      [255, 222, 188], // 4
      [255, 206, 208], // 5
    ],
    alphaIdle: 0.92,
    alphaDimmed: 0.25,
    alphaHoverIdle: 1.04,
    alphaHoverOther: 0.68,
    alphaHoverDimmed: 0.56,
    glowMult: 0.115,
    completedScale: 0.52,
  },
  light: {
    // Ciepła paleta złotej polskiej jesieni bez błękitu (każda barwa R >= B, zero niebieskiego).
    bands: [
      [138, 102, 66],  // 0
      [156, 110, 48],  // 1
      [122, 82, 58],   // 2
      [166, 126, 74],  // 3
      [133, 94, 52],   // 4
      [110, 76, 48],   // 5
    ],
    // Podstawowy kolor wstęgi zaznaczonej wg MOTYWY.jasna.obszary.
    selectedBands: [
      [168, 130, 56],  // 0: słoma / stare złoto (rynek)
      [182, 112, 22],  // 1: miód / bursztyn (dane i finanse)
      [160, 92, 46],   // 2: miedź (prawo)
      [156, 84, 62],   // 3: jarzębina / terakota (strategia)
      [112, 108, 52],  // 4: jesienna oliwka (nowe okazje)
      [116, 82, 54],   // 5: ciemny orzech (audyt AI)
    ],
    // Głębszy, nasycony odcień dla aktywnych impulsów (wierzchołków, skanera, iskier, szal) na papierze.
    deepBands: [
      [112, 78, 18],   // 0
      [124, 62, 6],    // 1
      [104, 48, 16],   // 2
      [102, 40, 26],   // 3
      [68, 66, 20],    // 4
      [70, 44, 22],    // 5
    ],
    // Delikatny ciepły ton zasłony (odpowiednik TK_LATO).
    veilBands: [
      [196, 166, 102], // 0
      [212, 158, 78],  // 1
      [192, 138, 98],  // 2
      [190, 130, 108], // 3
      [156, 150, 96],  // 4
      [156, 126, 98],  // 5
    ],
    alphaIdle: 1.0,
    alphaDimmed: 0.24,
    alphaHoverIdle: 1.12,
    alphaHoverOther: 0.68,
    alphaHoverDimmed: 0.62,
    glowMult: 0.125,
    completedScale: 0.5,
  },
};

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0 || 1e-6), 0, 1);
  return t * t * (3 - 2 * t);
}

// Front aktywacji z oryginału (ksztalt.glsl.js): płynie od wiersza (t=0) do prawej krawędzi (t=1).
function frontAt(v, t) {
  if (v <= 0) return 0;
  if (v >= 1) return 1;
  return smoothstep(0, 0.32, v * 1.32 - t);
}

function fract(x) {
  return x - Math.floor(x);
}

function hash2(a, b) {
  const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return s - Math.floor(s);
}

function damp(v, target, lambda, dt) {
  return lerp(v, target, 1 - Math.exp(-lambda * dt));
}

function lerpRgb(c1, c2, t) {
  return [
    Math.round(lerp(c1[0], c2[0], t)),
    Math.round(lerp(c1[1], c2[1], t)),
    Math.round(lerp(c1[2], c2[2], t)),
  ];
}

function rgbCss(c, alpha) {
  if (alpha !== undefined) {
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + alpha.toFixed(4) + ')';
  }
  return 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')';
}

function normalizeIndices(list) {
  if (!list) return [];
  const arr = Array.isArray(list) ? list : Array.from(list);
  const seen = new Set();
  const out = [];
  for (let i = 0; i < arr.length; i += 1) {
    const n = Number(arr[i]);
    if (Number.isInteger(n) && n >= 0 && n <= 5 && !seen.has(n)) {
      seen.add(n);
      out.push(n);
    }
  }
  out.sort((a, b) => a - b);
  return out;
}

function normalizeSingleIndex(value) {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isInteger(n) && n >= 0 && n <= 5 ? n : null;
}

function normalizeStep(value) {
  if (value === 'summary') return 'summary';
  const n = Number(value);
  if (Number.isInteger(n) && n >= 1 && n <= 4) return n;
  return 1;
}

function arraysEqual(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function createPrng(startSeed) {
  let seed = startSeed;
  return function los() {
    seed = (seed * PRNG_MULT) % PRNG_MOD;
    return seed / PRNG_MOD;
  };
}

// Stałe cechy losowe dla każdej linii (6 pasm x N linii), spójne z wzorcem seed=344.
function buildLineSeeds(lineCount) {
  const los = createPrng(SEED_START);
  const data = [];
  for (let i = 0; i < 6; i += 1) {
    const band = [];
    for (let j = 0; j < lineCount; j += 1) {
      const stopMults = [];
      for (let k = 0; k < IDLE_GRADIENT_STOPS.length; k += 1) {
        stopMults.push(0.49 + 0.65 * los());
      }
      const r1 = hash2(i + 1.3, j + 7.1);
      const r2 = hash2(j + 3.7, i + 11.9);
      // Zróżnicowanie grubości nitki jak w strunaV oryginału (gr = .0165 / .0095 / .0125).
      const weightMult = r2 < 0.34 ? 1.28 : (r2 < 0.7 ? 0.78 : 1.0);
      band.push({ stopMults, r1, r2, weightMult });
    }
    data.push(band);
  }
  return data;
}

// Transpozycja 1:1 funkcji rytm(z, u, j, r, s) z ksztalt.glsl.js.
// Zwraca { base: 0..1 (siła koloru podstawowego), hot: 0..1 (siła jasnego/głębokiego akcentu) }.
// Parametr u przebiega w poprzek wstęgi (-0.5..+0.5), s wzdłuż wstęgi od wiersza do prawej (0..1).
function ocenRytm(z, u, j, r1, r2, s, uT) {
  const b = uT / BEAT_SEC;

  if (z === 0) {
    // Rozpoznanie rynku: świetlista wiązka przeczesuje wstęgę w górę i w dół.
    const q = Math.abs(fract(b / 8) * 2 - 1) * 1.16 - 0.58;
    const d = (u - q) / 0.145;
    const beam = Math.exp(-(d * d));
    const sweepWave = 0.5 + 0.5 * Math.sin(s * 9.0 - b * 1.8 + u * 4.0);
    return {
      base: 0.28 + 0.68 * beam + 0.14 * sweepWave * (1 - beam),
      hot: Math.pow(beam, 1.8),
    };
  }

  if (z === 1) {
    // Dane i finanse: słupki wykresu rosnące i opadające wzdłuż każdej z 30 nitek (jak w szkic-najechanie.png!).
    const n = Math.floor(b / 2);
    const f = smoothstep(0, 0.55, fract(b / 2));
    const idx = Math.floor(j + 0.5);
    const h = 0.2 + 0.72 * lerp(hash2(idx, n - 1), hash2(idx, n), f);
    const body = smoothstep(h + 0.02, h - 0.02, s);
    const tipDist = (s - h) / 0.036;
    const tip = Math.exp(-(tipDist * tipDist));
    return {
      base: 0.16 + 0.84 * body,
      hot: clamp(tip * 1.05 + 0.18 * body * smoothstep(0.0, 0.8, s / Math.max(0.1, h)), 0, 1),
    };
  }

  if (z === 2) {
    // Wsparcie analizy prawnej: dwie szale wagi (górna vs dolna połowa wstęgi).
    const tilt = clamp(2.6 * Math.sin((b * Math.PI) / 4), -1, 1);
    const side = clamp(u * 10, -1, 1);
    const lit = 0.5 + 0.5 * tilt * side;
    const edgeGlow = 1 - Math.abs(u) * 0.4;
    const centerLine = Math.exp(-Math.pow(u / 0.045, 2));
    return {
      base: clamp(0.18 + 0.86 * lit * edgeGlow + 0.2 * centerLine, 0, 1),
      hot: clamp(Math.pow(lit, 2.2) * 0.85 + 0.42 * centerLine, 0, 1),
    };
  }

  if (z === 3) {
    // Strategia i inwestycje: fala rozchodząca się symetrycznie od środka wstęgi ku krawędziom.
    const d = Math.abs(u) * 2;
    const q1 = fract(b / 3) * 1.35;
    const q2 = fract(b / 3 + 0.5) * 1.35;
    const diff1 = (d - q1) / 0.22;
    const diff2 = (d - q2) / 0.22;
    const ring = Math.max(Math.exp(-(diff1 * diff1)), 0.55 * Math.exp(-(diff2 * diff2)));
    const core = Math.exp(-Math.pow(d / 0.22, 2)) * 0.35;
    return {
      base: clamp(0.24 + 0.78 * ring + core, 0, 1),
      hot: clamp(Math.pow(ring, 1.8) * 0.95 + core * 0.4, 0, 1),
    };
  }

  if (z === 4) {
    // Nowe okazje biznesowe: niezależne iskry z ogonem pędzące od lewej do prawej.
    const c = 3.2 + 3.6 * r1;
    const f = fract(b / c + r2);
    const headPos = f * 1.28 - 0.14;
    const dx = headPos - s;
    const spark = dx > 0
      ? Math.exp(-dx * 6.5) * (0.45 + 0.55 * smoothstep(0, 0.3, s))
      : Math.exp(-Math.pow(dx / 0.045, 2));
    const head = Math.exp(-Math.pow(dx / 0.055, 2));
    return {
      base: clamp(0.18 + 0.82 * spark, 0, 1),
      hot: clamp(head * 1.1 + spark * 0.3, 0, 1),
    };
  }

  // Audyt używanej już AI: pionowy pasek skanera płynnie skanuje całą długość wstęgi.
  const scanX = 0.5 + 0.44 * Math.cos((b * Math.PI) / 3.5);
  const ds = (s - scanX) / 0.075;
  const bar = Math.exp(-(ds * ds));
  const trail = Math.exp(-Math.pow((s - scanX) / 0.19, 2)) * 0.32;
  return {
    base: clamp(0.22 + 0.78 * bar + trail, 0, 1),
    hot: clamp(Math.pow(bar, 1.5), 0, 1),
  };
}

// Pozycja Y nitki w stanie spoczynku (A1/A3 z wzorce/README.md + „łan na wietrze”).
function obliczYSpoczynek({
  t,
  i,
  f,
  ys,
  telefon,
  hasSelWeight,
  uT,
  live,
  szumScale,
  r1,
  r2,
  pluck,
  j,
}) {
  const pi = Math.PI;
  const a = telefon ? 0.44 : 1;
  const b = Math.sin(t * pi);
  const srodek = (ys[0] + ys[5]) / 2;

  let yIdle = srodek + (ys[i] - srodek) * (1 + (telefon ? -0.01 : 0.24) * t - 0.75 * b * b);
  yIdle += a * (70 * Math.sin(t * 2.18 * pi - 0.65 * i) + 28 * Math.sin(t * 4 * pi + 0.36 * i)) * b;
  yIdle += a * f * (9 + 100 * Math.pow(b, 1.5) * Math.sin(t * 2 * pi + i * 0.54) + 52 * t);
  yIdle += a * 6 * Math.sin(f * 6 + 5 * t) * b;

  const yDimmed = ys[i] + (yIdle - ys[i]) * 0.59;
  let y = lerp(yIdle, yDimmed, hasSelWeight);

  if (live && b > 0.0001) {
    const waitFactor = lerp(1, 0.48, hasSelWeight) * szumScale;
    const wave =
      0.62 * Math.sin(t * 4.1 - uT * 0.85 + i * 0.62) +
      0.26 * Math.sin(t * 7.3 + uT * 0.55 + i * 1.1);
    const szmer =
      Math.sin(t * (11 + 8 * r1) + uT * (3.1 + 3.6 * r2) + r1 * 40) +
      0.6 * Math.sin(t * (26 + 9 * r2) - uT * (4.6 + 3 * r1) + r2 * 70);
    y += a * b * waitFactor * (wave * 11.5 + szmer * 0.65);

    if (pluck) {
      const age = uT - pluck.t0;
      if (age >= 0 && age < 4.5) {
        let q = 0;
        for (let k = 1; k <= 5; k += 1) {
          q +=
            (Math.sin(k * pi * pluck.s0) * Math.sin(k * pi * t) / (k * k)) *
            Math.cos(k * age * 11) *
            Math.exp(-(0.55 + 0.22 * k) * age);
        }
        y += a * q * pluck.amp;
      }
    }
  }

  return y;
}

// Szerokość otwartej, równoległej wstęgi wybranego pasma (ZERO ściskania w pęczek!).
function getOpenBandWidth({ telefon, selectedCount, step }) {
  let w;
  if (telefon) {
    w = selectedCount <= 1 ? 38 : 30;
  } else {
    w = selectedCount <= 1 ? 66 : (selectedCount <= 3 ? 58 : 52);
  }
  if (step === 4 && !telefon) {
    w += 6;
  }
  return w;
}

// Pozycja Y nitki w OTWARTYM, RÓWNOLEGŁYM paśmie zaznaczonym (jak w oryginale!).
function obliczYAktywna({
  t,
  i,
  j,
  f,
  ys,
  bandWidth,
  telefon,
  uT,
  live,
  uD,
  pluck,
}) {
  const pi = Math.PI;
  const a = telefon ? 0.44 : 1;

  // Podstawowy kształt: PROSTE, RÓWNOLEGŁE, OTWORZONE STRUNY wokół środka Y wiersza ys[i].
  // ZERO węzłów, ZERO ściskania, ZERO sin(3*pi*t)*f!
  let y = ys[i] + f * bandWidth;

  if (live) {
    // Minimalny żywy rezonans napiętej struny (cała wstęga zostaje otwarta i prosta).
    const subtleTension = Math.sin(pi * t) * Math.sin(uT * 1.1 - t * 2.2 + i * 0.7) * 1.8;
    y += a * subtleTension;

    // Tłumione szarpnięcie po kliknięciu/przełączeniu (uD[i] z ksztalt.glsl.js).
    if (uD > 0.002) {
      const mode = 1 + (j % 3);
      y += a * uD * 9.5 * Math.sin(pi * t * mode) * Math.sin(uT * 21 + j * 1.7);
    }

    // Pasywne drganie struny po muśnięciu kursorem (strunaV).
    if (pluck) {
      const age = uT - pluck.t0;
      if (age >= 0 && age < 4.5) {
        let q = 0;
        for (let k = 1; k <= 5; k += 1) {
          q +=
            (Math.sin(k * pi * pluck.s0) * Math.sin(k * pi * t) / (k * k)) *
            Math.cos(k * age * 11) *
            Math.exp(-(0.55 + 0.22 * k) * age);
        }
        y += a * q * pluck.amp * 0.75;
      }
    }
  }

  return y;
}

export function initStruny({
  stageEl,
  wrapEl,
  canvasEl,
  rowEls,
  onStateChange,
  onToggleRow,
  onHoverRow,
} = {}) {
  let destroyed = false;
  let currentStatus = null;
  let ctx = null;
  let resizeObserver = null;
  let intersectionObserver = null;
  let mobileMql = null;
  let reducedMql = null;
  let rafId = null;
  let lastFrameTime = 0;
  let uT = 0;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let lastYs = null;
  let lastYsKey = '';
  let inViewport = true;
  let pageVisible = typeof document !== 'undefined' ? !document.hidden : true;

  const rows = rowEls ? Array.from(rowEls) : [];
  const seedsByCount = {
    13: buildLineSeeds(13),
    30: buildLineSeeds(30),
  };

  const state = {
    selected: [],
    hovered: null,
    focused: null,
    step: 1,
    completed: false,
    theme: 'dark',
    mobileOverride: null,
  };

  // Płynne parametry stanu (odpowiedniki uniformów uG, uD, uNaj, uSzum, uJest, uWiele z scena.js).
  const uG = [0, 0, 0, 0, 0, 0];
  const uD = [0, 0, 0, 0, 0, 0];
  const uNaj = [0, 0, 0, 0, 0, 0];
  let uJest = 0;
  let uWiele = 0;
  let uSzum = 1;

  // Bezpośrednia interakcja na pasmach (krok 1, gdy !completed).
  let bandHover = null;
  let lastReportedHover = null;
  let pointerDownPos = null;
  let bracketSelectedIdx = null;
  let bracketTimer = null;
  let bracketEl = null;

  // Pasywne muśnięcie kursorem po poziomych pasmach.
  const plucks = [null, null, null, null, null, null];
  let lastPointerY = null;
  let lastPointerTime = 0;

  function isInteractive() {
    return (
      !destroyed &&
      currentStatus === 'ready' &&
      typeof onToggleRow === 'function' &&
      state.step === 1 &&
      !state.completed
    );
  }

  function syncInteractiveAttrs() {
    if (!wrapEl) return;
    const interactive = isInteractive();
    wrapEl.setAttribute('data-struny-interactive', interactive ? 'true' : 'false');
    wrapEl.classList.toggle('is-interactive', interactive);
    wrapEl.classList.toggle('is-band-hover', interactive && bandHover !== null);
    if (!interactive) {
      bandHover = null;
      if (lastReportedHover !== null) {
        lastReportedHover = null;
        if (typeof onHoverRow === 'function') {
          try {
            onHoverRow(null);
          } catch (_) {
            // Ignoruj błędy callbacka.
          }
        }
      }
    }
  }

  function ensureBracketEl() {
    if (bracketEl || !wrapEl || typeof document === 'undefined' || typeof document.createElement !== 'function') {
      return bracketEl;
    }
    const el = document.createElement('div');
    el.className = 'a-struny-klamra';
    el.setAttribute('aria-hidden', 'true');
    el.setAttribute('data-struny-klamra', '');
    wrapEl.appendChild(el);
    bracketEl = el;
    return el;
  }

  function updateBracket(ys) {
    const el = ensureBracketEl();
    if (!el) return;
    const interactive = isInteractive();
    const activeIdx = interactive ? (bandHover !== null ? bandHover : bracketSelectedIdx) : null;
    if (activeIdx === null || !ys || ys.length < 6) {
      el.classList.remove('jest');
      return;
    }
    const isLight = state.theme === 'light';
    const palette = isLight ? PALETTE.light : PALETTE.dark;
    const color = palette.selectedBands[activeIdx];
    const telefon = isMobile();
    const bandW = getOpenBandWidth({ telefon, selectedCount: Math.max(1, state.selected.length), step: state.step });
    const h = telefon ? Math.min(34, bandW) : Math.min(58, bandW);
    const top = ys[activeIdx] - h / 2;
    el.style.transform = 'translateY(' + top.toFixed(1) + 'px)';
    el.style.height = h + 'px';
    el.style.setProperty('--klamra-kolor', rgbCss(color));
    el.setAttribute('data-struny-klamra-idx', String(activeIdx));
    el.classList.add('jest');
  }

  function triggerBracketForSelected(idx) {
    bracketSelectedIdx = idx;
    if (bracketTimer !== null) {
      clearTimeout(bracketTimer);
    }
    bracketTimer = setTimeout(() => {
      bracketTimer = null;
      bracketSelectedIdx = null;
      if (!destroyed && currentStatus === 'ready') {
        updateBracket(measureYs(width || 1, height || 1));
      }
    }, BRACKET_HOLD_MS);
  }

  function emitStatus(status) {
    if (currentStatus === status) return;
    currentStatus = status;
    if (stageEl) {
      stageEl.setAttribute('data-struny-state', status);
      try {
        stageEl.dispatchEvent(new CustomEvent('struny:state', { detail: { state: status } }));
      } catch (_) {
        // Ignoruj brak wsparcia CustomEvent w nietypowym środowisku.
      }
    }
    if (typeof onStateChange === 'function') {
      try {
        onStateChange(status);
      } catch (_) {
        // Błąd callbacka nie może przerwać pracy strony.
      }
    }
  }

  function isReducedMotion() {
    return Boolean(reducedMql && reducedMql.matches);
  }

  function isMobile() {
    if (typeof state.mobileOverride === 'boolean') return state.mobileOverride;
    if (mobileMql) return mobileMql.matches;
    return typeof window !== 'undefined' ? window.innerWidth <= 767 : false;
  }

  function shouldAnimate() {
    return !destroyed && currentStatus === 'ready' && !isReducedMotion() && pageVisible && inViewport;
  }

  function stopRaf() {
    if (rafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafId);
    }
    rafId = null;
    lastFrameTime = 0;
  }

  function startRafIfNeeded() {
    if (!shouldAnimate() || rafId !== null || typeof requestAnimationFrame !== 'function') {
      return;
    }
    lastFrameTime = 0;
    rafId = requestAnimationFrame(tick);
  }

  function failUnavailable() {
    stopRaf();
    ctx = null;
    if (wrapEl) {
      wrapEl.setAttribute('aria-hidden', 'true');
      wrapEl.setAttribute('data-struny-interactive', 'false');
    }
    emitStatus('unavailable');
  }

  function getFallbackYs(h) {
    const out = [];
    const safeH = h > 0 ? h : 360;
    const top = safeH * 0.18;
    const span = safeH * 0.64;
    for (let i = 0; i < 6; i += 1) {
      out.push(top + (span * i) / 5);
    }
    return out;
  }

  function measureYs(w, h) {
    const mobile = isMobile();
    const key = (mobile ? 'm:' : 'd:') + Math.round(w) + 'x' + Math.round(h);
    if (!wrapEl || rows.length < 6) {
      return lastYs && lastYsKey === key ? lastYs : getFallbackYs(h);
    }

    const wrapRect = wrapEl.getBoundingClientRect();
    if (wrapRect.height <= 0 || wrapRect.width <= 0) {
      return lastYs || getFallbackYs(h);
    }

    const measured = [];
    let valid = true;
    for (let i = 0; i < 6; i += 1) {
      const row = rows[i];
      if (!row || !row.isConnected) {
        valid = false;
        break;
      }
      const anchor = row.querySelector('[data-struny-anchor]') || row;
      const rect = anchor.getBoundingClientRect();
      if (rect.height <= 0 && rect.width <= 0) {
        valid = false;
        break;
      }
      measured.push(rect.top + rect.height / 2 - wrapRect.top);
    }

    if (valid && measured.length === 6) {
      lastYs = measured;
      lastYsKey = key;
      return measured;
    }

    if (lastYs && lastYs.length === 6) {
      return lastYs;
    }

    return getFallbackYs(h);
  }

  function hitTestBand(relX, relY) {
    if (!wrapEl) return null;
    const rect = wrapEl.getBoundingClientRect();
    const w = rect.width || width;
    const h = rect.height || height;
    if (w <= 0 || h <= 0) return null;

    const ys = measureYs(w, h);
    const t = clamp(relX / w, 0, 1);
    const telefon = isMobile();
    const live = !isReducedMotion();
    const maxHit = telefon ? 30 : 42;

    let bestIdx = null;
    let bestDist = Infinity;

    for (let i = 0; i < 6; i += 1) {
      const gVal = clamp(uG[i], 0, 1);
      const yIdle = obliczYSpoczynek({
        t, i, f: 0, ys, telefon, hasSelWeight: uJest, uT, live, szumScale: uSzum, r1: 0.5, r2: 0.5, pluck: null, j: 0,
      });
      const yCenter = gVal > 0.001 ? lerp(yIdle, ys[i], gVal) : yIdle;
      const dist = Math.abs(relY - yCenter);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }

    return bestDist <= maxHit ? bestIdx : null;
  }

  function reportBandHover(idx) {
    if (bandHover === idx && lastReportedHover === idx) return;
    bandHover = idx;
    syncInteractiveAttrs();
    updateBracket(measureYs(width || 1, height || 1));
    if (lastReportedHover !== idx) {
      lastReportedHover = idx;
      if (typeof onHoverRow === 'function') {
        try {
          onHoverRow(idx);
        } catch (_) {
          // Błąd callbacka nie może przerwać pracy strony.
        }
      }
    }
  }

  function syncCanvasSize() {
    if (!wrapEl || !canvasEl || !ctx) return false;
    const rect = wrapEl.getBoundingClientRect();
    const nextW = rect.width;
    const nextH = rect.height;

    if (nextW <= 0 || nextH <= 0) {
      width = 0;
      height = 0;
      return false;
    }

    const rawDpr = typeof window !== 'undefined' && window.devicePixelRatio ? window.devicePixelRatio : 1;
    const nextDpr = clamp(rawDpr, 1, 3);
    const targetBufW = Math.max(1, Math.round(nextW * nextDpr));
    const targetBufH = Math.max(1, Math.round(nextH * nextDpr));

    width = nextW;
    height = nextH;
    dpr = nextDpr;

    if (canvasEl.width !== targetBufW || canvasEl.height !== targetBufH) {
      canvasEl.width = targetBufW;
      canvasEl.height = targetBufH;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return true;
  }

  function getActivePreview() {
    const isCompleted = state.completed || state.step === 'summary';
    if (isCompleted) return null;
    if (bandHover !== null) return bandHover;
    if (state.hovered !== null) return state.hovered;
    return state.focused;
  }

  function snapToTargets() {
    const selSet = new Set(state.selected);
    const preview = getActivePreview();
    for (let i = 0; i < 6; i += 1) {
      uG[i] = selSet.has(i) ? 1 : 0;
      uD[i] = 0;
      uNaj[i] = preview === i ? 1 : 0;
      plucks[i] = null;
    }
    uJest = state.selected.length > 0 ? 1 : 0;
    uWiele = state.selected.length > 1 ? 1 : 0;
    uSzum = Math.max(0.4, 1 - state.selected.length * 0.1);
  }

  function advanceState(dt) {
    const selSet = new Set(state.selected);
    const preview = getActivePreview();
    const stepUp = dt / 1.05;
    const stepDown = (dt / 1.05) * 1.3;

    for (let i = 0; i < 6; i += 1) {
      const targetG = selSet.has(i) ? 1 : 0;
      if (uG[i] < targetG) {
        uG[i] = Math.min(targetG, uG[i] + stepUp);
      } else if (uG[i] > targetG) {
        uG[i] = Math.max(targetG, uG[i] - stepDown);
      }
      uD[i] = damp(uD[i], 0, 2.6, dt);
      if (uD[i] < 0.001) uD[i] = 0;

      const targetNaj = preview === i ? 1 : 0;
      uNaj[i] = damp(uNaj[i], targetNaj, targetNaj > uNaj[i] ? 7.0 : 3.2, dt);

      if (plucks[i] && uT - plucks[i].t0 >= 4.5) {
        plucks[i] = null;
      }
    }

    uJest = damp(uJest, state.selected.length > 0 ? 1 : 0, 1.8, dt);
    uWiele = damp(uWiele, state.selected.length > 1 ? 1 : 0, 2.0, dt);
    uSzum = damp(uSzum, Math.max(0.4, 1 - state.selected.length * 0.1), 2.0, dt);
  }

  // Delikatna półprzezroczysta zasłona pod otwartą zaznaczoną wstęgą (odpowiednik TK_NOC / TK_LATO).
  function drawBandVeil(i, yCenter, bandW, activeAmt, isLight, palette, completedFactor) {
    if (activeAmt <= 0.03) return;
    const halfH = bandW / 2 + (isLight ? 4 : 8);
    const veilColor = isLight ? palette.veilBands[i] : palette.selectedBands[i];
    const veilAlpha = (isLight ? 0.15 : 0.095) * activeAmt * completedFactor;

    ctx.save();
    ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';

    // Poziomy zanik na końcach i delikatna góra/dół w jednym przebiegu.
    const vGrad = ctx.createLinearGradient(0, yCenter - halfH, 0, yCenter + halfH);
    vGrad.addColorStop(0.0, rgbCss(veilColor, 0));
    vGrad.addColorStop(0.22, rgbCss(veilColor, veilAlpha));
    vGrad.addColorStop(0.5, rgbCss(veilColor, veilAlpha * 1.15));
    vGrad.addColorStop(0.78, rgbCss(veilColor, veilAlpha));
    vGrad.addColorStop(1.0, rgbCss(veilColor, 0));

    ctx.fillStyle = vGrad;
    ctx.fillRect(0, yCenter - halfH, width, halfH * 2);
    ctx.restore();
  }

  function drawFrame(live) {
    if (destroyed || !ctx || currentStatus !== 'ready') return;

    try {
      if (width <= 0 || height <= 0) {
        if (!syncCanvasSize()) return;
      }

      const ys = measureYs(width, height);
      updateBracket(ys);

      const telefon = isMobile();
      const lineCount = telefon ? 13 : 30;
      const baseWidth = telefon ? 0.52 : 0.88;
      const glowWidth = telefon ? 3.8 : 6.2;
      const stepPx = live ? 2 : 1;
      const steps = Math.max(2, Math.round(width / stepPx));
      const isLight = state.theme === 'light';
      const palette = isLight ? PALETTE.light : PALETTE.dark;
      const isCompleted = state.completed || state.step === 'summary';
      const hasSelection = state.selected.length > 0;
      const completedFactor = isCompleted ? palette.completedScale : 1;
      const lineSeeds = seedsByCount[lineCount];
      const hasAnyHover = getActivePreview() !== null;
      const bandWidth = getOpenBandWidth({
        telefon,
        selectedCount: Math.max(1, state.selected.length),
        step: state.step,
      });
      // Czas używany do wizualizacji rytmu (przy reduced-motion zamrożony na czytelnym kadrze!).
      const rhythmTime = live ? uT : STATIC_PREVIEW_TIME;
      const multiPulse = live ? uWiele * Math.exp(-fract(uT / BEAT_SEC / 16) * 14) : 0;

      ctx.clearRect(0, 0, width, height);
      ctx.lineCap = 'butt';
      ctx.lineJoin = 'round';

      // Warstwa 1: spoczynkowe / przygaszone pasma (zawsze source-over dla pełnej zgodności z A1/A3).
      for (let i = 0; i < 6; i += 1) {
        const gVal = clamp(uG[i], 0, 1);
        const najWeight = clamp(uNaj[i], 0, 1);
        const restWeight = 1 - Math.max(gVal, najWeight * 0.7);
        if (gVal > 0.999 && najWeight < 0.01) continue;

        const baseRgb = palette.bands[i];
        const idleAlpha = hasAnyHover && !hasSelection
          ? lerp(palette.alphaHoverOther, palette.alphaHoverIdle, najWeight)
          : palette.alphaIdle;
        const bandAlpha = lerp(idleAlpha, palette.alphaDimmed, uJest) * completedFactor * (1 - gVal * 0.95);
        if (bandAlpha <= 0.005) continue;

        const bandSeeds = lineSeeds[i];

        for (let j = 0; j < lineCount; j += 1) {
          const seedInfo = bandSeeds[j];
          const f = j / (lineCount - 1) - 0.5;
          const grad = ctx.createLinearGradient(0, 0, width, 0);
          const glowNeeded = j % 6 === 0;
          const glowGrad = glowNeeded ? ctx.createLinearGradient(0, 0, width, 0) : null;
          const breathe = live
            ? 0.94 + 0.14 * Math.sin(uT * (0.72 + seedInfo.r1 * 0.95) + seedInfo.r1 * 30 + i * 0.4)
            : 1;

          for (let k = 0; k < IDLE_GRADIENT_STOPS.length; k += 1) {
            const pos = IDLE_GRADIENT_STOPS[k][0];
            const aLine = clamp(IDLE_GRADIENT_STOPS[k][1] * bandAlpha * seedInfo.stopMults[k] * breathe, 0, 1);
            grad.addColorStop(pos, rgbCss(baseRgb, aLine));
            if (glowGrad) {
              glowGrad.addColorStop(pos, rgbCss(baseRgb, clamp(aLine * palette.glowMult, 0, 1)));
            }
          }

          ctx.beginPath();
          for (let s = 0; s <= steps; s += 1) {
            const t = s / steps;
            const x = t * width;
            const y = obliczYSpoczynek({
              t,
              i,
              f,
              ys,
              telefon,
              hasSelWeight: uJest,
              uT,
              live,
              szumScale: uSzum,
              r1: seedInfo.r1,
              r2: seedInfo.r2,
              pluck: restWeight > 0.2 ? plucks[i] : null,
              j,
            });
            if (s === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }

          if (glowGrad) {
            ctx.strokeStyle = glowGrad;
            ctx.lineWidth = glowWidth;
            ctx.stroke();
          }
          ctx.strokeStyle = grad;
          ctx.lineWidth = baseWidth * (0.9 + 0.18 * seedInfo.weightMult);
          ctx.stroke();
        }
      }

      // Warstwa 2: otwarte, równoległe, żywo pulsujące wstęgi zaznaczone (lub na przymiarce hover)!
      for (let i = 0; i < 6; i += 1) {
        const gVal = clamp(uG[i], 0, 1);
        const najWeight = clamp(uNaj[i], 0, 1);
        const activeAmt = clamp(Math.max(gVal, najWeight * 0.72), 0, 1);
        if (activeAmt <= 0.01) continue;

        const selRgb = palette.selectedBands[i];
        const accentRgb = isLight ? palette.deepBands[i] : palette.hotBands[i];
        const bandSeeds = lineSeeds[i];
        const isLightMode = isLight;

        // Półprzezroczysta zasłona pod wstęgą (odpowiednik TK_NOC / TK_LATO z oryginału).
        drawBandVeil(i, ys[i], bandWidth, activeAmt, isLightMode, palette, completedFactor);

        ctx.save();
        ctx.globalCompositeOperation = isLightMode ? 'source-over' : 'lighter';

        for (let j = 0; j < lineCount; j += 1) {
          const seedInfo = bandSeeds[j];
          const f = j / (lineCount - 1) - 0.5;
          const grad = ctx.createLinearGradient(0, 0, width, 0);
          const glowNeeded = !telefon && (j % 4 === 0 || i === 1 && j % 3 === 0);
          const glowGrad = glowNeeded ? ctx.createLinearGradient(0, 0, width, 0) : null;

          // 22 przystanki koloru i jasności wzdłuż jednej prostej równoległej nitki.
          for (let k = 0; k < ACTIVE_GRAD_STOPS; k += 1) {
            const sPos = k / (ACTIVE_GRAD_STOPS - 1);
            const fVal = live ? frontAt(activeAmt, sPos) : activeAmt;
            // Delikatne wygaszenie na samym początku i końcu wstęgi (jak smoothstep w STRUNA_NOC / STRUNA_LATO).
            const edgeFade = smoothstep(0.0, 0.045, sPos) * (0.68 + 0.32 * smoothstep(1.0, 0.88, sPos));

            const r = ocenRytm(i, f, j, seedInfo.r1, seedInfo.r2, sPos, rhythmTime);
            const baseVal = clamp(r.base + multiPulse * 0.4, 0, 1.25);
            const hotVal = clamp(r.hot + multiPulse * 0.45, 0, 1);

            let stopRgb;
            let aLine;

            if (isLightMode) {
              // Na jasnym tle aktywne elementy ciemnieją w nasycony odcień jesieni dla doskonałego kontrastu!
              stopRgb = lerpRgb(selRgb, accentRgb, clamp(hotVal * 0.9, 0, 1));
              const vis = clamp(0.16 + 0.72 * baseVal + 0.28 * hotVal, 0, 1);
              aLine = clamp(vis * edgeFade * fVal * completedFactor, 0, 0.96);
            } else {
              // Na ciemnym tle mieszanie 'lighter' daje intensywne świetliste rdzenie i gładki blask jak w WebGL!
              stopRgb = lerpRgb(selRgb, accentRgb, clamp(hotVal * 0.88, 0, 1));
              const vis = clamp(0.14 + 0.56 * baseVal + 0.42 * hotVal, 0, 1);
              aLine = clamp(vis * edgeFade * fVal * completedFactor, 0, 0.95);
            }

            grad.addColorStop(sPos, rgbCss(stopRgb, aLine));

            if (glowGrad) {
              const aGlow = clamp(aLine * (isLightMode ? 0.14 : 0.18) * (0.5 + hotVal * 0.9), 0, 0.36);
              glowGrad.addColorStop(sPos, rgbCss(stopRgb, aGlow));
            }
          }

          // Ścieżka otwartej, równoległej nitki (przy gVal < 1 płynnie przechodzi z fali spoczynkowej).
          ctx.beginPath();
          const activeLineSteps = telefon ? 16 : 28;
          for (let s = 0; s <= activeLineSteps; s += 1) {
            const t = s / activeLineSteps;
            const x = t * width;
            const localFront = live ? frontAt(gVal, t) : gVal;
            const yAct = obliczYAktywna({
              t,
              i,
              j,
              f,
              ys,
              bandWidth,
              telefon,
              uT,
              live,
              uD: uD[i],
              pluck: plucks[i],
            });
            let y = yAct;
            if (localFront < 0.999) {
              const ySp = obliczYSpoczynek({
                t,
                i,
                f,
                ys,
                telefon,
                hasSelWeight: uJest,
                uT,
                live,
                szumScale: uSzum,
                r1: seedInfo.r1,
                r2: seedInfo.r2,
                pluck: null,
                j,
              });
              y = lerp(ySp, yAct, Math.max(localFront, najWeight * 0.65));
            }
            if (s === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }

          if (glowGrad) {
            ctx.strokeStyle = glowGrad;
            ctx.lineWidth = glowWidth * (isLightMode ? 0.85 : 1.05);
            ctx.stroke();
          }

          ctx.strokeStyle = grad;
          ctx.lineWidth = baseWidth * (isLightMode ? 1.18 : 1.12) * seedInfo.weightMult;
          ctx.stroke();
        }

        ctx.restore();
      }
    } catch (_) {
      failUnavailable();
    }
  }

  function tick(now) {
    if (!shouldAnimate()) {
      stopRaf();
      return;
    }

    if (!lastFrameTime) {
      lastFrameTime = now;
    }
    const rawDt = (now - lastFrameTime) / 1000;
    lastFrameTime = now;
    const dt = clamp(rawDt, 0.001, 0.05);

    uT += dt;
    advanceState(dt);
    drawFrame(true);

    rafId = requestAnimationFrame(tick);
  }

  function handleWrapPointerDown(ev) {
    if (!isInteractive()) {
      pointerDownPos = null;
      return;
    }
    pointerDownPos = [ev.clientX, ev.clientY];
  }

  function handleWrapClick(ev) {
    if (!isInteractive() || !wrapEl) return;
    if (pointerDownPos) {
      const dist = Math.hypot(ev.clientX - pointerDownPos[0], ev.clientY - pointerDownPos[1]);
      pointerDownPos = null;
      if (dist > 10) return;
    }
    const rect = wrapEl.getBoundingClientRect();
    const idx = hitTestBand(ev.clientX - rect.left, ev.clientY - rect.top);
    if (idx !== null && typeof onToggleRow === 'function') {
      try {
        onToggleRow(idx);
      } catch (_) {
        // Błąd callbacka nie może przerwać pracy strony.
      }
    }
  }

  function handleWrapPointerLeave() {
    lastPointerY = null;
    if (bandHover !== null || lastReportedHover !== null) {
      reportBandHover(null);
      if (isReducedMotion()) {
        snapToTargets();
        drawFrame(false);
      }
    }
  }

  function handlePointerMove(ev) {
    if (destroyed || currentStatus !== 'ready' || !wrapEl || state.completed || state.step === 'summary') {
      return;
    }
    const rect = wrapEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const insideX = ev.clientX >= rect.left && ev.clientX <= rect.right;
    const insideY = ev.clientY >= rect.top && ev.clientY <= rect.bottom;
    if (!insideX || !insideY) {
      lastPointerY = null;
      if (bandHover !== null) {
        reportBandHover(null);
        if (isReducedMotion()) {
          snapToTargets();
          drawFrame(false);
        }
      }
      return;
    }

    const relX = ev.clientX - rect.left;
    const relY = ev.clientY - rect.top;

    if (isInteractive() && ev.pointerType !== 'touch') {
      const hit = hitTestBand(relX, relY);
      if (hit !== bandHover) {
        reportBandHover(hit);
        if (isReducedMotion()) {
          snapToTargets();
          drawFrame(false);
        }
      }
    }

    if (!shouldAnimate() || ev.pointerType === 'touch') return;
    const normX = clamp(relX / rect.width, 0.06, 0.94);
    const now = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();

    if (lastPointerY !== null && now - lastPointerTime < 140) {
      const dy = relY - lastPointerY;
      if (Math.abs(dy) > 1.5 && Math.abs(dy) < 160) {
        const ys = measureYs(rect.width, rect.height);
        const minY = Math.min(lastPointerY, relY);
        const maxY = Math.max(lastPointerY, relY);
        const amp = clamp(7 + Math.abs(dy) * 0.25, 7, 22) * (dy >= 0 ? 1 : -1);
        for (let i = 0; i < 6; i += 1) {
          if (ys[i] >= minY - 6 && ys[i] <= maxY + 6) {
            plucks[i] = { s0: normX, t0: uT, amp };
          }
        }
      }
    }

    lastPointerY = relY;
    lastPointerTime = now;
  }

  function handleResize() {
    if (destroyed || currentStatus !== 'ready') return;
    if (syncCanvasSize()) {
      drawFrame(!isReducedMotion());
    }
  }

  function handleVisibilityChange() {
    pageVisible = typeof document !== 'undefined' ? !document.hidden : true;
    if (pageVisible) {
      startRafIfNeeded();
    } else {
      stopRaf();
    }
  }

  function handleReducedMotionChange() {
    if (destroyed || currentStatus !== 'ready') return;
    if (isReducedMotion()) {
      stopRaf();
      uT = 0;
      snapToTargets();
      drawFrame(false);
    } else {
      startRafIfNeeded();
    }
  }

  function handleMobileMediaChange() {
    if (destroyed || currentStatus !== 'ready') return;
    handleResize();
  }

  function update(nextState = {}) {
    if (destroyed || currentStatus !== 'ready') return;

    const prevSelected = state.selected.slice();
    const prevStep = state.step;

    if (Object.prototype.hasOwnProperty.call(nextState, 'selected')) {
      state.selected = normalizeIndices(nextState.selected);
    }
    if (Object.prototype.hasOwnProperty.call(nextState, 'hovered')) {
      state.hovered = normalizeSingleIndex(nextState.hovered);
    }
    if (Object.prototype.hasOwnProperty.call(nextState, 'focused')) {
      state.focused = normalizeSingleIndex(nextState.focused);
    }
    if (Object.prototype.hasOwnProperty.call(nextState, 'step')) {
      state.step = normalizeStep(nextState.step);
    }
    if (Object.prototype.hasOwnProperty.call(nextState, 'completed')) {
      state.completed = Boolean(nextState.completed);
    } else if (state.step === 'summary') {
      state.completed = true;
    } else if (nextState.step !== undefined && nextState.step !== 'summary') {
      state.completed = false;
    }
    if (Object.prototype.hasOwnProperty.call(nextState, 'theme')) {
      state.theme = nextState.theme === 'light' ? 'light' : 'dark';
    }
    if (Object.prototype.hasOwnProperty.call(nextState, 'mobile')) {
      state.mobileOverride = typeof nextState.mobile === 'boolean' ? nextState.mobile : null;
    }

    syncInteractiveAttrs();

    const selectionChanged = !arraysEqual(prevSelected, state.selected);
    const stepChanged = prevStep !== state.step;

    if (!state.completed && state.step === 1 && selectionChanged) {
      const prevSet = new Set(prevSelected);
      for (let i = 0; i < state.selected.length; i += 1) {
        if (!prevSet.has(state.selected[i])) {
          triggerBracketForSelected(state.selected[i]);
          break;
        }
      }
    }

    syncCanvasSize();

    if (isReducedMotion() || nextState.animate === false) {
      snapToTargets();
      drawFrame(!isReducedMotion());
      if (!isReducedMotion()) {
        startRafIfNeeded();
      }
      return;
    }

    if (!state.completed && selectionChanged) {
      const prevSet = new Set(prevSelected);
      const nextSet = new Set(state.selected);
      for (let i = 0; i < 6; i += 1) {
        if (prevSet.has(i) !== nextSet.has(i)) {
          uD[i] = 1;
        }
      }
    } else if (!state.completed && stepChanged) {
      for (let idx = 0; idx < state.selected.length; idx += 1) {
        uD[state.selected[idx]] = 0.72;
      }
    }

    drawFrame(true);
    startRafIfNeeded();
  }

  function resize() {
    if (destroyed || currentStatus !== 'ready') return;
    handleResize();
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    stopRaf();
    if (bracketTimer !== null) {
      clearTimeout(bracketTimer);
      bracketTimer = null;
    }
    if (bracketEl && bracketEl.parentNode) {
      bracketEl.parentNode.removeChild(bracketEl);
      bracketEl = null;
    }
    if (resizeObserver) {
      resizeObserver.disconnect();
      resizeObserver = null;
    }
    if (intersectionObserver) {
      intersectionObserver.disconnect();
      intersectionObserver = null;
    }
    if (wrapEl && typeof wrapEl.removeEventListener === 'function') {
      wrapEl.removeEventListener('pointerdown', handleWrapPointerDown);
      wrapEl.removeEventListener('click', handleWrapClick);
      wrapEl.removeEventListener('pointerleave', handleWrapPointerLeave);
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', handlePointerMove);
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    }
    if (reducedMql) {
      if (typeof reducedMql.removeEventListener === 'function') {
        reducedMql.removeEventListener('change', handleReducedMotionChange);
      } else if (typeof reducedMql.removeListener === 'function') {
        reducedMql.removeListener(handleReducedMotionChange);
      }
      reducedMql = null;
    }
    if (mobileMql) {
      if (typeof mobileMql.removeEventListener === 'function') {
        mobileMql.removeEventListener('change', handleMobileMediaChange);
      } else if (typeof mobileMql.removeListener === 'function') {
        mobileMql.removeListener(handleMobileMediaChange);
      }
      mobileMql = null;
    }
  }

  // Inicjalizacja Canvas 2D z bezpiecznym przejściem na unavailable.
  if (!stageEl || !wrapEl || !canvasEl || typeof canvasEl.getContext !== 'function') {
    failUnavailable();
    return { update, resize, destroy };
  }

  try {
    ctx = canvasEl.getContext('2d');
  } catch (_) {
    ctx = null;
  }

  if (!ctx || typeof ctx.createLinearGradient !== 'function' || typeof ctx.beginPath !== 'function') {
    failUnavailable();
    return { update, resize, destroy };
  }

  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    mobileMql = window.matchMedia(MOBILE_QUERY);
    reducedMql = window.matchMedia(REDUCED_MOTION_QUERY);
    if (typeof reducedMql.addEventListener === 'function') {
      reducedMql.addEventListener('change', handleReducedMotionChange);
    } else if (typeof reducedMql.addListener === 'function') {
      reducedMql.addListener(handleReducedMotionChange);
    }
    if (typeof mobileMql.addEventListener === 'function') {
      mobileMql.addEventListener('change', handleMobileMediaChange);
    } else if (typeof mobileMql.addListener === 'function') {
      mobileMql.addListener(handleMobileMediaChange);
    }
  }

  emitStatus('ready');
  syncInteractiveAttrs();
  ensureBracketEl();
  syncCanvasSize();
  snapToTargets();
  drawFrame(!isReducedMotion());

  if (wrapEl && typeof wrapEl.addEventListener === 'function') {
    wrapEl.addEventListener('pointerdown', handleWrapPointerDown, { passive: true });
    wrapEl.addEventListener('click', handleWrapClick);
    wrapEl.addEventListener('pointerleave', handleWrapPointerLeave, { passive: true });
  }
  if (typeof ResizeObserver === 'function') {
    resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(stageEl);
    resizeObserver.observe(wrapEl);
  }
  if (typeof IntersectionObserver === 'function') {
    intersectionObserver = new IntersectionObserver((entries) => {
      let visible = false;
      for (let i = 0; i < entries.length; i += 1) {
        if (entries[i].isIntersecting) {
          visible = true;
          break;
        }
      }
      inViewport = visible;
      if (inViewport) {
        startRafIfNeeded();
      } else {
        stopRaf();
      }
    }, { threshold: 0.01 });
    intersectionObserver.observe(wrapEl);
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('resize', handleResize);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibilityChange);
  }
  if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      if (!destroyed && currentStatus === 'ready') {
        handleResize();
      }
    }).catch(() => {
      // Brak wpływu na działanie strony.
    });
  }

  startRafIfNeeded();

  return { update, resize, destroy };
}
