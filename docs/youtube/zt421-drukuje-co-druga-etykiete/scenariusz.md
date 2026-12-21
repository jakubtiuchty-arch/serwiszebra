# Zebra ZT421 drukuje co drugą etykietę albo drukuje na przerwie

**Zlecenie:** Jakub, 20.12.2026 – seria „jedna usterka = jeden film” na ZT411 i ZT421 (port filmu `zt231-drukuje-co-druga-etykiete`).
**Dlaczego ta usterka:** drukarka pomija etykiety albo drukuje na przerwie; przyczyną jest najczęściej zły typ etykiet albo brak kalibracji czujnika, rzadziej brudny wałek lub etykiety z nietypową przerwą. Awaria czujnika to dopiero ostatnia możliwość.
**Format:** 57 s, 1920×1080, 60 kl./s, kompozycja `zt421-drukuje-co-druga-etykiete` (`wideo/src/zt411/CoDruga.tsx`, eksport `Zt421DrukujeCoDrugaEtykiete`, wspólny zestaw `wideo/src/zt411/Zestaw.tsx`, model `wideo/src/zt411/model.ts` w wersji `'ZT421'`). Ta sama choreografia co ZT411 (`zt411-drukuje-co-druga-etykiete`); ZT421 ma komorę szerszą o 6,7 cm i etykiety 10,6 cm; kadry ogólne odsuwają się o 12%.
**Lektor:** `lektor.mp3` (gotowy). Muzyka: utwór `codruga` (120 BPM), cięcia w `muzyka.json` (`[[0.0, 0], [5.5, 6], [9.5, 10], [17.0, 18], [22.5, 46], [28.5, 20], [33.5, 24], [37.5, 28], [42.5, 48]]`, cisza [[3.38, 3.64]]), montaż `wideo/scripts/zt-dzwiek.py <katalog utworów> zt421-drukuje-co-druga-etykiete`. Dołek utworu (48–50 s źródła) wypada dwa razy: pod „sam podkład, bez etykiety” (czujnik mierzy przerwę) i tuż przed „Gotowe”; krótka cisza w 0:03 to chwila, w której gaśnie słowo DRUGA. Ostatni odcinek kończy się naturalnym końcem utworu. Efekty: `../zt231-*/efekty/`, `../zt-efekty/`, `../zt111-dioda/efekty/`, `../opaski-efekty/`.
**Render:** `wideo/scripts/zt-podglad.sh zt411/CoDruga <katalog>`, potem `zt231-render.sh <paczka> <katalog gotowych> zt421-drukuje-co-druga-etykiete zebra-zt421-drukuje-co-druga-etykiete` (albo całość: `zt-final.sh <katalog> <gotowe> zt411/CoDruga`); podgląd: `SERWIS=<paczka> FILM=zt421-drukuje-co-druga-etykiete ./scripts/zt231-arkusz.sh <arkusz.jpg> 30`.
**Źródła:** ZT411/ZT421 User Guide (Zebra): Print › Print Quality › Label Type (Continuous, Gap/Notch, Mark), Print › Sensors › Manual Calibration, Calibrating the Ribbon and Media Sensors, Printing Issues (misregistration/skips labels, dirty platen roller), Media Specifications (przerwa 2–4 mm).

## Pomysł na ruch: co drugi znika

- co druga etykieta wychodzi pusta, a w kadrze gaśnie co drugi element: słowo „DRUGA” w „CO DRUGA” znika i wraca zawsze w całości (razem z nim na chwilę milknie muzyka),
- sceny zmieniają się w ośmiu pionowych pasach: najpierw nieparzyste z góry, potem parzyste z dołu,
- drukarka bez obudowy, głowica z belką odjeżdżają w górę: czerwona kreska błądzi po pasie etykiet, bo drukarka nie wie, gdzie kończy się etykieta; potem zielone kreski trafiają w przerwy, najpierw w co drugą, potem w pozostałe,
- lot przez ekrany: Menu › Print › Print Quality › Label Type, w środku pas etykiet z podświetlanymi przerwami, potem wybór Gap/Notch i Sensors › Manual Calibration › Start Calibration z talią kart kroków,
- otwarta drukarka przy czujniku: najpierw w czujniku leży sam podkład (przerywany obrys pokazuje, gdzie zwykle leży etykieta), potem wraca etykieta; wykres pokazuje, co widzi drukarka: przerwa albo etykieta; zielona kreska staje na przerwie tuż za czujnikiem,
- wydruk przesuwa się z etykiety na etykietę (żółte tło), patyczek czyści brudny wałek,
- przerwa między etykietami rośnie do wymiaru „2–4 mm”,
- po kalibracji nic już nie znika: każda etykieta jest zadrukowana, „GOTOWE” na zielonym,
- w ostatniej radzie czujnik gaśnie co drugi raz, aż gaśnie na dobre (mechanizm bez obudowy na żółtym tle).

## Sceny

| Czas | Lektor |
|---|---|
| 0:00 | Czy twoja Zebra ZT421 pomija co drugą etykietę albo drukuje na przerwie? |
| 0:05,5 | Drukarka nie wie, gdzie kończy się etykieta. Trzeba jej to pokazać. |
| 0:09,5 | Wejdź w Menu, Print, Print Quality. Label Type ma pasować do etykiet. Te z przerwami to Gap/Notch. |
| 0:17 | Teraz w Sensors wybierz Manual Calibration i Start Calibration. Ekran poprowadzi cię krok po kroku. |
| 0:22,5 | Najważniejsza chwila: w czujniku leży sam podkład, bez etykiety. Drukarka mierzy przerwę. |
| 0:28,5 | Potem wraca etykieta. Od teraz drukarka widzi różnicę i wie, gdzie zacząć. |
| 0:33,5 | Wydruk dalej się przesuwa? Wyczyść wałek, bo brudny się ślizga. |
| 0:37,5 | Sprawdź też etykiety. Przerwa między nimi musi mieć od dwóch do czterech milimetrów. |
| 0:42,5 | Każda etykieta trafia w swoje miejsce? Gotowe. |
| 0:45,5 | Dalej pomija? Czujnik może być uszkodzony. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. |

## Fakty (ZT411/ZT421 User Guide)

- Label Type jest w Menu › Print › Print Quality; wartości Continuous, Gap/Notch, Mark; etykiety z przerwami to Gap/Notch,
- Menu › Print › Sensors › Manual Calibration › Start Calibration; ekran prowadzi krok po kroku (Next), w trakcie każe zdjąć etykiety z podkładu i położyć sam podkład pod czujnikiem,
- „Misregistration/skips labels – the printer is not calibrated” → kalibracja; „Loss of printing registration… – the platen roller is dirty” → czyszczenie wałka,
- przerwy między etykietami (gap/notch) mają mieć od 2 do 4 mm i być rozmieszczone równo,
- czujnik w ZT411/ZT421 jeździ w poprzek toru; w filmie stoi pod środkiem etykiety,
- lektor mówi „druk”, „jakość druku”, „rodzaj etykiet”, „czujniki”, „ręczna kalibracja”; na ekranie i w ścieżce u góry kadru angielskie nazwy z menu (Print, Print Quality, Label Type, Sensors, Manual Calibration, Start Calibration).

Kreski, obrys etykiety i wykres sygnału to grafika objaśniająca, nie część drukarki ani jej ekranu.

## Tytuł i tagi

`tytul.txt`. Opis: `opis-youtube.txt`. Napisy: `napisy-pl.srt`.
