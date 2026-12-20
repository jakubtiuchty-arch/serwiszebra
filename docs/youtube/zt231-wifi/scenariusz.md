# Zebra ZT231 nie łączy się z Wi-Fi? Sprawdź kolor diody NETWORK

**Zlecenie:** seria filmów o usterkach ZT231, jedna usterka = jeden film.
**Dlaczego ta usterka:** przy Wi-Fi sama dioda NETWORK mówi kolorem i miganiem, na czym drukarka stanęła, ale bez instrukcji nikt tego nie odczyta.
**Format:** 53,5 s, 1920×1080, 60 kl./s, kompozycja `zt231-wifi` (`wideo/src/zt231/Wifi.tsx`, `Zt231Wifi`; model wspólny `model.ts` w wersji `'ZT231'`).
**Lektor:** `lektor.mp3`, 1,25×, −14 LUFS. Muzyka: utwór „wifi”, cięcia w `muzyka.json`, montaż w `wideo/scripts/zt-dzwiek.py`.
**Render:** `wideo/scripts/zt231-render.sh`; podgląd: `wideo/scripts/zt-podglad.sh Wifi <katalog>`, potem `zt231-arkusz.sh` i `zt-kadry.mjs`.
**Źródła:** [ZT231 User Guide](https://docs.zebra.com/us/en/printers/industrial/zt231-industrial-printer-user-guide.html) (Zebra): diody przy połączeniu Wi-Fi, menu Connection.

## Pomysł na ruch

Jeden motyw: łuki zasięgu. Wychodzą z diody NETWORK w jej rytmie, a kadr ma jej kolor.

- łuki z diody wypełniają kadr, potem lecą w stronę routera i urywają się w połowie drogi; „WI-FI” gaśnie w całości,
- trzy łuki to trzy etapy: czerwony, żółty, zielony; drugi i trzeci szarzeją, bo drukarka utknęła,
- czerwone miganie: fale szukają sieci; nazwa z routera i z drukarki porównana znak po znaku, różni się jedna litera,
- żółte miganie: pierwszy łuk stoi, drugi w każdej sekundzie próbuje wejść i spada; obok hasło i rodzaj zabezpieczeń,
- zielone miganie: do routera dochodzi jeden łuk z trzech; po zbliżeniu dochodzi drugi, po dokręceniu anteny trzeci,
- menu: po każdym dotknięciu z ekranu wychodzą łuki; bez resetu dalej świeci tylko pierwszy,
- tryb chroniony: łuki zatrzymują się przed kłódką i ruszają dopiero po haśle,
- zielony bez migania: trzy pełne łuki stoją, „GOTOWE”,
- stały czerwony: łuki układają się i po kolei spadają; kamera leci do anteny z tyłu.

Kolejne sceny wchodzą falami z diody (dwa pierścienie i pełne koło). Tło miga łagodnie: zmienia się odcień koloru, najwyżej dwie zmiany na sekundę.

Nowe w filmie (w `Wifi.tsx`, nie w modelu): łuki, porównanie nazw, karty hasła i zabezpieczeń. To umowne nakładki, nie ekrany drukarki; kłódka jest wspólna z `Siec.tsx`. „Magazyn” to przykładowa nazwa sieci.

## Sceny

| Czas | Lektor |
|---|---|
| 0:00 | Czy twoja Zebra ZT231 nie łączy się z Wi-Fi? |
| 0:04 | Popatrz na diodę NETWORK. Pokazuje, na którym etapie drukarka utknęła. |
| 0:08 | Miga na czerwono? Szuka sieci. Sprawdź nazwę sieci (ESSID). Musi się zgadzać co do litery. |
| 0:14 | Miga na żółto? Znalazła sieć, ale nie może się zalogować. Sprawdź hasło i rodzaj zabezpieczeń. |
| 0:20 | Miga na zielono? Jest połączona, ale sygnał jest słaby. Przysuń ją bliżej routera i dokręć antenę. |
| 0:26 | Po każdej zmianie wybierz Connection, Networks, Reset Network. Bez tego nic się nie zmieni. |
| 0:31 | Ustawienia są zablokowane? Nowsze drukarki mają tryb chroniony. Najpierw trzeba ustawić w nich hasło. |
| 0:37 | Dioda świeci na zielono i już nie miga? Gotowe. |
| 0:41 | Świeci na czerwono bez przerwy? Moduł Wi-Fi może być uszkodzony. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. |

## Fakty (ZT231 User Guide)

- NETWORK przy Wi-Fi: miga na czerwono = szuka sieci, miga na żółto = loguje się, miga na zielono = połączona, słaby sygnał, świeci na zielono = mocny sygnał, świeci na czerwono = błąd modułu,
- antena jest z tyłu drukarki,
- po zmianie ustawień: Menu › Connection › Networks › Reset Network.

## Tytuł

Zebra ZT231 nie łączy się z Wi-Fi? Sprawdź kolor diody NETWORK

Opis: `opis-youtube.txt`. Napisy: `napisy-pl.srt`.

**Tagi:** zebra zt231 wifi, zebra zt231 nie łączy się z wifi, zebra zt231 wi-fi konfiguracja, zebra zt231 essid, zebra zt231 reset network, zebra zt231 dioda network, zebra zt231 hasło wifi, drukarka etykiet wifi nie łączy

**YouTube:** opublikowany 20.12.2026: https://youtu.be/kdZZLiCzcyg, miniatura: `miniatura.jpg` (zbliżenie anteny Wi-Fi z tyłu drukarki).
