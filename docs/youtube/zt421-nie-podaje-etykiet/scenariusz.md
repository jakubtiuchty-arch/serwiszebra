# Zebra ZT421 nie podaje etykiet albo pokazuje „Paper Jam”

**Zlecenie:** Jakub, 20.12.2026 – seria „jedna usterka = jeden film” na ZT411 i ZT421 (port filmu `zt231-nie-podaje-etykiet`).
**Dlaczego ta usterka:** etykieta odkleja się od podkładu i owija na wałku dociskowym; wałek dalej się kręci, a pas etykiet stoi. Klient widzi „Paper Jam” albo po prostu brak wydruku.
**Format:** 54 s, 1920×1080, 60 kl./s, kompozycja `zt421-nie-podaje-etykiet` (`wideo/src/zt411/Zaciecie.tsx`, eksport `Zt421NiePodajeEtykiet`, wspólny zestaw `wideo/src/zt411/Zestaw.tsx`, model `wideo/src/zt411/model.ts` w wersji `'ZT421'`). Ta sama choreografia co ZT411 (`zt411-nie-podaje-etykiet`); ZT421 jest szersza o 6,7 cm (etykiety 10,6 cm), kadry ogólne odsunięte o 12%.
**Lektor:** `lektor.mp3` (gotowy). Muzyka: utwór `tasmociag` (120 BPM), cięcia w `muzyka.json` (`[[0.0, 0], [6.0, 14], [11.0, 20], [15.0, 24], [19.5, 28], [25.5, 34], [30.5, 30], [38.0, 38], [41.0, 46]]`, cisza [[2.43, 5.12]]), montaż `wideo/scripts/zt-dzwiek.py <katalog utworów> zt421-nie-podaje-etykiet`. Cisza utworu (12–14 s źródła i dodatkowa cisza od zacięcia do wejścia słowa PAPER JAM) wypada w chwili, gdy pas staje; druga cisza utworu (47–50 s) pod „wałek w ogóle się nie kręci” i schematem napędu. Efekty: `../zt231-*/efekty/`, `../zt-efekty/`, `../opaski-efekty/`.
**Render:** `wideo/scripts/zt-podglad.sh zt411/Zaciecie <katalog>`, potem `zt231-render.sh <paczka> <katalog gotowych> zt421-nie-podaje-etykiet zebra-zt421-nie-podaje-etykiet` (albo całość: `zt-final.sh <katalog> <gotowe> zt411/Zaciecie`); podgląd: `SERWIS=<paczka> FILM=zt421-nie-podaje-etykiet ./scripts/zt231-arkusz.sh <arkusz.jpg> 30`.
**Źródła:** ZT411/ZT421 User Guide (Zebra): Alerts and Error Messages (media wrapped around the platen roller), Cleaning the Printhead and Platen Roller, Loading Media.

## Pomysł na ruch: taśmociąg

- film zaczyna się jazdą kamery tuż nad pasem etykiet, od rolki w stronę czujnika i głowicy (przekrój bez napinacza, żeby było widać pas),
- zacięcie zatrzymuje naraz pas, kamerę i muzykę: pas staje w harmonijkę, kamera odskakuje i patrzy na fałdy z góry, krąg z harmonijki otwiera ekran „Paper Jam”, czerwień rozlewa się z ekranu i dopiero wtedy wchodzi słowo PAPER JAM,
- FEED: jedna pusta etykieta wysuwa się z wylotu – tak ma być,
- sceny 3–8 to jedna droga kamery bez widocznych cięć: bok wałka (strzałki obiegają czoło wałka, pas i harmonijka stoją), obudowa wraca na miejsce, pokrywa i głowica w górę, z przodu etykieta owinięta na wałku, trzy pociągnięcia palcami, pas cofa się na rolkę, patyczek ściera klej, potem ta sama jazda pasa co na początku – tym razem przez czujnik, pod głowicą i na wałek, aż do wylotu,
- zielony rozlewa się z diody STATUS i wchodzi GOTOWE,
- na koniec ten sam bok wałka co w scenie 3, ale strzałka nie potrafi ruszyć (przekreślona), obok schemat napędu: elektronika → silnik → koła zębate,
- części nie znikają w kadrze: rama po stronie drzwi i napinacz chowają się tylko wtedy, gdy zasłania je obudowa albo głowica (przekrój w scenach 1, 3 i 7).

## Sceny

| Czas | Lektor |
|---|---|
| 0:00 | Czy twoja Zebra ZT421 nie podaje etykiet albo pokazuje komunikat „Paper Jam”? |
| 0:06 | Naciśnij FEED. Drukarka powinna wysunąć jedną pustą etykietę. |
| 0:11 | Wałek się kręci, a etykieta stoi? Coś blokuje jej drogę. |
| 0:15 | Otwórz pokrywę i podnieś głowicę. Uważaj, może być gorąca. |
| 0:19,5 | Etykieta owinęła się na wałku? Odwiń ją powoli palcami. Żadnych noży ani śrubokrętów. |
| 0:25,5 | Potem zetrzyj klej patyczkiem z alkoholem izopropylowym. Obracaj przy tym wałek ręką. |
| 0:30,5 | Załóż etykiety od nowa: z rolki przez czujnik, pod głowicą i na wałek. Zamknij głowicę i naciśnij FEED. |
| 0:38 | Etykieta wychodzi równo? Gotowe. |
| 0:41 | Wałek w ogóle się nie kręci? To silnik, koła zębate albo elektronika. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. |

## Fakty

- alert „Paper Jam – Media jammed. Check the media.” (czerwony) – tekst jak w ZT231 (instrukcja ZT411 pokazuje alerty tylko jako obrazki); diody: STATUS czerwony,
- instrukcja ZT411/ZT421 (Alerts and Error Messages): przy etykiecie owiniętej na wałku – otwórz głowicę, ostrożnie zdejmij etykiety, „do not cut against or scrape the surface of the roller”; potem w razie potrzeby wyczyść wałek z kleju,
- czyszczenie wałka (standardowy, biały): patyczek lub ściereczka z alkoholem izopropylowym 99,7%, wałek obracany ręką; na wałku linerless rozpuszczalników nie używać,
- zakładanie etykiet: z rolki pod napinaczem, przez czujnik, pod głowicą, nad wałkiem do wylotu; potem zamknięcie głowicy i FEED (jedna pusta etykieta),
- wałek, który w ogóle się nie kręci (silnik, przekładnia, elektronika) to naprawa serwisowa – w filmie tylko prosty schemat, bez wymyślonych części,
- lektor mówi „przycisk wysuwu”, na ekranie podpis FEED (tak jest opisany przycisk na panelu).

## Tytuł i tagi

`tytul.txt`. Opis: `opis-youtube.txt`. Napisy: `napisy-pl.srt`.
