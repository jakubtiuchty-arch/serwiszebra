# Zebra ZD621d: drukarki nie widać w sieci (kabel sieciowy)

**Zlecenie:** seria „jedna usterka = jeden film” na ZD620d, ZD620t, ZD621d i ZD621t.
**Dlaczego ta usterka:** drukarka stoi na kablu sieciowym, świeci na zielono, a komputery jej nie znajdują; piąta dioda (sieć) od razu mówi, czy winny jest kabel, router, czy adres.
**Format:** 1:03 s, 1920×1080, 60 kl./s, kompozycja `zd621d-brak-sieci` (`wideo/src/zd62x/BrakSieci.tsx`, eksport `Zd621dBrakSieci`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'ZD621d'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> zd62x/BrakSieci`; lista filmów serii: `ZT_KAT=zd62x node scripts/zt-seria.mjs` (pisze `src/zd62x/Seria.ts`).
**Źródła:** ZD620 User Guide i ZD621 User Guide (Zebra): znaczenie diody NETWORK: zgaszona, czerwona, zielona (100 Mb/s), żółta (10 Mb/s), etykieta konfiguracji sieci z przycisków wysuwu i anulowania, ustawienia adresu w Zebra Setup Utilities (DHCP albo stały), dla ZD621 opcje sieciowe wyłączone w drukarkach kupionych po 1 sierpnia 2025.

## Pomysł na ruch

- film prowadzi piąta dioda: jej kolor zalewa cały kadr, a krople na kablu między drukarką, routerem i komputerem pokazują, dokąd sieć dociera
- otwarcie: nazwa modelu, zbliżenie rzędu diod, piąta gaśnie, czerwone zalanie BRAK SIECI
- tył drukarki i router: wtyczki dociskane z obu stron, inny kabel, inne gniazdo w routerze, zawsze widać całą drogę kabla
- adres drukarki na prawdziwej etykiecie sieciowej w ramce, potem same zera i DHCP
- programy wyłącznie na prawdziwych zrzutach: kreator Zebra Setup Utilities, okno portu TCP/IP, okno drukarek
- scena ósma osobno dla ZD620 (stały adres, maska, brama) i ZD621 (data zakupu, wyłączone opcje, hasło)
- zielone zalanie i GOTOWE razem ze słowem lektora, na końcu czerwone tło z gniazdem sieciowym

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twojej drukarki Zebra ZD621d nie widać w sieci? | nazwa modelu nad drukarką, w rzędzie diod piąta (sieć) świeci na zielono i gaśnie; czerwone zalanie BRAK SIECI |
| 0:04,5 | Spójrz na ostatnią, piątą diodę. Nie świeci? Drukarka nie czuje kabla. | błyski odliczają diody aż do piątej, podpis „piąta dioda: sieć”, dioda ciemna; z tyłu drukarki krople z routera gasną przy luźnej wtyczce |
| 0:09,5 | Wciśnij kabel z obu stron, aż kliknie: w gniazdo z tyłu drukarki i w router. Spróbuj też innego kabla. | wtyczka wciśnięta w gniazdo z tyłu drukarki, potem w router, krople ruszają; ciemny kabel wychodzi, wchodzi inny, biały |
| 0:16 | Świeci na czerwono? Kabel jest, ale sieć nie odpowiada. Spróbuj innego gniazda w routerze. | piąta dioda świeci na czerwono; czerwone zalanie, komputer, router i drukarka w jednym kadrze, napis „sieć nie odpowiada”; wtyczka przełożona do innego gniazda w routerze |
| 0:21,5 | Świeci na zielono albo na żółto? Kabel działa. | piąta dioda zielona, potem żółta; krople płyną od drukarki przez router do komputera, napis „kabel działa” |
| 0:25 | Teraz adres. Przytrzymaj przyciski wysuwu i anulowania przez dwie sekundy. Znajdziesz go na drugiej etykiecie. | przyciski wysuwu i anulowania przytrzymane razem przez dwie sekundy; wychodzą dwie etykiety, zielona ramka na adresie na drugiej |
| 0:31,5 | Same zera? Drukarka nie dostała adresu. W programie Zebry ustaw DHCP. | żółte zalanie: na etykiecie sieciowej same zera w czerwonej ramce; kreator Zebra Setup Utilities, kursor zaznacza DHCP |
| 0:37,5 | Nie możesz zmienić ustawień? Drukarki kupione po 1 sierpnia 2025 roku mają część opcji sieciowych wyłączoną. Najpierw ustaw hasło. | kreator: klikanie DHCP bez skutku; żółte tło: kalendarz z 1 sierpnia 2025, karta opcji sieciowych z wyłączonymi przełącznikami, kłódka z hasłem, po ustawieniu hasła opcje się włączają |
| 0:46,5 | Adres jest? Dodaj pod nim drukarkę w komputerze. Gotowe. | krople idą do komputera; w oknie portu wpisany adres drukarki, kliknięte OK, zielone zalanie i GOTOWE |
| 0:50,5 | Sieć dalej nie działa? Karta sieciowa może być uszkodzona. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | czerwone tło: krople gasną na gnieździe sieciowym, wtyczka wychodzi, podpis „gniazdo sieciowe”; plansza serwisu |

## Fakty

- piąta dioda (sieć): zgaszona to brak kabla lub połączenia, czerwona to błąd sieci, zielona to 100 Mb/s, żółta to 10 Mb/s
- przyciski wysuwu i anulowania przytrzymane przez 2 sekundy drukują dwie etykiety; na drugiej są ustawienia sieci z adresem
- same zera w adresie: drukarka nie dostała adresu, ustawia się DHCP w Zebra Setup Utilities
- ZD620: stały adres wymaga podania adresu, maski i bramy
- ZD621: w drukarkach kupionych po 1 sierpnia 2025 część opcji sieciowych jest wyłączona do czasu ustawienia hasła
- drukarkę dodaje się w komputerze jako port TCP/IP pod jej adresem
