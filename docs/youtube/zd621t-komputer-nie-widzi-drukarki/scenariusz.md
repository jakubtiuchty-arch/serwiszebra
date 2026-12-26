# Zebra ZD621t: komputer nie widzi drukarki podłączonej kablem USB

**Zlecenie:** seria „jedna usterka = jeden film” na ZD620d, ZD620t, ZD621d i ZD621t.
**Dlaczego ta usterka:** drukarka świeci na zielono i wygląda na sprawną, a komputer jej nie znajduje; zwykle winny jest niedociśnięty albo za długi kabel, rozgałęziacz lub sterownik zainstalowany w złej kolejności.
**Format:** 1:00,5 s, 1920×1080, 60 kl./s, kompozycja `zd621t-komputer-nie-widzi-drukarki` (`wideo/src/zd62x/KomputerNieWidziDrukarki.tsx`, eksport `Zd621tKomputerNieWidziDrukarki`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'ZD621t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> zd62x/KomputerNieWidziDrukarki`; lista filmów serii: `ZT_KAT=zd62x node scripts/zt-seria.mjs` (pisze `src/zd62x/Seria.ts`).
**Źródła:** ZD620 User Guide i ZD621 User Guide (Zebra): gniazdo USB z tyłu, kolejność instalacji (najpierw Zebra Setup Utilities, potem kabel i włączenie drukarki), instalacja nowej drukarki z wyborem modelu i portu, wydruk etykiety z ustawieniami z programu, dioda DATA, zalecana długość kabla USB.

## Pomysł na ruch

- film prowadzi sygnał biegnący po kablu USB: niebieska kropla z komputera wraca czerwona albo gaśnie przy luźnej wtyczce, na końcu płyną zielone krople, miga trzecia dioda i drukarka drukuje
- otwarcie: nazwa modelu przy drukarce, kamera odjeżdża na komputer, pusta lista drukarek w programie Zebry i czerwone zalanie z tej listy
- tył drukarki: wtyczki dociskane po kolei, przelot wzdłuż kabla od drukarki do komputera; długi kabel w pętlach odjeżdża razem z rozgałęziaczem
- kolejność pokazana numerami przy sprzęcie: 1 sterownik, 2 drukarka
- programy wyłącznie na prawdziwych zrzutach: Zebra Setup Utilities, instalator sterownika, ustawienia ZDesigner, strona ze sterownikami
- zielone zalanie i GOTOWE razem ze słowem lektora, białe krople gasnące na uszkodzonym gnieździe w ostatniej scenie

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy komputer nie widzi twojej drukarki Zebra ZD621t, podłączonej kablem USB? | nazwa modelu nad drukarką, kamera odjeżdża na komputer z pustą listą drukarek, sygnał wraca czerwony; czerwone zalanie z nazwą modelu; tył drukarki z niedociśniętą wtyczką, podpis „kabel USB” |
| 0:06 | Zacznij od kabla. Wciśnij go do końca z obu stron: w drukarkę i w komputer. | wtyczka wciśnięta do końca w drukarkę, przelot wzdłuż kabla, wtyczka wciśnięta w komputer, sygnał rusza |
| 0:11 | Omiń rozgałęziacz i spróbuj innego kabla. Najlepiej krótkiego, do dwóch metrów. | kabel wychodzi z rozgałęziacza i wchodzi prosto do komputera; długi kabel odjeżdża, wchodzi krótki, wymiar „do 2 m” |
| 0:16 | Dalej nic? Winny bywa sterownik. Ważna jest kolejność: najpierw sterownik, potem drukarka. | czerwone zalanie i BRAK POŁĄCZENIA; okno ustawień sterownika z nazwą modelu w ramce; numer 1 przy komputerze, strzałka i numer 2 przy drukarce |
| 0:22 | Wyłącz drukarkę i odłącz kabel USB. | przytrzymany przycisk zasilania, ekran i dioda gasną; z tyłu kabel USB wychodzi z gniazda |
| 0:25 | Zainstaluj na komputerze program Zebra Setup Utilities. Znajdziesz go na naszej stronie, w zakładce Sterowniki. | okno Zebra Setup Utilities, potem strona serwis-zebry.pl/sterowniki przewinięta do programu, kursor na przycisku pobierania |
| 0:30,5 | Teraz podłącz kabel i włącz drukarkę. Powinna sama pojawić się na liście. | wtyczka wchodzi do gniazda, przycisk zasilania włącza ekran, drukarka pojawia się na liście w programie w zielonej ramce |
| 0:35 | Nie ma jej? Kliknij instalację nowej drukarki. Wybierz swój model i port USB. | lista pusta w czerwonej ramce, kursor klika instalację nowej drukarki; w następnym oknie ramki na nazwie modelu i porcie USB |
| 0:40,5 | Wydrukuj etykietę testową. Miga trzecia dioda? Dane dochodzą do drukarki. | z programu wysłana etykieta z ustawieniami, zielone krople na kablu, zbliżenie rzędu diod: trzecia miga na zielono, dane dochodzą do drukarki |
| 0:45,5 | Etykieta wyszła? Gotowe. | etykieta wychodzi, zielone zalanie i GOTOWE |
| 0:48 | Komputer dalej jej nie widzi? Uszkodzone może być gniazdo w drukarce. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | czerwone tło: sygnał gaśnie na gnieździe USB, wtyczka wychodzi, zbliżenie gniazda; plansza serwisu |

## Fakty

- najpierw instaluje się program Zebra Setup Utilities (sterowniki), potem podłącza kabel USB i włącza drukarkę
- jeśli drukarka nie pojawi się na liście, instaluje się ją ręcznie: model i port USB
- etykieta z ustawieniami wysłana z programu potwierdza połączenie
- DATA (trzecia dioda) miga na zielono, gdy drukarka odbiera dane
- zalecana długość kabla USB: do ok. 1,8 m (lektor: do dwóch metrów)
- przytrzymanie przycisku zasilania 4–9 s wyłącza drukarkę
