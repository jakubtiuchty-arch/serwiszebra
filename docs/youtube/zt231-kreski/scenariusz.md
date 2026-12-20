# Zebra ZT231 zostawia na etykietach cienkie, ukośne kreski

**Zlecenie:** Jakub, 19.12.2026 – „Tak, wyrenderuj Media Out z pokrętłami i dawaj następny”. Trzeci film z wpisu `serwis-drukarki-zebra-zt231-zt231r-diagnostyka-naprawa`, jedna usterka = jeden film.
**Dlaczego ta usterka:** nie było jej jeszcze na kanale, objaw widać od razu na etykiecie, a Zebra podaje pełną listę przyczyn.
**Format:** 55 s, 1920×1080, 60 kl./s, kompozycja `ZT231-Kreski` (`wideo/src/zt231/Kreski.tsx`, model wspólny `model.ts`, pomocnicze ujęcia i plansza końcowa z `Film.tsx`).
**Lektor:** ElevenLabs „Piotr”, eleven_v4, 1,25×, −14 LUFS (wersja 2 z 2). Muzyka: ElevenLabs Music, 120 BPM, montaż w `wideo/scripts/zt231-kreski-dzwiek.py`. Efekty: ElevenLabs (`efekty/`, `../zt231-media-out/efekty/`, `../zt231-docisk/efekty/`, `../opaski-efekty/`).
**Render:** `wideo/scripts/zt231-render.sh`; podgląd: `FILM=ZT231-Kreski ./scripts/zt231-arkusz.sh` i `./scripts/zt231-kadry.sh ZT231-Kreski`.
**Źródła:** ZT231 User Guide (Zebra): Print Quality Issues, Loading the Ribbon, Adjusting the Ribbon Tension, Darkness, Adjusting the Printhead Pressure.

## Pomysł na ruch (ten sam styl, własny motyw)

- te same ukośne kreski, które psują etykietę, tną cały kadr i otwierają następną scenę,
- na „kreski” i na „dalej się marszczy” kadr pęka i kawałki się zsuwają, na „Gotowe” wszystko składa się w całość,
- taśma barwiąca jako prawdziwa folia 3D: marszczy się, przechodzi pod głowicą, nawija i napina; fałdy biegną dokładnie tam, gdzie kreski na etykiecie,
- jedno ujęcie bez cięcia: rolka i gilza na trzpienie, przeciąganie pod głowicą, nawijanie, końcówki trzpieni,
- kolor tła idzie za temperaturą druku, każda próba to jedna nowa etykieta.

Nowe w modelu 3D: taśma barwiąca na całym torze, rolka i gilza, trzpienie z wysuwanymi końcówkami, osobny wałek dociskowy, ekran Darkness.

## Sceny

| Czas | Lektor |
|---|---|
| 0:00 | Czy twoja Zebra ZT231 zostawia na etykietach cienkie, ukośne kreski? |
| 0:05 | To marszczy się taśma barwiąca. Każda zmarszczka odbija się na etykiecie. |
| 0:09 | Otwórz pokrywę i załóż taśmę od nowa. Rolkę i pustą gilzę wsuń na trzpienie do samego końca. |
| 0:15 | Przeciągnij taśmę pod głowicą i nawiń ją na gilzę. Zrób kilka obrotów, aż będzie gładka i napięta. |
| 0:21 | Wyciągnij końcówki obu trzpieni, aż klikną. Wąska taśma? Wciśnij obie. Zawsze tak samo. |
| 0:27 | Teraz temperatura druku. Ustaw najniższą, przy której druk jest wyraźny. |
| 0:32 | Etykiety nie mogą jeździć na boki. Dosuń prowadnicę do ich krawędzi i wyrównaj docisk głowicy. |
| 0:38 | Taśma jest gładka, a etykieta czysta? Gotowe. |
| 0:41 | Dalej się marszczy? Głowica albo wałek dociskowy mogą być źle zamontowane. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. |

## Fakty

- „Fine, angular gray lines on blank labels” = pomarszczona taśma barwiąca,
- przyczyny według Zebry: taśma źle założona, zła temperatura, zły albo nierówny docisk, etykiety jeżdżą na boki, źle zamontowana głowica albo wałek (serwis),
- rolka na tylny trzpień, pusta gilza na przedni, obie do samego końca; taśma pod głowicą, potem kilka obrotów gilzy,
- napięcie: oba trzpienie tak samo; zwykłe = końcówki wyciągnięte do kliknięcia, niskie (wąska taśma) = wciśnięte,
- Darkness: Print > Print Quality > Darkness, 0,0–30,0; najniższa wartość, która daje dobry druk. Wartości 6, 10 i 14 w filmie są przykładowe,
- dotyczy wersji termotransferowej (z taśmą barwiącą).

Wpis na blogu podaje tylko napięcie taśmy („Pomarszczona taśma – dostosuj napięcie”); film pokazuje pełną listę z instrukcji.

## Tytuł

Zebra ZT231 zostawia ukośne kreski na etykietach? Marszczy się taśma barwiąca

Opis: `opis-youtube.txt`. Napisy: `napisy-pl.srt`.

**Tagi:** zebra zt231, zebra zt231 kreski na wydruku, ukośne kreski na etykietach, zebra marszczy się taśma, taśma barwiąca zebra, kalka zebra marszczy się, jak założyć taśmę zebra zt231, zebra zt231 ribbon, napięcie taśmy zt231, zt231 darkness, zt231r, serwis drukarek zebra, naprawa zebra zt231

**Poprawka napisów:** 19.12.2026 Jakub: „Napis bardzo słabo wyszedł. Popraw i zwracaj na to uwagę” (ucięta „1” w „ZT231”). „ZT231” jest całe i wyżej, w „GŁADKO” litery „G” i „Ł” już się nie stykają.
**YouTube:** opublikowany 20.12.2026: https://youtu.be/rbK9idXY3io, miniatura: `miniatura.jpg` (zbliżenie pomarszczonej taśmy barwiącej i kodu z ukośnymi kreskami).
