# Zebra GK420d: skaner nie czyta kodów z wydruku

**Zlecenie:** seria „jedna usterka = jeden film” na GK420d, GK420t, GC420d i GC420t.
**Dlaczego ta usterka:** kreski zlewają się albo są poszarpane, więc skaner nie rozróżnia ich szerokości; zwykle wystarczy poprawić zaczernienie i oczyścić głowicę.
**Format:** 54,5 s, 1920×1080, 60 kl./s, kompozycja `gk420d-kody-sie-nie-skanuja` (`wideo/src/gk420/KodySieNieSkanuja.tsx`, eksport `Gk420dKodySieNieSkanuja`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'GK420d'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> gk420/KodySieNieSkanuja`; lista filmów serii: `ZT_KAT=gk420 node scripts/zt-seria.mjs` (pisze `src/gk420/Seria.ts`).
**Źródła:** instrukcje GK420d, GK420t, GC420d i GC420t (Zebra): instrukcje GK420/GC420: tryby przycisku FEED (sześć błysków = regulacja zaczernienia, paski od jasnych do ciemnych, przycisk przy właściwym wydruku), nadrzędność ustawień z oprogramowania, czyszczenie głowicy od środka na zewnątrz, zużyta głowica; margines kodu ponad 3 mm (strefa ciszy).

## Pomysł na ruch

- czerwona wiązka skanera przechodzi przez cały film, a kreski kodu kreskowego są przejściami między scenami
- błyski diody zapisują się jako kreski kodu w grupach od 1 do 6; szósta grupa rozrasta się na cały kadr i odsłania wydruk pasków

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy skaner nie czyta kodów z twojej drukarki Zebra GK420d? | wielka nazwa modelu, wiązka przejeżdża po etykiecie w drukarce; czerwone zalanie i KOD NIECZYTELNY |
| 0:04,5 | Obejrzyj etykietę z bliska. Kreski są grube i zlane? Druk jest za ciemny. | zbliżenie na grube, zlane kreski; zlewają się w czerń, na niej ZA CIEMNO |
| 0:09,5 | Kreski są poszarpane i mają dziury? Druk jest za jasny. | te same kreski poszarpane, z dziurami; ZA JASNO |
| 0:13,5 | Przytrzymaj przycisk wysuwu. Dioda mignie raz, potem dwa razy, trzy i tak dalej. Puść po sześciu. | panel drukarki, przycisk wysuwu przytrzymany, dioda miga, nad panelem kreski w grupach 1–6; puszczenie po szóstej |
| 0:20 | Drukarka drukuje paski, od jasnych do ciemnych. Gdy są czyste i wyraźne, naciśnij przycisk. | drukarka wysuwa paski, lot nad nimi od bladych do wyraźnych, wiązka czyta numer; naciśnięcie przycisku |
| 0:26 | Sterownik w komputerze ma własne zaczernienie i to ono wygrywa. Zmień je także tam. | prawdziwe okno sterownika, pole zaczernienia, wartość 15 → 17 |
| 0:31 | Wyczyść też głowicę patyczkiem z alkoholem, od środka na zewnątrz. | otwarta pokrywa, patyczek czyści głowicę od środka w obie strony |
| 0:35,5 | Zostaw puste miejsce wokół kodu: ponad trzy milimetry z każdej strony. | etykieta z zielonymi polami po bokach kodu, ponad 3 mm z każdej strony |
| 0:40 | Skaner czyta kod? Gotowe. | wiązka przejeżdża po kodzie, zielone zalanie, GOTOWE i odczytany numer |
| 0:42,5 | Kod dalej się nie skanuje? Głowica może być zużyta. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | kod z pionowymi przerwami, czerwone tło i zużyta głowica, potem plansza końcowa |

## Fakty

- zlane kreski = za ciemno, poszarpane = za jasno
- regulacja zaczernienia przyciskiem: puścić po grupie sześciu błysków
- błyski grup 4 i 5 pokazane w przyspieszeniu, tak jak skraca je lektor (raz, dwa, trzy i tak dalej)
- ustawienie zaczernienia w sterowniku ma pierwszeństwo przed ustawionym przyciskiem
- głowicę czyści się patyczkiem z alkoholem od środka na zewnątrz
- wokół kodu ponad 3 mm pustego miejsca
- pionowe przerwy w wydruku = zużyta głowica
