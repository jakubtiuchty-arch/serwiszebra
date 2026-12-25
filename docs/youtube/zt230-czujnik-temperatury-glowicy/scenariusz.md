# Zebra ZT230: dwa komunikaty na zmianę: THERMISTOR i HEAD COLD

**Zlecenie:** seria „jedna usterka = jeden film” na ZT220 i ZT230.
**Dlaczego ta usterka:** drukarka nie zna temperatury głowicy i pokazuje na zmianę dwa komunikaty; jeden z nich mówi, że głowica jest zimna, a ona może parzyć.
**Format:** 54 s, 1920×1080, 60 kl./s, kompozycja `zt230-czujnik-temperatury-glowicy` (`wideo/src/zt231/Termistor200.tsx`, eksport `Zt230CzujnikTemperaturyGlowicy`, zestawy `Zestaw.tsx` i `Zestaw200.tsx`, model `model.ts` + `obudowa200.ts`, wersja `'ZT230'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> Termistor200`; lista filmów serii: `node scripts/zt-seria.mjs` (pisze `src/zt231/Seria.ts`).
**Źródła:** ZT220/ZT230 User Guide (Zebra): znaczenie diody STATUS, komunikaty THERMISTOR / REPLACE PRINTHEAD i HEAD COLD / PRINTING HALTED, wymiana głowicy.

## Pomysł na ruch

- film ma rytm dwóch połówek: ekran drukarki jest kartą z awersem i rewersem, a każda jej strona to jeden z dwóch komunikatów
- tak samo odwracają się całe sceny: prawa połowa kadru przekłada się na lewą i odsłania następną stronę
- rozkładówki zestawiają dwie rzeczy: wyłącznik i stygnącą głowicę, luźny i uszkodzony kabel, 203 i 300 dpi, kabel i głowicę
- żółty kolor wychodzi z diody STATUS przy słowie „żółto”, zielony przy PRINTER READY; na końcu karta zostaje na jednej stronie i komunikaty już się nie zmieniają
- zielone zalanie jest w scenie 8 przy nazwie komunikatu, bo wcześniej lektor mówi dopiero „po naprawie”

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZT230 świeci na żółto i pokazuje komunikat „Thermistor”? | ZT230 w szerokim ujęciu, zjazd na panel; na „żółto” żółty kolor zalewa kadr z diody STATUS, „świeci na żółto”; ekran wychodzi z panelu jako duża karta THERMISTOR / REPLACE PRINTHEAD, „komunikat na ekranie” |
| 0:05,5 | Drukarka nie zna temperatury głowicy. Dlatego na zmianę pokazuje też komunikat „Head Cold”. | kadr przekłada się jak kartka: głowica i karty temperatury z samymi kreskami, „nieznana temperatura głowicy”; następna strona: duża karta ekranu odwraca się między THERMISTOR a HEAD COLD, „dwa komunikaty na zmianę” |
| 0:11,5 | Nie dotykaj głowicy. Ekran mówi, że jest zimna, a ona może parzyć. | otwarta drukarka, „nie dotykaj głowicy”; strona z napisem ZIMNA, a na jej odwrocie rozgrzana głowica od spodu i MOŻE PARZYĆ |
| 0:16 | Wyłącz drukarkę i daj jej ostygnąć. Potem włącz ją jeszcze raz. | rozkładówka: wyłącznik z tyłu („wyłącz drukarkę”) i stygnąca głowica („głowica stygnie”); prawa strona zmienia się na panel, który startuje, „włącz jeszcze raz” |
| 0:20,5 | Komunikat wraca? Winny bywa kabel, który łączy głowicę z drukarką: luźny albo uszkodzony. | karta ekranu odwraca się z logo na THERMISTOR, żółte zalanie z diody; kabel głowicy w drukarce; rozkładówka „luźny kabel” i „uszkodzony kabel” |
| 0:26,5 | Mógł też zepsuć się czujnik temperatury. Jest częścią głowicy, więc wymienia się ją całą. | głowica i kółko z termometrem, „czujnik temperatury”; termometr wraca do głowicy, „część głowicy”; stara i nowa głowica zamieniają się miejscami, „wymiana całej głowicy” |
| 0:31,5 | Potrzebna jest oryginalna głowica Zebry w tej samej wersji: 203 albo 300 dpi. | ORYGINALNA nad głowicą, „głowica Zebry w tej samej wersji”; rozkładówka: karty 203 dpi i 300 dpi z liczbą punktów na 1 milimetr |
| 0:37,5 | Po naprawie na ekranie jest „Printer Ready” i świeci tylko zielony STATUS. | panel startuje, karta odwraca się na PRINTER READY, zielone zalanie z diody STATUS i wielkie PRINTER READY; zbliżenie diod, „świeci tylko zielony STATUS” |
| 0:43 | Kabel i głowicę wymienisz w serwisie. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | rozkładówka „kabel” i „głowica”, „wymiana w serwisie”; ostatnia strona to plansza serwisu |

## Fakty

- instrukcja: THERMISTOR / REPLACE PRINTHEAD i HEAD COLD / PRINTING HALTED, STATUS świeci na żółto bez przerwy; drukarka pokazuje jeden z komunikatów albo oba na zmianę
- przyczyny: źle podłączony kabel danych głowicy albo uszkodzony termistor; w obu przypadkach instrukcja odsyła do serwisanta, przy termistorze wymienia się głowicę
- instrukcja ostrzega, że głowica może być na tyle gorąca, że poparzy
- głowica ZT200 ma jeden kabel z jednym złączem
- 203 dpi to 8 punktów na milimetr, 300 dpi to 12
- wygląd uszkodzonego kabla i kółko z termometrem są umowne; miejsca czujnika w głowicy nie pokazujemy jako dokładnego
