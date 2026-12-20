# Zebra ZT111 bez Wi-Fi: co znaczy migająca dioda NETWORK

**Zlecenie:** seria filmów o usterkach ZT111, jedna usterka = jeden film.
**Dlaczego ta usterka:** ZT111 nie ma ekranu, więc o Wi-Fi mówi tylko dioda NETWORK: jej kolor i to, czy miga.
**Format:** 53,5 s, 1920×1080, 60 kl./s, kompozycja `zt111-wifi` (`wideo/src/zt231/Wifi.tsx`, `Zt111Wifi`; model wspólny `model.ts` w wersji `'ZT111'`).
**Lektor:** `lektor.mp3`, 1,25×, −14 LUFS. Muzyka: utwór „wifi”, cięcia w `muzyka.json`, montaż w `wideo/scripts/zt-dzwiek.py`.
**Render:** `wideo/scripts/zt231-render.sh`; podgląd: `wideo/scripts/zt-podglad.sh Wifi <katalog>`, potem `zt231-arkusz.sh` i `zt-kadry.mjs`.
**Źródła:** ZT111 User Guide (Zebra): diody przy połączeniu Wi-Fi.

## Pomysł na ruch

Jeden motyw: łuki zasięgu. Wychodzą z diody NETWORK w jej rytmie, a kadr ma jej kolor.

- łuki z diody wypełniają kadr, potem lecą w stronę routera i urywają się w połowie drogi; „WI-FI” gaśnie w całości,
- trzy łuki to trzy etapy: czerwony, żółty, zielony; drugi i trzeci szarzeją, bo drukarka utknęła,
- czerwone miganie: fale szukają sieci; nazwa z routera i z drukarki porównana znak po znaku, różni się jedna litera,
- żółte miganie: pierwszy łuk stoi, drugi w każdej sekundzie próbuje wejść i spada; obok hasło i rodzaj zabezpieczeń,
- zielone miganie: do routera dochodzi jeden łuk z trzech; po zbliżeniu dochodzi drugi, po dokręceniu anteny trzeci,
- komputer: zmiany wpisywane w oknie ustawień, łuki szarzeją i zastępuje je kabel USB,
- tryb chroniony: łuki zatrzymują się przed kłódką i ruszają dopiero po haśle,
- zielony bez migania: trzy pełne łuki stoją, „GOTOWE”,
- stały czerwony: łuki układają się i po kolei spadają; kamera leci do anteny z tyłu.

Kolejne sceny wchodzą falami z diody (dwa pierścienie i pełne koło). Tło miga łagodnie: zmienia się odcień koloru, najwyżej dwie zmiany na sekundę.

Nowe w filmie (w `Wifi.tsx`, nie w modelu): łuki, porównanie nazw, karty hasła i zabezpieczeń. To umowne nakładki, nie ekrany drukarki; kłódka jest wspólna z `Siec.tsx`. „Magazyn” to przykładowa nazwa sieci.

## Sceny

| Czas | Lektor |
|---|---|
| 0:00 | Czy twoja Zebra ZT111 nie łączy się z Wi-Fi? |
| 0:03 | Popatrz na ostatnią diodę, NETWORK. Pokazuje, na którym etapie drukarka utknęła. |
| 0:09 | Miga na czerwono? Szuka sieci. Nazwa sieci (ESSID) musi się zgadzać co do litery. |
| 0:14 | Miga na żółto? Znalazła sieć, ale nie może się zalogować. Sprawdź hasło i rodzaj zabezpieczeń. |
| 0:20 | Miga na zielono? Jest połączona, ale sygnał jest słaby. Przysuń ją bliżej routera i dokręć antenę. |
| 0:26 | Te ustawienia zmienisz z komputera. Na czas konfiguracji podłącz drukarkę kablem USB. |
| 0:31 | Ustawienia są zablokowane? Nowsze drukarki mają tryb chroniony. Najpierw trzeba ustawić w nich hasło. |
| 0:37 | Dioda świeci na zielono i już nie miga? Gotowe. |
| 0:41 | Świeci na czerwono bez przerwy? Moduł Wi-Fi może być uszkodzony. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. |

## Fakty (ZT111 User Guide)

- NETWORK przy Wi-Fi: miga na czerwono = szuka sieci, miga na żółto = loguje się, miga na zielono = połączona, słaby sygnał, świeci na zielono = mocny sygnał, świeci na czerwono = błąd modułu,
- antena jest z tyłu drukarki,
- ZT111 nie ma ekranu: ustawienia Wi-Fi zmienia się z komputera.

## Tytuł

Zebra ZT111 bez Wi-Fi: co znaczy migająca dioda NETWORK

Opis: `opis-youtube.txt`. Napisy: `napisy-pl.srt`.

**Tagi:** zebra zt111 wifi, zebra zt111 nie łączy się z wifi, zebra zt111 konfiguracja wifi, zebra zt111 essid, zebra zt111 network miga, zebra zt111 hasło wifi, zebra zt111 antena, drukarka zebra nie łączy się z wi-fi

**YouTube:** opublikowany 20.12.2026: https://youtu.be/K5W20UkfDig, miniatura: `miniatura.jpg` (zbliżenie panelu z czerwoną diodą NETWORK).
