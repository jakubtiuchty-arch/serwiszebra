# Zebra ZT510: MEDIA OUT, a etykiety są założone

**Format:** film na YouTube, 1920 × 1080, 60 kl./s, 60,0 s, lektor PL.
**Kompozycja:** Remotion `zt510-media-out` (`wideo/src/zt510/MediaOut.tsx`, eksport `Zt510MediaOut`, zestaw `wideo/src/zt510/Zestaw.tsx`, model `wideo/src/zt510/model.ts`, wersja `'ZT510'`).
**Lektor:** `lektor.mp3` (gotowy). Muzyka: `muzyka.mp3`, `muzyka.json` bez zmian; mocne wejście muzyki w 45,5 s = zielone zalanie i napis GOTOWE. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-podglad.sh zt510/MediaOut <katalog>`, potem `zt231-render.sh <paczka> <katalog gotowych> zt510-media-out zebra-zt510-media-out` (albo całość: `zt-final.sh <katalog> <gotowe> zt510/MediaOut`); podgląd: `SERWIS=<paczka> FILM=zt510-media-out ./scripts/zt231-arkusz.sh <arkusz.jpg> 30`. Lista filmów serii: `ZT_KAT=zt510 node scripts/zt-seria.mjs` (pisze `src/zt510/Seria.ts`).
**Źródła:** ZT510 User Guide (Zebra): komunikaty i diody (s. 181, 184), zakładanie etykiet (s. 48–50), ustawianie czujników etykiet (s. 146–148), kalibracja (s. 137–138), MEDIA TYPE (s. 95), wyjmowanie i zakładanie taśmy (s. 74–78).

## Pomysł na ruch

- bohaterem jest oko górnego czujnika etykiet: szuka etykiet i jedzie w bok po szczelinie, aż stanie nad nimi,
- okrągłe okno pokazuje, co widzi oko (widok z góry na etykiety): czerwony pierścień = nic, zielony = etykieta, otwór albo przerwa; okno otwiera się i zamyka w miejscu oka, raz zajmuje cały kadr (oczami czujnika), raz przelatujemy przez nie na drugą stronę etykiety,
- kadry z przodu i z góry; głowica, trzpienie i górna rolka są wtedy podniesione ponad kadr, żeby było widać tor etykiet i czujnik (film ribbon-out pokazuje czujnik taśmy w przekroju z prawej, tu go nie ma),
- etykiety mają 5,6 cm szerokości: obok nich jest wolne miejsce, w którym stał czujnik,
- światło zmienia kolor dokładnie w chwili, gdy oko mija krawędź etykiety; razem z nim zmienia się tło,
- koniec etykiet przechodzi kolejno pod rolką napinacza, pod rolką prowadzącą i pod czujnikiem, a kamera okrąża go od tyłu do przodu,
- w menu to samo okno pokazuje biegnące etykiety: przerwa staje w celowniku, pierścień zielenieje i z niego wychodzi zielone zalanie (45,5 s, GOTOWE),
- części nie mrugają: drzwi, dźwignia, taśma, suwak i dolna część czujnika wjeżdżają lub zjeżdżają; części podniesione ponad kadr zmieniają się tylko pod pełnym przejściem kołem.

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZT510 pokazuje komunikat MEDIA OUT, a etykiety są założone? | druk staje w pół etykiety; STATUS i SUPPLIES zapalają się na czerwono, ekran MEDIA OUT / LOAD MEDIA; czerwone zalanie z ekranu, słowo MEDIA OUT; drzwi w górę, „etykiety są” |
| 0:06 | Drukarka nie widzi etykiet. Zwykle czujnik stoi obok nich albo etykiety idą złą drogą. | oczami czujnika: pod okiem pusto, etykiety leżą obok; kadr zwęża się do okrągłego okna, widać suwak i wiązkę obok etykiet; potem etykiety idące nad rolkami i nad czujnikiem |
| 0:12 | Podnieś pokrywę, obróć dźwignię do góry i wyjmij taśmę barwiącą. | drzwi i dźwignia w górę, głowica się unosi, taśma zjeżdża z trzpieni w prawo |
| 0:16,5 | Etykiety prowadź dołem: pod rolką napinacza, pod rolką prowadzącą i pod górnym czujnikiem. | koniec etykiet przechodzi pod kolejnymi częściami, podpisy przy każdej, kamera okrąża tor |
| 0:22 | Oko czujnika jest tuż pod łbem jego śruby. Przesuń czujnik tak, żeby stał nad etykietami. | suwak rozsuwa się w górę: śruba, suwak, oko ze światłem; po złożeniu czujnik jedzie szczeliną w bok, w oknie wjeżdża krawędź etykiety, pierścień zmienia się na zielony |
| 0:27,5 | Etykiety z otworem? Ustaw oko dokładnie nad otworem. Dolną część czujnika przesuń pod górną. | etykiety z otworem, oko dojeżdża do otworu, okno rośnie na cały kadr; przelot przez otwór pod spód: wiązka pada na pustą listwę, dolna część podjeżdża pod nią i zapala się |
| 0:33,5 | Załóż taśmę, opuść dźwignię i przytrzymaj przyciski pauzy i anulowania przez dwie sekundy. Ruszy kalibracja. | taśma wjeżdża na trzpienie, dźwignia w dół; panel: PAUSE + CANCEL 2 s, STATUS i SUPPLIES raz na żółto, PAUSE miga na żółto, LOAD BACKING / REMOVE RIBBON |
| 0:40,5 | Sprawdź też w ustawieniach rodzaj etykiet. Etykiety z przerwami to GAP/NOTCH. | plansze ekranu: HOME MENU › SETTINGS, MEDIA TYPE: CONTINUOUS › GAP/NOTCH; obok okno oka, w którym staje przerwa |
| 0:45,5 | STATUS świeci na zielono? Możesz drukować. | zielone zalanie z przerwy, GOTOWE, dioda STATUS, drukarka drukuje |
| 0:48,5 | Komunikat wraca? Czujnik może być uszkodzony. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | MEDIA OUT na czerwono; światło oka słabnie i gaśnie; plansza końcowa |

## Fakty

- MEDIA OUT / LOAD MEDIA: STATUS i SUPPLIES świecą stale na czerwono; przyczyny: etykiety założone źle, przesunięty czujnik, zły rodzaj etykiet w ustawieniach (s. 181, 184),
- czujnik przepuszczający ma dwie części, etykiety idą między nimi; ustawia się je tylko wtedy, gdy drukarka nie wykrywa etykiet, choć są założone (s. 146),
- kolejność z instrukcji: wyjąć taśmę, znaleźć górny czujnik (oko jest tuż pod łbem śruby), przesunąć go w szczelinie, znaleźć dolną część pod tylną rolką i przesunąć ją pod górną (s. 146–148),
- przy etykietach z wycięciem albo otworem czujnik ma stać dokładnie nad nim (s. 146),
- etykiety idą pod rolką napinacza, pod rolką prowadzącą i pod górnym czujnikiem (s. 49),
- kalibracja: PAUSE + CANCEL przez 2 s; STATUS i SUPPLIES migną raz na żółto, PAUSE miga na żółto; ekran LOAD BACKING / REMOVE RIBBON (s. 137–138),
- MEDIA TYPE w menu SETTINGS, wartości CONTINUOUS, GAP/NOTCH, MARK (s. 95),
- przybliżenia: dolna część czujnika (listwa i wózek z dwoma uszami) odwzorowana z rysunku na s. 148 bez wymiarów, bez przewodów; światło czujnika w rzeczywistości nie jest tak widoczne, kolor pokazuje tylko, czy czujnik widzi etykietę.

## Tytuł i tagi

`tytul.txt`, `opis-youtube.txt` – przygotowuje koordynator. Napisy: `napisy-pl.srt`.
