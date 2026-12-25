# Zebra ZT220: skaner nie czyta kodów kreskowych z etykiet

**Zlecenie:** seria „jedna usterka = jeden film” na ZT220 i ZT230.
**Dlaczego ta usterka:** drukarka nie zgłasza tej usterki żadną diodą ani komunikatem, a przyczyną jest zwykle zaczernienie, które ustawia się w kilka minut według próbnych etykiet.
**Format:** 49,5 s, 1920×1080, 60 kl./s, kompozycja `zt220-kody-sie-nie-skanuja` (`wideo/src/zt231/Kody200.tsx`, eksport `Zt220KodySieNieSkanuja`, zestawy `Zestaw.tsx` i `Zestaw200.tsx`, model `model.ts` + `obudowa200.ts`, wersja `'ZT220'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> Kody200`; lista filmów serii: `node scripts/zt-seria.mjs` (pisze `src/zt231/Seria.ts`).
**Źródła:** ZT220/ZT230 User Guide (Zebra): próba temperatury z przyciskiem FEED przy włączaniu (etykiety od −3 do +3), zaczernienie w ustawieniach sterownika i w menu ZT230 (DARKNESS), puste miejsce co najmniej 3,2 mm wokół kodu, zużyta głowica.

## Pomysł na ruch

- film prowadzi wiązka skanera: czerwona linia przez całą szerokość kadru
- na złym kodzie wiązka zatrzymuje się na pierwszych kreskach i drży, nic nie odczytuje; na dobrym przechodzi na wylot i pod kodem pojawia się numer 0417 2231 0098
- przejścia między scenami to kreski kodu: poszerzają się od jednego brzegu, zlewają w czerń i zwężają, a za nimi jest już następna scena; przed kreskami biegnie czerwona linia
- zbyt ciemny wydruk: kreski rosną, aż zaleją cały kadr na czarno; z tej czerni wychodzi scena o zbyt jasnym wydruku
- zielone zalanie rośnie z wiązki, która przeszła przez cały kod, pół sekundy po starcie sceny 8
- w ostatniej scenie wiązka znowu staje, bo w kreskach są przerwy od zużytej głowicy

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy skaner nie czyta kodów z twojej drukarki Zebra ZT220? | wielka nazwa modelu, drukarka i etykieta; wiązka skanera wjeżdża na kod i staje; najazd na kod; czerwone zalanie z wiązki, NIE CZYTA |
| 0:04 | Obejrzyj etykietę z bliska. Kreski są grube, a litery zalane? Druk jest za ciemny. | makro kodu: „grube kreski” zlewają się, „zalane litery”; kreski rosną i zalewają kadr na czarno, ZA CIEMNO |
| 0:09,5 | Kreski są poszarpane i mają dziury? Druk jest za jasny. | czerń rozpada się na poszarpane kreski: „poszarpane kreski”, „dziury w druku”, ZA JASNO |
| 0:13,5 | Najlepsze ustawienie pokaże ci sama drukarka. Wyłącz ją, przytrzymaj FEED i włącz. | drukarka w całości, „najlepsze ustawienie”; panel: „wyłącz”, FEED przytrzymany przy włączaniu, diody zapalają się |
| 0:19,5 | Wydrukuje serię etykiet, od jasnych do ciemnych. Zeskanuj je i wybierz najlepszą. | „trzymaj, aż zgaśnie dioda”; drukarka wysuwa etykiety; rząd etykiet −3…+3, „od jasnych do ciemnych”; wiązka przechodzi przez +1 i +2 (jest numer), na +3 staje; +2 wychodzi do przodu, „wybierz najlepszą” |
| 0:24,5 | Na etykiecie jest poprawka, na przykład plus dwa. O tyle zmień zaczernienie w sterowniku na komputerze. | „poprawka” +2 w ramce; monitor ze sterownikiem ZT220: Darkness 15, 16, 17, „zaczernienie o 2 wyżej” |
| 0:30,5 | Zostaw też puste miejsce wokół kodu: ponad trzy milimetry z każdej strony. | kod za blisko brzegu, wiązka staje; kod odsuwa się od brzegów, zielone pola „puste miejsce”, po obu stronach „ponad 3 mm” |
| 0:35 | Skaner czyta kod? Gotowe. | wiązka przechodzi przez cały kod, zielone zalanie, GOTOWE, numer pod etykietą |
| 0:37,5 | Kod dalej się nie skanuje? Głowica może być zużyta. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | „przerwy w druku”: wiązka staje i ponawia; głowica od spodu, „głowica może być zużyta”; plansza serwisu |

## Fakty

- nieczytelny kod nie wywołuje błędu: STATUS świeci na zielono, na ekranie ZT230 nie ma komunikatu
- FEED przytrzymany przy włączaniu, aż zgaśnie pierwsza dioda, drukuje próbne etykiety o zaczernieniu od −3 do +3 względem ustawionego
- poprawkę z najlepszej etykiety dodaje się do zaczernienia: w ZT220 w sterowniku, w ZT230 także na ekranie (DARKNESS)
- wokół kodu ma być co najmniej 3,2 mm pustego miejsca
- wartości 15 i 17 są przykładem; numer 0417 2231 0098 i napisy na etykietach są wymyślone na potrzeby filmu
- stałe przerwy w druku po ustawieniu zaczernienia i czyszczeniu: zużyta głowica
