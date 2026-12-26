# Zebra ZD620d: czerwone diody po wymianie głowicy

**Zlecenie:** seria „jedna usterka = jeden film” na ZD620d, ZD620t, ZD621d i ZD621t.
**Dlaczego ta usterka:** drukarka staje zaraz po wymianie głowicy; liczba czerwonych diod od razu mówi, czy głowica jest obca, czy drukarka nie może odczytać jej rozdzielczości, a najczęstszą przyczyną jest niedociśnięta wtyczka albo głowica bez zatrzasku.
**Format:** 1:05 s, 1920×1080, 60 kl./s, kompozycja `zd620d-nie-rozpoznaje-glowicy` (`wideo/src/zd62x/NieRozpoznajeGlowicy.tsx`, eksport `Zd620dNieRozpoznajeGlowicy`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'ZD620d'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> zd62x/NieRozpoznajeGlowicy`; lista filmów serii: `ZT_KAT=zd62x node scripts/zt-seria.mjs` (pisze `src/zd62x/Seria.ts`).
**Źródła:** ZD620 User Guide i ZD621 User Guide (Zebra): tabele diod w instrukcjach ZD620 i ZD621, rozdział o wymianie głowicy (wtyczki, zatrzask, zasilanie), kolor wałka 203 i 300 dpi.

## Pomysł na ruch

- motywem jest pionowa listwa odczytu: drukarka próbuje rozpoznać głowicę, a listwa przejeżdża przez kadr i zmienia sceny
- przy błędzie listwa zacina się w połowie głowicy, w ostatniej scenie przechodzi do końca i zostawia za sobą zieleń
- czerwone zalanie wyrasta z prawdziwej pierwszej diody drukarki
- tył głowicy z dwiema wtyczkami narysowany według zdjęć z instrukcji

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZD620d po wymianie głowicy świeci na czerwono i nie drukuje? | nazwa modelu nad drukarką; listwa przechodzi po drukarce, dioda zapala się na czerwono i czerwień zalewa kadr |
| 0:05,5 | Policz diody. Świecą trzy czerwone? Głowica nie jest oryginalna i drukarka jej nie przyjmuje. | trzy czerwone diody; listwa zatrzymuje się na głowicy i drukarka ją odrzuca |
| 0:11,5 | Miga tylko pierwsza? Drukarka nie może odczytać, jaką ma głowicę: 203 czy 300 dpi. | miga tylko pierwsza dioda; listwa zacina się na głowicy, obok 203 i 300 dpi |
| 0:17,5 | Przytrzymaj przycisk zasilania przez pięć sekund. Potem wyjmij kabel zasilania i otwórz pokrywę. | przycisk zasilania przez pięć sekund, kabel wychodzi z gniazda, pokrywa się otwiera |
| 0:23 | Głowicę łączą z drukarką dwie wtyczki. Każda ma być wciśnięta prosto i do samego końca. | tył głowicy: dwie wtyczki wchodzą prosto i do końca |
| 0:28,5 | Nie wpinaj ich przy włączonej drukarce. Zwarcie może uszkodzić głowicę. | włączona drukarka i wtyczka: ZWARCIE, przekreślenie |
| 0:33 | Dociśnij prawą stronę głowicy, aż złapie ją zatrzask. Ma lekko się uginać i nie wypadać. | prawa strona głowicy dociśnięta, zatrzask łapie, głowica lekko się ugina |
| 0:39 | Nowa głowica musi mieć tyle samo dpi co stara. Podpowie ci wałek: czarny to 203, a szary to 300. | stara i nowa głowica z tą samą liczbą dpi; czarny wałek 203, szary wałek 300 |
| 0:46,5 | Zamknij pokrywę, podłącz kabel i włącz drukarkę. Świeci na zielono? Gotowe. | pokrywa zamknięta, kabel wraca, drukarka rusza; listwa przechodzi do końca, zielone zalanie, GOTOWE |
| 0:51,5 | Dalej czerwono? Uszkodzona może być głowica, jej kabel albo płyta główna. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | dalej czerwono: głowica, kabel, płyta główna; plansza serwisu |

## Fakty

- trzy czerwone diody (STATUS, PAUSE, DATA) = głowica nieoryginalna
- miga sama dioda STATUS na czerwono = nieznana rozdzielczość głowicy
- głowicę łączą z drukarką dwie wtyczki; przed ich wpinaniem trzeba odłączyć zasilanie
- nowa głowica musi mieć tę samą rozdzielczość; wałek czarny 203 dpi, szary 300 dpi
- Zebra nie podaje tekstu na ekranie dla tych dwóch stanów, więc na ekranie nie ma napisu błędu
