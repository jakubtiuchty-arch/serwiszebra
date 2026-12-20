# Zebra ZT111: STATUS miga na czerwono. Problem z głowicą

**Zlecenie:** Jakub, 19.12.2026 – seria „jedna usterka = jeden film” dla ZT231 i ZT111.
**Dlaczego ta usterka:** drukarka bez ekranu zgłasza nieznaną głowicę samymi diodami; przyczyną bywa nieoryginalna głowica, zła wersja albo kabel.
**Format:** 40 s, 1920×1080, 60 kl./s, kompozycja `zt111-nie-rozpoznaje-glowicy` (`wideo/src/zt231/Rozpoznanie.tsx`, zestaw `Zestaw.tsx`).
**Lektor:** ElevenLabs „Piotr”, eleven_v4, 1,25×, −14 LUFS. Muzyka: ElevenLabs Music „glowica”, 120 BPM, cięcia w `muzyka.json`, montaż w `wideo/scripts/zt-dzwiek.py`. Efekty: `../zt-efekty/`, `../zt231-*/efekty/`, `../zt111-dioda/efekty/`, `../opaski-efekty/`.
**Podgląd:** `wideo/scripts/zt-podglad.sh Rozpoznanie <katalog>`, potem `zt231-arkusz.sh` i `zt-kadry.mjs`.
**Źródła:** [ZT111 User Guide](https://docs.zebra.com/us/en/printers/industrial/zt111-industrial-printer-user-guide.html) (Zebra) – według listy sprawdzonych faktów z briefu serii.

## Pomysł na ruch (ten sam styl, własny motyw)

Motyw: okazanie. Głowica wyjeżdża z drukarki, staje w pustej przestrzeni i obraca się, a pionowa linia odczytu przesuwa się po niej.

- drukarka rozpada się na części i zostaje sama głowica; tam, gdzie przeszła linia odczytu, głowica jest ciemną sylwetką,
- zbliżenie na panel, STATUS miga na czerwono; czerwień i wielkie NIEZNANA,
- sylwetka obok znaku zapytania, linia jeździ po niej tam i z powrotem,
- głowica wraca do drukarki, kamera okrąża ją do przełącznika z tyłu; 30 sekund bez prądu odlicza wielka cyfra, muzyka milczy do włączenia,
- trzy wielkie koła STATUS, PAUSE i DATA zapalają się na czerwono, pod nimi nieoryginalna głowica; potem wjeżdża oryginalna głowica, linia przechodzi po niej i nic nie ciemnieje,
- kamera zagląda pod głowicę, na pasek grzejny; milimetr paska na schemacie: linia liczy 8 i 12 punktów,
- linia dzieli kadr na pół: stara i nowa głowica obok siebie, ta sama wersja,
- kabel głowicy: luźny wtyk drga, wskakuje na miejsce, potem znak na uszkodzonym kablu,
- głowica z kablem zostaje sama i znika w planszy serwisu.

Głowica, kabel i gniazdo są takie jak w modelu. Punkty paska grzejnego to schemat 2D z podpisem „schemat”.

## Sceny

| Czas | Lektor |
|---|---|
| 0:00 | Czy w twojej drukarce Zebra ZT111 STATUS miga na czerwono? |
| 0:04 | Drukarka nie może odczytać, jaka głowica jest w środku. |
| 0:08 | Wyłącz drukarkę, poczekaj pół minuty i włącz ją jeszcze raz. |
| 0:12 | A może świecą na czerwono trzy diody: STATUS, PAUSE i DATA? Wtedy głowica nie jest oryginalna. |
| 0:18 | Potrzebna jest głowica Zebry, w wersji 203 albo 300 dpi. Weź taką samą, jaka była. |
| 0:24 | Głowica jest oryginalna? Winny bywa jej kabel: luźny albo uszkodzony. |
| 0:29 | Głowicę i kabel wymienisz w serwisie. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. |

## Fakty

- nie można odczytać rozdzielczości głowicy = STATUS miga na czerwono; głowica nieoryginalna = STATUS, PAUSE i DATA czerwone,
- po włączeniu STATUS zielony, pozostałe diody przez 2 s żółte,
- 203 dpi = 8 punktów na mm, 300 dpi = 12 punktów na mm; pasek grzejny jest brązowy, na spodzie głowicy.

## Tytuł

Zebra ZT111: STATUS miga na czerwono. Problem z głowicą

**Tagi:** zebra zt111 status miga na czerwono, zebra zt111 miga czerwona dioda, zebra zt111 nie rozpoznaje głowicy, zebra zt111 głowica 203 dpi, zebra zt111 głowica 300 dpi, zebra zt111 wymiana głowicy, oryginalna głowica zebra zt111

**YouTube:** opublikowany 20.12.2026: https://youtu.be/OpWwWsQjO38, miniatura: `miniatura.jpg` (zbliżenie wtyczki kabla głowicy). Tytuł i tagi: `tytul.txt`, opis: `opis-youtube.txt`, napisy: `napisy-pl.srt`.
