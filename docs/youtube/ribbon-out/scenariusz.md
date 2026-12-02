# Błąd Ribbon Out w drukarce Zebra — 6 przyczyn i naprawa

**Źródło:** materiał Jakuba (30.11.2026: analiza z 3 poprawkami, scenariusz rb01–rb07 ~3:25, metadane, tagi, pomysł na Shorta), sprawdzony z wpisem [Błąd Ribbon Out – rozwiązanie](https://www.serwis-zebry.pl/blog/blad-ribbon-out-drukarka-zebra-rozwiazanie) i dokumentacją Zebry (docs.zebra.com: instrukcje ZD421/ZD621, ZD200, GK420t, ZT200, ZT411/ZT421, ZT610/ZT620; ZPL/SGD Programming Guide; artykuły 000014951, 000011386, 000016693).
**Format:** 16:9, 1920×1080 (PNG 3840×2160), **3:32** (tempo 1,25×, −14 LUFS w renderze, ostatnia plansza 5 s po lektorze, lewa połowa r18 wolna na ekran końcowy; do poprawek 30.11 wieczorem 3:12).
**Plansze:** `plansze/r01.png` … `r18.png`, źródło `plansze/plansze.html` (generator w scratchpadzie sesji: `ribbon/plansze-gen.py`). Zdjęcia ZT411, ZT610, ZD421t (otwarta) ze sklepu; panel ZD621 z filmu 1/5 (PAUSE + FEED + CANCEL); zrzut sterownika ZDesigner z artykułu Zebry 000021588 (Printing mode). Pola modeli na r16 powiększane w rytm lektora (`elementy-png.mjs`). Banerek „Subskrybuj + dzwonek” z dźwiękami na r07.
**Lektor:** `lektor.mp3` (ElevenLabs, głos Piotr, **eleven_v4**, tempo 1,25×), wersja 1 z 2. W obu wersjach brak pauzy między sceną 12 (czujnik) a 13 (kalibracja) — w `lektor-surowy.mp3` wstawione 1,3 s ciszy w 171,78 s (między „wyschnie” 171,64 a „Przyczyna szósta” 172,04, sprawdzone słowo po słowie transkrypcją Scribe); pauza 0,82 s po „Przyczyna pierwsza: tryb druku.” zostaje w scenie. Tekst zgodny ze scenariuszem (Scribe). Sceny r02, r04, r06, r07, r09, r10, r14, r15, r16 nagrane drugi raz po poprawkach (wersja 2 z 2, 8 pauz 1,4–1,6 s między scenami, tekst zgodny ze Scribe słowo w słowo) i wklejone `lektor-podmien.py` — zob. „Poprawki lektora”.
**Napisy:** `napisy-pl.srt` (w obrazie napisów nie ma)

## Zmienione względem materiału Jakuba (zgodnie z dokumentacją Zebry)

1. **Nawój CSO** — poprawka z analizy słuszna: drukarki Zebra biorą taśmę z barwnikiem na zewnątrz (GK420t, ZD220t/ZD230t, ZT230 wyłącznie CSO; ZT411/ZT421/ZT510/ZT610/ZT620 CSI tylko z opcjonalnym trzpieniem). Test przylepny wg Zebry: róg etykiety do zewnętrznej strony rolki (nie taśma klejąca).
2. **Tryb druku** — Ribbon Out przy druku bez taśmy = tryb Thermal Transfer (potwierdzone). Taśma w trybie Direct Thermal → ostrzeżenie **RIBBON IN** w ZT (ZT411, ZT610, ZT200). Ścieżka w menu to **Print → Print Quality → Print Type** (ZD621, ZT411, ZT610), nie „Print Method”. Dodane: **sterownik nadpisuje drukarkę** (ZDesigner → Print Options → Printing mode, Zebra 000014951). W ZSU: Configure Printer Settings → okno nośnika → Print Mode.
3. **Szerokość** — „ZT min. 25 mm” nieprawda: ZT230/ZT411 51–110 mm, ZT421 51–174 mm, ZT510/ZT610 20–110 mm; ZD 33–110 mm, GK420t 33,8–109 mm. Zebra: taśma co najmniej tak szeroka jak etykieta (zużycie głowicy). Zebra nie pisze, że wąska taśma daje Ribbon Out — w filmie szerokość to wskazówka, nie przyczyna.
4. **Nowa przyczyna 3** — taśma nie dochodzi do czujnika (ZT610: pod głowicą aż do wewnętrznej ściany) i odblaskowy koniec taśmy w biurkowych (wykrywanie końca taśmy, ZD421/ZD230/GK420t).
5. **Czyszczenie** — Zebra: sprężone powietrze z puszki (nie kompresor), potem wacik z alkoholem izopropylowym min. 99,7 %, do całkowitego wyschnięcia (Zebra nie podaje „2 minut”). Lokalizacji czujnika „pod głowicą / przy wałku” Zebra nie opisuje dla wszystkich modeli — w filmie „okolice głowicy”.
6. **Kalibracja** — PAUSE + CANCEL w ZD421 to SmartCal (tylko czujnik etykiet). Czujnik taśmy kalibruje kalibracja ręczna: **PAUSE + FEED + CANCEL 2 s** (ZD421/ZD621, ZT610) albo Print → Sensors → Manual Calibration, albo `~JC` (wg ZPL Guide ustawia czujniki nośnika i taśmy). ZD220/ZD230: FEED 2 mignięcia = SmartCal, więc w filmie `~JC`. Dodana przyczyna 6 z bazy Zebry: kalibracja bez taśmy / pod inne materiały → reset + kalibracja ręczna.
7. **Komendy** — `device.sensor.ribbon` nie istnieje; w opisie `~HQES` (ERRORS 00000002 = Ribbon Out) i `ezpl.print_method` („thermal trans” / „direct thermal”). `^JUF` nie resetuje sieci, ustawienia trzeba zapisać `^JUS`.
8. **Sklep** — serwis-zebry.pl nie sprzedaje taśm do drukarek etykiet ani czujników (sitemap 30.11) → bez kafelka „taśmy i części w sklepie” i bez linków-zaślepek w opisie.
9. **Cena i czas wymiany czujnika** (200–400 zł, 5–7 dni, 12 mies.) — nie w filmie: ceny czujników różnią się między wpisami na stronie (100–200 / 150–350 / 300 zł), a lektor i tak nie czyta cen. Plansza: „wycena przed naprawą”.
10. Lektor bez angielskich nazw, które mają polski odpowiednik (druk termiczny / termotransfer, menu wydruku, preferencje drukowania, opcje wydruku, ręczna kalibracja czujników); angielskie zostają na planszach. Pierwsze zdanie z „Czy”.

## Poprawki lektora 30.11 wieczorem (druga analiza od Jakuba)

Nagrane od nowa sceny r02, r04, r06, r07, r09, r10, r14, r15, r16 (eleven_v4, ten sam głos) i wklejone w `lektor-surowy.mp3` skryptem `lektor-podmien.py`; reszta scen bez zmian.

Przyjęte:
- r02, r07 — prostsze zdania („świecąca albo migająca czerwona dioda”, „Czarny ślad to etykieta termiczna”).
- r04 — „…ostrzeżenie o założonej taśmie, czyli Ribbon In” (w `wymowa.json`: Ribbon In → ribon in).
- r06 — „sterownik ZDesigner” zamiast „sterownik Zebry”.
- r09 — zamiast „w biurkowych odblaskowy odcinek…”: odcinek startowy nowej rolki nawinąć na rolkę odbiorczą, aż przykryje go taśma (instrukcja ZD421/ZD621: „The ribbon leader should be completely covered by the ribbon”), odblaskowy odcinek na końcu taśmy = koniec rolki (Zebra: „The ends of Genuine Zebra Transfer Ribbons have reflective trailers”). Plansza r09: karta „Nowa i kończąca się rolka”.
- r10 — „Większość drukarek Zebra” (CSI w części ZT z opcjonalnym trzpieniem).
- r15 — „ustawienia fabryczne samej drukarki, bez ustawień sieci” (instrukcja ZD421/ZD621: Restore Defaults → PRINTER = wszystko oprócz sieci, `^JUF`; FEED + PAUSE przy włączaniu = to samo).
- r16 — lektor czyta 7 modeli (ZD220t, ZD421t, ZD621t, GK420t, ZT230, ZT411, ZT610) na prośbę Jakuba (cytowania w AI), choć zasada z 29.11 mówi, że lektor nie czyta list modeli.

Nie przyjęte (niezgodne z dokumentacją albo z zasadami kanału):
- r14 „PAUSE + FEED + CANCEL to skrót ZT411/ZT421, a ZD421 kalibruje się tylko z ZSU/~JC” — odwrotnie: instrukcja ZD421/ZD621 (P1123730, Print → Sensors → Manual Calibration) podaje „press and hold PAUSE + FEED + CANCEL simultaneously for two seconds”, a dla ZT411/ZT421 instrukcje tego skrótu nie mają. Zostaje ZD421/ZD621. Zmienione tylko nazwy przycisków: lektor mówi po polsku „przyciski pauzy, wysuwu i anulowania” (bez „fid”, „kancel”), na planszy zostaje PAUSE + FEED + CANCEL; dopisane „W drukarkach z jednym przyciskiem, jak ZD220 czy GK420t, wyślij przez Zebra Setup Utilities komendę kalibracji z opisu” (plansza r14: „komenda ZPL przez Zebra Setup Utilities”).
- r01 bez „Czy” — zasada kanału: pierwsze zdanie to pytanie z „Czy” (bez niego lektor czyta je jak twierdzenie). r01 bez zmian.
- r18 ze sklepem z taśmami — serwis-zebry.pl nie sprzedaje taśm barwiących (punkt 8 wyżej); „Link masz w opisie” zostaje zaraz po serwis-zebry.pl. r18 bez zmian.

## Scenariusz

| Czas | Plansza | Lektor |
|---|---|---|
| 0:00–0:09 | **r01** | Czy twoja drukarka Zebra pokazuje błąd Ribbon Out, chociaż taśma barwiąca jest założona albo drukujesz zupełnie bez niej? Zobacz sześć najczęstszych przyczyn i jak je usunąć. |
| 0:09–0:19 | **r02** | Drukarki z ekranem wyświetlają napis Ribbon Out. W modelach bez ekranu ten sam błąd sygnalizuje świecąca albo migająca czerwona dioda. Sygnały dla poszczególnych modeli masz na planszy. |
| 0:19–0:31 | **r03** | Przyczyna pierwsza: tryb druku. Jeśli drukujesz bez taśmy na etykietach termicznych, a drukarka zgłasza Ribbon Out, to pracuje w trybie termotransferowym i czeka na taśmę. Przełącz ją na druk termiczny. |
| 0:31–0:43 | **r04** | I odwrotnie: gdy drukujesz z taśmą barwiącą, tryb musi być termotransferowy. Jeśli taśma jest założona, a drukarka pracuje w trybie termicznym, modele przemysłowe pokażą ostrzeżenie o założonej taśmie, czyli Ribbon In. |
| 0:43–0:53 | **r05** | W drukarkach z ekranem tryb zmienisz w menu wydruku, w ustawieniach jakości druku. W modelach bez ekranu użyj Zebra Setup Utilities albo wyślij krótką komendę z opisu pod filmem. |
| 0:53–1:04 | **r06** | Ważne: jeśli drukujesz przez sterownik ZDesigner, ustaw ten sam tryb w preferencjach drukowania, w opcjach wydruku. Ustawienie sterownika nadpisuje drukarkę, więc sama zmiana w menu nie wystarczy. |
| 1:04–1:13 | **r07** | Nie wiesz, jakie masz etykiety? Przeciągnij mocno paznokciem po etykiecie. Czarny ślad to etykieta termiczna. Brak śladu oznacza, że potrzebujesz taśmy. |
| 1:13–1:24 | **r08** | Przyczyna druga: taśma ślizga się na rolce odbiorczej. Jeśli błąd pojawia się dopiero po kilku etykietach, przymocuj taśmę do rolki odbiorczej, nawiń kilka obrotów i sprawdź, czy jest równo napięta. |
| 1:24–1:40 | **r09** | Przyczyna trzecia: taśma nie dochodzi do czujnika. W drukarkach przemysłowych musi przechodzić pod głowicą aż do wewnętrznej ściany drukarki. Przy nowej rolce nawiń odcinek startowy na rolkę odbiorczą, aż całkiem przykryje go taśma. A odblaskowy odcinek na końcu taśmy oznacza, że rolka się skończyła. |
| 1:40–1:52 | **r10** | Przyczyna czwarta: odwrotny nawój. Większość drukarek Zebra używa taśmy z barwnikiem na zewnątrz rolki. Przyklej róg etykiety do zewnętrznej strony taśmy i oderwij. Jeśli został na nim barwnik, taśma pasuje. |
| 1:52–2:01 | **r11** | Przy okazji sprawdź szerokość. Taśma musi być co najmniej tak szeroka jak etykieta, bo węższa przyspiesza zużycie głowicy. Zakresy szerokości dla modeli masz na ekranie. |
| 2:01–2:14 | **r12** | Przyczyna piąta: brudny czujnik taśmy. Wyłącz drukarkę, wyjmij taśmę i przedmuchaj okolice głowicy sprężonym powietrzem z puszki. Widoczny czujnik przetrzyj wacikiem z alkoholem izopropylowym i poczekaj, aż całkiem wyschnie. |
| 2:14–2:27 | **r13** | Przyczyna szósta: drukarka skalibrowana bez taśmy albo pod inne etykiety. Załóż taśmę i etykiety i zrób kalibrację ręczną, bo ustawia ona czujnik etykiet i czujnik taśmy. Szybka kalibracja dwoma przyciskami taśmy nie obejmuje. |
| 2:27–2:47 | **r14** | W ZD421 i ZD621 przytrzymaj przez dwie sekundy jednocześnie przyciski pauzy, wysuwu i anulowania. W modelach z ekranem wybierz w menu ręczną kalibrację czujników. W drukarkach z jednym przyciskiem, jak ZD220 czy GK420t, wyślij przez Zebra Setup Utilities komendę kalibracji z opisu. |
| 2:47–2:54 | **r15** | Jeśli to nie pomaga, przywróć ustawienia fabryczne samej drukarki, bez ustawień sieci, i powtórz kalibrację z założoną taśmą. |
| 2:54–3:10 | **r16** | Te same kroki działają w termotransferowych drukarkach Zebra: od biurkowych ZD220t, ZD421t, ZD621t i GK420t po przemysłowe ZT230, ZT411 i ZT610. |
| 3:10–3:17 | **r17** | Jeśli Ribbon Out zostaje przy każdej taśmie, mimo czyszczenia, kalibracji i resetu, uszkodzony jest czujnik taśmy i trzeba go wymienić. |
| 3:17–3:32 | **r18** | Zgłoś drukarkę do naszego autoryzowanego serwisu na serwis-zebry.pl. Link masz w opisie. Odbieramy ją kurierem z całej Polski, a wycenę dostaniesz przed naprawą. |

## YouTube

**Tytuł:**
Błąd Ribbon Out w drukarce Zebra mimo taśmy – 6 przyczyn i szybka naprawa (ZD421t, ZT411, ZD220)

**Opis:** `opis-youtube.txt` (rozdziały z `sceny.json`, każdy ≥ 10 s)

**Tagi:** zebra ribbon out, błąd ribbon out zebra, zebra ribbon out mimo taśmy, zebra nie widzi taśmy barwiącej, zebra ribbon in, zebra direct thermal vs thermal transfer, czujnik ribbona zebra czyszczenie, wymiana czujnika ribbona zebra cena, zebra zd421t ribbon out, zebra zd220t ribbon out, zebra zt411 ribbon out, zebra gk420t ribbon out, zebra zd621t ribbon out, taśma barwiąca zebra cso, kalibracja czujnika taśmy zebra, serwis drukarek zebra, serwis-zebry.pl

**Karty:** r08 (1:14) → „Zakładanie taśmy (kalki) w drukarce Zebra ZD421t” (https://youtu.be/NK0PaDKg4lg), zwiastun „Zakładanie taśmy w ZD421t”; r14 (2:28) → kalibracja 1/5 „Jak skalibrować drukarkę Zebra ZD421 / ZD621 / ZD620? (PAUSE + CANCEL)”, zwiastun „Kalibracja ZD421 i ZD621”.
**Ekran końcowy:** lewa połowa r18, od 3:18 do końca (3:32) — import z filmu o firmware (subskrypcja + film „dopasowany do widza”).

**Wgrany 30.11.2026 na kanał TAKMA jako prywatny: https://youtu.be/uZ9yX-PrPu0** — tytuł, opis z rozdziałami, 17 tagów (471/500), miniatura Jakuba (`miniatura.jpg`, 1280×720), język polski, kategoria Nauka i technika, nieprzeznaczony dla dzieci, napisy PL, karty i ekran końcowy. Plik do wgrania: x265 290 kb/s + AAC 64 kb/s = 9,5 MB. **Publikacja zaplanowana 1.12 (wybór Jakuba): środa 2.12.2026 16:00 (GMT+1)** — tego samego dnia o 9:00 wychodzi film o ZPL. Osadzenie we wpisie: zadanie `blog-ribbon-out-osadzenie-filmu` 2.12 16:05 (akapit niżej; kadr `public/wideo/ribbon-out-zebra.jpg`).

**Na blogu po publikacji:** osadzić film we wpisie nad punktem „1. Sprawdź tryb druku” (podpowiedź Jakuba), z akapitem: „Wolisz szybką diagnozę na wideo? Pokazujemy, jak przełączyć tryb Direct Thermal / Thermal Transfer w drukarce i sterowniku, sprawdzić nawój CSO i rolkę odbiorczą, wyczyścić czujnik i zrobić kalibrację ręczną z założoną taśmą.” **Osadzony 2.12.2026 (commit 92234da)** — akapit „Wolisz szybką diagnozę na wideo (3:32)?…” i `{{film:uZ9yX-PrPu0}}` między tabelą przyczyn a punktem 1, pole `filmy` (VideoObject), kadr `public/wideo/ribbon-out-zebra.jpg` z miniatury.

## Short (pomysł Jakuba — do zrobienia na prośbę)

Poprawki do pomysłu: w ZD421 kalibracja czujnika taśmy to **PAUSE + FEED + CANCEL** (PAUSE + CANCEL = SmartCal, tylko etykiety); czyszczenie najpierw sprężonym powietrzem, potem alkohol; „Czy” na początku; bez „Link masz w opisie”.
