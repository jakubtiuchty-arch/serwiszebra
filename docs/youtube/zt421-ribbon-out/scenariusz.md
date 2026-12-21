# Zebra ZT421 „Ribbon Out”, chociaż taśma jest założona

**Zlecenie:** Jakub, 20.12.2026 – seria „jedna usterka = jeden film” na ZT411 i ZT421, film wzorcowy (port filmu `zt231-ribbon-out`).
**Dlaczego ta usterka:** komunikat każe wymienić taśmę, a ona jest w środku: najczęściej leży za daleko od ścianki, przy której jest czujnik.
**Format:** 60,5 s, 1920×1080, 60 kl./s, kompozycja `zt421-ribbon-out` (`wideo/src/zt411/Tasma.tsx`, eksport `Zt421RibbonOut`, wspólny zestaw `wideo/src/zt411/Zestaw.tsx`, model `wideo/src/zt411/model.ts` w wersji `'ZT421'` z częściami serii). Ta sama choreografia co ZT411 (`zt411-ribbon-out`); ZT421 ma komorę szerszą o 6,7 cm (drzwi, głowica, wałek, taśma 11,6 cm zamiast 7 cm), kadry ogólne są odsunięte o 12%.
**Lektor:** `lektor.mp3` (gotowy). Muzyka: utwór `ribbon` (120 BPM), cięcia w `muzyka.json`, montaż `wideo/scripts/zt-dzwiek.py <katalog utworów> zt421-ribbon-out`. Efekty: `../zt231-*/efekty/`, `../zt-efekty/`, `../opaski-efekty/`.
**Render:** `wideo/scripts/zt-podglad.sh zt411/Tasma <katalog>`, potem `zt231-render.sh <paczka> <katalog gotowych> zt421-ribbon-out zebra-zt421-ribbon-out` (albo całość: `zt-final.sh <katalog> <gotowe> zt411/Tasma`); podgląd: `SERWIS=<paczka> FILM=zt421-ribbon-out ./scripts/zt231-arkusz.sh <arkusz.jpg> 30`.
**Źródła:** ZT411/ZT421 User Guide (Zebra): Alerts and Error Messages, Loading the Ribbon, Print Type, Manual Calibration.

## Pomysł na ruch (jak w ZT231)

- czarna taśma barwiąca prowadzi kamerę: film zaczyna się jazdą wzdłuż niej, od rolki pod głowicę, a obudowa składa się dookoła,
- gdy lektor mówi, że czujnik jej nie widzi, kamera podjeżdża do szpary między taśmą a ścianką (pionowy odcinek przed głowicą) i szpara mruga na czerwono,
- stara taśma wyjeżdża razem z rolkami, zanim przyjedzie nowa; nic nie znika w jednej klatce,
- cały montaż taśmy (rolka, gilza, przeciąganie, nawijanie, dźwignia) to jedno ujęcie bez cięć,
- czerń taśmy zasłania kadr i otwiera następną scenę,
- menu leci planszami ekranu ZT421 (Print › Sensors › Manual Calibration, potem talia kroków kalibracji),
- ekran „Ribbon Out” odwraca się jak karta i na drugiej stronie ma „Ribbon In”.

## Sceny

| Czas | Lektor |
|---|---|
| 0:00 | Czy twoja Zebra ZT421 pokazuje komunikat „Ribbon Out”, chociaż taśma barwiąca jest w środku? |
| 0:06 | Ten komunikat znaczy: brak taśmy. Czujnik po prostu jej nie widzi. |
| 0:11 | Otwórz pokrywę i podnieś głowicę. Rolkę i pustą gilzę wsuń na trzpienie aż do samej ścianki. |
| 0:17 | Przeciągnij taśmę pod głowicą, tuż przy ściance. Tylko tam widzi ją czujnik. |
| 0:22 | Nawiń taśmę na gilzę, zrób kilka obrotów i opuść dźwignię, aż się zablokuje. |
| 0:27 | Komunikat zostaje? Skalibruj drukarkę: Menu, Print, Sensors, Manual Calibration. Dalej prowadzi cię ekran. |
| 0:34 | Masz etykiety termiczne i drukujesz bez taśmy? Zmień Print Type na Direct Thermal. |
| 0:39 | A komunikat „Ribbon In”? To odwrotna sytuacja: tryb bez taśmy, a taśma jest założona. Wyjmij ją. |
| 0:47 | STATUS świeci na zielono? Możesz drukować. |
| 0:50 | Komunikat dalej wraca? Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. |

## Fakty

- alerty: „Ribbon Out – Ribbon is out. Replace the ribbon.” (czerwony) i „Ribbon In – Ribbon was detected in Direct Thermal mode. Remove the ribbon.” (żółty) – teksty jak w ZT231 (instrukcja ZT421 pokazuje alerty tylko jako obrazki),
- zakładanie taśmy wg instrukcji: rolka na trzpień podający, wsunięta do oporu; taśma pod głowicą i wokół jej lewej strony, na trzpień nawijający, kilka obrotów, dźwignia w dół; „Under the printhead, the ribbon should track all the way back, near the printer's firewall”,
- uwaga: instrukcja ZT421 nie wymienia pustej gilzy na trzpieniu nawijającym (taśma nawija się wprost na trzpień z listwami zwalniającymi); lektor mówi o gilzie, więc w filmie jest cienka gilza na trzpieniu – do decyzji Jakuba,
- kalibracja: Menu › Print › Sensors › Manual Calibration; tryb druku: Menu › Print › Print Quality › Print Type.

## Tytuł i tagi

`tytul.txt`. Opis: `opis-youtube.txt`. Napisy: `napisy-pl.srt`.
