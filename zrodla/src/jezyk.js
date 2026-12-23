// Polski jest domyślny. Wybór trafia pod ten sam klucz, więc podstrony prawne też go znają.
export const J = { i: 0 };
export const t = (p) => p[J.i];
export const tn = (p) => (J.i ? p[1] : p[0].replace(/(^|[\s(])([aiouwzAIOUWZ]) (?=(.?))/g, '$1$2\u00a0').replace(/(^|[\s(\u00a0])([aiouwzAIOUWZ]) (?=(.?))/g, '$1$2\u00a0'));
export function jezyk(i, S, tytul) {
  J.i = i;
  document.documentElement.lang = i ? 'en' : 'pl';
  document.title = t(tytul);
  document.querySelectorAll('[data-t]').forEach((e) => {
    const k = e.dataset.t;
    if (S[k]) e.textContent = S[k][i];
  });
  document.querySelectorAll('[data-ta]').forEach((e) => {
    const [a, n] = e.dataset.ta.split(':');
    if (S[n]) e.setAttribute(a, S[n][i]);
  });
  document.querySelectorAll('[data-j]').forEach((b) => {
    b.setAttribute('aria-pressed', String(+b.dataset.j === i));
  });
}
