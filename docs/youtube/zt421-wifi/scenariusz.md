# Zebra ZT421 bez Wi-Fi: co znaczy migająca dioda NETWORK

**Zlecenie:** Jakub, 20.12.2026 – seria „jedna usterka = jeden film” na ZT411 i ZT421 (port filmu `zt231-wifi`).
**Dlaczego ta usterka:** drukarka nie mówi wprost, dlaczego nie łączy się z Wi-Fi; kolor i miganie diody NETWORK wskazują etap, na którym utknęła, więc wiadomo, co sprawdzić.
**Format:** 53 s, 1920×1080, 60 kl./s, kompozycja `zt421-wifi` (`wideo/src/zt411/Wifi.tsx`, eksport `Zt421Wifi`, wspólny zestaw `wideo/src/zt411/Zestaw.tsx`, model `wideo/src/zt411/model.ts` w wersji `'ZT421'`). Ta sama choreografia co ZT411 (`zt411-wifi`); ZT421 jest szersza (kadry ogólne liczone od prawego boku, router stoi o tyle dalej, kadry z drukarką na środku odsunięte).
**Lektor:** `lektor.mp3` (gotowy). Muzyka: utwór `wifi`, cięcia w `muzyka.json` (do sceny 9 utwór gra bez cięć, od stałej czerwieni w 40,5 s skok do 48 s utworu: dołek pod czerwień, pełne wejście pod adres serwisu, ostatni odcinek kończy się naturalnym wygaszeniem), montaż `wideo/scripts/zt-dzwiek.py <katalog utworów> zt421-wifi`.
**Render:** `wideo/scripts/zt-podglad.sh zt411/Wifi <katalog>`, potem `zt231-render.sh <paczka> <katalog gotowych> zt421-wifi zebra-zt421-wifi` (albo całość: `zt-final.sh <katalog> <gotowe> zt411/Wifi`); podgląd: `SERWIS=<paczka> FILM=zt421-wifi ./scripts/zt231-arkusz.sh <arkusz.jpg> 30`.
**Źródła:** ZT411/ZT421 User Guide (Zebra): dioda NETWORK przy Wi-Fi, menu Connection (Networks › Reset Network), antena Wi-Fi z tyłu (opcja), tryb chroniony (Protected Mode) w nowszym oprogramowaniu.

## Pomysł na ruch (jak w ZT231)

Jeden motyw: łuki zasięgu. Wychodzą z diody NETWORK w jej rytmie, a kadr ma jej kolor.

- łuki z diody wypełniają kadr, potem lecą w stronę routera i urywają się w połowie drogi; „WI-FI” gaśnie w całości,
- trzy łuki to trzy etapy: czerwony, żółty, zielony; drugi i trzeci szarzeją, bo drukarka utknęła,
- czerwone miganie: fale szukają sieci; nazwa z routera i z drukarki porównana znak po znaku, różni się jedna litera,
- żółte miganie: pierwszy łuk stoi, drugi w każdej sekundzie próbuje wejść i spada; obok hasło i rodzaj zabezpieczeń,
- zielone miganie: do routera dochodzi jeden łuk z trzech; po zbliżeniu dochodzi drugi; fala przenosi kamerę na tył, antena (lekko przechylona i wykręcona) obraca się i staje prosto, z jej czubka wychodzą łuki,
- menu: po każdym dotknięciu z wybranego wiersza wychodzą łuki; bez resetu dalej świeci tylko pierwszy,
- tryb chroniony: łuki zatrzymują się przed kłódką i ruszają dopiero po haśle,
- zielony bez migania: trzy pełne łuki stoją, „GOTOWE”, drukarka drukuje,
- stały czerwony: łuki układają się i po kolei spadają; kamera leci do anteny z tyłu, z której otwiera się scena końcowa.

Kolejne sceny wchodzą falami z diody (dwa pierścienie i pełne koło). Tło miga łagodnie: zmienia się odcień koloru, najwyżej dwie zmiany na sekundę.

Dołożone tylko w tym filmie (w `Wifi.tsx`, nie w modelu ani w dodatkach serii): łuki, porównanie nazw, karty hasła i zabezpieczeń, dokręcanie anteny (antena z modelu ZT411 jest prętem na przegubie bez gwintu, więc dokręcenie pokazuje obrót, przechył i dosunięcie do płyty). Karty i łuki to umowne nakładki, nie ekrany drukarki; kłódka jest wspólna z `zt411/Siec.tsx`. „Magazyn” to przykładowa nazwa sieci.

## Sceny

| Czas | Lektor |
|---|---|
| 0:00 | Czy twoja Zebra ZT421 nie łączy się z Wi-Fi? |
| 0:04 | Popatrz na diodę NETWORK. Pokazuje, na którym etapie drukarka utknęła. |
| 0:08 | Miga na czerwono? Szuka sieci. Sprawdź nazwę sieci (ESSID). Musi się zgadzać co do litery. |
| 0:13 | Miga na żółto? Znalazła sieć, ale nie może się zalogować. Sprawdź hasło i rodzaj zabezpieczeń. |
| 0:19 | Miga na zielono? Jest połączona, ale sygnał jest słaby. Przysuń ją bliżej routera i dokręć antenę. |
| 0:26 | Po każdej zmianie wybierz Connection, Networks, Reset Network. Bez tego nic się nie zmieni. |
| 0:31 | Ustawienia są zablokowane? Nowsze drukarki mają tryb chroniony. Najpierw trzeba ustawić w nich hasło. |
| 0:37 | Dioda świeci na zielono i już nie miga? Gotowe. |
| 0:40 | Świeci na czerwono bez przerwy? Moduł Wi-Fi może być uszkodzony. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. |

## Fakty

- NETWORK przy Wi-Fi: miga na czerwono = szuka sieci, miga na żółto = loguje się, miga na zielono = połączona, słaby sygnał, świeci na zielono = mocny sygnał, świeci na czerwono = błąd modułu,
- antena Wi-Fi (opcja) jest z tyłu drukarki, na płycie złącz; tył w modelu jest uproszczony, więc z bliska pokazujemy tylko płytę złącz i antenę,
- po zmianie ustawień: menu Connection › Networks › Reset Network (z potwierdzeniem),
- nowsze oprogramowanie ma tryb chroniony: zmiany ustawień wymagają najpierw ustawienia hasła.

## Tytuł i tagi

`tytul.txt`. Opis: `opis-youtube.txt`. Napisy: `napisy-pl.srt`.
