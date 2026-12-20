# Zebra ZT111 nie podaje etykiet, chociaż wałek się kręci

**Zlecenie:** Jakub, 19.12.2026 – seria „jedna usterka = jeden film” dla ZT231 i ZT111.
**Dlaczego ta usterka:** wałek się kręci, a etykieta stoi; zwykle wystarczy odwinąć ją z wałka i wyczyścić klej.
**Format:** 51 s, 1920×1080, 60 kl./s, kompozycja `zt111-nie-podaje-etykiet` (`wideo/src/zt231/Zaciecie.tsx`, zestaw `Zestaw.tsx`).
**Lektor:** ElevenLabs „Piotr”, eleven_v4, 1,25×, −14 LUFS. Muzyka: ElevenLabs Music „paperjam”, 120 BPM, cięcia w `muzyka.json`, montaż w `wideo/scripts/zt-dzwiek.py`. Efekty: `../zt-efekty/`, `../zt231-*/efekty/`, `../zt111-dioda/efekty/`, `../opaski-efekty/`.
**Podgląd:** `wideo/scripts/zt-podglad.sh Zaciecie <katalog>`, potem `zt231-arkusz.sh` i `zt-kadry.mjs`.
**Źródła:** [ZT111 User Guide](https://docs.zebra.com/us/en/printers/industrial/zt111-industrial-printer-user-guide.html) (Zebra) – według listy sprawdzonych faktów z briefu serii.

## Pomysł na ruch (ten sam styl, własny motyw)

Motyw: taśmociąg. Kamera jedzie na pasie etykiet, a zacięcie zatrzymuje wszystko naraz.

- otwarcie tuż nad pasem, pod głowicą: etykiety z kodami suną pod kamerą,
- na „nie podaje” pas, kamera i muzyka stają w jednej chwili, a etykieta marszczy się w harmonijkę przed wałkiem,
- przez szparę przy wałku kamera wychodzi na zewnątrz; wielkie STOI,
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
| 0:00 | Czy twoja Zebra ZT111 nie podaje etykiet? |
| 0:03 | Naciśnij FEED. Drukarka powinna wysunąć jedną pustą etykietę. |
| 0:08 | Wałek się kręci, a etykieta stoi? Coś blokuje jej drogę. |
| 0:12 | Otwórz pokrywę i podnieś głowicę. Uważaj, może być gorąca. |
| 0:16 | Etykieta owinęła się na wałku? Odwiń ją powoli palcami. Żadnych noży ani śrubokrętów. |
| 0:22 | Potem zetrzyj klej patyczkiem z alkoholem izopropylowym. Obracaj przy tym wałek ręką. |
| 0:27 | Załóż etykiety od nowa: z rolki przez czujnik, pod głowicą i na wałek. Zamknij głowicę i naciśnij FEED. |
| 0:35 | Etykieta wychodzi równo? Gotowe. |
| 0:37 | Wałek w ogóle się nie kręci? To silnik, koła zębate albo elektronika. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. |

## Fakty

- kolejność prowadzenia etykiet: rolka, czujnik, głowica, wałek,
- głowica po druku może być gorąca,
- wałek czyści się alkoholem izopropylowym, obracając go ręką,
- gotowa drukarka = STATUS zielony; film nie mówi, jak świecą diody przy zacięciu, więc na panelu zostaje STATUS zielony.

## Tytuł

Zebra ZT111 nie podaje etykiet, chociaż wałek się kręci

**Tagi:** zebra zt111 nie podaje etykiet, zebra zt111 etykieta na wałku, zebra zt111 zacięte etykiety, zebra zt111 feed nie działa, zebra zt111 czyszczenie wałka, zebra zt111 wałek, jak założyć etykiety zebra zt111

**YouTube:** opublikowany 20.12.2026: https://youtu.be/w5yKsqpJC0s, miniatura: `miniatura.jpg` (zbliżenie etykiet zgniecionych w harmonijkę). Tytuł i tagi: `tytul.txt`, opis: `opis-youtube.txt`, napisy: `napisy-pl.srt`.
