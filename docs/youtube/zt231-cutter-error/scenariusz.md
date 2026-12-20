# Zebra ZT231 pokazuje „Cutter Error”

**Zlecenie:** seria „jedna usterka = jeden film” dla ZT231 i ZT111 (Jakub, 19.12.2026).
**Dlaczego ta usterka:** komunikat „Cutter Error” zatrzymuje drukarkę z gilotyną, a najczęściej wystarczy oczyścić i naoliwić ostrze.
**Format:** 53,5 s, 1920×1080, 60 kl./s, kompozycja `zt231-cutter-error` (`wideo/src/zt231/Gilotyna.tsx`, eksport `Zt231CutterError`; jedna choreografia dla obu modeli).
**Lektor:** ElevenLabs „Piotr”, eleven_v4, 1,25× (angielskie komunikaty z ekranu 1,0×, `lektor-nazwy.py`), −14 LUFS. Muzyka: ElevenLabs Music, 120 BPM, utwór „cutter”, cięcia w `muzyka.json`, montaż `wideo/scripts/zt-dzwiek.py`. Efekty: ElevenLabs (`../zt-efekty/`, `../zt111-dioda/efekty/`, `../zt231-*/efekty/`, `../opaski-efekty/`).
**Podgląd:** `wideo/scripts/zt-podglad.sh Gilotyna <katalog>`, potem `FILM=zt231-cutter-error ./scripts/zt231-arkusz.sh` i `./scripts/zt231-kadry.sh zt231-cutter-error`.
**Źródła:** ZT231 User Guide (Zebra): Cleaning and Lubricating the Cutter Module (rysunki gilotyny, śruby, osłony i ostrza w kształcie litery V), komunikaty i diody.

## Pomysł na ruch (ten sam styl, własny motyw)

- motyw to cięcie: każda nowa scena pojawia się po jednym prostym cięciu kadru, dolna część starej sceny spada jak odcięta etykieta,
- w otwarciu ostrze tnie równo z muzyką; gdy się zacina, muzyka staje, a kadr zostaje przecięty tylko do połowy i zwisa,
- kadr zostaje docięty dopiero razem z wyłączeniem drukarki; na końcu pęka drugi raz i docina się przy zgłoszeniu do serwisu,
- gdy mowa o samym ostrzu, osłona robi się przezroczysta, a krawędź ostrza dostaje czerwony obrys.

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZT231 z gilotyną pokazuje komunikat „Cutter Error”? | Ostrze tnie w rytm muzyki trzy etykiety; trzecie cięcie rozcina też kadr i pod nim stoi cała drukarka. Czwarta etykieta staje, czerwień wychodzi z ekranu, CUTTER ERROR, a kadr pęka tylko do połowy i zwisa. |
| 0:05 | Ostrze zatrzymało się na drodze etykiet. Drukarka czeka, aż je odblokujesz. | Zbliżenie przez przezroczystą osłonę: ostrze stoi w torze, czerwona linia obrysowuje jego krawędź, napęd szarpie etykietą. Potem ekran z komunikatem. |
| 0:10 | Najpierw wyłącz drukarkę i wyjmij kabel z gniazdka. Ostrze jest ostre, nie dotykaj go palcami. | Kadr zostaje docięty. Wyłącznik z tyłu, kabel wychodzi z gniazdka. Sama gilotyna w pustej przestrzeni, żółty kadr i OSTRE. |
| 0:16 | Otwórz pokrywę i wyjmij etykiety z gilotyny. Odkręć śrubę i wysuń osłonę do góry. | Pokrywa, głowica w górę, etykiety cofają się z gilotyny, śruba się wykręca, osłona odjeżdża w górę. |
| 0:21 | Patyczkiem z alkoholem izopropylowym zetrzyj klej z obu ostrzy. Poczekaj, aż wyschną. | W tym samym ujęciu patyczek przejeżdża po obu skosach, klej znika za nim, alkohol wysycha. |
| 0:26 | Nałóż na ostrza cienką warstwę oleju silikonowego. Nadmiar zetrzyj. | Patyczek nakłada olej w drugą stronę, nadmiar zbiera się w środku litery V i schodzi po drugim przejściu. |
| 0:31 | Załóż osłonę, dokręć śrubę, podłącz kabel i włącz drukarkę. Ostrze samo wróci na miejsce. | Osłona opada, śruba się wkręca; cięcie; kabel do gniazdka, wyłącznik; cięcie; ostrze samo opada. |
| 0:37 | Komunikat zniknął? Gotowe. Czyść gilotynę co dwie, trzy rolki etykiet. | Ekran bez komunikatu, zieleń z diody STATUS, GOTOWE, etykiety znowu spadają równo odcięte. Obok drukarki stają trzy rolki. |
| 0:42 | Błąd wraca? Gilotyna wymaga naprawy. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | Czerwień wraca, kadr znowu pęka do połowy. Przy zgłoszeniu zostaje docięty do końca i odsłania planszę serwisu. |

## Fakty (ZT231 User Guide)

- komunikat na ekranie: „Cutter Error – A cutter error occurred. / Restart the printer.”, kolor czerwony,
- dioda STATUS czerwona, pozostałe zgaszone,
- czyszczenie: wyłączyć drukarkę i odłączyć zasilanie, otworzyć pokrywę, wyjąć etykiety z gilotyny, odkręcić śrubę, zdjąć osłonę, oczyścić ostrza patyczkiem z alkoholem izopropylowym, po wyschnięciu nałożyć cienką warstwę oleju silikonowego i zetrzeć nadmiar, złożyć w odwrotnej kolejności,
- po włączeniu ostrze samo wraca do pozycji wyjściowej,
- czyszczenie co dwie–trzy rolki etykiet,
- po włączeniu pozostałe diody świecą przez 2 s na żółto.

## Do sprawdzenia

- instrukcja każe też pokręcić pokrętłem silnika, żeby całkiem wysunąć ostrze; lektor tego nie mówi, w filmie ostrze już stoi wysunięte.

## Tytuł

Cutter Error w Zebrze ZT231: jak odblokować gilotynę
zebra zt231 cutter error, zebra zt231 gilotyna, zebra zt231 obcinak, cutter error zebra, zt231 czyszczenie gilotyny, zebra zt231 nie tnie etykiet, zablokowana gilotyna drukarki etykiet

Opis: `opis-youtube.txt`. Napisy: `napisy-pl.srt`.

**YouTube:** opublikowany 20.12.2026: https://youtu.be/QitT0IlyasA, miniatura: `miniatura.jpg` (zbliżenie ostrza gilotyny zabrudzonego klejem).
