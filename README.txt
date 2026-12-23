gws.pl, strona statyczna (HTML, CSS, JavaScript), bez serwera i bez bazy danych

STRONA STARTOWA: index.html (jeden plik: treść, wygląd, animacje i kroje pisma; niczego nie pobiera z innych serwerów)
PODSTRONY:       polityka-prywatnosci.html, regulamin.html (tak samo samodzielne, w tym samym wyglądzie)
PRZEKIEROWANIA:  strona.html i graph.html prowadzą na stronę startową, żeby działały stare odnośniki
UDOSTĘPNIANIE:   assets/gws-udostepnianie.jpg to obrazek pokazywany po wklejeniu linku, np. na LinkedIn
AUDIO:           audio/ to osobna część serwisu, strona startowa z niej nie korzysta

JAK ZMIENIAĆ STRONĘ
Nie edytuje się plików index.html, polityka-prywatnosci.html ani regulamin.html, bo powstają ze źródeł w folderze zrodla/:
  teksty strony po polsku i angielsku, przykłady próby, lista artykułów z wojarnik.com:  zrodla/src/tresc.mjs
  treść polityki prywatności i regulaminu, data aktualizacji, adres działalności:  zrodla/src/prawne.mjs
  układ strony:  zrodla/src/strona.mjs      kolory strun:  zrodla/src/motywy.js
  wygląd:  zrodla/src/podstawa.css (wspólny), style.css (strona startowa), prawne.css (podstrony prawne)
Budowa: w folderze zrodla/ polecenie npm install (tylko za pierwszym razem), potem npm run buduj. Powstają wszystkie trzy strony.
