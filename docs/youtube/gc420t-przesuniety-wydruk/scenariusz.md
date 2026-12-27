# Zebra GC420t: wydruk przesuwa się i wchodzi na następną etykietę

**Zlecenie:** seria „jedna usterka = jeden film” na GK420d, GK420t, GC420d i GC420t.
**Dlaczego ta usterka:** druk ucieka z etykiety na etykietę, gdy rolka leży krzywo, drukarka nie jest skalibrowana albo wałek się ślizga.
**Format:** 53,5 s, 1920×1080, 60 kl./s, kompozycja `gc420t-przesuniety-wydruk` (`wideo/src/gk420/PrzesunietyWydruk.tsx`, eksport `Gc420tPrzesunietyWydruk`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'GC420t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> gk420/PrzesunietyWydruk`; lista filmów serii: `ZT_KAT=gk420 node scripts/zt-seria.mjs` (pisze `src/gk420/Seria.ts`).
**Źródła:** instrukcje GK420d, GK420t, GC420d i GC420t (Zebra): zakładanie etykiet i prowadnice, czyszczenie czujników i wałka, tryby przycisku FEED (dwa mignięcia: kalibracja), rozmiar etykiety w sterowniku ZDesigner.

## Pomysł na ruch

- ramka stoi na etykiecie, a druk z etykiety na etykietę ucieka z niej coraz dalej
- sceny zmieniają się ruchem taśmy: kadr przesuwa się o jedną „etykietę” z paskiem podkładu między obrazami
- strzałki przy czujniku przekreślone na czerwono: czujnika się nie przesuwa
- na końcu druk wskakuje w ramkę i już z niej nie wychodzi; zielone zalanie i GOTOWE pół sekundy po starcie sceny 8

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy w twojej drukarce Zebra GC420t wydruk przesuwa się i wchodzi na następną etykietę? | ramka stoi na etykiecie, druk ucieka z niej coraz dalej; czerwone zalanie i PRZESUNIĘTY WYDRUK, potem druk na następnej etykiecie |
| 0:06 | Winna jest zwykle jedna z trzech rzeczy: rolka, kalibracja albo wałek. | otwarta drukarka: rolka, kalibracja (czujnik mierzy etykiety), wałek |
| 0:11 | Otwórz pokrywę. Etykiety mają leżeć pod obiema prowadnicami. Ustaw je pokrętłem, żeby tylko dotykały etykiet. | etykiety pod obiema prowadnicami; pokrętło ustawia prowadnice, żeby tylko dotykały etykiet |
| 0:17,5 | Czujniki są zamocowane na stałe. Zetrzyj z nich tylko kurz suchym patyczkiem. | czujnik zamocowany na stałe: strzałki w bok przekreślone; suchy patyczek, światło zmienia się na zielone |
| 0:22 | Wyczyść wałek patyczkiem z alkoholem. Brudny się ślizga, a wydruk jest ściśnięty. | patyczek z alkoholem czyści wałek; żółty kadr: taśma rusza szarpnięciami, wydruk ściśnięty |
| 0:27 | Zamknij pokrywę i skalibruj drukarkę. Przytrzymaj przycisk wysuwu. Dioda mignie raz, a potem dwa razy. Wtedy puść. | pokrywa w dół, przycisk wysuwu: jedno mignięcie, dwa mignięcia, puszczenie; wychodzą puste etykiety |
| 0:34,5 | Sprawdź też rozmiar etykiety w sterowniku. Ma być taki jak na rolce. | okno sterownika: wysokość zmienia się z 10 cm na 5 cm; na taśmie ramka i wymiary 100 mm i 50 mm |
| 0:39 | Wydruk trafia w etykietę? Gotowe. | druk wskakuje w ramkę, zielone zalanie, GOTOWE |
| 0:42 | Dalej się przesuwa? Wałek może być zużyty. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | otwarta drukarka na czerwonym tle, wałek „może być zużyty”; plansza serwisu |

## Fakty

- czujniki etykiet są zamocowane na stałe; czyści się je z kurzu suchym patyczkiem
- wałek czyści się patyczkiem z alkoholem; brudny się ślizga i wydruk jest ściśnięty
- GC420: prowadnice ustawia się pokrętłem i mają tylko dotykać etykiet; GK420: prowadnice same dociskają się do etykiet
- kalibracja: przycisk FEED przytrzymany do drugiej serii mignięć (jedno, potem dwa)
- rozmiar etykiety w sterowniku ma być taki jak na rolce
