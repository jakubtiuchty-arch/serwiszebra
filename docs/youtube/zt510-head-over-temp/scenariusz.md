# Zebra ZT510 „PRINT HEAD OVERTEMP”: głowica za gorąca

**Zlecenie:** seria „jedna usterka = jeden film” na ZT510 (motyw z filmu `zt411-head-over-temp`, przeniesiony na budowę ZT510 i nowy tekst lektora).
**Dlaczego ta usterka:** drukarka staje w połowie pracy, STATUS świeci na żółto; głowica przegrzewa się, gdy drukarka nie ma dopływu powietrza, w pomieszczeniu jest za gorąco albo druk jest za szybki i za ciemny.
**Format:** 53,5 s, 1920×1080, 60 kl./s, kompozycja `zt510-head-over-temp` (`wideo/src/zt510/Goraco.tsx`, eksport `Zt510HeadOverTemp`, zestaw `wideo/src/zt510/Zestaw.tsx`, model `wideo/src/zt510/model.ts`, wersja `'ZT510'`).
**Lektor:** `lektor.mp3` (gotowy). Muzyka: `muzyka.mp3`, `muzyka.json` bez zmian; wejście w 11,5 s, mocne wejście w 38,5 s = STATUS na zielono i zielone zalanie, cisza 41,5–43,6 s = druk staje i komunikat wraca, wejście w 43,65 s = głowica jest chłodna. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-podglad.sh zt510/Goraco <katalog>`, potem `zt231-render.sh <paczka> <katalog gotowych> zt510-head-over-temp zebra-zt510-head-over-temp` (albo całość: `zt-final.sh <katalog> <gotowe> zt510/Goraco`); podgląd: `SERWIS=<paczka> FILM=zt510-head-over-temp ./scripts/zt231-arkusz.sh <arkusz.jpg> 30`.
**Źródła:** ZT510 User Guide (Zebra): komunikaty (s. 186), diody (s. 182), miejsce na drukarkę i temperatura pracy (s. 21), DARKNESS i PRINT SPEED (s. 94), zużycie głowicy (s. 155).

## Pomysł na ruch

- kadr jest termometrem: tło to poziome warstwy ciepła od błękitu po pomarańcz, podnoszą się, gdy robi się gorąco, i opadają, gdy drukarka stygnie; gdy robi się goręcej, nowa scena wjeżdża od dołu, gdy chłodniej – od góry,
- otwarcie: etykiety lecą szybko, warstwy rosną; na słowie „stanęła” druk naprawdę staje, STATUS robi się żółty, a żółty dochodzi do góry kadru,
- długi komunikat z ekranu wchodzi wielkimi literami w dwóch chwilach, razem ze słowami lektora: PRINT HEAD, potem OVERTEMP, na pomarańczowym zalaniu z ekranu LCD,
- głowica od spodu: brązowy pasek grzejny żarzy się tymi samymi warstwami i stygnie razem z tłem,
- drukarka rusza sama; komunikat wraca, na podłodze rysuje się przerywany obrys tuż przy drukarce, potem rozsuwa się strzałkami na wszystkie strony, a ciepło opada,
- „nic miękkiego pod spodem” jako schemat 2D: powietrze płynie pod drukarką, wsuwa się miękka podkładka, strzałki stają, czerwona kreska przekreśla układ,
- 40 stopni: tło staje się termometrem z podziałką, poziom i liczba jadą do 40 °C,
- menu: plansze ekranu LCD (HOME MENU › SETTINGS, PRINT SPEED 6.0 → 3.0, DARKNESS 20.0 → 12.0, za blado, więc 14.0); obok jedzie wstęga etykiet, która zwalnia i jaśnieje,
- 38,5 s: STATUS zielony, zielony zalewa kadr z diody, za drukarką GOTOWE; w ciszy druk staje, kamera wraca do ekranu, komunikat pojawia się znowu,
- na koniec ta sama głowica od spodu, tym razem zimna.

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZT510 stanęła w połowie pracy, a STATUS świeci na żółto? | szybki druk z bliska, odjazd; w 2,2 s etykiety stają, warstwy rosną do żółtego; „STATUS na żółto” |
| 0:05 | Na ekranie jest komunikat „PRINT HEAD OVERTEMP”. Głowica jest za gorąca, więc druk stanął. | ekran LCD z bliska, pomarańczowe zalanie, PRINT HEAD i OVERTEMP; głowica od spodu, pasek się żarzy, „za gorąca”, „druk stanął” |
| 0:11,5 | Poczekaj i nie dotykaj głowicy, bo może poparzyć. Gdy ostygnie, drukarka sama ruszy dalej. | pasek i warstwy stygną; „nie dotykaj głowicy”, „może poparzyć”; STATUS zielony i druk rusza sam |
| 0:17,5 | Komunikat wraca? Daj drukarce powietrze. Zostaw wolne miejsce dookoła i nie podkładaj pod nią nic miękkiego. | ciepło rośnie, obrys na podłodze rozsuwa się na boki; schemat z podkładką |
| 0:24,5 | W pomieszczeniu może być najwyżej czterdzieści stopni. | termometr do 40 °C |
| 0:28 | Potem zwolnij druk. W SETTINGS wybierz PRINT SPEED i ustaw mniejszą liczbę. | etykiety zwalniają; plansze SETTINGS, PRINT SPEED 6.0 → 3.0 |
| 0:33,5 | Sprawdź też DARKNESS. Ustaw najniższe, przy którym druk jest wyraźny. | DARKNESS 20.0 → 12.0 (za blado) → 14.0 |
| 0:38,5 | STATUS znowu jest zielony? Drukuj dalej. | dioda na zielono, zielone zalanie, GOTOWE, druk |
| 0:42 | Komunikat wraca, chociaż głowica jest chłodna? Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | w ciszy na ekranie znowu PRINT HEAD OVERTEMP, żółte zalanie z diody; zimna głowica; plansza końcowa |

## Fakty

- ekran: PRINT HEAD OVERTEMP / PRINTING HALTED, STATUS świeci stale na żółto (s. 182, 186),
- „Allow the printer to cool. Printing automatically resumes when the printhead elements cool to an acceptable operating temperature. If this error persists, consider changing where the printer is located or using a slower print speed” (s. 186),
- ostrzeżenie: głowica może być gorąca i spowodować ciężkie oparzenia (s. 182),
- wolne miejsce ze wszystkich stron; nic miękkiego za drukarką ani pod nią, bo ogranicza przepływ powietrza i może przegrzać drukarkę (s. 21),
- temperatura pracy: z taśmą 5–40 °C, bez taśmy 0–40 °C (s. 21),
- PRINT SPEED i DARKNESS są w SETTINGS; PRINT SPEED 2–12 cali/s (203 dpi) albo 2–10 (300 dpi), DARKNESS 0.0–30.0, najniższe, które daje dobry druk (s. 94),
- wartości na planszach (6.0 → 3.0, 20.0 → 14.0) są przykładowe, zapis jak na rysunkach ekranu (s. 94); odległość obrysu na podłodze jest umowna (instrukcja nie podaje centymetrów).

## Tytuł i tagi

`tytul.txt`, `opis-youtube.txt` – przygotowuje koordynator. Napisy: `napisy-pl.srt`.
