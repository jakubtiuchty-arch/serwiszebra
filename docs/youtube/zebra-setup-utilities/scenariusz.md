# Zebra Setup Utilities — instrukcja krok po kroku (film-hub)

**Źródło:** strategia, scenariusz (z01–z09), tytuły i opis Jakuba (29.11), sprawdzone z dokumentacją Zebra i poprawione pod prawdziwy interfejs ZSU. Wpis na blogu [Zebra Setup Utilities — poradnik](https://www.serwis-zebry.pl/blog/zebra-setup-utilities-poradnik-konfiguracja) poprawiony tego samego dnia (commit 75d26b6).
**Format:** 16:9, 3:20 (463 słów lektora + 5 s ekranu końcowego), 22 plansze `plansze/u01.png` … `u22.png` (każda ≤ ~15 s).
**Lektor:** `lektor.mp3` (ElevenLabs Piotr, eleven_v4; poprawki Jakuba 29.11: „instal” zamiast „instol”, IP → „aj pi”, SGD → „es gie de” — sceny 1, 5, 6, 7, 10, 11, 14, 16, 20 nagrane ponownie, scena 1 osobno, wersja z najmocniejszym wzniesieniem pytania ≈90 → 250 Hz; tempo 1,25×, −14 LUFS) · **Napisy:** `napisy-pl.srt`
**Banerek:** u07 (sieć i kalibracja) z dźwiękami (`dzwieki/`, tylko lokalnie) · **Modele:** u21 — 6 pól powiększanych w rytm lektora (ostatnie ZQ630 na końcu zdania).
**Zrzuty ekranu (Jakub 29.11: „musisz znaleźć filmy/ekrany w sieci” — nie ma tu Windowsa do nagrania):** `plansze/zrzuty/`
- okno główne ZSU, okno Tools (Action), ekran ZQ630 Plus — artykuł SOTI o aktualizacji firmware przez ZSU (Windows 11, wysoka rozdzielczość),
- kreator Connectivity Setup Wizard (Wired, Internal Print Server, Static, Final stream) i okno Direct Communication — artykuł Zebra 000015720 (support.zebra.com),
- kreator sterownika (Install Printer, wybór modelu, Add Port, TCP/IP 9100) — przewodnik ZT200 na docs.zebra.com.
Wszystkie zrzuty powiększone w AI (Higgsfield, ByteDance upscale 4K → 2–5× źródła; napisy sprawdzone, bez przekręceń — 29.11 Jakub: „wszystkie screeny trzeba poprawić jakość”). Czerwone ramki z artykułów usunięte (zastąpione obwódkami kanału), ścieżka pliku z nazwą użytkownika zamazana, w wersji do kalibracji podświetlenie przeniesione z „Send file” na „Calibrate media” (jak po kliknięciu). Na planszach dopisek o źródle zrzutu.

## Zmiany względem scenariusza Jakuba

1. Start jako pytanie z „Czy”: „Czy chcesz ustawić stałe IP…?”. „Darmowym programem” zostało — to program Zebry, nie nasza usługa (słowa Jakuba ze scenariusza).
2. Instalacja: instalator `.exe` z zakładki Sterowniki na serwis-zebry.pl (Jakub 29.11: „stąd ma pobierać klient”, https://www.serwis-zebry.pl/sterowniki) zamiast „archiwum .zip i Setup.exe” — plansza u02, lektor i opis.
3. Dodawanie drukarki sieciowej jak w kreatorze sterownika: Install New Printer → Install Printer → model → Add Port → IP, port 9100.
4. Stałe IP jak w kreatorze ZSU: Wired → Internal Print Server → Static → IP / maska / brama → wysłanie → **wyłącz i włącz drukarkę** → dodaj pod nowym IP (w scenariuszu: „drukarka się zrestartuje”).
5. Kalibracja: bez „idealna przy transparentnych etykietach” (kalibracja z ZSU to ta sama kalibracja co z panelu) → „bez szukania kombinacji przycisków”. Etykieta konfiguracyjna jest w zakładce **Print**, nie w Action.
6. Komendy: lektor czyta „jot u es / jot u ef / jot u en”, pełne kody na planszy; dodane ^XA^JUN^XZ (reset sieci), getvar tylko ogólnie + „gotowe komendy masz w opisie”.
7. Backup: w ZSU nie ma opcji „Store/Restore” (lista Action: Calibrate media, Load factory defaults, Reset printer, diagnostyka, Send command, Send file, Clear bluetooth bonding cache) → przed firmware „wydrukuj etykietę konfiguracyjną, żeby mieć zapis ustawień”. Firmware: załaduj etykiety → Send file → plik → Send; na końcu restart i raport konfiguracji.
8. USB: „podłącz bezpośrednio do komputera, nie do huba” zamiast „port USB 2.0”.
9. Modele: bez „ponad sto modeli” (nie znalazłem tego u Zebry) → „drukarki biurkowe, przemysłowe i mobilne, między innymi…”.
10. Koniec: „Link masz w opisie”, „pomożemy zdalnie albo odbierzemy drukarkę kurierem” — bez „bezpłatnej”.

## Scenariusz

| Czas | Plansza | Lektor |
|---|---|---|
| 0:00–0:09 | **u01** | Czy chcesz ustawić stałe IP, skalibrować drukarkę Zebra, wysłać komendę ZPL albo wgrać firmware? Zrobisz to wszystko jednym darmowym programem: Zebra Setup Utilities. |
| 0:09–0:21 | **u02** | Zacznij od instalacji na Windowsie 10 lub 11. Pobierz instalator z zakładki Sterowniki na serwis-zebry.pl. Link masz w opisie. Uruchom go jako administrator. W pakiecie są też sterowniki ZDesigner. |
| 0:21–0:31 | **u03** | Po uruchomieniu zobaczysz listę drukarek, a pod nią sześć przycisków konfiguracji. Najpierw zaznacz drukarkę na liście: przyciski działają zawsze dla zaznaczonej drukarki. |
| 0:31–0:38 | **u04** | Jak dodać drukarkę? Przez USB wystarczy ją podłączyć, włączyć i kliknąć Refresh Printer List. Pojawi się na liście sama. |
| 0:38–0:44 | **u05** | Drukarkę sieciową dodasz przyciskiem Install New Printer. Wybierz Install Printer, a potem model drukarki z listy. |
| 0:44–0:51 | **u06** | W kolejnym oknie kliknij Add Port, wpisz adres IP drukarki, zostaw port 9100 i zakończ kreator. |
| 0:51–0:58 | **u07** | Dwie najczęściej używane funkcje to sieć i kalibracja. Stałe IP sprawia, że drukarka nie zmieni adresu po restarcie routera. |
| 0:58–1:02 | **u08** | Zaznacz drukarkę i kliknij Configure Printer Connectivity. |
| 1:02–1:06 | **u09** | W kreatorze wybierz Wired, czyli kabel sieciowy, a potem Internal Print Server. |
| 1:06–1:12 | **u10** | Zaznacz Static zamiast DHCP i wpisz adres IP, maskę podsieci oraz bramę domyślną. |
| 1:12–1:21 | **u11** | Na końcu kreator pokaże gotowe komendy. Wyślij je do drukarki, a potem wyłącz ją i włącz ponownie. Po zmianie adresu dodaj drukarkę w systemie jeszcze raz, pod nowym IP. |
| 1:21–1:30 | **u12** | Druga rzecz to kalibracja czujnika z poziomu komputera, bez szukania kombinacji przycisków na drukarce. Kliknij Open Printer Tools i przejdź do zakładki Action. |
| 1:30–1:39 | **u13** | Wybierz Calibrate Media i kliknij Send. Drukarka wysunie kilka etykiet i zapamięta ich długość. Etykietę konfiguracyjną wydrukujesz w sąsiedniej zakładce Print. |
| 1:39–1:50 | **u14** | Do szybkiej diagnostyki służy przycisk Open Communication With Printer. W górnym polu wpisujesz komendę ZPL lub SGD, klikasz Send To Printer, a w dolnym widzisz odpowiedź drukarki. |
| 1:50–2:02 | **u15** | Najważniejsze komendy: ~WC drukuje etykietę konfiguracyjną, ^XA^JUS^XZ zapisuje ustawienia w pamięci, ^XA^JUF^XZ przywraca ustawienia fabryczne, a ^XA^JUN^XZ tylko ustawienia sieci. |
| 2:02–2:07 | **u16** | Adres IP i wersję firmware odczytasz komendą getvar. Gotowe komendy do skopiowania masz w opisie. |
| 2:07–2:19 | **u17** | W tej samej zakładce Action wgrasz firmware. Najpierw wydrukuj etykietę konfiguracyjną, żeby mieć zapis obecnych ustawień. Załaduj etykiety, wybierz Send file, wskaż plik firmware i kliknij Send. |
| 2:19–2:26 | **u18** | Podczas wgrywania i restartu nie wyłączaj drukarki z prądu. Na koniec drukarka sama się zrestartuje i wydrukuje raport konfiguracji. |
| 2:26–2:37 | **u19** | Co zrobić, gdy Zebra Setup Utilities nie widzi drukarki? Przy USB zainstaluj aktualny sterownik ZDesigner, zmień kabel i podłącz go bezpośrednio do komputera, a nie do huba. |
| 2:37–2:47 | **u20** | Przy połączeniu sieciowym sprawdź adres IP na etykiecie konfiguracyjnej. Komputer i drukarka muszą być w tej samej podsieci, a zapora nie może blokować portu 9100. |
| 2:47–3:02 | **u21** | Zebra Setup Utilities obsługuje drukarki biurkowe, przemysłowe i mobilne: między innymi ZD421, ZD220 i GK420, ZT411 i ZT610 oraz ZQ630. |
| 3:02–3:20 | **u22** | Jeśli drukarka mimo poprawnej konfiguracji nie łączy się z komputerem albo aktualizacja firmware została przerwana, zgłoś ją na serwis-zebry.pl. Link masz w opisie. Pomożemy zdalnie albo odbierzemy drukarkę kurierem z całej Polski. |

## Tytuł (propozycja 1 Jakuba)

Zebra Setup Utilities – instrukcja krok po kroku (instalacja, stałe IP, kalibracja, ZPL, firmware)

Opis z rozdziałami: `opis-youtube.txt`. Karty: film o sieci LAN i stałym IP (przy u08–u11), kalibracja 1/5 (przy u12). Miniaturę robi Jakub.

## Publikacja

**Wgrany 29.11.2026, zaplanowany na wtorek 1.12.2026, 9:00 (GMT+1, publiczny):** https://youtu.be/ORTmC4ThMvk — kanał TAKMA (@serwis-zebry).
**Miniatura Jakuba** (`miniatura.jpg` = `~/Downloads/zsu.png` → 1280×720: „ZEBRA SETUP UTILITIES / KONFIGURACJA DRUKARKI / USB • SIEĆ • ZPL”).
Tytuł (propozycja 1 Jakuba), opis z `opis-youtube.txt`, napisy PL, 10 tagów, polski, Nauka i technika, nie dla dzieci, bez płatnej promocji, AI: nie.
**Karty:** 0:59 → „Jak podłączyć drukarkę Zebra do sieci LAN i ustawić stałe IP (ZD411, ZD421, ZD611, ZD621)” („Stałe IP krok po kroku”), 1:23 → „Jak skalibrować drukarkę Zebra ZD421 / ZD621 / ZD620?” („Kalibracja krok po kroku”).
**Ekran końcowy:** import z „7 przyczyn”, przesunięty na 3:03–3:20 (lewa połowa u22; od 3:00 widać jeszcze planszę z modelami).
Plik HEVC 9,3 MB (305 kb/s, audio mono 64 kb/s).

**Tagi:** zebra setup utilities, zsu zebra, zebra setup utilities instrukcja, zebra setup utilities pobierz, drukarka zebra stałe ip, kalibracja drukarki zebra, komendy zpl zebra, open communication with printer, aktualizacja firmware zebra, zebra nie widzi drukarki usb
