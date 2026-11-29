# Kalibracja 3/5 — seria ZT z ekranem dotykowym (ZT411, ZT421, ZT610, ZT620)

**Źródło:** procedura od Jakuba (Menu → Print → Sensors → Manual Calibration → Start Calibration) + wpis [Kalibracja drukarki Zebra](https://www.serwis-zebry.pl/blog/kalibracja-drukarki-zebra-poradnik-krok-po-kroku), sekcja „Seria przemysłowa ZT”, „Pozycja sensora” i Power Up / Head Close Action, oraz instrukcje PL ZT411 i ZT421 (kroki kreatora). **Tekst lektora napisany przez Claude** — do Twojej akceptacji.
**Format:** 16:9, 1:53 (241 słów lektora + 5 s ekranu końcowego)
**Plansze:** `plansze/z01.png` … `z12.png` (4K) · źródło: `plansze/plansze.html` · zdjęcia ZT411 i ZT610 ze sklepu (`public/sklep_photo/urzadzenia/`), na ZT411 zaznaczone ekran, Menu, PAUSE i FEED
**Lektor:** `lektor.mp3` (ElevenLabs, głos Piotr, eleven_v4, wersja 1 z 2, tempo 1,25×, −14 LUFS) · **Napisy:** `napisy-pl.srt`
**Miniatura:** `miniatura.jpg` (1280×720) · źródło: `miniatura/plansze.html` — styl jak Twoja miniatura GK420 (żółta etykieta, „KALIBRACJA”, prawdziwe zdjęcie z podświetlonym ekranem)

## Poprawki Jakuba (28.11, wieczór)

1. **Wstęp bez listy modeli** — „Drukarka Zebra ZT wysuwa puste etykiety…” (było: wszystkie cztery modele słownie, 14 s → 8 s). Modele zostają na planszy z01 i w scenie z10.
2. **Banerek „Subskrybuj + dzwonek”** bez lektora: 0:13,8–0:18,3 na planszy z03 (ścieżka menu). Animacja w `wideo/src/BanerSubskrypcji.tsx`, czas w `sceny.json` → `baner`.
3. **Zbliżenie na przyciski i ekran:** z03 i z05 pokazują duży wycinek panelu ZT411 (`plansze/panel-zt411.png` — wycinek zdjęcia ze sklepu powiększony w AI (Higgsfield, 2 kredyty), napis „Wizards” na ekranie poprawiony ręcznie, bo AI zrobiło „Whards”).
4. **Grafika czujnika (z06)** przerobiona: dwa obrazki „✗ Czujnik na środku — znaczniki przechodzą obok” / „✓ Czujnik pod znacznikiem”, z podpisami (czujnik, czarny znacznik, szyna czujnika, kierunek etykiet).
5. **„Odbiór kurierem”** bez „bezpłatny” (lektor, plansza z12, opis) — tylko od tego filmu, poprzednich nie przerabiamy.

## Poprawki Jakuba (29.11, rano)

1. Filmy w `~/Desktop/filmy-youtube` (folder wyłączony z iCloud: xattr `com.apple.fileprovider.ignore#P`).
2. Pierwsze zdanie jako pytanie: „Czy twoja drukarka Zebra ZT wysuwa…?” — samo „Drukarka … ?” lektor czytał jak twierdzenie.
3. „w pięciu **krokach**”, nie „dotknięciach” (lektor, plansze z02/z03, miniatura, tytuł).
4. Grafika panelu ZT411 (po AI) poprawiona przez Claude na prośbę Jakuba: „Inlo” → „Idle” jak na zdjęciu, tło ekranu bez kropek, górny pasek bez uciętych napisów (skrypt jednorazowy: maska błękitu r<100, g>200, b>230 + drobinki otoczone błękitem; napis Arial Narrow Bold). Kopia w `~/Desktop/filmy-youtube/grafika-do-poprawy/`.
5. Banerek z dźwiękiem kliknięcia (Subskrybuj) i dzwonka.
6. „Wycena przed naprawą” bez „darmowa” — lektor z12 i opis.

## Sprawdzone z treścią strony

- Ścieżka Menu → Print → Sensors → Manual Calibration → Start Calibration, kroki zatwierdzane przyciskiem Next, na koniec PAUSE — wpis o kalibracji i instrukcje ZT411/ZT421.
- Kroki kreatora (otwórz głowicę, ustaw etykietę nad czujnikiem, zamknij głowicę) — instrukcja ZT411 na stronie.
- Test FEED (dokładnie jedna etykieta) — wpis o kalibracji (seria ZT).
- Ruchomy czujnik: ZT411/ZT421 regulator położenia, ZT610/ZT620 kółko regulacyjne — wpis, sekcja „Pozycja sensora”.
- Power Up Action / Head Close Action → CALIBRATE, w ZT411 i ZT421 w Menu → System → Settings — wpis o kalibracji.
- ZT610/ZT620 bez ekranu dotykowego: TOOLS → MEDIA/RIBBON CAL albo PAUSE + CANCEL 2 s — wpis i instrukcje ZT610/ZT620.
- **Pominięte:** „PAUSE + FEED + CANCEL” dla ZT411/ZT421 — jest tylko we wpisie, instrukcje tego nie mają (KONTEKST.md, otwarte sprawy).
- Jak w filmach 1/5 i 2/5: „kliknij film na ekranie” (film 5/5), „wycena przed naprawą” — bez „darmowa” (29.11: „NIC NIE MA ZA DARMO”), „Link masz w opisie”.

`wymowa.json`: Start Calibration, Next, Settings, Power Up Action, Head Close Action, CALIBRATE, TOOLS, MEDIA/RIBBON CAL.

## Scenariusz

| Czas | Plansza | Lektor |
|---|---|---|
| 0:00–0:08 | **z01** | Czy twoja drukarka Zebra ZT wysuwa puste etykiety albo przesuwa wydruk? W modelach z ekranem dotykowym kalibrację ręczną uruchomisz w pięciu krokach. |
| 0:08–0:12 | **z02** | Najpierw załóż etykiety, a przy druku termotransferowym także taśmę barwiącą. |
| 0:12–0:20 | **z03** | Na ekranie dotykowym wybierz Menu, potem Print, Sensors i Manual Calibration, a następnie dotknij Start Calibration. |
| 0:20–0:28 | **z04** | Dalej drukarka prowadzi cię krok po kroku: otwórz głowicę, ustaw etykietę nad czujnikiem i zamknij głowicę. Każdy krok zatwierdzasz przyciskiem Next. |
| 0:28–0:37 | **z05** | Drukarka przeprowadzi kalibrację. Na koniec naciśnij PAUSE, żeby wznowić drukowanie, i raz FEED — powinna wysunąć się dokładnie jedna etykieta. |
| 0:37–0:45 | **z06** | Masz wąskie etykiety albo nacięcie lub czarny znacznik poza środkiem? Ustaw ruchomy czujnik tak, żeby trafiał w przerwę, nacięcie albo znacznik. |
| 0:45–0:56 | **z07** | W ZT411 i ZT421 przesuwasz go regulatorem położenia, a w ZT610 i ZT620 kółkiem regulacyjnym. Potem powtórz kalibrację. |
| 0:56–1:10 | **z08** | Drukarki ZT mogą też kalibrować się same po włączeniu albo po zamknięciu głowicy. W ZT411 i ZT421 ustawisz to w Menu, System, Settings: w Power Up Action albo Head Close Action wybierz CALIBRATE. |
| 1:10–1:20 | **z09** | Starsze ZT610 i ZT620 bez ekranu dotykowego kalibrujesz z menu TOOLS, MEDIA/RIBBON CAL albo przytrzymując PAUSE i CANCEL przez dwie sekundy. |
| 1:20–1:29 | **z10** | Ta sama procedura działa w modelach ZT411, ZT421 oraz ZT610 i ZT620 z ekranem dotykowym. |
| 1:29–1:37 | **z11** | Drukarka dalej wysuwa puste etykiety albo zgłasza brak nośnika? Kliknij film na ekranie — pokazujemy w nim cztery przyczyny nieudanej kalibracji. |
| 1:37–1:53 | **z12** | Przy uszkodzonym czujniku lub zużytym wałku dociskowym zgłoś drukarkę do autoryzowanego serwisu na serwis-zebry.pl: odbiór kurierem i wycena przed naprawą. Link masz w opisie. |

## YouTube

**Wgrane 29.11.2026:** https://youtu.be/-2zZ8mEn7Ro — kanał TAKMA - Autoryzowany Serwis Zebra (@serwis-zebry), **zaplanowane jako publiczne 30.11.2026 17:00 (GMT+1)** (godzina od Jakuba). Tytuł niżej, opis z `opis-youtube.txt`, miniatura `miniatura.jpg` („5 KROKÓW”), napisy PL z `napisy-pl.srt`, 10 tagów z listy niżej, język polski, kategoria Nauka i technika, nie dla dzieci, bez płatnej promocji, „AI w sposób z listy YouTube”: nie. Ekran końcowy 1:32–1:52 zaimportowany z filmu 2/5: subskrypcja + film „dopasowany do widza” na lewej połowie (po publikacji 5/5 podmienić film na 5/5). Wgrany plik: HEVC 9,3 MB (570 kb/s, audio AAC 80 kb/s mono — przy 680 kb/s wychodziło 11 MB, ponad limit narzędzia), SSIM 0,996 względem renderu.

**Tytuł (propozycja, w stylu Twojego tytułu do GK420):**
Zebra ZT411 / ZT421 / ZT610 wysuwa puste etykiety? Kalibracja w 5 krokach

**Opis:** `opis-youtube.txt` (rozdziały z czasów plansz, każdy ≥ 10 s).

**Tagi:** kalibracja zebra zt411, zt411 puste etykiety, zt421 kalibracja, zt610 kalibracja, zt620 kalibracja, zebra manual calibration, zebra zt411 czujnik, zebra power up action, kalibracja drukarki zebra, zebra zt brak nośnika

**Ekran końcowy:** 20 s, film „dopasowany do widza” + subskrypcja na lewej połowie plansz z11–z12 (po publikacji 5/5 podmienić na 5/5).
