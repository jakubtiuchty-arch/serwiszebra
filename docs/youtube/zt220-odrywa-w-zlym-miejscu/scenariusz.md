# Zebra ZT220: etykiety odrywają się w złym miejscu

**Zlecenie:** seria „jedna usterka = jeden film” na ZT220 i ZT230.
**Dlaczego ta usterka:** po zmianie etykiet przerwa często nie trafia na listwę i wydruk rozrywa się w połowie; zwykle wystarcza jedno ustawienie.
**Format:** 53,5 s, 1920×1080, 60 kl./s, kompozycja `zt220-odrywa-w-zlym-miejscu` (`wideo/src/zt231/Odrywanie200.tsx`, eksport `Zt220OdrywaWZlymMiejscu`, zestawy `Zestaw.tsx` i `Zestaw200.tsx`, model `model.ts` + `obudowa200.ts`, wersja `'ZT220'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> Odrywanie200`; lista filmów serii: `node scripts/zt-seria.mjs` (pisze `src/zt231/Seria.ts`).
**Źródła:** ZT220/ZT230 User Guide (Zebra): pozycja odrywania TEAR OFF (−120 do 120, fabrycznie 0), kolejność menu SETTINGS, kalibracja ręczna PAUSE + CANCEL, czyszczenie wałka i listwy.

## Pomysł na ruch

- motyw to linia oderwania: ząbkowana i papierowa, zawsze w miejscu listwy w kadrze
- kadr rozrywa się wzdłuż niej: w usterce krzywo, od lewej do prawej, przez środek wydruku, z białymi włóknami na brzegach
- na drukarce ta sama linia leży na listwie: czerwona, gdy przecina wydruk, zielona, gdy trafia w przerwę
- każda zmiana ustawienia przesuwa etykietę o krok; im bliżej przerwy, tym równiej rozchodzi się kadr
- zielone zalanie pół sekundy po starcie sceny 8: obie połowy kadru rozchodzą się prosto i jednocześnie

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy w twojej drukarce Zebra ZT220 etykiety odrywają się w złym miejscu? | wielki model od pierwszej klatki; etykieta wychodzi i odrywa się krzywo w połowie napisu PALETA 0417; żółte zalanie z listwy i ZŁE MIEJSCE |
| 0:05 | Po wydruku przerwa między etykietami ma stanąć dokładnie na listwie. | kadr rozrywa się krzywo na wysokości listwy; zbliżenie: przerwa między etykietami dojeżdża do listwy, ząbkowana linia robi się zielona |
| 0:09 | Listwy nie przesuwasz. Zmieniasz miejsce, w którym zatrzymuje się etykieta. W sterowniku na komputerze znajdź pozycję odrywania. | linia stoi, etykieta przesuwa się pod nią i staje na napisie; monitor z prawdziwym oknem sterownika ZDesigner ZT220, ramka szuka po pozycjach menu, podpis „pozycja odrywania” |
| 0:16,5 | Większa liczba wysuwa etykietę dalej. Mniejsza cofa ją do środka. | liczba rośnie i etykieta wysuwa się dalej, liczba maleje i etykieta cofa się do środka; linia stoi cały czas na listwie |
| 0:21 | Zmieniaj po trochu i po każdej zmianie wydrukuj etykietę. | trzy małe kroki 30, 60, 90; po każdym etykieta próbna; linia przechodzi z napisu do przerwy i robi się zielona |
| 0:25 | Za każdym razem staje gdzie indziej? Skalibruj drukarkę. Przytrzymaj PAUSE i CANCEL przez dwie sekundy. | etykieta staje za każdym razem gdzie indziej, linia czerwona; potem panel: PAUSE i CANCEL przytrzymane 2 sekundy, STATUS i SUPPLIES błyskają na żółto, miga PAUSE |
| 0:32 | Wyczyść też wałek, bo brudny się ślizga. Klej z listwy zetrzyj patyczkiem z alkoholem. | głowica w górę, patyczek zbiera klej z wałka dociskowego, potem z listwy; głowica w dół |
| 0:37,5 | Etykieta odrywa się równo na przerwie? Gotowe. | kadr rozchodzi się prosto i równo, zieleń; etykieta odrywa się w przerwie, GOTOWE |
| 0:41 | Dalej nie trafia? Wałek albo czujnik może być zużyty. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | żółte tło, drukarka bez obudowy: linia znów na wydruku, podpisy „wałek” i „czujnik”, plansza serwisu |

## Fakty

- listwa jest nieruchoma; ustawienie zmienia miejsce, w którym staje etykieta
- ZT230: SETTINGS → DARKNESS, PRINT SPEED, MEDIA TYPE, PRINT METHOD, TEAR OFF (zakres −120 do 120, fabrycznie 0)
- większa liczba wysuwa etykietę dalej, mniejsza cofa ją do środka
- ZT220 nie ma ekranu, pozycję ustawia się w sterowniku
- kalibracja ręczna: PAUSE i CANCEL przez 2 s; STATUS i SUPPLIES raz błyskają na żółto, potem miga PAUSE
- brudny wałek się ślizga; klej z wałka i listwy ściera się patyczkiem z alkoholem izopropylowym
- ta usterka nie zapala żadnej diody
