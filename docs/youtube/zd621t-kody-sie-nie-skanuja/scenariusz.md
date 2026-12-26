# Zebra ZD621t: kody się nie skanują

**Zlecenie:** seria „jedna usterka = jeden film” na ZD620d, ZD620t, ZD621d i ZD621t.
**Dlaczego ta usterka:** bardzo częsty objaw w magazynach: etykieta wygląda dobrze, a skaner jej nie czyta. Zwykle winne jest zaczernienie, brudna głowica albo brak pustego miejsca obok kodu.
**Format:** 53,5 s, 1920×1080, 60 kl./s, kompozycja `zd621t-kody-sie-nie-skanuja` (`wideo/src/zd62x/KodySieNieSkanuja.tsx`, eksport `Zd621tKodySieNieSkanuja`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'ZD621t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> zd62x/KodySieNieSkanuja`; lista filmów serii: `ZT_KAT=zd62x node scripts/zt-seria.mjs` (pisze `src/zd62x/Seria.ts`).
**Źródła:** ZD620 User Guide i ZD621 User Guide (Zebra): instrukcje ZD620 i ZD621: test jakości z przyciskiem wysuwu, wygląd wydruku za jasnego i za ciemnego, czyszczenie głowicy; okna sterownika ZDesigner z prawdziwych zrzutów.

## Pomysł na ruch

- przez cały film ten sam kod widziany oczami skanera: czerwona wiązka i przejścia kreskami kodu
- czerwone zalanie od wiązki, która staje na kodzie, i NIE CZYTA
- dwa wzorce do porównania z bliska: ZA CIEMNO i ZA JASNO
- drukarka sama pokazuje najlepsze ustawienie: test z przyciskiem wysuwu na prawdziwym panelu i rząd etykiet od jasnych do ciemnych
- zielone zalanie, gdy wiązka przechodzi przez kod: GOTOWE i odczytany numer

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy skaner nie czyta kodów z twojej drukarki Zebra ZD621t? | nazwa modelu, czerwona wiązka skanera staje na kodzie na etykiecie; czerwone zalanie i NIE CZYTA |
| 0:05 | Obejrzyj etykietę z bliska. Kreski są grube i zlane? Druk jest za ciemny. | kod z bliska: kreski grubieją i zlewają się, ZA CIEMNO |
| 0:10 | Kreski są poszarpane i mają dziury? Druk jest za jasny. | ten sam kod z brakami w druku, ZA JASNO |
| 0:14 | Najlepsze ustawienie pokaże ci sama drukarka. Wyłącz ją, przytrzymaj przycisk wysuwu i włącz. | panel z bliska: wyłączenie, przycisk wysuwu trzymany w czasie włączania, puszczony, gdy świeci tylko pierwsza dioda; z drukarki wychodzi seria etykiet |
| 0:20 | Wydrukuje serię etykiet, od jasnych do ciemnych. Zeskanuj je i wybierz najlepszą. | rząd etykiet od jasnych do ciemnych, wiązka sprawdza każdą, zostaje najlepsza |
| 0:25 | Na etykiecie jest poprawka, na przykład plus dwa. O tyle zmień zaczernienie w sterowniku. | poprawka z etykiety przeniesiona do sterownika: zaczernienie o 2 wyżej |
| 0:30,5 | Wyczyść też głowicę patyczkiem z alkoholem, od środka na zewnątrz. | głowica z bliska: patyczek z alkoholem od środka na zewnątrz |
| 0:34,5 | Zostaw puste miejsce wokół kodu: ponad trzy milimetry z każdej strony. | puste miejsce po obu stronach kodu, z każdej ponad 3 mm |
| 0:39 | Skaner czyta kod? Gotowe. | wiązka przechodzi przez kod, zielone zalanie, GOTOWE i odczytany numer |
| 0:41,5 | Kod dalej się nie skanuje? Głowica może być zużyta. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | przerwy w kodzie, czerwone zalanie i zużyta głowica z bliska, plansza serwisu |

## Fakty

- test jakości: przycisk wysuwu trzymany w czasie włączania, aż zostanie jedna świecąca dioda (STATUS); na etykietach jest względne zaczernienie i prędkość
- za ciemny wydruk: kreski za grube, drobne litery zalane, przerwy w kodzie zanikają; za jasny: braki w drobnych elementach
- zaczernienie zmienia się w ustawieniach drukowania sterownika ZDesigner, zakładka Print Options
- głowicę czyści się od środka na zewnątrz patyczkiem z alkoholem
- numer i kod na etykiecie są przykładowe
