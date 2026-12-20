# Zebra ZT111 drukuje puste etykiety. Drukarka czy komputer?

**Zlecenie:** Jakub, 19.12.2026 – seria „jedna usterka = jeden film” o drukarkach ZT231 i ZT111.
**Dlaczego ta usterka:** pusta etykieta może oznaczać błąd w komputerze, brak taśmy barwiącej albo awarię głowicy; test bez komputera od razu zawęża przyczynę.
**Format:** 53,5 s, 1920×1080, 60 kl./s, kompozycja `zt111-puste-etykiety` (`wideo/src/zt231/Puste.tsx`, model wspólny dla ZT231 i ZT111).
**Lektor:** ElevenLabs „Piotr”, eleven_v4, 1,25×, −14 LUFS. Muzyka: ElevenLabs Music, 120 BPM, utwór „puste”, cięcia w `muzyka.json`, montaż `wideo/scripts/zt-dzwiek.py`. Efekty: `../zt-efekty/`, `../zt231-*/efekty/`, `../zt111-dioda/efekty/`, `../opaski-efekty/`.
**Render:** `wideo/scripts/zt231-render.sh`; podgląd: `wideo/scripts/zt-podglad.sh Puste <katalog>`, potem `zt231-arkusz.sh` i `zt-kadry.mjs`.
**Źródła:** ZT111 User Guide (Zebra): test z przyciskiem CANCEL, próba zadrapania etykiety, zakładanie taśmy barwiącej.

## Pomysł na ruch (ten sam styl, własny motyw)

- puste etykiety wychodzą w ciszy, aż cały kadr robi się biały; „PUSTE” jest najpierw ledwie ciemniejsze od tła, potem czarne,
- sceny zmienia etykieta przejeżdżająca z góry na dół przez cały kadr: najpierw pusta, potem z tekstem, z rysą, z czarną taśmą, na końcu w całości zadrukowana,
- każda rzecz zostawia w bieli czarny ślad: wydruk testu, rysa paznokciem, taśma barwiąca dociśnięta do etykiety,
- rysa jest najpierw jasnym rowkiem; na etykiecie termicznej ciemnieje, na zwykłej zostaje jasna,
- czerwony = test też pusty, zielony = drukarka sprawna i „GOTOWE”, żółty = etykieta termiczna i podejrzenie głowicy.

## Sceny

| Czas | Lektor |
|---|---|
| 0:00 | Czy twoja Zebra ZT111 wysuwa etykiety, ale wszystkie są puste? |
| 0:04 | Zrób test bez komputera. Wyłącz drukarkę, przytrzymaj CANCEL i włącz ją. Puść, kiedy zgaśnie pierwsza dioda. |
| 0:12 | Wyszła etykieta pełna tekstu? Drukarka jest sprawna. Szukaj błędu w komputerze, w sterowniku albo w projekcie etykiety. |
| 0:19 | Test też jest pusty? Sprawdź, czy etykiety potrzebują taśmy barwiącej. Zadrap jedną paznokciem. |
| 0:25 | Została ciemna kreska? To etykieta termiczna, drukuje bez taśmy. |
| 0:29 | Nie ma kreski? Załóż taśmę. Barwiąca strona musi dotykać etykiety. |
| 0:33 | Przeciągnij ją pod głowicą, nawiń na gilzę i opuść dźwignię, aż się zablokuje. |
| 0:38 | Tekst jest na etykiecie? Gotowe. |
| 0:41 | Dalej pusto? Głowica albo jej kabel mogą być uszkodzone. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. |

## Fakty (ZT111 User Guide)

- test: wyłączona drukarka, przytrzymany CANCEL, włączenie; CANCEL puszcza się, kiedy zgaśnie pierwsza dioda,
- wydruk testu pełny tekstu = drukarka sprawna, błędu trzeba szukać w komputerze, sterowniku albo projekcie etykiety,
- ciemna kreska po zadrapaniu = etykieta termiczna, drukuje bez taśmy; brak kreski = potrzebna taśma barwiąca,
- barwiąca strona taśmy musi dotykać etykiety; taśma idzie pod głowicą na gilzę, dźwignia musi się zablokować.

Wydruk testu ma nazwy i kolejność ustawień z tabeli „Configuration Report Listing” w instrukcji serwisowej Zebra ZD421/ZD621 (ten sam system co w ZT111); wartości są przykładowe. Na przekroju taśma jest grubsza i bardziej wygięta niż w rzeczywistości.

## Tytuł

Zebra ZT111 drukuje puste etykiety. Drukarka czy komputer?

**YouTube:** opublikowany 20.12.2026: https://youtu.be/9y8Q0CE8Kow, miniatura: `miniatura.jpg` (zbliżenie pustych etykiet wychodzących z drukarki).
