# Zebra ZT610 „Head Under Temp”: głowica za zimna

**Zlecenie:** seria „jedna usterka = jeden film” na ZT610 i ZT620; motyw z filmu `zt510-head-cold`, nowa scena z dwoma komunikatami na zmianę.
**Dlaczego ta usterka:** komunikat wygląda groźnie, a zwykle wystarczy drukować dalej albo przenieść drukarkę w cieplejsze miejsce; dopiero dwa komunikaty na zmianę oznaczają serwis.
**Format:** 48,0 s, 1920×1080, 60 kl./s, kompozycja `zt610-head-under-temp` (`wideo/src/zt610/Zimno.tsx`, eksport `Zt610HeadUnderTemp`, wspólna choreografia dla ZT610 i ZT620; zestaw `wideo/src/zt610/Zestaw.tsx`, model `wideo/src/zt610/model.ts`).
**Lektor:** `lektor.mp3` (gotowy). Muzyka: `muzyka.mp3`, `muzyka.json` bez zmian; oszczędnie i coraz ciszej do 11,0 s; ciepłe wejście w 11,0 s = etykiety ruszają i głowica się nagrzewa; najcieplej od 15,5 s = droga do cieplejszego miejsca; wejście w 22,0 s = bez taśmy; mocne wejście w 26,0 s = żółte zalanie i dwa komunikaty na zmianę; wejście w 37,5 s = SERWIS. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-podglad.sh zt610/Zimno <katalog>`, potem `zt231-render.sh <paczka> <katalog gotowych> zt610-head-under-temp zebra-zt610-head-under-temp` (albo całość: `zt-final.sh <katalog> <gotowe> zt610/Zimno`).
**Źródła:** docs.zebra.com, „ZT610/ZT620 Industrial Printer with Color Touch Display User Guide”: Alerts and Error Messages, Indicator Lights, temperatura pracy.

## Pomysł na ruch

- temperatura jest drogą w poziomie: pokój to skala pomalowana na podłodze i ścianie, z lewej granat (poniżej 0 °C), dalej błękit (0–5 °C), z prawej ciepły krem; 0 °C i 5 °C to dwie granice z wielkimi liczbami przy podziałce; gdy robi się chłodniej, scena wjeżdża z lewej, gdy cieplej – z prawej,
- otwarcie: chłód nachodzi od lewej i przykrywa drukarkę, granice przecinają ją jedna po drugiej, druk staje, STATUS zaczyna migać, HEAD UNDER TEMP nad drukarką,
- ślad diody w czasie: obok zbliżenia STATUS biegnie taśma czasu, miganie zostawia kreski; gdy komunikat znika, kreski przechodzą w zieloną linię,
- głowica w przekroju z prawego boku: cała granatowa, potem etykiety ruszają, a ciepło rozchodzi się schodkowymi pasami od linii druku; tło robi się ciepłe z prawej,
- drukarka jedzie wzdłuż skali: pod otwartymi drzwiami widać taśmę barwiącą, granica 5 °C mija środek drukarki na słowie „pięciu” i STATUS robi się zielony,
- taśma wyjeżdża, drukarka cofa się między granice, a ciepła strefa przesuwa się z 5 °C na 0 °C na słowie „zero”,
- 26,0 s: żółty zalewa kadr z ekranu; ekran przeskakuje między Head Under Temp a Head Thermistor Fault razem ze słowami lektora, a każdy komunikat zapisuje się na swojej ścieżce, więc klocki układają się naprzemiennie; pod ścieżkami miga STATUS,
- kabel głowicy z góry: białe kreski sygnału płyną do wtyczki, wtyczka się obluzowuje, kreski stają i robią się czerwone,
- ten sam przekrój głowicy co na początku, teraz z czujnikiem temperatury i mocno rozgrzany: „nie dotykaj głowicy”.

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00,0 | Czy twoja Zebra ZT610 pokazuje komunikat „Head Under Temp”, a STATUS miga na żółto? | chłód zalewa pokój od lewej, STATUS miga, HEAD UNDER TEMP; zbliżenie diody i ekranu, ślad „STATUS miga” |
| 0:06,5 | Głowica jest za zimna. Najczęściej w pomieszczeniu jest po prostu za chłodno. | przekrój: cała głowica granatowa, „głowica za zimna”; pokój jako skala, drukarka na lewo od 0 °C, „w pomieszczeniu za chłodno” |
| 0:11,0 | Drukuj dalej. Głowica nagrzeje się w trakcie pracy, a komunikat zniknie. | etykiety ruszają, „drukuj dalej”, ciepło rozchodzi się od linii druku, „głowica się nagrzewa”; ekran wraca do Idle, STATUS zielony |
| 0:15,5 | Komunikat zostaje? Przenieś drukarkę w cieplejsze miejsce. Z taśmą barwiącą potrzebuje co najmniej pięciu stopni. | „komunikat zostaje”; drukarka jedzie wzdłuż skali, „cieplejsze miejsce”, drzwi w górę, „taśma barwiąca”, przejazd przez 5 °C („z taśmą”) |
| 0:22,0 | Bez taśmy, na etykietach termicznych, wystarczy zero stopni. | taśma wyjeżdża, „etykiety termiczne”, drukarka wraca między granice, ciepła strefa sięga 0 °C („bez taśmy”) |
| 0:26,0 | Ekran pokazuje na zmianę „Head Under Temp” i „Head Thermistor Fault”? | żółte zalanie z ekranu, dwa komunikaty na zmianę i dwie ścieżki jedna pod drugą, STATUS miga |
| 0:31,5 | Winny jest kabel głowicy albo jej czujnik temperatury. Nie dotykaj głowicy, może być bardzo gorąca. | głowica z góry, obluzowana wtyczka, „kabel głowicy”; przekrój z czujnikiem, „czujnik temperatury”; potem rozgrzany do czerwieni, „nie dotykaj głowicy”, „może być bardzo gorąca” |
| 0:37,5 | To naprawa w serwisie. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | SERWIS, plansza końcowa |

## Fakty

- ekran: Head Under Temp / „Printhead is too cold. All printing is halted.”; STATUS miga na żółto,
- drukuj dalej, aż głowica osiągnie właściwą temperaturę; jeśli komunikat nie znika, przenieś drukarkę w cieplejsze miejsce,
- Head Under Temp i Head Thermistor Fault na zmianę: źle podłączony kabel głowicy albo uszkodzony czujnik temperatury, w obu przypadkach serwis,
- przy źle podłączonym kablu głowica może być na tyle gorąca, że spowoduje ciężkie oparzenia,
- temperatura pracy: z taśmą 5–40 °C, bez taśmy 0–40 °C,
- ekran Head Thermistor Fault pokazuje sam tytuł: pozostałych wierszy tego ekranu nie mamy potwierdzonych; w filmie STATUS miga także przy dwóch komunikatach na zmianę (do sprawdzenia w instrukcji),
- schematyczne: pasy ciepła w przekroju głowicy, miejsce czujnika temperatury, przebieg kabla głowicy, położenie drukarki na skali.

## Tytuł i tagi

`tytul.txt`, `opis-youtube.txt` – przygotowuje koordynator. Napisy: `napisy-pl.srt`.
