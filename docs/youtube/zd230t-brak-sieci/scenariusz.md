# Zebra ZD230t: podłączona kablem do sieci, a komputery jej nie widzą

**Zlecenie:** seria „jedna usterka = jeden film” na ZD220d, ZD220t, ZD230d i ZD230t.
**Dlaczego ta usterka:** ZD230 ma gniazdo sieciowe, ale nie ma ekranu, więc użytkownik nie wie, czy winny jest kabel, adres czy ustawienia; dwie diody przy gnieździe i wydruk raportu odpowiadają na to w minutę.
**Format:** 56 s, 1920×1080, 60 kl./s, kompozycja `zd230t-brak-sieci` (`wideo/src/zd220/BrakSieci.tsx`, eksport `Zd230tBrakSieci`, zestaw `wideo/src/zd220/Zestaw.tsx`, model `wideo/src/zd220/model.ts`, wersja `'ZD230t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `ZT_KAT=zd220 wideo/scripts/zt-final.sh <katalog> <gotowe> zd220/BrakSieci`; lista filmów serii: `ZT_KAT=zd220 node scripts/zt-seria.mjs` (pisze `src/zd220/Seria.ts`).
**Źródła:** ZD200 Series User Guide (Zebra), wersja termotransferowa: diody gniazda Ethernet, wydruk raportu konfiguracji przyciskiem FEED, adres IP i DHCP, tryb chroniony (Protected Mode) w drukarkach kupionych po 1 sierpnia 2025.

## Pomysł na ruch

- film prowadzą dwie małe diody gniazda sieciowego: gasną przy luźnej wtyczce, potem zielona świeci, żółta miga, a sygnał idzie dalej do routera i komputera
- otwarcie od gasnących diod: czerwone zalanie, BRAK SIECI
- stanowisko od tyłu: drukarka, router i komputer w jednym kadrze, widać wszystkie wtyczki
- adres jako rzecz do znalezienia: zielona ramka na raporcie, czerwona ramka na zerach, ten sam adres potem na monitorze
- tryb chroniony jako spokojny schemat: kartka kalendarza, przełączniki i kłódka z hasłem w kropkach
- zielone zalanie pół sekundy po starcie sceny 8, słowo GOTOWE razem z lektorem

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZD230t jest podłączona kablem do sieci, ale komputery jej nie widzą? | diody gniazda świecą, wtyczka się obluzowuje i gasną; czerwone zalanie i BRAK SIECI; od tyłu komputer, router i drukarka, sygnał gaśnie przy drukarce |
| 0:07 | Spójrz na dwie małe diody przy gnieździe z tyłu. Nie świecą? Drukarka nie widzi kabla. | zbliżenie gniazda: podpis „dwie diody”, diody nie świecą, sygnał gaśnie na wtyczce |
| 0:12 | Wciśnij kabel z obu stron, aż kliknie. Spróbuj też innego kabla i innego gniazda w routerze. | wtyczka klika w drukarce, przelot wzdłuż kabla, klika w routerze; inny kabel, potem inne gniazdo routera |
| 0:17,5 | Zielona świeci, a żółta miga? Kabel działa. | zielona świeci, żółta miga; odjazd: zielone krople biegną przez router do komputera, płytka powtarza stan diod |
| 0:21 | Teraz adres. Przytrzymaj przycisk ze strzałką i puść po pierwszym mignięciu. Wyjdzie raport z adresem drukarki. | przycisk ze strzałką w ramce, jedno mignięcie, puszczenie; wychodzi raport, adres w zielonej ramce |
| 0:27,5 | Same zera? Drukarka nie dostała adresu. W programie Zebry ustaw DHCP. | żółte tło: raport z samymi zerami w czerwonej ramce; program Zebra Setup Utilities, wybór DHCP, wpada adres |
| 0:33 | Nie możesz zmienić ustawień? Drukarki kupione po 1 sierpnia 2025 roku mają część opcji sieciowych wyłączoną. Najpierw ustaw hasło. | ustawienia wyłączone na monitorze; żółte tło: kartka kalendarza 1 sierpnia 2025, wyłączone opcje, kłódka i hasło w kropkach |
| 0:41,5 | Adres jest? Dodaj pod nim drukarkę w komputerze. Gotowe. | zielone zalanie: sygnał idzie do komputera, drukarka dodana pod adresem z raportu; GOTOWE i druk |
| 0:45,5 | Sieć dalej nie działa? Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | czerwone tło: diody gasną, sygnał nie dochodzi; plansza serwisu |

## Fakty

- obie diody zgaszone: brak połączenia; zielona świeci: 100 Mb/s; zielona świeci i żółta miga: 100 Mb/s i ruch w sieci
- przycisk FEED puszczony po pierwszym mignięciu drukuje raport konfiguracji
- DHCP jest ustawieniem domyślnym; same zera oznaczają, że drukarka nie dostała adresu
- drukarki kupione po 1 sierpnia 2025 wymagają ustawienia hasła, zanim da się zmienić ustawienia sieci
- gniazdo sieciowe mają ZD230d i ZD230t, ZD220 go nie ma
