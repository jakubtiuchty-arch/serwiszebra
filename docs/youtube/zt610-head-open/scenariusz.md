# Zebra ZT610 „Head Open”, chociaż głowica jest zamknięta

**Zlecenie:** seria „jedna usterka = jeden film” na ZT610 i ZT620.
**Dlaczego ta usterka:** głowica wygląda na zamkniętą, ale dźwignia nie doszła do końca albo coś leży pod głowicą; gdy to nie pomaga, nie działa czujnik zamknięcia głowicy.
**Format:** 45,0 s, 1920×1080, 60 kl./s, kompozycja `zt610-head-open` (`wideo/src/zt610/Otwarta.tsx`, eksport `Zt610HeadOpen`, wspólna choreografia dla obu modeli; zestaw `wideo/src/zt610/Zestaw.tsx`, model `wideo/src/zt610/model.ts`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, `muzyka.json` (utwór „zatrzask”): równy ton, 26,5 s = zielony kadr. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-podglad.sh zt610/Otwarta <katalog>`, potem `zt231-render.sh <paczka> <katalog gotowych> zt610-head-open zebra-zt610-head-open` (albo całość: `zt-final.sh <katalog> <gotowe> zt610/Otwarta`). Lista filmów serii: `ZT_KAT=zt610 node scripts/zt-seria.mjs`.
**Źródła:** docs.zebra.com, „ZT610/ZT620 Industrial Printer with Color Touch Display User Guide”: Alerts and Error Messages (Head Open), Indicator Lights, zakładanie etykiet i taśmy (dźwignia głowicy).

## Pomysł na ruch

- motyw: szczelina i łuk. Głowica obraca się na osi z tyłu, więc widziana z prawej otwiera się jak szczęka, a szczelina ma kształt klina,
- tak samo pęka kadr: na zawiasie przy prawym brzegu; połowy obrazu rozchodzą się z lewej i przez ten klin wchodzi każdy kolor i każda następna scena,
- łuk dźwigni rysuje się na wierzchu i pokazuje, ile drogi zostało; czerwony klin znika dopiero, gdy dźwignia dojdzie do samego końca,
- dźwignia z żółtym paskiem siedzi na bocznej płycie głowicy, więc jej oś unosi się razem z głowicą i łuk idzie za nią,
- ok. 24,6 s: zatrzask wstrząsa kadrem, łuk zielenieje, ZABLOKOWANA; 26,5 s: zielony kadr z diody STATUS,
- błąd wraca: kadr znowu pęka i nie domyka się, chociaż głowica jest zamknięta: to czujnik, więc serwis,
- części nie mrugają: płyta podstawy znika tylko pod pełnym przejściem kadru albo za zamkniętymi drzwiami.

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00,0 | Czy twoja Zebra ZT610 pokazuje komunikat „Head Open”, chociaż głowica jest zamknięta? | widok z prawej: czerwony klin między głowicą a wałkiem, dźwignia po łuku w dół z zatrzaskiem, drzwi opadają; alarm pęka i zalewa kadr na czerwono, wielkie słowo HEAD OPEN; kadr otwiera się na oścież: „dźwignia w dole”, „głowica zamknięta” |
| 0:06,0 | Ten komunikat znaczy: głowica jest otwarta. STATUS świeci na czerwono, PAUSE na żółto. | ekran dotykowy na cały kadr: „Head Open. Printhead is open. Close the printhead.”, kadr nie domyka się; przekrój z prawej: dźwignia i głowica idą w górę, czerwony klin rośnie, „głowica otwarta”; panel: STATUS czerwony, PAUSE żółty |
| 0:12,0 | Podnieś pokrywę i obróć dźwignię do góry. Uważaj, głowica może być gorąca. | pokrywa w górę, dźwignia jedzie po żółtym łuku do góry („dźwignia do góry”); żółty kadr, „głowica może być gorąca” |
| 0:17,0 | Sprawdź, czy nic pod nią nie leży. Wyjmij pogięte etykiety i wygładź taśmę. | „sprawdź pod głowicą”, podpis „pogięta etykieta”; etykieta wyjeżdża do przodu, zmarszczki na taśmie znikają od góry w dół, „taśma bez zmarszczek” |
| 0:22,0 | Teraz obróć dźwignię w dół, do samego końca. Ma zablokować głowicę. | dźwignia w dół po łuku: prawie do końca, klin jeszcze jest; „do samego końca”, zatrzask, łuk zielenieje, wielkie słowo ZABLOKOWANA |
| 0:26,5 | Komunikat zniknął? Naciśnij PAUSE i drukuj dalej. | zielony kadr z diody STATUS, zwykły ekran Home, „komunikat zniknął”, przycisk PAUSE wciśnięty, żółta dioda gaśnie, druk, wielkie słowo DRUKUJE |
| 0:30,0 | Komunikat nie znika? Nie działa czujnik zamknięcia głowicy. | Head Open wraca na czerwono, kadr pęka; dźwignia w dole, „głowica zamknięta”, obok schemat: sygnał czujnika nie dochodzi do ekranu, „czujnik zamknięcia głowicy” |
| 0:34,0 | Czujnik wymienisz w serwisie. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | drukarka rozłożona na części składa się, „czujnik wymienia serwis”; plansza końcowa |

## Fakty

- Head Open: STATUS świeci na czerwono, PAUSE na żółto; ekran „Printhead is open. Close the printhead.”,
- głowicę trzeba zamknąć do końca: dźwignia w dół, aż zablokuje; jeśli komunikat zostaje, przyczyną jest czujnik głowicy i potrzebny jest serwis,
- po zamknięciu głowicy PAUSE dalej świeci na żółto, bo drukarka jest zatrzymana; druk rusza po naciśnięciu PAUSE,
- głowica może być gorąca,
- instrukcja nie rysuje czujnika zamknięcia głowicy, dlatego w filmie jest tylko schemat podpisany „schemat”, bez wskazywania miejsca w drukarce.

## Tytuł i tagi

`tytul.txt`, `opis-youtube.txt`. Napisy: `napisy-pl.srt`.
