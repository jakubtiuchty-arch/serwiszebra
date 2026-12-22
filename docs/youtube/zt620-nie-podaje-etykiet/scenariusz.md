# Zebra ZT620 nie podaje etykiet albo pokazuje „Paper Jam”

**Zlecenie:** seria „jedna usterka = jeden film” na ZT610 i ZT620, tematy dodatkowe.
**Dlaczego ta usterka:** etykieta odkleja się od podkładu i owija na wałku. Wałek dalej się kręci, a etykiety stoją; użytkownik widzi „Paper Jam” albo po prostu brak wydruku.
**Format:** 55,5 s, 1920×1080, 60 kl./s, kompozycja `zt620-nie-podaje-etykiet` (`wideo/src/zt610/Zaciecie.tsx`, eksport `Zt620NiePodajeEtykiet`, jedna choreografia dla ZT610 i ZT620; zestaw `wideo/src/zt610/Zestaw.tsx`, model `wideo/src/zt610/model.ts`, wersja `'ZT620'`). Drugi model: `zt610-nie-podaje-etykiet`.
**Lektor:** `lektor.mp3` (gotowy). Muzyka: `muzyka.mp3`, `muzyka.json` (przygotowuje koordynator); cisza wypada wtedy, gdy etykieta stoi (scena 3), mocne wejście razem z GOTOWE (scena od 0:39,5). Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-podglad.sh zt610/Zaciecie <katalog>`, potem `zt231-render.sh <paczka> <katalog gotowych> zt620-nie-podaje-etykiet zebra-zt620-nie-podaje-etykiet` (albo całość: `zt-final.sh <katalog> <gotowe> zt610/Zaciecie`); podgląd: `SERWIS=<paczka> FILM=zt620-nie-podaje-etykiet ./scripts/zt231-arkusz.sh <arkusz.jpg> 30`. Lista filmów serii: `ZT_KAT=zt610 node scripts/zt-seria.mjs`.
**Źródła:** docs.zebra.com, „ZT610/ZT620 Industrial Printer with Color Touch Display User Guide”: Alerts and Error Messages (Paper Jam), czyszczenie wałka, zakładanie etykiet, Indicator Lights.

## Pomysł na ruch

- motyw: taśmociąg. Kamera jedzie razem z etykietami, z tą samą prędkością,
- zacięcie zatrzymuje naraz etykiety, kamerę i muzykę; pas staje w harmonijkę między czujnikiem a głowicą,
- sceny 3–6 to jedno ujęcie bez cięć: bok wałka, powrót obudowy, pokrywa i dźwignia, odwijanie, czyszczenie,
- po czyszczeniu ta sama jazda udaje się do końca: kamera prowadzi początek etykiet od rolki do wałka,
- na końcu wraca bok wałka ze sceny 3, ale strzałki już nie ruszają: to usterka dla serwisu,
- części nie mrugają: obudowa zjeżdża się na miejsce, a razem z drzwiami wjeżdżają boczne płyty mechanizmu i osłona wałka, które wcześniej zasłaniałyby etykiety; pokrywa, dźwignia i patyczek wjeżdżają lub zjeżdżają; pozostałe zmiany są pod pełnym przejściem kołem.

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZT620 nie podaje etykiet albo pokazuje komunikat „Paper Jam”? | kamera jedzie tuż nad pasem etykiet i z tą samą prędkością: z rolki, pod napinaczem i przez czujnik; na „nie podaje” pas i kamera stają naraz, a pas składa się w harmonijkę przed głowicą; z harmonijki otwiera się ekran „Paper Jam”, STATUS czerwony, czerwone zalanie i słowo PAPER JAM |
| 0:06 | Naciśnij FEED. Drukarka powinna wysunąć jedną pustą etykietę. | panel z bliska, ramka wokół FEED; z wylotu wysuwa się jedna pusta etykieta |
| 0:11 | Wałek się kręci, a etykieta stoi? Coś blokuje jej drogę. | przekrój z prawej: strzałki obiegają czoło wałka i wałek się kręci, etykieta ani drgnie; „wałek się kręci”, „etykieta stoi”, na harmonijce „tu się zacięła” |
| 0:15 | Podnieś pokrywę i obróć dźwignię do góry. Uważaj, głowica może być gorąca. | obudowa wraca na miejsce, pokrywa w górę, dźwignia obraca się do góry, głowica się unosi, „dźwignia w górę”, żółte „uwaga, gorąca” |
| 0:20 | Etykieta owinęła się na wałku? Odwiń ją powoli palcami. Żadnych noży ani śrubokrętów. | od przodu: etykieta owinięta na wałku; wałek oddaje ją trzema powolnymi pociągnięciami, odwinięty pasek wyjeżdża z kadru, reszta etykiet cofa się na rolkę; „palcami, bez noży” |
| 0:26 | Potem zetrzyj klej patyczkiem z alkoholem izopropylowym. Obracaj przy tym wałek ręką. | patyczek jedzie po wałku od lewej do prawej i ściera ślady kleju, wałek się obraca, zielona strzałka pokazuje kierunek; „alkohol izopropylowy”, „obracaj wałek ręką” |
| 0:31,5 | Załóż etykiety od nowa: z rolki pod napinaczem, przez czujnik i pod głowicą. Obróć dźwignię w dół i naciśnij FEED. | ta sama jazda co na początku, tym razem za początkiem etykiet: z rolki, pod napinaczem, przez czujnik, pod głowicą i na wałek, podpisy przy częściach; potem dźwignia w dół i głowica zamknięta, ramka wokół FEED, etykiety wychodzą |
| 0:39,5 | Etykieta wychodzi równo? Gotowe. | etykiety wychodzą równo, „wychodzi równo”; zielone zalanie i słowo GOTOWE |
| 0:42 | Wałek w ogóle się nie kręci? To silnik, koła zębate albo elektronika. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | wałek z boku jak w scenie 3, ale strzałki stoją i przekreśla je czerwony krzyżyk, „wałek stoi”; obok schemat: silnik, koła zębate, elektronika; plansza końcowa |

## Fakty

- Paper Jam: etykiety źle założone, przyklejone na drodze albo owinięte na wałku; trzeba je ostrożnie zdjąć i w razie potrzeby wyczyścić wałek (Alerts and Error Messages),
- czyszczenie wałka: patyczek z 99,7% alkoholem izopropylowym, wałek obracany ręką, potem trzeba odczekać, aż alkohol odparuje,
- droga etykiet: wieszak, pod napinaczem, przez czujnik etykiet, pod głowicą; potem dźwignia w dół, aż zablokuje głowicę,
- ostrzeżenie o gorącej głowicy: rozdział o zakładaniu etykiet,
- FEED wysuwa jedną pustą etykietę; gotowa drukarka świeci STATUS na zielono,
- tekst alertu na ekranie („Media jammed. Check the media.”) i czerwony STATUS przyjęte tak jak w filmach ZT231 i ZT411: instrukcja ZT610/ZT620 opisuje przyczyny i naprawę, ale dokładne brzmienie alertu na ekranie tych modeli jest do potwierdzenia,
- wałek, który w ogóle się nie kręci: naprawa serwisowa. Schemat silnik, koła zębate, elektronika jest uproszczony i podpisany „schemat”, nie pokazuje prawdziwych części ZT620,
- lektor mówi „przycisk wysuwu”, na ekranie podpis FEED, bo tak opisany jest przycisk.

## Tytuł i tagi

`tytul.txt`, `opis-youtube.txt` – przygotowuje koordynator. Napisy: `napisy-pl.srt`.
