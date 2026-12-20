# Zebra ZT231 pokazuje Head Open, chociaż głowica jest zamknięta

**Zlecenie:** Jakub, 19.12.2026 – seria „jedna usterka = jeden film” dla ZT231 i ZT111.
**Dlaczego ta usterka:** komunikat „Head Open” zatrzymuje drukarkę, a z zewnątrz głowica wygląda na zamkniętą; zwykle wystarczy docisnąć dźwignię do końca.
**Format:** 48 s, 1920×1080, 60 kl./s, kompozycja `zt231-head-open` (`wideo/src/zt231/Otwarta.tsx`, zestaw `Zestaw.tsx`).
**Lektor:** ElevenLabs „Piotr”, eleven_v4, 1,25× (angielskie komunikaty z ekranu 1,0×, `lektor-nazwy.py`), −14 LUFS. Muzyka: ElevenLabs Music „headopen”, 120 BPM, cięcia w `muzyka.json`, montaż w `wideo/scripts/zt-dzwiek.py`. Efekty: `../zt-efekty/`, `../zt231-*/efekty/`, `../zt111-dioda/efekty/`, `../opaski-efekty/`.
**Podgląd:** `wideo/scripts/zt-podglad.sh Otwarta <katalog>`, potem `zt231-arkusz.sh` i `zt231-kadry.sh`.
**Źródła:** [ZT231 User Guide](https://docs.zebra.com/us/en/printers/industrial/zt231-industrial-printer-user-guide.html) (Zebra) – znaczenie diod i treść alertu według listy sprawdzonych faktów z briefu serii.

## Pomysł na ruch (ten sam styl, własny motyw)

Motyw: szczelina. Dopóki głowica nie jest zamknięta, sam obraz jest rozcięty wzdłuż linii, na której głowica spotyka się z wałkiem.

- otwarcie na samej szparze pod głowicą; dźwignia zaskakuje, obudowa składa się wokół mechanizmu,
- na „Head Open” obraz pęka, a czerwień wychodzi ze szczeliny w górę i w dół; wielkie HEAD OPEN stoi na górnej połowie,
- szczelina otwiera się jak okno i pokazuje opuszczoną dźwignię; potem z góry i z dołu zderzają się połowy ekranu z alertem, ale się nie domykają,
- każda następna scena przychodzi przez szczelinę: połowy obrazu rozjeżdżają się i widać, co jest pod spodem,
- głowica uniesiona o kilka milimetrów próbuje się zamknąć i dwa razy odskakuje, a szczelina w obrazie razem z nią; STOI,
- szczelina rośnie z podnoszoną głowicą i żółknie na „uważaj”,
- dźwignia dochodzi do końca z oporem: szczelina zwęża się i w ciszy zatrzaskuje razem z dźwignią; KLIK,
- zieleń wychodzi z diody STATUS, obraz jest cały; DRUKUJE,
- błąd wraca i obraz znowu pęka; domyka się dopiero, gdy na schemacie zaczep wejdzie w czujnik i drukarka usłyszy „zamknięte”; pęknięty zaczep otwiera go z powrotem.

Zaczep i czujnik to prosty rysunek 2D. W modelu 3D niczego nie dodano, żeby nie wymyślać ich kształtu.

## Sceny

| Czas | Lektor |
|---|---|
| 0:00 | Czy twoja Zebra ZT231 pokazuje komunikat „Head Open”, chociaż głowica jest zamknięta? |
| 0:06 | Ten komunikat znaczy: głowica jest otwarta. Dopóki nie zamknie się do końca, drukarka stoi. |
| 0:11 | Otwórz pokrywę i podnieś głowicę dźwignią. Uważaj, może być gorąca. |
| 0:16 | Sprawdź, czy nic pod nią nie leży. Wyjmij pogięte etykiety i wygładź taśmę. |
| 0:21 | Teraz opuść dźwignię mocno, do samego końca. Ma się zablokować. |
| 0:25 | Komunikat zniknął? Naciśnij PAUSE i drukuj dalej. |
| 0:29 | Komunikat nie znika? Obejrzyj zaczep na dźwigni. To on wchodzi w czujnik i mówi drukarce: zamknięte. |
| 0:35 | Zaczep jest pęknięty albo czujnik nie działa? To naprawa w serwisie. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. |

## Fakty

- alert: „Head Open – Printhead is open. Close the printhead.”,
- otwarta głowica = STATUS czerwony i PAUSE żółta; gotowa drukarka = STATUS zielony,
- głowica po druku może być gorąca,
- działanie zaczepu i czujnika zamknięcia: z opisu usterki w scenariuszu lektora, na ekranie schemat poglądowy.

## Tytuł

Zebra ZT231 pokazuje Head Open, chociaż głowica jest zamknięta

**Tagi:** zebra zt231 head open, zebra head open, zebra zt231 głowica otwarta, zt231 dźwignia głowicy, zebra zt231 czujnik głowicy, head open po polsku, zebra zt231 nie drukuje

**YouTube:** opublikowany 20.12.2026: https://youtu.be/_Zlkg0byih0, miniatura: `miniatura.jpg` (zbliżenie głowicy ze szczeliną nad etykietą). Tytuł i tagi: `tytul.txt`, opis: `opis-youtube.txt`, napisy: `napisy-pl.srt`.
