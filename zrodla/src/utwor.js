// „Zestrojenie": spokojny utwór na harfę, 48 taktów na 4/4, trzy minuty, napisany do grania w pętli.
// Układ: wstęp z rozłożonych akordów, temat, temat z drugim głosem, część środkowa w cieplejszej barwie B-dur,
// gwiezdne pasaże z cichym glissandem, powrót tematu oktawę wyżej i wyciszenie, które wraca do pierwszego taktu.
const T = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const wys = (n) => { const m = /^([A-G])([#b]?)(\d)$/.exec(n); return T[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (+m[3] + 1); };
const w = (s) => s.split(' ').map(wys);
// wzory lewej ręki: [uderzenie, numer nuty w akordzie]
const FALA = [0, 1, 2, 3, 4, 3, 2, 1].map((n, i) => [i / 2, n]), PLOT = [0, 2, 1, 3, 2, 4, 3, 2].map((n, i) => [i / 2, n]), WOLNO = [[0, 0], [1, 1], [2, 2], [2.5, 3], [3, 4]], WGORE = [0, 1, 2, 3, 4, 5, 6, 7].map((n, i) => [i / 2, n]), ROZL = 'roz';
// [akord, wzór, melodia „uderzenie:nuta[:siła]", tempo, siła lewej ręki]
const D1 = 'D2 A2 E3 F#3 A3', H1 = 'B1 F#2 B2 D3 A3', G1 = 'G2 D3 F#3 B3 D4', A1 = 'A2 E3 G3 B3 D4', F1 = 'F#2 C#3 E3 A3 C#4', E1 = 'E2 B2 E3 G3 D4', A2 = 'A2 D3 G3 B3 E4', D2 = 'D2 A2 E3 F#3 A3';
const TAKTY = [
  // wstęp
  [D2, ROZL, '2:E5:.42 3:A5:.36', .93, .40], ['G2 D3 F#3 A3 B3', ROZL, '2:D5:.40 3:F#5:.36', .94, .40], ['B1 F#2 D3 E3 A3', ROZL, '1.5:C#5:.38 3:D5:.36', .95, .40], ['A1 E2 D3 G3 B3', ROZL, '1:E5:.40 2:D5:.38 3:B4:.36', .95, .38],
  // temat
  [D1, FALA, '1:A4:.52 2:D5:.56 3:E5:.60', 1, .34], [H1, FALA, '0:F#5:.66 2.5:E5:.52 3:D5:.52', 1, .35], [G1, FALA, '0:B4:.52 1:D5:.54 2:A5:.66', 1, .35], [A1, FALA, '0:G5:.60 .5:F#5:.52 1:E5:.56', .99, .33],
  [F1, FALA, '1:C#5:.50 2:E5:.54 3:F#5:.58', 1, .34], [E1, FALA, '0:G5:.66 2:F#5:.56 3:D5:.52', 1, .35], [A2, FALA, '0:E5:.58 1.5:D5:.50 2:B4:.48 3:D5:.48', .98, .33], [D2, WOLNO, '0:A4:.50 2:E5:.38', .95, .31],
  // temat z drugim głosem
  [D1, PLOT, '.5:A4:.50 1:D5:.54 1.5:E5:.54 2:F#5:.64 2:A4:.38 3:A5:.60', 1, .35], [H1, PLOT, '0:F#5:.64 0:A4:.40 1.5:E5:.54 2:D5:.54 3:C#5:.50', 1, .35], [G1, PLOT, '0:D5:.54 1:B4:.50 2:A5:.66 2:D5:.40 3:F#5:.56 3.5:E5:.50', 1.01, .36], [A1, PLOT, '0:E5:.58 2:G5:.60 3:B5:.62', 1, .35],
  [F1, PLOT, '0:A5:.68 0:C#5:.42 1.5:F#5:.56 2:E5:.54 3:C#5:.50', 1, .36], [E1, PLOT, '0:D5:.54 1:E5:.56 2:G5:.62 2:B4:.40 3:F#5:.56', 1, .35], ['D2 Bb2 E3 G3 D4', FALA, '0:E5:.56 1:D5:.52 2:Bb4:.54 3:D5:.48', .96, .33], [D2, WOLNO, '0:D5:.50 2:A4:.42', .92, .30],
  // część środkowa
  ['Bb1 F2 D3 F3 A3', FALA, '0:F5:.58 1.5:D5:.50 2:A5:.64', .97, .34], ['A1 F2 C3 F3 G3', FALA, '0:G5:.58 1:F5:.54 2:C5:.52', .97, .34], ['G2 D3 F3 G3 Bb3', FALA, '0:Bb4:.48 1:D5:.52 2:F5:.56 3:A5:.62', .98, .35], ['F#2 D3 A3 D4 E4', FALA, '0:F#5:.66 3:E5:.50', .98, .35],
  ['Eb2 Bb2 D3 G3 Bb3', FALA, '0:G5:.62 1.5:F5:.54 2:D5:.54', .97, .34], ['D2 Bb2 F3 Bb3 C4', FALA, '0:F5:.56 1:D5:.50 2:Bb4:.50', .96, .33], ['E2 Bb2 D3 G3 Bb3', FALA, '0:D5:.50 1:E5:.52 2:G5:.56 3:Bb4:.46', .95, .32], ['A1 E2 D3 G3 A3', WOLNO, '0:E5:.52 2:C#5:.48', .91, .30],
  // gwiezdne pasaże
  ['G2 D3 B3 C#4 F#4 A4 D5 F#5', WGORE, '3:A5:.42', .97, .30], ['G2 E3 A3 C#4 E4 A4 C#5 E5', WGORE, '3:C#6:.40', .97, .30], ['F#2 C#3 A3 E4 F#4 A4 C#5 E5', WGORE, '3:A5:.42', .97, .30], ['B1 F#2 D3 A3 C#4 D4 F#4 C#5', WGORE, '3:F#5:.42', .97, .30],
  ['G2 D3 B3 D4 F#4 A4 B4 F#5', WGORE, '3:B5:.44', .97, .31], ['F#2 D3 A3 D4 E4 F#4 A4 E5', WGORE, '3:A5:.42', .96, .30], ['E2 B2 G3 D4 E4 G4 B4 F#5', WGORE, '3:E5:.40 3.5:D5:.36', .94, .29], ['A1 E2 D3 G3 B3', ROZL, 'gliss', .90, .30],
  // powrót tematu
  [D1, PLOT, '1:A5:.46 2:D6:.48 3:E6:.50', .99, .33], [H1, PLOT, '0:F#6:.54 2.5:E6:.44 3:D6:.44', .99, .34], [G1, PLOT, '0:B5:.48 1:D6:.46 2:A5:.52', 1, .34], [A1, FALA, '0:G5:.60 .5:F#5:.52 1:E5:.56', .99, .33],
  [F1, FALA, '1:C#5:.50 2:E5:.54 3:F#5:.56', .99, .34], [E1, FALA, '0:G5:.62 0:B4:.38 2:F#5:.54 3:D5:.50', .98, .33], [A2, FALA, '0:E5:.54 1.5:D5:.48 2:B4:.46 3:C#5:.46', .95, .32], [D2, WOLNO, '0:D5:.50 2:A5:.34', .92, .29],
  // wyciszenie
  ['G2 D3 F#3 B3', ROZL, '2:A5:.38', .90, .36], ['G2 D3 E3 Bb3', ROZL, '2:D5:.38', .88, .34], [D2, ROZL, '2:F#5:.36 3:E5:.34', .86, .33], ['A1 E2 D3 G3 B3', ROZL, '2:D5:.32', .84, .30],
];
const DDUR = [2, 4, 6, 7, 9, 11, 1];

export function utwor(dlugosc = 180) {
  let z = 48271; const los = () => (z = (z * 16807) % 2147483647) / 2147483647 - .5, nuty = [], takty = []; const suma = TAKTY.reduce((a, t) => a + 4 / t[3], 0), ud0 = dlugosc / suma; let t0 = 0;
  TAKTY.forEach(([ak, wz, mel, tempo, sl], n) => {
    const ud = ud0 / tempo, A = w(ak), kon = t0 + 4 * ud, oddech = 1 + .10 * Math.sin((n % 8) / 7 * Math.PI); takty.push([t0, A]);
    const dodaj = (u, m, v, stop) => nuty.push({ t: Math.max(0, t0 + u * ud + los() * .018), m, v: Math.min(.8, v * oddech * (1 + los() * .12)), stop });
    if (wz === ROZL) A.forEach((m, i) => dodaj(i * .11, m, sl * (i ? .92 : 1.08), kon + .4 * ud)); else for (const [u, i] of wz) dodaj(u, A[i], sl * (u === 0 ? 1.18 : u % 1 ? .86 : 1), kon + (u === 0 ? .5 : .25) * ud);
    if (mel === 'gliss') { const g = []; for (let m = wys('A3'); m <= wys('A6'); m++) if (DDUR.includes(m % 12)) g.push(m); g.forEach((m, i) => { const p = i / (g.length - 1); dodaj(1.4 + 2.1 * (p * .82 + .18 * p * p), m, .15 + .12 * Math.sin(p * Math.PI), kon + 1.2 * ud); }); }
    else for (const x of mel.split(' ')) { const [u, m, v] = x.split(':'); dodaj(+u, wys(m), +v, 0); }
    t0 = kon;
  });
  return { nuty: nuty.sort((a, b) => a.t - b.t), takty, dlugosc };
}
