# Komputer nie widzi drukarki Zebra ZT111

**Zlecenie:** Jakub, 19.12.2026 – seria „jedna usterka = jeden film” (ZT231 i ZT111).
**Dlaczego ta usterka:** ZT111 nie ma ekranu, więc gdy komputer jej nie widzi, drukarka nie pokazuje żadnego komunikatu. Trzeba po kolei sprawdzić drukarkę, kabel, sterownik i port.
**Format:** 55 s, 1920×1080, 60 kl./s, kompozycja `zt111-komputer-nie-widzi-drukarki` (`wideo/src/zt231/Komputer.tsx`, model wspólny `model.ts` w wersji `'ZT111'`, zestaw ruchów `Zestaw.tsx`).
**Lektor:** ElevenLabs „Piotr”, eleven_v4, 1,25×, −14 LUFS. Muzyka: ElevenLabs Music, 120 BPM, utwór `komputer`, cięcia w `muzyka.json`, montaż `wideo/scripts/zt-dzwiek.py`. Efekty: ElevenLabs (`../zt-efekty/`, `../zt231-*/efekty/`, `../zt111-dioda/efekty/`, `../opaski-efekty/`).
**Render:** kompozycja z `wideo/src/zt231/Seria.ts`; podgląd: `./scripts/zt-podglad.sh Komputer <katalog>`, potem `SERWIS=<paczka> FILM=zt111-komputer-nie-widzi-drukarki ./scripts/zt231-arkusz.sh` i `./scripts/zt231-kadry.sh zt111-komputer-nie-widzi-drukarki`.
**Źródła:** [ZT111 User Guide](https://docs.zebra.com/us/en/printers/industrial/zt111-industrial-printer-user-guide.html) (Zebra) oraz ustalenia z briefu serii.

## Pomysł na ruch (ten sam styl, własny motyw)

- motyw: paczki danych. Etykieta na ekranie komputera rozpada się na 50 kwadratów, kwadraty odwracają się na niebiesko i jadą kablem USB do drukarki,
- w miejscu awarii paczki wypadają i rosną w stertę: przed niedociśniętą wtyczką, na rozgałęziaczu, przy pustym gnieździe (zły port), przy uszkodzonym gnieździe drukarki,
- z tych samych paczek układa się znak zapytania przy „nieznanym urządzeniu”,
- sterownik to klocek: brakuje go w oknie, zły jest okrągły i nie pasuje do kwadratowego miejsca (a dane na kablu też są wtedy okrągłe), dobry wskakuje na miejsce,
- dioda DATA miga w rytmie paczek,
- finał: ta sama etykieta składa się z niebieskich pól na wyjściu drukarki.

Nowe części, tylko w pliku filmu: paczki, pola etykiety, wtyczka USB typu A, gniazda na boku monitora, rozgałęziacz, klocki „sterownik”, nadruk etykiet z ustawieniami.

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twój komputer nie widzi drukarki Zebra ZT111? | etykieta rozpada się na ekranie, lot wzdłuż kabla, paczki wypadają przed drukarką, czerwień, NIE WIDZI |
| 0:03 | Najpierw sprawdź samą drukarkę. Przytrzymaj FEED i CANCEL przez dwie sekundy. Wyszła etykieta z ustawieniami? Drukarka jest sprawna. | komputer odjeżdża, przyciski z odliczaniem 2 s, dwie etykiety z ustawieniami, zieleń, SPRAWNA |
| 0:12 | Wciśnij kabel USB z obu stron. Podłącz go prosto do komputera, bez rozgałęziacza. | wtyczka w drukarce, lot wzdłuż kabla, wtyczka w komputerze, paczki giną na rozgałęziaczu, kabel przechodzi prosto do komputera, rozgałęziacz odpada |
| 0:17 | Windows pokazuje nieznane urządzenie? Brakuje sterownika. Zainstaluj sterownik Zebry i podłącz drukarkę jeszcze raz. | znak zapytania z paczek, żółty kadr, puste miejsce, klocek „sterownik Zebry”, wtyczka jeszcze raz, „Zebra ZT111” |
| 0:24 | Teraz wyślij etykietę i patrz na diodę DATA. Nie miga? Dane nie docierają. Sprawdź, czy w sterowniku jest wybrany dobry port. | paczki wychodzą z ekranu, lot do panelu, DATA ciemna, czerwień, paczki wypadają z pustego gniazda, port LPT1 → USB001, paczki wracają na kabel |
| 0:32 | DATA miga, a nic się nie drukuje? Sterownik nie pasuje do drukarki. Wybierz ZT111, w wersji ZPL. | DATA miga, wyjście puste, okrągły klocek w kwadratowym miejscu, potem kwadratowy „ZT111 ZPL” |
| 0:39 | Etykieta wyszła? Gotowe. | etykieta składa się z paczek, zieleń, GOTOWE |
| 0:41 | Nie działa z żadnym komputerem? Gniazdo albo płyta główna mogą być uszkodzone. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | trzy komputery po kolei, paczki odbijają się od gniazda USB, kamera odjeżdża do zamkniętej drukarki, „płyta główna” wskazuje bok obudowy (obok liniowy znak układu scalonego), plansza serwisu |

## Fakty

- FEED + CANCEL przez 2 s = wydruk etykiet z ustawieniami drukarki i sieci (brief serii wg User Guide),
- DATA miga na zielono, gdy drukarka odbiera dane,
- ZT111 ma złącze USB typu B z tyłu, pod złączem szeregowym (rysunek Zebry „Connect the Printer to Power”),
- port drukarki USB w Windows ma nazwę USB001 (kolejne USB002…), LPT1 to dawny port równoległy,
- etykiety z ustawieniami pokazują przykładowe wartości; okna na monitorze są celowo zwykłe, nie kopiują Windows ani programu Zebry.

## Tytuł i tagi

`tytul.txt`. Opis: `opis-youtube.txt`. Napisy: `napisy-pl.srt`.

**YouTube:** opublikowany 20.12.2026: https://youtu.be/Ub_bOPA2Vic, miniatura: `miniatura.jpg` (zbliżenie kabla USB wysuniętego z gniazda).
