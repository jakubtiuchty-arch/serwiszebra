# Zebra ZT510: blady wydruk, kody ledwo widać

**Zlecenie:** seria „jedna usterka = jeden film” na ZT510.
**Dlaczego ta usterka:** za jasny druk na całej etykiecie to jeden z podstawowych problemów z tabeli druku (instrukcja ZT510, s. 189: „Printing too light or too dark over the entire label”), a kolejność czyszczenie, DARKNESS, PRINT SPEED i test FEED usuwa go w większości przypadków bez serwisu.
**Format:** 56,5 s, 1920×1080, 60 kl./s, kompozycja `zt510-blady-wydruk` (`wideo/src/zt510/Blado.tsx`, eksport `Zt510BladyWydruk`, zestaw `wideo/src/zt510/Zestaw.tsx`, model `wideo/src/zt510/model.ts`, wersja `'ZT510'`).
**Lektor:** `lektor.mp3` (gotowy). Muzyka: `muzyka.mp3`, `muzyka.json` bez zmian; wejścia 10,5 (metalowa rama), 21 (druk po czyszczeniu), 31,5 (test), 39,0 najmocniejsze (drukarka wyrzuca etykiety testu). Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-podglad.sh zt510/Blado <katalog>`, potem `zt231-render.sh <paczka> <katalog gotowych> zt510-blady-wydruk zebra-zt510-blady-wydruk` (albo całość: `zt-final.sh <katalog> <gotowe> zt510/Blado`); podgląd: `SERWIS=<paczka> FILM=zt510-blady-wydruk ./scripts/zt231-arkusz.sh <arkusz.jpg> 30`. Lista filmów serii: `ZT_KAT=zt510 node scripts/zt-seria.mjs` (pisze `src/zt510/Seria.ts`).
**Źródła:** ZT510 User Guide (Zebra): DARKNESS i PRINT SPEED (s. 94), zużycie głowicy (s. 155), czyszczenie głowicy i wałka (s. 157–159), porównanie jakości kodów (s. 171–173), test FEED (s. 177–178), diody po włączeniu (s. 181), tabela problemów z drukiem (s. 189).

## Pomysł na ruch

- wydruk nabiera czerni razem z kolejnymi krokami: ledwo widoczny kod na początku, ciemniejszy po czyszczeniu, jeszcze ciemniejszy po DARKNESS i PRINT SPEED, pełna czerń na najostrzejszej etykiecie testu i na etykiecie z adresem na planszy końcowej,
- ekran LCD i pas etykiet stoją obok siebie: każde kliknięcie w menu wysuwa etykietę ciemniejszą od poprzedniej, przy PRINT SPEED pas dodatkowo zwalnia,
- nowe sceny wchodzą kodem kreskowym: kreski grubieją, aż zasłonią kadr (4,5 · 21 · 39 · 45 s); reszta przejść kołem z konkretnego punktu,
- czyszczenie głowicy pokazane na samej głowicy od spodu: patyczek szoruje pasek krótkimi ruchami tam i z powrotem, kamera ją obchodzi (w filmie o białych liniach kamera jedzie w drukarce równo z patyczkiem),
- wałek: strzałka obrotu, niebieska mokra warstwa alkoholu znika od lewej do prawej,
- test FEED: dwa pasy etykiet, 2 i 6 cali na sekundę, zaczernienie od −3 do +3; kamera jedzie od bladych do czarnych, najostrzejsza etykieta wychodzi z pasa, zielone zalanie, jej wartości trafiają do menu,
- wielkie słowo: BLADY WYDRUK, czarne na żółtym (ostrzeżenie, drukarka nie pokazuje przy tym żadnego błędu).

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZT510 drukuje blado, a kody ledwo widać? | z drukarki wychodzi prawie biała etykieta; żółte zalanie, słowo BLADY WYDRUK, „kod ledwo widać” |
| 0:04,5 | Zacznij od głowicy. Podnieś pokrywę, obróć dźwignię do góry i wyjmij taśmę oraz etykiety. | kamera zagląda przez wylot do głowicy; drzwi i dźwignia w górę, widok z góry, taśma i etykiety wyjeżdżają w prawo |
| 0:10,5 | Dotknij metalowej ramy. Potem patyczkiem z alkoholem izopropylowym przetrzyj brązowy pasek głowicy. | żółte kręgi na metalowej blasze; sama głowica od spodu, patyczek szoruje pasek, za nim znika osad |
| 0:16,5 | Wyczyść też wałek, obracając go ręką. Poczekaj, aż alkohol odparuje. | patyczek na wałku, strzałka obrotu, mokra warstwa wysycha |
| 0:21 | Dalej blado? Wejdź w SETTINGS i podnieś DARKNESS o kilka kroków. Skala ma od zera do trzydziestu. | druk ciemniejszy, ale dalej blady; plansze HOME MENU › SETTINGS, DARKNESS 15.0 → 18.0, trzy kliknięcia = trzy coraz ciemniejsze etykiety; skala 0–30 od bieli do czerni |
| 0:27,5 | Zwolnij też druk. PRINT SPEED jest w tym samym menu. | etykiety z szybkich robią się wolne i ciemniejsze; PRINT SPEED 6.0 → 3.0, potem oba ekrany razem |
| 0:31,5 | Najlepsze ustawienia pokaże test. Wyłącz drukarkę, przytrzymaj FEED i włącz ją. Puść, gdy zgaśnie pierwsza dioda. | lot od ekranu do przycisku FEED; kadr na dwoje: przełącznik i panel; gaśnie pierwsza dioda, przycisk puszczony |
| 0:39 | Drukarka wydrukuje etykiety z różnym zaczernieniem i prędkością. Wybierz najostrzejszą i ustaw jej wartości. | drukarka wyrzuca etykiety od bladych do czarnych; dwa pasy testu, etykieta +2 / 2 na zielonym tle, DARKNESS 18.0 → 20.0, PRINT SPEED 3.0 → 2.0 |
| 0:45 | Dalej blado? Głowica może być zużyta. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | czerwone zalanie, znów blada etykieta; głowica od spodu z rysami na pasku; plansza końcowa |

## Fakty

- DARKNESS w menu SETTINGS, wartości 0.0–30.0; ustawiać najniższą, przy której druk jest dobry, bo za wysoka rozlewa kody i zużywa głowicę (s. 94). Dlatego w teście najostrzejsza jest etykieta +2, a na +3 kreski już się zlewają,
- PRINT SPEED w tym samym menu, 2–12 cali na sekundę przy 203 dpi, 2–10 przy 300 dpi; wolniejszy druk zwykle jest lepszy (s. 94),
- test FEED: wyłączyć drukarkę, trzymać FEED przy włączaniu, puścić, gdy zgaśnie pierwsza dioda; etykiety przy 2 i 6 calach na sekundę, zaczernienie od −3 do +3 względem ustawionego; oba numery są wydrukowane na etykiecie (s. 177),
- wartość z najlepszej etykiety dodać do ustawionego DARKNESS: 18.0 + 2 = 20.0, prędkość przepisać z etykiety (s. 178),
- czyszczenie: ładunek na metalową ramę, alkohol izopropylowy 99,7%, brązowy pasek, wałek obracany ręką, poczekać, aż rozpuszczalnik odparuje (s. 157–159),
- przesuwanie etykiet i taśmy ściera ochronną warstwę głowicy (s. 155); rysy na pasku w ostatniej scenie to schemat tego zużycia,
- po włączeniu STATUS świeci na zielono, pozostałe diody 2 s na żółto (s. 181); w filmie pierwsza gaśnie PAUSE, reszta 0,36 s po niej,
- układ etykiety testowej uproszczony (jeden kod, Relative Darkness, Print Speed); prawdziwa ma więcej kodów (rysunek na s. 178). Wartości wyjściowe 15.0 i 6.0 są przykładowe.

## Tytuł i tagi

`tytul.txt`, `opis-youtube.txt` – przygotowuje koordynator. Napisy: `napisy-pl.srt`.
