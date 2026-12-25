# Zebra ZT230: świeci na żółto i staje w połowie etykiety

**Zlecenie:** seria „jedna usterka = jeden film” na ZT220 i ZT230.
**Dlaczego ta usterka:** drukarka sama przerywa druk, żeby chronić głowicę; wygląda to na awarię, a zwykle wystarczy przewiew, niższa prędkość i niższe zaczernienie.
**Format:** 54,5 s, 1920×1080, 60 kl./s, kompozycja `zt230-przegrzana-glowica` (`wideo/src/zt231/Goraca200.tsx`, eksport `Zt230PrzegrzanaGlowica`, zestawy `Zestaw.tsx` i `Zestaw200.tsx`, model `model.ts` + `obudowa200.ts`, wersja `'ZT230'`).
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
| 0:00 | Czy twoja Zebra ZT230 stanęła w połowie pracy i świeci na żółto? | żółty poziom rośnie za otwartą drukarką jak w słupku termometru; na „stanęła” dochodzi do głowicy, druk staje w połowie etykiety; na „żółto” kolor wypełnia cały kadr |
| 0:05 | Na ekranie jest komunikat „Print Head Overtemp”. Głowica jest za gorąca, więc drukarka zrobiła przerwę. | zbliżenie ekranu z komunikatem PRINT HEAD OVERTEMP / PRINTING HALTED i żółtej diody STATUS; odjazd, ZA GORĄCA, „druk stanął w połowie etykiety” |
| 0:11,5 | Poczekaj i nie dotykaj głowicy, bo może poparzyć. Gdy ostygnie, drukarka sama ruszy dalej. | głowica od spodu, żółty pasek; „nie dotykaj głowicy”, „może poparzyć”; poziom opada, „głowica stygnie”, „druk ruszy sam”, etykieta rusza dalej |
| 0:17 | Dzieje się to często? Zostaw wolne miejsce z każdej strony i nie podkładaj pod drukarkę nic miękkiego. | ściany dosunięte z boków: poziom rośnie; ściany odjeżdżają, strzałki, „wolne miejsce z każdej strony”; miękka podkładka wyjeżdża spod drukarki, „nic miękkiego pod spodem” |
| 0:23 | W pomieszczeniu może być najwyżej czterdzieści stopni. | skala temperatury i wielka liczba rosnąca do 40 °C, poziom staje na tej kresce, „najwyżej tyle w pomieszczeniu” |
| 0:26,5 | Potem zwolnij druk. Naciśnij lewy przycisk pod ekranem i wejdź w ustawienia. Zmniejsz prędkość druku. | kadr podzielony: drukarka i panel; lewy przycisk pod ekranem, ustawienia, PRINT SPEED z 6.0 na 3.0, poziom spada z każdym krokiem |
| 0:33 | Zmniejsz też zaczernienie. Ustaw najniższe, przy którym druk jest wyraźny. | menu DARKNESS z 20.0 na 12.0; „za blady” i powrót do „najniższe z wyraźnym drukiem”; poziom spada dalej |
| 0:37,5 | STATUS znowu jest zielony? Drukuj dalej. | dioda zielona, zielone zalanie z diody, GOTOWE, druk etykiet |
| 0:40,5 | Głowica jest chłodna, a komunikat wraca? Nie działa jej czujnik temperatury albo kabel. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | zieleń opada, „głowica jest chłodna”, na ekranie wraca PRINT HEAD OVERTEMP, „komunikat wraca”; głowica w zbliżeniu: „czujnik temperatury w głowicy”, „kabel głowicy”; plansza serwisu |

## Fakty

- STATUS świeci na żółto bez przerwy: głowica przegrzana (ZT220 nie ma ekranu, ZT230 pokazuje PRINT HEAD OVERTEMP / PRINTING HALTED)
- druk rusza sam, gdy głowica ostygnie
- instrukcja: rozważyć inne miejsce drukarki albo mniejszą prędkość druku
- temperatura pracy do 40 °C
- ZT220: prędkość i zaczernienie w sterowniku; ZT230: menu ustawień, PRINT SPEED i DARKNESS
- ten sam sygnał przy chłodnej głowicy: czujnik temperatury albo kabel głowicy, naprawa w serwisie
- wartości 4.0/3.0 i 19/15 (ZT220) oraz 6.0/3.0 i 20.0/12.0 (ZT230) są przykładem, nie zaleceniem
