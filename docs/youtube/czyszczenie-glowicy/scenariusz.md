# Jak wyczyścić głowicę drukarki Zebra krok po kroku

**Źródło:** materiał Jakuba (3.12.2026: analiza, scenariusz c01–c07 ~3:05, trzy tytuły, opis, tagi, pomysł na Shorta), sprawdzony z wpisem [Jak wyczyścić głowicę drukarki Zebra](https://www.serwis-zebry.pl/blog/jak-wyczyscic-glowice-drukarki-zebra), cennikiem napraw na stronie (`lib/blog.ts`, wpis o cenniku: gwarancja na głowicę 6 mies.), sklepem (kategorie głowic i wałków) i dokumentacją Zebry (docs.zebra.com: rozdziały o czyszczeniu w instrukcjach GK420d, ZD421/ZD621, ZD230 i ZT411/ZT421; Zebra Printhead Maintenance Guide; teksty instrukcji w `~/takma/output/zrodla-zebra/`).
**Format:** 16:9, 1920×1080 (PNG 3840×2160), **3:04** (tempo 1,25×, lektor −14 LUFS, ostatnia plansza 5 s po lektorze, lewa połowa c21 wolna na ekran końcowy).
**Plansze:** `plansze/c01.png` … `c21.png`, źródło `plansze/plansze.html`. Zbliżenia głowicy, pisaka, wałka i czujnika to kadry z filmu Zebra Technologies „Maintaining Your Printer” (ZD411, `~/takma/output/wideo-zd411-konserwacja/zrodlo/`), podpisane na planszach; wycinki nie są większe niż oryginał w 1080p, więc bez powiększania w AI. Zdjęcia ZD421t (otwarta) i ZT411, głowicy ZD421t i wałka ZD421t ze sklepu; etykiety z wadami z filmu o wymianie głowicy. Pola modeli na c18 i wiersze tabeli na c16 powiększane w rytm lektora (`elementy-png.mjs`). Banerek „Subskrybuj + dzwonek” z dźwiękami na c08 (lewy dolny róg wolny).
**Lektor:** `lektor.mp3` (ElevenLabs Piotr, **eleven_v4**, wersja 1 z 2, tempo 1,25×). Tekst zgodny ze scenariuszem słowo w słowo (transkrypcja Scribe). Pytanie na początku idzie w górę (≈85 → 175 Hz na „linie?”). Granice scen: 20 pauz od 1,10 s, pominięta pauza 0,62 s w c07 — podział pewny.
**Muzyka:** `muzyka.mp3` — ElevenLabs Music v2.5 (węzeł „czyszczenie-glowicy — podkład” we flow), spokojny podkład instruktażowy, przycięty do długości filmu (3:04), wejście 1,5 s, wyciszenie 3,5 s, loudnorm −14 LUFS; w filmie głośność 0,1 pod lektorem i 0,18 w przerwach (`sceny.json` → `muzyka`, obsługa w `wideo/src/Film.tsx`). Pierwszy film z serii z podkładem — wcześniejsze filmy instruktażowe były bez muzyki.
**Napisy:** `napisy-pl.srt` (w obrazie napisów nie ma).

## Zmienione względem materiału Jakuba

1. **Pierwsze zdanie z „Czy”:** „Czy wydruk z drukarki Zebra zrobił się blady, przerywany albo pojawiły się na nim białe linie?”.
2. **„Link masz w opisie” zaraz po domenie** (c20: „…w naszym sklepie na serwis-zebry.pl. Link masz w opisie.”), zamiast „linki masz w opisie pod filmem” w środku zdania.
3. **Bez ceny „od 250 zł netto”** — nie potwierdza się: cennik na stronie podaje wymianę głowicy w drukarkach biurkowych od ok. 520 zł netto (głowica ze sklepu + montaż; ZD220/ZD230 550–580 zł). Tabela 250–800 zł we wpisie o czyszczeniu była nieaktualna — poprawiona (niżej). W filmie i opisie: „wycena przed naprawą”. Lektor i tak nie czyta cen.
4. **Gwarancja: 6 miesięcy na wymianę głowicy, nie 12** (decyzja Jakuba 29.11 przy filmie o wymianie głowicy, cennik napraw: głowica 6 mies., pozostałe naprawy 12 mies.).
5. **Kierunek czyszczenia według Zebry:** w drukarkach biurkowych (GK420d, ZD421, ZD230) „od środka do brzegów”, w ZT411 „od jednego końca do drugiego”. Zasada „w jedną stronę, nie tam i z powrotem” zostaje (wpis, Jakub) — Zebra jej wprost nie pisze, ale obu kierunkom nie przeczy. Plansza c08: strzałki od środka do brzegów na kadrze głowicy ZD411.
6. **Karty czyszczące wypadły.** Zebra nie opisuje kart czyszczących dla drukarek etykiet (karty na zebra.com są do drukarek kart plastikowych; folia Save-A-Printhead to materiał ścierny, nie rutynowe czyszczenie), a procedury „włóż kartę, 3–4× FEED” nie ma w instrukcjach. Sklep też ich nie sprzedaje. Zamiast tego c14: **pisak czyszczący Zebra** (nasączony IPA, zawsze nowy — „używany przenosi brud”, instrukcje GK420d i ZD421).
7. **Wałek dociskowy:** Zebra w drukarkach biurkowych każe go wyjąć (zatrzaski łożysk, bez narzędzi), w ZT411 obracać ręką. Ściereczka albo patyczek **bardzo lekko** zwilżony alkoholem (uwaga Jakuba o oszczędnym IPA — Zebra: nadmiar alkoholu zanieczyszcza elektronikę i wydłuża schnięcie; „wysuszanie gumy” Zebra nie podaje, więc w filmie bez tego uzasadnienia). Dodane z instrukcji: klej na wałku może uszkodzić głowicę.
8. **Czujnik:** sprężone powietrze **z puszki, nie ze sprężarki** (wszystkie instrukcje biurkowe), klej patyczkiem z alkoholem, potem suchym.
9. **Szok termiczny:** Zebra ostrzega przed gorącą głowicą (poparzenie), o pękaniu listwy grzejnej nie pisze. Lektor: „Gorąca głowica może poparzyć, a nagłe schłodzenie alkoholem może ją uszkodzić” (wpis: „potencjalne uszkodzenie głowicy przez szok termiczny”).
10. **Czas ostygnięcia i schnięcia 2–3 min** — jak we wpisie; Zebra podaje minutę (GK420d, ZD421, ZD230), więc 2–3 min to bezpieczny zapas.
11. **Jak często:** najpierw zalecenie Zebry (ZT411: przy każdej rolce taśmy w termotransferze, przy każdej rolce etykiet w druku termicznym; GK420d: przy każdej rolce), potem tabela ze wpisu jako „orientacyjnie”.
12. **„5 minut” → „w kilka minut”, plansza „5–10 minut”** — wpis: cały proces 5–10 minut (2–3 min stygnięcia + 2–3 min schnięcia).
13. **„2–3× dłuższa żywotność” z „nawet”** — tak jak we wpisie („nawet 2-3 krotnie”); Zebra liczby nie podaje.
14. **Plansza końcowa:** bez „materiałów eksploatacyjnych” (sklep nie ma środków czyszczących do drukarek etykiet). Kafelki: sklep (głowice, wałki) i serwis (odbiór kurierem z całej Polski, wycena przed naprawą, 6 mies. gwarancji na wymianę głowicy). Nigdzie „darmowy / bezpłatny”.
15. **Lektor bez angielskich nazw:** „wałek dociskowy” (bez „platen roller”), „przycisk” bez „FEED”, „alkohol izopropylowy” zamiast „IPA” (IPA tylko na planszach). Lektor nie wylicza modeli (poprawka Jakuba 3.12, niżej) — modele tylko w polach na planszy c18.

Fakty potwierdzone: Zebra Premier Partner i Printer Repair Specialist (strona: layout, regulamin, o-nas), 25 lat (od 1999), odbiór kurierem z całej Polski, tabela częstotliwości i „nawet 2–3×” (wpis), 2–3 min (wpis, ≥ minuty Zebry), lista modeli (drukarki etykiet Zebra z głowicą termiczną). Sklep: głowice ZD220/ZD230, GK420d/t, ZD421d/t, ZD620/ZD621, ZD411t, ZT410/ZT411, ZT420/ZT421, ZT510, ZT610/ZT620 (bez ZD420 i ZT230); wałki ZD220/ZD230, ZD421/ZD621, ZT220/ZT230, ZT411, ZT421, ZT510, ZT610/ZT620 — listy w opisie dopasowane.

## Scenariusz

| Czas | Plansza | Lektor |
|---|---|---|
| 0:00–0:10 | **c01** | Czy wydruk z drukarki Zebra zrobił się blady, przerywany albo pojawiły się na nim białe linie? Zobacz, jak w kilka minut prawidłowo wyczyścić głowicę i czego nie robić, żeby jej nie zniszczyć. |
| 0:10–0:21 | **c02** | Zanim otworzysz drukarkę, przygotuj właściwe środki. Potrzebujesz alkoholu izopropylowego 99%, patyczków, które nie zostawiają włókien, albo pisaka czyszczącego Zebra i sprężonego powietrza w puszce. |
| 0:21–0:33 | **c03** | Czego nie używać? Alkoholu 70% z apteki, bo zawiera dużo wody. Do tego wody, detergentów, acetonu i ostrych narzędzi do zdrapywania kleju, bo niszczą powłokę ochronną głowicy. |
| 0:33–0:40 | **c04** | Nie dotykaj też listwy grzejnej palcami. Tłuszcz ze skóry zostaje na głowicy, a wyładowanie elektrostatyczne może ją uszkodzić. |
| 0:40–0:51 | **c05** | Krok pierwszy: bezpieczeństwo. Wyłącz drukarkę, odłącz zasilacz i odczekaj dwie, trzy minuty, aż głowica ostygnie. Gorąca głowica może poparzyć, a nagłe schłodzenie alkoholem może ją uszkodzić. |
| 0:51–0:55 | **c06** | Potem otwórz pokrywę i wyjmij etykiety oraz taśmę barwiącą. |
| 0:55–1:03 | **c07** | Krok drugi: głowica. Przetrzyj ciemny pasek, czyli listwę grzejną, nowym pisakiem czyszczącym albo patyczkiem zwilżonym alkoholem. |
| 1:03–1:13 | **c08** | W drukarkach biurkowych prowadź go od środka do brzegów, a w przemysłowych od jednego końca do drugiego. Zawsze w jedną stronę, nie tam i z powrotem, żeby nie rozmazywać kleju. |
| 1:13–1:21 | **c09** | Przecieraj kolejnymi, nowymi patyczkami. Gdy patyczek po przetarciu zostaje czysty, głowica jest czysta. Zużytego patyczka nie zwilżaj ponownie. |
| 1:21–1:30 | **c10** | Krok trzeci: wałek dociskowy, czyli czarny gumowy wałek pod głowicą. Przetrzyj go na całym obwodzie ściereczką albo patyczkiem bardzo lekko zwilżonym alkoholem. |
| 1:30–1:40 | **c11** | W drukarkach biurkowych wałek wyjmiesz bez narzędzi, a w przemysłowych obracasz go ręką. Klej na wałku powoduje smugi i ślizganie się etykiet, a może też uszkodzić głowicę. |
| 1:40–1:49 | **c12** | Krok czwarty: czujnik etykiet. Przedmuchaj go sprężonym powietrzem z puszki, nie ze sprężarki. Resztki kleju zbierz patyczkiem z odrobiną alkoholu, a potem suchym. |
| 1:49–1:57 | **c13** | Na koniec odczekaj dwie, trzy minuty, aż alkohol całkiem odparuje. Załóż etykiety i taśmę, zamknij pokrywę i wydrukuj etykietę testową. |
| 1:57–2:06 | **c14** | Najwygodniejsze są pisaki czyszczące Zebra, nasączone alkoholem izopropylowym. Do każdego czyszczenia bierz nowy pisak, bo używany przenosi brud. |
| 2:06–2:14 | **c15** | Jak często czyścić głowicę? Zebra zaleca czyszczenie przy każdej nowej rolce taśmy barwiącej, a w drukarkach bez taśmy przy każdej nowej rolce etykiet. |
| 2:14–2:24 | **c16** | Orientacyjnie: przy lekkiej pracy, do stu etykiet dziennie, raz na dwa do czterech tygodni. Przy średniej raz w tygodniu, a powyżej pięciuset etykiet dziennie nawet codziennie. |
| 2:24–2:28 | **c17** | Taka rutyna potrafi nawet dwu-, trzykrotnie wydłużyć życie głowicy. |
| 2:28–2:33 | **c18** | Te kroki działają we wszystkich drukarkach widocznych na ekranie, od biurkowych po przemysłowe. |
| 2:33–2:40 | **c19** | Jeśli po dwóch, trzech czyszczeniach pionowe białe linie zostają w tym samym miejscu, punkty grzejne są wypalone i głowicę trzeba wymienić. |
| 2:40–2:48 | **c20** | Oryginalne głowice Zebra i wałki dociskowe do drukarek biurkowych i przemysłowych kupisz w naszym sklepie na serwis-zebry.pl. Link masz w opisie. |
| 2:48–3:04 | **c21** | A jeśli wolisz wymianę w serwisie, zgłoś drukarkę do naszego autoryzowanego serwisu Zebra. Odbierzemy ją kurierem z całej Polski, wycenę dostaniesz przed naprawą, a na wymianę głowicy sześć miesięcy gwarancji. |

## YouTube

**Tytuł (propozycja 1 Jakuba, „sensory” → „czujnik” jak w filmie; 97 znaków):**
Jak wyczyścić głowicę drukarki Zebra krok po kroku? IPA 99%, wałek, czujnik (ZD421, GK420, ZT411)

Odrzucone: propozycja 2 („w 5 minut” — wpis mówi 5–10 minut; „uniknij wymiany!” obiecuje za dużo), propozycja 3 (dobra pod intencję awaryjną, ale słabsza fraza główna „jak wyczyścić głowicę”).

**Opis:** `opis-youtube.txt` (rozdziały z `sceny.json`, każdy ≥ 10 s; linki do sklepu sprawdzone 3.12.2026: `/sklep/glowice/drukarki-biurkowe`, `/sklep/glowice/drukarki-przemyslowe`, `/sklep/walki-dociskowe` — 200, produkty na stronie; filmy w opisie publiczne).

**Tagi:** jak wyczyścić głowicę drukarki zebra, czyszczenie głowicy zebra, czym wyczyścić głowicę zebra, ipa 99 głowica zebra, konserwacja drukarki zebra, czyszczenie wałka dociskowego zebra, zebra platen roller cleaning, pisak czyszczący zebra, zebra białe pasy po czyszczeniu, zebra blady wydruk czyszczenie, zebra zd421 czyszczenie głowicy, zebra gk420 czyszczenie głowicy, zebra zt411 czyszczenie głowicy, oryginalne głowice zebra sklep, serwis drukarek zebra, serwis-zebry.pl
(18 → 16 tagów 3.12: limit YouTube 500 znaków; usunięte „zebra zd220 czyszczenie” i „zebra cleaning pen”.)
(„karty czyszczące zebra / zebra cleaning card” zamienione na pisak — film o kartach nie mówi.)

**Karta:** ustawiona 3.12 — c19 (2:34) → „Wymiana głowicy w drukarce Zebra – kiedy jest konieczna i ile kosztuje” (https://youtu.be/mKDNDY1r8OA, opublikowany 3.12.2026), zwiastun „Film: wymiana głowicy”.
**Ekran końcowy:** lewa połowa c21, od 2:49 do końca (3:04) — ustawiony 3.12 (import z „Wymiany głowicy”: Subskrybuj + film dopasowany do widza).
**Miniatura:** od Jakuba (3.12) → `miniatura.jpg` (1280×720).

**YouTube (3.12.2026):** wgrany jako HEVC 9,35 MB (`-b:v 330k`, audio 64k), tytuł, opis z rozdziałami, 16 tagów, język polski, napisy PL, karta i ekran końcowy; **zaplanowany na piątek 4.12.2026 9:00 (GMT+1): https://youtu.be/OHHDtCMccqk**. Zadanie `blog-czyszczenie-glowicy-osadzenie-filmu` (4.12 9:05) osadza film we wpisie.

**Na blogu po publikacji:** osadzić film we wpisie pod „Szybką odpowiedzią” (nad TL;DR), z akapitem i polem `filmy` (VideoObject) oraz kadrem `public/wideo/czyszczenie-glowicy-zebra.jpg` z miniatury — tak jak przy Ribbon Out.

## Poprawki Jakuba 3.12.2026 (wersja 2, 3:04)

1. **c18 — lektor nie wymienia modeli** („Lektor niech nie wymienia tych modeli, tylko powie że drukarki widoczne na ekranie”): „Te kroki działają we wszystkich drukarkach widocznych na ekranie, od biurkowych po przemysłowe.” Pola modeli na planszy zostają i powiększają się w rytm lektora. Rozdział o modelach połączony z ostatnim (c18 ma 5 s, rozdział musi mieć ≥ 10 s).
2. **c09 — niejasna grafika patyczków** („jak się przetrze, to dopiero wtedy robi się patyczek brudny, a nie czysty”): plansza pokazuje teraz kolejne patyczki *po przetarciu głowicy* („1. patyczek — brudny”, „2. patyczek — mniej brudu”, „3. patyczek — czysty ✓”) z podpisem „Czysty patyczek po przetarciu = czysta głowica”; lektor: „Przecieraj kolejnymi, nowymi patyczkami. Gdy patyczek po przetarciu zostaje czysty, głowica jest czysta.”

Sceny 9 i 18 nagrane drugi raz (eleven_v4, wersja 1 z 2, tekst zgodny z timestampami ElevenLabs) i wklejone `lektor-podmien.py`; podkład przycięty na nowo do 3:04.

## Poprawki we wpisie na blogu (3.12.2026)

Żeby film i wpis mówiły to samo: kierunek czyszczenia według Zebry (biurkowe od środka do brzegów, ZT od końca do końca), tabela „Ile kosztuje wymiana głowicy” zgodna z cennikiem napraw (ceny głowic ze sklepu + montaż, gwarancja 6 mies.), karty czyszczące opisane jako akcesoria innych producentów (Zebra w instrukcjach zaleca pisak), sprężone powietrze z puszki.

## Short (pomysł Jakuba — 35 s)

Zob. `docs/youtube/short-czyszczenie-glowicy/`.
