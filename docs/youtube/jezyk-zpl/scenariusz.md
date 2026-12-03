# Język ZPL od podstaw — komendy, kody kreskowe, QR i szablony (film-przewodnik)

**Źródło:** strategia, scenariusz (zpl01–zpl08), tytuły i opis Jakuba (29.11), sprawdzone z wpisem [Język ZPL – poradnik](https://www.serwis-zebry.pl/blog/jezyk-zpl-poradnik-komendy-przyklady) i specyfikacją ZPL.
**Format:** 16:9, 3:15 (od 29.11 wieczorem; wcześniej 3:13; 457 słów lektora + 5 s ekranu końcowego), 21 plansz `plansze/p01.png` … `p21.png` (każda ≤ ~15 s; długie sceny Jakuba podzielone).
**Wygląd (wg strategii):** „kod po lewej → etykieta po prawej”: edytor w stylu VS Code z podświetlaną linią i składnią ZPL, obok **prawdziwy podgląd etykiety z Labelary** (api.labelary.com, 203 dpi) wyrenderowany z dokładnie tego kodu (`plansze/etykiety/`). Na p16 (od 29.11 wieczorem) zrzut **własnego podglądu** https://www.serwis-zebry.pl/podglad-zpl z kodem ze ściągawki (`plansze/podglad-zpl.png`, Playwright 2,5×; wcześniej zrzut labelary.com, `plansze/labelary.png`), okno ZSU Direct Communication z filmu o ZSU.
**Lektor:** `lektor.mp3` (ElevenLabs Piotr, eleven_v4, wersja 1 z 2; pytanie na początku idzie w górę ≈80 → 220 Hz; tempo 1,25×, −14 LUFS) · **Napisy:** `napisy-pl.srt` (z pełnym zapisem ^XA, ^FO…).
**Wymowa:** „daszek” raz na początku, potem same litery komend (^XA → „iks a”, ^FO → „ef o”, ^BC → „be ce”, ^SN001,1,Y → „es en, zero zero jeden, przecinek jeden, przecinek igrek”, 203 dpi → „dwieście trzy depei” (Jakub 29.11: „depei”, sceny p06–p07 nagrane ponownie)) — `wymowa.json`.
**Banerek:** p06 (DPI) z dźwiękami (`dzwieki/`, tylko lokalnie) · **Modele:** p20 — 6 pól powiększanych w rytm lektora.

## Zmiany względem scenariusza Jakuba

1. Start jako pytanie z „Czy”: „Czy chcesz drukować etykiety Zebra prosto z systemu ERP, WMS…?”.
2. Kod QR: „QA,” to **dwa ustawienia** — Q: poziom korekcji błędów, A: tryb automatyczny (w scenariuszu „przecinek włącza tryb automatyczny”, we wpisie „tryb alfanumeryczny” — poprawione na blogu).
3. Etykieta magazynowa (ściągawka z opisu): ramka `^GB400` zamiast 360 i pola od `^FO60` zamiast 50 — przy 360/50 kod kreskowy dotykał ramki, a film uczy, że kod potrzebuje marginesu. Ten sam kod w opisie, na planszach i w Labelary.
4. „Trzy komendy kontrolne” rozdzielone na dwie plansze (^PR + ^PQ, potem ^SN z ^PQ5 → 001…005).
5. Szablony: przykład z `E:` (trwała) i wspomniana `R:` (robocza); wywołanie ^XF z danymi ^FN1/^FN2 i podgląd gotowej etykiety.
6. Modele: „ZPL działa na drukarkach etykiet Zebra” (nie „na wszystkich drukarkach Zebra” — drukarki kart ZC nie używają ZPL); mobilne jako ZQ630.
7. Koniec: „Link masz w opisie”, bez „bezpłatnego”.
9. **p16 (29.11 wieczorem, Jakub: „podlinkuj to w filmie o ZPL zamiast Labelary”, „Tak, popraw film”):** zamiast „Wklej go na darmową stronę Labelary.com…” lektor mówi „Wklej go do podglądu ZPL na serwis-zebry.pl, a od razu zobaczysz etykietę w przeglądarce. Link masz w opisie.” (nagrana tylko ta scena, `lektor-podmien.py … 16`; sceny od p17 przesunięte o ok. 1,7 s). Podglądy etykiet na pozostałych planszach nadal z Labelary (podpis na planszach i w opisie).
8. **Poprawione na stronie (29.11):** wpis o ZPL — 200 dpi → **203 dpi** (tabela i przelicznik, 1 cal = 203 punkty) oraz opis prefiksu „QA,”.

## Scenariusz

| Czas | Plansza | Lektor |
|---|---|---|
| 0:00–0:12 | **p01** | Czy chcesz drukować etykiety Zebra prosto z systemu ERP, WMS albo własnej aplikacji? W niecałe cztery minuty poznasz podstawy języka ZPL: od pierwszej etykiety, przez kody kreskowe i szablony, po najczęstsze błędy. |
| 0:12–0:22 | **p02** | Każda komenda w ZPL zaczyna się od znaku daszek. Cała etykieta mieści się między komendą startu ^XA a komendą końca ^XZ. Bez nich drukarka nic nie wydrukuje. |
| 0:22–0:29 | **p03** | W środku budujesz pola. ^FO ustawia pozycję pola: pierwsza liczba to odległość od lewej krawędzi, a druga od górnej. |
| 0:29–0:37 | **p04** | ^A0 wybiera skalowalną czcionkę. Litera N to normalna orientacja, a dwie kolejne liczby to wysokość i szerokość znaków. |
| 0:37–0:42 | **p05** | ^FD otwiera treść do wydruku, a ^FS zamyka pole. Tyle wystarczy do pierwszej etykiety. |
| 0:42–0:54 | **p06** | Najważniejsza pułapka: współrzędne podajesz w punktach drukarki, a nie w milimetrach. Przy 203 dpi milimetr to osiem punktów, przy 300 dpi dwanaście, a przy 600 dpi dwadzieścia cztery. |
| 0:54–0:59 | **p07** | Dlatego ten sam kod na drukarce 300 dpi da etykietę o jedną trzecią mniejszą. |
| 0:59–1:05 | **p08** | Ramki i linie rysujesz komendą ^GB: podajesz szerokość, wysokość i grubość krawędzi. |
| 1:05–1:15 | **p09** | Kody kreskowe to komendy zaczynające się od litery B. Najpopularniejszy w logistyce Code 128 to ^BC: podajesz orientację, wysokość kodu i czy drukować cyfry pod spodem. |
| 1:15–1:19 | **p10** | Code 39 to ^B3, a EAN-13 to ^BE. |
| 1:19–1:29 | **p11** | Kod QR wstawisz komendą ^BQ. W polu ^FD przed danymi dopisz QA i przecinek: Q to poziom korekcji błędów, A to tryb automatyczny. |
| 1:29–1:38 | **p12** | Trzy komendy kontrolne przyspieszą pracę na magazynie. ^PR ustawia prędkość druku w calach na sekundę, a ^PQ liczbę kopii: ^PQ5 wydrukuje pięć etykiet. |
| 1:38–1:50 | **p13** | Trzecia to ^SN, czyli numeracja seryjna zamiast ^FD. ^SN001,1,Y razem z ^PQ5 ponumeruje etykiety od 001 do 005. |
| 1:50–2:02 | **p14** | Przy dużych ilościach nie wysyłaj za każdym razem całego projektu. Zapisz układ w pamięci drukarki komendą ^DF: w pamięci trwałej E albo w roboczej R, a zmienne miejsca oznacz polami ^FN1 i ^FN2. |
| 2:02–2:08 | **p15** | Potem system wysyła tylko krótkie wywołanie ^XF z danymi do tych pól, a drukarka drukuje od razu. |
| 2:08–2:17 | **p16** | Jak testować kod bez marnowania etykiet? Wklej go do podglądu ZPL na serwis-zebry.pl, a od razu zobaczysz etykietę w przeglądarce. Link masz w opisie. |
| 2:17–2:23 | **p17** | Gotowy kod wyślesz na drukarkę z Zebra Setup Utilities, w oknie Open Communication With Printer. |
| 2:23–2:34 | **p18** | Etykieta się nie drukuje? Sprawdź, czy na końcu jest ^XZ, a po każdym polu ^FS, czy współrzędne ^FO nie wychodzą poza etykietę i czy drukarka pracuje w trybie ZPL, a nie w starszym EPL. |
| 2:34–2:40 | **p19** | Kod kreskowy się nie skanuje? Zwiększ jego wysokość do co najmniej stu punktów i zostaw czysty margines po bokach. |
| 2:40–2:55 | **p20** | ZPL działa na drukarkach etykiet Zebra: od biurkowych ZD421, ZD621 i GK420, przez przemysłowe ZT411 i ZT610, po mobilne ZQ630. |
| 2:55–3:15 | **p21** | Gotowe przykłady etykiet magazynowych i kodów QR znajdziesz w poradniku na serwis-zebry.pl. Potrzebujesz pomocy z integracją drukarek z ERP lub WMS, szablonem albo diagnostyką? Napisz do autoryzowanego serwisu Zebra. Link masz w opisie. |

## Tytuł (propozycja 1 Jakuba)

Język ZPL od podstaw – najważniejsze komendy, kody kreskowe, QR i szablony (Zebra)

Opis z rozdziałami: `opis-youtube.txt`. Karty: film o Zebra Setup Utilities (przy p17), „Drukarka Zebra nie drukuje — 7 przyczyn” (przy p18). Miniaturę robi Jakub.

## Publikacja

**Wersja 2 (29.11.2026 wieczorem), zaplanowana na środę 2.12.2026, 9:00 (GMT+1, publiczna):** https://youtu.be/VYdq8-LKiq4 — kanał TAKMA (@serwis-zebry).
Nowe zdanie lektora na p16 i zrzut własnego podglądu (patrz „Zmiany”, pkt 9); film 3:15, sceny od p17 o ok. 1,7 s później.
**Wersja 1** (https://youtu.be/-usafOVB8-E, z Labelary.com w lektorze): ustawiona jako **prywatna**, harmonogram zdjęty, tytuł z dopiskiem „[STARA WERSJA]” — do usunięcia przez Jakuba (nie usuwałem trwale).
**Miniatura Jakuba** (`miniatura.jpg` = `~/Downloads/zpl.png` → 1280×720: „ZEBRA / PROGRAMOWANIE ETYKIET / ZPL” + kod i etykieta).
Tytuł (propozycja 1 Jakuba), opis z `opis-youtube.txt`, napisy PL, 10 tagów, polski, Nauka i technika, nie dla dzieci, bez płatnej promocji, AI: nie.
**Karty:** 2:18 → „Zebra Setup Utilities – instrukcja krok po kroku” („Poradnik ZSU krok po kroku”; do 1.12 film ZSU jest prywatny, więc karta pokaże się po jego publikacji), 2:24 → „Drukarka Zebra nie drukuje etykiet? 7 przyczyn” („Nie drukuje? 7 przyczyn”).
**Ekran końcowy:** import ze starej wersji (pierwotnie z filmu o ZSU), 2:57–3:15 (lewa połowa p21).
Plik HEVC 9,3 MB (wersja 2: 310 kb/s, audio mono 64 kb/s, SSIM 0,994; `~/Desktop/filmy-youtube/jezyk-zpl-yt.mp4`, pełna jakość `jezyk-zpl.mp4`, wersja 1 jako `jezyk-zpl-v1-labelary.mp4`).

**Tagi:** język zpl, zpl zebra, komendy zpl, zpl poradnik, programowanie etykiet zebra, zpl kod kreskowy, zpl kod qr, zpl przykłady, zebra programming language, labelary zpl
