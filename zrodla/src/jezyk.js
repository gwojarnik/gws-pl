// Polski jest domyślny, jak na obecnej stronie. Wybór trafia pod ten sam klucz, więc podstrony prawne też go znają.
export const J = { i: 0 }; export const t = (p) => p[J.i];
// jednoliterowy wyraz nie zostaje na końcu wiersza (teksty wstawiane przez skrypt)
export const tn = (p) => (J.i ? p[1] : p[0].replace(/(^|[\s(])([aiouwzAIOUWZ]) (?=(.?))/g, '$1$2\u00a0'));
export function jezyk(i, S, tytul) {
  J.i = i; document.documentElement.lang = i ? 'en' : 'pl'; document.title = t(tytul);
  document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = S[e.dataset.t][i]; });
  document.querySelectorAll('[data-ta]').forEach((e) => { const [a, n] = e.dataset.ta.split(':'); e.setAttribute(a, S[n][i]); });
  document.querySelectorAll('[data-j]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.j === i));
}
