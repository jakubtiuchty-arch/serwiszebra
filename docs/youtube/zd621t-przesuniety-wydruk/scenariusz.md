# Zebra ZD621t: wydruk się przesuwa i wchodzi na następną etykietę

**Zlecenie:** seria „jedna usterka = jeden film” na ZD620d, ZD620t, ZD621d i ZD621t.
**Dlaczego ta usterka:** druk na każdej kolejnej etykiecie wypada dalej; zwykle winna jest luźna rolka, źle ustawiony czujnik albo brudny wałek.
**Format:** 51 s, 1920×1080, 60 kl./s, kompozycja `zd621t-przesuniety-wydruk` (`wideo/src/zd62x/PrzesunietyWydruk.tsx`, eksport `Zd621tPrzesunietyWydruk`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'ZD621t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> zd62x/PrzesunietyWydruk`; lista filmów serii: `ZT_KAT=zd62x node scripts/zt-seria.mjs` (pisze `src/zd62x/Seria.ts`).
**Źródła:** ZD620 User Guide i ZD621 User Guide (Zebra): zakładanie rolki i prowadnice, ruchomy czujnik (przerwy i czarny znacznik), czyszczenie wałka, kalibracja SmartCal (PAUSE i CANCEL przez 2 sekundy), rozmiar etykiety w sterowniku ZDesigner, zużycie wałka.

## Pomysł na ruch

- film prowadzi ramka etykiety: stoi w miejscu, a druk z etykiety na etykietę coraz bardziej z niej ucieka
- sceny zmieniają się tak jak etykiety: kadr przesuwa się o jedną w górę, między obrazami pasek podkładu
- trzy przyczyny pokazane po kolei na otwartej drukarce: rolka, czujnik, wałek; dalsze sceny idą w tej samej kolejności
- czujnik w podzielonym kadrze: z lewej przerwy, z prawej czarny znacznik
- na końcu druk wskakuje w ramkę, a z niej rusza zielone tło

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy w twojej drukarce Zebra ZD621t wydruk przesuwa się i wchodzi na następną etykietę? | nazwa modelu nad drukarką; ramka na etykiecie, druk na następnych ucieka coraz dalej; czerwone tło, PRZESUNIĘTY WYDRUK; zbliżenie na druk przecięty przerwą |
| 0:06,5 | Winna jest zwykle jedna z trzech rzeczy: rolka, czujnik albo wałek. | pokrywa w górę, podpisy po kolei: rolka, czujnik, wałek |
| 0:11,5 | Otwórz pokrywę i dosuń prowadnice do rolki, ale jej nie ściskaj. | prowadnice i luźna rolka zjeżdżają się na środek; strzałki do środka przekreślone, „nie ściskaj rolki” |
| 0:15,5 | Ustaw czujnik. Przy przerwach między etykietami na środku, przy czarnym znaczniku dokładnie pod nim. | czujnik z boku na środek; od dołu wjeżdża prawa połowa kadru z czarnym znacznikiem i czujnikiem pod nim |
| 0:21,5 | Wyczyść wałek patyczkiem z alkoholem. Brudny się ślizga, a wydruk jest ściśnięty. | patyczek zbiera brud z wałka; żółte tło, taśma szarpie, a druk w ramce ściska się do połowy |
| 0:26,5 | Zamknij pokrywę i skalibruj drukarkę. Przytrzymaj przyciski pauzy i anulowania przez dwie sekundy. | pokrywa w dół, ramki na przyciskach pauzy i anulowania, dwie sekundy, drukarka wysuwa puste etykiety |
| 0:32,5 | Sprawdź też rozmiar etykiety w sterowniku. Ma być taki jak na rolce. | okno sterownika: wysokość etykiety zmienia się z 10 na 5 cm; ramka na etykiecie z wymiarami 10 cm i 5 cm |
| 0:37 | Wydruk trafia w etykietę? Gotowe. | przesunięty druk wskakuje w ramkę, zielone tło, GOTOWE, kolejne etykiety równe |
| 0:39,5 | Dalej się przesuwa? Wałek może być zużyty. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | czerwone tło, wałek obraca się w otwartej drukarce, „może być zużyty”, plansza serwisu |

## Fakty

- prowadnice mają dotykać rolki, ale jej nie ściskać
- ruchomy czujnik: przy przerwach na środku, przy czarnym znaczniku dokładnie pod nim
- wałek czyści się patyczkiem zwilżonym alkoholem
- brudny albo zużyty wałek ślizga się i wydruk jest krótszy, ściśnięty
- SmartCal: przyciski PAUSE i CANCEL razem przez 2 sekundy
- rozmiar etykiety w sterowniku ma być taki jak na rolce (10 × 5 cm to przykład)
