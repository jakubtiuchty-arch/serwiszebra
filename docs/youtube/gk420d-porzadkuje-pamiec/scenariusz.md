# Zebra GK420d: dioda miga po kolei na czerwono, żółto i zielono

**Zlecenie:** seria „jedna usterka = jeden film” na GK420d, GK420t, GC420d i GC420t.
**Dlaczego ta usterka:** wygląda jak awaria, a drukarka tylko porządkuje pamięć; wyłączenie w tej chwili może ją uszkodzić.
**Format:** 49 s, 1920×1080, 60 kl./s, kompozycja `gk420d-porzadkuje-pamiec` (`wideo/src/gk420/PorzadkujePamiec.tsx`, eksport `Gk420dPorzadkujePamiec`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'GK420d'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> gk420/PorzadkujePamiec`; lista filmów serii: `ZT_KAT=gk420 node scripts/zt-seria.mjs` (pisze `src/gk420/Seria.ts`).
**Źródła:** instrukcje GK420d, GK420t, GC420d i GC420t (Zebra): znaczenie diody (kolejno czerwone, żółte i zielone miganie), porządkowanie pamięci, przywracanie ustawień fabrycznych.

## Pomysł na ruch

- film prowadzi układanka pamięci: klocki wskakują w dziury w rytmie migania diody
- trzy pasy kadru zatrzymują po kolei czerwone, żółte i zielone światło
- klocek zatrzymany w połowie drogi pokazuje, czym grozi wyłączenie
- zielony schemat rośnie na cały kadr: GOTOWE pół sekundy po starcie sceny 6
- projekt etykiety raz po raz zapisuje i kasuje logo w pamięci; zapisane raz, zostaje na stałe

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy dioda w twojej drukarce Zebra GK420d miga po kolei na czerwono, żółto i zielono? | nazwa modelu, zjazd do diody; trzy pasy kadru: „czerwono”, „żółto”, „zielono” |
| 0:06,5 | Nie wyłączaj jej. To nie awaria. Drukarka porządkuje swoją pamięć. | żółte zalanie i NIE WYŁĄCZAJ; drukarka i schemat pamięci, klocki wskakują w dziury w rytmie diody |
| 0:11 | Wyłączenie w tym momencie może ją uszkodzić. | przełącznik z tyłu ze znakiem zakazu, klocek zatrzymany w połowie drogi robi się czerwony |
| 0:14 | Poczekaj, aż skończy. Nie naciskaj przycisku i nie odłączaj zasilacza. | schemat układa się dalej; po kolei przycisk i wtyczka zasilacza ze znakiem zakazu |
| 0:18,5 | Dzieje się tak po przywróceniu ustawień fabrycznych i wtedy, gdy pamięć tego wymaga. | przycisk trzymany do ustawień fabrycznych, pamięć zapisuje się od nowa; drugi powód: pamięć pełna dziur |
| 0:23,5 | Dioda świeci na zielono? Drukuj dalej. | klocki leżą równo, zielone zalanie, GOTOWE i wydruk |
| 0:26,5 | Zdarza się to często? Winny bywa projekt etykiety, który ciągle zapisuje i kasuje dane w drukarce. | projekt etykiety raz po raz zapisuje logo i czcionkę w pamięci i zaraz je kasuje |
| 0:32,5 | Zapisz logo i czcionki w drukarce raz, zamiast wysyłać je z każdą etykietą. | logo i czcionka zostają w pamięci drukarki, z projektu znikają, etykieta wychodzi |
| 0:37 | Dioda nie przestaje tak migać? Drukarka wymaga naprawy. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | dioda dalej miga, czerwone zalanie, DO NAPRAWY, plansza serwisu |

## Fakty

- dioda kolejno czerwona, żółta i zielona: drukarka porządkuje pamięć, nie wolno jej wyłączać
- dzieje się tak po przywróceniu ustawień fabrycznych i gdy pamięć tego wymaga
- częste porządkowanie: formaty etykiet stale zapisują i kasują dane w pamięci
- miganie, które się nie kończy: drukarka do serwisu
