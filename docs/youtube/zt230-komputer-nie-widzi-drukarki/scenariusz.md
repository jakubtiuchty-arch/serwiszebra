# Zebra ZT230: komputer nie widzi drukarki

**Zlecenie:** seria „jedna usterka = jeden film” na ZT220 i ZT230.
**Dlaczego ta usterka:** jedna z najczęstszych usterek po podłączeniu kablem USB: sama drukarka działa, a zawodzi droga do komputera (kabel, rozgałęziacz, brak sterownika).
**Format:** 59 s, 1920×1080, 60 kl./s, kompozycja `zt230-komputer-nie-widzi-drukarki` (`wideo/src/zt231/Komputer200.tsx`, eksport `Zt230KomputerNieWidziDrukarki`, zestawy `Zestaw.tsx` i `Zestaw200.tsx`, model `model.ts` + `obudowa200.ts`, wersja `'ZT230'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> Komputer200`; lista filmów serii: `node scripts/zt-seria.mjs` (pisze `src/zt231/Seria.ts`).
**Źródła:** ZT220/ZT230 User Guide (Zebra): etykieta z ustawieniami (FEED + CANCEL), podłączanie kablem USB, instalacja programem Zebra Setup Utilities, tabela „drukarka nie jest widoczna w komputerze”.

## Pomysł na ruch

- motyw: droga kabla; drukarka stoi po prawej, komputer po lewej, a między nimi leży jeden kabel USB, po którym jeździ kamera
- przerwa w drodze jest przerwą w obrazie: kadr pęka pionowo na kawałki, a każdy kawałek przesuwa się w górę albo w dół, więc kabel się nie zgadza
- wszystko za pierwszym pęknięciem, licząc od drukarki, jest czerwone: tyle komputer jeszcze nie widzi
- każda czynność z filmu domyka kolejne pęknięcie i przesuwa jasną stronę dalej w stronę komputera
- tył drukarki pokazuje się wewnątrz pęknięcia: szczelina się rozsuwa, a komputer i drukarka zostają po obu stronach
- na końcu jedno pęknięcie wraca, tym razem przy samej drukarce, i odsłania gniazdo USB

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy komputer nie widzi twojej drukarki Zebra ZT230, podłączonej kablem USB? | wielkie ZT230 za drukarką; po lewej drukarka znika z listy, kadr pęka, część z komputerem robi się czerwona i opada; kamera jedzie wzdłuż kabla do pustej listy |
| 0:05,5 | Najpierw sprawdź samą drukarkę. Przytrzymaj FEED i CANCEL przez dwie sekundy. Wyszła etykieta z ustawieniami? Drukarka jest sprawna. | pęknięcia wyjeżdżają z kadru, zostaje sama drukarka z ekranem gotowości: FEED i CANCEL trzymane dwie sekundy, wychodzi etykieta z ustawieniami; drukarka zostaje po jasnej stronie |
| 0:14 | Wciśnij kabel USB z obu stron. Podłącz go prosto do komputera, bez rozgałęziacza. | w szczelinie tył drukarki, wtyczka wchodzi do końca; drugi koniec wychodzi z rozgałęziacza i jedzie prosto do komputera, a jasna strona razem z nim; rozgałęziacz odjeżdża |
| 0:19,5 | Dalej nic? Brakuje sterownika. Wyłącz drukarkę i odłącz kabel. | przy komputerze zostaje ostatnie pęknięcie i czerwień: BRAK STEROWNIKA nad monitorem; w szczelinie wyłącznik i odłączany kabel, ekran drukarki gaśnie |
| 0:24 | Zainstaluj na komputerze program Zebra Setup Utilities. Znajdziesz go na naszej stronie, w zakładce Sterowniki. | strona serwis-zebry.pl/sterowniki, przycisk pobierania, otwiera się Zebra Setup Utilities i czerwień spływa z monitora |
| 0:29 | Teraz podłącz kabel i włącz drukarkę. Powinna sama pojawić się na liście. | w szczelinie kabel wraca do gniazda i włącza się drukarka, na ekranie logo Zebry; kamera jedzie kablem do komputera, drukarka pojawia się na liście |
| 0:33,5 | Nie ma jej? Kliknij instalację nowej drukarki. Wybierz swój model i port USB. | drukarka znowu znika i wraca czerwień; Install New Printer, model ZT230, port USB, wpis wskakuje na listę |
| 0:39 | Wydrukuj etykietę testową. DATA miga na zielono? Dane dochodzą do drukarki. | strona testowa ze sterownika jedzie kablem jako etykieta, DATA miga na zielono, drukarka drukuje |
| 0:44 | Etykieta wyszła? Gotowe. | zielone zalanie kwadratami jak na odświeżanym ekranie, wielkie GOTOWE |
| 0:46,5 | Komputer dalej jej nie widzi? Uszkodzone może być gniazdo w drukarce. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | kadr pęka jeszcze raz, tuż przy drukarce; w szczelinie gniazdo USB w czerwonej ramce, plansza serwisu |

## Fakty

- FEED i CANCEL trzymane razem dwie sekundy w gotowości drukują etykietę z ustawieniami
- kabel USB ma siedzieć do końca z obu stron i iść prosto do komputera, bez rozgałęziacza
- przed instalacją sterownika drukarkę się wyłącza i odłącza kabel, podłącza się ją dopiero po instalacji programu
- instalacja nowej drukarki w Zebra Setup Utilities: przycisk Install New Printer, model, port USB
- gdy dane dochodzą, miga dioda DATA
- gdy drukarki dalej nie widać na dobrym kablu i z dobrym sterownikiem, uszkodzone może być gniazdo USB
