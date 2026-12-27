# Zebra GC420t: skończyła się taśma barwiąca, dioda miga na czerwono

**Zlecenie:** seria „jedna usterka = jeden film” na GK420d, GK420t, GC420d i GC420t.
**Dlaczego ta usterka:** wymiana taśmy to stała obsługa, a najczęstsze błędy to wyłączenie drukarki w trakcie (ginie zaczęty wydruk) i gilza założona bez trafienia w wycięcia.
**Format:** 1:02 s, 1920×1080, 60 kl./s, kompozycja `gc420t-brak-tasmy` (`wideo/src/gk420/BrakTasmy.tsx`, eksport `Gc420tBrakTasmy`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'GC420t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> gk420/BrakTasmy`; lista filmów serii: `ZT_KAT=gk420 node scripts/zt-seria.mjs` (pisze `src/gk420/Seria.ts`).
**Źródła:** instrukcje GK420d, GK420t, GC420d i GC420t (Zebra): instrukcje GK420t i GC420t: „Loading Transfer Ribbon”, „Printer Features”, „Closing the printer”, opis stanów diody (Flashing red: media out, ribbon out, head open).

## Pomysł na ruch

- koniec taśmy w drodze: na początku srebrny koniec starej, potem klejący początek nowej, tą samą drogą i tym samym ruchem
- wymiana od otwarcia do zamknięcia pokrywy to jedno ujęcie bez cięcia
- układ trzpieni bierze się z modelu: w GK420t podaje dolny, w GC420t górny
- druk przerwany w połowie etykiety kończy się w tym samym miejscu po jednym naciśnięciu przycisku

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy w twojej drukarce Zebra GC420t skończyła się taśma barwiąca, a dioda miga na czerwono? | wielka nazwa modelu, w kole taśma kończy się srebrnym paskiem; czerwone zalanie i BRAK TAŚMY; zbliżenie diody stanu migającej na czerwono |
| 0:06,5 | Koniec taśmy jest srebrny. Drukarka go widzi i zatrzymuje druk. | srebrny koniec dochodzi do linii druku, etykieta staje w połowie; podpis „druk zatrzymany” |
| 0:11 | Nie wyłączaj jej, bo stracisz zaczęty wydruk. Pociągnij do siebie oba zatrzaski i otwórz pokrywę. | tył drukarki, włącznik w znaku zakazu; koło z włącznika otwiera się na zaczętym wydruku; dwa zatrzaski do siebie, pokrywa w górę |
| 0:17 | Zdejmij pełną rolkę z dołu. Na jej miejsce przełóż pustą gilzę z góry. | srebrny koniec nawija się na pełną rolkę, rolka schodzi z dolnego trzpienia; pusta gilza przechodzi z góry na dół |
| 0:22 | Nową taśmę załóż na górę. Najpierw prawa strona, potem lewa, aż wycięcia wskoczą na miejsce. | nowa rolka na górny trzpień: prawy koniec na sprężynę, potem lewy; zbliżenie wycięcia gilzy, które wskakuje na żeberko |
| 0:28 | Przeprowadź taśmę pod głowicą i przyklej ją do dolnej gilzy. | klejący początek nowej taśmy idzie pod głowicą i przykleja się do dolnej gilzy |
| 0:32 | Obróć pokrętło po lewej stronie do tyłu, aż taśma będzie napięta. | strzałka obraca lewe pokrętło do tyłu, taśma napina się na gładko |
| 0:36 | Naciśnij blokadę, która podpiera pokrywę, i opuść pokrywę. Raz naciśnij przycisk wysuwu. Drukarka dokończy wydruk. | blokada podpierająca pokrywę wciska się, pokrywa opada i się zatrzaskuje, zielone zalanie i GOTOWE; jedno naciśnięcie przycisku, druk rusza od przerwanego miejsca |
| 0:43,5 | Drukujesz na etykietach termicznych? Wyjmij taśmę i ustaw w sterowniku druk termiczny. | etykiety termiczne: taśma wychodzi z drukarki; monitor obok, w sterowniku Printing mode zmienia się na Direct thermal |
| 0:49 | Taśma jest nowa, a dioda dalej miga? Czujnik może być uszkodzony. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | dioda dalej miga na czerwono, podpis „czujnik może być uszkodzony”; plansza serwisu |

## Fakty

- koniec taśmy ma srebrny pasek, po którym drukarka go rozpoznaje
- wyłączenie drukarki w trakcie kasuje zaczęty wydruk; po wymianie jedno naciśnięcie FEED wznawia druk
- GK420t: podaje dolny trzpień, nawija górny; GC420t: podaje górny, nawija dolny
- nową rolkę zakłada się najpierw na prawy trzpień ze sprężyną, potem na lewy, aż wycięcia trafią na żeberka
- GC420t: przed zamknięciem trzeba nacisnąć blokadę podpierającą pokrywę
- pole Printing mode pokazane na prawdziwym oknie sterownika ZDesigner właściwego modelu
