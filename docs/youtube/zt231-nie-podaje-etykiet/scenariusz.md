# Paper Jam w Zebrze ZT231: etykieta owinęła się na wałku

**Zlecenie:** Jakub, 19.12.2026 – seria „jedna usterka = jeden film” dla ZT231 i ZT111.
**Dlaczego ta usterka:** zacięta etykieta zatrzymuje wydruk, a zwykle wystarczy odwinąć ją z wałka i wyczyścić klej.
**Format:** 53,5 s, 1920×1080, 60 kl./s, kompozycja `zt231-nie-podaje-etykiet` (`wideo/src/zt231/Zaciecie.tsx`, zestaw `Zestaw.tsx`).
**Lektor:** ElevenLabs „Piotr”, eleven_v4, 1,25× (angielskie komunikaty z ekranu 1,0×, `lektor-nazwy.py`), −14 LUFS. Muzyka: ElevenLabs Music „paperjam”, 120 BPM, cięcia w `muzyka.json`, montaż w `wideo/scripts/zt-dzwiek.py`. Efekty: `../zt-efekty/`, `../zt231-*/efekty/`, `../zt111-dioda/efekty/`, `../opaski-efekty/`.
**Podgląd:** `wideo/scripts/zt-podglad.sh Zaciecie <katalog>`, potem `zt231-arkusz.sh` i `zt-kadry.mjs`.
**Źródła:** [ZT231 User Guide](https://docs.zebra.com/us/en/printers/industrial/zt231-industrial-printer-user-guide.html) (Zebra) – według listy sprawdzonych faktów z briefu serii.

## Pomysł na ruch (ten sam styl, własny motyw)

Motyw: taśmociąg. Kamera jedzie na pasie etykiet, a zacięcie zatrzymuje wszystko naraz.

- otwarcie tuż nad pasem, pod głowicą: etykiety z kodami suną pod kamerą,
- na „nie podaje” pas, kamera i muzyka stają w jednej chwili, a etykieta marszczy się w harmonijkę przed wałkiem,
- przez szparę przy wałku kamera wychodzi na zewnątrz; na ekranie „Paper Jam”, czerwień zalewa kadr z ekranu; wielkie PAPER JAM,
- pas rusza na próbę: FEED wysuwa jedną pustą etykietę i tak ma być,
- przekrój z boku, bez bocznej ramy: wałek się kręci, etykieta stoi, harmonijka pokazuje miejsce zacięcia,
- to samo ujęcie bez cięcia: obudowa wraca na miejsce, pokrywa i głowica idą w górę, etykieta schodzi z wałka trzema pociągnięciami, pas cofa się na rolkę, patyczek zbiera klej,
- nowa rolka i druga jazda: kamera pilnuje czoła pasa, które mija po kolei czujnik, głowicę i wałek, aż głowica się zamknie,
- FEED: pas znowu jedzie, zieleń wychodzi z diody STATUS; GOTOWE,
- na końcu wałek stoi, a razem z nim pas i strzałka obrotu; schemat pokazuje trzy możliwe przyczyny.

Napęd (silnik, koła zębate, elektronika) to prosty schemat 2D z podpisem „schemat”. W modelu 3D niczego nie dodano.

## Sceny

| Czas | Lektor |
|---|---|
| 0:00 | Czy twoja Zebra ZT231 nie podaje etykiet albo pokazuje komunikat „Paper Jam”? |
| 0:06 | Naciśnij FEED. Drukarka powinna wysunąć jedną pustą etykietę. |
| 0:11 | Wałek się kręci, a etykieta stoi? Coś blokuje jej drogę. |
| 0:15 | Otwórz pokrywę i podnieś głowicę. Uważaj, może być gorąca. |
| 0:19 | Etykieta owinęła się na wałku? Odwiń ją powoli palcami. Żadnych noży ani śrubokrętów. |
| 0:25 | Potem zetrzyj klej patyczkiem z alkoholem izopropylowym. Obracaj przy tym wałek ręką. |
| 0:30 | Załóż etykiety od nowa: z rolki przez czujnik, pod głowicą i na wałek. Zamknij głowicę i naciśnij FEED. |
| 0:37 | Etykieta wychodzi równo? Gotowe. |
| 0:40 | Wałek w ogóle się nie kręci? To silnik, koła zębate albo elektronika. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. |

## Fakty

- alert: „Paper Jam – Media jammed. Check the media.”, czerwony,
- kolejność prowadzenia etykiet: rolka, czujnik, głowica, wałek,
- głowica po druku może być gorąca,
- wałek czyści się alkoholem izopropylowym, obracając go ręką,
- gotowa drukarka = STATUS zielony,
- stan diod przy „Paper Jam” nie jest na liście sprawdzonych faktów; w filmie świeci sam STATUS na czerwono, zgodnie z kolorem alertu (do potwierdzenia).

## Tytuł

Paper Jam w Zebrze ZT231: etykieta owinęła się na wałku

**Tagi:** zebra zt231 paper jam, zebra zt231 nie podaje etykiet, zebra zt231 etykieta owinęła się na wałku, zebra zt231 zacięcie etykiet, zebra zt231 feed, zt231 czyszczenie wałka, paper jam zebra

**YouTube:** opublikowany 20.12.2026: https://youtu.be/CHpF1vZdysk, miniatura: `miniatura.jpg` (zbliżenie etykiety owiniętej na wałku). Tytuł i tagi: `tytul.txt`, opis: `opis-youtube.txt`, napisy: `napisy-pl.srt`.
