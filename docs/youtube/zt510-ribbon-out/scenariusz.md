# Zebra ZT510 „RIBBON OUT”, chociaż taśma jest w środku

**Zlecenie:** seria „jedna usterka = jeden film” na ZT510, pierwszy film i nowy model 3D (`wideo/src/zt510/`).
**Dlaczego ta usterka:** w ZT510 komunikat najczęściej daje źle założony papier: etykiety poprowadzone nad rolkami zasłaniają czujnik taśmy (instrukcja ZT510, rozdział o zakładaniu etykiet: „media obstructs the ribbon sensor and causes a false RIBBON OUT”).
**Format:** 61,5 s, 1920×1080, 60 kl./s, kompozycja `zt510-ribbon-out` (`wideo/src/zt510/Tasma.tsx`, eksport `Zt510RibbonOut`, zestaw `wideo/src/zt510/Zestaw.tsx`, model `wideo/src/zt510/model.ts`, wersja `'ZT510'`).
**Lektor:** `lektor.mp3` (gotowy). Muzyka: `muzyka.mp3`, `muzyka.json` bez zmian; mocne wejście muzyki w 48,0 s = zielone zalanie i napis GOTOWE. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-podglad.sh zt510/Tasma <katalog>`, potem `zt231-render.sh <paczka> <katalog gotowych> zt510-ribbon-out zebra-zt510-ribbon-out` (albo całość: `zt-final.sh <katalog> <gotowe> zt510/Tasma`); podgląd: `SERWIS=<paczka> FILM=zt510-ribbon-out ./scripts/zt231-arkusz.sh <arkusz.jpg> 30`. Lista filmów serii: `ZT_KAT=zt510 node scripts/zt-seria.mjs` (pisze `src/zt510/Seria.ts`).
**Źródła:** ZT510 User Guide (Zebra): zakładanie etykiet (s. 48–50), zakładanie taśmy (s. 74–), diody i komunikaty (s. 181, 184), kalibracja czujników (s. 137–141), PRINT METHOD (s. 95), dane techniczne (wymiary).

## Pomysł na ruch

- film prowadzi światło czujnika taśmy: okienko przy ściance świeci w górę, do spodu taśmy barwiącej,
- otwarcie: kamera stoi przy okienku, etykiety leżą na nim, światło gaśnie pod nimi na czerwono; kamera odjeżdża, drzwi opadają, alarm,
- przekrój z prawej strony (bez szarej płyty mechanizmu): tor etykiet przechodzi płynnie z „górą” na „dołem”, a światło zmienia się z czerwonej poświaty pod etykietami w zieloną kolumnę, która dochodzi do taśmy,
- taśma barwiąca dojeżdża po trzpieniach do ścianki; w przekroju zielona plamka na taśmie,
- kalibracja na panelu: ramki wokół PAUSE i CANCEL wypełniają się przez 2 s, po puszczeniu STATUS i SUPPLIES raz na żółto, PAUSE miga na żółto, ekran LCD pokazuje polecenie i odlatuje planszą,
- menu leci planszami ekranu LCD (HOME MENU › SETTINGS › PRINT METHOD: THERMAL TRANS › DIRECT THERMAL),
- 48,0 s: zielone zalanie z diody STATUS i GOTOWE nad drukarką, drukarka drukuje,
- części nie mrugają: drzwi, dźwignia, prowadnica i taśma wjeżdżają lub zjeżdżają.

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZT510 pokazuje komunikat RIBBON OUT, chociaż taśma barwiąca jest w środku? | okienko czujnika pod etykietami, odjazd, alarm: STATUS czerwony, SUPPLIES miga na czerwono, ekran ALERT / RIBBON OUT, słowo RIBBON OUT; drzwi w górę, „taśma jest” |
| 0:06 | W modelu ZT510 najczęściej winne są etykiety założone górą. Zasłaniają wtedy czujnik taśmy. | przekrój: etykiety nad rolkami i nad czujnikiem, czerwona poświata |
| 0:11,5 | Podnieś pokrywę. Obróć dźwignię do góry. Uważaj, głowica może być gorąca. | drzwi w górę, dźwignia na boku mechanizmu obraca się, głowica się unosi |
| 0:16,5 | Etykiety prowadź dołem: pod rolką napinacza, pod rolką prowadzącą i pod górnym czujnikiem. | przekrój: tor schodzi na dół, podpisy kolejnych rolek, światło zielone |
| 0:22,5 | Taśma barwiąca też idzie pod głowicą aż do ścianki. Tylko tam widzi ją czujnik. | taśma dojeżdża do ścianki; przekrój: zielona kolumna i plamka na taśmie |
| 0:28 | Dosuń prowadnicę do etykiet. Dokręć śrubę i opuść dźwignię, aż zablokuje głowicę. | prowadnica dojeżdża do krawędzi etykiet, dźwignia w dół z dobiciem |
| 0:34 | Komunikat zostaje? Przytrzymaj przyciski pauzy i anulowania przez dwie sekundy. Ruszy kalibracja, a ekran powie, co dalej. | panel: PAUSE + CANCEL 2 s, diody na żółto, LOAD BACKING / REMOVE RIBBON |
| 0:41,5 | Drukujesz bez taśmy na etykietach termicznych? W ustawieniach zmień metodę druku na termiczną. | taśma wyjeżdża z drukarki; plansze: HOME MENU › SETTINGS, PRINT METHOD: DIRECT THERMAL |
| 0:47,5 | STATUS świeci na zielono. Możesz drukować. | dioda STATUS, w 48,0 s zielone zalanie i GOTOWE, druk |
| 0:51 | Komunikat dalej wraca? Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | ALERT na czerwono, plansza końcowa |

## Fakty

- RIBBON OUT: STATUS świeci stale na czerwono, SUPPLIES miga na czerwono (tabela diod, s. 181). Wiersz na s. 184 podaje żółte miganie SUPPLIES – najpewniej przepisany z RIBBON IN; w filmie obowiązuje s. 181,
- etykiety: „under the media dancer assembly roller (1), the media guide roller (2), and then the upper media sensor (3)”; ostrzeżenie: etykiety poprowadzone nad nimi zasłaniają czujnik taśmy i dają fałszywy RIBBON OUT (s. 49),
- taśma pod głowicą „all the way back, near the printer’s firewall” (rozwiązywanie problemów z taśmą),
- dźwignia otwierania głowicy obraca się w górę; ostrzeżenie o gorącej głowicy (s. 48, 74),
- kalibracja: PAUSE + CANCEL przez 2 s; STATUS i SUPPLIES migną raz na żółto, PAUSE miga na żółto; ekran LOAD BACKING / REMOVE RIBBON, dalej kroki z ekranu (s. 137–138),
- PRINT METHOD w menu SETTINGS, wartości THERMAL TRANS i DIRECT THERMAL (s. 95),
- położenie czujnika taśmy nie jest narysowane w instrukcji: w modelu okienko stoi przy ściance, między torem etykiet a taśmą (wynika z ostrzeżenia na s. 49).

## Tytuł i tagi

`tytul.txt`, `opis-youtube.txt` – przygotowuje koordynator. Napisy: `napisy-pl.srt`.
