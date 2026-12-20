# Mapa otoczenia HDRI (K12)

- Plik: `brown_photostudio_02.f16` — 512 × 256, RGBA, liczby połówkowej precyzji (Float16, little-endian), wiersz 0 = zenit.
- Źródło: Poly Haven, „Brown Photostudio 02”, `https://polyhaven.com/a/brown_photostudio_02` (wersja 1K `.hdr`).
- Licencja: **CC0 1.0 Universal** (`https://polyhaven.com/license`): użycie komercyjne dozwolone, atrybucja niewymagana.
- Jak powstał: `skrypty-tekstury/8_hdri_odbicia.py` (zmniejszenie 2 × 2, lampy przycięte do 30 × średniej, normalizacja do średniej `wOdb()` po sferze).
- Użycie: tylko odbicia lustrzane `S` w ciepłym studiu, tle foto i salonie, wyłącznie przy `uHdri = 1` (`?hdri=1` albo `HDRI = 1` w `silnik.js`). Domyślnie plik się nie pobiera.
- Zgoda: `DECYZJE.md`, `D01` Opcja 1 (warunkowo).
