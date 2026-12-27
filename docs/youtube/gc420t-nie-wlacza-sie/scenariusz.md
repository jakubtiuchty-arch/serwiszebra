# Zebra GC420t: nie włącza się, dioda nie świeci

**Zlecenie:** seria „jedna usterka = jeden film” na GK420d, GK420t, GC420d i GC420t.
**Dlaczego ta usterka:** przyczyna często leży poza drukarką: w przełączniku, wtyczce, listwie albo zasilaczu; film sprawdza to po kolei, zanim drukarka trafi do serwisu.
**Format:** 50,5 s, 1920×1080, 60 kl./s, kompozycja `gc420t-nie-wlacza-sie` (`wideo/src/gk420/NieWlaczaSie.tsx`, eksport `Gc420tNieWlaczaSie`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'GC420t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> gk420/NieWlaczaSie`; lista filmów serii: `ZT_KAT=gk420 node scripts/zt-seria.mjs` (pisze `src/gk420/Seria.ts`).
**Źródła:** instrukcje GK420d, GK420t, GC420d i GC420t (Zebra): podłączanie zasilania (zasilacz z diodą, kabel sieciowy, kabel do drukarki), przełącznik z tyłu, dioda po włączeniu.

## Pomysł na ruch

- film prowadzi jasna linia prądu: gniazdko, zasilacz, drukarka, dioda; gdzie linia się urywa, tam film sprawdza element
- jeden lot z boku drukarki na tył, do przełącznika
- kadr podzielony na dwa: obie wtyczki zasilacza wchodzą do końca w tej samej chwili
- wtyczka przelatuje z listwy prosto do gniazdka w ścianie
- słabszy zasilacz: linia staje w połowie kabla
- dioda zmienia kolor całego kadru razem z lektorem: najpierw żółty, potem zielony i GOTOWE

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra GC420t nie włącza się, a dioda nie świeci? | nazwa modelu, zjazd do diody, która nie świeci, czerwone zalanie i NIE WŁĄCZA SIĘ |
| 0:04,5 | Przełącznik jest z tyłu drukarki. Naciśnij jego górną część. | lot z boku drukarki na tył, strzałka wciska górną część przełącznika |
| 0:08,5 | Nic? Sprawdź zasilacz. Ma dwa kable: jeden idzie do gniazdka, drugi do drukarki. Wciśnij oba do końca. | dioda dalej ciemna; zasilacz, linia pokazuje kabel do gniazdka i kabel do drukarki; dwie połowy kadru, obie wtyczki wchodzą do końca |
| 0:15,5 | Na zasilaczu świeci dioda? Prąd do niego dochodzi. | linia dopływa do zasilacza, zapala się na nim zielona dioda |
| 0:19 | Nie świeci? Omiń listwę i przedłużacz. Podłącz zasilacz prosto do ściany. | dioda zasilacza gaśnie; listwa ze znakiem zakazu, wtyczka przelatuje do gniazdka w ścianie |
| 0:24 | Odłącz zasilacz od gniazdka na trzydzieści sekund i podłącz go jeszcze raz. | wtyczka wyjęta z gniazdka, licznik trzydziestu sekund, wtyczka wraca |
| 0:28 | Użyj zasilacza, który był z drukarką. Inny może być za słaby. | linia od oryginalnego zasilacza dochodzi do drukarki; przy mniejszym zasilaczu staje w połowie |
| 0:32 | Dioda świeci najpierw na żółto, a po chwili na zielono? Gotowe. | dioda drukarki żółta, potem zielona; zielone zalanie, GOTOWE i wydruk |
| 0:36,5 | Dalej nic? Uszkodzony może być zasilacz albo płyta główna. Nie otwieraj ich sam. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | dioda dalej ciemna, czerwone zalanie; podpisy „zasilacz” i „płyta główna”, znaki zakazu, plansza serwisu |

## Fakty

- przełącznik jest z tyłu; górna część włącza, dolna wyłącza
- zasilacz jest zewnętrzny, ma własną diodę i dwa kable: do gniazdka i do drukarki
- po włączeniu dioda drukarki świeci najpierw na żółto, potem na zielono
- używać zasilacza, który był z drukarką
- zasilacza ani drukarki nie otwierać samemu
