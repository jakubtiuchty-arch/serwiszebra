# Zebra ZT231R drukuje „VOID” na każdej etykiecie

**Zlecenie:** seria „jedna usterka = jeden film” dla ZT231 i ZT111 (Jakub, 19.12.2026).
**Dlaczego ta usterka:** VOID wygląda jak błąd wydruku, a oznacza niezapisany chip RFID; zwykle pomaga kalibracja.
**Format:** 56 s, 1920×1080, 60 kl./s, kompozycja `zt231r-rfid-void` (`wideo/src/zt231/Rfid.tsx`, eksport `Zt231rRfidVoid`).
**Lektor:** ElevenLabs „Piotr”, eleven_v4, 1,25× (angielskie komunikaty z ekranu 1,0×, `lektor-nazwy.py`), −14 LUFS. Muzyka: ElevenLabs Music, 120 BPM, utwór „rfid”, cięcia w `muzyka.json`, montaż `wideo/scripts/zt-dzwiek.py`. Efekty: ElevenLabs (`../zt-efekty/`, `../zt111-dioda/efekty/`, `../zt231-*/efekty/`, `../opaski-efekty/`).
**Podgląd:** `wideo/scripts/zt-podglad.sh Rfid <katalog>`, potem `SERWIS=<paczka> node scripts/zt-kadry.mjs zt231r-rfid-void <wynik.jpg> <klatki>`.
**Źródła:** ZT231 User Guide (Zebra): RFID Calibrate, RFID Test, Manual Calibration; ekrany narysowane wg instrukcji.

## Pomysł na ruch (ten sam styl, własny motyw)

- motyw to prześwietlenie: przez kadr jedzie pionowe pasmo, w którym drukarka jest płaskim szkicem, a w etykietach widać chip i antenę,
- pasmo odsłania każdą następną scenę; za nim jest już nowy obraz,
- w scenach 2, 3 i 9 pasmo zatrzymuje się na tym, o czym mowa, w scenie 6 wypełnia cały kadr,
- bez poświaty: w paśmie zmienia się tylko kolor i to, co widać.

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZT231R drukuje napis „VOID” na każdej etykiecie? | Co pół sekundy wychodzi i spada etykieta z nadrukiem VOID. Czerwień z etykiety, wielkie VOID, etykiety spadają dalej. |
| 0:05 | To znaczy, że drukarka nie zapisała chipa w etykiecie i oznacza ją jako nieudaną. | Pasmo staje na etykiecie i pokazuje chip z anteną. Potem dwie czerwone kreski przekreślają etykietę. |
| 0:10 | Najpierw etykiety. W każdej musi być chip RFID w standardzie Gen 2. | Trzy etykiety w pustej przestrzeni. Pasmo sprawdza je po kolei: dwie mają chip, trzecia nie. Trzecia odwraca się i ma już chip. |
| 0:15 | Potem kalibracja etykiet: Menu, Print, Sensors, Manual Calibration. | Lot przez menu: Print, Sensors, Manual Calibration, talia kroków kalibracji. |
| 0:20 | Teraz kalibracja RFID. Naciśnij FEED, niech wysunie się jedna etykieta. Nie odrywaj jej. | Przycisk FEED, jedna etykieta wysuwa się z drukarki. Żółty kadr przy „nie odrywaj jej”. |
| 0:27 | Wejdź w menu RFID i wybierz RFID Calibrate. Drukarka sama znajdzie miejsce, w którym chip leży nad anteną. | Menu RFID, RFID Calibrate. Pasmo wypełnia kadr: etykieta cofa się i przesuwa nad anteną, aż chip staje dokładnie nad nią; zieleń z tego miejsca. |
| 0:33 | Sprawdź wynik w RFID Test. Odczyt OK i zapis OK? Gotowe. | RFID Test: odczyt i zapis z zielonymi znakami. GOTOWE, etykiety mają zwykły nadruk. |
| 0:38 | Napis dalej jest? Zamknij pokrywę i odsuń od drukarki inne czytniki RFID. | Pokrywa się zamyka. Dwa obce czytniki (schemat 2D) odjeżdżają od drukarki razem ze swoimi falami. |
| 0:44 | Nie pomogło? Moduł RFID wymaga naprawy. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | Czerwień, pasmo staje na module RFID. Pasmo odsłania planszę serwisu. |

## Fakty

- VOID = drukarka nie zapisała chipa w etykiecie i oznaczyła ją jako nieudaną,
- etykiety muszą mieć chip RFID w standardzie Gen 2,
- najpierw kalibracja etykiet (Menu, Print, Sensors, Manual Calibration), potem RFID Calibrate: wysunąć jedną etykietę przyciskiem FEED i jej nie odrywać,
- RFID Test pokazuje osobno odczyt i zapis,
- przy dalszych błędach zamknąć pokrywę i odsunąć inne czytniki i anteny RFID.

## Do sprawdzenia

- lista pozycji w menu RFID to nazwy ustawień drukarek Zebra, bez wartości; kolejność warto porównać z prawdziwą ZT231R,
- ekran pokazuje ikony zwykłej ZT231; model drukarki nie ma napisu ZT231R.

**YouTube:** opublikowany 21.12.2026: https://youtu.be/hZ0JlZRQGaw (nowy lektor „er ef aj di”, 59 s; pierwsza wersja z 20.12, M2BpJZ5DjU0, jest prywatna), miniatura: `miniatura.jpg` (zbliżenie etykiety z nadrukiem VOID).
