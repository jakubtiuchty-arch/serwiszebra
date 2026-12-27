# Zebra GC420t: komputer nie widzi drukarki podłączonej kablem USB

**Zlecenie:** seria „jedna usterka = jeden film” na GK420d, GK420t, GC420d i GC420t.
**Dlaczego ta usterka:** drukarka świeci na zielono i wygląda na sprawną, a komputer jej nie znajduje; zwykle winny jest niedociśnięty albo za długi kabel, rozgałęziacz lub sterownik zainstalowany w złej kolejności.
**Format:** 1:00,5 s, 1920×1080, 60 kl./s, kompozycja `gc420t-nie-widzi-usb` (`wideo/src/gk420/NieWidziUsb.tsx`, eksport `Gc420tNieWidziUsb`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'GC420t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> gk420/NieWidziUsb`; lista filmów serii: `ZT_KAT=gk420 node scripts/zt-seria.mjs` (pisze `src/gk420/Seria.ts`).
**Źródła:** instrukcje GK420d, GK420t, GC420d i GC420t (Zebra): podłączanie kabla USB, kolejność: sterownik, potem drukarka, wydruk testowy, kody diody, włącznik z tyłu, program Zebra Setup Utilities.

## Pomysł na ruch

- film prowadzi sygnał biegnący po kablu USB: niebieska kropla z komputera wraca czerwona albo gaśnie przy wtyczce, na końcu płyną zielone krople i drukarka drukuje
- otwarcie: komputer pyta, odpowiedź wraca czerwona, lista drukarek w Zebra Setup Utilities jest pusta, czerwone zalanie i BRAK POŁĄCZENIA
- tył drukarki: wtyczki dociskane po kolei, przelot wzdłuż kabla od drukarki do komputera
- wszystkie okna to prawdziwe zrzuty Zebra Setup Utilities i sterownika z nazwą modelu z filmu
- zielone zalanie i GOTOWE pół sekundy po starcie sceny 10

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy komputer nie widzi twojej drukarki Zebra GC420t, podłączonej kablem USB? | wielka nazwa modelu od pierwszej klatki; sygnał idzie do drukarki i wraca czerwony, pusta lista drukarek na monitorze; czerwone zalanie i BRAK POŁĄCZENIA |
| 0:05,5 | Zacznij od kabla. Wciśnij go do końca z obu stron: w drukarkę i w komputer. | tył drukarki: wtyczka USB wciśnięta do końca, przelot wzdłuż kabla, wtyczka wciśnięta w komputer, sygnał rusza |
| 0:10,5 | Omiń rozgałęziacz i spróbuj innego kabla. Najlepiej krótkiego, do dwóch metrów. | kabel wychodzi z rozgałęziacza i wchodzi prosto do komputera; długi kabel odjeżdża, wchodzi krótki, wymiar „do 2 m” |
| 0:15,5 | Dalej nic? Winny bywa sterownik. Ważna jest kolejność: najpierw sterownik, potem drukarka. | na monitorze prawdziwe okno sterownika z nazwą modelu; kolejność: 1 sterownik, 2 drukarka |
| 0:21,5 | Wyłącz drukarkę i odłącz kabel USB. | włącznik z tyłu przełączony, dioda gaśnie; kabel USB wychodzi z gniazda drukarki |
| 0:24,5 | Zainstaluj na komputerze program Zebra Setup Utilities. Znajdziesz go na naszej stronie, w zakładce Sterowniki. | Zebra Setup Utilities, potem zakładka Sterowniki na serwis-zebry.pl i kliknięcie pobierania |
| 0:30 | Teraz podłącz kabel i włącz drukarkę. Powinna sama pojawić się na liście. | kabel wchodzi do gniazda, włącznik z tyłu, dioda żółta, potem zielona; drukarka sama pojawia się na liście |
| 0:34,5 | Nie ma jej? Kliknij instalację nowej drukarki. Wybierz swój model i port USB. | pusta lista, kliknięcie Install New Printer, okno z nazwą modelu i portem USB |
| 0:40 | Wydrukuj etykietę testową. Dioda miga na zielono? Dane dochodzą do drukarki. | etykieta testowa z okna Printer Tools, zielone krople na kablu, dioda miga na zielono |
| 0:45 | Etykieta wyszła? Gotowe. | etykieta wychodzi, zielone zalanie i GOTOWE |
| 0:47,5 | Komputer dalej jej nie widzi? Uszkodzone może być gniazdo w drukarce. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | czerwone tło: sygnał gaśnie na gnieździe USB, wtyczka wychodzi, zbliżenie gniazda; plansza serwisu |

## Fakty

- najpierw instaluje się sterownik, potem podłącza i włącza drukarkę
- włącznik jest z tyłu; po włączeniu dioda świeci na żółto w czasie testu, potem na zielono
- dioda miga na zielono, gdy drukarka odbiera dane
- drukarka ma USB; kabel najlepiej krótki, do dwóch metrów (praktyka serwisowa)
- wydruk testowy z Zebra Setup Utilities potwierdza połączenie
