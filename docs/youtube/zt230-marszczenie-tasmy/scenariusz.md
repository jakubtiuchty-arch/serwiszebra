# Zebra ZT230: marszczy się taśma barwiąca

**Zlecenie:** seria „jedna usterka = jeden film” na ZT220 i ZT230.
**Dlaczego ta usterka:** drukarka nie pokazuje błędu, a na etykietach zostają ukośne kreski; pomaga prawidłowe założenie taśmy, naciąg na trzpieniach, docisk i niższe zaczernienie.
**Format:** 59 s, 1920×1080, 60 kl./s, kompozycja `zt230-marszczenie-tasmy` (`wideo/src/zt231/Marszczenie200.tsx`, eksport `Zt230MarszczenieTasmy`, zestawy `Zestaw.tsx` i `Zestaw200.tsx`, model `model.ts` + `obudowa200.ts`, wersja `'ZT230'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> Marszczenie200`; lista filmów serii: `node scripts/zt-seria.mjs` (pisze `src/zt231/Seria.ts`).
**Źródła:** ZT220/ZT230 User Guide (Zebra): zakładanie taśmy barwiącej, naciąg na trzpieniach, docisk głowicy (skala 1–4), zaczernienie, tabela przyczyn marszczenia taśmy.

## Pomysł na ruch

- film prowadzi fala na czarnej tkaninie taśmy: płynie przez cały kadr, za drukarką albo przy dolnym brzegu
- wszystkie fale mają jedną siłę: każda czynność z lektora ją zmniejsza, o tyle samo mniej marszczy się taśma w drukarce
- nową scenę odsłania płat tej samej tkaniny, który przelatuje przed kamerą; z każdą sceną ma mniej fałd
- za gorąca głowica podnosi falę z powrotem, a płat na początku sceny 8 wchodzi pofalowany i schodzi gładki
- zielone zalanie z diody STATUS pół sekundy po starcie sceny 8, GOTOWE na słowo lektora

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy taśma barwiąca w twojej drukarce Zebra ZT230 marszczy się, a na etykietach widać ukośne kreski? | wielka nazwa modelu, za drukarką faluje czarna taśma, coraz mocniej; wnętrze: pomarszczona taśma nad głowicą, „taśma się marszczy”, etykieta z kreskami; czerwone zalanie, UKOŚNE KRESKI |
| 0:06,5 | Najpierw załóż ją od nowa. Otwórz pokrywę i podnieś głowicę. Uważaj, może być gorąca. | „załóż taśmę od nowa”, pokrywa i głowica w górę, stara taśma zjeżdża z trzpieni; żółte zalanie z głowicy, „głowica może być gorąca” |
| 0:12,5 | Rolkę i pustą gilzę wsuń na trzpienie do samej ścianki. Taśma ma być szersza niż etykiety. | rolka i pusta gilza wjeżdżają na trzpienie, „do samej ścianki”; schemat: etykieta leży na szerszej taśmie, „taśma szersza niż etykiety” |
| 0:18,5 | Przeciągnij taśmę pod głowicą i nawiń ją na pustą gilzę. Zrób kilka obrotów, aż będzie gładka i napięta. | taśma idzie „pod głowicą” i „na pustą gilzę”, „kilka obrotów”; fałdy znikają, „gładka i napięta” |
| 0:25 | Wyciągnij końcówki obu trzpieni, aż klikną. Wtedy taśma jest napięta normalnie. Obie mają stać tak samo. | „wyciągnij obie końcówki”, „aż klikną”, „normalne napięcie”; widok z góry i linia przez obie końcówki, „obie tak samo” |
| 0:31,5 | Wyrównaj też docisk głowicy dwoma pokrętłami. Ustaw najmniejszy, przy którym druk jest wyraźny. | dwa pokrętła na tę samą wartość, „wyrównaj docisk”; oba w dół, druk blednie na 1,5 i wraca na 2, „najmniejszy z wyraźnym drukiem” |
| 0:37 | Potem zmniejsz zaczernienie w ustawieniach na ekranie. Za gorąca głowica też marszczy taśmę. | kadr podzielony: panel z ekranem, lewy przycisk, ustawienia, DARKNESS z 19.0 na 15.0, fałdy na taśmie znikają; czerwone zalanie z głowicy, „za gorąca głowica marszczy taśmę” |
| 0:42,5 | Taśma jest gładka, a etykieta czysta? Gotowe. | taśma napina się na prosto, zielone zalanie z diody STATUS, „taśma gładka”, „etykieta czysta”, GOTOWE |
| 0:46 | Dalej się marszczy? Głowica albo wałek mogą być źle zamontowane. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | fala wraca na czerwonym tle; taśma biegnie między głowicą a wałkiem, „głowica”, „wałek dociskowy”; przechylają się, „źle zamontowane”; plansza serwisu |

## Fakty

- marszczenie taśmy nie wywołuje błędu: STATUS świeci na zielono, na ekranie ZT230 nie ma komunikatu
- końcówki obu trzpieni wyciągnięte: normalny naciąg, wciśnięte: niski; obie zawsze tak samo
- docisk: dwa pokrętła ze skalą 1–4 co pół; najniższy, przy którym druk jest dobry
- taśma szersza od podkładu etykiet
- ZT220: zaczernienie w sterowniku; ZT230: menu ustawień, DARKNESS (0–30)
- pomoc Zebry przy marszczeniu zaleca większy naciąg i równy docisk; wpis na blogu serwisu podaje naciąg odwrotnie
- wartości docisku i zaczernienia w filmie (3, 2, 1,5; 19 i 15) są przykładem, nie zaleceniem
