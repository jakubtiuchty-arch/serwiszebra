# Zebra ZT230: nie łączy się z Wi-Fi

**Zlecenie:** seria „jedna usterka = jeden film” na ZT220 i ZT230.
**Dlaczego ta usterka:** drukarki z kartą Wi-Fi tracą sieć po zmianie hasła, routera albo miejsca; dioda NETWORK mówi, na którym etapie łączenia drukarka stoi.
**Format:** 52 s, 1920×1080, 60 kl./s, kompozycja `zt230-wifi` (`wideo/src/zt231/Wifi200.tsx`, eksport `Zt230Wifi`, zestawy `Zestaw.tsx` i `Zestaw200.tsx`, model `model.ts` + `obudowa200.ts`, wersja `'ZT230'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> Wifi200`; lista filmów serii: `node scripts/zt-seria.mjs` (pisze `src/zt231/Seria.ts`).
**Źródła:** ZT220/ZT230 User Guide (Zebra): znaczenie diody NETWORK w sieci bezprzewodowej, menu NETWORK w ZT230 (ESSID, RESET NETWORK), konfiguracja przez Zebra Setup Utilities.

## Pomysł na ruch

- motyw: fale zasięgu; od routera idą łuki znaku Wi-Fi, grube w środku i zwężone na końcach, słabsze z odległością i za przeszkodą
- każdy etap łączenia zaczyna się przy tej samej diodzie w tym samym miejscu kadru, a jej kolor rozchodzi się łukami po całym obrazie
- miganie diody zaczyna się dokładnie wtedy, gdy wychodzi z niej fala
- trzy etapy to trzy łuki przy diodzie: czerwony, żółty, zielony
- nazwa sieci, hasło i zabezpieczenia są napisane na łukach nad drukarką, razem tworzą znak Wi-Fi
- tył drukarki z anteną i kartą Wi-Fi odsłania fala, a zbliżenia gniazd wchodzą w ćwiartkach z rogu kadru

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZT230 nie łączy się z Wi-Fi? | ZT230 od pierwszej klatki; fale idą od routera, za przeszkodą słabną i gasną przed drukarką, „brak połączenia z Wi-Fi” |
| 0:03,5 | Popatrz na ostatnią diodę, NETWORK. Pokazuje, na którym etapie drukarka utknęła. | panel, dioda NETWORK w tym samym miejscu, przy niej trzy łuki 1, 2, 3; „utknęła na jednym z nich” |
| 0:09 | Miga na czerwono? Szuka sieci. Nazwa sieci (ESSID) musi się zgadzać co do litery. | czerwona fala z migającej diody, SZUKA SIECI; nad drukarką dwa łuki: router Magazyn-A, drukarka Magazyn-a, mała litera poprawia się na wielką, „co do litery” |
| 0:14 | Miga na żółto? Znalazła sieć, ale nie może się zalogować. Sprawdź hasło i rodzaj zabezpieczeń. | żółta fala, „sieć znaleziona”, BRAK LOGOWANIA; nad drukarką trzy łuki: sieć, hasło, zabezpieczenia WPA2 |
| 0:20 | Miga na zielono? Jest połączona, ale sygnał jest słaby. Przysuń ją bliżej routera i dokręć antenę. | zielona fala, „połączona”, SŁABY SYGNAŁ; drukarka podjeżdża do routera, z tyłu antena dokręcona do oporu |
| 0:26 | Sieć i hasło ustawisz z komputera, programem Zebra Setup Utilities. Podłącz na ten czas kabel USB. | monitor z prawdziwym oknem Zebra Setup Utilities (ZT230), klik „Configure Printer Connectivity”; w ćwiartce kabel USB wchodzi w gniazdo |
| 0:31,5 | Po każdej zmianie zrób reset sieci. Bez tego drukarka pamięta stare dane. | menu na ekranie drukarki: NETWORK, na końcu RESET NETWORK i przycisk RESET; łuk nad drukarką: stare dane, nazwa Magazyn-a z błędną literą na czerwono |
| 0:36 | Dioda świeci na zielono i już nie miga? Gotowe. | zielona fala, NETWORK świeci bez przerwy, „NETWORK już nie miga”, GOTOWE |
| 0:39,5 | Świeci na czerwono bez przerwy? Karta Wi-Fi może być uszkodzona. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | czerwona fala, NETWORK świeci na czerwono bez przerwy; karta Wi-Fi z tyłu w ramce; plansza serwisu |

## Fakty

- NETWORK w sieci Wi-Fi: miga na czerwono = drukarka szuka sieci, miga na żółto = loguje się, miga na zielono = połączona, słaby sygnał, świeci na zielono = połączona, silny sygnał, świeci na czerwono = błąd
- ESSID to nazwa sieci; wielkość liter ma znaczenie
- nazwy sieci i hasła nie wpisuje się na ekranie drukarki (ESSID jest tam tylko do podglądu), tylko programem Zebra Setup Utilities, z drukarką podłączoną inną drogą, na przykład przez USB
- po zmianie ustawień sieci potrzebny jest reset sieci; w ZT230 pozycja RESET NETWORK w menu NETWORK
- Magazyn-A i WPA2 to dane przykładowe
