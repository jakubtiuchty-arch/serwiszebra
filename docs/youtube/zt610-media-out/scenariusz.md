# Zebra ZT610: „Media Out”, a etykiety są założone

**Format:** film na YouTube, 1920 × 1080, 60 kl./s, 57,0 s, lektor PL.
**Kompozycja:** Remotion `zt610-media-out` (`wideo/src/zt610/MediaOut.tsx`, eksport `Zt610MediaOut`, jedna choreografia dla ZT610 i ZT620; zestaw `wideo/src/zt610/Zestaw.tsx`, model `wideo/src/zt610/model.ts`, wersja `'ZT610'`).
**Lektor:** `lektor.mp3` (gotowy). Muzyka: `muzyka.mp3`, `muzyka.json` bez zmian; mocne wejście w 21,5 s = zielone światło czujnika, w 42,0 s = zielone zalanie i napis GOTOWE. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-podglad.sh zt610/MediaOut <katalog>`, potem `zt231-render.sh <paczka> <katalog gotowych> zt610-media-out zebra-zt610-media-out` (albo całość: `zt-final.sh <katalog> <gotowe> zt610/MediaOut`); podgląd: `SERWIS=<paczka> FILM=zt610-media-out ./scripts/zt231-arkusz.sh <arkusz.jpg> 30`. Lista filmów serii: `ZT_KAT=zt610 node scripts/zt-seria.mjs`.
**Źródła:** docs.zebra.com, „ZT610/ZT620 Industrial Printer with Color Touch Display User Guide”: zakładanie etykiet, ustawianie czujnika etykiet, Indicator Lights, Alerts and Error Messages, kalibracja czujników, Print Quality.

## Pomysł na ruch

- bohaterem jest zielone światło czujnika etykiet: najpierw świeci w pustkę obok etykiet, potem jedzie w poprzek razem ze złotym pokrętłem i trafia w etykietę, w otwór i w przerwę między etykietami,
- światło zatrzymane na etykiecie daje miękką plamkę, światło w otworze i w przerwie idzie dalej do góry jako słup: z tego widać, co widzi czujnik,
- okrągłe okno pokazuje to samo miejsce z góry: czerwony pierścień = światło obok etykiet, zielony = światło na etykiecie, w otworze albo w przerwie; pierścień zmienia kolor dokładnie wtedy, gdy światło mija krawędź,
- jedno długie ujęcie prowadzenia etykiet: początek etykiet schodzi z rolki pod napinacz, przez czujnik i pod głowicę, kamera jedzie za nim od tyłu do przodu,
- z okna z przerwą w menu wychodzi zielone zalanie i GOTOWE; na końcu ta sama drukarka wraca do czerwieni, a światło czujnika słabnie i gaśnie,
- etykiety mają 5,6 cm szerokości, żeby obok nich było wolne miejsce, w którym stoi źle ustawiony czujnik,
- części nie mrugają: pokrywa, dźwignia, taśma i prowadnica wjeżdżają lub zjeżdżają; głowica i górna część czujnika, które zasłaniałyby etykiety, zmieniają się tylko pod pełnym przejściem kołem.

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZT610 pokazuje komunikat „Media Out”, a etykiety są założone? | druk staje, STATUS i SUPPLIES zapalają się na czerwono, na ekranie „Media Out”; czerwone zalanie z ekranu, słowo MEDIA OUT; pokrywa w górę, „etykiety są” |
| 0:06 | Drukarka nie widzi etykiet. Zwykle idą złą drogą albo czujnik stoi obok nich. | zbliżenie szczeliny czujnika: światło świeci, etykiet w niej nie ma; etykiety idą górą, nad czujnikiem; potem widok z góry: etykiety idą dobrze, ale światło stoi obok nich |
| 0:11 | Podnieś pokrywę, obróć dźwignię do góry i wyjmij taśmę barwiącą. | pokrywa i dźwignia w górę, taśma barwiąca zjeżdża z trzpieni w prawo |
| 0:15,5 | Etykiety prowadź z rolki pod napinaczem, przez czujnik i pod głowicą. Dosuń prowadnicę do krawędzi. | początek etykiet jedzie pod napinaczem, przez czujnik i pod głowicą, podpisy przy częściach; z góry: złota prowadnica dojeżdża do krawędzi etykiet |
| 0:21,5 | Znajdź zielone światło czujnika. Ma padać na etykiety. Czujnik przesuwasz złotym pokrętłem. | z góry: „zielone światło” obok etykiet, przerywany owal pokazuje, gdzie ma padać; potem z bliska złote pokrętło pod czujnikiem się obraca, w oknie światło przesuwa się na etykietę, pierścień zielenieje, „światło trafia” |
| 0:27,5 | Etykiety z otworem? Ustaw światło dokładnie na otworze. | etykiety z otworem: plamka świeci obok otworu, dojeżdża do niego i przechodzi na drugą stronę jako słup, „światło w otworze” |
| 0:31,5 | Załóż taśmę i opuść dźwignię. Na ekranie wybierz Print, Sensors i Manual Calibration. | taśma wraca na trzpienie, dźwignia w dół; ekran: Menu › Print › Sensors › Manual Calibration › Start Calibration › Complete |
| 0:37,5 | Sprawdź też Label Type. Etykiety z przerwami to Gap/Notch. | ekran: Print › Print Quality › Label Type, Continuous › Gap/Notch; obok okno czujnika: przy Continuous światło stoi na etykiecie, przy Gap/Notch zatrzymuje się w przerwie, „przerwa” |
| 0:42 | STATUS świeci na zielono? Możesz drukować. | zielone zalanie z okna, GOTOWE, dioda STATUS na zielono, drukarka drukuje |
| 0:45 | Komunikat wraca? Czujnik może być uszkodzony. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | z ekranu wraca czerwień i „Media Out”; światło czujnika słabnie i gaśnie; plansza końcowa |

## Fakty

- Media Out: STATUS świeci na czerwono, SUPPLIES świeci stale na czerwono; trzeba założyć etykiety, ustawić czujnik, sprawdzić rodzaj etykiet i skalibrować,
- etykiety: wieszak → pod napinaczem → przez czujnik etykiet → pod głowicą; prowadnica ma tylko dotykać krawędzi; dźwignia w dół, aż zablokuje,
- dolna część czujnika jest źródłem zielonego światła, górna odbiornikiem; etykiety idą między nimi; złote pokrętło przesuwa czujnik nad nacięcie albo otwór; przedtem zdejmuje się taśmę, żeby widzieć drogę etykiet,
- kalibracja: Menu › Print › Sensors › Manual Calibration,
- rodzaj etykiet: Menu › Print › Print Quality › Label Type, wartości Continuous, Gap/Notch, Mark,
- przybliżenia: w kadrach z góry głowica i górna część czujnika są odsunięte, żeby było widać światło na etykietach; słup światła i mocna plamka to oznaczenia (w drukarce widać słabsze zielone światło); złote pokrętło ma dorysowane radełkowanie, żeby było widać obrót.

## Tytuł i tagi

`tytul.txt`, `opis-youtube.txt` – przygotowuje koordynator. Napisy: `napisy-pl.srt`.
