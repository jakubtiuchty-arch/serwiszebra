# Head Identification Failed: Zebra ZT231 nie rozpoznaje głowicy

**Zlecenie:** Jakub, 19.12.2026 – seria „jedna usterka = jeden film” dla ZT231 i ZT111.
**Dlaczego ta usterka:** po wymianie głowicy drukarka potrafi jej nie przyjąć; przyczyną bywa nieoryginalna głowica, zła wersja albo kabel.
**Format:** 49,5 s, 1920×1080, 60 kl./s, kompozycja `zt231-nie-rozpoznaje-glowicy` (`wideo/src/zt231/Rozpoznanie.tsx`, zestaw `Zestaw.tsx`).
**Lektor:** ElevenLabs „Piotr”, eleven_v4, 1,25× (angielskie komunikaty z ekranu 1,0×, `lektor-nazwy.py`), −14 LUFS. Muzyka: ElevenLabs Music „glowica”, 120 BPM, cięcia w `muzyka.json`, montaż w `wideo/scripts/zt-dzwiek.py`. Efekty: `../zt-efekty/`, `../zt231-*/efekty/`, `../zt111-dioda/efekty/`, `../opaski-efekty/`.
**Podgląd:** `wideo/scripts/zt-podglad.sh Rozpoznanie <katalog>`, potem `zt231-arkusz.sh` i `zt-kadry.mjs`.
**Źródła:** [ZT231 User Guide](https://docs.zebra.com/us/en/printers/industrial/zt231-industrial-printer-user-guide.html) (Zebra) – według listy sprawdzonych faktów z briefu serii.

## Pomysł na ruch (ten sam styl, własny motyw)

Motyw: okazanie. Głowica wyjeżdża z drukarki, staje w pustej przestrzeni i obraca się, a pionowa linia odczytu przesuwa się po niej.

- drukarka rozpada się na części i zostaje sama głowica; tam, gdzie przeszła linia odczytu, głowica jest ciemną sylwetką,
- obok staje ekran z alertem; czerwień i wielkie NIEZNANA,
- sylwetka obok znaku zapytania, linia jeździ po niej tam i z powrotem,
- głowica wraca do drukarki, kamera okrąża ją do przełącznika z tyłu; 30 sekund bez prądu odlicza wielka cyfra, muzyka milczy do włączenia,
- komunikat wraca, nieznana głowica odjeżdża; potem wjeżdża oryginalna głowica, linia przechodzi po niej i nic nie ciemnieje,
- kamera zagląda pod głowicę, na pasek grzejny; milimetr paska na schemacie: linia liczy 8 i 12 punktów,
- linia dzieli kadr na pół: stara i nowa głowica obok siebie, ta sama wersja,
- kabel głowicy: luźny wtyk drga, wskakuje na miejsce, potem znak na uszkodzonym kablu; linia dzieli kadr na żółty „Head Under Temp” i czerwony „Head Thermistor Fault”,
- ekran bez komunikatu, a STATUS miga na czerwono; jeszcze raz sylwetka i znak zapytania,
- głowica z kablem zostaje sama i znika w planszy serwisu.

Głowica, kabel i gniazdo są takie jak w modelu. Punkty paska grzejnego to schemat 2D z podpisem „schemat”.

## Sceny

| Czas | Lektor |
|---|---|
| 0:00 | Czy twoja Zebra ZT231 pokazuje komunikat „Head Identification Failed”? |
| 0:05 | Drukarka nie rozpoznaje głowicy. Uważa, że to nie jest część Zebry. |
| 0:10 | Wyłącz drukarkę, poczekaj pół minuty i włącz ją jeszcze raz. |
| 0:13 | Komunikat wraca? Sprawdź, czy ktoś ostatnio wymieniał głowicę. Potrzebna jest oryginalna głowica Zebry. |
| 0:19 | Są dwie wersje: 203 i 300 dpi. Weź taką samą, jaka była. |
| 0:24 | Głowica jest oryginalna? Winny bywa też jej kabel. Luźny albo uszkodzony daje błędy: „Head Under Temp” albo „Head Thermistor Fault”. |
| 0:33 | Nie ma komunikatu, ale STATUS miga na czerwono? Drukarka nie może odczytać, jaka to głowica. |
| 0:38 | Głowicę i kabel wymienisz w serwisie. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. |

## Fakty

- alerty: „Head Identification Failed”, „Head Under Temp” (żółty), „Head Thermistor Fault” (czerwony),
- głowica nieoryginalna = STATUS, PAUSE i DATA czerwone; nie można odczytać rozdzielczości = STATUS miga na czerwono,
- po włączeniu STATUS zielony, pozostałe diody przez 2 s żółte,
- 203 dpi = 8 punktów na mm, 300 dpi = 12 punktów na mm; pasek grzejny jest brązowy, na spodzie głowicy.

## Tytuł

Head Identification Failed: Zebra ZT231 nie rozpoznaje głowicy

**Tagi:** head identification failed, zebra zt231 head identification failed, zebra zt231 nie rozpoznaje głowicy, zebra zt231 głowica 203 dpi, zebra zt231 głowica 300 dpi, head under temp, head thermistor fault, zebra zt231 wymiana głowicy, oryginalna głowica zebra

**YouTube:** opublikowany 20.12.2026: https://youtu.be/-oMxm2Msak4, miniatura: `miniatura.jpg` (zbliżenie głowicy drukującej). Tytuł i tagi: `tytul.txt`, opis: `opis-youtube.txt`, napisy: `napisy-pl.srt`.
