# Zebra GC420d: zamiast etykiet drukują się rzędy liter i cyfr

**Zlecenie:** seria „jedna usterka = jeden film” na GK420d, GK420t, GC420d i GC420t.
**Dlaczego ta usterka:** z drukarki wychodzą rzędy przypadkowych znaków, a etykieta na ekranie wygląda dobrze; najczęściej to przypadkowo włączony tryb diagnostyczny albo niewłaściwy sterownik.
**Format:** 59,5 s, 1920×1080, 60 kl./s, kompozycja `gc420d-drukuje-znaki` (`wideo/src/gk420/DrukujeZnaki.tsx`, eksport `Gc420dDrukujeZnaki`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'GC420d'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> gk420/DrukujeZnaki`; lista filmów serii: `ZT_KAT=gk420 node scripts/zt-seria.mjs` (pisze `src/gk420/Seria.ts`).
**Źródła:** instrukcje GK420d, GK420t, GC420d i GC420t (Zebra): tryb diagnostyczny DUMP włączany przyciskiem FEED przy uruchamianiu, wyjście przez wyłączenie i włączenie, polecenia ZPL, sterowniki Zebry, Zebra Setup Utilities.

## Pomysł na ruch

- motyw: równe rzędy znaków na taśmie jadącej na widza, które na końcu zamieniają się w zwykłą etykietę
- otwarcie: pod wielką nazwą modelu z wylotu od razu wychodzą rzędy liter i cyfr, czerwone zalanie i SAME ZNAKI
- tryb DUMP pokazany jak w rzeczywistości: znak i pod nim jego kod szesnastkowy
- drugi raz na etykietach widać polecenia ZPL (^XA, ^FO, ^XZ), których drukarka nie wykonała
- dwa zielone zalania z GOTOWE: po wyłączeniu trybu i po zmianie sterownika

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra GC420d zamiast etykiet drukuje rzędy przypadkowych liter i cyfr? | wielka nazwa modelu, z wylotu wychodzą rzędy znaków, zbliżenie na wydruk; czerwone zalanie i SAME ZNAKI |
| 0:06 | To może być tryb diagnostyczny. Drukarka wypisuje w nim dane, które dostaje, zamiast drukować etykiety. | żółte zalanie TRYB DUMP; krople danych z komputera i rzędy znaków z wylotu, podpisy „znak” i „kod znaku” |
| 0:12 | Ten tryb łatwo włączyć przypadkiem. Wystarczy trzymać przycisk wysuwu przy włączaniu. | przycisk wysuwu wciśnięty, a w tej samej chwili włącznik z tyłu przełączony na włączony |
| 0:17 | Wyłącz drukarkę przełącznikiem z tyłu i odczekaj pół minuty. Włącz ją i nie dotykaj przycisku. | włącznik z tyłu wyłączony, pierścień odlicza 30 sekund, włącznik włączony; dioda żółta, potem zielona, przycisk przekreślony |
| 0:23 | Wyślij etykietę jeszcze raz. Wygląda dobrze? Gotowe. | kliknięcie wydruku w sterowniku, wychodzi zwykła etykieta, zielone zalanie i GOTOWE |
| 0:27 | Dalej są same znaki? Sterownik wysyła polecenia, których drukarka nie rozumie. | czerwone zalanie i znowu znaki; krople od sterownika i polecenia ZPL na etykietach |
| 0:32 | W komputerze wybierz sterownik Zebry do swojego modelu. Sterownik innej drukarki się nie nadaje. | na monitorze sterownik z nazwą modelu w ramce, potem sterownik innej drukarki przekreślony |
| 0:37,5 | Nie pomogło? Usuń drukarkę z komputera i zainstaluj ją od nowa, programem z naszej strony. | Zebra Setup Utilities: usunięcie drukarki, instalacja od nowa, zakładka Sterowniki na serwis-zebry.pl |
| 0:43 | Etykieta wygląda tak jak na ekranie komputera? Gotowe. | drukarka i monitor obok siebie: etykieta z wylotu i ta na ekranie w zielonych ramkach; zielone zalanie i GOTOWE |
| 0:46,5 | Dalej drukuje znaki? Uszkodzony może być kabel albo elektronika. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | czerwone tło, znowu znaki; tył drukarki, podpisy „kabel USB” i „elektronika”; plansza serwisu |

## Fakty

- przycisk FEED trzymany przy włączaniu uruchamia tryb diagnostyczny DUMP: drukarka wypisuje odebrane znaki i ich kody szesnastkowe
- wyjście z trybu: wyłączyć i włączyć drukarkę
- po włączeniu dioda świeci na żółto w czasie testu, potem na zielono
- polecenia innego języka drukarka drukuje jako tekst; sterownik musi być do tego modelu
