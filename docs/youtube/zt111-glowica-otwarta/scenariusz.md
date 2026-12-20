# Zebra ZT111 świeci na czerwono i na żółto: głowica jest otwarta

**Zlecenie:** Jakub, 19.12.2026 – seria „jedna usterka = jeden film” dla ZT231 i ZT111.
**Dlaczego ta usterka:** ZT111 nie ma ekranu, więc otwartą głowicę pokazują tylko dwie diody naraz: czerwony STATUS i żółta PAUSE.
**Format:** 47,5 s, 1920×1080, 60 kl./s, kompozycja `zt111-glowica-otwarta` (`wideo/src/zt231/Otwarta.tsx`, zestaw `Zestaw.tsx`).
**Lektor:** ElevenLabs „Piotr”, eleven_v4, 1,25×, −14 LUFS. Muzyka: ElevenLabs Music „headopen”, 120 BPM, cięcia w `muzyka.json`, montaż w `wideo/scripts/zt-dzwiek.py`. Efekty: `../zt-efekty/`, `../zt231-*/efekty/`, `../zt111-dioda/efekty/`, `../opaski-efekty/`.
**Podgląd:** `wideo/scripts/zt-podglad.sh Otwarta <katalog>`, potem `zt231-arkusz.sh` i `zt231-kadry.sh`.
**Źródła:** ZT111 User Guide (Zebra) – znaczenie diod według listy sprawdzonych faktów z briefu serii.

## Pomysł na ruch (ten sam styl, własny motyw)

Motyw: szczelina. Dopóki głowica nie jest zamknięta, sam obraz jest rozcięty wzdłuż linii, na której głowica spotyka się z wałkiem.

- otwarcie na samej szparze pod głowicą; dźwignia zaskakuje, obudowa składa się wokół mechanizmu,
- na „czerwono” obraz pęka, a górna połowa robi się czerwona, na „żółto” dolna robi się żółta: dwie połowy to dwie diody; wielkie OTWARTA stoi na czerwonej,
- pęknięcie wjeżdża z kamerą na panel i staje pod diodami STATUS i PAUSE,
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
| 0:00 | Czy twoja Zebra ZT111 świeci naraz na czerwono i na żółto? |
| 0:04 | Czerwony STATUS i żółta PAUSE znaczą: głowica jest otwarta. Dopóki nie zamknie się do końca, drukarka stoi. |
| 0:11 | Otwórz pokrywę i podnieś głowicę dźwignią. Uważaj, może być gorąca. |
| 0:16 | Sprawdź, czy nic pod nią nie leży. Wyjmij pogięte etykiety i wygładź taśmę. |
| 0:21 | Teraz opuść dźwignię mocno, do samego końca. Ma się zablokować. |
| 0:25 | STATUS jest zielony? Naciśnij PAUSE i drukuj dalej. |
| 0:29 | Diody dalej świecą? Obejrzyj zaczep na dźwigni. To on wchodzi w czujnik i mówi drukarce: zamknięte. |
| 0:35 | Zaczep jest pęknięty albo czujnik nie działa? To naprawa w serwisie. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. |

## Fakty

- otwarta głowica = STATUS czerwony i PAUSE żółta; gotowa drukarka = STATUS zielony,
- głowica po druku może być gorąca,
- działanie zaczepu i czujnika zamknięcia: z opisu usterki w scenariuszu lektora, na ekranie schemat poglądowy.

## Tytuł

Zebra ZT111 świeci na czerwono i na żółto: głowica jest otwarta

**Tagi:** zebra zt111 głowica otwarta, zebra zt111 status pause, zebra zt111 czerwona i żółta dioda, zebra zt111 head open, zebra zt111 dźwignia głowicy, zebra zt111 nie drukuje, zebra zt111 diody

**YouTube:** opublikowany 20.12.2026: https://youtu.be/IXG6TicpRZw, miniatura: `miniatura.jpg` (zbliżenie podniesionej głowicy nad etykietami). Tytuł i tagi: `tytul.txt`, opis: `opis-youtube.txt`, napisy: `napisy-pl.srt`.
