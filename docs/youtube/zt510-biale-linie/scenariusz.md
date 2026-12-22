# Zebra ZT510: białe pionowe linie na etykietach

**Zlecenie:** seria „jedna usterka = jeden film” na ZT510.
**Dlaczego ta usterka:** biała linia przez cały wydruk to najczęstszy objaw brudnej albo uszkodzonej głowicy (instrukcja ZT510, tabela problemów z drukiem, s. 189: „Long tracks of missing print on several labels: print element damaged / wrinkled ribbon”).
**Format:** 55,0 s, 1920×1080, 60 kl./s, kompozycja `zt510-biale-linie` (`wideo/src/zt510/Linie.tsx`, eksport `Zt510BialeLinie`, zestaw `wideo/src/zt510/Zestaw.tsx`, model `wideo/src/zt510/model.ts`, wersja `'ZT510'`).
**Lektor:** `lektor.mp3` (gotowy). Muzyka: `muzyka.mp3`, `muzyka.json` bez zmian; wejścia 9,5 (brud na punkcie), 20 (patyczek), 30,5 (test), 36,5 (linia się kończy, zielone zalanie), 41 (linia wraca, czerwone zalanie). Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-podglad.sh zt510/Linie <katalog>`, potem `zt231-render.sh <paczka> <katalog gotowych> zt510-biale-linie zebra-zt510-biale-linie` (albo całość: `zt-final.sh <katalog> <gotowe> zt510/Linie`); podgląd: `SERWIS=<paczka> FILM=zt510-biale-linie ./scripts/zt231-arkusz.sh <arkusz.jpg> 30`. Lista filmów serii: `ZT_KAT=zt510 node scripts/zt-seria.mjs` (pisze `src/zt510/Seria.ts`).
**Źródła:** ZT510 User Guide (Zebra): PRINT LINE i włączanie z przytrzymanym PAUSE (s. 116, 175), częstość czyszczenia (s. 155), czyszczenie głowicy i wałka (s. 157–159), diody po włączeniu (s. 181), tabela problemów z drukiem (s. 189).

## Pomysł na ruch

- dwa kierunki: poziomy rząd punktów grzejnych głowicy i pionowa biała linia, którą zostawia na wydruku jeden z nich,
- kamera jedzie wzdłuż linii: po etykietach leżących na podłodze, w górę po wstędze, aż do wylotu drukarki; i wzdłuż rzędu punktów, które zapalają się przed nią, aż do tego, który zostaje ciemny,
- przejścia z motywu: sceny z głowicą otwierają się z poziomego rzędu, scena z powrotem linii z pionowej linii, reszta kołem z konkretnego punktu (wylot, brud, dioda STATUS),
- od „podnieś pokrywę” do „wyczyść też wałek” jedno ujęcie bez cięcia (11,2–26 s): drzwi, dźwignia, taśma i etykiety na bok, metalowa rama, głowica od spodu, patyczek po pasku z lewej do prawej i z powrotem po wałku; kamera jedzie równo z patyczkiem, a za nim wraca świecący rząd punktów,
- taśma barwiąca marszczy się nad głowicą, a kamera schodzi na wydruk, na którym zostają puste, ukośne pasy,
- 36,5 s: na jadącej wstędze linia się kończy, dalej idą czyste etykiety; zielone zalanie, GOTOWE,
- 41 s: linia wraca; czerwona ramka stoi w kadrze nieruchomo, etykiety przejeżdżają pod nią, linia jest zawsze w jej środku; na końcu punkt spalony i nowa głowica z pełnym rzędem.

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZT510 zostawia na etykietach białe pionowe linie? | jazda wzdłuż linii po etykietach do wylotu; czerwone zalanie, słowo BIAŁE LINIE |
| 0:04,5 | Głowica drukuje rzędem setek małych punktów. Biała linia to punkt, który nie grzeje. | jazda wzdłuż rzędu punktów pod głowicą, jeden ciemny; spod głowicy schodzi czarny wydruk z białą linią zaczynającą się w tym punkcie |
| 0:09,5 | Czasem jest tylko brudny. Podnieś pokrywę, obróć dźwignię do góry, wyjmij taśmę i etykiety. | zbliżenie na brud na punkcie; drzwi w górę, dźwignia w górę, taśma i etykiety wyjeżdżają w prawo |
| 0:15,5 | Dotknij metalowej ramy drukarki. Ładunek z rąk może uszkodzić głowicę. | żółte kręgi na blasze mechanizmu, potem żółta iskra biegnie wzdłuż paska głowicy, czerwony krąg |
| 0:20 | Patyczkiem z alkoholem izopropylowym przetrzyj brązowy pasek, od końca do końca. Wyczyść też wałek. | patyczek jedzie od lewego do prawego końca paska, za nim czysty pasek i rząd punktów; wraca po wałku, który się obraca |
| 0:26 | Obejrzyj też taśmę barwiącą. Pomarszczona zostawia puste pasy. | taśma nad głowicą się marszczy, na wydruku ukośne puste pasy |
| 0:30,5 | Teraz test. Wyłącz drukarkę, przytrzymaj PAUSE i włącz ją. Puść, gdy zgaśnie pierwsza dioda. | kadr na dwoje: przełącznik z tyłu i panel z PAUSE; potem panel z bliska, gaśnie dioda PAUSE, przycisk puszczony |
| 0:36,5 | Linia zniknęła? Gotowe. Czyść głowicę przy każdej nowej rolce taśmy. | zielone zalanie z diody STATUS, linia na wstędze się kończy, GOTOWE; patyczek na pasku i nowa rolka taśmy na trzpieniu |
| 0:41 | Linia jest zawsze w tym samym miejscu? Ten punkt jest spalony i trzeba wymienić głowicę. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | czerwone zalanie, jazda wzdłuż linii pod nieruchomą ramką; rząd punktów z jednym spalonym, stara głowica zjeżdża, wjeżdża nowa z pełnym rzędem; plansza końcowa |

## Fakty

- długie pasy bez druku na kilku etykietach: uszkodzony element głowicy albo pomarszczona taśma barwiąca (s. 189),
- czyszczenie: podnieść pokrywę, obrócić dźwignię w górę, wyjąć taśmę i etykiety, patyczkiem z alkoholem izopropylowym 99,7% przetrzeć brązowy pasek od końca do końca; wałek czyścić, obracając go ręką (s. 157–159),
- przed dotknięciem głowicy rozładować ładunek, dotykając metalowej ramy drukarki (s. 157),
- test PRINT LINE: włączyć drukarkę z wciśniętym PAUSE i trzymać, aż zgaśnie pierwsza dioda panelu; drukuje dużo etykiet, w pierwszej fazie 15 (s. 116, 175),
- po włączeniu STATUS świeci na zielono, pozostałe diody 2 s na żółto (s. 181); w filmie pierwsza gaśnie PAUSE, reszta 0,4 s po niej (instrukcja mówi o „first control panel light”, nie podaje której),
- głowicę i wałek czyścić przy druku z taśmą po każdej rolce taśmy (s. 155),
- rząd punktów narysowany schematycznie (co 0,8 mm); w głowicy 203 dpi punkt przypada co 0,125 mm,
- etykiety w filmie to własny wzór z czarnym pasem, na którym linię widać od razu; wzór testu PRINT LINE wygląda inaczej.

## Tytuł i tagi

`tytul.txt`, `opis-youtube.txt` – przygotowuje koordynator. Napisy: `napisy-pl.srt`.
