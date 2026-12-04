# Skaner Zebra nie skanuje – 7 najczęstszych przyczyn (film-hub)

**Źródło:** materiał Jakuba z 3.12.2026: scenariusz s01–s08, 3 tytuły, opis i tagi, pomysł na Shorta. Wpis [skaner-zebra-nie-skanuje-diagnostyka-rozwiazania](https://www.serwis-zebry.pl/blog/skaner-zebra-nie-skanuje-diagnostyka-rozwiazania).
**Format:** 16:9, 1920×1080 (plansze PNG 3840×2160), **4:09**. Tempo lektora 1,25×, −14 LUFS. Ostatnia plansza stoi 5 s po lektorze, a jej lewa połowa jest wolna na ekran końcowy.
**Plansze:** `plansze/c01.png` … `c22.png`, źródło `plansze/plansze.html`.
- **Zdjęcia skanerów:** oficjalne zdjęcia produktowe z zebra.com (product cards 3600 px): LS2208, LI2208, DS2208, DS2278, DS4608, DS8178, DS3600, LI4278 z podstawką.
- **Rysunek USB i kody:** z instrukcji Zebra DS2208 Quick Start Guide (s. 4 i 8, 600 dpi): USB Keyboard HID, Add Enter Key, Set Factory Defaults.
- **Kod QR na telefonie:** z Labelary.
- **Okno Windows:** narysowane w HTML, poglądowe.
- Każda plansza ma podpis źródła.
**Lektor:** `lektor.mp3`.
- ElevenLabs Piotr, **eleven_v4**, wersja 1 z 2, tempo 1,25×.
- Transkrypcja Scribe zgadza się z tekstem.
- Pytanie na początku idzie w górę: ≈95 → 215 Hz na „QR?”.
- Granice scen: 21 pauz od 1,38 s, najdłuższa pominięta 0,52 s, więc podział jest pewny.
**Muzyka:** `muzyka.mp3` — ElevenLabs Music v2.5 (węzeł „skaner-nie-skanuje — podkład”).
- 4:09, wejście 1,5 s, wyciszenie 3,5 s, −14 LUFS.
- W filmie 0,1 pod lektorem i 0,18 w przerwach.
**Banerek** „Subskrybuj + dzwonek” z dźwiękami na c05: lewy dolny róg jest wolny.
**Napisy:** `napisy-pl.srt` (86). W obrazie napisów nie ma.

## Decyzje i poprawki względem materiału Jakuba

Fakty sprawdzone w instrukcjach Zebry (PRG/QSG LS2208, DS2208, DS2278, LI4278, DS36X8, DS4608, DS8178, dokumentacja 123Scan, Microsoft, artykuły Zebry). Pełny raport: notatka `skanery-weryfikacja.md` w katalogu notatek sesji.

1. **Pierwsze zdanie z „Czy”.** Bez „w trzy minuty”, bo film trwa 4:09.
2. **Sygnały dźwiękowe.**
   - Błąd transmisji to **4 długie, niskie** piknięcia z czerwoną diodą, a nie 4 krótkie.
   - 4 krótkie, wysokie oznaczają co innego: na USB, że skaner jeszcze się nie uruchomił, a w bezprzewodowym słabą baterię.
   - Słaba bateria to **4** krótkie, wysokie, nie 3.
3. **RS-232:** „komputer zwykle nie zasila”. W LS2208 zasilacz jest zawsze, w DS2208 „if required”.
4. **Czyszczenie okienka.**
   - Nie zalecamy ogólnie alkoholu izopropylowego: w **DS2208 i DS2278 Zebra go zakazuje** (łagodny płyn do naczyń albo woda utleniona).
   - W LI2208, LI4278, DS36X8, DS4608 i DS8178 alkohol 70% jest dozwolony. LS2208: chusteczka z wodą z amoniakiem.
   - Dlatego w zakazach nie ma amoniaku, tylko aceton i pryskanie na skaner.
   - Bez ceny wymiany okienka.
5. **QR.**
   - LS = laser 1D, LI = imager liniowy 1D, DS = imager 2D.
   - W DS2208 QR, Data Matrix, PDF417 i GS1 DataBar są **fabrycznie włączone**, więc lektor mówi „ktoś mógł je wyłączyć”, a nie „trzeba włączyć”.
   - 123Scan: zakładka *Symbologies*. Bez „darmowy”.
6. **Ekran telefonu:** DS2208 nie ma specjalnego trybu (Zebra: „does not require a special mode”). *Mobile Phone/Display Mode* (domyślnie Normal) mają DS8178, DS36X8 i DS4608.
7. **Tryby USB:** nazwy jak w PRG.
   - DS2208 „USB Keyboard HID”, LS2208 „USB HID Keyboard”. Pozostałe: USB CDC Host, SNAPI, OPOS.
   - Objaw „pika, ale nie wpisuje” = „not programmed for the correct host type” (Troubleshooting DS2208).
   - Lektor mówi po polsku: „kod trybu klawiatury USB”.
8. **Enter:** kod „Add Enter Key (Carriage Return/Line Feed)”. W 123Scan zakładka **Modify Data**: dokumentacja nie zna „Data Formatting”.
9. **Polskie znaki:** „Polish (214)” jest na liście *Country Codes* w DS2208 i nowszych LS2208. Nie ma go w LI4278 i starszych LS2208 (tam Keypad Emulation). Lektor mówi „kod dla Polski na liście kodów krajów”.
10. **Bluetooth.**
    - Sygnały jak w PRG: niski-wysoki = połączono, wysoki-niski = rozłączono, długi niski + długi wysoki = poza zasięgiem.
    - Parowanie kodem z podstawki albo przez włożenie skanera.
    - Zasięg podany per model. Zamiast „metalowe regały, Wi-Fi 2,4 GHz”: „regały, ściany i inne urządzenia radiowe”, jak w PRG.
11. **Windows.**
    - Ścieżkę opisuje Microsoft, bez „Zebra zaleca”.
    - Dodane selektywne wstrzymywanie USB (Zebra 000018492).
    - Polskie etykiety zweryfikowane tylko ze źródeł, nie z ekranu Windows 11.
12. **Reset.**
    - Kod **Set Factory Defaults**; Restore Defaults wraca do ustawień użytkownika, stary LS2208 ma Set All Defaults.
    - **Usunięta ścieżka „123Scan → Actions → Load Defaults”**, której nie ma w dokumentacji Zebry.
    - Po resecie może być potrzebne ponowne parowanie.
13. **Stała czerwona dioda na podstawce** to nigdy nie jest ładowanie: zużyta bateria, wstępne ładowanie albo tryb serwisowy lub błąd. Dlatego „najpierw sprawdź baterię”, a nie od razu „usterka”.
14. **Bez sklepu:** sklep nie sprzedaje skanerów, kabli ani baterii do skanerów (są tylko akumulatory do terminali). Zamiast kafelka sklepu na c22 jest serwis i instrukcje po polsku. Bez numerów kabli CBA-U01/U21.
15. **Bez cen:** ceny na stronie są sprzeczne.
    - Wpis: kabel od 80 zł, czyszczenie od 100 zł, okienko od 150 zł, moduł 200–600 zł.
    - /serwis-skanerow-zebra: moduł od 300 zł, okno od 100 zł, czyszczenie od 89 zł.
    - Do ujednolicenia.
16. **Lektor nie wymienia listy modeli**, tylko mówi „skanery widoczne na ekranie” (zasada z 3.12).
17. **„Wycena w 24 h” → „wycena przed naprawą”** (jak w poprzednich filmach). Bez „darmowej/bezpłatnej diagnostyki”.
18. **Wymowa** w `wymowa.json`: 123Scan, QR, Data Matrix, PDF417, RS-232, LS/LI/DS, COM, Excelu, Wi-Fi.
19. **Numery modeli cyframi** (Jakub 3.12 po obejrzeniu: „DS dwa dwa zero osiem, dwa dwa siedem osiem — tak czytaj”): DS2208 → „de es dwa dwa zero osiem” zamiast „dwa tysiące dwieście osiem”. Sceny c07, c09 i c10 nagrane ponownie (ElevenLabs, generacja A1M6qmWw0GP5dzb33SvP) i wstawione przez `lektor-podmien.py`; reszta lektora bez zmian. Czasy scen przesunęły się najwyżej o 0,22 s — rozdziały, karta (3:39) i ekran końcowy (3:51) bez zmian, film 4:09.

## Scenariusz

| Czas | Plansza | Lektor |
|---|---|---|
| 0:00–0:08 | **c01** | Czy twój skaner Zebra przestał skanować, pika, ale nie wpisuje kodu, albo nie czyta kodów QR? Zobacz siedem najczęstszych przyczyn i jak je usunąć. |
| 0:08–0:19 | **c02** | Zacznij od najprostszego. Brak wiązki po naciśnięciu spustu? Wypnij i mocno dopnij kabel przy rączce skanera i w komputerze. Podłącz go prosto do portu USB w komputerze, bez rozdzielacza. |
| 0:19–0:35 | **c03** | Cztery długie, niskie piknięcia i czerwona dioda to błąd transmisji: skaner odczytał kod, ale nie przesłał danych. Zwykle winny jest luźny kabel albo złe ustawienie interfejsu. Cztery krótkie, wysokie piknięcia w skanerze na USB znaczą, że jeszcze się nie uruchomił. Odczekaj kilka sekund. |
| 0:35–0:43 | **c04** | Masz skaner na porcie szeregowym RS-232? Komputer zwykle go nie zasila, więc do gniazda na kablu trzeba podłączyć zasilacz Zebry. |
| 0:43–0:51 | **c05** | Skaner świeci, ale łapie kod dopiero za którymś razem albo tylko z bliska? Obejrzyj okienko. Kurz i tłuste ślady mocno osłabiają odczyt. |
| 0:51–1:01 | **c06** | Przetrzyj je miękką ściereczką albo chusteczką do okularów, lekko zwilżoną środkiem z instrukcji twojego modelu. Nigdy nie pryskaj płynem na skaner i nie używaj acetonu. |
| 1:01–1:11 | **c07** | Uważaj z alkoholem. W części modeli, na przykład w DS2208, Zebra go zakazuje i zaleca łagodny płyn do naczyń. Głęboko porysowane okienko wymienisz w serwisie. |
| 1:11–1:25 | **c08** | Skaner czyta zwykłe kody kreskowe, ale ignoruje kody QR? Sprawdź litery w nazwie modelu. LS to skaner laserowy, a LI liniowy. Oba czytają tylko kody jednowymiarowe, więc kodu QR nie odczytają. To nie awaria. |
| 1:25–1:41 | **c09** | Skanery DS czytają też kody QR, Data Matrix i PDF417. W popularnym DS2208 są włączone fabrycznie. Jeśli nie wchodzą, ktoś mógł je wyłączyć. Włączysz je kodem z instrukcji albo w programie Zebra 123Scan, w zakładce symbologii. |
| 1:41–1:53 | **c10** | Kod z ekranu telefonu nie wchodzi? Rozjaśnij wyświetlacz i powiększ kod. DS2208 czyta ekrany bez specjalnego trybu, a w części modeli możesz dodatkowo włączyć tryb odczytu z ekranu telefonu. |
| 1:53–2:04 | **c11** | Skaner pika jak przy dobrym odczycie, ale w Excelu albo w programie magazynowym nic się nie pojawia? Zebra wskazuje wtedy zły typ interfejsu. Do większości programów skaner musi działać jako klawiatura USB. |
| 2:04–2:14 | **c12** | Skaner mógł zostać przełączony w tryb wirtualnego portu COM albo w inny tryb dla programów kasowych. Zeskanuj z instrukcji kod trybu klawiatury USB i sprawdź, czy kabel dobrze siedzi. |
| 2:14–2:26 | **c13** | Kod wpisuje się do pola, ale kursor nie przeskakuje dalej? Brakuje Entera po kodzie. Zeskanuj z instrukcji kod dodający Enter albo ustaw go w programie 123Scan, w kreatorze konfiguracji. |
| 2:26–2:38 | **c14** | Zamiast polskich liter albo cyfr pojawiają się dziwne znaki? Ustaw w skanerze ten sam układ klawiatury co w Windows. W nowszych skanerach kod dla Polski znajdziesz na liście kodów krajów. Starsze modele polskiego układu nie mają. |
| 2:38–2:52 | **c15** | W skanerach bezprzewodowych najczęstsze są dwa problemy: brak parowania z podstawką albo rozłączanie. Zeskanuj kod parowania z naklejki na podstawce. W wielu modelach wystarczy też włożyć do niej skaner. Sygnał niski, wysoki oznacza, że połączenie jest gotowe. |
| 2:52–3:04 | **c16** | Skaner sam się rozłącza? Cztery krótkie, wysokie piknięcia po puszczeniu spustu oznaczają słabą baterię. Naładuj ją w podstawce. Zasięg skracają też regały, ściany i inne urządzenia radiowe, na przykład Wi-Fi. |
| 3:04–3:16 | **c17** | Gdy skaner znika po uśpieniu komputera, wyłącz w Windows oszczędzanie energii dla portów USB. Zrobisz to w Menedżerze urządzeń, we właściwościach głównego koncentratora USB, na karcie Zarządzanie energią. |
| 3:16–3:24 | **c18** | Nic nie pomogło albo ktoś przypadkiem zeskanował kod konfiguracyjny? Przywróć ustawienia fabryczne. Zeskanuj z instrukcji kod przywracania ustawień fabrycznych. |
| 3:24–3:34 | **c19** | Reset nie zmienia oprogramowania skanera, tylko jego ustawienia. Potem ustaw ponownie Enter po kodzie i układ klawiatury, a skaner bezprzewodowy może wymagać ponownego sparowania. |
| 3:34–3:38 | **c20** | Te kroki działają w skanerach widocznych na ekranie, od przewodowych po bezprzewodowe. |
| 3:38–3:50 | **c21** | Kiedy potrzebny jest serwis? Gdy mimo sprawnego kabla i resetu nie ma wiązki, pękł spust albo skaner miał kontakt z cieczą. Stała czerwona dioda na podstawce to nie ładowanie. Najpierw sprawdź baterię. |
| 3:50–4:09 | **c22** | Okienko, moduł skanujący i elektronikę naprawisz w naszym autoryzowanym serwisie Zebra, z odbiorem kurierem z całej Polski i wyceną przed naprawą. Wejdź na serwis-zebry.pl. Link masz w opisie. Znajdziesz tam też instrukcje skanerów po polsku. |

## YouTube

**Tytuł (propozycja 1 Jakuba, 98 znaków):**
Skaner Zebra nie skanuje? 7 najczęstszych przyczyn i jak naprawić (LS2208, DS2208, DS3608, LI4278)

**Opis:** `opis-youtube.txt`.
- Rozdziały liczone z czasów plansz; wstęp (8 s) połączony z przyczyną 1, bo rozdział krótszy niż 10 s wyłącza wszystkie.
- Bez sklepu i bez cen.

**Tagi (17, 467 znaków):** skaner zebra nie skanuje, czytnik kodów zebra nie działa, zebra ds2208 nie skanuje, zebra ls2208 nie skanuje, zebra li4278 nie skanuje, zebra ds3608 nie skanuje, skaner zebra pika ale nie wpisuje, skaner zebra nie czyta qr, zebra ls2208 kody qr, skaner zebra brak enter, zebra usb hid keyboard, reset skanera zebra, zebra 123scan konfiguracja, parowanie skanera zebra bluetooth, zebra 4 piknięcia czerwona dioda, serwis skanerów zebra, serwis-zebry.pl
- „kabel usb zebra cba-u01” zamieniony na „reset skanera zebra”, bo kabli w filmie i w sklepie nie ma.

**Karta:** c21 (3:39) → „Autoryzowany Serwis Zebra online – jak zgłosić i naprawić drukarkę krok po kroku” (https://youtu.be/8sGEOWW19oI).
**Ekran końcowy:** lewa połowa c22, od 3:51 do końca (4:09): subskrypcja + konkretny film 8sGEOWW19oI (import układu z Ribbon Out, „dopasowany do widza” zamieniony na konkretny).
**Miniatura:** od Jakuba (`miniatura.jpg`, 1280×720).

**YouTube (4.12.2026, w nocy):** HEVC 9,5 MB (230 kb/s, audio 64 kb/s), tytuł, opis z rozdziałami, 17 tagów, język polski, napisy PL, karta 3:39 → 8sGEOWW19oI (zwiastun „Jak zgłosić naprawę online?”), ekran końcowy 3:51; **zaplanowany na piątek 4.12.2026 13:00 (Jakub: „Jutro na 13:00”): https://youtu.be/Dzffe0yEvSw**. Osadzenie we wpisie: zadanie 4.12 13:05.
**Short:** `short-skaner-nie-wpisuje/`.

**Na blogu po publikacji:** osadzić film we wpisie pod pierwszą tabelą „Szybka diagnostyka”, z polem `filmy` i kadrem `public/wideo/skaner-zebra-nie-skanuje.jpg`. **Zrobione: film osadzony 4.12.2026 (commit 4e4fcb1)** — https://www.serwis-zebry.pl/blog/skaner-zebra-nie-skanuje-diagnostyka-rozwiazania.

## Wpis na blogu poprawiony (3.12.2026)

`lib/blog.ts`, wpis `skaner-zebra-nie-skanuje-diagnostyka-rozwiazania`, `updatedAt: 2026-12-03`. Treść jest teraz zgodna z filmem i instrukcjami Zebry.
- **Sygnały:**
  - błąd transmisji = 4 długie, niskie;
  - 4 krótkie, wysokie = USB jeszcze się nie uruchomił / słaba bateria;
  - 5 niskich = błąd konwersji lub formatu;
  - sekwencje Bluetooth jak w PRG.
- **Kable:** CBA-U01 do LS2208 i podstawek LI4278, CBA-U21 ekranowany do LI2208/DS4608/DS8108; DS2208: Zebra zaleca kabel ekranowany.
- **RS-232:** „komputer zwykle nie zasila”, zamiast „nie dostarcza zasilania”.
- **Czyszczenie:** środki według modelu. W DS2208/DS2278 alkohol jest zakazany. Amoniak jest wyjątkiem w LS2208.
- **Symbologie w DS2208:** QR, Data Matrix, PDF417 i GS1 DataBar są fabrycznie włączone. DS2208 nie ma trybu ekranu telefonu.
- **Tryby USB:** nazwy z PRG.
- **Sufiks Enter:** kod Add Enter Key; w 123Scan zakładka Modify Data.
- **Polskie znaki:** Polish (214) z Country Codes; brak w LI4278 i starszych LS2208 (Keypad Emulation).
- **Zasięg Bluetooth:** podany dla każdego modelu (było „LI4278 5–8 m”). Ścieżka Windows po polsku i selektywne wstrzymywanie USB.
- **Reset:** Set Factory Defaults / Restore Defaults / Set All Defaults. Usunięte „123Scan → Actions → Load Defaults”. Po resecie może być potrzebne ponowne parowanie.
- **Podstawka:** stała czerwona dioda ≠ ładowanie.
- **Ceny w FAQ:** bez zmian, choć są sprzeczne z /serwis-skanerow-zebra. Decyzja należy do Jakuba.
