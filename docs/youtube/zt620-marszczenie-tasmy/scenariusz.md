# Zebra ZT620: taśma się marszczy, na etykietach szare skośne kreski

**Format:** film na YouTube, 1920 × 1080, 60 kl./s, 57,5 s, lektor PL.
**Kompozycja:** Remotion `zt620-marszczenie-tasmy` (`wideo/src/zt610/Marszczenie.tsx`, eksport `Zt620MarszczenieTasmy`, jedna choreografia dla ZT610 i ZT620; zestaw `wideo/src/zt610/Zestaw.tsx`, model `wideo/src/zt610/model.ts`, wersja `'ZT620'`).
**Lektor:** `lektor.mp3` (gotowy). Muzyka: `muzyka.mp3`, `muzyka.json` bez zmian; pełniejsza od 16,0 s = długie ujęcie nawlekania, od 42,0 s zakończenie = gładki pas taśmy i GOTOWE. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-podglad.sh zt610/Marszczenie <katalog>`, potem `zt231-render.sh <paczka> <katalog gotowych> zt620-marszczenie-tasmy zebra-zt620-marszczenie-tasmy` (albo całość: `zt-final.sh <katalog> <gotowe> zt610/Marszczenie`); podgląd: `SERWIS=<paczka> FILM=zt620-marszczenie-tasmy ./scripts/zt231-arkusz.sh <arkusz.jpg> 30`. Lista filmów serii: `ZT_KAT=zt610 node scripts/zt-seria.mjs`.
**Źródła:** docs.zebra.com, „ZT610/ZT620 Industrial Printer with Color Touch Display User Guide”: zakładanie taśmy, dociski głowicy, marszczenie taśmy, Print Quality (Darkness), problemy z jakością druku.

## Pomysł na ruch

- film prowadzą zmarszczki biegnące po taśmie barwiącej: kadr główny to taśma przed głowicą, widziana z przodu drukarki; kierunek fałd mówi, który docisk poprawić,
- fałdy powstają przy głowicy i jadą z taśmą do góry; po każdej poprawce od dołu przychodzi gładka taśma, a tło obok niej przechodzi z żółtego w zielone,
- kreski na etykiecie są lustrzanym odbiciem fałd, tak jak w drukarce (taśma odchodzi w górę, etykieta w dół),
- większe części filmu zmienia pas taśmy przejeżdżający skosem przez kadr: na początku mocno pomarszczony, przy „Taśma jest gładka” zupełnie gładki, na końcu znowu pomarszczony; pozostałe przejścia to koło z taśmy, z rolki albo z etykiety,
- otwarcie: fałdy rosną na oczach widza, z taśmy wychodzi żółte zalanie, za drukarką słowo ZMARSZCZKI,
- jedno długie ujęcie nawlekania: rolka dobija do ścianki, taśma idzie pod głowicą na drugi trzpień, a przy obrotach napina się i wygładza,
- dociski: kadr dzieli się na dwie połowy, z lewej taśma, z prawej dociski; strzałka idzie wzdłuż fałd, druga stoi nad właściwym dociskiem i zielenieje, gdy docisk jest ustawiony,
- części nie mrugają: wjeżdżają lub zjeżdżają; to, czego scena nie pokazuje, zmienia się tylko pod pełnym przejściem.

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy taśma barwiąca w twojej Zebrze ZT620 się marszczy, a na etykietach są szare skośne kreski? | zbliżenie taśmy, fałdy rosną; żółte zalanie, słowo ZMARSZCZKI za drukarką; najazd na etykietę, kreski pojawiają się na „szare”, „skośne”, „kreski” |
| 0:06,5 | Najpierw załóż taśmę od nowa. Podnieś pokrywę i obróć dźwignię do góry. | rolka taśmy stoi przed ścianką („nie do końca”), „załóż taśmę od nowa”; potem pokrywa i dźwignia w górę |
| 0:11,5 | Taśma ma być szersza niż etykiety, a farba ma być na zewnątrz rolki. | taśma i etykieta z wymiarami, zapas taśmy zaznaczony na zielono; rolka w powietrzu: na zewnątrz farba, od środka folia |
| 0:16 | Wsuń rolkę aż do ścianki. Przeprowadź taśmę pod głowicą i nawiń na drugi trzpień. Zrób kilka obrotów. | jedno ujęcie: rolka do samej ścianki, taśma pod głowicą, na drugi trzpień, kilka obrotów; fałdy znikają |
| 0:22,5 | Dalej się marszczy? Zobacz, w którą stronę biegną zmarszczki. | pomarszczony pas taśmy przejeżdża przez kadr, fałdy wracają; trzy linie rysują się po grzbietach fałd |
| 0:26,5 | Od lewego dołu do prawej góry? Zwiększ docisk zewnętrzny. Od lewej góry do prawego dołu? Wewnętrzny. | dwie połowy kadru; strzałka od lewego dołu do prawej góry → zewnętrzny docisk mocniej; strzałka od lewej góry do prawego dołu → wewnętrzny docisk mocniej; luzuje się górna nakrętka, obraca dolna, sprężyna się ściska, górna dokręca; po każdej poprawce taśma się wygładza |
| 0:33,5 | Zmarszczki są w środku? Przesuń oba dociski bliżej środka etykiety. | fałdy pośrodku taśmy; na dociskach przerywana linia środka etykiety, oba dociski zsuwają się do niej, taśma się wygładza |
| 0:38 | Obniż też Darkness. Za wysokie zaczernienie może przepalić taśmę. | ekran: Print › Print Quality › Darkness, 25.0 › 17.0, obok ekranu taśma gładzi się razem z liczbą; potem „za wysokie zaczernienie”: taśma przy głowicy rozgrzana na pomarańczowo, wypalone dziury i fałdy |
| 0:42 | Taśma jest gładka? Gotowe. | gładki pas odsłania gładką taśmę i etykietę bez kresek na zielonym tle; GOTOWE za drukarką |
| 0:44,5 | Dalej się marszczy? Głowica albo wałek mogą być źle zamontowane. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | fałdy i kreski wracają; głowica i wałek osobno, na „źle zamontowane” przekrzywiają się, a kadr zalewa czerwień; plansza końcowa |

## Fakty

- szare skośne kreski na etykietach to skutek pomarszczonej taśmy,
- zmarszczki od lewego dołu do prawej góry → docisk zewnętrzny mocniej (albo wewnętrzny słabiej); od lewej góry do prawego dołu → wewnętrzny mocniej (albo zewnętrzny słabiej); w środku → oba dociski bliżej środka etykiety,
- dociski: poluzować górną radełkowaną nakrętkę, kręcić dolną (w prawo = mocniej), przytrzymać dolną i dokręcić górną; zawsze najmniejszy docisk, przy którym druk jest dobry,
- taśma szersza niż etykiety, farba na zewnątrz rolki; na trzpień podający do końca, pod głowicą, na trzpień nawijający, kilka obrotów,
- Darkness: Menu › Print › Print Quality; najniższe zaczernienie, przy którym druk jest dobry; liczby 25.0 i 17.0 to przykład, nie zalecane ustawienie,
- przybliżenia: kierunek zmarszczek pokazany tak, jak widać je z przodu drukarki; w scenie docisków taśma jest w lewej połowie kadru, a w prawej jej nie ma, bo wisi przed dociskami i by je zasłaniała; fałdy, kreski i dziury są większe niż w rzeczywistości, a pomarańczowa taśma przy głowicy to oznaczenie; głowica i wałek w ostatniej scenie wiszą osobno bez uchwytów.

## Tytuł i tagi

`tytul.txt`, `opis-youtube.txt` – przygotowuje koordynator. Napisy: `napisy-pl.srt`.
