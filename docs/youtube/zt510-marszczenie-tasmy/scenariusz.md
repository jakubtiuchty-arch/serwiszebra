# Zebra ZT510: taśma się marszczy, na etykietach szare skośne kreski

**Format:** film na YouTube, 1920 × 1080, 60 kl./s, 62,0 s, lektor PL.
**Kompozycja:** Remotion `zt510-marszczenie-tasmy` (`wideo/src/zt510/Marszczenie.tsx`, eksport `Zt510MarszczenieTasmy`, zestaw `wideo/src/zt510/Zestaw.tsx`, model `wideo/src/zt510/model.ts`, wersja `'ZT510'`).
**Lektor:** `lektor.mp3` (gotowy). Muzyka: `muzyka.mp3`, `muzyka.json` bez zmian; pełniejsza od 16 s = długie ujęcie nawlekania, od 46 s zakończenie = gładki pas taśmy i GOTOWE. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-podglad.sh zt510/Marszczenie <katalog>`, potem `zt231-render.sh <paczka> <katalog gotowych> zt510-marszczenie-tasmy zebra-zt510-marszczenie-tasmy` (albo całość: `zt-final.sh <katalog> <gotowe> zt510/Marszczenie`); podgląd: `SERWIS=<paczka> FILM=zt510-marszczenie-tasmy ./scripts/zt231-arkusz.sh <arkusz.jpg> 30`. Lista filmów serii: `ZT_KAT=zt510 node scripts/zt-seria.mjs` (pisze `src/zt510/Seria.ts`).
**Źródła:** ZT510 User Guide (Zebra): zakładanie taśmy (s. 74–78), dociski głowicy (s. 143–146), DARKNESS (s. 94), szare skośne linie (s. 189), przyczyny marszczenia (s. 191).

## Pomysł na ruch

- film prowadzą zmarszczki biegnące po taśmie barwiącej: kadr główny to taśma przed głowicą i etykieta pod nią, fałdy schodzą z taśmy i zostają na etykiecie jako skośne kreski,
- ten sam kadr wraca cztery razy, za każdym razem taśma jest gładsza, a kreski bledsze; na „Taśma jest gładka” oba są czyste, a na „Dalej się marszczy?” fałdy wracają,
- większe części filmu zmienia pas taśmy przejeżdżający skosem przez kadr: pierwszy mocno pomarszczony, potem coraz spokojniejszy, przy GOTOWE zupełnie gładki, na końcu znowu pomarszczony; pozostałe przejścia to koło z rolki, z taśmy albo z ekranu,
- otwarcie: fałdy rosną na oczach widza w okienku drukarki, żółte zalanie wychodzi z tej taśmy, za drukarką słowo ZMARSZCZKI,
- jedno długie ujęcie (0:16–0:27,5): segmenty trzpienia ustawiają się w linii, rolka dobija do ścianki, taśma idzie pod głowicą, nad górną rolką i na trzpień nawijający, a przy obrotach się napina i wygładza,
- w menu obok ekranu biegnie taśma, która gładzi się razem z malejącą liczbą DARKNESS,
- części nie mrugają: wjeżdżają lub zjeżdżają; to, czego scena nie pokazuje, zmienia się tylko pod pełnym przejściem.

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy taśma barwiąca w twojej Zebrze ZT510 się marszczy, a na etykietach są szare skośne kreski? | zbliżenie taśmy w okienku, fałdy rosną; odjazd do całej drukarki, żółte zalanie, słowo ZMARSZCZKI; najazd na etykietę, trzy kreski pojawiają się na „szare”, „skośne”, „kreski” |
| 0:06 | Najczęściej taśma jest źle założona. Podnieś pokrywę i obróć dźwignię do góry. | rolka stoi przed ścianką („nie do końca”), fałdy idą przez całą taśmę; potem drzwi i dźwignia w górę |
| 0:11,5 | Taśma ma być szersza niż etykiety, a farba ma być na zewnątrz rolki. | kadr główny z wymiarami taśmy i etykiet, zapas zaznaczony na zielono; rolka w powietrzu: na zewnątrz farba, od środka folia |
| 0:16 | Wyrównaj segmenty trzpienia i wsuń rolkę do samego końca, aż do ścianki. | trzy segmenty trzpienia obracają się, aż listwy tworzą jedną linię; rolka wjeżdża i dobija do ścianki |
| 0:21 | Przeprowadź taśmę pod głowicą, nad górną rolką i nawiń na trzpień nawijający. Zrób kilka obrotów. | taśma przechodzi całą drogę, przy obrotach fałdy znikają |
| 0:27,5 | Taśma nie ma papierowego początku? Doklej do niej pasek podkładu, od dziesięciu do piętnastu centymetrów. | koniec taśmy zwisa z rolki, od dołu dojeżdża pasek podkładu, etykieta go łączy, wymiar 10 cm i 15 cm; pasek ciągnie taśmę w dół |
| 0:34 | Dalej się marszczy? Obniż zaczernienie w ustawieniach. Za gorąca głowica marszczy taśmę. | kadr główny ze słabszymi fałdami; HOME MENU › SETTINGS, DARKNESS 24.0 › 16.0, obok gładząca się taśma; spód głowicy rozgrzany na pomarańczowo, fałdy rosną, po ostygnięciu maleją |
| 0:40 | Sprawdź też dociski głowicy. Mają naciskać równo, a prowadnica ma trzymać etykiety ciasno. | dwa dociski, strzałki nierówne › równe i zielone, nakrętki się obracają; prowadnica dojeżdża do krawędzi etykiet, które przestają chodzić na boki |
| 0:46 | Taśma jest gładka? Gotowe. | gładki pas odsłania gładką taśmę i etykietę bez kresek; zielone zalanie z etykiety, GOTOWE |
| 0:49 | Dalej się marszczy? Głowica albo wałek mogą być źle zamontowane. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | fałdy i kreski wracają; głowica i wałek osobno, na „źle” przekrzywiają się i kadr zalewa czerwień; plansza końcowa |

## Fakty

- „Fine, angular gray lines on blank labels” to skutek pomarszczonej taśmy (s. 189),
- przyczyny marszczenia: taśma źle założona, zła temperatura (najniższy DARKNESS, przy którym druk jest dobry), zły albo nierówny docisk głowicy, etykiety chodzące na boki (prowadnica ma je trzymać ciasno), źle zamontowana głowica albo wałek → serwis (s. 191),
- taśma ma być szersza od etykiet i powlekana na zewnątrz (s. 74),
- zakładanie: wyrównać segmenty trzpienia podającego, wsunąć rolkę do końca (s. 75); początek z paska etykiet 100–150 mm przyklejonego etykietą (s. 76); pod głowicą, nad górną rolką, pod trzpień nawijający, kilka obrotów (s. 77),
- DARKNESS w menu SETTINGS, wartości 0.0–30.0 (s. 94); liczby 24.0 i 16.0 to przykład, nie zalecane ustawienie,
- dociski: dwa przełączniki na pręcie, najmniejszy nacisk, przy którym druk jest dobry; nierówny nacisk marszczy taśmę (s. 143–146),
- przybliżenia: podział trzpienia na trzy segmenty odwzorowany z rysunku na s. 75 bez wymiarów; pomarańczowy spód głowicy i strzałki nacisku to oznaczenia, nie wygląd drukarki; skośne fałdy są większe niż w rzeczywistości.

## Tytuł i tagi

`tytul.txt`, `opis-youtube.txt` – przygotowuje koordynator. Napisy: `napisy-pl.srt`.
