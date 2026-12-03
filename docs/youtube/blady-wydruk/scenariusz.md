# Film: Blady wydruk w drukarce Zebra — 5 przyczyn i jak to naprawić

**Źródło:** scenariusz Jakuba (29.11.2026, b01–b07), metadane i pomysł na Shorta. Sprawdzone z wpisem `blady-wydruk-drukarka-zebra-przyczyny-rozwiazania`, ze sklepem serwis-zebry.pl (29.11.2026, wyrenderowana strona) i z Zebrą (artykuł 000021588 o Darkness i Speed w ZDesigner V8/V10; ZT411/ZT421 — zasilacz wewnętrzny, wejście 100–240 V AC).
**Format:** 16:9, 1920×1080, **2:37**, 15 plansz, −14 LUFS, banerek subskrypcji z dźwiękami na b10.
**Plansze:** `plansze/b01.png` … `b15.png` (źródło `plansze/plansze.html`, generator w scratchpadzie sesji `blady/plansze-gen.py`, styl jak film o diodzie GK420). Zrzut sterownika: Zebra 000021588, przycięty i powiększony w AI (ByteDance przez Higgsfield, napisy sprawdzone). Etykiety z Labelary, wady wydruku nałożone w PIL. Zdjęcia części ze sklepu (wałki P1112640-216, P1058930-080, zasilacz P1079903-026, głowica P1112640-218).
**Lektor:** `lektor.mp3` (ElevenLabs, głos Piotr, **eleven_v4**, tempo 1,25×). Nagranie z 29.11 (wersja 2 z 2; ElevenLabs pominął pauzę między b12 a b13 — wstawiona ręcznie 1,2 s), w nim 30.11 podmienione b02, b04, b05 (wersja 1 z 2): lektor mówi tylko polskie nazwy — zaczernienie, prędkość druku, opcje wydruku, sterownik Zebry, taśma woskowa / woskowo-żywiczna / żywiczna; Darkness, Speed, Print Options, ZDesigner i WAX / WAX-RESIN / RESIN zostają na planszach (Jakub: „Lektor ma nie czytać tych angielskich tylko polskie”). Próba całego lektora w eleven_multilingual_v2 odrzucona (wolny, „kropka peeee el”, „maaasz”). Pierwsze pytanie kończy się wzniesieniem głosu (~85 → 200 Hz).
**Napisy:** `napisy-pl.srt` (w obrazie napisów nie ma).

## Zmienione względem Twojego scenariusza

1. **Zasilacz GK420 to 24 V / 60 W, nie 20 V / 2,5 A** — oryginał P1025950-042 (sklep: „60 W / 24 V do GK420d, GK420t”). Tak samo poprawione na blogu.
2. **Oryginalny zasilacz nie kosztuje 150–250 zł** — w sklepie 464 zł (GK420) i 594 zł netto (ZD411/ZD421/ZD621), czyli tyle co głowica biurkowa, a nie „ułamek ceny”. Zdanie usunięte; na blogu ceny poprawione.
3. **ZD421/ZD621:** oryginał P1079903-026, 24 V. Mocy nie podaję (sklepy podają różnie, Zebra w specyfikacji nie podaje) — lektor mówi „napięcie i moc muszą się zgadzać z oryginałem”.
4. **ZT411/ZT421** — zasilacz wewnętrzny (Twoja uwaga, potwierdzona w instrukcji Zebry: wejście 100–240 V AC). Na planszy i blogu.
5. **Sterownik:** w ZDesigner V8/V10 Darkness i Speed są w zakładce **Print Options**, nie „Opcje” (tak było w starym V5). Zebra pisze wprost, że niższa prędkość pomaga przy zbyt jasnym wydruku.
6. **Darkness 0–30:** tekstylia 28–32 → 25–30 (Twoja uwaga), na blogu też.
7. **Lektor nie czyta cen ani listy modeli** (Twoja zasada): wartości Darkness, ceny wałków i modele tylko na planszach; ceny wałków ze sklepu z datą (ok. 80 zł netto ZD, 220–340 zł netto ZT).
8. **Pierwsze zdanie z „Czy”**, „Link masz w opisie” przy serwis-zebry.pl, bez „bezpłatna diagnostyka” i bez „12 mies. gwarancji” (regulamin mówi 12 miesięcy, a na stronie kontaktu jest notatka, że takiej gwarancji nie dajecie — w filmie „gwarancja na naprawę” bez liczby), bez „wysyłka 24 h” (sklep: tylko przy dostępności, zasilacz GK420 chwilowo niedostępny).
9. Długie sceny podzielone (plansza ≤ ~15 s): sterownik → skala → wskazówka Speed; taśma → test strony barwiącej; czyszczenie → białe pasy; wałek → kiedy wymienić; zasilacz → tabliczka.

## Scenariusz

| Czas | Plansza | Lektor |
|---|---|---|
| 0:00–0:09 | **b01** | Czy twoja drukarka Zebra drukuje blado, a skaner nie czyta kodów kreskowych? Zobacz pięć najczęstszych przyczyn: od ustawień, które zmienisz w pół minuty, po zużyte części. |
| 0:09–0:21 | **b02** | Przyczyna pierwsza: za niskie zaczernienie albo za wysoka prędkość druku. Jeśli cała etykieta jest równomiernie blada, otwórz preferencje drukowania sterownika Zebry, wejdź w opcje wydruku i podnieś zaczernienie. |
| 0:21–0:30 | **b03** | Skala ma od zera do trzydziestu. Orientacyjne wartości dla papieru termicznego, termotransferu i folii masz na ekranie. Podnoś po dwa, trzy stopnie i drukuj test. |
| 0:30–0:37 | **b04** | Zanim podkręcisz zaczernienie na maksimum, obniż prędkość druku. Wydruk od razu będzie ciemniejszy, a głowica pożyje dłużej. |
| 0:37–0:50 | **b05** | Przyczyna druga, w drukarkach termotransferowych: źle dobrana albo odwrotnie założona taśma barwiąca. Papier matowy wymaga taśmy woskowej, papier powlekany woskowo-żywicznej, a folie i syntetyki żywicznej. |
| 0:50–1:00 | **b06** | Zła para daje blady albo ścierający się nadruk. Sprawdź też stronę barwiącą: przyklej do taśmy kawałek zwykłej taśmy klejącej i oderwij. Strona, która zostawi czarny ślad, musi dotykać etykiety. |
| 1:00–1:15 | **b07** | Przyczyna trzecia: brudna głowica. Jeśli wydruk jest blady tylko miejscami, wyłącz drukarkę, poczekaj, aż głowica ostygnie, i przetrzyj ciemną listwę grzejną patyczkiem z alkoholem izopropylowym 99%, w jednym kierunku. Bez wody i ostrych narzędzi. |
| 1:15–1:25 | **b08** | Poczekaj, aż alkohol wyschnie, i zrób test. Jeśli zostają wyraźne pionowe białe pasy, głowica jest uszkodzona i trzeba ją wymienić. Jak to rozpoznać, pokazujemy w osobnym filmie. |
| 1:25–1:37 | **b09** | Przyczyna czwarta: zużyty wałek dociskowy. To gumowy walec pod głowicą, który dociska etykietę. Gdy wydruk jest jednocześnie blady i rozmazany, szczególnie na wąskich etykietach, otwórz pokrywę i sprawdź gumę. |
| 1:37–1:46 | **b10** | Jeśli wałek jest twardy, wyślizgany albo ma rowki, wymień go, bo nierówny docisk szybko niszczy głowicę. Ceny poglądowe oryginalnych wałków ze sklepu masz na ekranie. |
| 1:46–1:56 | **b11** | Przyczyna piąta, w biurkowych drukarkach Zebra: nieoryginalny zasilacz. Tani zamiennik nie trzyma mocy, więc głowica nie dogrzewa się przy szybszym druku i długich seriach etykiet. |
| 1:56–2:07 | **b12** | Porównaj tabliczkę zasilacza z oryginałem Zebry: napięcie i moc muszą się zgadzać. Parametry oryginalnych zasilaczy masz na ekranie. Drukarki przemysłowe mają zasilacz w środku, więc ten punkt ich nie dotyczy. |
| 2:07–2:13 | **b13** | Te pięć punktów sprawdzisz w każdej drukarce Zebra, biurkowej i przemysłowej. Modele widzisz na ekranie. |
| 2:13–2:21 | **b14** | Jeśli winny jest wałek, głowica albo zasilacz, oryginalną część Zebra zamówisz w naszym sklepie na serwis-zebry.pl. Link masz w opisie. |
| 2:21–2:37 | **b15** | A jeśli wolisz diagnozę, wymianę i kalibrację w autoryzowanym serwisie Zebra, zgłoś drukarkę na serwis-zebry.pl. Odbierzemy ją kurierem z całej Polski, a wycenę dostaniesz przed naprawą. Link masz w opisie. |

## YouTube

**Tytuł (propozycja 1 Jakuba):**
Blady wydruk w drukarce Zebra? 5 najczęstszych przyczyn i jak to naprawić (ZD421, GK420, ZT411)

Opis z rozdziałami: `opis-youtube.txt` (rozdziały z `sceny.json`, każdy ≥ 10 s; pierwszy rozdział do 0:10, bo b01 trwa 9 s).
**Karty:** przy b06 (0:50) → „Zakładanie taśmy (kalki) w drukarce Zebra ZD421t”, przy b08 (1:16) → „Wymiana głowicy w drukarce Zebra…” (https://youtu.be/mKDNDY1r8OA, publikacja 3.12). **Ekran końcowy:** 2:22–2:37, lewa połowa b15. Miniatura Jakuba: `miniatura.jpg`.

**Wgrany 30.11.2026, publikacja poniedziałek 30.11.2026 18:00: https://youtu.be/yZccBbO3CcE** — tytuł, opis z rozdziałami, 16 tagów, język polski, napisy PL, karty 0:50 („Zakładanie taśmy ZD421t”) i 1:16 („Kiedy wymienić głowicę” — film o głowicy prywatny do 3.12, karta pokaże się po jego publikacji), ekran końcowy 2:22–2:37 (import z filmu o wymianie głowicy: subskrypcja + film dopasowany do widza). Wgrany plik skompresowany do 9 MB (HEVC 400 kb/s, limit przesyłania 10 MB).

**Tagi:** blady wydruk zebra, drukarka zebra drukuje za jasno, słaby wydruk zebra, zebra kody kreskowe się nie skanują, zebra darkness ustawienia, zebra print speed, zebra taśma barwiąca wax resin, czyszczenie głowicy zebra ipa 99, zużyty wałek dociskowy zebra, zebra platen roller, zasilacz zebra zamiennik, zebra zd421 blady wydruk, zebra gk420 blady wydruk, zebra zt411 blady wydruk, części zamienne zebra sklep, serwis drukarek zebra

**Na blogu po wgraniu:** osadzić film pod „Tabela szybkiej diagnostyki” (przed punktem 1) z tekstem Jakuba („Wolisz szybką diagnozę na wideo…”, czas poprawić na 2:37). **Osadzony 30.11.2026 (commit b6e3df0)** — pole `filmy` + znacznik `{{film:yZccBbO3CcE}}` w `lib/blog.ts`, kadr `public/wideo/blady-wydruk-zebra.jpg`.

## Short

Zrobiony 30.11.2026: `docs/youtube/short-blady-wydruk/` (0:37, zasilacz i wałek — „2 rzeczy, zanim kupisz głowicę”).
