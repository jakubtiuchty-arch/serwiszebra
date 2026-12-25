# Zebra ZT230: STATUS miga na czerwono, drukarka nie rozpoznaje głowicy

**Zlecenie:** seria „jedna usterka = jeden film” na ZT220 i ZT230.
**Dlaczego ta usterka:** miga jedna dioda i nic więcej nie wskazuje na głowicę, a przyczyną bywa luźna wtyczka po czyszczeniu albo wymianie.
**Format:** 51 s, 1920×1080, 60 kl./s, kompozycja `zt230-nie-rozpoznaje-glowicy` (`wideo/src/zt231/Rozpoznanie200.tsx`, eksport `Zt230NieRozpoznajeGlowicy`, zestawy `Zestaw.tsx` i `Zestaw200.tsx`, model `model.ts` + `obudowa200.ts`, wersja `'ZT230'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> Rozpoznanie200`; lista filmów serii: `node scripts/zt-seria.mjs` (pisze `src/zt231/Seria.ts`).
**Źródła:** ZT220/ZT230 User Guide (Zebra): znaczenie migającej diody STATUS (nieodczytana rozdzielczość głowicy), budowa i wymiana głowicy (ZT200 Series Maintenance Manual).

## Pomysł na ruch

- film prowadzi sygnał jako rząd krótkich odcinków: w scenie 1 wychodzi z migającej diody STATUS, jeden odcinek na jedno mignięcie
- dalej te same odcinki biegną kablem głowicy jako dane; przy złym styku urywają się na wtyczce (na jasnym tle czerwienieją), po wciśnięciu wtyczki biegną przez głowicę do linii druku i robią się zielone
- w scenie 4 trzydzieści odcinków w kole wokół wyłącznika odmierza pół minuty
- kolor odcinków mówi, co dzieje się w kablu: biały sygnał, zielony dochodzi, czerwony urywa się, żółty kabel pod napięciem
- gdy dioda przestaje migać, odcinki łączą się w jedną ciągłą linię; zielone zalanie z diody pół sekundy po starcie sceny 8
- na końcu przerwa wędruje: w kablu, na głowicy, przy płycie głównej

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy w twojej drukarce Zebra ZT230 dioda STATUS miga na czerwono? | nazwa ZT230 za drukarką, STATUS miga, z diody wychodzą odcinki; zbliżenie diody i pustego ekranu, podpis STATUS, na „czerwono” zalanie z diody, „miga na czerwono” |
| 0:05 | Drukarka nie może odczytać, jaką ma głowicę: 203 czy 300 dpi. | obudowa rozjeżdża się na boki, NIEZNANA; głowica wysuwa się na kablu, odcinki urywają się na przekrzywionej wtyczce, „urwany sygnał”, tabliczki 203 dpi i 300 dpi |
| 0:10,5 | Bez tego nie wie, ile punktów ma zapalić, więc nie drukuje. | głowica od strony linii druku, jeden milimetr w powiększeniu: 8 albo 12 punktów, wszystkie puste; „liczba punktów nieznana”, „drukarka nie drukuje” |
| 0:14,5 | Wyłącz drukarkę, poczekaj pół minuty i włącz ją jeszcze raz. | tył drukarki, wyłącznik; koło z trzydziestu odcinków gaśnie po kolei, „pół minuty bez prądu”; koło otwiera widok panelu, diody i ekran startowy |
| 0:18,5 | Dalej miga? Głowicę łączy z drukarką kabel: zasilanie i dane. Wystarczy, że wtyczka jest luźna. | „STATUS dalej miga”, ekran bez komunikatu, drugie czerwone zalanie; głowica od strony gniazda: „zatrzask głowicy” odjeżdża do przodu i w górę, „kabel głowicy”, „zasilanie” i „dane”; wtyczka obluzowuje się, odcinki czerwienieją, „luźna wtyczka” |
| 0:25,5 | Nie wpinaj go przy włączonej drukarce. Zwarcie może uszkodzić głowicę. | wtyczka wypięta, odcinki żółte w obu wiązkach, „nie przy włączonej drukarce”; wtyczka dotyka gniazda, żółte zalanie, ZWARCIE, „uszkodzona głowica” |
| 0:30 | Ktoś wymieniał głowicę? Musi być oryginalna i w tej samej wersji co poprzednia. | dwie głowice: „poprzednia” i „nowa”, „oryginalna głowica Zebry”, 203 dpi po obu stronach; nowa obraca się gniazdem do kamery, wtyczka wchodzi, odcinki biegną do końca i zielenieją |
| 0:34,5 | STATUS świeci na zielono i nie miga? Gotowe. | STATUS świeci na zielono bez przerwy, odcinki łączą się w linię, na ekranie PRINTER READY, zielone zalanie z diody, „zielony STATUS świeci, nie miga”, GOTOWE, druk etykiet |
| 0:38 | Dalej miga? Uszkodzony może być kabel, głowica albo płyta główna. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | STATUS znów miga, czerwone zalanie; odcinki urywają się kolejno: „kabel”, „głowica”, „płyta główna”; „sprawdzenie w serwisie”, plansza serwisu |

## Fakty

- STATUS miga na czerwono: drukarka nie odczytała rozdzielczości głowicy; ZT230 nie ma do tego komunikatu, więc ekran w filmie jest pusty
- głowice w dwóch wersjach: 203 dpi (8 punktów na milimetr) i 300 dpi (12 punktów na milimetr)
- głowicę trzyma zatrzask z dwoma otworami na kołki: do przodu zwalnia, do tyłu blokuje; bez śrub
- jeden kabel z jedną wtyczką rozdziela się na dwie wiązki: zasilanie i dane
- kabel głowicy wpina się przy wyłączonej drukarce; zwarcie może uszkodzić głowicę
- płyta główna jest pokazana jako prosty schemat, 203 dpi na tabliczkach obu głowic to przykład tej samej wersji
