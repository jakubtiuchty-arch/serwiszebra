# Zebra ZT610 „Head Identification Failed”: drukarka nie rozpoznaje głowicy

**Zlecenie:** seria „jedna usterka = jeden film” na ZT610 i ZT620.
**Dlaczego ta usterka:** komunikat pojawia się po założeniu nieoryginalnej głowicy albo gdy szwankuje głowica lub jej kabel. Widz ma odróżnić te przypadki, zanim zamówi część.
**Format:** 53,5 s, 1920×1080, 60 kl./s, kompozycja `zt610-nie-rozpoznaje-glowicy` (`wideo/src/zt610/Rozpoznanie.tsx`, eksport `Zt610NieRozpoznajeGlowicy`, wspólna choreografia dla obu modeli; zestaw `wideo/src/zt610/Zestaw.tsx`, model `wideo/src/zt610/model.ts`). Punkt wyjścia: film ZT411 (`wideo/src/zt411/Rozpoznanie.tsx`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-podglad.sh zt610/Rozpoznanie <katalog>`, potem `zt231-render.sh <paczka> <katalog gotowych> zt610-nie-rozpoznaje-glowicy zebra-zt610-nie-rozpoznaje-glowicy` (albo całość: `zt-final.sh <katalog> <gotowe> zt610/Rozpoznanie`). Lista filmów serii: `ZT_KAT=zt610 node scripts/zt-seria.mjs`.
**Źródła:** docs.zebra.com, „ZT610/ZT620 Industrial Printer with Color Touch Display User Guide”: Alerts and Error Messages (Head Identification Failed, Head Under Temp, Head Thermistor Fault), Indicator Lights, dane techniczne (rozdzielczości głowic).

## Pomysł na ruch

- motyw: okazanie. Głowica wyjeżdża z drukarki, staje w pustej przestrzeni i obraca się, a pionowa linia odczytu przesuwa się po niej,
- nieznana głowica jest za linią ciemną sylwetką, znana zachowuje swój materiał; ta sama linia dzieli kadr, gdy trzeba coś porównać,
- głowica wyjeżdża i wraca do drukarki ruchem, obudowa rozjeżdża się i składa wokół niej,
- ok. 10,4 s: czerwień wychodzi od środkowej diody; ok. 12,7 s: wyłączenie ją zabiera, zaczyna się prawie cisza i licznik,
- 22,5 s: trzy wiersze (203, 300 i 600 dpi) schematu, każdy wjeżdża na swoją liczbę w tekście lektora,
- 28,5 s: wtyk kabla wystaje, drży i wskakuje na miejsce; od miejsca uszkodzenia kabla kadr robi się żółty,
- 37,0 s: napięte miganie diody STATUS; poza nią nic nie mruga,
- długi tytuł komunikatu jest złożony w trzech wierszach, żeby dało się go przeczytać na ekranie drukarki.

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00,0 | Czy twoja Zebra ZT610 pokazuje komunikat „Head Identification Failed”? | drukarka rozpada się na części, zostaje głowica; pionowa linia odczytu zamienia ją w ciemną sylwetkę; obok ekran „Head Identification Failed” (tytuł w trzech wierszach); czerwony kadr, wielkie słowo NIEZNANA |
| 0:05,5 | Drukarka nie rozpoznaje głowicy. Diody STATUS, PAUSE i DATA świecą na czerwono. | sylwetka i znak zapytania, linia jeździ tam i z powrotem („nieznana głowica”); głowica wraca do drukarki, zbliżenie panelu: STATUS, PAUSE i DATA wskazane i podpisane po kolei; czerwień zalewa kadr: „świecą na czerwono” |
| 0:12,0 | Wyłącz drukarkę, poczekaj pół minuty i włącz ją jeszcze raz. | tył: przełącznik na kółko i od niego czerwień znika; licznik od 30 do 0 s, „pół minuty bez prądu”, prawie cisza; przełącznik na kreskę, diody i ekran startowy |
| 0:16,0 | Komunikat wraca? Sprawdź, czy ktoś ostatnio wymieniał głowicę. Potrzebna jest oryginalna głowica Zebry. | komunikat wraca na czerwono; „wymieniona?”: nieznana głowica odjeżdża, wjeżdża prawdziwa, linia przechodzi i nic nie ciemnieje: „oryginalna głowica Zebry” |
| 0:22,5 | Są trzy wersje: 203, 300 i 600 dpi. Weź taką samą, jaka była. | spojrzenie na pasek grzejny i schemat jednego milimetra: trzy wiersze (203, 300 i 600 dpi); potem dwie głowice po obu stronach linii: „była: 203 dpi” i „nowa: 203 dpi”, „taka sama jak była” |
| 0:28,5 | Głowica jest oryginalna? Winny bywa też jej kabel. Luźny albo uszkodzony daje błędy: „Head Under Temp” albo „Head Thermistor Fault”. | głowica ze ścianką i kablem: „oryginalna”, „kabel głowicy”, „luźny wtyk” (wskakuje na miejsce), „uszkodzony kabel”; żółty kadr: „Head Under Temp”, linia dzieli go na pół i dochodzi „Head Thermistor Fault” |
| 0:37,0 | Nie ma komunikatu, ale STATUS miga na czerwono? Drukarka nie może odczytać, jaka to głowica. | zwykły ekran główny („brak komunikatu”), a STATUS miga na czerwono; od diody czerwony kadr, sylwetka ze znakiem zapytania: „jaka to głowica?” |
| 0:42,5 | Głowicę i kabel wymienisz w serwisie. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | głowica i kabel podpisane, „wymiana w serwisie”; plansza końcowa z adresem |

## Fakty

- Head Identification Failed: STATUS, PAUSE i DATA stale świecą na czerwono; głowica jest nieoryginalna albo ma usterkę; wyłącz i włącz drukarkę, a gdy komunikat wraca, wymiana głowicy,
- pół minuty przerwy to zalecenie z tekstu lektora; instrukcja mówi tylko o wyłączeniu i włączeniu,
- rozdzielczości: ZT610 203, 300 i 600 dpi, ZT620 203 i 300 dpi; 203 dpi = 8 punktów na milimetr, 300 dpi = 12, 600 dpi = 24,
- luźny albo uszkodzony kabel danych głowicy: Head Under Temp albo Head Thermistor Fault,
- brak komunikatu, a STATUS miga na czerwono: drukarka nie może odczytać rozdzielczości głowicy,
- ekran Head Thermistor Fault pokazuje sam tytuł i jest żółty, tak jak w filmie `zt610-head-under-temp`: pozostałych wierszy i koloru nie mamy potwierdzonych,
- na prawdziwym ekranie tytuł komunikatu może być złożony inaczej niż w trzech wierszach,
- „203 dpi” w porównaniu starej i nowej głowicy to przykład.

## Tytuł i tagi

`tytul.txt`, `opis-youtube.txt`. Napisy: `napisy-pl.srt`.
