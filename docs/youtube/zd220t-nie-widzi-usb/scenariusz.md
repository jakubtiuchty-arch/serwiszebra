# Zebra ZD220t: komputer nie widzi drukarki podłączonej kablem USB

**Zlecenie:** seria „jedna usterka = jeden film” na ZD220d, ZD220t, ZD230d i ZD230t.
**Dlaczego ta usterka:** drukarka świeci na zielono i wygląda na sprawną, a komputer jej nie znajduje; zwykle winny jest niedociśnięty albo za długi kabel, rozgałęziacz lub sterownik zainstalowany w złej kolejności.
**Format:** 61 s, 1920×1080, 60 kl./s, kompozycja `zd220t-nie-widzi-usb` (`wideo/src/zd220/NieWidziUsb.tsx`, eksport `Zd220tNieWidziUsb`, zestaw `wideo/src/zd220/Zestaw.tsx`, model `wideo/src/zd220/model.ts`, wersja `'ZD220t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `ZT_KAT=zd220 wideo/scripts/zt-final.sh <katalog> <gotowe> zd220/NieWidziUsb`; lista filmów serii: `ZT_KAT=zd220 node scripts/zt-seria.mjs` (pisze `src/zd220/Seria.ts`).
**Źródła:** ZD200 Series User Guide (Zebra), wersja termotransferowa: podłączanie portu USB, kolejność instalacji programu Zebra Setup Utilities, wydruk testowy, dioda STATUS, zalecana długość kabla USB.

## Pomysł na ruch

- film prowadzi sygnał biegnący po kablu USB: niebieska kropla z komputera wraca czerwona albo gaśnie przy wtyczce, na końcu płyną zielone krople i drukarka drukuje
- otwarcie: nazwa ZD220t za drukarką od pierwszej klatki, komputer pyta, odpowiedź wraca czerwona, czerwone zalanie z nazwą ZD220t
- tył drukarki: wtyczki dociskane po kolei, przelot wzdłuż kabla od drukarki do komputera
- kolejność pokazana numerami przy sprzęcie: 1 sterownik, 2 drukarka
- zielone zalanie i GOTOWE pół sekundy po starcie sceny 9, białe krople gasnące na uszkodzonym gnieździe w scenie 10
- okna programów to prawdziwe zrzuty Zebra Setup Utilities i sterownika (`docs/youtube/zd220-okna/`), z wpisaną nazwą modelu; strona Sterowniki to zrzut serwis-zebry.pl

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy komputer nie widzi twojej drukarki Zebra ZD220t, podłączonej kablem USB? | drukarka, komputer i monitor, za drukarką wielki napis ZD220t od pierwszej klatki; na monitorze Zebra Setup Utilities z pustą listą; sygnał idzie do drukarki i wraca czerwony; czerwone zalanie z białym napisem ZD220t; tył drukarki z niedociśniętą wtyczką, podpis „kabel USB” |
| 0:06,5 | Zacznij od kabla. Wciśnij go do końca z obu stron: w drukarkę i w komputer. | wtyczka wciśnięta do końca w drukarkę, przelot wzdłuż kabla, wtyczka wciśnięta w komputer, sygnał rusza |
| 0:11,5 | Omiń rozgałęziacz i spróbuj innego kabla. Najlepiej krótkiego, do dwóch metrów. | kabel wychodzi z rozgałęziacza i wchodzi prosto do komputera; długi kabel odjeżdża, wchodzi krótki, wymiar „do 2 m” |
| 0:16,5 | Dalej nic? Winny bywa sterownik. Ważna jest kolejność: najpierw sterownik, potem drukarka. | czerwone BRAK POŁĄCZENIA; prawdziwe okno Windows „Properties → Driver” (Unknown, Not available) w czerwonej ramce; numer 1 przy monitorze, strzałka i numer 2 przy drukarce |
| 0:22,5 | Wyłącz drukarkę i odłącz kabel USB. | przytrzymany przycisk zasilania, dioda gaśnie; z tyłu kabel USB wychodzi z gniazda |
| 0:25,5 | Zainstaluj na komputerze program Zebra Setup Utilities. Znajdziesz go na naszej stronie, w zakładce Sterowniki. | prawdziwe okno Zebra Setup Utilities, potem nasza strona serwis-zebry.pl/sterowniki, przewinięcie do programu i kliknięcie „Pobierz” |
| 0:31 | Teraz podłącz kabel i włącz drukarkę. Powinna sama pojawić się na liście. | wtyczka wchodzi do gniazda, przycisk zasilania, dioda zielona; w Zebra Setup Utilities pojawia się drukarka, zielona ramka |
| 0:35,5 | Nie ma jej? Kliknij instalację nowej drukarki. Wybierz swój model i port USB. | pusta lista w czerwonej ramce, kliknięcie „Install New Printer”, prawdziwe okno „Printer Options”: ramki na nazwie modelu i porcie USB001 |
| 0:41 | Wydrukuj etykietę testową. Dioda miga na zielono? Dane dochodzą do drukarki. | „Open Printer Tools” → okno „Tools” → „Print configuration label” → „Send”; zielone krople na kablu, dioda miga na zielono |
| 0:46 | Etykieta wyszła? Gotowe. | etykieta wychodzi, zielone zalanie i GOTOWE na słowie „gotowe” |
| 0:48,5 | Komputer dalej jej nie widzi? Uszkodzone może być gniazdo w drukarce. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | czerwone tło: sygnał gaśnie na gnieździe USB, wtyczka wychodzi, zbliżenie gniazda; plansza serwisu |

## Fakty

- najpierw instaluje się program Zebra Setup Utilities, potem podłącza kabel USB i włącza drukarkę
- wydruk testowy z programu potwierdza połączenie
- STATUS miga na zielono, gdy drukarka odbiera dane
- zalecana długość kabla USB: do ok. 1,8 m (lektor: do dwóch metrów)
- przytrzymanie przycisku zasilania 4–9 s wyłącza drukarkę; po włączeniu dioda świeci na żółto w czasie testu, potem na zielono
