# Zebra ZT230: nie zapisuje ustawień

**Zlecenie:** seria „jedna usterka = jeden film” na ZT220 i ZT230.
**Dlaczego ta usterka:** ustawienia „same” się zmieniają z dwóch różnych powodów: nadpisuje je program z komputera albo gubi je stare oprogramowanie drukarki; film pokazuje, jak to rozróżnić.
**Format:** 56 s, 1920×1080, 60 kl./s, kompozycja `zt230-nie-zapisuje-ustawien` (`wideo/src/zt231/Ustawienia200.tsx`, eksport `Zt230NieZapisujeUstawien`, zestawy `Zestaw.tsx` i `Zestaw200.tsx`, model `model.ts` + `obudowa200.ts`, wersja `'ZT230'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> Ustawienia200`; lista filmów serii: `node scripts/zt-seria.mjs` (pisze `src/zt231/Seria.ts`).
**Źródła:** ZT220/ZT230 User Guide (Zebra): wydruk konfiguracji (FEED + CANCEL), ustawienia druku w sterowniku ZDesigner, informacja Zebry o wersji V72.18.4Z i starszych.

## Pomysł na ruch

- motyw: gniazda pamięci; obok drukarki stoi regał z trzema gniazdami, a w nich ustawienia jak płytki
- kolor mówi, czyje to ustawienie: niebieskie użytkownika, białe stare, ciemne z programu w komputerze
- brak prądu gasi cały kadr; wtedy płytki wypadają na podłogę, a po włączeniu wjeżdżają stare
- program w komputerze wybija niebieskie płytki swoimi: to druga, zupełnie inna przyczyna
- nowe oprogramowanie to rama z zatrzaskami; przy próbie wyłączenia płytki tylko drgają
- ta sama etykieta z ustawieniami służy dwa razy: do porównania wartości i do odczytania numeru oprogramowania

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZT230 gubi ustawienia po wyłączeniu? | ZT230 za drukarką, obok regał „pamięć drukarki” z niebieskimi płytkami ustawień; drukarka gaśnie, kadr ciemnieje, płytki wypadają; po włączeniu wjeżdżają stare, białe |
| 0:04 | Najpierw zobacz, co drukarka ma teraz w pamięci. Przytrzymaj FEED i CANCEL przez dwie sekundy. | najazd na stare wartości w gniazdach; panel, FEED i CANCEL trzymane dwie sekundy |
| 0:10,5 | Wyjdzie etykieta z ustawieniami. Porównaj ją ze swoimi. | wychodzi etykieta z ustawieniami; obok wierszy stają niebieskie wartości użytkownika |
| 0:14 | Ustawienia zmienia też program w komputerze. Każdy wydruk może nadpisać zaczernienie i prędkość. | niebieskie wracają do gniazd; okno sterownika, ramki na prędkości i zaczernieniu; ciemne płytki programu lecą z ekranu i wybijają niebieskie |
| 0:20 | Zmień je więc w sterowniku i w projekcie etykiety. Zmiany na ekranie zapisują się same. | w oknie sterownika 18 i 3.0, obok projekt etykiety z tymi samymi wartościami; na ekranie drukarki DARKNESS rośnie do 18.0 i płytka wraca do gniazda |
| 0:25,5 | Znikają dalej? Sprawdź na tej samej etykiecie numer oprogramowania. Ustawienia gubi wersja 72.18.4 albo wcześniejsza. | drukarka gaśnie, płytki znowu wypadają; na etykiecie podkreślony numer V72.18.4Z, od niego żółte zalanie i wielkie 72.18.4; płytki wchodzą i znowu wypadają |
| 0:34 | Wgraj nowsze oprogramowanie. Program do tego znajdziesz na naszej stronie, w zakładce Sterowniki. | strona serwis-zebry.pl/sterowniki, ZDownloader; z ekranu wychodzi rama „oprogramowanie 72.19.6” z zatrzaskami i nakłada się na gniazda |
| 0:39,5 | Wyłącz drukarkę i włącz ją. Ustawienia zostały? Gotowe. | wyłączenie: kadr gaśnie, zatrzaski się zamykają, płytki tylko drgają; po włączeniu zielone zalanie ze STATUS, ustawienia zostały, GOTOWE |
| 0:44 | Znikają dalej? Uszkodzona może być płyta główna. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | kadr gaśnie, zatrzaski puszczają, gniazda zostają puste; płyta główna, plansza serwisu |

## Fakty

- FEED i CANCEL trzymane 2 sekundy w gotowości drukują etykiety z ustawieniami i siecią
- na wydruku są między innymi DARKNESS, PRINT SPEED, TEAR OFF i FIRMWARE
- sterownik i projekt etykiety mogą przy każdym wydruku narzucić zaczernienie i prędkość
- ZT230 zapisuje zmiany z ekranu sama; ZT220 nie ma ekranu
- oprogramowanie V72.18.4Z i starsze potrafi gubić zapisane ustawienia, naprawia to V72.19.6Z lub nowsze
- gdy to nie pomaga, winna bywa płyta główna
- wartości na płytkach są przykładowe
