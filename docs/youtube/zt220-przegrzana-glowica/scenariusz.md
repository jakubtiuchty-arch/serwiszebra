# Zebra ZT220: świeci na żółto i staje w połowie etykiety

**Zlecenie:** seria „jedna usterka = jeden film” na ZT220 i ZT230.
**Dlaczego ta usterka:** drukarka sama przerywa druk, żeby chronić głowicę; wygląda to na awarię, a zwykle wystarczy przewiew, niższa prędkość i niższe zaczernienie.
**Format:** 51,5 s, 1920×1080, 60 kl./s, kompozycja `zt220-przegrzana-glowica` (`wideo/src/zt231/Goraca200.tsx`, eksport `Zt220PrzegrzanaGlowica`, zestawy `Zestaw.tsx` i `Zestaw200.tsx`, model `model.ts` + `obudowa200.ts`, wersja `'ZT220'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> Goraca200`; lista filmów serii: `node scripts/zt-seria.mjs` (pisze `src/zt231/Seria.ts`).
**Źródła:** ZT220/ZT230 User Guide (Zebra): znaczenie diody STATUS, komunikat PRINT HEAD OVERTEMP, warunki pracy, ustawienia prędkości i zaczernienia.

## Pomysł na ruch

- film prowadzi jeden poziom: żółta powierzchnia za drukarką podnosi się jak w słupku termometru i opada razem z temperaturą głowicy
- poziom dochodzi do głowicy dokładnie wtedy, gdy druk staje w połowie etykiety; dopiero potem kolor wypełnia cały kadr
- przejścia między ujęciami to ta sama powierzchnia: w górę, gdy robi się gorąco, w dół, gdy stygnie
- ten sam poziom pokazuje 40 °C w pomieszczeniu, a potem schodzi o stopień z każdym zmniejszeniem prędkości i zaczernienia
- zielone zalanie z diody i GOTOWE pół sekundy po starcie sceny 8

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZT220 stanęła w połowie pracy i świeci na żółto? | żółty poziom rośnie za otwartą drukarką jak w słupku termometru; na „stanęła” dochodzi do głowicy, druk staje w połowie etykiety; na „żółto” kolor wypełnia cały kadr |
| 0:05 | Żółty STATUS znaczy: głowica jest za gorąca. Drukarka zrobiła przerwę. | zbliżenie diody STATUS, która świeci na żółto bez przerwy; odjazd, ZA GORĄCA, „druk stanął w połowie etykiety” |
| 0:10 | Poczekaj i nie dotykaj głowicy, bo może poparzyć. Gdy ostygnie, drukarka sama ruszy dalej. | głowica od spodu, żółty pasek; „nie dotykaj głowicy”, „może poparzyć”; poziom opada, „głowica stygnie”, „druk ruszy sam”, etykieta rusza dalej |
| 0:15,5 | Dzieje się to często? Zostaw wolne miejsce z każdej strony i nie podkładaj pod drukarkę nic miękkiego. | ściany dosunięte z boków: poziom rośnie; ściany odjeżdżają, strzałki, „wolne miejsce z każdej strony”; miękka podkładka wyjeżdża spod drukarki, „nic miękkiego pod spodem” |
| 0:21,5 | W pomieszczeniu może być najwyżej czterdzieści stopni. | skala temperatury i wielka liczba rosnąca do 40 °C, poziom staje na tej kresce, „najwyżej tyle w pomieszczeniu” |
| 0:25 | Potem zwolnij druk. W sterowniku na komputerze zmniejsz prędkość. | kadr podzielony: drukarka i prawdziwe okno sterownika; prędkość 4.0 zmienia się na 3.0, poziom spada o stopień |
| 0:29,5 | Zmniejsz też zaczernienie. Ustaw najniższe, przy którym druk jest wyraźny. | to samo okno, pole zaczernienia: 19 schodzi do 15; „za blady” i powrót do „najniższe z wyraźnym drukiem”; poziom spada dalej |
| 0:34 | STATUS znowu jest zielony? Drukuj dalej. | dioda zielona, zielone zalanie z diody, GOTOWE, druk etykiet |
| 0:37 | Głowica jest chłodna, a żółta dioda dalej świeci? Nie działa jej czujnik temperatury albo kabel. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | zieleń opada, „głowica jest chłodna”, dioda dalej żółta; głowica w zbliżeniu: „czujnik temperatury w głowicy”, „kabel głowicy”; plansza serwisu |

## Fakty

- STATUS świeci na żółto bez przerwy: głowica przegrzana (ZT220 nie ma ekranu, ZT230 pokazuje PRINT HEAD OVERTEMP / PRINTING HALTED)
- druk rusza sam, gdy głowica ostygnie
- instrukcja: rozważyć inne miejsce drukarki albo mniejszą prędkość druku
- temperatura pracy do 40 °C
- ZT220: prędkość i zaczernienie w sterowniku; ZT230: menu ustawień, PRINT SPEED i DARKNESS
- ten sam sygnał przy chłodnej głowicy: czujnik temperatury albo kabel głowicy, naprawa w serwisie
- wartości 4.0/3.0 i 19/15 (ZT220) oraz 6.0/3.0 i 20.0/12.0 (ZT230) są przykładem, nie zaleceniem
