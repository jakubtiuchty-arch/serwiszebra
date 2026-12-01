# Kontekst pracy — kanał YouTube serwis-zebry.pl (stan na 29.11.2026, rano: poprawki 3/5)

Przekazanie z sesji w chmurze do pracy lokalnej. Wszystko poniżej jest na branchu
**`claude/fervent-curie-0rsro8`** (GitHub: jakubtiuchty-arch/serwiszebra), jeszcze **nie na `main`**.

```bash
git fetch origin && git checkout claude/fervent-curie-0rsro8
cd wideo && npm install && cd ..
npx playwright install chromium        # raz, do generowania plansz PNG
```

## 1. Co jest na branchu, a nie ma na `main`

| Zmiana | Pliki | Do zrobienia |
|---|---|---|
| **Poprawka na stronie:** pliki `Enable QR Code.png` i `Enable DataMatrix.png` miały zamienioną zawartość — wpis o konfiguracji skanera i czat AI pokazywały zły kod przy włączaniu QR | `public/Enable QR Code.png`, `public/Enable DataMatrix.png` (commit f8f73a7) | **Wypchnąć na main** (to błąd widoczny dla klientów) |
| Projekt filmów w Remotion | `wideo/` (osobny `package.json`), `tsconfig.json` (wykluczone `wideo`), `.gitignore` (`/wideo/out/`) | razem z resztą |
| Materiały filmów | `docs/youtube/` | razem z resztą |

Badge ChatGPT / hero i komunikat czatu przy braku środków OpenAI są już na `main` (cherry-pick).
Branch zawiera merge commity — najprościej `git checkout main && git merge claude/fervent-curie-0rsro8`
albo PR. `wideo/` nie wpływa na build Vercela (wykluczone z `tsconfig.json`, Next go nie buduje).

## 2. Filmy

| Katalog | Co | Stan |
|---|---|---|
| `docs/youtube/01-skaner-enter-tab/` | Skaner Zebra: Enter/Tab po skanie (kody do skanowania z ekranu) | plansze + scenariusz + SRT, **bez lektora** |
| `docs/youtube/02-kalibracja-drukarki/` | Kalibracja wszystkich serii w jednym filmie | **zastąpiony** filmami per seria; zostaje jako materiał |
| `docs/youtube/kalibracja-1-zd400-zd600/` | **Kalibracja 1/5 — ZD411, ZD421, ZD611, ZD621, ZD420, ZD620** | **gotowy, wersja 2**: 1:39, −14 LUFS, końcówka na 3 planszach (r07–r09), „Link masz w opisie”; rozdziały: SmartCal od 0:15 (rozdział < 10 s wyłącza wszystkie). Wersję 1 (36 s jednej planszy, −24,7 LUFS) trzeba podmienić na YouTube |
| `docs/youtube/short-kalibracja-nie-pomaga/` | **Short 9:16** do kalibracji 1/5: „kalibracja nie pomaga? 3 rzeczy” | **gotowy**: lektor, 0:35, −14 LUFS, do wgrania z powiązanym filmem |
| `docs/youtube/kalibracja-2-gk-gx-gc/` | **Kalibracja 2/5 — GK420d/t, GX420d/t, GC420d/t** | lektor, napisy, plansze, opis; zdjęcie GK420d od Jakuba (`plansze/gk420d.jpg`), −14 LUFS |
| `docs/youtube/kalibracja-3-zt/` | **Kalibracja 3/5 — ZT411, ZT421, ZT610, ZT620 (ekran dotykowy)** | wersja 29.11: 1:53, −14 LUFS, wstęp jako pytanie („Czy twoja drukarka…?”), „5 kroków”, banerek z dźwiękami; grafika panelu poprawiona (Idle, gładki ekran, górny pasek); **wgrany 29.11: https://youtu.be/-2zZ8mEn7Ro, publikacja 30.11.2026 17:00** |
| `docs/youtube/kalibracja-4-zt-przyciski/` | **Kalibracja 4/5 — ZT220, ZT230, ZT410, ZT420, ZT510 (PAUSE + CANCEL)** | gotowy 29.11: 1:50, −14 LUFS, tekst lektora przez Claude ze wpisu i instrukcji na stronie, zbliżenie panelu ZT510 (AI + poprawione napisy), banerek z dźwiękami, modele w polach powiększanych w rytm lektora; **opublikowany 29.11: https://youtu.be/n4E6Zw6AymI** |
| `docs/youtube/drukarka-nie-drukuje-7-przyczyn/` | **Drukarka Zebra nie drukuje — 7 przyczyn (film-hub)** | gotowy 29.11: 3:10, −14 LUFS, scenariusz Jakuba sprawdzony ze wpisem i dopasowany do zasad kanału, 21 plansz, banerek z dźwiękami, modele w polach, karty do ZD421t (taśma) i 1/5 (kalibracja), miniatura Jakuba; **opublikowany 29.11: https://youtu.be/yXSTCuuhC3Q** |
| `docs/youtube/zebra-setup-utilities/` | **Zebra Setup Utilities — instrukcja krok po kroku (film-hub)** | gotowy 29.11: 3:20, −14 LUFS, scenariusz Jakuba poprawiony pod prawdziwy interfejs ZSU (Add Port, kreator Wired → Internal Print Server → Static, restart po zmianie IP, etykieta konfiguracyjna w zakładce Print, bez „Store/Restore”), 22 plansze na **prawdziwych zrzutach ekranu z sieci** (Zebra 000015720, docs.zebra.com ZT200, SOTI; powiększone w AI — ByteDance upscale przez Higgsfield nie przekręca napisów UI; czerwone ramki usunięte, cudze dane zamazane, źródło podpisane na planszy), banerek z dźwiękami, modele w polach; wpis na blogu poprawiony (75d26b6), pobieranie z /sterowniki, miniatura Jakuba; **wgrany 29.11, publikacja wtorek 1.12.2026 9:00: https://youtu.be/ORTmC4ThMvk** |
| `docs/youtube/jezyk-zpl/` | **Język ZPL od podstaw — komendy, kody kreskowe, QR i szablony** | gotowy 29.11: 3:13, −14 LUFS, scenariusz Jakuba sprawdzony z wpisem i ZPL (QA, = korekcja Q + tryb A; ramka ^GB400 dla marginesu kodu), format „kod po lewej → etykieta po prawej”, **podglądy etykiet z Labelary renderowane z kodu na planszy**, zrzut labelary.com, wymowa komend literami („iks a”, „ef o”), banerek, modele w polach; wpis na blogu poprawiony (203 dpi, QA,), wymowa „depei”, miniatura Jakuba; **wersja 2 (29.11 wieczorem): p16 — lektor i plansza kierują do własnego podglądu https://www.serwis-zebry.pl/podglad-zpl zamiast Labelary.com, 3:15; publikacja środa 2.12.2026 9:00: https://youtu.be/VYdq8-LKiq4** (wersja 1 -usafOVB8-E prywatna, „[STARA WERSJA]”, do usunięcia) |
| `docs/youtube/wymiana-glowicy/` | **Wymiana głowicy w drukarce Zebra — kiedy jest konieczna i ile kosztuje [Cennik 2026]** | gotowy 29.11: 2:39, −14 LUFS, gwarancja na wymianę głowicy 6 mies. (Jakub), lektor bez czytania cen i listy modeli (Jakub), scenariusz Jakuba (gl01–gl07) sprawdzony z wpisem i sklepem; **ceny głowic ze sklepu** (decyzja Jakuba, zaokrąglone, z datą — ceny zmieniają się codziennie), etykiety z Labelary z wadami nałożonymi w PIL (białe pasy, blady wydruk), zrzut karty produktu ZD421t ze sklepu, Odometer przez SGD `odometer.headnew`, banerek na g05; wpis na blogu poprawiony (tabela cen ze sklepu, f729b20); miniatura Jakuba; **wgrany 29.11, publikacja czwartek 3.12.2026 9:00: https://youtu.be/mKDNDY1r8OA** |
| `docs/youtube/gk420-czerwona-dioda/` | **Czerwona dioda w Zebra GK420 — co oznacza mruganie i jak naprawić (film modelowy)** | gotowy 29.11 wieczorem: 3:05 (po poprawkach Jakuba: „GK420t” razem, „Etykiety założone”, panel „GK420” z logo Zebry), −14 LUFS, scenariusz Jakuba (d01–d07) **przebudowany według instrukcji Zebra GK420d/GK420t** (tabela Status Light: nie ma ciągłej czerwonej, Head Open = migająca czerwona jak Media Out/Ribbon Out, przegrzanie = migająca pomarańczowa, sekwencje kolorów, szybkie czerwone = włączenie z FEED → tryb firmware), grafika panelu z diodą w kolorze sygnału + rytm mignięć, ściągawka 10 stanów, banerek z dźwiękami na d09, karta do kalibracji 2/5, zasilacz 60 W / 24 V (nie 20 V); wpis na blogu przepisany według tabeli Zebry; miniatura Jakuba; **wgrany 29.11, publikacja piątek 4.12.2026 9:00: https://youtu.be/XGLT4jIpT60**; Short zrobiony 29.11 (`short-gk420-dioda/`) |
| `docs/youtube/short-gk420-dioda/` | **Short 9:16** do filmu o diodzie GK420: „mruga na czerwono? co oznacza dioda” | gotowy 29.11: 0:46, −14 LUFS, pomysł Jakuba poprawiony według instrukcji Zebry (nie ma ciągłej czerwonej, pomarańczowa = przegrzanie, szybkie czerwone po włączeniu = tryb firmware), 7 plansz z grafiką panelu z filmu, lektor sprawdzony Scribe; plik `~/Desktop/filmy-youtube/short-gk420-dioda.mp4`; **wgrany 29.11 jako prywatny: https://youtube.com/shorts/km60jyq-7wA** (opis, tagi, napisy PL); po publikacji filmu (4.12.2026 9:00) podpiąć „Podobny film” = XGLT4jIpT60 i opublikować |
| `docs/youtube/blady-wydruk/` | **Blady wydruk w drukarce Zebra — 5 przyczyn i jak to naprawić** | gotowy 29.11 w nocy, **30.11 poprawiony lektor (v4): b02, b04, b05 nagrane ponownie z polskimi nazwami zamiast Darkness, Speed, Print Options, ZDesigner, Wax/Resin** (próba z multilingual v2 odrzucona): 2:37, −14 LUFS, scenariusz Jakuba (b01–b07) sprawdzony ze wpisem, sklepem i Zebrą: zasilacz GK420 = 24 V / 60 W (P1025950-042, nie 20 V), oryginalny zasilacz 460–600 zł netto (nie 150–250 zł), ZT = zasilacz wewnętrzny, ZDesigner V8/V10 → Print Options (zrzut z artykułu Zebry 000021588, powiększony w AI), Darkness 0–30; 15 plansz, etykiety z Labelary z wadami w PIL, ceny wałków ze sklepu, banerek z dźwiękami na b10, modele w polach, karty do taśmy ZD421t i głowicy; wpis na blogu poprawiony; miniatura Jakuba; **wgrany 30.11, publikacja poniedziałek 30.11.2026 18:00: https://youtu.be/yZccBbO3CcE** (osadzony we wpisie 30.11); Short: `short-blady-wydruk/` |
| `docs/youtube/short-blady-wydruk/` | **Short 9:16** do filmu o bladym wydruku: „drukuje blado? sprawdź 2 rzeczy, zanim kupisz głowicę” | gotowy 30.11: 0:37, −14 LUFS, eleven_v4 1,25×, pomysł Jakuba (zasilacz + wałek) z poprawkami: „Czy” na początku, „zaczernienie” zamiast Darkness w lektorze, „wyślizgany” jak w filmie, tytuł „2 rzeczy”; 4 plansze ze zdjęciami z filmu; plik `~/Desktop/filmy-youtube/short-blady-wydruk.mp4`; s01 poprawiony („coraz bardziej blado”, Jakub); **wgrany 30.11, publikacja 1.12.2026 8:00: https://youtube.com/shorts/rYJpCrktMjM**; „Podobny film” (yZccBbO3CcE) **podpięty 30.11 po 18:00**, Short dalej zaplanowany na 1.12.2026 8:00 |
| `docs/youtube/sterowniki-windows-11/` | **Sterowniki Zebra w Windows 11 — v10 czy v5, instalacja i naprawa** | gotowy 30.11: 3:00 (po poprawkach Jakuba: „najczęstsze pomyłki”, bez „dpi” i „USB” w lektorze), −14 LUFS, eleven_v4 1,25×, scenariusz Jakuba (w01–w07) sprawdzony z Zebrą i Microsoftem: instalator v10 = jeden plik zddriver-v10…-certified.exe (nie Setup.exe), kreator Install Printer Driver → USB Port / Network Port, KB5055528 bez problemów z drukarkami (bez „95%”), pnputil | findstr nie pokazuje oem*.inf → Get-WindowsDriver; lektor tylko polskie nazwy (wersja dziesiąta/piąta, Bufor wydruku, Sterownik jest niedostępny); 17 plansz, okna Windows/kreatora narysowane w HTML (poglądowe), banerek na w08; wpis na blogu poprawiony (3685b8d); miniatura Jakuba; **wgrany 30.11, publikacja wtorek 1.12.2026 12:00: https://youtu.be/Lc2o_B-rxp4**; osadzony we wpisie 1.12 (2996108); Short: `short-sterowniki-windows-11/` |
| `docs/youtube/short-sterowniki-windows-11/` | **Short 9:16** do filmu o sterownikach: „GK420 nie działa w Windows 11? Sprawdź wersję sterownika” | gotowy 30.11: 0:41, −14 LUFS, eleven_v4 1,25×, pomysł Jakuba z poprawkami („Czy”, bez „90%”, wersja dziesiąta/piąta zamiast ZDesigner v10/v5, Terminal zamiast PowerShell); 4 plansze; plik `~/Desktop/filmy-youtube/short-sterowniki-windows-11.mp4`; **wgrany 30.11, publikacja środa 2.12.2026 8:00: https://youtube.com/shorts/nkLnzy4Vsew**; **„Podobny film” Lc2o_B-rxp4 podpięty 1.12.2026 (po publikacji filmu), Short dalej zaplanowany na 2.12.2026 8:00** |
| `docs/youtube/firmware-zebra/` | **Jak zaktualizować firmware drukarki Zebra — ZSU, ZDownloader, pendrive i sieć** | gotowy 30.11: 3:10, −14 LUFS, eleven_v4 1,25×, materiał Jakuba (f01–f08) sprawdzony z dokumentacją Zebry: nowa scena o trybie chronionym UE (Link-OS 7.4.2, od 08.2025 aktualizacja/FTP/USB Mirror domyślnie wyłączone → Nucleus Connector, Allow Firmware Updates), etykieta konfiguracyjna FEED + CANCEL 2 s / FEED 1 mignięcie (GK420, ZD220/230), gałęzie firmware per model (nie V84 dla wszystkich), kopia ustawień = Save Settings To File (bez Store/Restore), pendrive FAT do 1 TB w Zebra/appl (nie FAT32/32 GB), ZD220/230 bez USB Host, bez metody przez stronę www (tylko FTP), tryb wymuszonego wgrywania per model; 17 plansz (zrzut Send file z filmu o ZSU, ZDownloader i kreator ZSU poglądowe), banerek na f13; wpis na blogu i /sterowniki poprawione (c0bad9d); plik `~/Desktop/filmy-youtube/firmware-zebra.mp4`; miniatura Jakuba; karty: f03 → j23hH5QW_c8, f07 → ORTmC4ThMvk; ekran końcowy z „Wymiany głowicy” od 2:56; **wgrany 30.11, publikacja czwartek 3.12.2026 16:00: https://youtu.be/CS773yN9fdU** (osadzenie we wpisie: zadanie 3.12 16:05); Short: `short-firmware-zebra/` |
| `docs/youtube/short-firmware-zebra/` | **Short 9:16** do filmu o firmware: „Aktualizujesz firmware w drukarce Zebra? 3 błędy, które potrafią ją zablokować” | gotowy 30.11: 0:44, −14 LUFS, eleven_v4 1,25× (wersja 2 z 2 — wersja 1 utknęła w ElevenLabs), pomysł Jakuba z poprawkami: „Czy” na początku, kopia ustawień = Save Settings To File (bez „backup”, bez kasowania szablonów), bez „pendrive powyżej 32 GB” (Zebra: FAT do 1 TB), dodany tryb chroniony UE; 5 plansz; plik `~/Desktop/filmy-youtube/short-firmware-zebra.mp4`; **wgrany 30.11, publikacja piątek 4.12.2026 8:00: https://youtube.com/shorts/05v1jbI7OEk**; „Podobny film” (CS773yN9fdU) podpina zadanie 3.12 16:20 |
| `docs/youtube/ribbon-out/` | **Błąd Ribbon Out w drukarce Zebra mimo taśmy — 6 przyczyn i naprawa** | gotowy 30.11 wieczorem, **po poprawkach lektora 3:32** (druga analiza od Jakuba: sceny r02, r04, r06, r07, r09, r10, r14, r15, r16 nagrane drugi raz i wklejone `lektor-podmien.py`; „czyli Ribbon In”, „sterownik ZDesigner”, odcinek startowy nowej rolki, reset „samej drukarki, bez ustawień sieci”, 7 modeli w lektorze r16 na prośbę Jakuba; nieprzyjęte: PAUSE + FEED + CANCEL zostaje przy ZD421/ZD621 — tak mówi instrukcja Zebry, r01 z „Czy”, r18 bez sklepu z taśmami), −14 LUFS, eleven_v4 1,25× (wersja 1; brak pauzy między scenami 12/13 → 1,3 s ciszy wstawione w `lektor-surowy.mp3` w 171,78 s, sprawdzone słowami ze Scribe), materiał Jakuba sprawdzony z dokumentacją Zebry: nawój CSO (CSI tylko z opcjonalnym trzpieniem w ZT), ścieżka Print → Print Quality → Print Type (nie „Print Method”), sterownik nadpisuje drukarkę (Printing mode), RIBBON IN w ZT, szerokości taśm ze specyfikacji (ZT nie 25 mm), kalibracja ręczna PAUSE + FEED + CANCEL / ~JC obejmuje czujnik taśmy (PAUSE + CANCEL = SmartCal, tylko etykiety), nowa przyczyna: kalibracja bez taśmy; bez nieistniejącego `device.sensor.ribbon` (w opisie ~HQES, ezpl.print_method); sklep nie sprzedaje taśm → bez kafelka sklepu; bez ceny czujnika (sprzeczne ceny na stronie); 18 plansz, zrzut ZDesigner (Zebra 000021588), banerek na r07, modele w polach na r16; wpis na blogu przepisany (59a7541); plik `~/Desktop/filmy-youtube/ribbon-out.mp4`; miniatura Jakuba; karty: r08 (1:14) → NK0PaDKg4lg (taśma ZD421t), r14 (2:28) → kalibracja 1/5 („Jak skalibrować drukarkę Zebra ZD421 / ZD621 / ZD620?”); ekran końcowy z filmu o firmware od 3:18; **wgrany 30.11, publikacja środa 2.12.2026 16:00: https://youtu.be/uZ9yX-PrPu0** (po publikacji osadzić film we wpisie — zadanie 2.12 16:05) |
| — | Kalibracja 5/5 | „Kalibracja nie działa?” — czyszczenie czujnika, Zebra Setup Utilities; po publikacji podmienić film w ekranach końcowych 2/5, 3/5, 4/5 |

Każdy katalog filmu:
- `plansze/plansze.html` → `plansze/*.png` (4K) — źródło plansz, edytujesz HTML, generujesz PNG,
- `sceny.json` — sceny: plansza, tekst lektora (w zapisie „jak na drukarce”), czasy `od/do`, `tekstOd/tekstDo`, `kod: true` = plansza nieruchoma,
- `lektor-surowy.mp3` (z ElevenLabs) → `lektor.mp3` (przycięty i przyspieszony),
- `napisy-pl.srt` — napisy na YouTube (w filmie napisów **nie ma**, decyzja Jakuba),
- `scenariusz.md` — tabela scen, tytuł, opis z rozdziałami, tagi.

Gotowych MP4 nie ma w repo (`wideo/out/` jest w .gitignore) — renderuje się je od nowa w kilka minut.

## 3. Przepis na film (kolejność)

```bash
cd wideo
# 1. plansze: edytuj docs/youtube/<film>/plansze/plansze.html, potem:
node scripts/plansze-png.mjs <film>
#    elementy do animacji (data-anim, np. pola modeli): node scripts/elementy-png.mjs <film>  (po plansze-png!)
# 2. tekst dla ElevenLabs (z polską wymową, sceny rozdzielone [long pause]):
python3 scripts/tekst-lektora.py <film>            # albo numery scen, np. 3 5
# 3. wygeneruj mowę w ElevenLabs (głos i model niżej), zapisz jako docs/youtube/<film>/lektor-surowy.mp3
#    poprawka tylko kilku scen: nagraj je razem i wklej:
python3 scripts/lektor-podmien.py <film> nowe.mp3 3 5
# 4. przytnij, przyspiesz, przelicz czasy scen w sceny.json:
python3 scripts/lektor-tempo.py <film> --tempo 1.25            # film (5 s planszy końcowej)
python3 scripts/lektor-tempo.py <short> --tempo 1.25 --koniec 1 --lufs -14   # Short
#    ⚠ „mały odstęp — sprawdź podział scen”: ElevenLabs bywa, że zrobi pauzę 1,5 s także w środku sceny
#    (kalibracja 2/5, ostatnia scena). Porównaj długości odcinków między pauzami z liczbą słów scen:
#    albo podziel scenę w tym miejscu na dwie plansze (tak zrobione w 2/5), albo skróć pauzę do ~0,5 s.
# 5. napisy SRT:
node scripts/napisy-srt.mjs <film>
# 6. render:
npx remotion render src/index.ts <IdKompozycji> out/<film>.mp4
# podgląd: npm run studio
```

Nowy film: katalog w `docs/youtube/`, `sceny.json` jak w kalibracji 1/5, wpis w tablicy `FILMY` w `wideo/src/Root.tsx`
(np. `{ id: 'Kalibracja2-…', katalog: 'kalibracja-2-…', dane: kalibracja2 }`).
`ffmpeg` skrypty biorą z `wideo/node_modules/@remotion/compositor-*` (na macOS z `DYLD_LIBRARY_PATH`, bez tego błąd dyld), a gdy go nie ma — systemowy.
Plansze: `plansze-png.mjs` wczytuje Inter i JetBrains Mono z Google Fonts (lokalnie nie są zainstalowane).

**Short 9:16:** wpis w `FILMY` z `pionowy: true` (kompozycja 1080×1920), plansze `.slide` 1080×1920 (PNG 2160×3840).
Treść w strefie x 70–970, y 280–1520 (dół ~400 px zostaje pusty): nad nią pasek Shorts, pod nią tytuł, kanał i link do powiązanego filmu,
po prawej przyciski. Wzór: `short-kalibracja-nie-pomaga/plansze/plansze.html`. Głośność `--lufs -14`, koniec `--koniec 1`.

## 4. Ustalenia Jakuba (obowiązują w kolejnych filmach)

- **Głos:** ElevenLabs „Piotr” `o2xdfKUpc1Bwq7RchZuW`, model **`eleven_v4`**, generowane 2 wersje, brana pierwsza. **Nie zmieniać modelu.** 30.11.2026 film o bladym wydruku nagrany próbnie w `eleven_multilingual_v2` (żeby angielskie słowa brzmiały z polskim akcentem) — Jakub: „Coś popsułeś! Poprzednie filmiki były OK! … lektor zwalnia i mówi powolutko kropka peeee el. To nie do przyjęcia”. v2 dodatkowo przeciągał samogłoski („maaasz na ekranie”) i mówił wolniej. Wrócono do v4; angielskie słowa zastępuje się polskimi (niżej).
- **Tempo:** przyspieszenie **1,25×** (atempo, ton bez zmian), przerwy między scenami 0,5 s, plansza wchodzi 0,35 s przed głosem.
- **Koniec:** ostatnia plansza stoi **5 s** po lektorze (minimum na ekran końcowy YouTube); lewa połowa ostatniej planszy pusta na elementy końcowe.
- **Bez napisów w obrazie.** SRT tylko do wgrania na YouTube.
- **Plansza najwyżej ~10–15 s** (28.11: „29 sekund to za dużo”). Długą scenę dziel na zdania — osobna plansza na każde, ostatnia może mieć +5 s ekranu końcowego.
- **Wymowa** — `docs/youtube/wymowa.json`: wszystkie angielskie słowa po polsku (PAUSE → pauzę, CANCEL → kancel, FEED → fid, Sensors → sensor, STATUS → status, SmartCal → smartkal, Manual Calibration → menual kalibrejszyn, Black Mark → blek mark, Zebra Setup Utilities → Zebra setap jutilitis, serwis-zebry.pl → serwis zebry kropka pe el). **Numery modeli słownie:** ZD411 → „ZD czterysta jedenaście” (automatycznie). Plansze, SRT i opisy zostają w zapisie „jak na drukarce”. Nowe angielskie słowo w scenariuszu = dopisać do `wymowa.json`. **Przyciski w lektorze po polsku** (30.11, uwaga do filmu o Ribbon Out: „kancel” lektor czyta twardo jak „kancelaria”): „przyciski pauzy, wysuwu i anulowania”, na planszy PAUSE + FEED + CANCEL.
- **Słownictwo:** nie „wypluwa” — „wysuwa puste etykiety”.
- **„Odbiór kurierem”, nie „bezpłatny odbiór kurierem”** (28.11) — odbiór nie jest bezpłatny; od filmu 3/5 w lektorze, na planszach i w opisach. Starszych filmów nie przerabiamy. Strona poprawiona 29.11 (3c466e5, ed2c039): nigdzie już „bezpłatny”, regulamin §6 = przy akceptacji transport w cenie naprawy, przy rezygnacji 2 × 21 zł netto.
- **NIC NIE MA ZA DARMO** (29.11) — w lektorze, na planszach, w opisach i miniaturach żadnego „darmowy / bezpłatny / gratis / za darmo”: nie „darmowa wycena”, tylko „wycena przed naprawą”; nie „bezpłatny odbiór”, tylko „odbiór kurierem”. Starszych filmów nie przerabiamy.
- **Wstęp bez wyliczania modeli** (28.11) — modele na planszy i pod koniec filmu.
- **Modele w osobnych polach, po kolei lekko się powiększają** (29.11): każdy model to osobne pole z `data-anim` w `plansze.html` (nie jeden napis „ZT220 · ZT230 · …”); `node scripts/elementy-png.mjs <film>` po `plansze-png.mjs` wycina pola do `plansze/anim/` i dopisuje `elementy` do scen, `Film.tsx` powiększa je kolejno do **1,25×** (jedno powiększenie ok. 1,3 s), **zsynchronizowane z lektorem**: pierwsze ~1 s po początku mowy w scenie, **ostatnie w chwili, gdy lektor kończy scenę** (29.11: „za mało i za szybko”). Pola zostają też na planszy PNG, animowana kopia leży dokładnie na nich.
- **Wymowa skrótów (29.11):** IP → „aj pi”, SGD → „es gie de”, Install → „instal” (nie „instol”) — w `wymowa.json`.
- **Pobieranie programów i sterowników (29.11):** klienta kierujemy na https://www.serwis-zebry.pl/sterowniki (plansza, lektor: „z zakładki Sterowniki na serwis-zebry.pl”, opis), nie na zebra.com.
- **Kod na ekranie (29.11, film o ZPL):** edytor z podświetlaną linią + prawdziwy podgląd etykiety z Labelary (`api.labelary.com/v1/printers/8dpmm/labels/<szer>x<wys>/0/`, POST z kodem) — darmowe API ma limit zapytań, po kilkunastu szybkich zapytaniach chwilowo odrzuca; zrzut strony labelary.com przez permalink `viewer.html?density=8&width=…&height=…&units=inches&zpl=…`.
- **Podgląd etykiet ZPL (29.11 wieczorem):** klientów, którzy mają przetestować kod ZPL, kierujemy na **własny podgląd https://www.serwis-zebry.pl/podglad-zpl** (lektor: „do podglądu ZPL na serwis-zebry.pl” + „Link masz w opisie”, plansza ze zrzutem podstrony, opis), nie na labelary.com. Podglądy etykiet na planszach można nadal renderować przez Labelary albo przez silnik z `lib/zpl` (repo `~/projects/zpl-podglad`, kody i QR identyczne z Labelary).
- **Ceny ze sklepu w filmach (29.11, film o głowicy):** ceny i dostępność brać z wyrenderowanej strony sklepu (Playwright, `document.body.innerText`), nie z HTML ani JSON-LD — w HTML są ceny z bufora strony (np. ZD421 510 zł), a strona po załadowaniu pokazuje aktualne (519 zł). Ceny zmieniają się z dnia na dzień: w lektorze „około”, na planszy zaokrąglone z datą.
- **Lektor nie czyta cen ani długich list modeli (Jakub 29.11, film o głowicy):** ceny tylko na planszy; lektor mówi, że to ceny poglądowe widoczne na ekranie, z miesiącem i rokiem, i że link do sklepu jest w opisie. Listy modeli też tylko na planszy, bez wyliczania w lektorze — za długo trwa.
- **Zrzuty ekranu zawsze ostre (29.11):** każdy zrzut z sieci powiększyć w AI (Higgsfield `upscale_image`, ByteDance 4K), potem sprawdzić napisy w zbliżeniu.
- **„W modelach ZT”**, nie „w modelach z przyciskami” (29.11, wstęp 4/5).
- **Pierwsze zdanie to pytanie z „Czy”** (29.11): „Czy twoja drukarka Zebra ZT wysuwa puste etykiety…?” — samo „Drukarka … wysuwa…?” lektor czyta jak twierdzenie, mimo znaku zapytania. Intonację sprawdzić: na końcu pytania głos ma wyraźnie iść w górę (w 3/5 ok. 96 → 204 Hz).
- **„Kroki”, nie „dotknięcia”** (29.11): „kalibrację uruchomisz w pięciu krokach”.
- **Gotowe filmy** do `~/Desktop/filmy-youtube/` — folder wyłączony z iCloud (`xattr -w 'com.apple.fileprovider.ignore#P' 1`, sprawdzenie: `fileproviderctl evaluate <folder>` → `isExcludedFromSync = 1`). Nie na sam Pulpit: Pulpit jest w iCloud i filmy znikają z dysku („dataless”).
- **Banerek „Subskrybuj + dzwonek”** w środku filmu, w najważniejszym momencie, bez lektora: `"baner": {"plansza": "z03.png", "start": 1.0, "dlugosc": 4.5}` w `sceny.json` (komponent `wideo/src/BanerSubskrypcji.tsx`, lewy dolny róg — tam plansza musi mieć wolne miejsce). **Z dźwiękiem** (29.11): kliknięcie przy „Subskrybuj” i przy dzwonku + dzwonek — `"dzwieki": {"klik": "dzwieki/klik.mp3", "dzwonek": "dzwieki/dzwonek.mp3"}` w `baner`. Pliki z Epidemic Sound przez Higgsfield (`search_sound_effects` → `download_sound_effect`, kliknięcie: „Apple, Mighty Mouse, Click”, dzwonek: „Alert Chime, Bell, Bright, Positive”) — licencja na jeden film, więc **każdy film pobiera je od nowa** do własnego `dzwieki/`. **Nie do gita** (repo jest publiczne): `docs/youtube/*/dzwieki/` jest w `.gitignore`, pliki są tylko lokalnie.
- **Przyciski i ekran zawsze w zbliżeniu**, gdy lektor o nich mówi (duży wycinek zdjęcia, w razie potrzeby powiększony w AI i sprawdzony — AI potrafi przekręcić napisy).
- **Grafiki mają być zrozumiałe dla klienta** — schemat „źle / dobrze” z podpisami zamiast samych kształtów.
- **„Link masz w opisie”:** gdy lektor mówi „serwis-zebry.pl”, dodaje „Link masz w opisie” (28.11), a plansza ma dopisek „Link masz w opisie ↓”. W Shortach nie — tam linki w opisie nie są klikalne (klikalny jest tylko „Powiązany film”).
- **Miniatury robi teraz Jakub** (29.11: „miniaturę ja wygeneruję”) — moją tylko jako zapas; jego plik z `~/Downloads` → JPG 1280×720 (limit YouTube 2 MB) do `miniatura.jpg`.
- **Rozdziały YouTube:** pierwszy od 0:00, co najmniej 3, każdy ≥ 10 s — inaczej YouTube nie pokaże żadnego.
- **Belka marki** na każdej planszy (prawy górny róg): znak TAKMA (kula, `logo-takma.png`) + „TAKMA Autoryzowany Serwis” (bez przecinka) + logo Zebra.
- **Plansze:** granat + cyjan/zieleń/żółć jak miniatury v4, font Inter, **prawdziwe zdjęcia urządzeń** z `public/sklep_photo/urzadzenia/` (brak GK420). Zbliżenie panelu ZD621 poprawione przez Jakuba w AI: `plansze/panel-zd621.png` (2000×778, kadr 18:7 — obwódki przycisków zależą od kadru).
- **Wariant d/t czytany razem z numerem (Jakub 29.11):** GK420t → „GK czterysta dwadzieściate”, GK420d → „…dwadzieściade” (`wymowa.json`); osobne „…dwadzieścia te” brzmi jak dwa słowa.
- **Grafiki urządzeń bez wariantu i z prawdziwym logo (Jakub 29.11):** na grafice panelu nazwa serii („GK420”), nie „GK420d” — właściciele GK420t uznają, że film nie jest dla nich; logo Zebry z `logo-zebra.png` (głowa zebry), nie atrapa z kresek.
- **„Etykiety założone”**, nie „Etykiety są” (Jakub 29.11).
- **Bez skrótów czytanych literami tam, gdzie się da** (Jakub 30.11, film o sterownikach: „Znów czyta 203 dp…i, usb — popraw”): eleven_v4 czyta „de pe i” i „u es be” z pauzami („i”, „u” brzmią jak osobne słowa). „dpi” lektor mówi **„de pe i”** (Jakub 30.11: „dwieście trzy punkty na cal — nie!! Ma mówić 203 depei”, potem „de pe i”; zlane „depei” też źle). W `wymowa.json`: dpi → „de-pe-i” — z łącznikami sylaby idą płynniej niż „de pe i” ze spacjami (Jakub po odsłuchu: „Tak, dobrze”), a USB omija („odłącz drukarkę od komputera”, „aktualny port drukarki”, „gniazdo kabla”); skrót zostaje na planszy. Też: „tutaj dochodzi do najczęstszych pomyłek”, nie „na tym myli się najwięcej osób”.
- **Angielskiej nazwy, która ma polski odpowiednik, lektor nie czyta** (Jakub 30.11 przy WAX / WAX-RESIN / RESIN: „Lektor ma nie czytać tych angielskich tylko polskie”): lektor mówi polską nazwę, angielska zostaje tylko na planszy. W filmie o bladym wydruku: taśma woskowa / woskowo-żywiczna / żywiczna, zaczernienie (Darkness), prędkość druku (Speed), opcje wydruku (Print Options), sterownik Zebry (ZDesigner). eleven_v4 czyta angielskie słowa po angielsku nawet przy polskiej pisowni, więc to jedyny sposób w v4.
- **Angielskie słowa z polskim akcentem** (Jakub 29.11, dwa razy: „firmłer”, nie „fymłe”; w filmie o bladym wydruku wszystkie: Darkness, Speed, Print Options, Wax/Resin, ZDesigner — mimo pisowni „darknes”, „spid”, „print opszyns”, „łaks rezin”, „zet dizajner” w `wymowa.json` model eleven_v4 czytał je po angielsku). **Transkrypcja nie sprawdza wymowy:** Scribe podpięty do węzła nagrania (0 kredytów) oddaje tekst promptu razem z „[long pause]”, a prawdziwa transkrypcja dołączonego pliku (płatna) i tak zapisuje Darkness, Speed, ZDesigner po angielsku — akcentu nie wykaże. Wymowę angielskich słów sprawdza tylko ucho Jakuba: przy nowych słowach najpierw krótka próbka wariantów (próbka A/B/C 29.11 w `~/Desktop/filmy-youtube/probka-wymowy-ABC.mp3`), potem cały lektor. Wynik 30.11: z próbki Jakub wybrał wersję B (`eleven_multilingual_v2`), ale cały lektor w v2 okazał się zły (wolny, „kropka peeee el”, „maaasz”) — **v2 odrzucony, zostaje v4, a angielskie nazwy z polskim odpowiednikiem lektor mówi po polsku** (punkt wyżej). Krótka próbka kilku słów nie pokazuje, jak model brzmi w całym filmie.
- **„Dioda”, nie „lampka”** (Jakub 29.11) — w lektorze i na planszach; „lampka” najwyżej w tagach i frazach SEO.
- **Znaczenia diod i przycisków sprawdzać z instrukcją Zebry** (docs.zebra.com, tabela „Status Light Descriptions”, „Feed Button Modes”), nie tylko z wpisem (29.11, film o diodzie GK420: wpis i scenariusz miały zły dekoder).
- **Każdy scenariusz sprawdzać z treścią strony** (wpis `kalibracja-drukarki-zebra-poradnik-krok-po-kroku` w `lib/blog.ts`, instrukcje w `lib/polish-manuals.ts`) — lektor AI powtórzy każdy błąd.

## 5. Otwarte sprawy

1. **„Darmowa wycena”** w r07 kalibracji 1/5 — Jakub zostawił świadomie. Regulamin/cennik: diagnostyka bezpłatna tylko przy zleceniu naprawy, przy rezygnacji 99 zł netto (`app/serwis-drukarek-zebra/page.tsx:697`, `app/regulamin`).
2. **„Kliknij film na ekranie”** w r07 — działa dopiero po publikacji filmu 5/5 i podpięciu go w ekranie końcowym.
3. **Wgrywanie na YouTube** — Claude robi to przez Claude in Chrome w YouTube Studio Jakuba (28.11: film 2/5):
   - **kanał:** przełącz na „TAKMA - Autoryzowany Serwis Zebra” (@serwis-zebry) — Studio otwiera się na prywatnym „Jakub T.”,
   - **plik:** narzędzie przyjmuje do 10 MB → `ffmpeg -i film.mp4 -c:v libx265 -preset slow -b:v 680k` (2 przebiegi) `-tag:v hvc1 -c:a aac -b:a 96k -ac 1` daje ~9 MB przy SSIM ~0,996 (film 1:30); **dłuższy film → niższy bitrate**: 1:53 → `-b:v 570k`, 1:50 → `-b:v 590k`, audio `80k`; 3:10 → `-b:v 320k`, audio `64k` = 9,3 MB (SSIM 0,994); 3:20 → `-b:v 305k`, audio `64k` = 9,3 MB; 3:05 → `-b:v 330k`, audio `64k` = 9,2 MB (cel ≈ 9,3 MB · 8 / długość w s = łączny kb/s),
   - miniatura JPG 1280×720, napisy przez ukryte pole pliku (nie klikać „Dalej” w oknie napisów — otwiera systemowy wybór pliku),
   - **Short z powiązanym filmem:** pole „Podobny film” (krok Elementy filmu) pokazuje tylko filmy już opublikowane — zaplanowanego ani prywatnego nie da się wybrać. Short do filmu, który jeszcze nie wyszedł, zapisać jako prywatny i podpiąć film po jego publikacji. Shorty nie mają karty ani ekranu końcowego, a miniatury z pliku nie da się wgrać,
   - przełącznik kanałów jest wspólny dla całej przeglądarki (inne sesje pracują na „Zamiast instrukcji”) — po wgraniu przełączyć z powrotem na kanał, który był wybrany (`youtube.com/channel_switcher`),
   - rozdziały w opisie zawsze z czasów plansz w `sceny.json` (każdy ≥ 10 s), ekran końcowy na lewej połowie ostatnich plansz, publikacja „Zaplanuj”, strefa GMT+1.
4. **Sprzeczności na stronie** wykryte przy sprawdzaniu (do ujednolicenia osobno):
   - wpis o diodach mówi „przytrzymaj FEED przy włączaniu”, wpis o kalibracji przed tym ostrzega (tryb serwisowy),
   - ceny wymiany czujnika w różnych wpisach: od 100–200 zł do 150–550 zł,
   - instrukcja ZT610 na stronie raz pisze „LCD z przyciskami”, raz „kolorowy ekran dotykowy”,
   - PAUSE + FEED + CANCEL dla ZT411/ZT421 jest tylko we wpisie, instrukcje tego nie mają,
   - wpis o konfiguracji skanera obiecuje QR/DataMatrix na LI2208/LI4278 — to skanery tylko 1D.
   - ~~wpis `zebra-gk420-czerwona-dioda-diagnostyka`: reset „po 6 mignięciach” i kalibracja przez włączanie z FEED~~ — poprawione 28.11.2026 (commit 864c99e).
5. **Film 01 (skaner):** przed publikacją sprawdzić na prawdziwym skanerze kod „Tab Key” i skanowanie kodów z wgranego filmu w 1080p.
6. **Prompt na miniaturę** (styl v4, bez tekstu) jest w `docs/youtube/01-skaner-enter-tab/scenariusz.md`; miniatur jeszcze nie generowano.

## 6. Środowisko chmurowe (gdyby wracać do chmury)

Utworzone osobne środowisko „serwiszebra” z dostępem do `elevenlabsusercontent.com` (pobieranie nagrań).
W chmurze brak `.env.local` — `npm run build` strony nie przechodzi; strona `serwis-zebry.pl` i YouTube są zablokowane w sieci sesji.
ElevenLabs flow z nagraniami: https://elevenlabs.io/app/flows/QWiYgzBNONJWrCoyd2SZ
