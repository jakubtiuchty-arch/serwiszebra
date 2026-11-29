# Drukarka Zebra nie drukuje — 7 najczęstszych przyczyn (film-hub diagnostyczny)

**Źródło:** scenariusz i strategia Jakuba (29.11: jeden film-hub dla wszystkich serii, kolejność od najczęstszych przyczyn 35% → 2%, krótki start), sprawdzony z wpisem [Drukarka Zebra nie drukuje etykiet](https://www.serwis-zebry.pl/blog/drukarka-zebra-nie-drukuje-przyczyny-rozwiazania) (`lib/blog.ts`) i wpisem o kalibracji.
**Format:** 16:9, 3:10 (430 słów lektora + 5 s ekranu końcowego), 21 plansz `plansze/n01.png` … `n21.png` (każda ≤ ~13 s mowy).
**Lektor:** `lektor.mp3` (ElevenLabs Piotr, eleven_v4; wersja 1 z 2, scena 1 z wersji 2 — mocniejsza intonacja pytania: 83 → 149 Hz; przerwa między scenami 16 i 17 wydłużona o 0,8 s, bo ElevenLabs ją skrócił; tempo 1,25×, −14 LUFS) · **Napisy:** `napisy-pl.srt`
**Banerek:** n05 (przyczyna 2, kalibracja) z dźwiękami (`dzwieki/`, tylko lokalnie) · **Modele:** n19 — 6 pól powiększanych w rytm lektora (ostatnie „ZQ” na końcu zdania).
**Zdjęcia:** ZD421t (zamknięta i otwarta z kasetą taśmy), ZD220t, ZT411, ZQ620 ze sklepu; panel ZD621 (poprawiony przez Jakuba, z filmu 1/5) z PAUSE + CANCEL; GK420d (zdjęcie Jakuba, z 2/5) z FEED. Reszta to schematy z podpisami (droga taśmy, test kartki, białe linie, kolejka Windows, wymiary etykiety, kod ZPL, zasilanie) — ilustracje z bloga są komiksowe.
**Miniatura:** `miniatura.jpg` — „DRUKARKA ZEBRA / NIE DRUKUJE? / 7 PRZYCZYN” + ZD421t z czerwonym „!”.

## Zmiany względem scenariusza Jakuba (zasady kanału)

1. Start jako pytanie z „Czy”: „Czy twoja drukarka Zebra przestała drukować…?”.
2. Kalibracja wg modeli jak we wpisie: ZD421 i ZD621 → PAUSE + CANCEL 2 s, GK420 i ZD220 → FEED, puść po 2 mignięciach (nie „w serii ZD”, bo ZD220/ZD230 kalibruje FEED).
3. Głowica: „99-procentowym alkoholem” — bez „IPA” (28.11: lektor czytał „Ipea”).
4. Zasilacz: „może powodować problemy” (tak jest we wpisie), nie „potrafi blokować start”.
5. Koniec: „wycena przed naprawą” zamiast „bezpłatnej diagnostyki” (29.11: nic nie ma za darmo) + „Link masz w opisie”.
6. Długie sceny (taśma, kalibracja, głowica, sterowniki, format, ZPL, zasilanie) podzielone na 2–3 plansze.
7. „35% przypadków” bez dopisku „w modelach termotransferowych” w lektorze (we wpisie to 35% wszystkich przypadków); na planszy uwaga „dotyczy druku termotransferowego”.

## Sprawdzone z treścią strony

- Procenty 35 / 25 / 15 / 10 / 10 / 3 / 2 i „60% = taśma lub kalibracja” — tabela i „Szybka odpowiedź” wpisu.
- Test białej kartki, taśma pod głowicą, strona barwiąca do etykiety — wpis, sekcja 2.
- Sprężone powietrze na czujnik, Zebra Setup Utilities › Open Printer Tools › Action › Calibrate Media — wpis, sekcja 3.
- Białe pionowe linie, blady wydruk mimo nowej taśmy, żywotność głowicy 1–3 mln cm — sekcja 4.
- Sterowniki ZDesigner (odinstaluj, zainstaluj, restart, domyślna), format (wymiary, Gap / Black Mark / Continuous), ZPL vs EPL + kod testowy — sekcje 5–7 (kod w opisie filmu = kod z wpisu).
- Zasilanie: gniazdko, kabel USB/Ethernet, restart 30 s, oryginalny zasilacz w serii ZD — sekcja 1.
- Kiedy do serwisu, „od 150 zł”, głowica 450–2400 zł, 5–7 dni, 12 mies. gwarancji, odbiór kurierem — wpis (FAQ, „Diagnostyka w autoryzowanym serwisie”).
- **Poprawione na stronie (29.11):** w tabeli modeli GC420d miało „Sprawdź orientację ribbonu” — GC420d drukuje termicznie, bez taśmy; teraz „Użyj etykiet termicznych…, stroną do druku do góry”.

## Scenariusz

| Czas | Plansza | Lektor |
|---|---|---|
| 0:00–0:10 | **n01** | Czy twoja drukarka Zebra przestała drukować albo drukuje puste etykiety? Oto siedem najczęstszych przyczyn — od najprostszych, które rozwiążesz w dwie minuty, po usterki do serwisu. |
| 0:10–0:19 | **n02** | Numer jeden, aż trzydzieści pięć procent przypadków: odwrotnie założona taśma barwiąca, czyli ribbon. Etykiety wychodzą puste albo drukarka zgłasza błąd Ribbon Out. |
| 0:19–0:27 | **n03** | Otwórz pokrywę i sprawdź, czy taśma nie jest zerwana, czy przechodzi pod głowicą i czy strona barwiąca jest skierowana w dół, do etykiety. |
| 0:27–0:33 | **n04** | Szybki test: przyłóż białą kartkę do taśmy i przetrzyj palcem. Strona, która brudzi, musi dotykać etykiety. |
| 0:33–0:43 | **n05** | Numer dwa, dwadzieścia pięć procent zgłoszeń: rozkalibrowany czujnik etykiet. Drukarka szuka początku etykiety, przesuwa wydruk albo wysuwa puste etykiety. |
| 0:43–0:56 | **n06** | Zrób kalibrację: w ZD421 i ZD621 przytrzymaj PAUSE i CANCEL przez dwie sekundy, a w GK420 i ZD220 przytrzymaj FEED i puść po dwóch mignięciach. |
| 0:56–1:02 | **n07** | Jeśli to nie pomaga, przedmuchaj czujnik sprężonym powietrzem albo uruchom Calibrate Media w Zebra Setup Utilities. |
| 1:02–1:11 | **n08** | Numer trzy, piętnaście procent: zabrudzona lub zużyta głowica. Rozpoznasz to po pionowych białych liniach albo bladym wydruku mimo nowej taśmy. |
| 1:11–1:17 | **n09** | Wyłącz drukarkę i przetrzyj głowicę 99-procentowym alkoholem albo kartą czyszczącą Zebra. |
| 1:17–1:25 | **n10** | Głowica to część eksploatacyjna o żywotności od miliona do trzech milionów centymetrów wydruku. Jeśli czyszczenie nie pomaga, trzeba ją wymienić. |
| 1:25–1:32 | **n11** | Numer cztery, dziesięć procent: sterowniki. Drukarka jest widoczna w systemie, ale dokumenty wiszą w kolejce i nic się nie dzieje. |
| 1:32–1:39 | **n12** | Odinstaluj stare sterowniki, zainstaluj najnowsze ZDesigner, zrestartuj komputer i ustaw drukarkę jako domyślną. |
| 1:39–1:46 | **n13** | Numer pięć, kolejne dziesięć procent: zły format etykiety. Wydruk jest ucięty albo między etykietami wychodzą puste. |
| 1:46–1:54 | **n14** | Zmierz etykietę linijką, wpisz dokładne wymiary w sterowniku i sprawdź typ czujnika: Gap, Black Mark albo Continuous. |
| 1:54–2:01 | **n15** | Numer sześć, trzy procent: błąd aplikacji albo języka drukarki. Drukarka reaguje, ale etykieta wychodzi czysta. |
| 2:01–2:10 | **n16** | Sprawdź, czy drukarka pracuje w języku ZPL, a nie EPL, i wyślij krótki kod testowy, na przykład z Zebra Setup Utilities. Gotowy kod masz w opisie. |
| 2:10–2:22 | **n17** | Numer siedem, dwa procent: zasilanie i kable. Jeśli drukarka nie reaguje albo diody nie świecą, sprawdź gniazdko, wymień kabel USB lub sieciowy i odłącz drukarkę od prądu na trzydzieści sekund. |
| 2:22–2:28 | **n18** | W serii ZD używaj oryginalnego zasilacza — zamiennik o za małej mocy może powodować problemy. |
| 2:28–2:41 | **n19** | Ta lista działa we wszystkich modelach: od biurkowych ZD421, ZD220 i GK420, przez przemysłowe ZT411 i ZT230, po mobilne ZQ. |
| 2:41–2:49 | **n20** | Kiedy oddać drukarkę do serwisu? Gdy głowica jest fizycznie uszkodzona, mechanizm nie podaje etykiet, płyta główna zgłasza błędy albo usterka wraca. |
| 2:49–3:10 | **n21** | Naprawy zaczynają się od stu pięćdziesięciu złotych, a wymiana głowicy kosztuje od czterystu pięćdziesięciu do dwóch tysięcy czterystu złotych, zależnie od modelu. Zgłoś drukarkę na serwis-zebry.pl: odbiór kurierem, wycena przed naprawą i dwanaście miesięcy gwarancji. Link masz w opisie. |

## YouTube

**Opublikowane 29.11.2026 (publicznie):** https://youtu.be/yXSTCuuhC3Q — kanał TAKMA (@serwis-zebry). **Miniatura Jakuba** (`miniatura.jpg` = `~/Downloads/nie_drukuje.png` → 1280×720; moja wersja w `miniatura/miniatura-claude.jpg`). Opis z `opis-youtube.txt`, napisy PL, 10 tagów, polski, Nauka i technika, nie dla dzieci, bez płatnej promocji, AI: nie. **Karty:** 0:20 → „Zakładanie taśmy (kalki) w drukarce Zebra ZD421t” („Jak założyć taśmę?”), 0:45 → „Jak skalibrować drukarkę Zebra ZD421 / ZD621 / ZD620?” („Kalibracja krok po kroku”). Ekran końcowy 2:49–3:09 z 4/5. Plik HEVC 9,3 MB (320 kb/s, audio 64 kb/s), SSIM 0,994.

**Tytuł (propozycja 1 Jakuba):**
Drukarka Zebra nie drukuje etykiet? 7 najczęstszych przyczyn i szybka diagnoza

**Opis:** `opis-youtube.txt` (rozdziały z czasów plansz, każdy ≥ 10 s; testowy kod ZPL — lektor mówi „gotowy kod masz w opisie”).

**Tagi:** drukarka zebra nie drukuje, zebra nie drukuje etykiet, zebra puste etykiety, zebra ribbon out, zebra zd421 nie drukuje, zebra gk420 nie drukuje, kalibracja drukarki zebra, głowica zebra białe linie, sterowniki zebra zdesigner, zebra kod zpl test

**Karty YouTube (wg strategii):** przy taśmie (0:10–0:33) → „Zakładanie taśmy (kalki) w drukarce Zebra ZD421t”; przy kalibracji (0:33–1:02) → film o kalibracji (1/5 ZD421 lub 2/5 GK420).
**Ekran końcowy:** 20 s, subskrypcja + film „dopasowany do widza” na lewej połowie n21.
