# Kalibracja 2/5 — seria GK / GX / GC (GK420d, GK420t, GX420d, GX420t, GC420d, GC420t)

**Źródło:** Twój scenariusz + wpis [Kalibracja drukarki Zebra](https://www.serwis-zebry.pl/blog/kalibracja-drukarki-zebra-poradnik-krok-po-kroku), sekcja „Seria GK, GX i GC”, i wpis o serwisie GK420/GC420 (reset fabryczny = 4 mignięcia)
**Format:** 16:9, 1:32 (217 słów lektora + 5 s ekranu końcowego)
**Plansze:** `plansze/g01.png` … `g11.png` (4K) · źródło: `plansze/plansze.html` · zdjęcie GK420d od Ciebie (`plansze/gk420d.jpg`, 554×554)
**Lektor:** `lektor.mp3` (ElevenLabs, głos Piotr, eleven_v4, wersja 1 z 2, tempo 1,25×, **−14 LUFS**) · **Napisy:** `napisy-pl.srt`

## Sprawdzone z treścią strony

Zgadza się ze wpisem o kalibracji: FEED przy włączonej drukarce, 1 mignięcie = konfiguracja, 2 = kalibracja (puść), od jednej do czterech etykiet, 4 mignięcia = ustawienia fabryczne, włączenie z wciśniętym FEED = wgrywanie firmware albo diagnostyka komunikacji, 7 mignięć = kalibracja ręczna i profil sensora, w GK420 czujnik stały (GX420: opcjonalny ruchomy czujnik czarnej linii).

Tekst lektora: Twoja druga wersja (28.11.2026), bez zmian w treści. Technicznie:
1. **Wymowa „GK420d, GK420t”** w scenie g09: w `wymowa.json` dopisane „GK czterysta dwadzieścia de / te”, bo bez tego lektor powiedziałby dwa razy to samo (literka d/t jest pomijana). W pozostałych miejscach „GK420” czytane jak dotąd. Wcześniej dopisane: firmware → firmłer.
2. **Ostatnia scena podzielona na 3 plansze** (g09 modele, g10 czerwona dioda i film, g11 serwis + 5 s ekranu końcowego) — jedna plansza stała 29 s. ElevenLabs i tak zrobił między tymi zdaniami pauzy 1,5 s, więc każde zdanie jest osobną sceną; nagranie bez zmian.
3. **Plansze** dopasowane do tekstu: „Kalibracja w 10 s”, „Sprawdź, czy etykiety leżą równo”, „Pułapka 1 / 2”, „2 mignięcia — natychmiast PUŚĆ”, „nie przesuwa się go ręcznie”.
4. **Tytuł 2:** „wypluwa” → „wysuwa” (Twoja zasada).
5. **„Link masz w opisie.”** na końcu sceny g11, po „serwis-zebry.pl” (Twoja zasada z 28.11; scena nagrana od nowa i wklejona), na planszy żółty dopisek „Link masz w opisie ↓”.

Do Twojej decyzji (zostawione jak u Ciebie):
- **„w dziesięć sekund”** — wpis o kalibracji podaje w FAQ, że auto-kalibracja trwa „30 sekund do 2 minut w zależności od modelu” (w filmie 1/5 też jest „dziesięć sekund”).
- **„Dwie pułapki, przez które najczęściej kasuje się konfigurację”** — kasuje ją tylko pierwsza (4 mignięcia); włączenie z FEED uruchamia tryb firmware, konfiguracji nie kasuje.
- „Darmowa wycena” (na planszy „wycena przed naprawą”) i „kliknij film na ekranie” (zadziała po publikacji filmu 5/5; lewa połowa planszy g09 jest na to pusta).

## Scenariusz

Czasy z nagrania lektora. Lektor czyta z polską wymową z `docs/youtube/wymowa.json`; tabela pokazuje zapis z planszy.

| Czas | Plansza | Lektor |
|---|---|---|
| 0:00–0:09 | **g01** | Zebra GK420 wysuwa puste etykiety lub przesuwa wydruk? Kalibracja przyciskiem FEED załatwia to w dziesięć sekund — ale łatwo przy niej przypadkiem zresetować drukarkę. |
| 0:09–0:16 | **g02** | Sprawdź, czy etykiety leżą równo, i dokładnie zatrzaśnij pokrywę. Włącz drukarkę i poczekaj na stałe zielone światło diody. |
| 0:16–0:24 | **g03** | Teraz przytrzymaj przycisk FEED. Jedno mignięcie to wydruk konfiguracji — trzymaj dalej. Dwa mignięcia pod rząd — natychmiast puść. |
| 0:24–0:29 | **g04** | Drukarka wysunie od jednej do czterech etykiet, zmierzy przerwy i zapisze ustawienia czujnika mediów. |
| 0:29–0:38 | **g05** | Dwie pułapki, przez które najczęściej kasuje się konfigurację. Po pierwsze: nie trzymaj przycisku do czterech mignięć — puszczenie go wtedy przywraca ustawienia fabryczne. |
| 0:38–0:46 | **g06** | Po drugie: nigdy nie włączaj drukarki z wciśniętym przyciskiem FEED. To nie kalibracja, tylko tryb wgrywania firmware albo diagnostyka komunikacji. |
| 0:46–0:56 | **g07** | Masz etykiety z nadrukiem wstępnym lub trudnym podkładem i zwykła kalibracja nie wystarcza? Przytrzymaj FEED aż do siedmiu mignięć — drukarka zrobi pełną kalibrację ręczną i wydrukuje profil sensora. |
| 0:56–1:02 | **g08** | Pamiętaj też, że w GK420 czujnik przerwy jest zamontowany na stałe — nie przesuwa się go ręcznie. |
| 1:02–1:11 | **g09** | Ta sama procedura działa w modelach GK420d, GK420t, GX420 i GC420. |
| 1:11–1:16 | **g10** | Dalej mruga czerwona dioda? Kliknij film na ekranie — pokazujemy w nim cztery przyczyny nieudanej kalibracji. |
| 1:16–1:32 | **g11** | Przy uszkodzonym sensorze lub zużytym wałku dociskowym zgłoś drukarkę do autoryzowanego serwisu na serwis-zebry.pl: odbiór bezpłatnym kurierem i darmowa wycena przed naprawą. Link masz w opisie. |

## YouTube

**Wgrane 28.11.2026:** https://youtu.be/JSZGhg0Z3Fw — kanał TAKMA - Autoryzowany Serwis Zebra (@serwis-zebry), **zaplanowane jako publiczne 29.11.2026 08:00 (GMT+1)**. Tytuł Jakuba „Zebra GK420 wysuwa puste etykiety lub przesuwa wydruk? Kalibracja w 10 sekund”, opis Jakuba z rozdziałami przeliczonymi na czasy z filmu (`opis-youtube.txt`), miniatura Jakuba (`miniatura.jpg`, 1280×720), napisy PL z `napisy-pl.srt`, tagi z listy niżej, język polski, kategoria Nauka i technika, nie dla dzieci, „AI w sposób z listy YouTube”: nie. Ekran końcowy 1:12–1:32: film „dopasowany do widza” + subskrypcja, oba na lewej połowie (po publikacji 5/5 podmienić film na 5/5). Wgrany plik: HEVC 9 MB (narzędzie Chrome przyjmuje do 10 MB), SSIM 0,996 względem renderu.


**Tytuł (polecam Twój nr 2 — objaw + model + przyciski, jak w filmie 1/5):**
Zebra GK420d wysuwa puste etykiety – kalibracja krok po kroku [2 vs 7 mignięć]

Pozostałe:
- Kalibracja Zebra GK420d / GK420t / GX420 / GC420 – ile mignięć FEED? (Bez resetu)
- Jak skalibrować drukarkę Zebra GK420t i GK420d? Instrukcja autoryzowanego serwisu

**Opis:**

```
Aby skalibrować drukarkę Zebra GK420d, GK420t, GX420d, GX420t, GC420d lub GC420t, przy włączonej drukarce (dioda świeci na zielono) przytrzymaj przycisk FEED i puść go zaraz po dwóch mignięciach diody. Drukarka wysunie od jednej do czterech etykiet i ustawi czujnik.

⚠️ Nie trzymaj FEED do czterech mignięć — to reset do ustawień fabrycznych. Nie włączaj drukarki z wciśniętym FEED — to tryb wgrywania firmware, a nie kalibracja.

📖 Pełny poradnik z tabelą wszystkich modeli i komendami ZPL:
https://www.serwis-zebry.pl/blog/kalibracja-drukarki-zebra-poradnik-krok-po-kroku

🔧 Kalibracja nie pomaga lub mruga czerwona dioda? Zgłoś naprawę w autoryzowanym serwisie Zebra (bezpłatny odbiór kurierem, wycena przed naprawą):
https://www.serwis-zebry.pl

⏱️ Rozdziały:
0:00 Kalibracja Zebra GK420, GX420 i GC420 – przycisk FEED
0:10 Kalibracja: przytrzymaj FEED, puść po 2 mignięciach
0:30 Dwie pułapki: 4 mignięcia i włączanie z wciśniętym FEED
0:46 7 mignięć – kalibracja ręczna i profil sensora
0:56 Czujnik stały w GK420 i co dalej – serwis Zebra

🖨️ Obsługiwane modele: Zebra GK420d, GK420t, GX420d, GX420t, GC420d, GC420t (wersje termiczne d i termotransferowe t).
Autoryzowany serwis Zebra (Zebra Premier Partner Repair Specialist).
```

Czasy rozdziałów są z nagrania lektora; każdy rozdział trwa co najmniej 10 s (krótszy wyłącza rozdziały na YouTube).

**Tagi:** kalibracja zebra gk420d, gk420d puste etykiety, gk420t kalibracja, zebra gk420 feed mignięcia, gx420 kalibracja, gc420 kalibracja, zebra gk420 reset fabryczny, zebra gk420 czerwona dioda, kalibracja drukarki zebra, czujnik etykiet zebra
