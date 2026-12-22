# Zebra ZT620 „Out of Memory”: drukarce zabrakło pamięci

**Zlecenie:** seria „jedna usterka = jeden film” na ZT610 i ZT620 (punkt wyjścia: `zt510-out-of-memory`).
**Dlaczego ta usterka:** komunikat brzmi jak awaria, a często wystarczy ustawić Label Width na szerokość etykiety.
**Format:** 45,0 s, 1920×1080, 60 kl./s, kompozycja `zt620-out-of-memory` (`wideo/src/zt610/Pamiec.tsx`, eksport `Zt620OutOfMemory`, wspólna choreografia dla obu modeli; zestaw `wideo/src/zt610/Zestaw.tsx`, model `wideo/src/zt610/model.ts`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, `muzyka.json` (utwór „polki”); mocne wejście 10,5 s = pole druku na całą głowicę, 30,5 s = zielone zalanie i GOTOWE. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-podglad.sh zt610/Pamiec <katalog>`, potem `zt231-render.sh <paczka> <katalog gotowych> zt620-out-of-memory zebra-zt620-out-of-memory` (albo całość: `zt-final.sh <katalog> <gotowe> zt610/Pamiec`). Lista filmów serii: `ZT_KAT=zt610 node scripts/zt-seria.mjs`.
**Źródła:** docs.zebra.com, „ZT610/ZT620 Industrial Printer with Color Touch Display User Guide”: Alerts and Error Messages (Out of Memory), Print Quality; opis Label Width z instrukcji ZT411/ZT421 (to samo menu na ekranie dotykowym).

## Pomysł na ruch

Jeden motyw: za szerokie, żeby się zmieścić. Pamięć to otwarta skrzynka obok drukarki, a etykieta to klocek, który ma do niej wpaść.

- otwarcie: pole druku (etykieta i puste miejsce w żółte pasy) wylatuje z drukarki i dwa razy uderza w brzegi skrzynki; komunikat na ekranie, czerwień i słowo OUT OF MEMORY,
- ekran z bliska: ramka na wierszu „… not stored.”; na słowa „grafiki, formatu, czcionki” zmienia się wiersz, a obok spada klocek z tą samą rzeczą i spycha poprzedni,
- 10,5 s: pole druku wysuwa się spod głowicy i rozszerza, aż „szerokość druku” zrówna się z „całą głowicą”; potem leci nad skrzynkę i puste miejsce nie wpuszcza go do środka,
- duży ekran i skrzynka obok siebie: po wpisaniu 640 zamiast 1344 pole zwęża się do samej etykiety i wpada na dno,
- grafika i czcionka stają jedna na drugiej i wystają ponad brzeg; po odchudzeniu mieszczą się obok siebie, zostaje „zapas”,
- dane z programu spadają przez kreskowany obrys karty, której nie ma, i lądują na podłodze; potem przeskakują przed drukarką do skrzynki,
- 30,5 s: zielone zalanie ze skrzynki, GOTOWE, drukarka drukuje wąską etykietę; ekran bez komunikatu,
- zakończenie: czerwono, komunikat wrócił, scena końcowa.

Umowne, nie są częścią drukarki: skrzynka „PAMIĘĆ”, klocki, kreskowana karta. Bez liczb o wielkości pamięci.

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00,0 | Czy twoja Zebra ZT620 pokazuje komunikat „Out of Memory”? | pole druku uderza w skrzynkę PAMIĘĆ, „nie mieści się”; ekran Out of Memory, czerwień i wielkie słowo |
| 0:04,5 | Drukarce zabrakło pamięci. Ekran mówi, czego nie zapisała: grafiki, formatu albo czcionki. | skrzynka z polem na wierzchu; na ekranie w ramce: Graphic / Format / Font not stored. i klocki obok |
| 0:10,5 | Sprawdź szerokość druku. Fabrycznie obejmuje całą głowicę i zajmuje pamięć na próżno. | pole druku rozszerza się na całą głowicę, leci na skrzynkę i nie wchodzi, „puste miejsce” |
| 0:16,0 | Wybierz Print, Print Quality, Label Width i wpisz szerokość swojej etykiety. | Print › Print Quality › Label Width: 1344 → 640, „80 mm = 640 punktów (203 dpi)”; etykieta wpada do skrzynki |
| 0:21,5 | Odchudź też projekt etykiety: mniej dużych grafik i czcionek. | grafika i czcionka wystają ponad brzeg, maleją i mieszczą się, „zapas” |
| 0:25,5 | Sprawdź, czy program nie zapisuje danych w pamięci, której drukarka nie ma, na przykład na karcie. | dane spadają przez kreskowaną kartę na podłogę, „tej pamięci nie ma”, potem trafiają do pamięci drukarki |
| 0:30,5 | Wyślij etykietę jeszcze raz. Komunikat zniknął? Gotowe. | zielono, GOTOWE, druk, ekran główny bez komunikatu |
| 0:34,5 | Komunikat wraca? Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | czerwono, Out of Memory, plansza końcowa |

## Fakty

- komunikat: „Out of Memory”, pod nim „XXX not stored. Out of memory.”, gdzie XXX to rzecz, której drukarka nie zapisała, np. Graphic, Format, Font,
- zalecenia: szerokość druku na rzeczywistą szerokość etykiety, prostszy projekt, dane nie do urządzenia, którego drukarka nie ma; gdy komunikat wraca, serwis,
- Label Width w menu Print › Print Quality podaje się w punktach; domyślnie to największa szerokość dla głowicy, a za duża wartość zajmuje pamięć na próżno (opis z instrukcji ZT411/ZT421),
- liczba 1344 na ekranie to policzona szerokość głowicy (168 mm × 8 punktów na milimetr przy 203 dpi); instrukcja ZT610/ZT620, z której korzystaliśmy, nie podaje jej wprost, dlatego film podpisuje ją „cała głowica”, a nie „fabrycznie”,
- w filmie etykieta ma 80 mm, czyli przy 203 dpi 640 punktów; przy głowicy 300 dpi liczy się 12 punktów na milimetr,
- dla Out of Memory instrukcja nie podaje stanu diod, więc przy tym komunikacie diody w filmie nie świecą i film o nich nie mówi; zielony STATUS = drukarka gotowa.

## Tytuł i tagi

`tytul.txt`, `opis-youtube.txt`. Napisy: `napisy-pl.srt`.
