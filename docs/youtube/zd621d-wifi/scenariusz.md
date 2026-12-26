# Zebra ZD621d: drukarka nie łączy się z Wi-Fi

**Zlecenie:** seria „jedna usterka = jeden film” na ZD620d, ZD620t, ZD621d i ZD621t.
**Dlaczego ta usterka:** drukarka z Wi-Fi ma jedną diodę, która kolorem i miganiem mówi, na którym etapie łączenia utknęła; bez tej wiedzy zmienia się hasło, choć winna jest nazwa sieci albo odległość od routera.
**Format:** 1:02 s, 1920×1080, 60 kl./s, kompozycja `zd621d-wifi` (`wideo/src/zd62x/Wifi.tsx`, eksport `Zd621dWifi`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'ZD621d'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> zd62x/Wifi`; lista filmów serii: `ZT_KAT=zd62x node scripts/zt-seria.mjs` (pisze `src/zd62x/Seria.ts`).
**Źródła:** ZD620 User Guide i ZD621 User Guide (Zebra): znaczenie diody NETWORK przy Wi-Fi: miga na czerwono (szuka sieci), na żółto (logowanie), na zielono (połączona, słaby sygnał), świeci na zielono i na czerwono, ustawienia sieci w Zebra Setup Utilities, dla ZD620 reset sieci w menu NETWORK, dla ZD621 opcje sieciowe wyłączone w drukarkach kupionych po 1 sierpnia 2025.

## Pomysł na ruch

- film prowadzą łuki znaku Wi-Fi: fale od routera, trzy etapy przy diodzie, nazwa sieci i hasło na łukach nad drukarką
- każdy etap zaczyna się przy piątej diodzie, a jej kolor rozchodzi się falą po całym kadrze: czerwony, żółty, zielony
- otwarcie: cały pokój z routerem, przeszkodą i drukarką, nazwa modelu nad nim, fale gasną po drodze
- różnica jednej litery w nazwie sieci pokazana na dwóch łukach jeden pod drugim
- słaby sygnał naprawiony ruchem: drukarka przejeżdża bliżej routera
- program wyłącznie na prawdziwym zrzucie Zebra Setup Utilities, kabel USB wciśnięty z tyłu
- scena ósma osobno dla ZD620 (reset sieci w menu) i ZD621 (data zakupu, wyłączone opcje, hasło)
- zielone zalanie i GOTOWE razem ze słowem lektora, na końcu rozsypany znak Wi-Fi na czerwonym tle

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZD621d nie łączy się z Wi-Fi? | nazwa modelu nad całym pokojem: router po lewej, przeszkoda, drukarka po prawej; fale od routera gasną na przeszkodzie; czerwone zalanie rozchodzi się falą od drukarki, BRAK WI-FI |
| 0:04,5 | Popatrz na ostatnią, piątą diodę. Pokazuje, na którym etapie drukarka utknęła. | zbliżenie rzędu diod, podpis „piąta dioda: sieć”; z diody wychodzą trzy łuki: 1 czerwony, 2 żółty, 3 zielony, dwa z nich przygasają |
| 0:09,5 | Nie świeci wcale? Twoja drukarka może nie mieć Wi-Fi. To opcja, nie ma jej każda sztuka. | piąta dioda ciemna; nad drukarką znak Wi-Fi, z którego łuki znikają i zostaje blady ślad, napis „Wi-Fi to opcja” |
| 0:15 | Miga na czerwono? Szuka sieci. Nazwa sieci musi się zgadzać co do litery. | piąta dioda miga na czerwono, czerwone zalanie falą z diody, SZUKA SIECI: fale z drukarki nie dochodzą do routera; dwa łuki z nazwą sieci w routerze i w drukarce, różnią się wielkością ostatniej litery, litera poprawiona |
| 0:20 | Miga na żółto? Znalazła sieć, ale nie może się zalogować. Sprawdź hasło i rodzaj zabezpieczeń. | piąta dioda miga na żółto, żółte zalanie falą, sieć znaleziona, BRAK LOGOWANIA; trzy łuki: sieć, hasło, zabezpieczenia WPA2 |
| 0:26 | Miga na zielono? Jest połączona, ale sygnał jest słaby. Przysuń ją bliżej routera. | piąta dioda miga na zielono, zielone zalanie falą, SŁABY SYGNAŁ: fale za przeszkodą są cienkie; drukarka jedzie bliżej routera i dostaje mocne fale |
| 0:31,5 | Sieć i hasło ustawisz z komputera, programem Zebra Setup Utilities. Podłącz na ten czas kabel USB. | okno Zebra Setup Utilities, kursor klika ustawienia łączności w ramce; z tyłu drukarki wtyczka USB wciśnięta do gniazda |
| 0:37 | Nie możesz zmienić ustawień? Drukarki kupione po 1 sierpnia 2025 roku mają część opcji sieciowych wyłączoną. Najpierw ustaw hasło. | kreator: klikanie DHCP bez skutku; żółte tło: kalendarz z 1 sierpnia 2025, karta opcji sieciowych z wyłączonymi przełącznikami, kłódka z hasłem, po ustawieniu hasła opcje się włączają |
| 0:46 | Dioda świeci na zielono i już nie miga? Gotowe. | piąta dioda przestaje migać i świeci na zielono; zielone zalanie falą z diody i GOTOWE, drukarka drukuje, po bokach rozchodzą się pełne fale |
| 0:49,5 | Świeci na czerwono bez przerwy? Karta Wi-Fi może być uszkodzona. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | piąta dioda świeci na czerwono bez przerwy; czerwone tło: znak Wi-Fi nad drukarką rozsypuje się, napis „uszkodzona karta Wi-Fi”; plansza serwisu |

## Fakty

- Wi-Fi to opcja: nie ma go każda sztuka
- piąta dioda (sieć) miga na czerwono, gdy drukarka szuka sieci, na żółto, gdy się loguje, na zielono, gdy jest połączona, ale sygnał jest słaby
- piąta dioda świeci na zielono bez migania, gdy drukarka jest połączona i sygnał jest mocny; świeci na czerwono przy błędzie
- nazwa sieci musi się zgadzać co do litery, wielka i mała litera to różnica
- sieć i hasło ustawia się w Zebra Setup Utilities, drukarka jest wtedy podłączona kablem USB
- ZD620: po zmianie ustawień trzeba zrobić reset sieci (menu NETWORK, RESET NETWORK), inaczej drukarka pamięta stare dane
- ZD621: w drukarkach kupionych po 1 sierpnia 2025 część opcji sieciowych jest wyłączona do czasu ustawienia hasła
