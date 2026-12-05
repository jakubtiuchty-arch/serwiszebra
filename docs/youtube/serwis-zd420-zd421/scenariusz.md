# Serwis Zebra ZD420 / ZD421 – najczęstsze awarie, ceny napraw i co zrobisz sam (film-hub modelowy)

**Źródło:** prośba Jakuba z 5.12.2026: „Lecimy z kolejnym” na podstawie wpisu [serwis-drukarki-zebra-zd420-zd421-diagnostyka-naprawa](https://www.serwis-zebry.pl/blog/serwis-drukarki-zebra-zd420-zd421-diagnostyka-naprawa) i strategii hub & spoke (film główny + film o diodach + 2 Shorty).
**Format:** 16:9, 1920×1080 (plansze PNG 3840×2160), **3:20**. Tempo lektora 1,25×, −14 LUFS. Ostatnia plansza (z20) stoi 5 s po lektorze, a jej lewa połowa jest wolna na ekran końcowy.
**Plansze:** `plansze/z01.png` … `z20.png`, źródło `plansze/plansze.html`.
- Zdjęcia ZD421t, ZD421d, ZD621t, głowicy i wałka: sklep (`public/sklep_photo/urzadzenia/`, filmy o głowicy i bladym wydruku).
- Panel 5 diod: `panel-zd621.png` z filmu 1/5; `panel-glowica-otwarta.png` to ten sam panel z czerwoną STATUS i pomarańczową PAUSE (PIL).
- Etykiety z wadami: z filmów o wymianie głowicy i bladym wydruku.
**Lektor:** `lektor.mp3` — ElevenLabs Piotr, **eleven_v4**, wersja 1 z 2, tempo 1,25×. 20 scen, podział po pauzach równy (12–20 znaków/s). Lata w lektorze słownie („w dwa tysiące dwudziestym pierwszym roku”).
**Muzyka:** `muzyka.mp3` — ElevenLabs Music v2.5 (węzeł „serwis-zd420-zd421 — podkład”), −14 LUFS, w filmie 0,1 pod lektorem i 0,18 w przerwach.
**Banerek** „Subskrybuj + dzwonek” z dźwiękami na z11 (lewy dolny róg wolny). Dźwięki w `dzwieki/` (tylko lokalnie).
**Napisy:** `napisy-pl.srt`. W obrazie napisów nie ma.

## Decyzje i poprawki względem wklejonej strategii i wpisu

Fakty sprawdzone w instrukcjach Zebra ZD620/ZD420 User Guide P1131665-01EN i ZD421/ZD621 Series User Guide P1123730-07EN, katalogach części Zebra (Spare Parts List) ZD420t/d/c i ZD421t/d/c oraz na stronach wsparcia Zebra ZD420 (raport agenta w sesji 5.12).

1. **Bez osobnego filmu o diodach.** Kanał ma już „Zebra ZD421 miga na czerwono? Co oznaczają diody: 27 układów świateł” (Yrt2vvnlT7w, 27.09.2026). Drugi film byłby kanibalizacją, przed którą ostrzega sama strategia. W tym filmie: plansza z 3 układami (z08) i karta do Yrt2vvnlT7w.
2. **Reset fabryczny = PAUSE + FEED przytrzymane przy włączaniu zasilania**, puścić, gdy świeci tylko STATUS (UG420 s. 250–251, UG421 s. 295). Resetuje wszystko poza siecią. **PAUSE + FEED na włączonej drukarce = tryb diagnostyki komunikacji** (UG420 s. 252–253, UG421 s. 297) — w filmie ostrzeżenie (z11).
3. **Raport konfiguracji FEED + CANCEL 2 s** potwierdzony (UG420 s. 131, UG421 s. 288). Model i rozdzielczość są na raporcie (UG420 i UG421, rozdział o instalacji sterownika: „The model and resolution are listed on the printer configuration label”).
4. **Głowice i wałki ZD420 ≠ ZD421**, a wersje d, t i c mają osobne numery (katalogi części). Twierdzenie we wpisie „ZD420 i ZD421 używają tych samych głowic P1080383-001 / P1080383-002” jest błędne: -001 to głowica 203 dpi tylko do ZD420c, a -002 to pokrywa ZD420c. Strategia („te same głowice dla d i t”) też była błędna.
5. **Diody** (tabela Typical Operating Conditions): brak etykiet = STATUS czerwona + SUPPLIES czerwona; brak taśmy = STATUS czerwona + SUPPLIES miga; otwarta głowica = STATUS czerwona + PAUSE pomarańczowa (stale).
6. **ZD420 wycofana:** koniec sprzedaży 30.09.2021, koniec serwisu i wsparcia Zebra w EMEA 29.11.2024, następca ZD421 (strony wsparcia zd420t/d/c).
7. **Ceny:** nie z wklejki (głowica 430–480 / 820–850 zł) ani z wpisu (sprzeczne między sobą), tylko z cennika `/serwis-drukarek-zebra` (konserwacja 149 zł, wałek od 150 zł, mechanizm 150–280 zł, płyta od 350 zł, diagnostyka przy rezygnacji 99 zł, ekspres 299 zł) i cennika napraw na blogu (wymiana głowicy 203 dpi 520–600 zł, 300 dpi 1010–1140 zł); części i nowa ZD421t ze sklepu 5.12.2026 (głowica ZD421 203 dpi 516,55 zł, 300 dpi 1052,78 zł, wałek 81,43 zł, ZD421t 203 dpi USB od 1486,42 zł netto — poprawione 5.12 po uwadze Jakuba: wcześniej plansza miała „ok. 2100 zł” z tabeli „Cena netto od”, w której ceny zmieniają się na żywo, a 2095 zł to dziś wersja 300 dpi z Ethernetem; przy 1486 zł zdanie „mniej niż jedna trzecia” było fałszywe, stąd „mniej niż połowę”). Lektor nie czyta cen.
8. **Bez „bezpłatnej diagnostyki”** (zasada „nic za darmo”) — na planszy tylko „diagnostyka przy rezygnacji z naprawy 99 zł”.
9. **PAUSE + FEED + CANCEL nie występuje** w filmie: w ZD420 to fabryczny tryb testowy nr 2 (UG420 s. 259), w ZD421 instrukcja przeczy sama sobie (s. 123 kalibracja ręczna, s. 303 tryb testowy 2).

## Scenariusz

| Czas | Plansza | Lektor |
|---|---|---|
| 0:00–0:13 | **z01** | Czy twoja drukarka Zebra ZD420 albo ZD421 miga na czerwono, nie widzi etykiet albo drukuje blado? Zobacz najczęstsze awarie, co naprawisz sam, ile kosztuje serwis i kiedy lepiej kupić nową drukarkę. |
| 0:13–0:22 | **z02** | Zacznij od raportu konfiguracji. Przy włączonej drukarce, gdy dioda STATUS świeci na zielono, przytrzymaj przyciski wysuwu i anulowania przez dwie sekundy. |
| 0:22–0:29 | **z03** | Na raporcie sprawdzisz metodę druku, rodzaj etykiet, zaczernienie i wersję oprogramowania. Zrób mu zdjęcie, przyda się przy zgłoszeniu do serwisu. |
| 0:29–0:41 | **z04** | Awaria pierwsza i najczęstsza: drukarka nie widzi etykiet albo wysuwa puste. Zwykle wystarczy kalibracja: przytrzymaj przyciski pauzy i anulowania przez dwie sekundy. Całą kalibrację pokazujemy w osobnym filmie. |
| 0:41–0:51 | **z05** | Druga: błąd braku taśmy, choć taśma jest założona. Najczęściej taśma jest założona odwrotnie albo w ustawieniach zostało drukowanie termiczne zamiast termotransferowego. |
| 0:51–1:00 | **z06** | Trzecia: blady wydruk. Najpierw wyczyść głowicę alkoholem izopropylowym i sprawdź zaczernienie. Jeśli to nie pomaga, winny bywa zużyty wałek dociskowy. |
| 1:00–1:09 | **z07** | Czwarta: pionowe białe linie na całej długości etykiety. To wypalone punkty grzejne głowicy. Czyszczenie tu nie pomoże, głowica jest do wymiany. |
| 1:09–1:16 | **z08** | Piąta: czerwona dioda. Na ekranie widzisz trzy najczęstsze układy diod: brak etykiet, brak taśmy i otwartą głowicę. |
| 1:16–1:27 | **z09** | Jeśli drukarka zgłasza otwartą głowicę przy zamkniętej pokrywie, dociśnij pokrywę z obu stron, aż kliknie. Gdy błąd zostaje, potrzebny jest serwis. Wszystkie układy diod pokazujemy w osobnym filmie. |
| 1:27–1:38 | **z10** | Gdy ktoś przestawił ustawienia i nic nie pomaga, przywróć ustawienia fabryczne. Wyłącz drukarkę, przytrzymaj przyciski pauzy i wysuwu i włącz zasilanie. Puść je, gdy świeci tylko dioda STATUS. |
| 1:38–1:48 | **z11** | Ustawienia sieci zostaną bez zmian. Po resecie skalibruj czujnik i wydrukuj raport. Uwaga: te same przyciski na włączonej drukarce uruchamiają tryb diagnostyczny, a nie reset. |
| 1:48–1:59 | **z12** | Zamawiasz części? Głowica z ZD420 nie pasuje do ZD421. Różne są też wałki, a nawet głowice wersji termicznej, termotransferowej i z taśmą w kartridżu. |
| 1:59–2:05 | **z13** | Dlatego zawsze podawaj pełny symbol drukarki z naklejki, razem z literą na końcu, i rozdzielczość z raportu konfiguracji. |
| 2:05–2:15 | **z14** | W ZD421 głowicę i wałek wymienisz sam, bez narzędzi. Oryginalne części zamówisz w naszym sklepie na serwis-zebry.pl. Link masz w opisie. |
| 2:15–2:24 | **z15** | Ile kosztuje naprawa w serwisie? Na ekranie widzisz poglądowe ceny netto, według stanu na grudzień 2026 roku. Wiążącą wycenę dostaniesz przed naprawą. |
| 2:24–2:33 | **z16** | Na wymianę głowicy dajemy sześć miesięcy gwarancji. Standardowa naprawa trwa pięć do siedmiu dni roboczych, a po wcześniejszym ustaleniu możliwy jest tryb ekspresowy. |
| 2:33–2:44 | **z17** | Naprawiać czy kupić nową? Wymiana głowicy 203 dpi kosztuje mniej niż połowę ceny nowej ZD421. Jeśli reszta drukarki jest sprawna, naprawa się opłaca. |
| 2:44–2:58 | **z18** | Pamiętaj, że Zebra zakończyła sprzedaż ZD420 w 2021 roku, a w listopadzie 2024 także serwis i wsparcie w Europie. Gdy ZD420 ma kilka usterek naraz, lepiej przejść na nową drukarkę. |
| 2:58–3:04 | **z19** | Nowe drukarki ZD421 i ZD621 znajdziesz w naszym sklepie. Link masz w opisie. |
| 3:04–3:19 | **z20** | Wolisz oddać drukarkę do serwisu? Zgłoś ją online na serwis-zebry.pl. Odbierzemy ją kurierem z całej Polski, a wycenę dostaniesz przed naprawą. Link masz w opisie. |

## Tytuł

Serwis Zebra ZD420 / ZD421 – najczęstsze awarie, ceny napraw i co zrobisz sam

Opis z rozdziałami: `opis-youtube.txt`.

**Karty (5):** z04 → kalibracja f2oB_rTq1N8, z05 → Ribbon Out uZ9yX-PrPu0, z06 → blady wydruk yZccBbO3CcE, z07 → wymiana głowicy mKDNDY1r8OA, z08 → diody ZD421 Yrt2vvnlT7w.
**Ekran końcowy:** lewa połowa z20: subskrypcja + konkretny film 8sGEOWW19oI (serwis online) + playlista „Zebra ZD421 i ZD621: poradniki po polsku”.
**Playlisty:** Zebra ZD421 i ZD621 (PLP55VnAcNXek), Drukarka Zebra drukuje źle? (PLBfeXkZJ6KdE).

**Tagi:** serwis zebra zd420, serwis zebra zd421, naprawa zebra zd421, naprawa zebra zd420, zebra zd421 problem, zebra zd421 czerwona dioda, reset zebra zd421, reset fabryczny zd420, zebra zd421 raport konfiguracji, głowica zd421, głowica zd420, cennik napraw zebra, zebra zd420 następca, zebra zd421 nie drukuje
