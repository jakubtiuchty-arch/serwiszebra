# Short — aktualizacja firmware Zebra: 3 błędy

**Do filmu:** Jak zaktualizować firmware drukarki Zebra? ZSU, ZDownloader, USB Host i sieć [Krok po kroku] (https://youtu.be/CS773yN9fdU, publikacja 3.12.2026 16:00)
**Źródło:** pomysł Jakuba na Shorta (30.11.2026, 35 s), sprawdzony z filmem `firmware-zebra` i dokumentacją Zebry.
**Format:** 9:16, 1080×1920, **0:44** (tempo 1,25×, 1 s na końcu), treść w strefie y 280–1520.
**Plansze:** `plansze/s01.png` … `s05.png` (2160×3840), źródło `plansze/plansze.html` (generator w scratchpadzie sesji: `firmware/short-gen.py`; okno ZSU poglądowe jak w filmie, zdjęcie ZT411 z filmu, gałęzie firmware z Link-OS 7.4 Release Notes).
**Lektor:** `lektor.mp3` (ElevenLabs, głos Piotr, **eleven_v4**, tempo 1,25×, −14 LUFS). Wzięta **wersja 2 z 2** — wersja 1 utknęła w ElevenLabs („generating” ponad 15 min). Wersja 2: 4 wyraźne pauzy między scenami (1,2–1,5 s, następna 0,5 s), tekst sprawdzony transkrypcją Scribe, pierwsze pytanie kończy się wzniesieniem głosu (~75 → 210 Hz).
**Napisy:** `napisy-pl.srt` (w obrazie napisów nie ma)

## Zmienione względem pomysłu Jakuba

1. Pierwsze zdanie to pytanie z „Czy” („Czy planujesz aktualizację…”).
2. „Brak kopii zapasowej… backup w Zebra Setup Utilities” → „brak kopii ustawień… zapisz je do pliku w Zebra Setup Utilities”: w ZSU nie ma funkcji backup/Store-Restore, jest Configure Printer Settings → Save Settings To File (Zebra 000014988, jak w filmie). Bez angielskiego „update/backup” w lektorze.
3. „Update potrafi skasować ustawienia sieci i szablony ZPL” → „może przywrócić ustawienia fabryczne, także ustawienia sieci”: Zebra pisze, że aktualizacja może przywrócić ustawienia domyślne; o kasowaniu zapisanych szablonów nie pisze.
4. Błąd 3 bez „niesformatowany pendrive powyżej 32 GB” — Zebra: pendrive FAT do 1 TB (folder Zebra/appl), limitu 32 GB nie ma. Został „plik z innego modelu” z gałęziami firmware na planszy.
5. Dodany tryb chroniony UE (Link-OS 7.4.2, drukarki kupione w UE od sierpnia 2025 — aktualizacja domyślnie zablokowana), jak w filmie.
6. Bez „Link masz w opisie” — w Shortach linki w opisie nie są klikalne; strzałka na s05 wskazuje powiązany film.

## Scenariusz

| Czas | Plansza | Lektor |
|---|---|---|
| 0:00–0:07 | **s01** | Czy planujesz aktualizację firmware w drukarce Zebra? Zobacz trzy błędy, przez które drukarki najczęściej trafiają do naszego serwisu. |
| 0:07–0:17 | **s02** | Błąd pierwszy: brak kopii ustawień. Aktualizacja może przywrócić ustawienia fabryczne, także ustawienia sieci. Dlatego najpierw zapisz je do pliku w Zebra Setup Utilities. |
| 0:17–0:25 | **s03** | Błąd drugi: aktualizacja przez Bluetooth albo wyłączenie drukarki, gdy dioda jeszcze miga. Po wysłaniu pliku daj jej nawet pięć do dziesięciu minut. |
| 0:25–0:33 | **s04** | Błąd trzeci: plik z innego modelu. Każda seria ma własną wersję firmware, więc pobierz plik dokładnie pod swoją drukarkę. |
| 0:33–0:44 | **s05** | A drukarki kupione w Unii od sierpnia 2025 mają aktualizację domyślnie zablokowaną. Jak ją odblokować i bezpiecznie wgrać firmware, zobaczysz w powiązanym filmie. |

## YouTube

**Tytuł:**
Aktualizujesz firmware w drukarce Zebra? 3 błędy, które potrafią ją zablokować #Shorts

**Wgrany 30.11.2026, publikacja piątek 4.12.2026 8:00: https://youtube.com/shorts/05v1jbI7OEk** — tytuł, opis, 8 tagów, język polski, napisy PL. Plik do wgrania: x265 1550 kb/s + AAC 96 kb/s = 9,0 MB.

**Powiązany film:** https://youtu.be/CS773yN9fdU — **podpięty jako „Podobny film” 3.12.2026 ok. 17:00** (zadanie `short-firmware-podobny-film`, po publikacji filmu 3.12.2026 16:00; wyszukiwanie „firmware” w oknie wyboru). Short po zapisie nadal „Zaplanowany”: publiczny 4.12.2026 8:00.

**Opis:** `opis-youtube.txt`

**Tagi:** aktualizacja firmware zebra, zebra firmware update, firmware drukarki zebra, zebra setup utilities, zdownloader zebra, zebra nie włącza się po aktualizacji, zebra tryb chroniony, drukarka zebra zablokowana
