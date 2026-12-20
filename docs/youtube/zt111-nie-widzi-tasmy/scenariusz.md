# Zebra ZT111 miga na czerwono i nie widzi taśmy barwiącej

**Zlecenie:** Jakub, 19.12.2026 – „W przypadku ZT111 - też wszytskie usterki osobno masz nagrać”. Jedna usterka = jeden film.
**Dlaczego ta usterka:** ZT111 nie ma ekranu, więc brak taśmy sygnalizuje tylko migająca czwarta dioda.
**Format:** 60 s, 1920×1080, 60 kl./s, kompozycja `zt111-nie-widzi-tasmy` (`wideo/src/zt231/Tasma.tsx`, wspólny zestaw `Zestaw.tsx`, model `model.ts` w wersji `'ZT111'`).
**Lektor:** ElevenLabs „Piotr”, eleven_v4, 1,25×, −14 LUFS. Muzyka: ElevenLabs Music, 120 BPM (utwór `ribbon`), montaż w `wideo/scripts/zt-dzwiek.py`. Efekty: ElevenLabs (`../zt231-*/efekty/`, `../zt111-dioda/efekty/`, `../opaski-efekty/`).
**Render:** `wideo/scripts/zt-podglad.sh Tasma <katalog>`, potem `zt231-render.sh <paczka> <katalog> zt111-nie-widzi-tasmy <nazwa>`; podgląd: `FILM=zt111-nie-widzi-tasmy ./scripts/zt231-arkusz.sh` i `./scripts/zt231-kadry.sh zt111-nie-widzi-tasmy`.
**Źródła:** [ZT111 User Guide](https://docs.zebra.com/us/en/printers/industrial/zt111-industrial-printer-user-guide.html) (Zebra): Indicator Lights, Loading the Ribbon, Performing a Manual Calibration.

## Pomysł na ruch (ten sam styl, własny motyw)

- czarna taśma barwiąca prowadzi kamerę: film zaczyna się jazdą wzdłuż niej, od rolki pod głowicę, a obudowa składa się dookoła,
- taśma jest cały czas widoczna i czarna; gdy lektor mówi, że czujnik jej nie widzi, kamera podjeżdża do szpary między taśmą a ścianką i szpara mruga na czerwono (pierwsza wersja, w której mrugała i znikała sama taśma, wyglądała jak błąd filmu: uwaga Jakuba z 20.12.2026),
- stara taśma wyjeżdża razem z rolkami, zanim przyjedzie nowa; nic nie znika w jednej klatce,
- cały montaż taśmy (rolka, gilza, przeciąganie, nawijanie, dźwignia) to jedno ujęcie bez cięć,
- czerń taśmy zasłania kadr i otwiera następną scenę,
- cały kadr miga razem z diodą SUPPLIES, raz na sekundę; w kalibracji podzielony kadr: z lewej wnętrze od przodu (taśma odjeżdża od ścianki i wraca), z prawej przyciski.

## Sceny

| Czas | Lektor |
|---|---|
| 0:00 | Czy w twojej drukarce Zebra ZT111 miga czerwona dioda, chociaż taśma barwiąca jest w środku? |
| 0:06 | Miga czwarta dioda, SUPPLIES. To znaczy: brak taśmy. Czujnik po prostu jej nie widzi. |
| 0:11 | Otwórz głowicę. Rolkę i pustą gilzę wsuń na trzpienie aż do samej ścianki. |
| 0:16 | Przeciągnij taśmę pod głowicą, tuż przy ściance. Tylko tam widzi ją czujnik. |
| 0:20 | Nawiń taśmę na gilzę, zrób kilka obrotów i opuść dźwignię, aż się zablokuje. |
| 0:25 | Dioda dalej miga? Skalibruj drukarkę. Przytrzymaj PAUSE i CANCEL przez dwie sekundy. |
| 0:31 | Najpierw sam podkład i taśma odsunięta na bok. Potem etykieta i taśma na miejscu. Za każdym razem zamknij głowicę i naciśnij PAUSE. |
| 0:39 | SUPPLIES miga na żółto? Drukarka ma ustawiony druk bez taśmy, a taśma jest założona. Wyjmij ją. |
| 0:45 | Został zielony STATUS? Gotowe. |
| 0:48 | Dioda dalej miga? Czujnik taśmy może być uszkodzony. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. |

## Fakty

- STATUS czerwony + SUPPLIES miga na czerwono = brak taśmy; STATUS żółty + SUPPLIES miga na żółto = taśma założona w trybie Direct Thermal,
- kalibracja ręczna: PAUSE + CANCEL przez 2 s; sam podkład w czujniku i taśma odsunięta, zamknąć głowicę, PAUSE; etykieta i taśma na miejscu, zamknąć głowicę, PAUSE.


## Tytuł i tagi

`tytul.txt`. Opis: `opis-youtube.txt`. Napisy: `napisy-pl.srt`.

**YouTube:** opublikowany 20.12.2026: https://youtu.be/2OLhlsPdWdg, miniatura: `miniatura.jpg` (zbliżenie taśmy barwiącej przy czujniku).
