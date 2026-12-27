# Zebra GK420t: drukarka świeci na zielono, a wysłane etykiety się nie drukują

**Zlecenie:** seria „jedna usterka = jeden film” na GK420d, GK420t, GC420d i GC420t.
**Dlaczego ta usterka:** drukarka wygląda na gotową, a zadania z komputera znikają; film pokazuje, jak odróżnić brak danych (kabel, port) od danych, których drukarka nie rozumie (sterownik).
**Format:** 56,5 s, 1920×1080, 60 kl./s, kompozycja `gk420t-nic-nie-drukuje` (`wideo/src/gk420/NicNieDrukuje.tsx`, eksport `Gk420tNicNieDrukuje`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'GK420t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> gk420/NicNieDrukuje`; lista filmów serii: `ZT_KAT=gk420 node scripts/zt-seria.mjs` (pisze `src/gk420/Seria.ts`).
**Źródła:** instrukcje GK420d, GK420t, GC420d i GC420t (Zebra): jedno mignięcie przycisku FEED = wydruk konfiguracji, dioda miga na zielono podczas odbioru danych, języki ZPL i EPL, tryb odklejania.

## Pomysł na ruch

- motyw: krople danych z komputera do drukarki, za każdym razem znikające w innym miejscu: na luźnej wtyczce, w drukarce, na odklejaku
- dioda zawsze pokazuje, czy dane dochodzą: świeci spokojnie albo miga na zielono
- otwarcie: dioda zielona, kliknięcie wydruku na monitorze, krople dochodzą i nic nie wychodzi, czerwone zalanie i BRAK WYDRUKU
- żółte zalanie DANE BEZ WYDRUKU, gdy dane dochodzą, a drukarka ich nie rozumie
- zielone zalanie i GOTOWE ok. 0,6 s po starcie sceny 8

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra GK420t świeci na zielono, a wysłane etykiety się nie drukują? | wielka nazwa modelu, dioda świeci na zielono, kliknięcie wydruku w sterowniku, krople płyną do drukarki i nic nie wychodzi; czerwone zalanie i BRAK WYDRUKU |
| 0:06 | Najpierw sprawdź samą drukarkę. Przytrzymaj przycisk wysuwu i puść po pierwszym mignięciu. Wyszła etykieta z ustawieniami? Drukarka jest sprawna. | przytrzymany przycisk wysuwu, jedno mignięcie, wychodzi etykieta z konfiguracją, napis „drukarka sprawna” |
| 0:15 | Teraz wyślij etykietę z komputera i popatrz na diodę. Nie miga wcale? Dane nie docierają. | wydruk z komputera; dioda nie miga, krople giną na luźnej wtyczce USB, „dane nie docierają” |
| 0:21 | Sprawdź kabel. W sterowniku wybierz port, do którego podłączona jest drukarka. | wtyczka wciśnięta do końca, w oknie instalacji wybrany port USB drukarki |
| 0:25,5 | Miga na zielono, a nic nie wychodzi? Drukarka dostaje dane, ale ich nie rozumie. | dioda miga na zielono, krople dochodzą, z wylotu nic; żółte zalanie DANE BEZ WYDRUKU |
| 0:30,5 | Sprawdź sterownik. Ma być do twojego modelu, w wersji ZPL albo EPL. | na monitorze pasek sterownika z nazwą modelu, potem tablice ZPL albo EPL |
| 0:36 | Masz odklejak? Drukarka może czekać, aż zabierzesz etykietę. Zdejmij ją z podkładu. | drukarka z odklejakiem: podkład zawraca na krawędzi, odklejona etykieta czeka w żółtej ramce i zostaje zabrana |
| 0:41,5 | Etykieta wyszła? Gotowe. | zielone zalanie i GOTOWE, etykiety wychodzą jedna za drugą |
| 0:44 | Dalej nic? Uszkodzone może być gniazdo albo elektronika. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | czerwone tło: krople gasną na gnieździe USB, wtyczka wychodzi, podpisy „gniazdo USB” i „elektronika”; plansza serwisu |

## Fakty

- przytrzymanie przycisku FEED do pierwszego mignięcia drukuje etykietę konfiguracji
- dioda miga na zielono, gdy drukarka odbiera dane
- drukarka rozumie języki ZPL i EPL; sterownik musi być do tego modelu
- z odklejakiem drukarka czeka z następną etykietą na zabranie poprzedniej
