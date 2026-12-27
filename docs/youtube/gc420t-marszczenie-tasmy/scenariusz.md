# Zebra GC420t: taśma barwiąca się marszczy, na etykietach ukośne kreski

**Zlecenie:** seria „jedna usterka = jeden film” na GK420d, GK420t, GC420d i GC420t.
**Dlaczego ta usterka:** ukośne jasne kreski wyglądają jak zużyta głowica, a zwykle wystarczy napiąć taśmę albo zmienić gilzę; starsze gilzy z wycięciem z jednej strony blokują nawijanie w tych drukarkach.
**Format:** 56,5 s, 1920×1080, 60 kl./s, kompozycja `gc420t-marszczenie-tasmy` (`wideo/src/gk420/MarszczenieTasmy.tsx`, eksport `Gc420tMarszczenieTasmy`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'GC420t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> gk420/MarszczenieTasmy`; lista filmów serii: `ZT_KAT=gk420 node scripts/zt-seria.mjs` (pisze `src/gk420/Seria.ts`).
**Źródła:** instrukcje GK420d, GK420t, GC420d i GC420t (Zebra): instrukcje GK420t i GC420t: „Loading Transfer Ribbon” (ostrzeżenie o starszych gilzach: „notches on only one side… too large and will cause take-up spool to bind”), „Print Quality Problems”, „Ribbon wrinkle”.

## Pomysł na ruch

- jedna zmarszczka prowadzi od taśmy do ukośnej kreski na etykiecie
- taśma prostuje się zawsze ruchem: pokrętłem do tyłu albo wysuwem etykiet
- dobra i starsza gilza obok siebie, porównanie wycięć i średnicy
- miarka 10 cm pokazuje, kiedy taśma jest już prosta

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy taśma barwiąca w twojej drukarce Zebra GC420t marszczy się, a na etykietach widać ukośne kreski? | wielka nazwa modelu, w kole marszcząca się taśma; czerwone zalanie i MARSZCZENIE TAŚMY; ukośne jasne kreski na etykietach |
| 0:07 | W zmarszczce farba nie dotyka etykiety. Zostaje po niej jasny ślad. | przekrój: w zmarszczce farba nie dotyka etykiety, po druku zostaje jasny ślad |
| 0:11,5 | Otwórz pokrywę i obróć pokrętło po lewej stronie do tyłu, aż taśma będzie gładka i napięta. | pokrywa w górę, strzałka obraca lewe pokrętło do tyłu, taśma robi się gładka i napięta |
| 0:17,5 | Dalej się marszczy? Wyjmij taśmę i obejrzyj wycięcia w gilzach. Wytarte ślizgają się na trzpieniu. | taśma wychodzi z drukarki, zbliżenie wycięć w gilzie: wytarte ślizgają się na trzpieniu |
| 0:24 | Gilza ma mieć wycięcia z obu stron. Starsze, wycięte tylko z jednej, są za duże i blokują nawijanie. | dobra gilza z zielonymi podpisami „wycięcie” na obu końcach, starsza z czerwonym „brak wycięcia”; porównanie średnic; starsza gilza zacina się na trzpieniu, „nawijanie zablokowane” |
| 0:30,5 | Taśma ma być szersza niż etykiety. Załóż ją prosto: prawa strona, potem lewa. | taśma szersza niż etykiety; nowa rolka wchodzi prosto: najpierw prawa strona, potem lewa |
| 0:36 | Zamknij pokrywę i kilka razy naciśnij przycisk wysuwu. Po dziesięciu centymetrach taśma się wyprostuje. | pokrywa się zatrzaskuje, trzy naciśnięcia przycisku wysuwu; miarka dochodzi do 10 cm, zmarszczka znika z taśmy |
| 0:42 | Kreski zniknęły? Gotowe. | zielone zalanie i GOTOWE, z drukarki wychodzą czyste etykiety |
| 0:44,5 | Dalej się marszczy? Głowica może dociskać nierówno. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | żółte zalanie, taśma dalej się marszczy, podpis „nierówny docisk głowicy”; plansza serwisu |

## Fakty

- zmarszczka na taśmie zostawia na etykiecie ukośny jasny ślad
- pokrętło odbiorcze po lewej stronie obraca się do tyłu, aż taśma jest napięta
- gilza ma mieć kwadratowe wycięcia z obu stron; starszych gilz, wyciętych z jednej strony, nie wolno używać w GK420t i GC420t: są za duże i blokują nawijanie
- taśma ma być szersza niż etykiety z podkładem
- po zamknięciu pokrywy wysunąć co najmniej 10 cm etykiet, taśma się wyprostuje
