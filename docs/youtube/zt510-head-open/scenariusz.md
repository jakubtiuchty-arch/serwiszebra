# Zebra ZT510 „HEAD OPEN”, chociaż głowica jest zamknięta

**Zlecenie:** seria „jedna usterka = jeden film” na ZT510.
**Dlaczego ta usterka:** drukarka nie rusza, gdy głowica nie jest domknięta albo gdy nie działa czujnik jej zamknięcia. Pierwsze naprawia się samemu (dźwignia do końca łuku), drugie wymaga serwisu.
**Format:** 44,5 s, 1920×1080, 60 kl./s, kompozycja `zt510-head-open` (`wideo/src/zt510/Otwarta.tsx`, eksport `Zt510HeadOpen`, zestaw `wideo/src/zt510/Zestaw.tsx`, model `wideo/src/zt510/model.ts`, wersja `'ZT510'`).
**Lektor:** `lektor.mp3` (gotowy). Muzyka: `muzyka.mp3`, `muzyka.json` bez zmian; równy ton do 26,5 s, mocne wejście w 26,5 s = zielone zalanie z diody STATUS. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-podglad.sh zt510/Otwarta <katalog>`, potem `zt231-render.sh <paczka> <katalog gotowych> zt510-head-open zebra-zt510-head-open` (albo całość: `zt-final.sh <katalog> <gotowe> zt510/Otwarta`); podgląd: `SERWIS=<paczka> FILM=zt510-head-open ./scripts/zt231-arkusz.sh <arkusz.jpg> 30`. Lista filmów serii: `ZT_KAT=zt510 node scripts/zt-seria.mjs` (pisze `src/zt510/Seria.ts`).
**Źródła:** ZT510 User Guide (Zebra): komunikat HEAD OPEN / CLOSE HEAD i diody (s. 183), dźwignia i ostrzeżenie o gorącej głowicy (s. 48, 74), PAUSE stale żółty = drukarka zatrzymana (s. 181), dźwignia na końcu pręta docisków (s. 140).

## Pomysł na ruch

- motyw: szczelina i łuk. Głowica obraca się na osi z tyłu, więc widziana z prawej otwiera się jak szczęka: szczelina między głowicą a wałkiem jest klinem (czerwony trójkąt w przekroju),
- tak samo pęka kadr: zawias stoi za prawym brzegiem, połowy obrazu rozchodzą się z lewej; każda następna scena wchodzi przez ten klin, a czerwień i żółć rozwijają się z niego jak wachlarz,
- łuk drogi dźwigni rysuje się na wierzchu: biały tor, kolorowy odcinek już przebyty, strzałka przy uchwycie i kropka na końcu,
- przy zamykaniu dźwignia dochodzi prawie do końca i staje, a w szczelinie dalej zostaje cienki czerwony klin; znika dopiero z ostatnim odcinkiem łuku (ZABLOKOWANA, łuk zielenieje, kadr drga),
- wejście muzyki w 26,5 s: panel, komunikat znika, dioda STATUS zalewa kadr zielenią; PAUSE dalej świeci na żółto, dopóki nie zostanie naciśnięta,
- błąd wraca: kadr znowu się rozchyla; głowica jest zamknięta, a na karcie obok schemat czujnika, którego sygnał nie dochodzi do ekranu,
- drukarka rozłożona na części składa się i rozchyla na planszę serwisu,
- zmiany stanu (przekrój bez płyty mechanizmu, zamknięte drzwi) tylko pod pełnym przejściem; drzwi, dźwignia, głowica i pogięta etykieta jadą.

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZT510 pokazuje komunikat „HEAD OPEN”, chociaż głowica jest zamknięta? | przekrój z prawej: czerwony klin pod głowicą, dźwignia po łuku w dół, głowica siada; drzwi opadają, kadr pęka na czerwono, słowo HEAD OPEN; w klinie zbliżenie z podpisami „dźwignia w dole” i „głowica zamknięta” |
| 0:06 | Ten komunikat znaczy: głowica jest otwarta. STATUS świeci na czerwono, PAUSE na żółto. | ekran LCD rozcięty między wierszami HEAD OPEN i CLOSE HEAD; przekrój: głowica się unosi, klin rośnie; panel z podpisami STATUS i PAUSE |
| 0:12 | Podnieś pokrywę i obróć dźwignię do góry. Uważaj, głowica może być gorąca. | drzwi w górę, dźwignia po żółtym łuku w górę, głowica się unosi; żółte zalanie |
| 0:17 | Sprawdź, czy nic pod nią nie leży. Wyjmij pogięte etykiety i wygładź taśmę. | pod głowicą pogięta etykieta, wyjeżdża do przodu; zmarszczki na taśmie znikają od góry w dół |
| 0:22 | Teraz obróć dźwignię w dół, do samego końca. Ma zablokować głowicę. | przekrój: czerwony łuk i klin, chwila oporu, ostatni odcinek, ZABLOKOWANA |
| 0:26,5 | Komunikat zniknął? Naciśnij PAUSE i drukuj dalej. | zielone zalanie z diody STATUS, PRINTER READY, naciśnięty PAUSE, dioda PAUSE gaśnie, DRUKUJE |
| 0:30 | Komunikat nie znika? Nie działa czujnik zamknięcia głowicy. | HEAD OPEN / CLOSE HEAD na czerwono; głowica zamknięta, karta „schemat”: czujnik przekreślony, sygnał urywa się w drodze do ekranu |
| 0:34 | Czujnik wymienisz w serwisie. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | drukarka rozłożona na części składa się, plansza końcowa |

## Fakty

- ekran HEAD OPEN / CLOSE HEAD, STATUS stale czerwony, PAUSE stale żółty; przyczyny: głowica niedomknięta albo niedziałający czujnik otwarcia głowicy, wtedy „Call a service technician to replace the sensor” (s. 183),
- stały żółty PAUSE = drukarka zatrzymana (s. 181); dlatego po zamknięciu głowicy film pokazuje jeszcze naciśnięcie PAUSE,
- dźwignia otwiera głowicę ruchem w górę; głowica bywa gorąca (s. 48, 74),
- wyglądu i miejsca czujnika instrukcja nie rysuje: w filmie jest tylko schemat (skrzynka z falami i linia do wyświetlacza),
- pogięta etykieta i zmarszczki na taśmie są przykładem tego, co nie pozwala domknąć głowicy; tekst lektora, nie cytat z instrukcji.

## Tytuł i tagi

`tytul.txt`, `opis-youtube.txt` – przygotowuje koordynator. Napisy: `napisy-pl.srt`.
