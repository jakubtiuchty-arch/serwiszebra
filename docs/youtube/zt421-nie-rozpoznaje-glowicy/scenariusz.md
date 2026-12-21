# Zebra ZT421 „Head Identification Failed”: drukarka nie rozpoznaje głowicy

**Zlecenie:** Jakub, 20.12.2026 – seria „jedna usterka = jeden film” na ZT411 i ZT421 (port filmu `zt231-nie-rozpoznaje-glowicy`).
**Dlaczego ta usterka:** po wymianie głowicy (albo po poluzowaniu jej kabla) drukarka staje z czerwonym komunikatem i nie drukuje; najczęściej głowica jest nieoryginalna albo ma inną rozdzielczość niż poprzednia.
**Format:** 51 s, 1920×1080, 60 kl./s, kompozycja `zt421-nie-rozpoznaje-glowicy` (`wideo/src/zt411/Rozpoznanie.tsx`, eksport `Zt421NieRozpoznajeGlowicy`, wspólny zestaw `wideo/src/zt411/Zestaw.tsx`, model `wideo/src/zt411/model.ts` w wersji `'ZT421'` z częściami serii). Ta sama choreografia co ZT411 (`zt411-nie-rozpoznaje-glowicy`); ZT421 jest szersza (ogólne ujęcia odsunięte o 12 %, ujęcia samej głowicy o 38 %), a w scenie o wersjach są dwa wiersze schematu (203 i 300 dpi), bo tyle mówi lektor.
**Lektor:** `lektor.mp3` (gotowy). Muzyka: utwór `glowica`, cięcia w `muzyka.json`: od 0 utwór od początku, w czasie odliczania pół minuty (11,8–13,1 s) muzyka milknie; od 0:34,5 (STATUS miga na czerwono) ostatni odcinek utworu od 44 s do naturalnego końca. Montaż `wideo/scripts/zt-dzwiek.py <katalog utworów> zt421-nie-rozpoznaje-glowicy`.
**Render:** `wideo/scripts/zt-podglad.sh zt411/Rozpoznanie <katalog>`, potem `zt231-render.sh <paczka> <katalog gotowych> zt421-nie-rozpoznaje-glowicy zebra-zt421-nie-rozpoznaje-glowicy` (albo całość: `zt-final.sh <katalog> <gotowe> zt411/Rozpoznanie`); podgląd: `SERWIS=<paczka> FILM=zt421-nie-rozpoznaje-glowicy ./scripts/zt231-arkusz.sh <arkusz.jpg> 30`.
**Źródła:** ZT411/ZT421 User Guide (Zebra): Alerts and Error Messages (Head Identification Failed, Head Under Temp, Head Thermistor Fault), Indicator Lights, ZPL – Print Width.

## Pomysł na ruch (jak w ZT231)

- motyw: okazanie. Obudowa odlatuje, mechanizm zjeżdża w dół, a sama głowica wyjeżdża z drukarki i staje w pustej przestrzeni; obraca się, a przez kadr przechodzi pionowa linia odczytu,
- głowica, której drukarka nie rozpoznaje, jest za linią ciemną sylwetką; oryginalna zachowuje swój materiał, gdy linia ją mija,
- komunikat: ekran wjeżdża obok głowicy, kadr zalewa czerwień od ekranu, nad głowicą „NIEZNANA”; potem sylwetka, znak zapytania i linia odczytu jeżdżąca tam i z powrotem, podpis „to nie jest część Zebry”,
- wyłączenie: głowica wraca do środka, drukarka się składa, kamera jedzie do przełącznika z tyłu; licznik 30 s, włączenie, diody i ekran po starcie,
- komunikat wraca: czerwony ekran z bliska, sylwetka jeszcze raz pod linią („wymieniona?”) odjeżdża, z drugiej strony wjeżdża oryginalna głowica, linia przechodzi i nic nie ciemnieje – podpis „oryginalna głowica Zebry”,
- wersje: głowica obraca się spodem do kamery, kamera wjeżdża w pasek grzejny i przechodzi w schemat 2D jednego milimetra paska grzejnego w dwóch wierszach: 203 dpi = 8 punktów, 300 dpi = 12 punktów; linia odczytu zapala punkty na słowa „dwieście trzy” i „trzysta”; potem ta sama linia dzieli kadr na dwie głowice „była” i „nowa”,
- kabel: zostaje sama głowica, ścianka i kabel między nimi (wtyk na wierzchu głowicy); wtyk się luzuje i wskakuje na miejsce, uszkodzony kabel dostaje czerwony krzyżyk; dwa komunikaty od kabla rozdziela linia odczytu na żółtą i czerwoną połowę,
- STATUS miga na czerwono bez komunikatu: zbliżenie na diodę, potem sylwetka i znak zapytania na czerwonym tle,
- koniec: sama głowica z kablem (kabel się unosi) – „wymiana w serwisie” – i plansza końcowa.

## Sceny

| Czas | Lektor |
|---|---|
| 0:00 | Czy twoja Zebra ZT421 pokazuje komunikat „Head Identification Failed”? |
| 0:06 | Drukarka nie rozpoznaje głowicy. Uważa, że to nie jest część Zebry. |
| 0:10,5 | Wyłącz drukarkę, poczekaj pół minuty i włącz ją jeszcze raz. |
| 0:14,5 | Komunikat wraca? Sprawdź, czy ktoś ostatnio wymieniał głowicę. Potrzebna jest oryginalna głowica Zebry. |
| 0:20,5 | Są dwie wersje: 203 i 300 dpi. Weź taką samą, jaka była. |
| 0:26 | Głowica jest oryginalna? Winny bywa też jej kabel. Luźny albo uszkodzony daje błędy: „Head Under Temp” albo „Head Thermistor Fault”. |
| 0:34,5 | Nie ma komunikatu, ale STATUS miga na czerwono? Drukarka nie może odczytać, jaka to głowica. |
| 0:40 | Głowicę i kabel wymienisz w serwisie. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. |

## Fakty

- alert „Head Identification Failed” (czerwony): „The printhead was replaced with one that is not a genuine Zebra printhead. Install a genuine Zebra printhead.” oraz „There is an issue with the printhead. Turn the printer off and then back on to see if the error repeats. If it does, replace the printhead.”; tekst na ekranie jak w filmie ZT231 (instrukcja ZT411 pokazuje ten ekran tylko jako obrazek),
- diody przy nieoryginalnej głowicy: STATUS, PAUSE i DATA świecą na czerwono; STATUS miga na czerwono, gdy „The printer is unable to read the dpi setting of the printhead”,
- wersje głowicy: ZT421: 203 i 300 dpi (szerokość druku w punktach: „ZT421 203 dpi = 0002 to 1344”, „ZT421 300 dpi = 0002 to 1984”); punkty na milimetr na schemacie to przeliczenie dpi (203 dpi ≈ 8 punktów/mm, 300 dpi ≈ 12, 600 dpi ≈ 24),
- kabel: „An improperly connected printhead data or power cable can cause these error messages”, „The printhead data cable is not properly connected. Hook up the printhead properly.”, „The printhead has a faulty thermistor. Replace the printhead.” – komunikaty Head Under Temp (żółty) i Head Thermistor Fault (czerwony); na ekranie Head Under Temp jest tylko „Printhead is too cold.”, bo instrukcja przy tym komunikacie każe drukować dalej,
- wtyk kabla głowicy na jej wierzchu i przebieg kabla do ścianki są uproszczeniem modelu (instrukcja użytkownika nie pokazuje tego miejsca).

## Tytuł i tagi

`tytul.txt`. Opis: `opis-youtube.txt`. Napisy: `napisy-pl.srt`.
