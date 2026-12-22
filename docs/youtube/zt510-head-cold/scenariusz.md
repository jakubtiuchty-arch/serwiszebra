# Zebra ZT510 „HEAD COLD”: głowica za zimna

**Zlecenie:** seria „jedna usterka = jeden film” na ZT510. Nowy temat, bez odpowiednika w serii ZT411.
**Dlaczego ta usterka:** komunikat wygląda groźnie, a zwykle wystarczy drukować dalej albo przenieść drukarkę w cieplejsze miejsce. Różnicę robi dioda STATUS: miga = zimno, świeci stale = kabel głowicy albo czujnik temperatury.
**Format:** 46 s, 1920×1080, 60 kl./s, kompozycja `zt510-head-cold` (`wideo/src/zt510/Zimno.tsx`, eksport `Zt510HeadCold`, zestaw `wideo/src/zt510/Zestaw.tsx`, model `wideo/src/zt510/model.ts`, wersja `'ZT510'`).
**Lektor:** `lektor.mp3` (gotowy). Muzyka: `muzyka.mp3`, `muzyka.json` bez zmian; oszczędnie do 16 s, pełniej od 16 s = drukarka rusza w cieplejsze miejsce, mocne wejście w 24 s = żółte zalanie i stałe światło STATUS, wejście w 35,5 s = SERWIS. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-podglad.sh zt510/Zimno <katalog>`, potem `zt231-render.sh <paczka> <katalog gotowych> zt510-head-cold zebra-zt510-head-cold` (albo całość: `zt-final.sh <katalog> <gotowe> zt510/Zimno`); podgląd: `SERWIS=<paczka> FILM=zt510-head-cold ./scripts/zt231-arkusz.sh <arkusz.jpg> 30`.
**Źródła:** ZT510 User Guide (Zebra): komunikaty HEAD COLD i THERMISTOR (s. 186), diody (s. 182), temperatura pracy (s. 21).

## Pomysł na ruch

- temperatura jest drogą w poziomie: pokój to skala pomalowana na podłodze i ścianie, z lewej granat (poniżej 0 °C), dalej błękit (0–5 °C), z prawej ciepły krem; 0 °C i 5 °C to dwie białe granice z wielkimi liczbami przy podziałce; gdy robi się chłodniej, scena wjeżdża z lewej, gdy cieplej – z prawej,
- otwarcie: chłód nachodzi od lewej i przykrywa drukarkę, granice przecinają ją jedna po drugiej, druk staje, STATUS zaczyna migać, HEAD COLD za drukarką,
- ślad diody w czasie: obok zbliżenia STATUS biegnie taśma czasu; miganie zostawia kreski, stałe światło ciągłą linię. Ten sam znak wraca trzy razy: miga (początek), kreski przechodzą w zieloną linię (komunikat zniknął), dwa ślady jeden pod drugim: „świeci stale – serwis” i „miga – drukuj dalej”,
- głowica w przekroju z prawego boku: cała granatowa, potem etykiety ruszają, a ciepło rozchodzi się schodkowymi pasami od linii druku; tło robi się ciepłe z prawej,
- drukarka jedzie wzdłuż skali: przez 0 °C, pod otwartymi drzwiami widać taśmę barwiącą, granica 5 °C mija środek drukarki na słowie „pięciu” i STATUS robi się zielony,
- taśma wyjeżdża, drukarka cofa się między granice, a ciepła strefa przesuwa się z 5 °C na 0 °C na słowie „zero”,
- 24 s: żółty zalewa kadr z diody STATUS i zostaje do końca części serwisowej,
- kabel głowicy z góry: białe kreski sygnału płyną do wtyczki, wtyczka się obluzowuje, kreski stają i robią się czerwone,
- ten sam przekrój głowicy co na początku, teraz z czujnikiem temperatury i mocno rozgrzany: „nie dotykaj głowicy”.

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZT510 pokazuje komunikat „HEAD COLD”, a STATUS miga na żółto? | chłód zalewa pokój od lewej, STATUS miga, HEAD COLD; zbliżenie diody i ekranu, ślad „STATUS miga” |
| 0:05,5 | Głowica jest za zimna. Najczęściej w pomieszczeniu jest po prostu za chłodno. | przekrój: cała głowica granatowa; pokój jako skala, drukarka na lewo od 0 °C |
| 0:10 | Drukuj dalej. Głowica nagrzeje się w trakcie pracy, a komunikat zniknie. | etykiety ruszają, ciepło rozchodzi się od linii druku; ekran: HEAD COLD → PRINTER READY, STATUS zielony |
| 0:14,5 | Komunikat zostaje? Przenieś drukarkę w cieplejsze miejsce. Z taśmą barwiącą potrzebuje co najmniej pięciu stopni. | drukarka jedzie wzdłuż skali, drzwi w górę, „taśma barwiąca”, przejazd przez 5 °C |
| 0:20,5 | Bez taśmy, na etykietach termicznych, wystarczy zero stopni. | taśma wyjeżdża, „etykiety termiczne”, drukarka wraca między granice, ciepła strefa sięga 0 °C |
| 0:24 | STATUS świeci na żółto bez migania, a ekran pokazuje „HEAD COLD” albo „THERMISTOR”? | żółte zalanie z diody, dwa ślady do porównania, ekran HEAD COLD / PRINTING HALTED → THERMISTOR / REPLACE PRINTHEAD |
| 0:29,5 | Winny jest kabel głowicy albo jej czujnik temperatury. Nie dotykaj głowicy, może być bardzo gorąca. | głowica z góry, obluzowana wtyczka kabla; przekrój z czujnikiem, potem rozgrzany do czerwieni |
| 0:35,5 | To naprawa w serwisie. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | SERWIS, plansza końcowa |

## Fakty

- HEAD COLD / PRINTING HALTED, STATUS miga na żółto: głowica zbliża się do dolnej granicy temperatury pracy; „Continue printing while the printhead reaches the correct operating temperature. If the error remains, the environment may be too cold for proper printing. Relocate the printer to a warmer area” (s. 186),
- ten sam komunikat przy migającej diodzie może dać też kabel głowicy albo czujnik temperatury (s. 186); film podaje najpierw najczęstszą i najprostszą drogę,
- STATUS świeci stale na żółto, ekran HEAD COLD / PRINTING HALTED albo THERMISTOR / REPLACE PRINTHEAD (jeden z nich albo na zmianę): źle podłączony kabel głowicy lub uszkodzony termistor, w obu przypadkach serwis (s. 186),
- ostrzeżenie: przy źle podłączonym kablu głowica może być na tyle gorąca, że spowoduje ciężkie oparzenia (s. 186),
- temperatura pracy: druk z taśmą 5–40 °C, bez taśmy 0–40 °C (s. 21),
- sama migająca żółta dioda STATUS może też znaczyć przegrzany zasilacz albo płytę główną (s. 182), dlatego w filmie dioda zawsze jest pokazana razem z ekranem HEAD COLD,
- schematyczne: pasy ciepła w przekroju głowicy, miejsce czujnika temperatury (instrukcja go nie rysuje), przebieg kabla głowicy, położenie drukarki na skali.

## Tytuł i tagi

`tytul.txt`, `opis-youtube.txt` – przygotowuje koordynator. Napisy: `napisy-pl.srt`.
