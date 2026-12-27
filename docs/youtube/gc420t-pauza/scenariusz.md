# Zebra GC420t: dioda miga na zielono po dwa razy, drukarka stoi

**Zlecenie:** seria „jedna usterka = jeden film” na GK420d, GK420t, GC420d i GC420t.
**Dlaczego ta usterka:** drukarka jest sprawna, tylko zatrzymana; wystarczy jedno naciśnięcie jedynego przycisku, a rytm diody łatwo pomylić z odbiorem danych.
**Format:** 51 s, 1920×1080, 60 kl./s, kompozycja `gc420t-pauza` (`wideo/src/gk420/Pauza.tsx`, eksport `Gc420tPauza`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'GC420t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> gk420/Pauza`; lista filmów serii: `ZT_KAT=gk420 node scripts/zt-seria.mjs` (pisze `src/gk420/Seria.ts`).
**Źródła:** instrukcje GK420d, GK420t, GC420d i GC420t (Zebra): instrukcje GK420/GC420: podwójny błysk na zielono = pauza, miganie na zielono = odbiór danych, wyjście z pauzy przyciskiem FEED, pauzę włącza polecenie z programu albo błąd.

## Pomysł na ruch

- dwa błyski diody rysują dwie kreski znaku pauzy, które prowadzą cały film
- gdy kreski się zderzają, w tej samej klatce staje wszystko: kamera, etykiety, kolejka wydruków
- gdy kreski się rozjeżdżają, ruch rusza dalej albo otwiera się nowe miejsce
- równe miganie zostawia równe kreski, które wjeżdżają do drukarki jak dane
- światło bez przerwy = kreski zamykają przerwę między sobą, zielone zalanie i GOTOWE

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra GC420t nie drukuje, a dioda miga na zielono po dwa razy? | wielka nazwa modelu, drukarka drukuje; zielone kreski zderzają się i wszystko staje; przelot do diody, dwa błyski rysują dwie kreski, które domykają kadr |
| 0:05,5 | Drukarka jest zatrzymana. Wydruki czekają w środku, ale nic nie wychodzi. | PAUZA między dwiema ciemnymi kreskami; w okienku z przodu drukarki stoją czekające wydruki, z przodu nic nie wychodzi |
| 0:10 | Naciśnij raz przycisk wysuwu. Drukarka rusza dalej. | zbliżenie przycisku wysuwu, jedno naciśnięcie, dioda świeci bez przerwy, zieleń się rozstępuje i etykiety idą dalej |
| 0:13,5 | Dioda miga na zielono, ale równo? To nie pauza. Drukarka odbiera dane, więc poczekaj. | dwa ślady światła jeden pod drugim: równe miganie i pary błysków; równe kreski wjeżdżają do drukarki, po chwili wychodzi etykieta |
| 0:19 | Skąd bierze się pauza? Włącza ją polecenie z programu albo błąd drukarki. | dwie kreski zmieniają się w dwa okna: polecenie ~PP i dioda migająca na czerwono |
| 0:23,5 | Drukarka staje po każdym wydruku? Sprawdź w programie, czy pauza nie jest ustawiona na stałe. | dwa razy wychodzi jedna etykieta i kreski zatrzymują drukarkę; okno sterownika z polem Pause: No pause i podpisem „pauza wyłączona” |
| 0:29 | Nie chcesz starych wydruków? Usuń je z kolejki w komputerze. Potem wyłącz drukarkę i włącz ją. | okno drukarek na komputerze, kreski zgniatają kolejkę starych wydruków; przelot do tyłu, włącznik w dół i w górę |
| 0:34,5 | Dioda świeci na zielono bez przerwy? Drukuj dalej. | dioda z żółtej robi się zielona i świeci bez przerwy, kreski zamykają kadr, GOTOWE, drukarka drukuje |
| 0:38 | Pauza wraca bez powodu? Przycisk albo elektronika mogą być uszkodzone. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | kreski zderzają się bez naciśnięcia przycisku; podpisy „przycisk” i „elektronika”; plansza serwisu |

## Fakty

- pauza = dwa błyski na zielono, przerwa i od nowa (Double Flashing Green: Paused)
- miganie na zielono w równym rytmie = drukarka odbiera dane
- z pauzy wychodzi się jednym naciśnięciem przycisku FEED
- pauzę włącza polecenie z programu albo błąd drukarki
- pole Pause pokazane na prawdziwym oknie sterownika ZDesigner właściwego modelu
