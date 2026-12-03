# Film: Jak zaktualizować firmware drukarki Zebra — ZSU, ZDownloader, pendrive i sieć

**Źródło:** materiał Jakuba z 30.11.2026 (analiza wpisu, scenariusz f01–f08, 3 tytuły, opis, tagi, pomysł na Shorta). Każde zdanie sprawdzone z dokumentacją Zebry: Link-OS 7.4 Release Notes (tryb chroniony od 7.4.2, UE od 1.08.2025), PrintSecure (FTP port 21, strony www tylko do ustawień), instrukcje ZD421/ZD621, ZT411, ZD230, GK420d (etykieta konfiguracyjna, USB Host, tryb wymuszonego wgrywania), ZDownloader User Guide, artykuły 000014988 (kopia ustawień w ZSU), 000018650 (ZD410/ZD420/ZD620 forced download), 000021847, 000015738 (FTP).
**Format:** 16:9, 1920×1080, **3:10**, 17 plansz, −14 LUFS, banerek subskrypcji z dźwiękami na f13.
**Plansze:** `plansze/f01.png` … `f17.png` (źródło `plansze/plansze.html`, generator w scratchpadzie sesji `firmware/plansze-gen.py`, styl jak filmy o bladym wydruku i sterownikach). Okno Send file to prawdziwy zrzut z filmu o ZSU (źródło SOTI, podpis na planszy); okna kreatora ZSU i ZDownloadera narysowane w HTML jako ilustracje poglądowe (podpis na planszy).
**Lektor:** `lektor.mp3` (ElevenLabs, głos Piotr, **eleven_v4**, wersja 1 z 2 — w wersji 2 zginęła przerwa między f11 i f12; tempo 1,25×, −14 LUFS). Transkrypcja Scribe zgodna ze scenariuszem (nic nie wypadło). Pierwsze pytanie kończy się wzniesieniem głosu (~80 → 216 Hz). Wymowa z `wymowa.json`: ZDownloader → „zet daunloder”, ZD i ZT → „zet de i zet te”, FTP → „ef-te-pe”, appl → „apl”, pendrive → „pendrajw”, „sierpnia dwa tysiące dwudziestego piątego roku”; przyciski jak w filmach o kalibracji („fid”, „kancel”).
**Napisy:** `napisy-pl.srt` (59 napisów, w obrazie napisów nie ma).
**Plik:** `~/Desktop/filmy-youtube/firmware-zebra.mp4` (kopia sprawdzona cmp).

## Zmienione względem Twojego materiału

1. **Tryb chroniony UE (nowa scena f03).** W drukarkach z UE od sierpnia 2025 (Link-OS 7.4.2) aktualizacja firmware, FTP, strony www i pendrive (USB Mirror) są domyślnie wyłączone. Najpierw trzeba zezwolić w Zebra Nucleus Connector (kreator zabezpieczeń → Allow Firmware Updates). Karta do filmu o trybie chronionym (j23hH5QW_c8).
2. **Etykieta konfiguracyjna:** ZD420/ZD620/ZD421/ZD621 i ZT410/ZT411/ZT610 — FEED + CANCEL 2 s; GK420, ZD220, ZD230 — FEED, puść po 1 mignięciu (Twoja uwaga o ZD220/ZD230 potwierdzona).
3. **Gałęzie firmware:** nie „V84 dla wszystkich”: ZD420/620 – V84, ZD421/621 – V93, ZD220/230 – V89, ZT410 – V75, ZT411/421 – V92, ZT610 – V80/V96, GK420 – V61, GC420 – V71 (Twoja uwaga potwierdzona; poprawione też /sterowniki).
4. **Kopia ustawień:** w ZSU nie ma „Store/Restore”/„backup”. Jest Configure Printer Settings → ostatni ekran → Save Settings To File; przywrócenie — Send file (Zebra 000014988).
5. **Pendrive:** nie „FAT32, max 32 GB”. Zebra: system FAT, pamięć do 1 TB, plik w folderze `Zebra/appl`, nazwa 1–16 znaków bez podkreśleń; drukarka sama wgrywa plik i kończy komunikatem MIRROR PROCESSING FINISHED. ZD220/ZD230 nie mają portu USB Host.
6. **Sieć:** Zebra nie podaje wgrywania firmware przez stronę www drukarki — została tylko metoda FTP (`ftp IP`, Enter, `put plik.zpl`, `bye`). Bluetooth odradzany.
7. **Drukarka nie wstaje:** tryb wymuszonego wgrywania z kombinacjami według Zebry (GK420, ZD220/ZD230, ZD410/ZD420/ZD620, ZT411/ZT421), potem ZDownloader. Dla ZD421/ZD621 Zebra nie publikuje takiej kombinacji — tych modeli nie ma na planszy. W trybie chronionym tryb wymuszony kasuje dane użytkownika (podpis na planszy).
8. Pierwsze zdanie to pytanie z „Czy”; zakończenie: serwis-zebry.pl + „Link masz w opisie”, odbiór kurierem, wycena przed naprawą. Bez „darmowy/bezpłatny”.
9. Blog i /sterowniki poprawione osobno (commit c0bad9d).

## Scenariusz

| Czas | Plansza | Lektor |
|---|---|---|
| 0:00–0:09 | **f01** | Czy chcesz zaktualizować firmware w drukarce Zebra, żeby naprawić błąd albo dodać nową funkcję? Zobacz bezpieczne metody krok po kroku i czego nie robić, żeby nie zablokować drukarki. |
| 0:09–0:18 | **f02** | Najpierw złota zasada serwisu: jeśli drukarka działa stabilnie i nie potrzebujesz nowej funkcji ani poprawki bezpieczeństwa, nie aktualizuj jej na siłę. |
| 0:18–0:32 | **f03** | Uwaga na nowe drukarki Zebra kupione w Unii Europejskiej od sierpnia 2025. Aktualizacja firmware jest w nich domyślnie zablokowana przez tryb chroniony. Najpierw zezwól na nią w kreatorze zabezpieczeń Zebry. Pokazujemy to w osobnym filmie. |
| 0:32–0:48 | **f04** | Jeśli aktualizacja jest potrzebna, sprawdź obecną wersję. Wydrukuj etykietę konfiguracyjną: w drukarkach ZD i ZT przytrzymaj FEED i CANCEL przez dwie sekundy, a w GK420 i ZD220 przytrzymaj FEED i puść po jednym mignięciu. |
| 0:48–0:59 | **f05** | Wersję odczytasz też w Zebra Setup Utilities poleceniem getvar. Gotowe polecenie masz w opisie. Pobierz firmware dokładnie pod swój model, bo każda seria ma własną wersję, i rozpakuj archiwum. |
| 0:59–1:10 | **f06** | Zanim wgrasz plik, zapisz ustawienia, bo aktualizacja może przywrócić ustawienia fabryczne. W Zebra Setup Utilities uruchom kreator konfiguracji drukarki i na ostatnim ekranie zapisz ustawienia do pliku. |
| 1:10–1:22 | **f07** | Pierwsza metoda to Zebra Setup Utilities. Wybierz drukarkę, otwórz narzędzia drukarki, w zakładce akcji wybierz wysłanie pliku, wskaż plik firmware i kliknij wyślij. Drukarka sama się zrestartuje. |
| 1:22–1:34 | **f08** | Druga metoda, wygodna przy kilku drukarkach naraz, to program ZDownloader. Wykryj drukarki automatycznie, wybierz plik firmware i wyślij go do zaznaczonych drukarek. Postęp widzisz w kolumnie statusu. |
| 1:34–1:49 | **f09** | Drukarki z gniazdem na pendrive, na przykład ZD421 i ZT411, zaktualizujesz też z pendrive'a. Sformatuj go w systemie FAT i skopiuj plik firmware do folderu Zebra, a w nim do podfolderu appl, nie do głównego katalogu. |
| 1:49–2:00 | **f10** | Włóż pendrive do włączonej drukarki. Drukarka sama wgra firmware, zrestartuje się i wydrukuje etykietę konfiguracyjną. ZD220 i ZD230 nie mają takiego gniazda. |
| 2:00–2:12 | **f11** | Drukarkę sieciową zaktualizujesz też przez FTP, wysyłając plik na jej adres. W drukarkach w trybie chronionym FTP i pendrive są domyślnie wyłączone. Przez Bluetooth nie aktualizuj, bo połączenie łatwo się zrywa. |
| 2:12–2:19 | **f12** | Przy każdej metodzie, dopóki trwa wgrywanie i miga dioda, nie wyłączaj zasilania, nie odpinaj kabla i nie zamykaj programu. |
| 2:19–2:27 | **f13** | Po restarcie sprawdź nową wersję na etykiecie konfiguracyjnej, wyślij zapisany plik ustawień, skalibruj czujnik i wydrukuj etykietę testową. |
| 2:27–2:38 | **f14** | A jeśli drukarka po aktualizacji nie wstaje? Odczekaj pięć do dziesięciu minut. Potem odłącz ją od prądu na trzydzieści sekund i uruchom tryb wymuszonego wgrywania firmware. Kombinację dla swojego modelu masz na ekranie. |
| 2:38–2:48 | **f15** | W tym trybie wyślij plik jeszcze raz programem ZDownloader. Narzędzia pobierzesz z serwis-zebry.pl, a firmware ze strony wsparcia Zebry dla swojego modelu. Linki masz w opisie. |
| 2:48–2:56 | **f16** | A jeśli nie wiesz, którą wersję wybrać, albo aktualizacja została przerwana i drukarka nie wstaje, zgłoś ją do autoryzowanego serwisu Zebra. |
| 2:56–3:09 | **f17** | Pomożemy zdalnie albo odbierzemy drukarkę kurierem z całej Polski, a wycenę dostaniesz przed naprawą. Wszystko na serwis-zebry.pl. Link masz w opisie. |

## YouTube

**Tytuł:**
Jak zaktualizować firmware drukarki Zebra? ZSU, ZDownloader, USB Host i sieć [Krok po kroku]

**Opis:** `opis-youtube.txt`

**Tagi:** aktualizacja firmware zebra, jak zaktualizować firmware drukarki zebra, zebra firmware update, zdownloader zebra, zebra setup utilities firmware, zebra aktualizacja przez usb, zebra usb host firmware, zebra link-os aktualizacja, zebra nie włącza się po aktualizacji, zebra recovery mode, jak sprawdzić wersję firmware zebra, zebra backup konfiguracji, zebra zd421 firmware, zebra zt411 firmware, zebra gk420 firmware, zebra zd621 firmware, serwis drukarek zebra, serwis-zebry.pl

**Karty:** f03 (0:19) → film o trybie chronionym https://youtu.be/j23hH5QW_c8; f07 (1:11) → film o Zebra Setup Utilities https://youtu.be/ORTmC4ThMvk (publiczny od 1.12.2026 9:00).
**Ekran końcowy:** lewa połowa f17 (2:56–3:10) wolna — import z filmu „Wymiana głowicy”.
**Miniatura:** od Jakuba (30.11, „FIRMWARE 4 METODY · BACKUP + RATUNEK”), `miniatura.jpg` 1280×720.

**Wgrany 30.11.2026 na kanał TAKMA, publikacja czwartek 3.12.2026 16:00 (GMT+1): https://youtu.be/CS773yN9fdU** — tytuł, opis, 18 tagów (495/500 znaków), język polski, napisy PL, karty: 0:19 → tryb chroniony (j23hH5QW_c8), 1:11 → Zebra Setup Utilities (ORTmC4ThMvk; do 1.12 9:00 prywatny, Studio ostrzega), ekran końcowy z „Wymiany głowicy” (subskrypcja + film dopasowany do widza) przesunięty na 2:56:10–3:09:27 (sama plansza f17). Plik do wgrania: x265 320 kb/s + AAC 64 kb/s = 9,3 MB.

**Na blogu po publikacji:** osadzić film we wpisie /blog/jak-zaktualizowac-firmware-drukarki-zebra pod pierwszą ramką (pole `filmy`, `{{film:CS773yN9fdU}}`, kadr public/wideo/firmware-zebra.jpg) — robi to zadanie `blog-firmware-osadzenie-filmu` 3.12.2026 16:05. **Osadzony 3.12.2026 (commit 05d7342)** — akapit „Wolisz instrukcję na wideo (3:10)?…” i `{{film:CS773yN9fdU}}` między pierwszą ramką („📥 Chcesz zaktualizować firmware…”) a sekcją „Dlaczego warto aktualizować firmware?”, pole `filmy` (VideoObject), kadr `public/wideo/firmware-zebra.jpg` z miniatury, `updatedAt` 2026-12-03.

**Short:** `docs/youtube/short-firmware-zebra/` — https://youtube.com/shorts/05v1jbI7OEk, publikacja 4.12.2026 8:00.
