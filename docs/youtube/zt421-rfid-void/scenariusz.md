# Zebra ZT421 RFID drukuje „VOID” na każdej etykiecie

**Zlecenie:** Jakub, 21.12.2026 – seria „jedna usterka = jeden film” na ZT411 i ZT421 (port zaakceptowanego filmu `zt231r-rfid-void`).
**Dlaczego ta usterka:** drukarka RFID drukuje „VOID”, gdy nie zapisała chipa w etykiecie; instrukcja Zebry wymienia jako przyczyny nieskalibrowane etykiety, nieobsługiwany typ chipa, zakłócenia od innych czytników i uszkodzony czytnik RFID.
**Format:** 55,5 s, 1920×1080, 60 kl./s, kompozycja `zt421-rfid-void` (`wideo/src/zt411/Rfid.tsx`, eksport `Zt421RfidVoid`, wspólny zestaw `wideo/src/zt411/Zestaw.tsx`, model `wideo/src/zt411/model.ts` w wersji `'ZT421'` z częściami serii). Ta sama choreografia co ZT411 (`zt411-rfid-void`); ZT421 ma komorę szerszą o 6,7 cm, kadry ogólne są odsunięte o 12%. Etykiety RFID w obu filmach mają 100 mm szerokości (chip i antena są takie same).
**Lektor:** `lektor.mp3` (gotowy). Muzyka: utwór `rfid411` (120 BPM, 64 s), cięcia w `muzyka.json` – na początku sceny 4 (15,5 s → 16 s źródła) i sceny 9 (43,5 s → 46 s źródła), żeby koniec filmu wypadł na naturalny koniec utworu; krótka cisza tuż przed uderzeniem napisu VOID; montaż `wideo/scripts/zt-dzwiek.py <katalog utworów> zt421-rfid-void`. Efekty: `../zt231-*/efekty/`, `../zt-efekty/`, `../opaski-efekty/`.
**Render:** `wideo/scripts/zt-podglad.sh zt411/Rfid <katalog>`, potem `zt231-render.sh <paczka> <katalog gotowych> zt421-rfid-void zebra-zt421-rfid-void` (albo całość: `zt-final.sh <katalog> <gotowe> zt411/Rfid`); podgląd: `SERWIS=<paczka> FILM=zt421-rfid-void ./scripts/zt231-arkusz.sh <arkusz.jpg> 30`.
**Źródła:** ZT411/ZT421 User Guide (Zebra): RFID Issues, RFID Menu (RFID Test, RFID Calibrate, RFID Program Position), Performing Manual Sensor Calibration.

## Pomysł na ruch (jak w ZT231R: prześwietlenie)

- przez kadr jedzie skośne pasmo z białymi brzegami; w paśmie drukarka jest płaskim, niebieskoszarym szkicem na granatowym tle, a w etykietach widać to, czego normalnie nie widać: chip z anteną dipolową,
- pasmo odsłania każdą następną scenę (przejazd przez cały kadr) i staje tam, gdzie mówi lektor: na etykiecie VOID (chip bez zapisu), na trzech etykietach (dwa chipy są, w trzeciej nie ma), na module RFID pod torem etykiet,
- w scenie kalibracji RFID pasmo wypełnia cały kadr: obudowa i głowica są zdjęte, etykieta cofa się i szuka miejsca, aż chip stanie nad anteną (płaska płytka w rynnie tuż za wałkiem, ścieżka widoczna tylko w prześwietleniu); fale z anteny, potem zielone zalanie od chipa,
- kolory zalewają kadr od konkretnego punktu: czerwony od wiszącej etykiety VOID, żółty od etykiety „nie odrywaj”, zielony od chipa nad anteną i od ekranu po RFID Test, czerwony w scenie „nie pomogło”,
- oderwane etykiety spadają przed drukarkę i kładą się na podłodze (nic nie znika w jednej klatce); obce czytniki RFID to schemat 2D obok drukarki, ich fale najpierw sięgają jej boków, potem czytniki odjeżdżają i fale szarzeją,
- menu leci planszami ekranu ZT421: Print › Sensors › Manual Calibration (z talią kroków kalibracji), potem karta RFID › RFID Calibrate i RFID › RFID Test z odczytem i zapisem OK.

## Sceny

| Czas | Lektor |
|---|---|
| 0:00 | Czy twoja Zebra ZT421 RFID drukuje napis „VOID” na każdej etykiecie? |
| 0:06 | To znaczy, że drukarka nie zapisała chipa w etykiecie i oznacza ją jako nieudaną. |
| 0:10 | Najpierw etykiety. W każdej musi być chip RFID w standardzie Gen 2. |
| 0:15 | Potem kalibracja etykiet: Menu, Print, Sensors, Manual Calibration. |
| 0:20 | Teraz kalibracja RFID. Naciśnij FEED, niech wysunie się jedna etykieta. Nie odrywaj jej. |
| 0:27 | Wejdź w menu RFID i wybierz RFID Calibrate. Drukarka sama znajdzie miejsce, w którym chip leży nad anteną. |
| 0:33 | Sprawdź wynik w RFID Test. Odczyt OK i zapis OK? Gotowe. |
| 0:38 | Napis dalej jest? Zamknij pokrywę i odsuń od drukarki inne czytniki RFID. |
| 0:43 | Nie pomogło? Moduł RFID wymaga naprawy. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. |

## Fakty

- RFID Issues: „The printer voids every label” – przyczyna: drukarka nie jest skalibrowana do używanych etykiet → ręczna kalibracja czujników (Performing Manual Sensor Calibration, w menu: Print › Sensors › Manual Calibration); albo etykiety z nieobsługiwanym typem chipa: „These printers support only Gen 2 RFID labels”,
- RFID Issues: brak komunikacji z czytnikiem RFID (uszkodzony czytnik albo luźne połączenie) → serwis; zakłócenia RF → „Move the printer away from fixed RFID readers or other RF sources” i „Make sure that the media door is closed at all times during RFID programming”,
- RFID Menu › RFID Calibrate: drukarka przesuwa etykiety i sama ustala pozycję programowania, element anteny i moc odczytu/zapisu; przed kalibracją: etykiety RFID założone, drukarka skalibrowana, głowica zamknięta, wysunięta co najmniej jedna etykieta; sąsiednich etykiet nie zdejmować, a część etykiet ma wystawać z przodu, bo drukarka cofa je w czasie kalibracji (dlatego „nie odrywaj jej”),
- RFID Menu › RFID Test: drukarka próbuje odczytać i zapisać chip, etykieta się nie przesuwa; wynik na ekranie,
- RFID Menu › RFID Program Position: przy pozycji „B…” drukarka cofa etykietę przed programowaniem – w filmie widać to jako cofanie etykiety w prześwietleniu,
- położenie anteny: instrukcja nie podaje wymiarów; w filmie to płaska płytka pod torem etykiet tuż za wałkiem (od strony rolki), bez wymyślonych detali, opisana tylko jako „antena” / „moduł RFID”,
- ekrany RFID Calibrate i RFID Test są narysowane jak w ZT231R (instrukcja ZT411 pokazuje je tylko jako obrazki); lista karty RFID wg tabeli RFID Menu.

## Tytuł i tagi

`tytul.txt`. Opis: `opis-youtube.txt`. Napisy: `napisy-pl.srt`.
