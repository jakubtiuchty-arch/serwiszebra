# Kalibracja 1/5 — seria ZD400 / ZD600 (ZD411, ZD421, ZD611, ZD621, ZD420, ZD620)

**Źródło:** Twój scenariusz + wpis [Kalibracja drukarki Zebra](https://www.serwis-zebry.pl/blog/kalibracja-drukarki-zebra-poradnik-krok-po-kroku), sekcja „Seria ZD”, i instrukcja PL ZD621
**Format:** 16:9, 1:39 (225 słów lektora + 5 s ekranu końcowego)
**Plansze:** `plansze/r01.png` … `r09.png` (4K) · źródło: `plansze/plansze.html` · **Remotion:** `sceny.json` · **Lektor:** `lektor.mp3` (ElevenLabs, głos „Piotr” (o2xdfKUpc1Bwq7RchZuW), eleven_v4, przyspieszony 1,25× skryptem `wideo/scripts/lektor-tempo.py` z `lektor-surowy.mp3`, **−14 LUFS**) · **Napisy:** `napisy-pl.srt`
**Zdjęcia:** ZD421t, ZD421t otwarta (pomarańczowy suwak czujnika), ZD621t z ekranem dotykowym i prawdziwe zbliżenie panelu ZD621 (ten sam układ przycisków co ZD421) z zaznaczonymi PAUSE, CANCEL i STATUS.

## Sprawdzone z treścią strony

Wszystkie kroki zgadzają się z wpisem o kalibracji (sekcja „Seria ZD”) i instrukcją ZD621: PAUSE + CANCEL 2 s, koniec przy zielonej diodzie STATUS, test FEED, wskazówka o tej samej rolce, ścieżka Menu › Print › Sensors › Manual Calibration, czujnik na środku dla etykiet z przerwą.

Zmienione względem Twojego tekstu:
1. **„Darmowa wycena”** → „wycena przed naprawą” na planszy r07 i w opisie. Lektor mówi „darmowa wycena” — Twoja decyzja. Diagnostyka jest bezpłatna tylko przy zleceniu naprawy, przy rezygnacji 99 zł netto.
2. **„Kliknij w film diagnostyczny na ekranie”** → na planszy r07 „w kolejnym filmie”. Lektor mówi „kliknij film na ekranie” — Twoja decyzja; zadziała po publikacji filmu 5/5 i podpięciu go jako elementu ekranu końcowego (lewa połowa planszy r07 jest na to pusta; plansza stoi 5 s po lektorze — minimum dla ekranu końcowego).
3. **Opis:** „Zebra Premier Partner, Printer Repair Specialist” → „Zebra Premier Partner Repair Specialist”, tak jak w opisie firmy na stronie.

**Wersja 2 (28.11.2026 wieczorem):** ostatnia plansza stała 36 s — podzielona na r07 (modele), r08 (czerwona dioda i film) i r09 (serwis + 5 s ekranu końcowego); r07 i r08 to dawne nagranie pocięte w przerwach między zdaniami, r09 nagrana od nowa z „Link masz w opisie.” (Twoja zasada), na planszy „Link masz w opisie ↓”. Głośność −14 LUFS (było −24,7). Rozdziały w opisie bez zmian. **Na YouTube trzeba wgrać nowy plik** (`wideo/out/kalibracja-1-zd400-zd600.mp4`, na Pulpicie `kalibracja-1-zd400-zd600-v2.mp4`).

## Scenariusz

Lektor czyta tekst z polską wymową z `docs/youtube/wymowa.json`: wszystkie angielskie słowa po polsku (pauzę, kancel, fid, status, smartkal, menual kalibrejszyn, blek mark, setap jutilitis…), numery modeli słownie („ZD czterysta jedenaście”). Tabela pokazuje tekst w zapisie z planszy.

| Czas | Plansza | Lektor |
|---|---|---|
| 0:00–0:06 | **r01** | Drukarka Zebra serii ZD wysuwa puste etykiety lub przesuwa wydruk? Kalibracja SmartCal rozwiązuje to w dziesięć sekund. |
| 0:06–0:14 | **r02** | Załaduj etykiety, a w wersji termotransferowej także taśmę barwiącą. Zamknij pokrywę i poczekaj na stałe zielone światło diody STATUS. |
| 0:14–0:25 | **r03** | Teraz przytrzymaj jednocześnie PAUSE i CANCEL przez dwie sekundy i puść. Drukarka wysunie kilka etykiet, zmierzy je i sama ustawi czujnik. Gdy dioda STATUS znów świeci na zielono — gotowe. |
| 0:25–0:37 | **r04** | Szybki test: naciśnij raz FEED. Wysunęła się dokładnie jedna etykieta? Możesz drukować. A gdy następnym razem założysz identyczną rolkę tego samego producenta, nie musisz kalibrować — wystarczy raz lub dwa nacisnąć FEED. |
| 0:37–0:49 | **r05** | Masz model z ekranem dotykowym, jak Zebra ZD621? Uruchom kalibrację ręczną: wejdź w Menu, Print, Sensors, Manual Calibration i postępuj według komunikatów na ekranie. |
| 0:49–1:02 | **r06** | Zwróć jeszcze uwagę na ruchomy czujnik mediów w całej serii ZD. Przy zwykłych etykietach z przerwą zostaje na środku. Jeśli masz czarny znacznik Black Mark albo nacięcie z boku, przesuń czujnik dokładnie pod znacznik i powtórz kalibrację. |
| 1:02–1:14 | **r07** | Ta sama procedura działa w modelach ZD411, ZD421, ZD611, ZD621 oraz starszych ZD420 i ZD620. |
| 1:14–1:24 | **r08** | Jeśli mimo kalibracji dioda dalej mruga na czerwono albo drukarka wysuwa puste etykiety, kliknij film na ekranie — pokazujemy w nim czyszczenie czujnika i kalibrację w Zebra Setup Utilities. |
| 1:24–1:39 | **r09** | Podejrzewasz uszkodzony sensor? Zgłoś drukarkę do autoryzowanego serwisu na serwis-zebry.pl: odbiór bezpłatnym kurierem i darmowa wycena przed naprawą. Link masz w opisie. |

## YouTube

**Tytuł (polecam Twój nr 2 — objaw + model + przyciski, pod pytania do AI):**
Zebra ZD421 wysuwa puste etykiety? Kalibracja przyciskami PAUSE + CANCEL

**Opis:**

```
Aby skalibrować drukarkę Zebra ZD411, ZD421, ZD611, ZD621, ZD420 lub ZD620, przy włączonym urządzeniu (zielona dioda STATUS) przytrzymaj jednocześnie przyciski PAUSE i CANCEL przez 2 sekundy i puść. Drukarka wysunie kilka etykiet i sama zmierzy nośnik.

📖 Pełny poradnik z tabelą wszystkich modeli i komendami ZPL:
https://www.serwis-zebry.pl/blog/kalibracja-drukarki-zebra-poradnik-krok-po-kroku

🔧 Kalibracja nie pomaga lub mruga czerwona dioda? Zgłoś naprawę w autoryzowanym serwisie Zebra (bezpłatny odbiór kurierem, wycena przed naprawą):
https://www.serwis-zebry.pl

⏱️ Rozdziały:
0:00 Kalibracja serii Zebra ZD400 i ZD600 – kiedy wykonać
0:15 Auto-kalibracja SmartCal (PAUSE + CANCEL przez 2 sekundy)
0:38 Kalibracja ręczna ZD621 (ekran dotykowy) i ustawienie ruchomego sensora
1:02 Co zrobić, gdy kalibracja nie działa – serwis Zebra

🖨️ Obsługiwane modele: Zebra ZD411, ZD421, ZD611, ZD621, ZD420, ZD620 (wersje termiczne d i termotransferowe t).
Autoryzowany serwis Zebra (Zebra Premier Partner Repair Specialist).
```

Czasy rozdziałów są z nagrania lektora. Każdy rozdział musi trwać co najmniej 10 s — przy krótszym YouTube w ogóle nie pokazuje rozdziałów (dlatego SmartCal od 0:15, czyli od planszy r03, a nie od 0:07).

**Tagi:** kalibracja zebra zd421, zd421 puste etykiety, zebra smartcal, zd411 kalibracja, zd621 kalibracja, zd420 kalibracja, zebra pause cancel, zebra czerwona dioda, czujnik etykiet zebra, kalibracja drukarki zebra
