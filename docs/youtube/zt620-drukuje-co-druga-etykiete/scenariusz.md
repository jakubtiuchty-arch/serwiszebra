# Zebra ZT620 drukuje co drugą etykietę albo na przerwie

**Zlecenie:** seria „jedna usterka = jeden film” na ZT610 i ZT620, tematy dodatkowe.
**Dlaczego ta usterka:** drukarka po zmianie etykiet nie wie, gdzie kończy się etykieta. Pomija co drugą albo drukuje na przerwie, a wystarcza dobry rodzaj etykiet w menu i kalibracja.
**Format:** 57 s, 1920×1080, 60 kl./s, kompozycja `zt620-drukuje-co-druga-etykiete` (`wideo/src/zt610/CoDruga.tsx`, eksport `Zt620DrukujeCoDrugaEtykiete`, jedna choreografia dla ZT610 i ZT620; zestaw `wideo/src/zt610/Zestaw.tsx`, model `wideo/src/zt610/model.ts`, wersja `'ZT620'`). Drugi model: `zt610-drukuje-co-druga-etykiete`.
**Lektor:** `lektor.mp3` (gotowy). Muzyka: `muzyka.mp3`, `muzyka.json` (przygotowuje koordynator); scena 5 (od 0:22,5) spokojna, mocne wejście razem z GOTOWE (scena od 0:42,5). Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-podglad.sh zt610/CoDruga <katalog>`, potem `zt231-render.sh <paczka> <katalog gotowych> zt620-drukuje-co-druga-etykiete zebra-zt620-drukuje-co-druga-etykiete` (albo całość: `zt-final.sh <katalog> <gotowe> zt610/CoDruga`); podgląd: `SERWIS=<paczka> FILM=zt620-drukuje-co-druga-etykiete ./scripts/zt231-arkusz.sh <arkusz.jpg> 30`. Lista filmów serii: `ZT_KAT=zt610 node scripts/zt-seria.mjs`.
**Źródła:** docs.zebra.com, „ZT610/ZT620 Industrial Printer with Color Touch Display User Guide”: rozwiązywanie problemów z jakością druku (pomijanie etykiet, przesuwanie się wydruku), kalibracja czujników, Print Quality, czujnik etykiet, czyszczenie wałka.

## Pomysł na ruch

- motyw: co drugi. Co druga etykieta jest pusta, a sceny zmieniają się pasami: najpierw co drugi pas z góry, potem reszta z dołu,
- przerwy między etykietami prowadzą cały film: najpierw drukarka ich nie widzi, potem świecą co druga, na końcu wszystkie,
- scena 5 jest najspokojniejsza: światło czujnika przechodzi przez sam podkład, a wykres stoi w miejscu,
- w scenie 6 etykieta zatrzymuje światło, a wykres rysuje się razem z ruchem etykiet pod czujnikiem,
- karty kalibracji lecą jednym ruchem, żeby pokazać liczbę kroków bez czytania każdego,
- na końcu wraca ten sam czujnik, ale jego światło faluje i gaśnie,
- części nie mrugają: obudowa, głowica i boczne płyty zmieniają się tylko pod pełnym przejściem pasami albo kołem, etykieta wraca pod czujnik ruchem.

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZT620 pomija co drugą etykietę albo drukuje na przerwie? | etykiety wychodzą skokami: zadrukowana, pusta, zadrukowana, pusta; czerwone pasy zakrywają tło, słowa CO DRUGA; potem z bliska kod kreskowy wydrukowany na przerwie, „druk na przerwie” |
| 0:05,5 | Drukarka nie wie, gdzie kończy się etykieta. Trzeba jej to pokazać. | mechanizm bez obudowy: czerwona kreska skacze po etykietach i szuka końca, „gdzie kończy się etykieta”; na „pokazać” trafia w przerwę i zielenieje, najpierw co druga przerwa, potem wszystkie, „tu jest przerwa” |
| 0:09,5 | Wejdź w Menu, Print, Print Quality. Label Type ma pasować do etykiet. Te z przerwami to Gap/Notch. | ekran: Menu › Print › Print Quality › Label Type, zaznaczone Continuous; etykiety z przerwami, przerwy świecą na żółto; z powrotem na ekranie Gap/Notch |
| 0:17 | Teraz w Sensors wybierz Manual Calibration i Start Calibration. Ekran poprowadzi cię krok po kroku. | ekran: Print › Sensors › Manual Calibration › Start Calibration; karty kolejnych kroków przelatują jednym ruchem aż do „Complete”, „krok po kroku” |
| 0:22,5 | Najważniejsza chwila: w czujniku leży sam podkład, bez etykiety. Drukarka mierzy przerwę. | czujnik z bliska: na podkładzie nie ma etykiety, przerywany obrys pokazuje, skąd ją zdjęto; zielone światło przechodzi przez sam podkład do góry, „sam podkład”, „mierzy przerwę”, wykres stoi na poziomie „przerwa” |
| 0:28,5 | Potem wraca etykieta. Od teraz drukarka widzi różnicę i wie, gdzie zacząć. | etykieta wjeżdża pod czujnik i zatrzymuje światło, wykres spada na „etykieta”; kolejne przerwy dają szpilki na wykresie, „widzi różnicę”, „wie, gdzie zacząć”, zielona kreska na początku etykiety |
| 0:33,5 | Wydruk dalej się przesuwa? Wyczyść wałek, bo brudny się ślizga. | żółte tło: wydruk przesuwa się na etykietach coraz dalej, „wydruk się przesuwa”; patyczek czyści wałek, „wyczyść wałek”, „brudny się ślizga” |
| 0:37,5 | Sprawdź też etykiety. Przerwa między nimi musi mieć od dwóch do czterech milimetrów. | etykiety z góry, najazd na jedną przerwę, strzałki po obu jej stronach i napis „2–4 mm” |
| 0:42,5 | Każda etykieta trafia w swoje miejsce? Gotowe. | każda etykieta wychodzi zadrukowana i równa, „każda na swoim miejscu”; zielone zalanie i słowo GOTOWE |
| 0:45,5 | Dalej pomija? Czujnik może być uszkodzony. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | światło czujnika na żółtym tle słabnie i gaśnie, „czujnik”, „może być uszkodzony”; plansza końcowa |

## Fakty

- drukarka pomija etykiety: nie jest skalibrowana albo ma zły Label Type (Continuous zamiast Gap/Notch),
- menu: Print › Print Quality › Label Type; Print › Sensors › Manual Calibration › Start Calibration, dalej kroki z ekranu,
- w trakcie kalibracji w czujniku leży sam podkład bez etykiety, potem etykieta wraca pod czujnik,
- czujnik etykiet: na dole źródło zielonego światła, na górze odbiornik, etykiety idą między nimi,
- przerwa między etykietami: od 2 do 4 mm. W modelu 3D przerwa ma 3 mm, strzałki stoją przy jej brzegach,
- wydruk przesuwa się w pionie: brudny wałek, prowadnice, rodzaj etykiet albo kalibracja; film pokazuje wałek,
- wałek czyści się patyczkiem z 99,7% alkoholem izopropylowym,
- wykres „przerwa / etykieta” jest uproszczony, to nie jest wydruk Print Sensor Profile,
- uszkodzony czujnik: naprawa serwisowa; gasnące światło to skrót, instrukcja nie opisuje takiego objawu,
- lektor mówi nazwy menu po polsku („druk”, „jakość druku”, „w czujnikach”), na ekranie są nazwy angielskie, tak jak w drukarce.

## Tytuł i tagi

`tytul.txt`, `opis-youtube.txt` – przygotowuje koordynator. Napisy: `napisy-pl.srt`.
