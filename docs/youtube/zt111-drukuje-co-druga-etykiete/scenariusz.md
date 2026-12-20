# Zebra ZT111 drukuje na przerwie między etykietami. Kalibracja

**Zlecenie:** Jakub, 19.12.2026 – seria „jedna usterka = jeden film” o drukarkach ZT231 i ZT111.
**Dlaczego ta usterka:** drukarka pomija etykiety albo drukuje na przerwie, a przyczyną jest najczęściej brak kalibracji czujnika, nie awaria.
**Format:** 55,5 s, 1920×1080, 60 kl./s, kompozycja `zt111-drukuje-co-druga-etykiete` (`wideo/src/zt231/CoDruga.tsx`, ta sama choreografia dla ZT231 i ZT111, sceny 3–6 osobne).
**Lektor:** ElevenLabs „Piotr”, eleven_v4, 1,25×, −14 LUFS. Muzyka: ElevenLabs Music, 120 BPM, utwór „codruga”, cięcia w `muzyka.json`, montaż `wideo/scripts/zt-dzwiek.py`. Efekty: `../zt-efekty/`, `../zt231-*/efekty/`, `../zt111-dioda/efekty/`, `../opaski-efekty/`.
**Render:** `wideo/scripts/zt231-render.sh`; podgląd: `wideo/scripts/zt-podglad.sh CoDruga <katalog>`, potem `zt231-arkusz.sh` i `zt-kadry.mjs`.
**Źródła:** ZT111 User Guide (Zebra): typ etykiet, kalibracja czujnika, czyszczenie wałka, wymagana przerwa między etykietami.

## Pomysł na ruch (ten sam styl, własny motyw)

- co druga etykieta wychodzi pusta, a w kadrze gaśnie co drugi element: słowo „DRUGA” w „CO DRUGA” znika i wraca zawsze w całości,
- sceny zmieniają się w ośmiu pionowych pasach: najpierw nieparzyste z góry, potem parzyste z dołu,
- czerwona kreska błądzi po pasie, bo drukarka nie wie, gdzie kończy się etykieta; potem zielone kreski trafiają w przerwy, najpierw w co drugą, potem w pozostałe,
- w czujniku leży sam podkład, potem wraca etykieta; wykres pokazuje, co widzi drukarka: przerwa albo etykieta,
- przerwa między etykietami rośnie do wymiaru „2–4 mm”,
- po kalibracji nic już nie znika: każda etykieta jest zadrukowana, „GOTOWE” na zielonym,
- w ostatniej radzie czujnik gaśnie co drugi raz, aż gaśnie na dobre.

## Sceny

| Czas | Lektor |
|---|---|
| 0:00 | Czy twoja Zebra ZT111 pomija co drugą etykietę albo drukuje na przerwie? |
| 0:05 | Drukarka nie wie, gdzie kończy się etykieta. Trzeba jej to pokazać. |
| 0:09 | Przytrzymaj PAUSE i CANCEL przez dwie sekundy. Zaczyna się kalibracja. |
| 0:14 | Otwórz głowicę i odklej kilka etykiet. W czujniku ma leżeć sam podkład, a taśma obok. |
| 0:19 | Zamknij głowicę i naciśnij PAUSE. Drukarka mierzy przerwę. |
| 0:23 | Potem wsuń etykietę i taśmę z powrotem, zamknij głowicę i znowu naciśnij PAUSE. Trzecie naciśnięcie włącza drukowanie. |
| 0:31 | Wydruk dalej się przesuwa? Wyczyść wałek, bo brudny się ślizga. |
| 0:35 | Sprawdź też etykiety. Przerwa między nimi musi mieć od dwóch do czterech milimetrów. |
| 0:40 | Każda etykieta trafia w swoje miejsce? Gotowe. |
| 0:43 | Dalej pomija? Czujnik może być uszkodzony. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. |

## Fakty (ZT111 User Guide)

- kalibrację zaczyna przytrzymanie PAUSE i CANCEL przez 2 sekundy,
- w czujniku ma leżeć sam podkład, a taśma barwiąca obok; potem zamknięcie głowicy i PAUSE,
- potem etykieta i taśma wracają, zamknięcie głowicy i PAUSE; trzecie naciśnięcie PAUSE włącza drukowanie,
- brudny wałek się ślizga i wydruk się przesuwa,
- przerwa między etykietami: od 2 do 4 mm.

Kreski, obrys etykiety i wykres sygnału to grafika objaśniająca, nie część drukarki ani jej ekranu.

## Tytuł

Zebra ZT111 drukuje na przerwie między etykietami. Kalibracja

**YouTube:** opublikowany 20.12.2026: https://youtu.be/jE2GddnXq-w, miniatura: `miniatura.jpg` (zbliżenie etykiet z nadrukiem na przerwie).
