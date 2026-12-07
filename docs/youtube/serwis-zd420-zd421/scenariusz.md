# Serwis Zebra ZD420 / ZD421 – najczęstsze awarie, ceny napraw i co zrobisz sam (film-hub modelowy)

**Źródło:** prośba Jakuba z 5.12.2026: „Lecimy z kolejnym” na podstawie wpisu [serwis-drukarki-zebra-zd420-zd421-diagnostyka-naprawa](https://www.serwis-zebry.pl/blog/serwis-drukarki-zebra-zd420-zd421-diagnostyka-naprawa) i strategii hub & spoke (film główny + film o diodach + 2 Shorty).
**Format:** 16:9, 1920×1080 (plansze PNG 3840×2160), **2:55** (wersja 3). Tempo lektora 1,25×, −14 LUFS. Ostatnia plansza (z20) stoi 5 s po lektorze, a jej lewa połowa jest wolna na ekran końcowy.
**Plansze:** 19 plansz w kolejności z tabeli niżej (`z01`, `z01b`, `z04`…`z11`, `z02`, `z12`…`z18`, `z20`; nazwy plików z wersji 1), źródło `plansze/plansze.html`.
- Zdjęcia ZD421t, ZD421d, ZD621t, głowicy i wałka: sklep (`public/sklep_photo/urzadzenia/`, filmy o głowicy i bladym wydruku).
- Panel 5 diod: `panel-zd621.png` z filmu 1/5; `panel-glowica-otwarta.png` to ten sam panel z czerwoną STATUS i pomarańczową PAUSE (PIL).
- Etykiety z wadami: z filmów o wymianie głowicy i bladym wydruku.
**Lektor:** `lektor.mp3` — ElevenLabs Piotr, **eleven_v4**, wersja 1 z 2, tempo 1,25×. 19 scen (z01, z01b, z02, z14 i z18 nagrane drugi raz w wersji 3, z17 w wersji 2, wklejone do starego nagrania), podział po pauzach równy (12–20 znaków/s). Lata w lektorze słownie („w dwa tysiące dwudziestym pierwszym roku”).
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

10. **Wersja 3 (5.12, analiza od Jakuba: pierwsze 10 s, 3 miejsca odpływu, jedno cięcie).** Przyjęte:
    - **Wstęp** skrócony z 13,6 s do 11,7 s i podzielony na 2 plansze: pytanie z objawami (z01, do 7,4 s) i obietnica „5 najczęstszych awarii: co naprawisz sam, ile kosztuje serwis” (nowa z01b). Pierwsza awaria startuje w 0:11 zamiast 0:29.
    - **Raport konfiguracji przeniesiony za reset** (z11 kończy się „wydrukuj raport”, z02 mówi, jak to zrobić, a z13 korzysta z rozdzielczości z raportu). Plansza z03 (pola raportu i „zrób zdjęcie dla serwisu”) wycięta.
    - **z12 bez ściany 6 numerów katalogowych:** ZD420 ≠ ZD421 i wersje t / d / c. Jeden przykładowy numer zostaje na z13.
    - **z18 krócej:** „Zebra nie wspiera już ZD420” zamiast wyliczanki lat (daty zostają na planszy). 14,2 s → 8,4 s.
    - **Wycięta z19** (nowe drukarki w sklepie) i „Link masz w opisie” z z14. Zostaje jedno CTA na końcu (z20); link do drukarek jest w opisie.
    Nieprzyjęte:
    - **Zdanie z analizy na start** („…które ogarniesz sam w dwie minuty…”): zasada Jakuba to pierwsze zdanie-pytanie z „Czy”, a „ogarniesz sam” nie jest prawdą dla białych linii i otwartej głowicy, które wymagają serwisu.
    - **5 s po ostatnim zdaniu zostaje:** to czas na ekran końcowy YouTube (zasada Jakuba z kalibracji 1/5). Na YouTube są tam elementy końcowe, a nie pusta plansza.
    - **Przenikanie plansz 0,4 s** (12 klatek) jest takie samo w całej serii. Nie zmieniane, a przejście z03 → z04 z 0:28 i tak wypadło.
11. **Boksy i listy wskakują razem z lektorem (5.12, zasada Jakuba z Shorta o resecie).** 53 elementy na z01, z01b, z05–z14, z16, z17, z18 i z20 mają `data-pojawia` — pojawiają się przy słowie, które je czyta (objawy, kroki resetu, przyczyny, diody, wersje głowic, kafelki, punkty gwarancji, punkty zgłoszenia). Czasy z transkrypcji Scribe nagrań źródłowych (pierwotne, wersja 2 z17, wersja 3), przeliczone przez tempo 1,25 na czas sceny, 0,1 s przed słowem. Bez ruchu: tabela cen z15 (lektor jej nie czyta) i tabela dat z18. Elementy, których lektor nie wymienia, wchodzą zaraz po poprzednim (z01 „Białe pionowe linie”, z16 „Oryginalne części”, z20 „Oryginalne części”).

## Scenariusz

| Czas | Plansza | Lektor |
|---|---|---|
| 0:00–0:07 | **z01** | Czy twoja Zebra ZD420 albo ZD421 nie widzi etykiet, drukuje blado albo miga na czerwono? |
| 0:07–0:11 | **z01b** | Oto pięć najczęstszych awarii, co naprawisz sam i ile kosztuje serwis. |
| 0:11–0:23 | **z04** | Awaria pierwsza i najczęstsza: drukarka nie widzi etykiet albo wysuwa puste. Zwykle wystarczy kalibracja: przytrzymaj przyciski pauzy i anulowania przez dwie sekundy. Całą kalibrację pokazujemy w osobnym filmie. |
| 0:23–0:33 | **z05** | Druga: błąd braku taśmy, choć taśma jest założona. Najczęściej taśma jest założona odwrotnie albo w ustawieniach zostało drukowanie termiczne zamiast termotransferowego. |
| 0:33–0:42 | **z06** | Trzecia: blady wydruk. Najpierw wyczyść głowicę alkoholem izopropylowym i sprawdź zaczernienie. Jeśli to nie pomaga, winny bywa zużyty wałek dociskowy. |
| 0:42–0:51 | **z07** | Czwarta: pionowe białe linie na całej długości etykiety. To wypalone punkty grzejne głowicy. Czyszczenie tu nie pomoże, głowica jest do wymiany. |
| 0:51–0:58 | **z08** | Piąta: czerwona dioda. Na ekranie widzisz trzy najczęstsze układy diod: brak etykiet, brak taśmy i otwartą głowicę. |
| 0:58–1:09 | **z09** | Jeśli drukarka zgłasza otwartą głowicę przy zamkniętej pokrywie, dociśnij pokrywę z obu stron, aż kliknie. Gdy błąd zostaje, potrzebny jest serwis. Wszystkie układy diod pokazujemy w osobnym filmie. |
| 1:09–1:20 | **z10** | Gdy ktoś przestawił ustawienia i nic nie pomaga, przywróć ustawienia fabryczne. Wyłącz drukarkę, przytrzymaj przyciski pauzy i wysuwu i włącz zasilanie. Puść je, gdy świeci tylko dioda STATUS. |
| 1:20–1:30 | **z11** | Ustawienia sieci zostaną bez zmian. Po resecie skalibruj czujnik i wydrukuj raport. Uwaga: te same przyciski na włączonej drukarce uruchamiają tryb diagnostyczny, a nie reset. |
| 1:30–1:37 | **z02** | Raport konfiguracji wydrukujesz tak: gdy dioda STATUS świeci na zielono, przytrzymaj przyciski wysuwu i anulowania przez dwie sekundy. |
| 1:37–1:48 | **z12** | Zamawiasz części? Głowica z ZD420 nie pasuje do ZD421. Różne są też wałki, a nawet głowice wersji termicznej, termotransferowej i z taśmą w kartridżu. |
| 1:48–1:54 | **z13** | Dlatego zawsze podawaj pełny symbol drukarki z naklejki, razem z literą na końcu, i rozdzielczość z raportu konfiguracji. |
| 1:54–2:03 | **z14** | W ZD421 głowicę i wałek wymienisz sam, bez narzędzi. Oryginalne części zamówisz w naszym sklepie na serwis-zebry.pl. |
| 2:03–2:12 | **z15** | Ile kosztuje naprawa w serwisie? Na ekranie widzisz poglądowe ceny netto, według stanu na grudzień 2026 roku. Wiążącą wycenę dostaniesz przed naprawą. |
| 2:12–2:21 | **z16** | Na wymianę głowicy dajemy sześć miesięcy gwarancji. Standardowa naprawa trwa pięć do siedmiu dni roboczych, a po wcześniejszym ustaleniu możliwy jest tryb ekspresowy. |
| 2:21–2:32 | **z17** | Naprawiać czy kupić nową? Wymiana głowicy 203 dpi kosztuje mniej niż połowę ceny nowej ZD421. Jeśli reszta drukarki jest sprawna, naprawa się opłaca. |
| 2:32–2:40 | **z18** | Pamiętaj, że Zebra nie wspiera już ZD420. Gdy ta drukarka ma kilka usterek naraz, lepiej przejść na nową ZD421. |
| 2:40–2:55 | **z20** | Wolisz oddać drukarkę do serwisu? Zgłoś ją online na serwis-zebry.pl. Odbierzemy ją kurierem z całej Polski, a wycenę dostaniesz przed naprawą. Link masz w opisie. |

## Tytuł

Serwis Zebra ZD420 / ZD421 – najczęstsze awarie, ceny napraw i co zrobisz sam

Opis z rozdziałami: `opis-youtube.txt`.

**Karty (5):** z04 → kalibracja f2oB_rTq1N8, z05 → Ribbon Out uZ9yX-PrPu0, z06 → blady wydruk yZccBbO3CcE, z07 → wymiana głowicy mKDNDY1r8OA, z08 → diody ZD421 Yrt2vvnlT7w.
**Ekran końcowy:** lewa połowa z20: subskrypcja + konkretny film 8sGEOWW19oI (serwis online) + playlista „Zebra ZD421 i ZD621: poradniki po polsku”.
**Playlisty:** Zebra ZD421 i ZD621 (PLP55VnAcNXek), Drukarka Zebra drukuje źle? (PLBfeXkZJ6KdE).
**Na blogu:** osadzony 7.12.2026 we wpisie serwis-drukarki-zebra-zd420-zd421-diagnostyka-naprawa pod tabelą TL;DR (commit 980ccc0).

**Tagi:** serwis zebra zd420, serwis zebra zd421, naprawa zebra zd421, naprawa zebra zd420, zebra zd421 problem, zebra zd421 czerwona dioda, reset zebra zd421, reset fabryczny zd420, zebra zd421 raport konfiguracji, głowica zd421, głowica zd420, cennik napraw zebra, zebra zd420 następca, zebra zd421 nie drukuje
