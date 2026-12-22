# Zebra ZT510: etykiety uciekają na bok albo druk jest jaśniejszy z jednej strony

**Zlecenie:** seria „jedna usterka = jeden film” na ZT510, film o docisku głowicy (model 3D `wideo/src/zt510/`).
**Dlaczego ta usterka:** instrukcja ZT510 łączy oba objawy z dwoma przełącznikami docisku nad głowicą (s. 143): etykiety jeżdżą na boki albo druk jest za jasny z jednej strony, gdy przełączniki stoją krzywo lub dociskają nierówno.
**Format:** 60 s, 1920×1080, 60 kl./s, kompozycja `zt510-docisk` (`wideo/src/zt510/Docisk.tsx`, eksport `Zt510Docisk`, zestaw `wideo/src/zt510/Zestaw.tsx`, model `wideo/src/zt510/model.ts`, wersja `'ZT510'`).
**Lektor:** `lektor.mp3` (gotowy). Muzyka: `muzyka.mp3`, `muzyka.json` bez zmian; wejście w 15,25 s = docisk wewnętrzny ściska sprężynę, w 43,5 s = zielone zalanie i drukarka staje w poziomie. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-podglad.sh zt510/Docisk <katalog>`, potem `zt231-render.sh <paczka> <katalog gotowych> zt510-docisk zebra-zt510-docisk` (albo całość: `zt-final.sh <katalog> <gotowe> zt510/Docisk`); podgląd: `SERWIS=<paczka> node scripts/zt-kadry.mjs zt510-docisk <arkusz.jpg> <klatki>`. Lista filmów serii: `ZT_KAT=zt510 node scripts/zt-seria.mjs` (pisze `src/zt510/Seria.ts`).
**Źródła:** ZT510 User Guide (Zebra): przełączniki docisku i ich położenie (s. 143–144), docisk głowicy i tabela objawów (s. 145–146), prowadnica etykiet i śruba (s. 48–51), dźwignia otwierania głowicy (s. 140, 144), HEAD OPEN / CLOSE HEAD (s. 183); zdjęcie mechanizmu producenta (`glowica-zblizenie.jpg`).

## Pomysł na ruch

- motyw to waga: cały kadr przechyla się jak szala, a tło żółknie razem z przechyłem i jaśnieje, gdy wraca poziom,
- strona, w którą zjeżdżają etykiety, jest niżej; strona z bladym drukiem jest wyżej. Dokręca się docisk po stronie, która jest w górze. Ta zasada zgadza się z każdym wierszem tabeli z s. 146,
- prowadnica: pas pływa w luzie i kołysze kadrem, luz znika i kołysanie ustaje,
- dociski: naciśnięty wewnętrzny opuszcza lewą stronę kadru, zewnętrzny prawą; rozstawione nierówno też przechylają kadr, rozstawione równo dają poziom,
- za mocny docisk z obu stron: kadr się nie przechyla, tylko siada, a z nakrętki wylewa się czerwień,
- 43,5 s: przechylona drukarka staje w poziomie, zielone zalanie; w 46,0 s słowo GOTOWE,
- w ostatniej scenie waga już nie wraca do poziomu (krzywo siedzi głowica albo wałek),
- części nie mrugają: drzwi, dźwignia, prowadnica, dociski i nakrętki jadą, stany zmieniają się pod przejściem kołem.

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy w twojej Zebrze ZT510 etykiety uciekają na bok albo jedna strona druku jest jaśniejsza? | każda etykieta wychodzi bardziej w lewo od czerwonej linii, kadr przechyla się za nimi, żółte zalanie i słowo NA BOK; potem lewa strona kodu blednie i idzie w górę, „jaśniejsza strona” |
| 0:06 | Najpierw prowadnica. Dosuń ją do etykiet i dokręć śrubę. | pas pływa w luzie, prowadnica dojeżdża po pręcie do krawędzi etykiet, strzałka wokół śruby |
| 0:10 | Dalej to samo? Ustaw docisk głowicy. Nad głowicą są dwa dociski: wewnętrzny przy ściance i zewnętrzny. | dalej blado z lewej; drzwi w górę, dojazd do dwóch docisków; podpisy „wewnętrzny”, „ścianka”, „zewnętrzny”, każdy naciska i przechyla kadr w swoją stronę |
| 0:17 | Obróć dźwignię do góry. Rozstaw dociski równo na szerokości etykiet i dokręć ich nakrętki. | dźwignia w górę, ekran HEAD OPEN / CLOSE HEAD; z góry: dociski jadą po pręcie, odstępy od krawędzi etykiet robią się równe i zielone; strzałki wokół nakrętek pod prętem |
| 0:22,5 | Etykiety jadą w lewo? Zwiększ docisk zewnętrzny. Jadą w prawo? Zwiększ wewnętrzny. | pas zjeżdża w lewo, dolna nakrętka zewnętrznego schodzi w dół i ściska sprężynę, pas wraca do linii; to samo w prawo i wewnętrzny |
| 0:28,5 | Druk jest jaśniejszy po lewej? Zwiększ wewnętrzny. Po prawej? Zwiększ zewnętrzny. | kod blady po lewej, nakrętka wewnętrznego, następna etykieta równa; kod blady po prawej, nakrętka zewnętrznego, równa |
| 0:34 | Ustawienie zablokuj górną nakrętką i wydrukuj kilka etykiet. | zbliżenie: górna nakrętka schodzi na dolną, najpierw w wewnętrznym, potem w zewnętrznym; trzy etykiety, wahania gasną |
| 0:38 | Docisk ma być najmniejszy, przy którym druk jest wyraźny. Za mocny zużywa głowicę. | od słabego docisku druk ciemnieje pas po pasie, „druk wyraźny – stop”; potem za mocno, czerwień, głowica od spodu z rysami na pasku grzejnym |
| 0:43,5 | Etykiety idą prosto, a druk jest równy? Gotowe. | zielone zalanie, drukarka staje w poziomie, krawędź etykiet na zielonej linii, równy kod, GOTOWE |
| 0:47 | Nic nie pomaga? Głowica albo wałek mogą być źle zamontowane. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | otwarta głowica, krzywo siedząca głowica i wałek na tle prostych czerwonych linii, plansza końcowa |

## Fakty

- przełączniki: wewnętrzny (1) przy ściance, zewnętrzny (2) bliżej drzwi (s. 143). Lewa strona etykiety, patrząc od przodu, to strona ścianki,
- tabela z s. 146: jaśniej po lewej → zwiększyć wewnętrzny; jaśniej po prawej → zewnętrzny; etykiety w lewo → zwiększyć zewnętrzny (albo zmniejszyć wewnętrzny); w prawo → zwiększyć wewnętrzny (albo zmniejszyć zewnętrzny). Lektor podaje pierwszą możliwość, tekst zgadza się z tabelą,
- przesuw: dźwignia w górę, poluzować nakrętkę w strzemieniu pod prętem, przesunąć, dokręcić (s. 143–145); „equally space the toggles across the width of the media” (s. 145),
- docisk: dolna radełkowana nakrętka ściska sprężynę, górna dokręcona do dolnej blokuje ustawienie (s. 145–146). ZT510 nie ma ponumerowanej skali,
- „use the lowest printhead pressure necessary to produce good print quality”; większy docisk szybciej zużywa elementy głowicy (s. 143),
- odstęp 30 mm między stopką a dolną nakrętką (ustawienie wyjściowe z s. 145) i próba z obniżonym DARKNESS (s. 146) są w instrukcji, ale nie ma ich w lektorze ani w obrazie,
- kierunki obrotu nakrętek w filmie: gwint prawy, zgodnie ze strzałkami na s. 144–145 (nakrętka w strzemieniu dokręca się w górę, do pręta),
- w filmie nie ma taśmy barwiącej, tak jak na rysunkach w instrukcji: zasłaniałaby dociski od przodu.

## Tytuł i tagi

`tytul.txt`, `opis-youtube.txt` – przygotowuje koordynator. Napisy: `napisy-pl.srt`.
