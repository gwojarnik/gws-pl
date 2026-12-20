// PDF z ustawieniami: ujęcia, tabela parametrów i rysunek wymiarowy (wektorowy).
import {bryla, NS, AMT, KADR} from './silnik.js';
import {F400, F600} from './czcionka.js';

const wczytajJs = src => new Promise((ok, zle) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = zle; document.head.append(s); });

export async function zrobPdf(silnik, s, tabela, uwagi, ujecia, postep, klient = false) {
  if (!window.jspdf) await wczytajJs('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
  const d = new window.jspdf.jsPDF({unit: 'mm', format: 'a4', compress: true}), G = bryla(s);
  for (const [w, f] of [['normal', F400], ['bold', F600]]) { d.addFileToVFS(`IS-${w}.ttf`, f); d.addFont(`IS-${w}.ttf`, 'IS', w); }
  const T = (t, x, y, r = 9, w = 'normal', o = {}, k = 36) => { d.setFont('IS', w).setFontSize(r).setTextColor(k, k - 4, k - 7); d.text(String(t), x, y, o); };
  const dzis = new Date().toLocaleDateString('pl-PL', {day: 'numeric', month: 'long', year: 'numeric'});
  const stopka = n => {
    d.setLineWidth(.1); d.setDrawColor(223, 206, 192); d.setLineDashPattern([], 0); d.line(14, 284, 196, 284);
    T('Kolumna Gemstone Destinatio', 14, 288, 8, 'normal', {}, 120); if (!klient) T(`${n} / 2`, 196, 288, 8, 'normal', {align: 'right'}, 120);
    const pre = 'Dokument wygenerowany w konfiguratorze 3D ', brand = 'GW Systems', mid = ' · ', url = 'gws.pl';
    let xp = 14;
    const pisz = (txt, w, r, g, b) => { d.setFont('IS', w).setFontSize(6.5).setTextColor(r, g, b); d.text(txt, xp, 291.8); const sw = d.getTextWidth(txt); xp += sw; return sw; };
    pisz(pre, 'normal', 138, 134, 130);
    pisz(brand, 'bold', 154, 91, 42);
    pisz(mid, 'normal', 150, 146, 142);
    const xu = xp, wu = pisz(url, 'normal', 154, 91, 42);
    d.setLineWidth(.1); d.setDrawColor(196, 148, 110); d.line(xu, 292.3, xu + wu, 292.3);
    d.link(xu, 289.4, wu, 3.4, {url: 'https://gws.pl'});
  };

  // ---------- strona 1: dwa duże ujęcia (z maskownicą i bez maskownicy) + 4 miniatury
  T('Kolumna Gemstone Destinatio', 14, 21, 21, 'bold'); T(dzis, 196, 21, 9, 'normal', {align: 'right'}, 110);
  if (!klient) T(`Wysokość ${s.wysokosc} (z nóżkami ${s.wysokosc + s.wysNozek}), szerokość ${s.szerokosc}, głębokość ${s.glebokosc} mm`, 14, 28, 10, 'normal', {}, 90);
  const mob = !!silnik.jestAndroid;
  const yd = klient ? 27 : 34, wd = 89, hd = klient ? 132 : 148, gapD = 4;
  const wDuze = mob ? 760 : 1100, hDuze = Math.round(wDuze * hd / wd), sppDuze = mob ? 128 : 160;
  const wMini = mob ? 480 : 600, hMini = mob ? 600 : 750, sppMini = mob ? 72 : 96;
  const ujecieGlowne = {...silnik.widok, cel: silnik.widok.cel.clone()};
  const byloMask = [silnik.maskJest, silnik.maskPoz];
  let zMaska, bezMaski;
  try {
    silnik.maskJest = true; silnik.maskPoz = 0; silnik.maskownica();
    zMaska = await silnik.ujecie(ujecieGlowne, wDuze, hDuze, sppDuze, {mime: 'image/png', postep: p => postep(p * .28)}); postep(.28);
    silnik.maskJest = false; silnik.maskPoz = 0; silnik.maskownica();
    bezMaski = await silnik.ujecie(ujecieGlowne, wDuze, hDuze, sppDuze, {mime: 'image/png', postep: p => postep(.28 + p * .28)}); postep(.56);
  } finally {
    [silnik.maskJest, silnik.maskPoz] = byloMask; silnik.maskownica();
  }
  d.addImage(zMaska, 'PNG', 14, yd, wd, hd, undefined, 'FAST');
  T('Z maskownicą', 14, yd + hd + 4.3, 8.5, 'normal', {}, 90);
  d.addImage(bezMaski, 'PNG', 14 + wd + gapD, yd, wd, hd, undefined, 'FAST');
  T('Bez maskownicy', 14 + wd + gapD, yd + hd + 4.3, 8.5, 'normal', {}, 90);
  const ym = yd + hd + (klient ? 9 : 11), hm = 54.4;
  for (let i = 0; i < ujecia.length; i++) {
    const [n, w] = ujecia[i], x = 14 + i * 46.17, baza = .56 + .11 * i;
    const bezM = klient && n === 'Zbliżenie';
    if (bezM) { silnik.maskJest = false; silnik.maskPoz = 0; silnik.maskownica(); }
    const o = await silnik.ujecie(w, wMini, hMini, sppMini, {mime: 'image/png', postep: p => postep(baza + .11 * p)}); postep(baza + .11);
    if (bezM) { [silnik.maskJest, silnik.maskPoz] = byloMask; silnik.maskownica(); }
    d.addImage(o, 'PNG', x, ym, 43.5, hm, undefined, 'FAST'); T(n, x, ym + hm + 4.5, 8.5, 'normal', {}, 90);
  }
  if (klient) {
    const polK = Math.ceil(tabela.length / 2);
    tabela.forEach(([a, b], i) => { const x = i < polK ? 14 : 108, y = 237 + (i % polK) * 5.8; T(a, x, y, 8.6, 'normal', {}, 100); T(b, x + 88, y, 8.6, 'bold', {align: 'right'}); d.setLineWidth(.1); d.setDrawColor(205); d.line(x, y + 1.8, x + 88, y + 1.8); });
    T('Wizualizacja poglądowa. Przed zamówieniem porównaj kolor i rysunek materiałów z próbką.', 14, 280.5, 8.5, 'normal', {}, 90);
    stopka(1); postep(1); return d.output('blob');
  }
  stopka(1);

  // ---------- strona 2: rysunek
  d.addPage(); T('Wymiary w milimetrach', 14, 20, 14, 'bold');
  const sk = Math.min(112 / s.wysokosc, 182 / (s.szerokosc * 2 + s.glebokosc + 480)), y0 = 156;   // y0: podłoga na rysunku
  const L = (x1, y1, x2, y2) => d.line(x1, y1, x2, y2), gr = (w, k = 40, kr = null) => { d.setLineWidth(w); d.setDrawColor(k); d.setLineDashPattern(kr ?? [], 0); };
  const strz = (x, y, dx, dy) => { const a = 1.5, b = .45; d.setFillColor(110); d.triangle(x, y, x + dx * a - dy * b, y + dy * a + dx * b, x + dx * a + dy * b, y + dy * a - dx * b, 'F'); };
  const poz = (x1, x2, y, t, od) => { gr(.12, 110); L(x1, od, x1, y + (y > od ? 1.2 : -1.2)); L(x2, od, x2, y + (y > od ? 1.2 : -1.2)); L(x1, y, x2, y); strz(x1, y, 1, 0); strz(x2, y, -1, 0); T(t, (x1 + x2) / 2, y - .9, 7.5, 'normal', {align: 'center'}); };
  const pion = (y1, y2, x, t, od) => { gr(.12, 110); L(od, y1, x + (x > od ? 1.2 : -1.2), y1); L(od, y2, x + (x > od ? 1.2 : -1.2), y2); L(x, y1, x, y2); strz(x, Math.min(y1, y2), 0, 1); strz(x, Math.max(y1, y2), 0, -1); T(t, x - .9, (y1 + y2) / 2, 7.5, 'normal', {align: 'center', angle: 90}); };
  const Y = z => y0 - z * sk;
  // nóżki: uproszczony obrys toczonych części, proporcje jak na obrazie
  const CZ = {odsprzegajace: [34, 41, [[0, -5, 14, 14], [-5, -21, 26.5, 26.5], [-21, -27, 21.5, 21.5], [-27, -41, 23, 28.5]]], kolce: [28, 48.5, [[0, -3, 14, 14], [-3, -10, 6, 6], [-10, -19, 14, 14], [-19, -43, 13, 1.2], [-43, -48.5, 19, 19]]], smukle: [24, 48.5, [[0, -2, 10, 10], [-2, -6, 3.6, 3.6], [-6, -13, 8, 8], [-13, -44.5, 7.2, .8], [-44.5, -48.5, 12.5, 12.5]]]}[s.nozki], nh = s.wysNozek, kolec = s.nozki !== 'odsprzegajace', fr = kolec ? Math.min(1, (s.gruboscF - 2) / (s.nozki === 'kolce' ? 28 : 20)) : 1;
  const noga = x => { gr(.2); for (const [a, b, q1, q2] of CZ[2]) { const r1 = q1 * fr, r2 = q2 * fr, k = nh / CZ[1], y1 = Y(a * k), y2 = Y(b * k); L(x - r1 * sk, y1, x - r2 * sk, y2); L(x + r1 * sk, y1, x + r2 * sk, y2); L(x - r1 * sk, y1, x + r1 * sk, y1); L(x - r2 * sk, y2, x + r2 * sk, y2); } };
  // front
  const xa = 14 + 130 * sk + s.szerokosc * sk / 2, hw = s.szerokosc * sk / 2; T('Front', xa, Y(s.wysokosc) - 13, 9, 'bold', {align: 'center'});
  for (const m of [-1, 1]) noga(xa + m * (hw - CZ[0] * sk)); gr(.35); d.rect(xa - hw, Y(s.wysokosc), 2 * hw, s.wysokosc * sk); gr(.2, 90, [1, .8]); const [m0, n0, m1, n1] = G.maska; d.rect(xa + m0 * sk, Y(n1), (m1 - m0) * sk, (n1 - n0) * sk);
  gr(.25); d.circle(xa, Y(G.zNs), NS / 2 * sk); d.circle(xa, Y(G.zNs), 73.6 * sk); d.circle(xa, Y(G.zNs), 34.6 * sk); d.rect(xa - 26.5 * sk, Y(G.zAmt + AMT / 2), 53 * sk, AMT * sk); d.rect(xa - 9 * sk, Y(G.zAmt + 50), 18 * sk, 100 * sk);
  poz(xa - hw, xa + hw, Y(s.wysokosc) - 6, s.szerokosc, Y(s.wysokosc)); pion(Y(0), Y(s.wysokosc), xa - hw - 8, s.wysokosc, xa - hw); pion(Y(-nh), Y(s.wysokosc), xa - hw - 14, s.wysokosc + nh, xa - hw); pion(Y(-nh), Y(0), xa + hw + 6, nh, xa + hw);
  pion(Y(s.wysokosc), Y(G.zAmt + AMT / 2), xa + hw + 6, s.odAmt, xa + 26.5 * sk); pion(Y(s.wysokosc), Y(G.zNs + NS / 2), xa + hw + 12, s.odNs, xa + 10 * sk);
  // bok
  const xb = xa + hw + 12 + 170 * sk, X = v => xb + v * sk; T('Bok', X(s.glebokosc / 2), Y(s.wysokosc) - 13, 9, 'bold', {align: 'center'});
  noga(X(kolec ? s.gruboscF / 2 : CZ[0])); noga(X(s.glebokosc - CZ[0])); gr(.35); d.rect(X(0), Y(s.wysokosc), s.gruboscF * sk, s.wysokosc * sk); d.rect(X(s.gruboscF), Y(G.z1), G.dc * sk, s.wysSkrzyni * sk); d.rect(X(s.gruboscF), Y(s.gruboscP), G.dc * sk, s.gruboscP * sk);
  gr(.2, 90, [1, .8]); d.rect(X(G.yt - 35), Y(G.z0 + 210), 70 * sk, 210 * sk); T('bas-refleks', X(G.yt), Y(G.z0) + 3.6, 7, 'normal', {align: 'center'}, 90);
  poz(X(0), X(s.glebokosc), Y(s.wysokosc) - 6, s.glebokosc, Y(s.wysokosc)); pion(Y(G.z0), Y(G.z1), X(s.glebokosc) + 6, s.wysSkrzyni, X(s.glebokosc)); pion(Y(0), Y(s.gruboscP), X(s.glebokosc) + 6, s.gruboscP, X(s.glebokosc));
  poz(X(0), X(s.gruboscF), Y(-nh) + 6, s.gruboscF, Y(0));
  // góra
  const xc = X(s.glebokosc) + 10 + 130 * sk + s.szerokosc * sk / 2, yc = Y(s.wysokosc) + 4, P = (x, y) => [xc + x * sk, yc + y * sk]; T('Z góry', xc, Y(s.wysokosc) - 13, 9, 'bold', {align: 'center'});
  gr(.35); d.rect(...P(-s.szerokosc / 2, 0), s.szerokosc * sk, s.gruboscF * sk); let pop = null;
  for (let i = 0; i <= 40; i++) { const y = G.dc * i / 40, w = G.polowa(y); if (pop) for (const z of [-1, 1]) L(...P(z * pop[0], s.gruboscF + pop[1]), ...P(z * w, s.gruboscF + y)); pop = [w, y]; }
  L(...P(-G.wk, s.glebokosc), ...P(G.wk, s.glebokosc)); const yk = P(0, s.glebokosc)[1]; poz(xc - G.wk * sk, xc + G.wk * sk, yk + 6, Math.round(G.wk * 2), yk);
  T(`wygięcie boku ${s.wygiecie}, rant ${s.rant}`, xc, yk + 12, 7.5, 'normal', {align: 'center'}, 90);

  // tabela ustawień w dwóch kolumnach
  T('Ustawienia', 14, 178, 14, 'bold'); const pol = Math.ceil(tabela.length / 2);
  tabela.forEach(([a, b], i) => { const x = i < pol ? 14 : 108, y = 186 + (i % pol) * 6.4; T(a, x, y, 9, 'normal', {}, 100); T(b, x + 88, y, 9, 'bold', {align: 'right'}); gr(.1, 205); L(x, y + 2, x + 88, y + 2); });
  let y = 186 + pol * 6.4 + 5; const opis = [...uwagi, 'Wizualizacja poglądowa. Kolory, pojemność i wymiary bas-refleksu wymagają potwierdzenia przed wykonaniem.'];
  for (const u of opis) { const w = d.setFontSize(8.5).splitTextToSize(u, 182); T(w.join('\n'), 14, y, 8.5, 'normal', {}, 90); y += w.length * 4 + 1; }
  stopka(2); postep(1); return d.output('blob');
}
