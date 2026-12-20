# Zebra ZT231 „Ribbon Out”, chociaż taśma jest założona

**Zlecenie:** Jakub, 19.12.2026 – „Moim zdaniem nie, wieć musisz nagrać je wszytskie”. Jedna usterka = jeden film.
**Dlaczego ta usterka:** komunikat każe wymienić taśmę, a ona jest w środku: najczęściej leży za daleko od ścianki, przy której jest czujnik.
**Format:** 59 s, 1920×1080, 60 kl./s, kompozycja `zt231-ribbon-out` (`wideo/src/zt231/Tasma.tsx`, wspólny zestaw `Zestaw.tsx`, model `model.ts` w wersji `'ZT231'`).
**Lektor:** ElevenLabs „Piotr”, eleven_v4, 1,25× (angielskie komunikaty z ekranu 1,0×, `lektor-nazwy.py`), −14 LUFS. Muzyka: ElevenLabs Music, 120 BPM (utwór `ribbon`), montaż w `wideo/scripts/zt-dzwiek.py`. Efekty: ElevenLabs (`../zt231-*/efekty/`, `../zt111-dioda/efekty/`, `../opaski-efekty/`).
**Render:** `wideo/scripts/zt-podglad.sh Tasma <katalog>`, potem `zt231-render.sh <paczka> <katalog> zt231-ribbon-out <nazwa>`; podgląd: `FILM=zt231-ribbon-out ./scripts/zt231-arkusz.sh` i `./scripts/zt231-kadry.sh zt231-ribbon-out`.
**Źródła:** [ZT231 User Guide](https://docs.zebra.com/us/en/printers/industrial/zt231-industrial-printer-user-guide.html) (Zebra): Alerts and Error Messages, Loading the Ribbon, Print Type, Manual Calibration.

## Pomysł na ruch (ten sam styl, własny motyw)

- czarna taśma barwiąca prowadzi kamerę: film zaczyna się jazdą wzdłuż niej, od rolki pod głowicę, a obudowa składa się dookoła,
- taśma jest cały czas widoczna i czarna; gdy lektor mówi, że czujnik jej nie widzi, kamera podjeżdża do szpary między taśmą a ścianką i szpara mruga na czerwono (pierwsza wersja, w której mrugała i znikała sama taśma, wyglądała jak błąd filmu: uwaga Jakuba z 20.12.2026),
- stara taśma wyjeżdża razem z rolkami, zanim przyjedzie nowa; nic nie znika w jednej klatce,
- cały montaż taśmy (rolka, gilza, przeciąganie, nawijanie, dźwignia) to jedno ujęcie bez cięć,
- czerń taśmy zasłania kadr i otwiera następną scenę,
- ekran „Ribbon Out” odwraca się jak karta i na drugiej stronie ma „Ribbon In”.

## Sceny

| Czas | Lektor |
|---|---|
| 0:00 | Czy twoja Zebra ZT231 pokazuje komunikat „Ribbon Out”, chociaż taśma barwiąca jest w środku? |
| 0:06 | Ten komunikat znaczy: brak taśmy. Czujnik po prostu jej nie widzi. |
| 0:11 | Otwórz głowicę. Rolkę i pustą gilzę wsuń na trzpienie aż do samej ścianki. |
| 0:16 | Przeciągnij taśmę pod głowicą, tuż przy ściance. Tylko tam widzi ją czujnik. |
| 0:20 | Nawiń taśmę na gilzę, zrób kilka obrotów i opuść dźwignię, aż się zablokuje. |
| 0:25 | Komunikat zostaje? Skalibruj drukarkę: Menu, Print, Sensors, Manual Calibration. Dalej prowadzi cię ekran. |
| 0:33 | Masz etykiety termiczne i drukujesz bez taśmy? Zmień Print Type na Direct Thermal. |
| 0:38 | A komunikat „Ribbon In”? To odwrotna sytuacja: tryb bez taśmy, a taśma jest założona. Wyjmij ją. |
| 0:45 | STATUS świeci na zielono? Możesz drukować. |
| 0:48 | Komunikat dalej wraca? Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. |

## Fakty

- alerty: „Ribbon Out – Ribbon is out. Replace the ribbon.” (czerwony) i „Ribbon In – Ribbon was detected in Direct Thermal mode. Remove the ribbon.” (żółty),
- rolka i gilza wsunięte do końca na trzpienie, taśma pod głowicą jak najbliżej ścianki,
- kalibracja: Menu › Print › Sensors › Manual Calibration; tryb druku: Menu › Print › Print Quality › Print Type.


## Tytuł i tagi

`tytul.txt`. Opis: `opis-youtube.txt`. Napisy: `napisy-pl.srt`.

**YouTube:** opublikowany 20.12.2026: https://youtu.be/s7_JT560CGA, miniatura: `miniatura.jpg` (zbliżenie taśmy barwiącej odsuniętej od ściany drukarki).
