# Zebra GK420t: dioda miga na przemian na zielono i na czerwono

**Zlecenie:** seria „jedna usterka = jeden film” na GK420d, GK420t, GC420d i GC420t.
**Dlaczego ta usterka:** ten sygnał oznacza brak oprogramowania w pamięci, ale tak samo miga drukarka w trybie wgrywania, który łatwo włączyć przypadkiem.
**Format:** 52,5 s, 1920×1080, 60 kl./s, kompozycja `gk420t-pamiec-flash` (`wideo/src/gk420/PamiecFlash.tsx`, eksport `Gk420tPamiecFlash`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'GK420t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> gk420/PamiecFlash`; lista filmów serii: `ZT_KAT=gk420 node scripts/zt-seria.mjs` (pisze `src/gk420/Seria.ts`).
**Źródła:** instrukcje GK420d, GK420t, GC420d i GC420t (Zebra): znaczenie diody (na przemian zielone i czerwone miganie), pamięć FLASH, tryb wgrywania oprogramowania włączany przyciskiem wysuwu.

## Pomysł na ruch

- film prowadzi karta o dwóch stronach: kadr obraca się tak, jak dioda zmienia kolor, zielona strona i czerwona strona
- druga strona karty pokazuje układ pamięci: pusty, czekający na program albo zapełniany pole po polu
- dwie połowy kadru łączą trzymany przycisk i włączanie drukarki
- pudełko odłożone na przycisk jako zwykła przyczyna przypadkowego trybu
- zielone zalanie z diody i GOTOWE pół sekundy po starcie sceny 7

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy dioda w twojej drukarce Zebra GK420t miga na przemian na zielono i na czerwono? | nazwa modelu, zjazd do diody; karta z zieloną diodą odwraca się na czerwoną |
| 0:06 | W pamięci drukarki brakuje oprogramowania. Bez niego nie wydrukuje ani jednej etykiety. | drukarka i pusty układ pamięci, czerwone zalanie i BRAK PROGRAMU; z drugiej strony karty drukarka bez wydruku |
| 0:11,5 | Jest jeden wyjątek. Tak samo miga drukarka, która czeka na nowe oprogramowanie. | ta sama dioda, a po drugiej stronie karty układ, który czeka na nowe oprogramowanie |
| 0:16,5 | Ten tryb łatwo włączyć przypadkiem. Wystarczy trzymać przycisk wysuwu przy włączaniu. | dwie połowy kadru: trzymany przycisk wysuwu i włączanie drukarki |
| 0:21,5 | Wyłącz drukarkę przełącznikiem z tyłu. Sprawdź, czy nic nie naciska przycisku. | przełącznik wyłącza drukarkę; na drugiej stronie karty pudełko, które naciska przycisk, odjeżdża |
| 0:26,5 | Włącz ją i nie dotykaj przycisku. Dioda ma zaświecić na żółto, a po chwili na zielono. | przełącznik włącza drukarkę, przycisk pod znakiem zakazu; karta z diodą odwraca się na żółtą, potem na zieloną |
| 0:32 | Świeci na zielono? Wydrukuj etykietę na próbę. | zielone zalanie, GOTOWE i etykieta na próbę |
| 0:35 | Wgrywasz nowe oprogramowanie? Nie wyłączaj drukarki, dopóki nie skończy. | układ pamięci zapełnia się pole po polu, obok przełącznik ze znakiem zakazu |
| 0:39,5 | Dalej miga na zielono i czerwono? Pamięć trzeba zaprogramować w serwisie. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | dioda dalej miga: karta zielona i czerwona, czerwone zalanie, DO SERWISU, plansza serwisu |

## Fakty

- dioda na przemian zielona i czerwona: pamięć FLASH jest niezaprogramowana, drukarka do serwisu
- przycisk wysuwu trzymany przy włączaniu uruchamia tryb wgrywania oprogramowania; gotowy tryb miga powoli na czerwono i zielono
- po zwykłym włączeniu dioda świeci na żółto, a po chwili na zielono
- w trakcie wgrywania oprogramowania nie wyłączać drukarki
