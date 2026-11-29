# Czerwona dioda w Zebra GK420 — co oznacza mruganie i jak naprawić (film modelowy)

**Źródło:** scenariusz Jakuba (29.11.2026, d01–d07), metadane i pomysł na Shorta. Znaczenia diody sprawdzone zdanie po zdaniu z **instrukcją Zebra GK420d / GK420t**: tabela „Status Light Descriptions and Error Resolutions” i „Feed Button Modes” (docs.zebra.com + PDF gk420t-ug-en). Części sprawdzone w sklepie serwis-zebry.pl 29.11.2026 (Playwright, wyrenderowana strona).
**Format:** 16:9, 3:05 (471 słów lektora + 5 s ekranu końcowego), 20 plansz `plansze/d01.png` … `d20.png` (każda ≤ 16 s), plansza d06 na dwie sceny.
**Wygląd:** grafika panelu GK420 (tabliczka z modelem, dioda statusu, przycisk FEED) z diodą w kolorze danego sygnału i „rytmem” mignięć jako rząd kropek; zdjęcie GK420d od Jakuba (z kalibracji 2/5) z zaznaczoną diodą i FEED; ściągawka wszystkich 10 stanów (d02) ze źródłem; zdjęcie głowicy ze sklepu; zasilacz jako ilustracja (w sklepie przy zasilaczu GK420 jest zdjęcie zasilacza ZD220, więc go nie użyłem).
**Lektor:** `lektor.mp3` (ElevenLabs Piotr, eleven_v4, wersja 1 z 2; pytanie na początku idzie w górę ≈ 89 → 188 Hz; tempo 1,25×, −14 LUFS) · **Napisy:** `napisy-pl.srt` (63) · **Wymowa:** nowe „flash” → „flesz” w `wymowa.json`.
**Banerek:** d09 (z dźwiękami, `dzwieki/` tylko lokalnie) · **Modele:** d18 — 4 pola powiększane w rytm lektora.

## Zmiany względem scenariusza Jakuba

Dekoder ze scenariusza (i z wpisu na blogu) **nie zgadzał się z instrukcją Zebry**. Tabela Zebry dla GK420 ma 10 stanów:

| Dioda | Zebra | Scenariusz / wpis (było) |
|---|---|---|
| Migająca czerwona | brak etykiet **albo taśmy**, **albo otwarta pokrywa** | tylko Media Out / Ribbon Out |
| Ciągła czerwona | **nie istnieje** | „Head Open” |
| Migająca pomarańczowa (amber) | przegrzana głowica — sama wznowi druk | „czerwono-żółta = przegrzanie” |
| Ciągła pomarańczowa | ~10 s po włączeniu normalnie; dłużej: test startowy (POST), błąd pamięci, głowica do ostygnięcia | — |
| Zielona ↔ czerwona na przemian | pamięć flash niezaprogramowana → serwis | — |
| Czerwona, czerwona, zielona | krytyczna awaria głowicy lub silnika → serwis | — |
| Czerwona, pomarańczowa, zielona | defragmentacja pamięci — **nie wyłączać** | — |
| Szybkie miganie na czerwono | tylko po włączeniu z wciśniętym FEED = tryb wgrywania firmware (potem powoli czerwona/zielona) | „błąd pamięci/firmware → reset 4 mignięcia” |
| Podwójne zielone | pauza → FEED | — |
| Brak światła | brak zasilania | — |

1. **Kolejność filmu według Zebry:** migająca czerwona (d03–d07) → pomarańczowa migająca/ciągła (d08–d11) → sekwencje kolorów (d12–d15) → brak światła (d16–d17) → seria, sklep, serwis (d18–d20).
2. **Czujnik otwarcia głowicy** (d07): bez „przy zawiasie” i „przedmuchaj” — w instrukcji czujnik jest „wewnątrz”, a zostaje naprawą serwisową.
3. **Reset 4 mignięcia i firmware w ZSU** usunięte z rozwiązań — Zebra przy błędach diody każe wyłączyć drukarkę (min. 5 min) albo oddać do serwisu. Reset fabryczny zostaje we wpisie jako osobna procedura (po nim drukarka sama robi kalibrację i defragmentację).
4. **Zasilacz:** bez „20 V / 2,5 A” — do GK420 sklep i dystrybutorzy podają **60 W / 24 V (P1025950-042)**; „20 V” to zasilacz starszych LP/TLP 2844. Bez „zamienniki powodują przegrzewanie” (niesprawdzone). „Duchy”/wałek i białe pasy pominięte — to nie sygnały diody (głowica ma osobny film).
5. **Lektor bez cen** (zasada Jakuba): bez „sto do dwustu złotych” i cennika na planszy końcowej (w scenariuszu głowica 250–400 zł, a w sklepie ok. 460–500 zł netto).
6. **Sklep:** wałków dociskowych do GK420 w sklepie nie ma — d19 i opis tylko z głowicą (105934-037/-038) i zasilaczem.
7. **Bez „diagnostyka bezpłatna”** (zasada „nic za darmo”): „wycena przed naprawą”, „odbiór kurierem”. Gwarancja w opisie bez liczby miesięcy (regulamin §7: 12 mies. na naprawę, ale na wymianę głowicy Jakub ustalił 6).
8. **Start pytaniem z „Czy”**; modele w lektorze tylko „cała seria, także GX420”, lista na planszy.
9. **Poprawione na stronie (29.11):** wpis `zebra-gk420-czerwona-dioda-diagnostyka` przepisany według tabeli Zebry (tabela 10 stanów, sekcje 1–6, FAQ: pomarańczowa, szybkie czerwone, zasilacz 24 V; meta description). Kalibracja, typy etykiet, jakość wydruku i sekcja serwisu zostały; „Ciągłe → Continuous” zamiast „Mark Sensing”.
10. **Poprawki Jakuba (29.11 wieczorem):** „GK420t” czytane razem („GK czterysta dwadzieściate”, tak samo „…dwadzieściade” w `wymowa.json`), „Etykiety założone” zamiast „Etykiety są”, na grafice panelu napis „GK420” (nie „GK420d” — film jest też dla GK420t) i prawdziwe logo Zebry (głowa zebry z logo, rozjaśniona). Sceny d03–d05 nagrane ponownie i wklejone (`lektor-podmien.py … 3 4 5`).

## Scenariusz

| Czas | Plansza | Lektor |
|---|---|---|
| 0:00–0:10 | **d01** | Czy w twojej drukarce Zebra GK420 mruga czerwona dioda? Ta drukarka ma tylko jedną diodę, więc zobacz, co znaczą jej kolory i mignięcia i jak naprawić każdy błąd. |
| 0:10–0:16 | **d02** | Na ekranie masz ściągawkę wszystkich sygnałów z instrukcji Zebry. Omówimy je po kolei, zaczynając od najczęstszego. |
| 0:16–0:25 | **d03** | Migająca czerwona dioda oznacza, że drukarka się zatrzymała. Skończyły się etykiety, w GK420t skończyła się taśma barwiąca, albo pokrywa nie jest domknięta. |
| 0:25–0:33 | **d04** | Załóż nową rolkę, a w GK420t także taśmę. Zatrzaśnij pokrywę, aż kliknie, i naciśnij FEED, żeby wznowić druk. |
| 0:33–0:42 | **d05** | Etykiety założone, a dioda dalej mruga? Czujnik etykiet mógł się rozkalibrować. Zrób kalibrację: przy włączonej drukarce przytrzymaj FEED i puść po dwóch mignięciach. |
| 0:42–0:47 | **d06** | Kalibrację krok po kroku pokazujemy w osobnym filmie, znajdziesz go w karcie w rogu ekranu. |
| 0:47–0:53 | **d06** | Masz etykiety z czarnym znacznikiem zamiast przerw? W sterowniku ustaw czujnik na Mark Sensing. |
| 0:53–1:01 | **d07** | A jeśli pokrywa jest domknięta, etykiety leżą dobrze, a dioda dalej mruga na czerwono, może być uszkodzony czujnik otwarcia głowicy. To już naprawa w serwisie. |
| 1:01–1:09 | **d08** | Migająca pomarańczowa dioda to przegrzana głowica. Drukarka sama wstrzyma druk i wznowi go, gdy głowica ostygnie, więc po prostu poczekaj. |
| 1:09–1:18 | **d09** | Jeśli to się powtarza, obniż w sterowniku zaczernienie, czyli Darkness, i prędkość druku. Nie stawiaj też drukarki przy grzejniku ani w pełnym słońcu. |
| 1:18–1:27 | **d10** | Ciągła pomarańczowa dioda przez około dziesięć sekund po włączeniu to normalny start. Jeśli nie gaśnie zaraz po włączeniu, drukarka nie przeszła testu startowego i potrzebuje serwisu. |
| 1:27–1:37 | **d11** | Zaświeciła się po drukowaniu? To błąd pamięci albo za gorąca głowica. Wyłącz drukarkę na co najmniej pięć minut i włącz ponownie. Jeśli światło zostaje, potrzebny jest serwis. |
| 1:37–1:48 | **d12** | Dwie sekwencje oznaczają naprawę w serwisie. Zielona i czerwona na przemian: pamięć flash nie jest zaprogramowana. Czerwona, czerwona, zielona: krytyczna awaria głowicy albo silnika. |
| 1:48–1:57 | **d13** | Zanim wyślesz drukarkę, sprawdź jedno. Jeśli ktoś włączył ją z wciśniętym FEED, dioda najpierw szybko miga na czerwono, a potem powoli, na przemian na czerwono i zielono. |
| 1:57–2:04 | **d14** | To nie awaria, tylko tryb wgrywania firmware. Wyłącz drukarkę i włącz ją ponownie, tym razem bez trzymania przycisku. |
| 2:04–2:16 | **d15** | Czerwona, pomarańczowa i zielona po kolei to też nie awaria. Drukarka porządkuje pamięć, na przykład po resecie do ustawień fabrycznych. Nie wyłączaj jej wtedy, bo możesz ją uszkodzić. Poczekaj, nawet kilka minut. |
| 2:16–2:26 | **d16** | Dioda w ogóle nie świeci? Drukarka nie dostaje prądu. Sprawdź włącznik z tyłu, kabel w gniazdku i wtyk zasilacza w drukarce. Odłącz kabel na trzydzieści sekund i spróbuj ponownie. |
| 2:26–2:33 | **d17** | Nadal nic? Wtedy często winny jest zasilacz. To zewnętrzna kostka, więc wymienisz ją sam, bez otwierania drukarki. |
| 2:33–2:39 | **d18** | Te same sygnały diody mają wszystkie drukarki z tej serii, także GX420. Modele widzisz na ekranie. |
| 2:39–2:48 | **d19** | Zebra zakończyła już produkcję serii GK420, ale nadal ją naprawiamy, a oryginalną głowicę albo zasilacz zamówisz w naszym sklepie. Link masz w opisie. |
| 2:48–3:04 | **d20** | A gdy dioda nie gaśnie, zgłoś drukarkę do autoryzowanego serwisu Zebra na serwis-zebry.pl. Odbierzemy ją kurierem z całej Polski, a wycenę dostaniesz przed naprawą. Link masz w opisie. |

## Tytuł (propozycja 1 Jakuba)

Zebra GK420d / GK420t czerwona dioda – co oznacza mruganie i jak naprawić?

Propozycja 2 Jakuba wymieniała „Head Open, Media Out, przegrzanie, reset” — po poprawkach pasowałoby: „Czerwona dioda w Zebra GK420 – dekoder sygnałów (Media Out, Head Open, przegrzanie, sekwencje)”.

Opis z rozdziałami: `opis-youtube.txt` (rozdziały z `sceny.json`, każdy ≥ 10 s). **Karta:** przy d06 (0:43) → „Zebra GK420 wysuwa puste etykiety… Kalibracja w 10 sekund” (https://youtu.be/JSZGhg0Z3Fw), teaser „Kalibracja GK420 krok po kroku”. **Ekran końcowy:** 2:50–3:05, lewa połowa d20. Ekran końcowy zaimportowany z filmu o głowicy (subskrypcja + film dopasowany do widza), oba elementy od 2:50. Miniatura Jakuba: `miniatura.jpg`.

**Wgrany 29.11.2026:** https://youtu.be/XGLT4jIpT60 — publikacja piątek 4.12.2026 9:00 (GMT+1), napisy PL, karta przy 0:43, kategoria Nauka i technika.

**Tagi:** zebra gk420 czerwona dioda, gk420d czerwona lampka, gk420t miga na czerwono, zebra gk420 mruga, zebra gk420 pomarańczowa dioda, gk420 przegrzanie głowicy, zebra gk420 head open, gk420 media out, gk420t ribbon out, zebra gk420 kody błędów, zebra gx420 dioda, serwis zebra gk420, drukarka zebra miga na czerwono

## Short (pomysł Jakuba, 35 s) — do poprawienia przed produkcją

W wersji Jakuba: „Ciągła czerwona: otwarta pokrywa” i „Czerwona z żółtą to przegrzanie”, „szybkie miganie to błąd firmware” — według Zebry: migająca czerwona = etykiety / taśma / pokrywa, migająca pomarańczowa = przegrzanie, szybkie czerwone = włączenie z FEED (tryb firmware). Nie zrobiony.
