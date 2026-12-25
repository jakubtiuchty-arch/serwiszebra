# Zebra ZT230: zatrzymuje się przy starcie

**Zlecenie:** seria „jedna usterka = jeden film” na ZT220 i ZT230.
**Dlaczego ta usterka:** znany błąd starego oprogramowania ZT200; drukarka wygląda na martwą, a zwykle wystarczy nowsze oprogramowanie wgrane w trybie ratunkowym.
**Format:** 1:00 s, 1920×1080, 60 kl./s, kompozycja `zt230-staje-przy-starcie` (`wideo/src/zt231/Start200.tsx`, eksport `Zt230StajePrzyStarcie`, zestawy `Zestaw.tsx` i `Zestaw200.tsx`, model `model.ts` + `obudowa200.ts`, wersja `'ZT230'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> Start200`; lista filmów serii: `node scripts/zt-seria.mjs` (pisze `src/zt231/Seria.ts`).
**Źródła:** ZT220/ZT230 User Guide (Zebra): informacja Zebry o wersji V72.18.4Z i starszych, naprawa V72.19.6Z, tryb wymuszonego wgrywania w instrukcji ZT200.

## Pomysł na ruch

- motyw: pętla; start biegnie po torze ułożonym wokół drukarki, a kamera jedzie razem z nim i wraca dokładnie w to samo miejsce: te same diody, to samo logo
- za każdym obiegiem koniec toru dogania początek i start zaczyna się od nowa
- wyłącznik i gniazdo USB są z tyłu, więc naprawa leży na tej samej drodze: pół obiegu tam, pół obiegu z powrotem
- okrągłe okienko z wyłącznikiem i pierścień odliczania powtarzają kształt toru
- nowe oprogramowanie wypełnia tor na niebiesko; gdy się domknie, tor pęka i prostuje się w drogę, a kamera wychodzi z kręgu
- na końcu droga znowu zwija się w pętlę, tym razem wokół płyty głównej

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZT230 zatrzymuje się przy starcie i na ekranie zostaje logo Zebry? | ZT230 za drukarką, start biegnie po torze wokół drukarki, kamera okrąża ją i wraca w to samo miejsce; żółte zalanie z diod, drugi obieg kończy się zbliżeniem ekranu z logo |
| 0:05,5 | Winne bywa stare oprogramowanie drukarki: wersja 72.18.4 albo wcześniejsza. | trzeci obieg, stare oprogramowanie; wielkie 72.18.4, albo wcześniejsza |
| 0:12 | Wyłącz drukarkę, poczekaj chwilę i włącz ją jeszcze raz. | pół obiegu na tył: wyłącznik gasi żółty kolor, żółty pierścień odlicza czekanie, wyłącznik i z powrotem na przód |
| 0:16 | Ruszyła? Nie czekaj, aż stanie znowu. Wgraj nowsze oprogramowanie: 72.19.6 albo późniejsze. | logo znika, zostaje ekran gotowości i zielony STATUS; jeszcze jeden obieg, bo drukarka stanie znowu; wielkie 72.19.6, albo późniejsze |
| 0:23 | Nie rusza wcale? Jest tryb ratunkowy. Podłącz drukarkę do komputera kablem USB i wyłącz ją. | żółte zalanie, TRYB RATUNKOWY; pół obiegu na tył, kabel USB wchodzi w gniazdo, wyłącznik na „wyłączona” |
| 0:29 | Przytrzymaj dwa przyciski pod ekranem i włącz drukarkę. Trzymaj, aż pojawi się „Download New Firmware”. | widok z tyłu zwija się w okrągłe okienko; dwa przyciski pod ekranem trzymane, wyłącznik w okienku, na ekranie Download New Firmware |
| 0:36 | Teraz wyślij nowe oprogramowanie. Program do tego znajdziesz na naszej stronie, w zakładce Sterowniki. | komputer ze stroną serwis-zebry.pl/sterowniki, nowe oprogramowanie płynie kablem do drukarki; ZDownloader |
| 0:42 | Nie wyłączaj drukarki, dopóki nie skończy. | tor wypełnia się na niebiesko i domyka, dopiero potem odjeżdżają kabel i komputer; nie wyłączaj drukarki |
| 0:45 | Drukarka startuje do końca? Gotowe. | zielone zalanie ze STATUS; tor pęka, prostuje się w drogę, drukarka drukuje, GOTOWE |
| 0:48 | Dalej staje? Uszkodzona może być płyta główna. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | droga znowu zwija się w pętlę, kamera zacieśnia krąg do boku drukarki; płyta główna, plansza serwisu |

## Fakty

- oprogramowanie V72.18.4Z i starsze potrafi zatrzymać drukarkę przy starcie; ZT230 zostaje na logo Zebry, ZT220 z zapalonymi diodami
- naprawia to V72.19.6Z lub nowsze
- po włączeniu STATUS świeci na zielono, pozostałe diody na żółto; w gotowości zostaje sam zielony STATUS
- tryb wymuszonego wgrywania: ZT220 trzy przyciski naraz przy włączaniu, aż miga STATUS; ZT230 dwa przyciski pod ekranem, aż pojawi się Download New Firmware
- wgrywania nie wolno przerywać wyłączeniem drukarki
- gdy to nie pomaga, winna bywa płyta główna
