# Zebra ZD220t: wydruk się przesuwa i wchodzi na następną etykietę

**Zlecenie:** seria „jedna usterka = jeden film” na ZD220d, ZD220t, ZD230d i ZD230t.
**Dlaczego ta usterka:** druk na każdej kolejnej etykiecie wypada dalej; zwykle winna jest luźna rolka, źle ustawiony czujnik albo brudny wałek.
**Format:** 52 s, 1920×1080, 60 kl./s, kompozycja `zd220t-przesuniety-wydruk` (`wideo/src/zd220/PrzesunietyWydruk.tsx`, eksport `Zd220tPrzesunietyWydruk`, zestaw `wideo/src/zd220/Zestaw.tsx`, model `wideo/src/zd220/model.ts`, wersja `'ZD220t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `ZT_KAT=zd220 wideo/scripts/zt-final.sh <katalog> <gotowe> zd220/PrzesunietyWydruk`; lista filmów serii: `ZT_KAT=zd220 node scripts/zt-seria.mjs` (pisze `src/zd220/Seria.ts`).
**Źródła:** ZD200 Series User Guide (Zebra), wersja termotransferowa: zakładanie rolki i prowadnice, ruchomy czujnik (przerwy i czarny znacznik), czyszczenie wałka, tryby przycisku FEED, zużycie wałka.

## Pomysł na ruch

- film prowadzi ramka etykiety: stoi w miejscu, a druk z etykiety na etykietę coraz bardziej z niej ucieka
- sceny zmieniają się tak jak etykiety: kadr przesuwa się o jedną w górę, między obrazami pasek podkładu
- trzy przyczyny pokazane po kolei na otwartej drukarce: rolka, czujnik, wałek; dalsze sceny idą w tej samej kolejności
- czujnik w podzielonym kadrze: z lewej przerwy, z prawej czarny znacznik
- na końcu druk wskakuje w ramkę, a z niej rusza zielone tło

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy w twojej drukarce Zebra ZD220t wydruk przesuwa się i wchodzi na następną etykietę? | ramka na etykiecie, druk na trzech następnych ucieka coraz dalej; czerwone tło, PRZESUNIĘTY WYDRUK; zbliżenie na druk przecięty przerwą |
| 0:06,5 | Winna jest zwykle jedna z trzech rzeczy: rolka, czujnik albo wałek. | klapa w górę, podpisy po kolei: rolka, czujnik, wałek |
| 0:11,5 | Otwórz pokrywę i dosuń prowadnice do rolki, ale jej nie ściskaj. | prowadnice i luźna rolka zjeżdżają się na środek; strzałki do środka przekreślone, „nie ściskaj rolki” |
| 0:15,5 | Ustaw czujnik. Przy przerwach między etykietami na środku, przy czarnym znaczniku dokładnie pod nim. | czujnik z boku na środek; od dołu wjeżdża prawa połowa kadru z czarnym znacznikiem i czujnikiem pod nim |
| 0:21,5 | Wyczyść wałek patyczkiem z alkoholem. Brudny się ślizga, a wydruk jest ściśnięty. | patyczek zbiera brud z wałka; żółte tło, taśma szarpie, a druk w ramce ściska się do połowy |
| 0:26,5 | Zamknij pokrywę i skalibruj drukarkę. Przytrzymaj przycisk ze strzałką. Dioda mignie raz, a potem dwa razy. Wtedy puść. | klapa w dół, przycisk ze strzałką: jedno i dwa mignięcia, puszczenie, puste etykiety |
| 0:34 | Sprawdź też rozmiar etykiety w sterowniku. Ma być taki jak na rolce. | monitor: szerokość i wysokość etykiety; ramka na etykiecie z wymiarami 100 mm i 50 mm |
| 0:38 | Wydruk trafia w etykietę? Gotowe. | przesunięty druk wskakuje w ramkę, zielone tło, GOTOWE, kolejne etykiety równe |
| 0:40,5 | Dalej się przesuwa? Wałek może być zużyty. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | czerwone tło, wałek obraca się na otwartej drukarce, „może być zużyty”, plansza serwisu |

## Fakty

- prowadnice mają dotykać rolki, ale jej nie ściskać
- ruchomy czujnik: przy przerwach na środku, przy czarnym znaczniku dokładnie pod nim
- wałek czyści się patyczkiem zwilżonym alkoholem
- brudny albo zużyty wałek ślizga się i wydruk jest krótszy, ściśnięty
- kalibracja SmartCal: przycisk FEED przytrzymany do drugiej grupy mignięć (jedno, potem dwa)
- rozmiar etykiety w sterowniku ma być taki jak na rolce (w filmie 100 × 50 mm jako przykład)
