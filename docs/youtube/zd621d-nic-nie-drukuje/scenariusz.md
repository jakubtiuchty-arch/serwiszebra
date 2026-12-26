# Zebra ZD621d: wysłana etykieta się nie drukuje

**Zlecenie:** seria „jedna usterka = jeden film” na ZD620d, ZD620t, ZD621d i ZD621t.
**Dlaczego ta usterka:** drukarka jest włączona i nie zgłasza błędu, a po wysłaniu etykiety nic się nie dzieje; trzecia dioda (dane) pokazuje, czy dane w ogóle docierają, czy drukarka ich nie rozumie, czy wydruk urwał się w połowie.
**Format:** 56,5 s, 1920×1080, 60 kl./s, kompozycja `zd621d-nic-nie-drukuje` (`wideo/src/zd62x/NicNieDrukuje.tsx`, eksport `Zd621dNicNieDrukuje`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'ZD621d'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> zd62x/NicNieDrukuje`; lista filmów serii: `ZT_KAT=zd62x node scripts/zt-seria.mjs` (pisze `src/zd62x/Seria.ts`).
**Źródła:** ZD620 User Guide i ZD621 User Guide (Zebra): etykieta z ustawieniami z przycisków wysuwu i anulowania (2 s), znaczenie diody DATA: zgaszona, miga na zielono, świeci na zielono, wybór portu i sterownika ZDesigner w wersji ZPL, wyłączanie przyciskiem zasilania.

## Pomysł na ruch

- film prowadzą zielone krople danych na kablu USB i trzecia dioda: ciemna, gdy krople gasną na luźnej wtyczce, migająca, gdy dochodzą, ale nic nie wychodzi, świecąca, gdy wydruk się urwał
- otwarcie: nazwa modelu przy drukarce i komputerze, krople dochodzą, wylot zostaje pusty, czerwone zalanie BRAK WYDRUKU
- test samej drukarki bez komputera: dwa przyciski w ramkach, wychodzi etykieta z ustawieniami
- żółte zalanie DANE BEZ WYDRUKU, dalej nazwa sterownika i litery ZPL w ramkach na prawdziwym oknie
- programy wyłącznie na prawdziwych zrzutach: ustawienia sterownika ZDesigner i okno instalatora z portem
- zielone zalanie i GOTOWE razem ze słowem lektora, na końcu czerwone tło z gniazdem USB i elektroniką

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy wysyłasz etykietę do drukarki Zebra ZD621d, a nic się nie drukuje? | nazwa modelu nad drukarką podłączoną do komputera, krople danych biegną po kablu, wylot pusty; czerwone zalanie BRAK WYDRUKU |
| 0:05,5 | Najpierw sprawdź samą drukarkę. Przytrzymaj przyciski wysuwu i anulowania przez dwie sekundy. Wyszła etykieta z ustawieniami? Drukarka jest sprawna. | panel: przyciski wysuwu i anulowania w ramkach, przytrzymane razem przez dwie sekundy; z wylotu wychodzi etykieta z ustawieniami, napis „drukarka sprawna” |
| 0:14 | Teraz wyślij etykietę z komputera i popatrz na trzecią diodę. Nie miga wcale? Dane nie docierają. | okno sterownika, kursor klika wydruk testowy, krople biegną do drukarki; zbliżenie rzędu diod: trzecia nie miga |
| 0:20 | Sprawdź kabel. W sterowniku wybierz port, do którego podłączona jest drukarka. | tył drukarki: wtyczka USB dociśnięta do końca; okno z listą portów, ramka na porcie USB, przelot kroplą po kablu z podpisem „port USB drukarki” |
| 0:24,5 | Miga na zielono, a nic nie wychodzi? Drukarka dostaje dane, ale ich nie rozumie. | trzecia dioda miga na zielono, wylot dalej pusty; żółte zalanie DANE BEZ WYDRUKU |
| 0:29,5 | Sprawdź sterownik. Ma być do twojego modelu, w wersji ZPL. | okno sterownika: ramka na nazwie modelu, potem zielona ramka na literach ZPL |
| 0:34 | Dioda świeci na zielono i nie miga? Wydruk urwał się w połowie. Wyłącz drukarkę, włącz ją i wyślij etykietę jeszcze raz. | trzecia dioda świeci bez migania, etykieta urwana w połowie kodu; przytrzymany przycisk zasilania, ekran gaśnie i wraca, etykieta wysłana jeszcze raz |
| 0:41,5 | Etykieta wyszła? Gotowe. | etykieta wychodzi cała, zielone zalanie i GOTOWE |
| 0:44 | Dalej nic? Uszkodzone może być gniazdo albo elektronika. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | czerwone tło: krople gasną na gnieździe USB, wtyczka wychodzi, podpisy „gniazdo USB” i „elektronika”; plansza serwisu |

## Fakty

- przyciski wysuwu i anulowania przytrzymane przez 2 sekundy drukują etykietę z ustawieniami, także bez komputera
- trzecia dioda (dane) miga na zielono, gdy drukarka odbiera dane
- trzecia dioda świeci na zielono bez migania, gdy odbiór danych się urwał
- w sterowniku wybiera się port, do którego podłączona jest drukarka
- sterownik ma być do tego modelu, w wersji ZPL
- przytrzymanie przycisku zasilania 4–9 s wyłącza drukarkę
