# Zebra ZT620: etykiety uciekają na bok albo druk jest jaśniejszy z jednej strony

**Zlecenie:** seria „jedna usterka = jeden film” na ZT610 i ZT620, film o docisku głowicy (model 3D `wideo/src/zt610/`).
**Dlaczego ta usterka:** instrukcja ZT610/ZT620 łączy oba objawy z dwoma dociskami (toggles) nad głowicą: etykiety jadą na boki albo druk jest jaśniejszy z jednej strony, gdy dociski stoją krzywo lub dociskają nierówno.
**Format:** 63,5 s, 1920×1080, 60 kl./s, kompozycja `zt620-docisk` (`wideo/src/zt610/Docisk.tsx`, eksport `Zt620Docisk`, zestaw `wideo/src/zt610/Zestaw.tsx`, model `wideo/src/zt610/model.ts`, wersja `'ZT620'`). Oba modele z jednej choreografii.
**Lektor:** `lektor.mp3` (gotowy). Muzyka: `muzyka.mp3`, `muzyka.json` bez zmian; pełne wejście w 11 s = żółte zalanie i przechylona drukarka, w 47,5 s = zielone zalanie i drukarka staje w poziomie. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-podglad.sh zt610/Docisk <katalog>`, potem `zt231-render.sh <paczka> <katalog gotowych> zt620-docisk zebra-zt620-docisk` (albo całość: `zt-final.sh <katalog> <gotowe> zt610/Docisk`); podgląd: `SERWIS=<paczka> node scripts/zt-kadry.mjs zt620-docisk <arkusz.jpg> <klatki>`. Lista filmów serii: `ZT_KAT=zt610 node scripts/zt-seria.mjs` (pisze `src/zt610/Seria.ts`).
**Źródła:** ZT610/ZT620 Industrial Printer with Color Touch Display User Guide (docs.zebra.com): położenie docisków („toggle-reposition”), poluzowanie nakrętki („locking-nut-loosen”), regulacja docisku („pressure-increase-decrease”) i tabela objawów, prowadnica etykiet przy zakładaniu etykiet, komunikat Head Open i diody.

## Pomysł na ruch

- motyw to waga: cały kadr przechyla się jak szala, a tło żółknie razem z przechyłem i jaśnieje, gdy wraca poziom,
- strona, w którą zjeżdżają etykiety, jest niżej; strona z bladym drukiem jest wyżej. Dokręca się docisk po stronie, która jest w górze. Ta zasada zgadza się z każdym wierszem tabeli w instrukcji,
- prowadnica: pas pływa w luzie i kołysze kadrem, luz znika i kołysanie ustaje,
- 11 s: usterka wraca mocniej, żółte zalanie wychodzi ze styku prowadnicy z etykietą,
- dociski: ściśnięty wewnętrzny opuszcza lewą stronę kadru, zewnętrzny prawą; podniesiona głowica i nierówno rozstawione dociski też przechylają kadr, rozstawione równo dają poziom,
- obrót nakrętek pokazują strzałki 3D, które krążą wokół nakrętki i chowają się za trzpieniem: „w prawo” to ruch wskazówek zegara, patrząc z góry,
- za mocny docisk z obu stron: kadr się nie przechyla, tylko siada, a z nakrętki wylewa się czerwień,
- 47,5 s: przechylona drukarka staje w poziomie, zielone zalanie; na słowie lektora wchodzi GOTOWE,
- w ostatniej scenie waga już nie wraca do poziomu (krzywo siedzi głowica albo wałek),
- części nie mrugają: drzwi, dźwignia, prowadnica, dociski i nakrętki jadą, stany zmieniają się pod przejściem kołem.

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy w twojej Zebrze ZT620 etykiety uciekają na bok albo jedna strona druku jest jaśniejsza? | każda etykieta wychodzi bardziej w lewo od czerwonej linii, kadr przechyla się za nimi, żółte zalanie i słowo NA BOK; potem lewa strona kodu blednie i idzie w górę, „jaśniejsza strona” |
| 0:06 | Najpierw prowadnica. Dosuń ją tak, żeby tylko dotykała krawędzi etykiet. | pas pływa w luzie i kołysze kadrem, pokrętło się obraca, żółta prowadnica dojeżdża do krawędzi etykiet i na niej staje; wzdłuż krawędzi rośnie zielona linia, „tylko dotyka krawędzi” |
| 0:11 | Dalej to samo? Ustaw docisk głowicy. Nad głowicą są dwa dociski: wewnętrzny przy ściance i zewnętrzny. | na pełnym wejściu muzyki żółte zalanie: przechylona drukarka dalej drukuje krzywo i blado; drzwi w górę, dojazd do dwóch docisków; podpisy „wewnętrzny”, „ścianka”, „zewnętrzny”, każdy ściska sprężynę i przechyla kadr w swoją stronę |
| 0:18,5 | Obróć dźwignię do góry. Rozstaw dociski dwa i pół centymetra od brzegów etykiet i dokręć ich nakrętki. | dźwignia w górę, głowica z belką i dociskami się unosi, ekran Head Open; żółte miarki leżą na etykietach od obu prawdziwych krawędzi, dociski jadą po belce do ich końców, „2,5 cm” po obu stronach; nakrętki w strzemionach pod belką w obwódkach, które zielenieją po dokręceniu, „dokręć nakrętki” |
| 0:24,5 | Etykiety jadą w lewo? Zwiększ docisk zewnętrzny. Jadą w prawo? Zwiększ wewnętrzny. | pas zjeżdża w lewo, dolna nakrętka zewnętrznego docisku obraca się w prawo i ściska sprężynę, pas wraca do linii; to samo w prawo i docisk wewnętrzny |
| 0:30,5 | Druk jest jaśniejszy po lewej? Zwiększ wewnętrzny. Po prawej? Zwiększ zewnętrzny. | kod blady z lewej, nakrętka wewnętrznego, następna etykieta równa; kod blady z prawej, nakrętka zewnętrznego, równa |
| 0:36 | Poluzuj górną nakrętkę i obróć dolną w prawo. Potem przytrzymaj dolną i dokręć górną. | zbliżenie na jeden docisk, jedno ujęcie: górna nakrętka idzie w górę (strzałka w lewo), dolna w prawo schodzi i ściska sprężynę, dwa groty przytrzymują dolną, górna zjeżdża i dobija do dolnej; kadr wraca do poziomu |
| 0:42 | Docisk ma być najmniejszy, przy którym druk jest wyraźny. Za mocny zużywa głowicę. | od słabego docisku druk ciemnieje pas po pasie, „druk wyraźny – stop”; potem za mocno, czerwień z nakrętki, głowica od spodu z rysami na pasku grzejnym |
| 0:47,5 | Etykiety idą prosto, a druk jest równy? Gotowe. | zielone zalanie, drukarka staje w poziomie, krawędź etykiet na zielonej linii, równy kod, GOTOWE |
| 0:51 | Nic nie pomaga? Głowica albo wałek mogą być źle zamontowane. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | otwarta głowica, krzywo siedząca głowica i wałek na tle prostych czerwonych linii, plansza końcowa |

## Fakty

- dociski są dwa: wewnętrzny przy ściance i zewnętrzny. „Lewo” i „prawo” są z punktu widzenia osoby stojącej przed drukarką: lewa strona etykiety to strona ścianki,
- rozstaw dla etykiet szerszych niż 40 mm: oba dociski 25,4 mm od krawędzi etykiety. W filmie etykieta szerokości 16,8 cm, dociski stoją dokładnie 2,5 cm od jej krawędzi: na podziałce belki 25 i 143 mm. Podziałka na belce pokazuje położenie w milimetrach; numerowanej skali siły docisku drukarka nie ma,
- etykiety węższe niż 40 mm ustawia się inaczej (lewy docisk na środku, prawy bez nacisku): w filmie tego nie ma,
- tabela objawów: w lewo → zewnętrzny mocniej (albo wewnętrzny słabiej); w prawo → wewnętrzny mocniej (albo zewnętrzny słabiej); jaśniej z lewej → wewnętrzny mocniej; jaśniej z prawej → zewnętrzny mocniej. Lektor podaje pierwszą możliwość,
- regulacja: poluzować górną radełkowaną nakrętkę, kręcić dolną (w prawo = mocniej), przytrzymać dolną i dokręcić górną,
- zawsze najmniejszy docisk, przy którym druk jest dobry; za mocny szybciej zużywa głowicę,
- prowadnica ma tylko dotykać krawędzi etykiet,
- otwarta głowica: STATUS czerwony, PAUSE żółty, komunikat Head Open na czerwonym tle,
- przesuw docisków: nakrętka w strzemieniu pod belką, głowica podniesiona. W zebranych faktach nie ma kierunku jej dokręcania, więc film nie rysuje przy niej strzałki; tak samo przy pokrętle prowadnicy,
- w filmie nie ma taśmy barwiącej (ustawienie całej serii): zasłaniałaby dociski od przodu.

## Tytuł i tagi

`tytul.txt`, `opis-youtube.txt` – przygotowuje koordynator. Napisy: `napisy-pl.srt`.
