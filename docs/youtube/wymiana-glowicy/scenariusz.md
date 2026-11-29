# Wymiana głowicy w drukarce Zebra — kiedy jest konieczna i ile kosztuje (cennik 2026)

**Źródło:** scenariusz Jakuba (gl01–gl07), tytuły, opis, tagi i pomysł na Shorta (29.11), sprawdzone z wpisem [Wymiana głowicy drukującej Zebra](https://www.serwis-zebry.pl/blog/wymiana-glowicy-drukarki-zebra-kiedy-konieczna-ile-kosztuje) i sklepem. **Ceny: ze sklepu** (decyzja Jakuba 29.11: „Ceny ze sklepu”).
**Format:** 16:9, 3:06 (430 słów lektora + 5 s ekranu końcowego), 17 plansz `plansze/g01.png` … `g15.png` (+ `g07a`, `g14a`; każda ≤ ~15 s poza ekranem końcowym).
**Wygląd:** etykieta wysyłkowa wyrenderowana w Labelary (203 dpi), wady nałożone w PIL: pionowe białe pasy (wypalone punkty grzejne) i blady, nierówny wydruk (`plansze/etykiety/`); zdjęcia głowicy i drukarek ze sklepu; zrzut karty produktu ZD421t ze sklepu (Playwright, 2×, cookies: „Niezbędne”).
**Lektor:** `lektor.mp3` (ElevenLabs Piotr, eleven_v4, wersja 1 z 2; pytanie na początku idzie w górę ≈77 → 206 Hz; tempo 1,25×, −14 LUFS) · **Napisy:** `napisy-pl.srt`.
**Wymowa:** „IPA” tylko na planszach (lektor: „alkohol izopropylowy”), 99% → „dziewięćdziesiąt dziewięć procent”, IT → „aj ti”, odometer.headnew → „odometer kropka hed niu”, Darkness → „darknes”, dpi → „depei” (`wymowa.json`).
**Banerek:** g05 (żywotność) z dźwiękami (`dzwieki/`, tylko lokalnie) · **Modele:** g14 — 6 pól powiększanych w rytm lektora.
**Podział scen:** g07a/g07 i g14a/g14 rozdzielone ręcznie w `sceny.json` na pauzie między zdaniami (lektor-tempo.py tnie tylko po [long pause]); przy ponownym nagraniu tych scen podzielić je znowu.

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
| 1:02–1:08 | **g07a** | Ile to kosztuje? Podaję orientacyjne ceny netto oryginalnych głowic 203 dpi z naszego sklepu. |
| 1:08–1:19 | **g07** | Do biurkowych ZD220, ZD230 i GK420d to około pięciuset złotych, a do ZD421 i ZD621 około pięciuset dwudziestu. |
| 1:19–1:33 | **g08** | W przemysłowych: do ZT411 około tysiąca dziewięciuset trzydziestu złotych, a do ZT610 około dwóch tysięcy dwustu dziewięćdziesięciu. Głowice trzysta i sześćset dpi są droższe, a aktualną cenę zawsze sprawdzisz w sklepie. |
| 1:33–1:44 | **g09** | Czy warto oszczędzać na zamienniku? Zamienniki są tańsze o trzydzieści do pięćdziesięciu procent, ale nie mają gwarancji Zebra, krócej wytrzymują i mogą uszkodzić drukarkę. W firmie to pozorna oszczędność. |
| 1:44–1:55 | **g10** | Jeśli wymieniasz głowicę we własnym dziale IT lub utrzymania ruchu, oryginalne głowice Zebra do drukarek biurkowych i przemysłowych kupisz w naszym sklepie na serwis-zebry.pl. Link masz w opisie. |
| 1:55–2:06 | **g11** | Przed montażem wyłącz drukarkę z prądu, ostrożnie podłącz przewody głowicy, a po wymianie zrób kalibrację. Błąd montażu potrafi uszkodzić płytę główną, a jej naprawa to pięćset do tysiąca pięciuset złotych. |
| 2:06–2:17 | **g12** | Jak sprawić, żeby nowa głowica wytrzymała jak najdłużej? Cztery zasady. Czyść ją alkoholem izopropylowym: w biurkowych co tydzień lub dwa, w przemysłowych codziennie przy intensywnym druku. |
| 2:17–2:27 | **g13** | Unikaj najtańszych, szorstkich etykiet i zawsze dobieraj taśmę barwiącą do materiału. Nie podkręcaj bez potrzeby zaczernienia, czyli parametru Darkness, i ogranicz kurz wokół stanowiska. |
| 2:27–2:33 | **g14a** | Na serwis-zebry.pl masz dwie proste opcje. Oryginalną głowicę zamówisz w naszym sklepie: |
| 2:33–2:45 | **g14** | do biurkowych ZD220, ZD421 i ZD621 oraz przemysłowych ZT411, ZT421 i ZT610. |
| 2:45–3:06 | **g15** | A jeśli wolisz pewny montaż, kalibrację i sześć miesięcy gwarancji, zgłoś drukarkę do autoryzowanego serwisu Zebra. Odbierzemy ją kurierem z całej Polski, a wycenę dostaniesz przed naprawą. Po wcześniejszym ustaleniu możliwy jest też tryb ekspresowy: dwadzieścia cztery do czterdziestu ośmiu godzin. Link masz w opisie. |

## Tytuł (propozycja 1 Jakuba)

Wymiana głowicy w drukarce Zebra – kiedy jest konieczna i ile kosztuje? [Cennik 2026]

Opis z rozdziałami: `opis-youtube.txt`. Karty do ustawienia przy wgrywaniu: film o Zebra Setup Utilities (przy g06, komenda odometer), „Drukarka Zebra nie drukuje — 7 przyczyn” (przy g03). Miniaturę robi Jakub (prompt w jego scenariuszu).

**Tagi:** wymiana głowicy zebra, ile kosztuje wymiana głowicy zebra, białe pasy na wydruku zebra, pionowe białe linie zebra, głowica drukująca zebra cena, zużyta głowica zebra objawy, zebra printhead replacement, zebra głowica oryginał czy zamiennik, czyszczenie głowicy zebra, zebra odometer, wymiana głowicy zebra zd421, wymiana głowicy zebra zt411, wymiana głowicy zebra gk420, sklep głowice zebra, serwis drukarek zebra
