# Zebra GK420t: blady wydruk, kody ledwo widać

**Zlecenie:** seria „jedna usterka = jeden film” na GK420d, GK420t, GC420d i GC420t.
**Dlaczego ta usterka:** najczęstsza przyczyna to brudna głowica, a podnoszenie zaczernienia bez czyszczenia tylko przyspiesza jej zużycie; stąd kolejność: czyszczenie, sterownik, materiał, zasilacz.
**Format:** 52,5 s, 1920×1080, 60 kl./s, kompozycja `gk420t-blady-wydruk` (`wideo/src/gk420/BladyWydruk.tsx`, eksport `Gk420tBladyWydruk`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'GK420t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> gk420/BladyWydruk`; lista filmów serii: `ZT_KAT=gk420 node scripts/zt-seria.mjs` (pisze `src/gk420/Seria.ts`).
**Źródła:** instrukcje GK420d, GK420t, GC420d i GC420t (Zebra): instrukcje GK420d/t i GC420d/t: „Print Quality Problems”, „Adjusting Print Quality”, „Cleaning the Printhead”, „Attaching Power”.

## Pomysł na ruch

- ten sam kod kreskowy przez cały film: od ledwo widocznego do czarnego
- każdy kolejny krok przyciemnia kod na skali zaczernienia
- wersja „t” sprawdza taśmę barwiącą, wersja „d” rolkę etykiet
- na końcu skala cofa się na najniższe wyraźne zaczernienie

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra GK420t drukuje blado, a kody ledwo widać? | drukarka drukuje coraz bledsze etykiety, wielka nazwa modelu; żółte zalanie i BLADY WYDRUK; zbliżenie kodu, który ledwo widać |
| 0:05 | Zacznij od głowicy. Otwórz pokrywę, ale uważaj, bo głowica może być gorąca. | pokrywa w górę, taśma barwiąca zjeżdża z drukarki i głowica żarzy się na czerwono, podpis „gorąca głowica” |
| 0:10 | Patyczkiem z alkoholem przetrzyj ją od środka na zewnątrz. Potem odczekaj minutę. | głowica stygnie, patyczek z alkoholem ściera z niej brud od środka na zewnątrz, zegar odlicza minutę |
| 0:15 | Czyść głowicę po każdej rolce etykiet. | to samo ujęcie, kamera się cofa: skończona rolka etykiet wychodzi, patyczek przeciera głowicę, wchodzi nowa rolka |
| 0:18 | Dalej blado? W sterowniku podnieś zaczernienie o kilka kroków i zmniejsz prędkość druku. | monitor obok drukarki, sterownik: zaczernienie z 15 na 19, potem prędkość z 4 na 3 cale na sekundę; skala pokazuje, jak kod ciemnieje |
| 0:23,5 | Sprawdź też taśmę barwiącą. Musi pasować do etykiet. Inna farba trzyma się papieru, a inna folii. | otwarta drukarka z taśmą barwiącą, potem dwie pary: taśma do papieru na etykiecie z papieru i taśma do folii na etykiecie z folii; obie odsłaniają czarny kod |
| 0:30 | Obejrzyj zasilacz. Ma być ten, który był z drukarką. Inny może być za słaby. | tył drukarki z podłączonym zasilaczem, podpis „był z drukarką”; pod nim inny zasilacz z podpisem „za słaby” |
| 0:35 | Kreski są czarne i równe? Gotowe. Zostaw najniższe zaczernienie, przy którym druk jest wyraźny. | z drukarki wychodzą czarne, równe kody; zielone zalanie i GOTOWE; skala zaczernienia cofa się na najniższą wyraźną wartość |
| 0:41 | Dalej blado? Głowica może być zużyta. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | czerwone zalanie, druk dalej blady; zbliżenie głowicy z podpisem „zużyta głowica”; plansza serwisu |

## Fakty

- głowicę czyści się patyczkiem z alkoholem od środka na zewnątrz i czeka minutę, aż wyschnie
- głowicę czyści się przy każdej zmianie rolki
- jakość druku zależy od zaczernienia i prędkości; ustawia się najniższe zaczernienie, które daje wyraźny druk
- taśma barwiąca musi pasować do etykiet (papier albo folia)
- używać tylko zasilacza dostarczonego z drukarką
- okno sterownika ZDesigner właściwego modelu; w wersji „d” Printing mode: Direct thermal
