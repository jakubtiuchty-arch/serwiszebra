# Zebra ZD620d: dwie diody migają na czerwono, drukarka wyłączyła głowicę

**Zlecenie:** seria „jedna usterka = jeden film” na ZD620d, ZD620t, ZD621d i ZD621t.
**Dlaczego ta usterka:** dwie czerwone diody naraz oznaczają, że drukarka sama odcięła głowicę; po wyłączeniu i ostygnięciu często wraca do pracy, a jeśli diody wracają, potrzebny jest serwis.
**Format:** 49,5 s, 1920×1080, 60 kl./s, kompozycja `zd620d-awaria-glowicy` (`wideo/src/zd62x/AwariaGlowicy.tsx`, eksport `Zd620dAwariaGlowicy`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'ZD620d'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> zd62x/AwariaGlowicy`; lista filmów serii: `ZT_KAT=zd62x node scripts/zt-seria.mjs` (pisze `src/zd62x/Seria.ts`).
**Źródła:** ZD620 User Guide i ZD621 User Guide (Zebra): komunikat o wyłączeniu głowicy, diody STATUS i PAUZA migające naraz na czerwono, przytrzymanie zasilania przez 5 sekund, kilka minut na ostygnięcie, serwis przy powrocie objawu.

## Pomysł na ruch

- motyw: para błysków w jednym rytmie, w dwóch diodach i dwóch czerwonych kręgach, które się z nich rozchodzą
- trzeci lub kolejny błysk, równo co sekundę, zalewa cały kadr na czerwono
- rytm prowadzi film aż do wyłączenia, gaśnie razem z ekranem, a stygnięcie jest ciche i bez rytmu
- zielone zalanie i GOTOWE pół sekundy po starcie sceny 7, potem etykieta próbna
- na końcu wraca dokładnie ta sama para błysków i drugie czerwone zalanie: znak, że czas na serwis

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy w twojej drukarce Zebra ZD620d dwie diody migają naraz na czerwono? | dwie diody migają naraz na czerwono od pierwszej sekundy, z każdej rozchodzi się czerwony krąg; kolejny błysk zalewa kadr na czerwono: „dwie diody migają naraz” |
| 0:06 | Na ekranie jest komunikat „Printhead Shutdown”. To znaczy: drukarka sama wyłączyła głowicę. | ekran z bliska: PRINTHEAD SHUTDOWN, PRINTING HALTED; potem na czerwonym tle GŁOWICA WYŁĄCZONA |
| 0:12,5 | Głowica jest mocno przegrzana albo zepsuło się jej zasilanie. Nie dotykaj jej, bo może poparzyć. | pokrywa w górę, rozżarzona linia, „mocno przegrzana”; na schemacie obok pęka przewód zasilania głowicy; znak zakazu: „nie dotykaj głowicy”, „może poparzyć” |
| 0:18,5 | Przytrzymaj przycisk zasilania przez pięć sekund. Poczekaj, aż wszystko zgaśnie. | przytrzymanie przycisku zasilania, liczby od 1 do 5, kręgi biją dalej, ostatni błysk gaśnie razem z ekranem: „poczekaj, aż wszystko zgaśnie” |
| 0:23,5 | Daj drukarce kilka minut, żeby ostygła. | cisza: żar gaśnie, ciepłe tło blednie, obok minutnik, „kilka minut na ostygnięcie” |
| 0:26,5 | Teraz włącz ją krótkim naciśnięciem. | pokrywa się zamyka, „włącz drukarkę”, „krótkie naciśnięcie” |
| 0:29,5 | Pierwsza dioda świeci na zielono? Wydrukuj jedną etykietę na próbę. | zielone zalanie z pierwszej diody, GOTOWE, „jedna etykieta na próbę” |
| 0:33,5 | Duże zadania dziel na mniejsze i nie stawiaj drukarki w słońcu. | pasek dwunastu etykiet dzieli się na trzy mniejsze zadania, każde zielenieje po wydrukowaniu; potem przekreślone słońce, „nie stawiaj w słońcu” |
| 0:37,5 | Te same diody wracają? Głowicy nie naprawisz sam. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | ta sama para czerwonych błysków wraca i zalewa kadr: „te same diody”, „potrzebny serwis”; plansza serwisu |

## Fakty

- STATUS i PAUZA migają na czerwono: głowica wyłączona, bo przekroczyła krytyczną temperaturę albo zawiodło jej zasilanie
- przytrzymać przycisk zasilania 5 sekund, poczekać, aż drukarka zgaśnie, dać jej kilka minut na ostygnięcie, włączyć
- jeśli objaw wraca, drukarka wymaga naprawy w serwisie
- ZD620 pokazuje PRINTHEAD SHUTDOWN; dla ZD621 Zebra nie podaje napisu, więc na ekranie jest samo czerwone tło
- schemat zasilania głowicy jest umowny; minutnik pokazuje „kilka minut” bez liczby
- dwanaście etykiet w trzech zadaniach to przykład
