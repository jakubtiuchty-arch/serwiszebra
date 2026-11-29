# Kalibracja 4/5 — seria ZT z przyciskami (ZT220, ZT230, ZT410, ZT420, ZT510)

**Źródło:** wpis [Kalibracja drukarki Zebra](https://www.serwis-zebry.pl/blog/kalibracja-drukarki-zebra-poradnik-krok-po-kroku) — sekcja „Seria przemysłowa ZT” (ZT220, ZT230, ZT410, ZT420 i ZT510), „Pozycja sensora”, FAQ „Jak skalibrować drukarkę Zebra ZT230, ZT410 lub ZT510?”, oraz instrukcje PL ZT220, ZT230 i ZT510 na stronie (`lib/polish-manuals.ts`). **Tekst lektora napisany przez Claude** — do Twojej akceptacji.
**Format:** 16:9, 1:50 (253 słów lektora + 5 s ekranu końcowego)
**Plansze:** `plansze/t01.png` … `t13.png` (4K) · źródło: `plansze/plansze.html` · zdjęcia ZT510 ze sklepu (`public/sklep_photo/urzadzenia/`) — ZT230, ZT410 i ZT420 nie mają zdjęć w sklepie; ZT510 ma taki sam panel jak ZT410/ZT420.
**Zbliżenie panelu:** `plansze/panel-zt510.png` — wycinek `zt510_3` (x 287–499, y 272–708) powiększony w AI (Higgsfield, 2 kredyty), potem poprawione przekręcone napisy: „2UDIU2 RAL23…” → STATUS PAUSE DATA SUPPLIES NETWORK, „6K” → OK, „PAUIE HED CANIEL” → PAUSE FEED CANCEL, „ZTS10” → ZT510; numer firmware z wyświetlacza usunięty (zostaje PRINTER READY). Skrypt jednorazowy w scratchpadzie (`popraw-panel510.py`).
**Lektor:** `lektor.mp3` (ElevenLabs, głos Piotr, eleven_v4, wersja 1 z 2, tempo 1,25×, −14 LUFS); pytanie na początku: głos idzie w górę (ok. 93 → 202 Hz); scena 1 nagrana ponownie 29.11 („W modelach ZT…”) · **Napisy:** `napisy-pl.srt`
**Banerek:** na t02 (start kalibracji), z dźwiękiem kliknięcia i dzwonka (Epidemic Sound, `dzwieki/` — tylko lokalnie)
**Miniatura:** `miniatura.jpg` (1280×720) · źródło: `miniatura/plansze.html` — styl jak 3/5, zbliżenie panelu z podświetlonymi PAUSE i CANCEL

## Poprawki Jakuba (29.11)

1. „W modelach z przyciskami” → **„W modelach ZT”** (scena 1 nagrana ponownie, `lektor-podmien.py`).
2. **Modele w osobnych polach, po kolei lekko się powiększają** (t01, t08, t11, t13): pola mają `data-anim` w `plansze.html`, `wideo/scripts/elementy-png.mjs` zapisuje je jako przezroczyste PNG w `plansze/anim/` i dopisuje `elementy` do sceny, `Film.tsx` powiększa je kolejno do 1,25× (ok. 1,3 s każde), rozłożone na czas mowy w scenie: pierwsze ~1 s po początku, ostatnie dokładnie gdy lektor kończy (druga poprawka 29.11: „za mało się powiększa i za szybko”).

## Sprawdzone z treścią strony

- **PAUSE + CANCEL przez 2 s** przy gotowej drukarce — wpis (sekcja ZT i FAQ) oraz instrukcje ZT220, ZT230, ZT510 na stronie. Instrukcje na stronie piszą wprost, że **PAUSE + FEED nie kalibruje** (tryb diagnostyczny). ⚠ Pliki `ZT220_instrukcja_PL.md` i `ZT230_instrukcja_PL.md` w katalogu głównym repo podają PAUSE + FEED — to stara wersja, strona jest poprawiona.
- 20 cm nośnika bez etykiet, sam podkład między czujnikami, bez taśmy, PAUSE; potem etykieta pod czujnikiem, taśma, zamknięcie głowicy; na koniec PAUSE i FEED (jedna etykieta) — wpis, kroki 1–6.
- ZT230, ZT410, ZT420, ZT510 — polecenia na wyświetlaczu; ZT220 bez wyświetlacza, etapy na diodach PAUSE i SUPPLIES — wpis.
- Czujnik stały 11 mm od wewnętrznej krawędzi ścieżki nośnika w ZT220, ZT230, ZT410, ZT420; ZT510 — górny w szczelinie, dolny dokładnie pod nim — wpis, „Pozycja sensora”.
- Power Up Action / Head Close Action → CALIBRATE — wpis (tabela modeli) i instrukcje ZT230, ZT510.
- „Tak samo kalibruje się … starsze ZT610 i ZT620 bez ekranu dotykowego” — FAQ wpisu.
- **Pominięte:** ścieżki menu (TOOLS / SENSORS › MEDIA/RIBBON CAL) — różnią się między modelami, a PAUSE + CANCEL działa we wszystkich pięciu.
- Zasady: pytanie z „Czy” na start, bez wyliczania modeli we wstępie, „odbiór kurierem” i „wycena przed naprawą” bez „darmowa”, „Link masz w opisie”.

## Scenariusz

Czasy z nagrania lektora. Lektor czyta z polską wymową z `docs/youtube/wymowa.json`; tabela pokazuje zapis z planszy.

| Czas | Plansza | Lektor |
|---|---|---|
| 0:00–0:09 | **t01** | Czy twoja drukarka Zebra ZT wysuwa puste etykiety albo przesuwa wydruk? W modelach ZT uruchomisz kalibrację ręczną, przytrzymując PAUSE i CANCEL. |
| 0:09–0:15 | **t02** | Drukarka musi być gotowa do pracy, z założonymi etykietami. Przytrzymaj jednocześnie PAUSE i CANCEL przez dwie sekundy. |
| 0:15–0:22 | **t03** | Otwórz głowicę i wysuń około dwudziestu centymetrów etykiet. Z tego odcinka zdejmij etykiety, żeby został sam podkład. |
| 0:22–0:31 | **t04** | Cofnij nośnik tak, żeby między czujnikami był sam podkład. Wyjmij taśmę barwiącą, zamknij głowicę i naciśnij PAUSE — drukarka zmierzy podkład. |
| 0:31–0:38 | **t05** | Otwórz głowicę i przesuń nośnik tak, żeby pod czujnikiem była etykieta. Załóż taśmę barwiącą i zamknij głowicę. |
| 0:38–0:43 | **t06** | Naciśnij PAUSE, żeby wznowić drukowanie, i raz FEED — powinna wysunąć się dokładnie jedna etykieta. |
| 0:43–0:52 | **t07** | Modele z wyświetlaczem pokazują kolejne polecenia na ekranie. ZT220 nie ma wyświetlacza, więc etapy kalibracji pokazuje diodami na panelu. |
| 0:52–1:00 | **t08** | We wszystkich tych modelach poza ZT510 czujnik jest stały: jedenaście milimetrów od wewnętrznej krawędzi ścieżki nośnika, więc nie trzeba go ustawiać. |
| 1:00–1:10 | **t09** | W ZT510 czujnik jest ruchomy. Górny przesuwasz w szczelinie nad przerwę, nacięcie albo znacznik, a dolny ustawiasz dokładnie pod nim. Potem powtórz kalibrację. |
| 1:10–1:20 | **t10** | Drukarki z wyświetlaczem mogą też kalibrować się same po włączeniu albo po zamknięciu głowicy: w ustawieniu Power Up Action albo Head Close Action wybierz CALIBRATE. |
| 1:20–1:26 | **t11** | Tak samo skalibrujesz też starsze ZT610 i ZT620 bez ekranu dotykowego. |
| 1:26–1:34 | **t12** | Drukarka dalej wysuwa puste etykiety albo zgłasza brak nośnika? Kliknij film na ekranie — pokazujemy w nim cztery przyczyny nieudanej kalibracji. |
| 1:34–1:50 | **t13** | Przy uszkodzonym czujniku lub zużytym wałku dociskowym zgłoś drukarkę do autoryzowanego serwisu na serwis-zebry.pl: odbiór kurierem i wycena przed naprawą. Link masz w opisie. |

## YouTube

**Opublikowane 29.11.2026 (od razu, publicznie — decyzja Jakuba):** https://youtu.be/n4E6Zw6AymI — kanał TAKMA - Autoryzowany Serwis Zebra (@serwis-zebry). Tytuł niżej, opis z `opis-youtube.txt` (rozdziały 0:00, 0:15, 0:37, 0:51, 1:10, 1:26), miniatura `miniatura.jpg`, napisy PL z `napisy-pl.srt`, 10 tagów z listy niżej, język polski, kategoria Nauka i technika, nie dla dzieci, bez płatnej promocji, „AI w sposób z listy YouTube”: nie. Ekran końcowy 1:29–1:49 zaimportowany z filmu 3/5 (subskrypcja + film „dopasowany do widza” na lewej połowie; po publikacji 5/5 podmienić na 5/5). Wgrany plik: HEVC 9,3 MB (590 kb/s, audio AAC 80 kb/s mono), SSIM 0,995.

**Tytuł (propozycja):**
Zebra ZT410 / ZT230 / ZT510 wysuwa puste etykiety? Kalibracja przyciskami PAUSE + CANCEL

**Opis:** `opis-youtube.txt` (rozdziały z czasów plansz, każdy ≥ 10 s).

**Tagi:** kalibracja zebra zt410, zt410 kalibracja, zt230 kalibracja, zt220 kalibracja, zt420 kalibracja, zt510 kalibracja, zebra pause cancel kalibracja, zebra zt410 puste etykiety, kalibracja drukarki zebra, zebra zt czujnik etykiet

**Ekran końcowy:** 20 s, import z filmu 3/5 (subskrypcja + film „dopasowany do widza” na lewej połowie plansz t12–t13; po publikacji 5/5 podmienić na 5/5).
