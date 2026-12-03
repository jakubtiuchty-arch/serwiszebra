# Film: Sterowniki Zebra w Windows 11 — v10 czy v5, instalacja i naprawa

**Źródło:** scenariusz Jakuba (30.11.2026, w01–w07), metadane i pomysł na Shorta. Sprawdzone z wpisem `sterowniki-zebra-windows-11-instalacja-problemy`, z Zebrą (instrukcja ZD421/ZD621 „Running the Printer Installation Wizard”; strony wsparcia GK420d i GC420d — sterownik v5; v10 dla drukarek Link-OS; ZD420/ZD620: raport konfiguracji FEED + CANCEL 2 s) i z Microsoftem (opis KB5055528 — bez problemów z drukarkami; składnia pnputil). Instalator v10 z serwis-zebry.pl: archiwum z jednym plikiem `zddriver-v1062628275-certified.exe`.
**Format:** 16:9, 1920×1080, **3:00**, 17 plansz, −14 LUFS, banerek subskrypcji z dźwiękami na w08.
**Plansze:** `plansze/w01.png` … `w17.png` (źródło `plansze/plansze.html`, generator w scratchpadzie sesji `sterowniki/plansze-gen.py`, styl jak film o bladym wydruku). Okna Windows 11 i kreatora Zebry narysowane w HTML jako ilustracje poglądowe (podpis na planszach); polskie nazwy z polskiego Windows, angielskie z kreatora Zebry.
**Lektor:** `lektor.mp3` (ElevenLabs, głos Piotr, **eleven_v4**, wersja 1 z 2, tempo 1,25×). Tylko polskie nazwy: „sterownik Zebry w wersji dziesiątej / piątej” (ZDesigner v10 / v5 na planszach), „Bufor wydruku” (Print Spooler), „Sterownik jest niedostępny” (Driver unavailable), „ogólny sterownik tekstowy” (Generic / Text Only), „port sieciowy” (Network Port), „Terminal”; polecenia tylko na planszach i w opisie. Pierwsze pytanie kończy się wzniesieniem głosu (~91 → 205 Hz).
**Napisy:** `napisy-pl.srt` (w obrazie napisów nie ma).

## Zmienione względem Twojego scenariusza

1. **Instalator v10 to nie „Setup.exe”.** W archiwum ze strony jest jeden plik `zddriver-v10…-certified.exe` — prawy klik → Uruchom jako administrator. Na ostatnim ekranie zostaje zaznaczone „Run the Printer Installation Wizard”.
2. **Kreator Zebry ma inne opcje niż w scenariuszu:** „Install Printer Driver” (nie „Install Printer”), potem „USB Port” albo „Network Port” (nie „Standard TCP/IP Port”) — według instrukcji Zebra ZD421/ZD621. Kabel USB podłącza się przy wyborze „USB Port”.
3. **KB5055528:** Microsoft w opisie tej aktualizacji nie podaje problemów z drukarkami. Lektor mówi „po aktualizacji Windows”, bez numeru łatki i bez „95% awarii” (nie da się tego potwierdzić).
4. **GK420/GC420:** „v10 ich nie obsługuje, Zebra udostępnia v5” — bez „drukarka przestaje odpowiadać” (to tylko ze strony trzeciej).
5. **`pnputil /enum-drivers | findstr "Zebra"` nie pokaże nazwy oemXX.inf** (jest w innej linii niż producent). W filmie i opisie: `Get-WindowsDriver -Online | Where-Object ProviderName -like "*Zebra*" …`, potem `pnputil /delete-driver oemXX.inf /uninstall /force`.
6. Lektor bez angielskich nazw, które mają polski odpowiednik (zasada z 30.11).
7. **Poprawki Jakuba po odsłuchu (30.11):** „tutaj dochodzi do najczęstszych pomyłek” zamiast „na tym myli się najwięcej osób”; lektor czytał „203 dp…i” i „u es be” z pauzami — „dpi” jako „de-pe-i” (Jakub: „Ma mówić 203 depei”, potem „de pe i”; „punkty na cal” i zlane „depei” odrzucone; zapis z łącznikami daje trzy sylaby z krótkimi przerwami ok. 0,07 s zamiast 0,1 s; w07 i w14 nagrane jeszcze raz), a USB omijane („odłącz drukarkę od komputera”, „pierwszą opcję”, „aktualny port drukarki”, „gniazdo kabla”, „obsługę drukowania zaznaczoną na ekranie”). Sceny w02, w04, w06, w07, w09, w12, w14, w16 nagrane ponownie (eleven_v4, wersja 1 z 2).
7. Pierwsze zdanie to pytanie z „Czy”; zakończenie: serwis-zebry.pl + „Link masz w opisie”, odbiór kurierem, wycena przed naprawą.
8. Blog poprawiony osobno (commit 3685b8d): FEED + CANCEL 2 s zamiast CANCEL 3 s (Twoja uwaga), instalator i kreator jak wyżej, KB5055528 i „95%” bez niepotwierdzonych twierdzeń, polecenie pnputil, FAQ v5/ARM.

## Scenariusz

| Czas | Plansza | Lektor |
|---|---|---|
| 0:00–0:11 | **w01** | Czy twoja drukarka Zebra nie działa w Windows 11, jest w trybie offline albo zniknęła po aktualizacji systemu? Zobacz, który sterownik wybrać, jak go zainstalować i jak naprawić najczęstsze błędy. |
| 0:11–0:24 | **w02** | Zacznij od wyboru sterownika, bo tutaj dochodzi do najczęstszych pomyłek. Do drukarek z serii ZD, ZT i mobilnych ZQ pobierz sterownik Zebry w wersji dziesiątej. Ma certyfikat Microsoftu i działa w Windows 10 i 11. |
| 0:24–0:36 | **w03** | Wyjątek to starsze drukarki, na przykład GK420 i GC420. Pełną listę masz na ekranie. Dla nich Zebra udostępnia sterownik w wersji piątej, bo wersja dziesiąta ich nie obsługuje. |
| 0:36–0:46 | **w04** | Przed instalacją odłącz drukarkę od komputera i odinstaluj stare sterowniki Zebry. Wypakuj pobrane archiwum, kliknij instalator prawym przyciskiem myszy i uruchom go jako administrator. |
| 0:46–0:55 | **w05** | Na ostatnim ekranie instalatora zostaw zaznaczone uruchomienie kreatora instalacji drukarki. W kreatorze wybierz instalację sterownika drukarki i zaakceptuj licencję. |
| 0:55–1:05 | **w06** | Teraz wybierz połączenie. Przy połączeniu kablem wybierz pierwszą opcję i dopiero wtedy podłącz drukarkę. Jeśli drukarka działa w sieci, wybierz port sieciowy, a kreator sam jej poszuka. |
| 1:05–1:18 | **w07** | Jeśli kreator zapyta o model, wskaż dokładny model i rozdzielczość głowicy, na przykład ZD421, 203 dpi. Zła rozdzielczość psuje skalę etykiet. Na koniec wydrukuj stronę testową. |
| 1:18–1:29 | **w08** | Drukarka zniknęła po aktualizacji Windows albo ma status: Sterownik jest niedostępny? Windows potrafi podmienić sterownik Zebry na własny. Pomaga czysta reinstalacja, ale najpierw usuń stare wpisy. |
| 1:29–1:39 | **w09** | Odłącz drukarkę i otwórz Menedżer urządzeń. W menu Widok włącz pokazywanie ukrytych urządzeń, a potem odinstaluj wszystkie wpisy Zebry, także obsługę drukowania zaznaczoną na ekranie. |
| 1:39–1:48 | **w10** | Potem otwórz Terminal jako administrator i usuń pakiety sterowników Zebry. Oba polecenia masz na ekranie i w opisie. Dopiero wtedy zainstaluj właściwy sterownik od nowa. |
| 1:48–1:57 | **w11** | A jeśli drukarka ma status offline, sprawdź dwie rzeczy. Najpierw uruchom ponownie usługę Bufor wydruku: w oknie Usługi albo jednym poleceniem w Terminalu. |
| 1:57–2:06 | **w12** | Potem wejdź we właściwości drukarki, w zakładkę Porty, i zaznacz aktualny port drukarki. Po przełożeniu kabla do innego gniazda Windows potrafi utworzyć nowy port. |
| 2:06–2:18 | **w13** | Drukarka drukuje krzaki albo puste etykiety? We właściwościach drukarki, w zakładce Zaawansowane, sprawdź sterownik. Jeśli widzisz ogólny sterownik tekstowy, usuń drukarkę i zainstaluj sterownik Zebry. |
| 2:18–2:30 | **w14** | Sprawdź też, czy nazwa sterownika ma właściwą rozdzielczość i język, na przykład ZD421, 203 dpi, język ZPL. Oba parametry znajdziesz na etykiecie konfiguracyjnej drukarki. |
| 2:30–2:38 | **w15** | Sterowniki Zebry w wersji dziesiątej i piątej pobierzesz z naszej strony serwis-zebry.pl. Link masz w opisie, razem z poleceniami z filmu. |
| 2:38–2:46 | **w16** | A jeśli po czystej instalacji komputer dalej nie widzi drukarki, przyczyną może być uszkodzone gniazdo kabla, karta sieciowa albo płyta główna drukarki. |
| 2:46–3:00 | **w17** | Wtedy zgłoś drukarkę do autoryzowanego serwisu Zebra na serwis-zebry.pl. Odbierzemy ją kurierem z całej Polski, a wycenę dostaniesz przed naprawą. Link masz w opisie. |

## YouTube

**Tytuł (propozycja 1 Jakuba):**
Sterowniki Zebra Windows 11 – instalacja ZDesigner v10 vs v5 i naprawa po aktualizacji

Opis z rozdziałami: `opis-youtube.txt` (rozdziały z `sceny.json`, każdy ≥ 10 s).
**Ekran końcowy:** 2:46–3:00, lewa połowa w17. Kart brak (lektor nie odsyła do innych filmów). Miniatura Jakuba: `miniatura.jpg`.

**Wgrany 30.11.2026, publikacja wtorek 1.12.2026 12:00: https://youtu.be/Lc2o_B-rxp4** — tytuł, opis z rozdziałami, 17 tagów (475/500), język polski, napisy PL, ekran końcowy 2:46–3:00 (import z filmu o wymianie głowicy). Wgrany plik skompresowany do 9,3 MB (HEVC 340 kb/s).

**Tagi:** sterowniki zebra windows 11, jak zainstalowac drukarke zebra windows 11, zebra zdesigner v10, zebra zdesigner v5, zebra gk420 sterowniki windows 11, zebra zd421 sterowniki windows 11, zebra zt411 sterowniki, zebra offline windows 11, zebra driver unavailable, zebra nie dziala po aktualizacji windows 11, kb5055528 zebra, windows 11 24h2 zebra, zebra drukuje krzaki, generic text only zebra, restart print spooler zebra, pnputil zebra, serwis drukarek zebra, serwis-zebry.pl

**Na blogu po wgraniu:** osadzić film znacznikiem `{{film:ID}}` (pole `filmy` wpisu), np. pod „Krótką odpowiedzią”. **Osadzony 1.12.2026** we wpisie /blog/sterowniki-zebra-windows-11-instalacja-problemy pod „Krótką odpowiedzią” i ramką ostrzeżenia (commit 2996108).

## Short

Zrobiony 30.11.2026: `docs/youtube/short-sterowniki-windows-11/` (0:41).
