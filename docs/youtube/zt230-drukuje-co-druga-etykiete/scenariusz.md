# Zebra ZT230: drukuje co drugą etykietę albo na przerwie

**Zlecenie:** seria „jedna usterka = jeden film” na ZT220 i ZT230.
**Dlaczego ta usterka:** drukarka nie zgłasza tej usterki żadną diodą ani komunikatem, a naprawia ją zwykle ręczna kalibracja z dwoma przyciskami.
**Format:** 53,5 s, 1920×1080, 60 kl./s, kompozycja `zt230-drukuje-co-druga-etykiete` (`wideo/src/zt231/CoDruga200.tsx`, eksport `Zt230DrukujeCoDrugaEtykiete`, zestawy `Zestaw.tsx` i `Zestaw200.tsx`, model `model.ts` + `obudowa200.ts`, wersja `'ZT230'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> CoDruga200`; lista filmów serii: `node scripts/zt-seria.mjs` (pisze `src/zt231/Seria.ts`).
**Źródła:** ZT220/ZT230 User Guide (Zebra): ręczna kalibracja czujnika (PAUSE i CANCEL przez 2 sekundy), rodzaj etykiet w sterowniku i w menu ZT230 (MEDIA TYPE), brudny wałek, uszkodzony czujnik etykiet.

## Pomysł na ruch

- film prowadzi kulawy taśmociąg: długi pas etykiet jedzie przez kadr w rytmie „wolno, szarpnięcie”, co druga etykieta jest pusta
- sceny są kolejnymi etykietami na tym samym pasie: kadr dostaje zaokrąglone rogi, odjeżdża w bok, a między scenami przejeżdża podkład i jedna pusta etykieta
- przejścia przed kalibracją kuleją tak samo jak pas; po kalibracji pusta etykieta znika, a ruch jest jeden i równy
- zielone zalanie rośnie z zadrukowanej etykiety, pół sekundy po starcie sceny 9; pas jedzie równo i każda etykieta ma nadruk
- w ostatniej scenie kulawy rytm i pusta etykieta wracają, bo zawodzi czujnik

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZT230 pomija co drugą etykietę albo drukuje na przerwie? | wielka nazwa modelu, z drukarki przez cały kadr jedzie pas: zadrukowana, pusta, zadrukowana, pusta; czerwone zalanie z pustej etykiety, CO DRUGA; pas z góry, „druk na przerwie” |
| 0:05 | Drukarka nie wie, gdzie kończy się etykieta. Trzeba jej to pokazać. | czerwone ramki obejmują po dwie etykiety, „dwie etykiety jako jedna”; każda ramka dzieli się na dwie zielone, „koniec każdej etykiety” |
| 0:09 | Przytrzymaj PAUSE i CANCEL przez dwie sekundy. Zaczyna się kalibracja. | panel: „przytrzymaj PAUSE i CANCEL”, „2 sekundy”; żółte zalanie z diody PAUSE, KALIBRACJA |
| 0:14 | Otwórz głowicę i odklej kilka etykiet. W czujniku ma leżeć sam podkład, a taśma obok. | pokrywa i głowica w górę, „otwórz głowicę”, „odklej kilka etykiet”, „sam podkład w czujniku”, „taśma obok”; ekran prowadzi przez kolejne kroki |
| 0:20 | Zamknij głowicę i naciśnij PAUSE. Drukarka mierzy przerwę. | „zamknij głowicę”, „naciśnij PAUSE”, podkład jedzie przez czujnik, „mierzy przerwę” |
| 0:24 | Potem wsuń etykietę i taśmę z powrotem, zamknij głowicę i znowu naciśnij PAUSE. | „etykieta w czujniku”, „taśma na miejsce”, „zamknij głowicę”, „jeszcze raz PAUSE” |
| 0:29 | Sprawdź też rodzaj etykiet w ustawieniach na ekranie. Mają być etykiety z przerwami, a nie ciągłe. | ekran drukarki: menu, MEDIA TYPE z CONTINUOUS na GAP/NOTCH, „rodzaj etykiet”; dwa pasy obok siebie: „z przerwami” i „ciągłe” |
| 0:34,5 | Wydruk dalej się przesuwa? Wyczyść wałek, bo brudny się ślizga. | pas, na którym nadruk ucieka coraz dalej, „wydruk się przesuwa”; patyczek na wałku, „wyczyść wałek”, „brudny wałek się ślizga” |
| 0:38,5 | Każda etykieta trafia w swoje miejsce? Gotowe. | równy pas z drukarki, zielone zalanie, KAŻDA, GOTOWE |
| 0:42 | Dalej pomija? Czujnik może być uszkodzony. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | kulawy rytm wraca; światło czujnika gaśnie, „czujnik może być uszkodzony”; plansza serwisu |

## Fakty

- pomijanie etykiet nie wywołuje błędu: STATUS świeci na zielono, na ekranie ZT230 nie ma komunikatu
- kalibracja ręczna: PAUSE i CANCEL przez 2 sekundy w gotowości; STATUS i SUPPLIES mrugają raz na żółto, potem miga PAUSE
- pierwszy pomiar na samym podkładzie bez taśmy, drugi na etykiecie z taśmą, każdy zaczyna się od PAUSE
- rodzaj etykiet z przerwami: w sterowniku Labels with gaps, na ekranie ZT230 GAP/NOTCH
- wydruk, który przesuwa się coraz bardziej, to ślizganie się etykiet na brudnym wałku
- kolejność ruchów w kalibracji jest skrócona do tempa lektora
