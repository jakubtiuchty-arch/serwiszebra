# Zebra ZD620d: komunikat Head Under Temp, dioda miga na żółto

**Zlecenie:** seria „jedna usterka = jeden film” na ZD620d, ZD620t, ZD621d i ZD621t.
**Dlaczego ta usterka:** drukarka wniesiona z zimna nie drukuje i miga na żółto, a wystarczy ją wyłączyć i odczekać w cieple; grzanie suszarką może ją uszkodzić przez skroploną wodę.
**Format:** 49,5 s, 1920×1080, 60 kl./s, kompozycja `zd620d-zimna-glowica` (`wideo/src/zd62x/ZimnaGlowica.tsx`, eksport `Zd620dZimnaGlowica`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'ZD620d'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> zd62x/ZimnaGlowica`; lista filmów serii: `ZT_KAT=zd62x node scripts/zt-seria.mjs` (pisze `src/zd62x/Seria.ts`).
**Źródła:** ZD620 User Guide i ZD621 User Guide (Zebra): komunikat o zimnej głowicy, dioda STATUS migająca na żółto, wyłączenie i ogrzanie w cieplejszym miejscu, skraplanie wody przy zbyt szybkim ogrzaniu, uszkodzony termistor głowicy.

## Pomysł na ruch

- motyw: temperatura; kolor tła i słupek termometru z kreską 5 °C prowadzą cały film
- ciepłe tło stygnie w trakcie druku i druk staje dokładnie na kresce 5 °C
- przeniesienie do cieplejszego miejsca to przejazd drukarki przez kolejne barwy tła, potem ciche ogrzewanie
- zbyt szybkie grzanie: słupek skacze na czerwono i pojawia się woda
- zielone zalanie z pierwszej diody i GOTOWE na słowo „zielono”; na końcu ciepłe tło i przekreślony termometr pokazują, że kłamie czujnik w głowicy

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZD620d miga na żółto i pokazuje komunikat „Printhead Under Temp”? | druk idzie na ciepłym tle, które stygnie do błękitu; obok termometr schodzi poniżej kreski 5 °C i druk staje; pierwsza dioda miga i zalewa kadr na żółto, na ekranie komunikat o zimnej głowicy |
| 0:06,5 | Głowica jest za zimna. Drukarka potrzebuje co najmniej pięciu stopni. | na niebieskim tle ZA ZIMNO; pokrywa idzie w górę, głowica jest niebieska, przy kresce termometru „co najmniej 5 °C” |
| 0:11 | Nie masz ekranu? Wtedy miga tylko pierwsza dioda. | rząd diod bez ekranu w kadrze: „drukarka bez ekranu”, „miga tylko pierwsza dioda” |
| 0:14 | Wyłącz drukarkę. Przytrzymaj przycisk zasilania przez pięć sekund. | przytrzymanie przycisku zasilania, liczby od 1 do 5, ekran i dioda gasną |
| 0:18 | Przenieś ją w cieplejsze miejsce i zostaw, niech ogrzeje się sama. | drukarka jedzie przez coraz cieplejsze tła i staje; prawie w ciszy termometr przechodzi przez 5 °C, „ogrzeje się sama” |
| 0:22 | Nie używaj suszarki ani grzejnika. Przy nagłym ogrzaniu w środku skrapla się woda. | suszarka i grzejnik przekreślone; przy zbyt szybkim grzaniu słupek skacze, a w otwartej drukarce pojawiają się krople: „w środku skrapla się woda” |
| 0:27 | Dopiero ciepłą drukarkę włącz krótkim naciśnięciem. Świeci na zielono? Drukuj dalej. | krótkie naciśnięcie, pierwsza dioda zielona, zielone zalanie, GOTOWE, wychodzi etykieta |
| 0:32 | Jest ciepło, a na ekranie widzisz komunikat „Thermistor”? To czujnik temperatury w głowicy. | „drukarka jest ciepła”, a na ekranie THERMISTOR REPLACE PRINTHEAD, żółte zalanie; pokrywa w górę, termometr spada i zostaje przekreślony: „czujnik temperatury w głowicy” |
| 0:37,5 | Tego nie naprawisz sam. Głowicę trzeba wymienić. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | czerwona ramka wokół głowicy, „głowica do wymiany”; plansza serwisu |

## Fakty

- komunikat o zimnej głowicy + STATUS miga na żółto: głowica za zimna, druk wstrzymany
- wyłączyć (przytrzymanie 5 sekund), przenieść w cieplejsze miejsce, ogrzewać powoli; przy szybkim ogrzaniu skrapla się woda
- ZD621: praca od 5 °C; instrukcja ZD620 podaje zakres od 0 °C, film mówi za lektorem „co najmniej 5 °C”
- ZD620: komunikat THERMISTOR REPLACE PRINTHEAD = uszkodzony czujnik temperatury głowicy; wymiana głowicy w serwisie
- dla ZD621 Zebra nie podaje napisu o termistorze, więc na ekranie wraca Head Under Temp
- termometr, tła i krople są umowne, liczby poza 5 °C nie są podpisane
