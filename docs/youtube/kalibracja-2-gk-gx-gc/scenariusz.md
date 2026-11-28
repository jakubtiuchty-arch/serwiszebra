# Kalibracja 2/5 — seria GK / GX / GC (GK420d, GK420t, GX420d, GX420t, GC420d, GC420t)

**Źródło:** Twój scenariusz + wpis [Kalibracja drukarki Zebra](https://www.serwis-zebry.pl/blog/kalibracja-drukarki-zebra-poradnik-krok-po-kroku), sekcja „Seria GK, GX i GC”, i wpis o serwisie GK420/GC420 (reset fabryczny = 4 mignięcia)
**Format:** 16:9, 1:37 (225 słów lektora + 5 s ekranu końcowego)
**Plansze:** `plansze/g01.png` … `g09.png` (4K) · źródło: `plansze/plansze.html` · zdjęcie GK420d od Ciebie (`plansze/gk420d.jpg`, 554×554)
**Lektor:** `lektor.mp3` (ElevenLabs, głos Piotr, eleven_v4, wersja 1 z 2, tempo 1,25×, **−14 LUFS**) · **Napisy:** `napisy-pl.srt`

## Sprawdzone z treścią strony

Zgadza się ze wpisem o kalibracji: FEED przy włączonej drukarce, 1 mignięcie = konfiguracja, 2 = kalibracja (puść), od jednej do czterech etykiet, 4 mignięcia = ustawienia fabryczne, włączenie z wciśniętym FEED = wgrywanie firmware albo diagnostyka komunikacji, 7 mignięć = kalibracja ręczna i profil sensora, w GK420 czujnik stały (GX420: opcjonalny ruchomy czujnik czarnej linii).

Zmienione względem Twojego tekstu:
1. **Lektor: „GK420d, GK420t” → „GK420”.** Literka d/t nie jest czytana, więc lektor powiedziałby dwa razy „GK czterysta dwadzieścia”. Wersje d i t są na planszach i w opisie.
2. **„Dioda wokół przycisku FEED” → „dioda”.** Strona nie opisuje, gdzie dokładnie jest dioda, więc lektor nie mówi o położeniu.
3. **„Po jednym mignięciu drukarka drukuje raport konfiguracji — trzymaj dalej” → „Jedno mignięcie to wydruk konfiguracji — nie puszczaj, trzymaj dalej”.** Funkcja z danego mignięcia uruchamia się po puszczeniu przycisku; gdy trzymasz dalej, konfiguracja się nie drukuje, a widz czekałby na wydruk.
4. **Tytuł 2:** „wypluwa” → „wysuwa” (Twoja zasada).
5. `wymowa.json`: firmware → firmłer.

Zostawione jak u Ciebie: „darmowa wycena” (na planszy „wycena przed naprawą”), „film na ekranie końcowym” (zadziała po publikacji filmu 5/5; lewa połowa planszy g09 jest na to pusta), „jeden błąd” we wstępie, choć dalej są „dwie krytyczne uwagi”.

## Scenariusz

Czasy z nagrania lektora. Lektor czyta z polską wymową z `docs/youtube/wymowa.json`; tabela pokazuje zapis z planszy.

| Czas | Plansza | Lektor |
|---|---|---|
| 0:00–0:15 | **g01** | Drukarka Zebra GK420, GX420 albo GC420 wysuwa puste etykiety lub przesuwa wydruk? Autoryzowany serwis serwis-zebry.pl pokazuje kalibrację przyciskiem FEED — oraz jeden błąd, przez który łatwo ją zresetować. |
| 0:15–0:23 | **g02** | Upewnij się, że etykiety są poprawnie założone, a pokrywa dokładnie zatrzaśnięta. Włącz drukarkę i poczekaj, aż dioda zaświeci na stałe na zielono. |
| 0:23–0:34 | **g03** | Teraz przytrzymaj przycisk FEED. Dioda zacznie migać seriami. Jedno mignięcie to wydruk konfiguracji — nie puszczaj, trzymaj dalej. Gdy dioda mignie dwa razy pod rząd, natychmiast puść przycisk FEED. |
| 0:34–0:40 | **g04** | Drukarka wysunie od jednej do czterech etykiet, zmierzy przerwy i zapisze ustawienia czujnika mediów. |
| 0:40–0:53 | **g05** | Dwie krytyczne uwagi, przez które użytkownicy GK420 najczęściej psują konfigurację. Po pierwsze: nie przetrzymuj przycisku do czterech mignięć. Puszczenie go po czterech mignięciach przywraca ustawienia fabryczne i kasuje konfigurację. |
| 0:53–1:02 | **g06** | Po drugie: nigdy nie włączaj drukarki z już wciśniętym przyciskiem FEED. Taka kombinacja nie uruchamia kalibracji, tylko tryb wgrywania firmware albo diagnostykę komunikacji. |
| 1:02–1:13 | **g07** | Jeśli używasz etykiet z nadrukiem wstępnym albo trudnym podkładem i zwykła kalibracja nie wystarcza, przytrzymaj FEED aż do siedmiu mignięć. Drukarka wykona wtedy pełną kalibrację ręczną i wydrukuje profil sensora. |
| 1:13–1:19 | **g08** | W GK420 czujnik przerwy jest zamontowany na stałe — nie przesuwa się go fizycznie. |
| 1:19–1:37 | **g09** | Jeśli po kalibracji dioda dalej mruga na czerwono, obejrzyj nasz film o czterech przyczynach nieudanej kalibracji na ekranie końcowym. W razie usterki sensora lub zużytego wałka dociskowego zgłoś naprawę z darmową wyceną i kurierem na serwis-zebry.pl. |

## YouTube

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
0:16 Kalibracja: przytrzymaj FEED, puść po 2 mignięciach
0:40 Dwa błędy: 4 mignięcia i włączanie z wciśniętym FEED
1:03 7 mignięć – kalibracja ręczna i profil sensora
1:14 Czujnik stały w GK420 i co dalej – serwis Zebra

🖨️ Obsługiwane modele: Zebra GK420d, GK420t, GX420d, GX420t, GC420d, GC420t (wersje termiczne d i termotransferowe t).
Autoryzowany serwis Zebra (Zebra Premier Partner Repair Specialist).
```

Czasy rozdziałów są z nagrania lektora; każdy rozdział trwa co najmniej 10 s (krótszy wyłącza rozdziały na YouTube).

**Tagi:** kalibracja zebra gk420d, gk420d puste etykiety, gk420t kalibracja, zebra gk420 feed mignięcia, gx420 kalibracja, gc420 kalibracja, zebra gk420 reset fabryczny, zebra gk420 czerwona dioda, kalibracja drukarki zebra, czujnik etykiet zebra
