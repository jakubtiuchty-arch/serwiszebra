# Wymiana głowicy w drukarce Zebra — kiedy jest konieczna i ile kosztuje (cennik 2026)

**Źródło:** scenariusz Jakuba (gl01–gl07), tytuły, opis, tagi i pomysł na Shorta (29.11), sprawdzone z wpisem [Wymiana głowicy drukującej Zebra](https://www.serwis-zebry.pl/blog/wymiana-glowicy-drukarki-zebra-kiedy-konieczna-ile-kosztuje) i sklepem. **Ceny: ze sklepu** (decyzja Jakuba 29.11: „Ceny ze sklepu”).
**Format:** 16:9, 2:39, 15 plansz `plansze/g01.png` … `g15.png` (g14 to `g14a`; każda ≤ ~15 s poza ekranem końcowym).
**Wygląd:** etykieta wysyłkowa wyrenderowana w Labelary (203 dpi), wady nałożone w PIL: pionowe białe pasy (wypalone punkty grzejne) i blady, nierówny wydruk (`plansze/etykiety/`); zdjęcia głowicy i drukarek ze sklepu; zrzut karty produktu ZD421t ze sklepu (Playwright, 2×, cookies: „Niezbędne”).
**Lektor:** `lektor.mp3` (ElevenLabs Piotr, eleven_v4, wersja 1 z 2; pytanie na początku idzie w górę ≈77 → 206 Hz; tempo 1,25×, −14 LUFS) · **Napisy:** `napisy-pl.srt`.
**Wymowa:** „IPA” tylko na planszach (lektor: „alkohol izopropylowy”), 99% → „dziewięćdziesiąt dziewięć procent”, IT → „aj ti”, odometer.headnew → „odometer kropka hed niu”, Darkness → „darknes”, dpi → „depei” (`wymowa.json`).
**Banerek:** g05 (żywotność) z dźwiękami (`dzwieki/`, tylko lokalnie).
**Poprawki Jakuba (29.11):** lektor nie czyta cen ani listy modeli: przy g07/g08 mówi, że poglądowe ceny są na ekranie (stan na listopad 2026), że głowice do drukarek przemysłowych są droższe i że link do sklepu jest w opisie (bez wzmianki o 300/600 dpi); plansza „Ile to kosztuje?” (g07a) i plansza z listą modeli (g14) usunięte; sceny 7, 8 i 14 nagrane ponownie.

## Zmiany względem scenariusza Jakuba

1. Start jako pytanie z „Czy”: „Czy na etykietach z drukarki Zebra pojawiły się pionowe białe pasy…?”.
2. **Ceny ze sklepu** zamiast cen ze scenariusza (200–1000 zł były 2–3× za niskie: sklep 29.11: ZD220/ZD230 501 zł, ZD421/ZD621 519 zł, ZT411 1927 zł, ZT421 2124 zł, ZT610 2294 zł netto). Ceny w sklepie zmieniają się z dnia na dzień, więc w filmie „około” i zaokrąglone, z datą na planszy. Bez kolumny „z wymianą w serwisie” — w filmie „wycena przed naprawą”.
3. Modele z listy Jakuba, których głowic sklep nie ma lub są chwilowo niedostępne, wypadły z lektora: ZD420 (brak w sklepie), ZT230 (głowica ZT210/ZT220/ZT230 203 dpi niedostępna), GK420t (niedostępna; GK420d jest). Na planszy cen ZT210/ZT220/ZT230 zostało z ceną.
4. „Na darmo” → „niepotrzebnie”; „IPA” w lektorze → „alkohol izopropylowy”.
5. Head Life / Odometer: zamiast „w menu albo na etykiecie konfiguracyjnej w pozycji Head Life” — komenda SGD `! U1 getvar "odometer.headnew"` w Zebra Setup Utilities (przebieg od wymiany głowicy, wg dokumentacji Zebra); „Head Life” nie znalazłem w dokumentacji etykiety konfiguracyjnej.
6. Montaż: „podpinanie taśmy” → „wyłącz drukarkę z prądu, ostrożnie podłącz przewody głowicy, po wymianie kalibracja”.
7. „Mamy na stanie” → „zamówisz w naszym sklepie” (stany się zmieniają, film zostaje).
8. **Gwarancja na wymianę głowicy: 6 miesięcy** (Jakub 29.11; w scenariuszu i we wpisie było 12 — cennik napraw mówi 6). Plansze g14a/g15 i ostatnia scena lektora nagrane ponownie, wpis o wymianie głowicy poprawiony.
9. Ekspres 24–48 h „po wcześniejszym ustaleniu” (tak jak w FAQ wpisu: 299 zł netto, wymaga ustalenia).
10. **Poprawione na stronie (29.11, f729b20):** tabela cen we wpisie o wymianie głowicy → ceny ze sklepu (203/300/600 DPI), metaDescription „Głowice od ok. 500 zł netto”. Potem (875048c, e2f4cef) ceny wymiany głowicy w cenniku napraw, wpisach modelowych, czacie i na stronach serwisu = głowica ze sklepu + montaż.

## Scenariusz

| Czas | Plansza | Lektor |
|---|---|---|
| 0:00–0:09 | **g01** | Czy na etykietach z drukarki Zebra pojawiły się pionowe białe pasy albo przerywany kod kreskowy? Zobacz, kiedy wystarczy czyszczenie, kiedy głowica jest do wymiany i ile to realnie kosztuje. |
| 0:09–0:19 | **g02** | Najpierw szybki test, żeby nie wydawać pieniędzy niepotrzebnie. Jeśli wydruk jest tylko lekko blady albo nierówny, dokładnie wyczyść głowicę alkoholem izopropylowym 99%. |
| 0:19–0:31 | **g03** | Kiedy wymiana jest już nieunikniona? Gdy na całej długości etykiety idą pionowe białe linie, wydruk przerywa zawsze w tym samym miejscu, widzisz rysy na listwie grzejnej albo dwa, trzy dokładne czyszczenia nic nie zmieniają. |
| 0:31–0:39 | **g04** | W dziewięciu przypadkach na dziesięć pionowe białe pasy oznaczają wypalone punkty grzejne. Tego nie da się naprawić: pomoże tylko nowa głowica. |
| 0:39–0:50 | **g05** | Głowica to część eksploatacyjna. W drukarkach biurkowych wytrzymuje zwykle od jednego do dwóch milionów centymetrów wydruku, w przemysłowych od dwóch do czterech milionów, a w mobilnych od pół do jednego miliona. |
| 0:50–1:02 | **g06** | Przebieg swojej głowicy sprawdzisz w liczniku drukarki, czyli Odometer. Najszybciej w Zebra Setup Utilities: komenda getvar odometer.headnew pokaże, ile drukarka wydrukowała od wymiany głowicy. |
| 1:02–1:10 | **g07** | Ile to kosztuje? Na ekranie widzisz poglądowe ceny netto oryginalnych głowic z naszego sklepu, według stanu na listopad 2026 roku. |
| 1:10–1:16 | **g08** | Głowice do drukarek przemysłowych są droższe. Ceny się zmieniają, więc aktualną sprawdzisz w sklepie. Link masz w opisie. |
| 1:16–1:27 | **g09** | Czy warto oszczędzać na zamienniku? Zamienniki są tańsze o trzydzieści do pięćdziesięciu procent, ale nie mają gwarancji Zebra, krócej wytrzymują i mogą uszkodzić drukarkę. W firmie to pozorna oszczędność. |
| 1:27–1:38 | **g10** | Jeśli wymieniasz głowicę we własnym dziale IT lub utrzymania ruchu, oryginalne głowice Zebra do drukarek biurkowych i przemysłowych kupisz w naszym sklepie na serwis-zebry.pl. Link masz w opisie. |
| 1:38–1:49 | **g11** | Przed montażem wyłącz drukarkę z prądu, ostrożnie podłącz przewody głowicy, a po wymianie zrób kalibrację. Błąd montażu potrafi uszkodzić płytę główną, a jej naprawa to pięćset do tysiąca pięciuset złotych. |
| 1:49–2:00 | **g12** | Jak sprawić, żeby nowa głowica wytrzymała jak najdłużej? Cztery zasady. Czyść ją alkoholem izopropylowym: w biurkowych co tydzień lub dwa, w przemysłowych codziennie przy intensywnym druku. |
| 2:00–2:10 | **g13** | Unikaj najtańszych, szorstkich etykiet i zawsze dobieraj taśmę barwiącą do materiału. Nie podkręcaj bez potrzeby zaczernienia, czyli parametru Darkness, i ogranicz kurz wokół stanowiska. |
| 2:10–2:18 | **g14a** | Na serwis-zebry.pl masz dwie proste opcje. Pierwsza: oryginalną głowicę Zebra zamówisz w naszym sklepie, do drukarek biurkowych i przemysłowych. |
| 2:18–2:39 | **g15** | A jeśli wolisz pewny montaż, kalibrację i sześć miesięcy gwarancji, zgłoś drukarkę do autoryzowanego serwisu Zebra. Odbierzemy ją kurierem z całej Polski, a wycenę dostaniesz przed naprawą. Po wcześniejszym ustaleniu możliwy jest też tryb ekspresowy: dwadzieścia cztery do czterdziestu ośmiu godzin. Link masz w opisie. |

## Tytuł (propozycja 1 Jakuba)

Wymiana głowicy w drukarce Zebra – kiedy jest konieczna i ile kosztuje? [Cennik 2026]

Opis z rozdziałami: `opis-youtube.txt`. Karty do ustawienia przy wgrywaniu: film o Zebra Setup Utilities (przy g06, 0:50, komenda odometer), „Drukarka Zebra nie drukuje — 7 przyczyn” (przy g03, 0:19). Ekran końcowy: lewa połowa g15 (2:18–2:39). Miniaturę robi Jakub (prompt w jego scenariuszu).

**Tagi:** wymiana głowicy zebra, ile kosztuje wymiana głowicy zebra, białe pasy na wydruku zebra, pionowe białe linie zebra, głowica drukująca zebra cena, zużyta głowica zebra objawy, zebra printhead replacement, zebra głowica oryginał czy zamiennik, czyszczenie głowicy zebra, zebra odometer, wymiana głowicy zebra zd421, wymiana głowicy zebra zt411, wymiana głowicy zebra gk420, sklep głowice zebra, serwis drukarek zebra

## Publikacja

**Wgrany 29.11.2026, zaplanowany na czwartek 3.12.2026, 9:00 (GMT+1, publiczny):** https://youtu.be/mKDNDY1r8OA — kanał TAKMA (@serwis-zebry).
**Miniatura Jakuba** (`miniatura.jpg`: „ZEBRA / WYMIANA GŁOWICY / CENNIK 2026” + ZD421, ZT411 i głowica; 1672×941 → 1280×720).
Tytuł (propozycja 1 Jakuba), opis z `opis-youtube.txt`, napisy PL, 15 tagów (429/500), polski, nie dla dzieci, bez płatnej promocji, AI: nie.
**Karty:** 0:20 → „Drukarka Zebra nie drukuje etykiet? 7 przyczyn” („Nie drukuje? 7 przyczyn”), 0:51 → „Zebra Setup Utilities – instrukcja krok po kroku” („Poradnik ZSU krok po kroku”; film ZSU publikuje się 1.12, więc karta działa przed premierą tego filmu).
**Ekran końcowy:** import z filmu o ZSU, 2:22–2:39 (lewa połowa g15).
Plik HEVC 9,3 MB (400 kb/s, audio mono 64 kb/s). Przed wgraniem w Chrome był aktywny kanał „Jakub T.” — przełączony na TAKMA.
