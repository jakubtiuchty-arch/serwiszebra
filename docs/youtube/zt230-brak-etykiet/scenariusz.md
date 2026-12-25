# Zebra ZT230: Media Out, brak etykiet

**Zlecenie:** Jakub, 24.12.2026 – pierwszy, próbny film serii ZT220/ZT230.
**Dlaczego ta usterka:** etykiety są w środku, a drukarka twierdzi, że ich nie ma. Najczęściej taśma etykiet nie wchodzi w czujnik albo czujnik jest zakurzony.
**Format:** 69,5 s, 1920×1080, 60 kl./s, kompozycja `zt230-brak-etykiet` (`wideo/src/zt231/EtykietyLcd.tsx`; model `model.ts` w wersji `'ZT230'` z obudową `obudowa200.ts`, wyświetlacz `lcd200.ts`, piksele `piksele.ts`, zestaw ruchów `Zestaw.tsx`).
**Lektor:** ElevenLabs „Piotr”, eleven_v4, −14 LUFS. Muzyka: ElevenLabs Music, utwór „lcd”, cięcia w `muzyka.json`, montaż `wideo/scripts/zt-dzwiek.py`. Efekty: ElevenLabs (te same co w ZT231 i ZT111).
**Podgląd:** `./scripts/zt-podglad.sh EtykietyLcd <katalog>`, potem `SERWIS=<paczka> node scripts/zt-kadry.mjs zt230-brak-etykiet <wynik.jpg> <klatki>`.
**Źródło:** ZT220/ZT230 User Guide (Zebra): komunikaty, diody, zakładanie etykiet, kalibracja ręczna.

## Pomysł na ruch

- motyw: jednobarwny ekran drukarki. Litery komunikatu rozpadają się na piksele wyświetlacza, lecą nad drukarką i układają się w wielkie słowo: MEDIA OUT → BRAK ETYKIET → GOTOWE,
- sceny zmieniają się kwadratami, jak odświeżany ekran,
- „drukarka nie widzi rolki”: ten sam kadr w kolorach wyświetlacza, bez rolki; w kolorze zostaje tylko wiązka czujnika,
- przy kalibracji ekran wychodzi z panelu, staje obok drukarki i pokazuje prawdziwe komunikaty z polskim tłumaczeniem, a na końcu wraca na swoje miejsce.

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZT230 świeci na czerwono i pokazuje komunikat „Media Out”, chociaż etykiety są w środku? | ZT230, czerwień z diody STATUS, zbliżenie na ekran, piksele układają MEDIA OUT, klapa odjeżdża i widać pełną rolkę |
| 0:07 | To znaczy: brak etykiet. Drukarka nie widzi rolki. Widzi tylko to, co przechodzi przez ten czujnik. | BRAK ETYKIET, świat w kolorach wyświetlacza bez rolki, czujnik etykiet |
| 0:13 | Otwórz pokrywę i podnieś głowicę. Uważaj, może być gorąca. | pokrywa, dźwignia, głowica w górę |
| 0:18 | Wsuń etykiety w szczelinę czujnika, do samego końca. Potem dosuń prowadnicę, żeby tylko dotykała etykiet. | głowica i taśma odjeżdżają w górę, etykiety wchodzą w szczelinę, prowadnica styka się z krawędzią |
| 0:24 | W czujniku zbiera się kurz. Wydmuchaj go sprężonym powietrzem. | sam czujnik na ciemnym tle, kurz, sprężone powietrze |
| 0:28 | Zamknij głowicę i naciśnij PAUSE. Komunikat zniknął? Drukuj dalej. | PAUSE, litery osypują się z ekranu, PRINTER READY, druk |
| 0:33 | Komunikat wraca? Skalibruj drukarkę. Przytrzymaj PAUSE i CANCEL przez dwie sekundy. | czerwień, MEDIA OUT z pikseli, ramki wokół przycisków wypełniają się przez 2 s |
| 0:39 | Zdejmij kilka etykiet i wsuń w czujnik sam podkład. Wyjmij taśmę barwiącą, zamknij głowicę i naciśnij PAUSE. | ekran obok: LOAD BACKING / REMOVE RIBBON, potem CALIBRATING / PLEASE WAIT |
| 0:46 | Teraz wsuń w czujnik etykietę i załóż taśmę z powrotem. Zamknij głowicę i jeszcze raz naciśnij PAUSE. | ekran obok: RELOAD ALL / CONTINUE |
| 0:53 | Na ekranie jest „Printer Ready”? Gotowe. | ekran wraca na panel, cisza w muzyce, piksele układają GOTOWE, zieleń, druk |
| 0:57 | Komunikat dalej wraca? Czujnik może być uszkodzony. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | czerwień, „czujnik do sprawdzenia”, plansza serwisu |

## Fakty

- brak etykiet: na ekranie MEDIA OUT / LOAD MEDIA, STATUS i SUPPLIES świecą na czerwono bez przerwy,
- etykiety mają dotykać tylnej ścianki szczeliny czujnika, a prowadnica tylko krawędzi etykiet,
- kalibracja ręczna: PAUSE + CANCEL przez 2 s (STATUS i SUPPLIES mrugają raz na żółto, PAUSE mruga), LOAD BACKING / REMOVE RIBBON, sam podkład, PAUSE, RELOAD ALL / CONTINUE, etykieta i taśma, PAUSE,
- wnętrze modelu jest wspólne z ZT231, obudowa i panel odtworzone ze zdjęć i instrukcji ZT230.
