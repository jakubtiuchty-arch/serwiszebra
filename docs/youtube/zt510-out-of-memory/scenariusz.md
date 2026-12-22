# Zebra ZT510 „OUT OF MEMORY”: drukarce zabrakło pamięci

**Zlecenie:** seria „jedna usterka = jeden film” na ZT510. Temat bez odpowiednika w serii ZT411, choreografia od zera.
**Dlaczego ta usterka:** komunikat brzmi jak awaria, a najczęściej wystarczy ustawienie PRINT WIDTH na szerokość etykiety (instrukcja ZT510, s. 97 i 187).
**Format:** 42,5 s, 1920×1080, 60 kl./s, kompozycja `zt510-out-of-memory` (`wideo/src/zt510/Pamiec.tsx`, eksport `Zt510OutOfMemory`, zestaw `wideo/src/zt510/Zestaw.tsx`, model `wideo/src/zt510/model.ts`, wersja `'ZT510'`).
**Lektor:** `lektor.mp3` (gotowy). Muzyka: `muzyka.mp3`, `muzyka.json` bez zmian; mocne wejście 11,5 s = pole druku na całą głowicę, 28,0 s = zielone zalanie i GOTOWE, krótka cisza 32 s = komunikat wraca, wejście 33 s = scena końcowa. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-podglad.sh zt510/Pamiec <katalog>`, potem `zt231-render.sh <paczka> <katalog gotowych> zt510-out-of-memory zebra-zt510-out-of-memory` (albo całość: `zt-final.sh <katalog> <gotowe> zt510/Pamiec`); podgląd: `SERWIS=<paczka> FILM=zt510-out-of-memory ./scripts/zt231-arkusz.sh <arkusz.jpg> 30`. Lista filmów serii: `ZT_KAT=zt510 node scripts/zt-seria.mjs` (pisze `src/zt510/Seria.ts`).
**Źródła:** ZT510 User Guide (Zebra): komunikaty OUT OF MEMORY (s. 187), PRINT WIDTH (s. 97), ekran spoczynkowy i menu główne (s. 14–16), dioda STATUS (s. 181).

## Pomysł na ruch

Jeden motyw: za szerokie, żeby się zmieścić. Pamięć to otwarta skrzynka obok drukarki, a etykieta to klocek, który ma do niej wpaść.

- otwarcie: pole druku (etykieta i puste miejsce w żółte pasy) wylatuje z drukarki i dwa razy uderza w brzegi skrzynki; na ekranie pojawia się komunikat, czerwień i słowo OUT OF MEMORY nad drukarką i skrzynką,
- ekran z bliska: ramka na drugim wierszu; na słowa „grafiki, formatu, czcionki” zmienia się wiersz, a obok spada klocek z tą samą rzeczą i spycha poprzedni,
- 11,5 s: pole druku wysuwa się spod głowicy i rozszerza; wymiar „szerokość druku” zrównuje się z wymiarem „cała głowica”,
- PRINT WIDTH maleje z 832 do 400, a pole zwęża się razem z liczbą, aż zostaje sama etykieta i wpada na dno skrzynki,
- grafika i czcionka stają jedna na drugiej i wystają ponad brzeg; po odchudzeniu mieszczą się obok siebie, zostaje „zapas”,
- dane z programu spadają przez kreskowany obrys karty, której nie ma, i lądują na podłodze; potem przeskakują przed drukarką do skrzynki,
- 28,0 s: zielone zalanie ze skrzynki, GOTOWE, drukarka drukuje wąską etykietę; ekran PRINTER READY,
- 32,0 s: czerwono, komunikat wrócił, scena końcowa.

Umowne, nie są częścią drukarki: skrzynka „PAMIĘĆ”, klocki, kreskowana karta. Bez liczb o wielkości pamięci.

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZT510 pokazuje komunikat „OUT OF MEMORY”? | pole druku uderza w skrzynkę PAMIĘĆ i nie wchodzi; ekran OUT OF MEMORY / STORING GRAPHIC, czerwień i wielkie słowo |
| 0:04,5 | Drukarce zabrakło pamięci. Drugi wiersz ekranu mówi, czego nie zmieściła: grafiki, formatu albo czcionki. | skrzynka z polem na wierzchu; drugi wiersz w ramce: STORING GRAPHIC, STORING FORMAT, PRINTING FONT i klocki obok |
| 0:11,5 | Najczęściej szerokość druku obejmuje całą głowicę. Wejdź w SETTINGS i ustaw PRINT WIDTH na szerokość etykiety. | pole druku na całą głowicę; SETTINGS › PRINT WIDTH 832 → 400, etykieta wpada do skrzynki |
| 0:18,5 | Odchudź też projekt etykiety: mniej dużych grafik i czcionek. | grafika i czcionka wystają ponad brzeg, maleją i mieszczą się, „zapas” |
| 0:22,5 | Sprawdź, czy program nie zapisuje danych w pamięci, której drukarka nie ma, na przykład na karcie. | dane spadają przez kreskowaną kartę na podłogę, potem trafiają do pamięci drukarki |
| 0:28 | Wyślij etykietę jeszcze raz. Komunikat zniknął? Gotowe. | zielono, GOTOWE, druk, ekran PRINTER READY |
| 0:32 | Komunikat wraca? Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | czerwono, OUT OF MEMORY, plansza końcowa |

## Fakty

- komunikat ma dwa wiersze: OUT OF MEMORY i drugi z nazwą czynności, na którą zabrakło pamięci: STORING GRAPHIC, STORING FORMAT, STORING BITMAP (s. 187). Czwarta ramka w tej samej komórce tabeli ma w instrukcji „HEAD COLD / PRINTING FONT”; pierwszy wiersz to najpewniej błąd składu (przepisany ze strony obok), w filmie jest OUT OF MEMORY / PRINTING FONT,
- zalecenia z tej tabeli: zmienić format etykiety albo ustawienia drukarki, ustawić szerokość druku na rzeczywistą szerokość etykiety, sprawdzić, czy dane nie idą do urządzenia, którego nie ma albo jest niedostępne; gdy problem wraca, wezwać serwis,
- PRINT WIDTH w menu SETTINGS, w punktach, bez jednostki na ekranie; domyślnie największa szerokość dla głowicy: 203 dpi 0002–832, 300 dpi 0002–1248 (s. 97; rysunek w instrukcji pokazuje 831). Za duża szerokość „wastes formatting memory”,
- w filmie etykieta ma 50 mm: przy 203 dpi to 400 punktów (8 punktów na milimetr); przy 300 dpi byłoby ok. 600 (12 punktów na milimetr),
- dla OUT OF MEMORY instrukcja nie podaje stanu diod, więc przy tym komunikacie diody w filmie nie świecą i film o nich nie mówi; zielony STATUS = drukarka gotowa (s. 181).

## Tytuł i tagi

`tytul.txt`, `opis-youtube.txt` – przygotowuje koordynator. Napisy: `napisy-pl.srt`.
