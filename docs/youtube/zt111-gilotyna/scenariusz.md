# Zebra ZT111 z gilotyną świeci na czerwono i nie tnie etykiet

**Zlecenie:** seria „jedna usterka = jeden film” dla ZT231 i ZT111 (Jakub, 19.12.2026).
**Dlaczego ta usterka:** ZT111 nie ma ekranu, więc o zablokowanej gilotynie mówi tylko jedna dioda: czerwony STATUS.
**Format:** 54,5 s, 1920×1080, 60 kl./s, kompozycja `zt111-gilotyna` (`wideo/src/zt231/Gilotyna.tsx`, eksport `Zt111Gilotyna`; jedna choreografia dla obu modeli).
**Lektor:** ElevenLabs „Piotr”, eleven_v4, 1,25×, −14 LUFS. Muzyka: ElevenLabs Music, 120 BPM, utwór „cutter”, cięcia w `muzyka.json`, montaż `wideo/scripts/zt-dzwiek.py`. Efekty: ElevenLabs (`../zt-efekty/`, `../zt111-dioda/efekty/`, `../zt231-*/efekty/`, `../opaski-efekty/`).
**Podgląd:** `wideo/scripts/zt-podglad.sh Gilotyna <katalog>`, potem `FILM=zt111-gilotyna ./scripts/zt231-arkusz.sh` i `./scripts/zt231-kadry.sh zt111-gilotyna`.
**Źródła:** ZT111 User Guide (Zebra): Cleaning and Lubricating the Cutter Module (rysunki gilotyny, śruby, osłony i ostrza w kształcie litery V), komunikaty i diody.

## Pomysł na ruch (ten sam styl, własny motyw)

- motyw to cięcie: każda nowa scena pojawia się po jednym prostym cięciu kadru, dolna część starej sceny spada jak odcięta etykieta,
- w otwarciu ostrze tnie równo z muzyką; gdy się zacina, muzyka staje, a kadr zostaje przecięty tylko do połowy i zwisa,
- kadr zostaje docięty dopiero razem z wyłączeniem drukarki; na końcu pęka drugi raz i docina się przy zgłoszeniu do serwisu,
- gdy mowa o samym ostrzu, osłona robi się przezroczysta, a krawędź ostrza dostaje czerwony obrys.

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZT111 z gilotyną świeci na czerwono i nie tnie etykiet? | Ostrze tnie w rytm muzyki trzy etykiety; trzecie cięcie rozcina też kadr i pod nim stoi cała drukarka. Czwarta etykieta staje, czerwień wychodzi z diody STATUS, GILOTYNA, a kadr pęka tylko do połowy i zwisa. |
| 0:05 | Świeci tylko jedna dioda: czerwony STATUS. Ostrze zatrzymało się na drodze etykiet. | Zbliżenie panelu: świeci tylko STATUS. Lot w dół do ostrza: przez przezroczystą osłonę widać, że stoi w torze, czerwona linia obrysowuje jego krawędź, a napęd szarpie etykietą. |
| 0:10 | Najpierw wyłącz drukarkę i wyjmij kabel z gniazdka. Ostrze jest ostre, nie dotykaj go palcami. | Kadr zostaje docięty. Wyłącznik z tyłu, kabel wychodzi z gniazdka. Sama gilotyna w pustej przestrzeni, żółty kadr i OSTRE. |
| 0:16 | Otwórz pokrywę i wyjmij etykiety z gilotyny. Odkręć śrubę i wysuń osłonę do góry. | Pokrywa, głowica w górę, etykiety cofają się z gilotyny, śruba się wykręca, osłona odjeżdża w górę. |
| 0:22 | Patyczkiem z alkoholem izopropylowym zetrzyj klej z obu ostrzy. Poczekaj, aż wyschną. | W tym samym ujęciu patyczek przejeżdża po obu skosach, klej znika za nim, alkohol wysycha. |
| 0:27 | Nałóż na ostrza cienką warstwę oleju silikonowego. Nadmiar zetrzyj. | Patyczek nakłada olej w drugą stronę, nadmiar zbiera się w środku litery V i schodzi po drugim przejściu. |
| 0:31 | Załóż osłonę, dokręć śrubę, podłącz kabel i włącz drukarkę. Ostrze samo wróci na miejsce. | Osłona opada, śruba się wkręca; cięcie; kabel do gniazdka, wyłącznik; cięcie; ostrze samo opada. |
| 0:37 | STATUS jest zielony? Gotowe. Czyść gilotynę co dwie, trzy rolki etykiet. | Zbliżenie diody: po włączeniu zostaje zielony STATUS i zalewa kadr. GOTOWE, etykiety znowu spadają równo odcięte. Obok drukarki stają trzy rolki. |
| 0:42 | Czerwona dioda wraca? Gilotyna wymaga naprawy. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | Czerwień wraca, kadr znowu pęka do połowy. Przy zgłoszeniu zostaje docięty do końca i odsłania planszę serwisu. |

## Fakty (ZT111 User Guide)

- błąd gilotyny = świeci tylko STATUS na czerwono, pozostałe diody zgaszone,
- czyszczenie: wyłączyć drukarkę i odłączyć zasilanie, otworzyć pokrywę, wyjąć etykiety z gilotyny, odkręcić śrubę, zdjąć osłonę, oczyścić ostrza patyczkiem z alkoholem izopropylowym, po wyschnięciu nałożyć cienką warstwę oleju silikonowego i zetrzeć nadmiar, złożyć w odwrotnej kolejności,
- po włączeniu ostrze samo wraca do pozycji wyjściowej,
- czyszczenie co dwie–trzy rolki etykiet,
- po włączeniu pozostałe diody świecą przez 2 s na żółto.

## Do sprawdzenia

- instrukcja każe też pokręcić pokrętłem silnika, żeby całkiem wysunąć ostrze; lektor tego nie mówi, w filmie ostrze już stoi wysunięte.

## Tytuł

Zebra ZT111 nie tnie etykiet? Czyszczenie gilotyny
zebra zt111 gilotyna, zebra zt111 nie tnie etykiet, zebra zt111 obcinak, zebra zt111 cutter, zebra zt111 czyszczenie gilotyny, zebra zt111 czerwony status, zablokowana gilotyna zebra

Opis: `opis-youtube.txt`. Napisy: `napisy-pl.srt`.

**YouTube:** opublikowany 20.12.2026: https://youtu.be/uSkv01mafhs, miniatura: `miniatura.jpg` (zbliżenie ostrza gilotyny i niedociętej etykiety).
