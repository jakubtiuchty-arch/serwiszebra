# Zebra ZT610: białe pionowe linie na etykietach

**Zlecenie:** seria „jedna usterka = jeden film” na ZT610 i ZT620.
**Dlaczego ta usterka:** długi ślad bez druku daje brudny albo spalony punkt głowicy, czasem pomarszczona taśma. Czyszczenie i test rozstrzygają, czy głowicę trzeba wymienić.
**Format:** 54,5 s, 1920×1080, 60 kl./s, kompozycja `zt610-biale-linie` (`wideo/src/zt610/Linie.tsx`, eksport `Zt610BialeLinie`, wspólna choreografia dla obu modeli; zestaw `wideo/src/zt610/Zestaw.tsx`, model `wideo/src/zt610/model.ts`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, `muzyka.json` (utwór „punkty”). Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-podglad.sh zt610/Linie <katalog>`, potem `zt231-render.sh <paczka> <katalog gotowych> zt610-biale-linie zebra-zt610-biale-linie` (albo całość: `zt-final.sh <katalog> <gotowe> zt610/Linie`). Lista filmów serii: `ZT_KAT=zt610 node scripts/zt-seria.mjs`.
**Źródła:** docs.zebra.com, „ZT610/ZT620 Industrial Printer with Color Touch Display User Guide”: problemy z jakością druku, diody. Czyszczenie głowicy i test z przyciskiem PAUSE według tych samych kroków co w filmie o ZT510 (ZT510 User Guide, s. 116, 155–159, 175).

## Pomysł na ruch

- dwa kierunki: rząd punktów głowicy (poziomo) i biała linia (pionowo), którą zostawia jeden z nich; kamera jedzie wzdłuż jednego albo drugiego,
- sceny z głowicą otwierają się poziomo z rzędu punktów, sceny z wydrukiem pionowo z linii,
- od pokrywy do wałka jedno ujęcie: patyczek jedzie po pasku w prawo i wraca po wałku w lewo, kamera razem z nim,
- test: 15 etykiet wychodzi z drukarki aż na podłogę, zielone zalanie z etykiety, linia na wstędze się kończy,
- na końcu linia wraca pod nieruchomą ramką, zawsze w tym samym miejscu; głowica wymienia się ruchem, nic nie znika w jednej klatce,
- wielkie słowa: BIAŁE LINIE białe na czerwonym, GOTOWE białe na zielonym.

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZT610 zostawia na etykietach białe pionowe linie? | jazda wzdłuż białej linii po etykietach aż do wylotu; czerwone zalanie, słowo BIAŁE LINIE |
| 0:04,5 | Głowica drukuje rzędem setek małych punktów. Biała linia to punkt, który nie grzeje. | jazda wzdłuż rzędu punktów pod głowicą, jeden zostaje ciemny; pod nim rośnie biała linia na wydruku |
| 0:10 | Czasem jest tylko brudny. Podnieś pokrywę, obróć dźwignię do góry, wyjmij taśmę i etykiety. | zbliżenie na brud na punkcie; pokrywa i dźwignia w górę, taśma i etykiety wyjeżdżają na bok |
| 0:16 | Dotknij metalowej ramy drukarki. Ładunek z rąk może uszkodzić głowicę. | żółte kręgi na metalowej ramie; ładunek biegnie zygzakiem do paska głowicy |
| 0:20,5 | Patyczkiem z alkoholem izopropylowym przetrzyj brązowy pasek, od końca do końca. Wyczyść też wałek. | patyczek jedzie po pasku od lewego do prawego końca, za nim czysty pasek i jasny rząd punktów; łukiem schodzi na wałek i wraca po nim |
| 0:26,5 | Obejrzyj też taśmę barwiącą. Pomarszczona zostawia puste pasy. | fałda na taśmie barwiącej przechodzi w puste pasy na wydruku |
| 0:30,5 | Teraz test. Wyłącz drukarkę, przytrzymaj PAUSE i włącz ją. Wydrukuje piętnaście etykiet. | kadr na dwoje: wyłącznik z tyłu i panel z wciśniętym PAUSE; ekran startowy z nazwą modelu, z drukarki wychodzi 15 etykiet, licznik „test: n z 15 etykiet” |
| 0:36 | Linia zniknęła? Gotowe. Czyść głowicę przy każdej nowej rolce taśmy. | zielone zalanie z etykiety, linia na wstędze się kończy, GOTOWE; nowa rolka taśmy i patyczek na pasku |
| 0:40,5 | Linia jest zawsze w tym samym miejscu? Ten punkt jest spalony i trzeba wymienić głowicę. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | czerwone zalanie, linia na kolejnych etykietach pod nieruchomą ramką; spalony punkt w rzędzie, stara głowica zjeżdża, wjeżdża nowa z pełnym rzędem; plansza końcowa |

## Fakty

- długie ślady bez druku na kilku etykietach: uszkodzony element głowicy (serwis) albo zmarszczona taśma,
- czyszczenie: pokrywa i dźwignia w górę, taśma i etykiety na bok, dotknąć metalowej ramy, brązowy pasek patyczkiem z alkoholem izopropylowym 99,7% od końca do końca, wałek też,
- test: wyłączyć drukarkę, przytrzymać PAUSE, włączyć; w pierwszej fazie wychodzi 15 etykiet. **Zebrane fakty o ZT610/ZT620 nie opisują tego testu, liczba pochodzi z lektora i z instrukcji ZT510**,
- po włączeniu STATUS świeci na zielono, pozostałe diody 2 s na żółto,
- głowicę czyścić przy każdej nowej rolce taśmy,
- rząd punktów narysowany schematycznie, w głowicy punkty są wielokrotnie gęstsze; iskra ładunku też jest schematem,
- etykiety w filmie to własny wzór z czarnym pasem, na którym linię widać od razu; etykiety testu wyglądają inaczej.

## Tytuł i tagi

`tytul.txt`, `opis-youtube.txt`. Napisy: `napisy-pl.srt`.
