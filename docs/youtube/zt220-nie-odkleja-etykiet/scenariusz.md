# Zebra ZT220: etykieta nie odkleja się od podkładu

**Zlecenie:** seria „jedna usterka = jeden film” na ZT220 i ZT230.
**Dlaczego ta usterka:** moduł odklejania to częsta opcja w serii: wystarczy klej na wałku klapki albo na listwie, żeby etykieta została na podkładzie.
**Format:** 56 s, 1920×1080, 60 kl./s, kompozycja `zt220-nie-odkleja-etykiet` (`wideo/src/zt231/Odklejanie200.tsx`, eksport `Zt220NieOdklejaEtykiet`, zestawy `Zestaw.tsx` i `Zestaw200.tsx`, model `model.ts` + `obudowa200.ts`, wersja `'ZT220'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> Odklejanie200`; lista filmów serii: `node scripts/zt-seria.mjs` (pisze `src/zt231/Seria.ts`).
**Źródła:** ZT220/ZT230 User Guide (Zebra): budowa i czyszczenie modułu odklejania, zakładanie podkładu za klapkę (ok. 500 mm bez etykiet), zamykanie dźwignią tylko prawą ręką, tryb druku PEEL.

## Pomysł na ruch

- kadr jest etykietą: przez cały film widać wokół niego pas podkładu, a sceny są kolejnymi etykietami na tej samej taśmie
- dopóki jest usterka, róg kadru podnosi się, drży i wraca, a scena odjeżdża nieodklejona razem z podkładem
- po otwarciu drukarki kadr daje się zdjąć: najpierw z zacięciem, po każdym czyszczeniu gładziej
- po naprawie kadr schodzi jednym ruchem i odsłania zielone zalanie pół sekundy po starcie sceny 9
- w ostatniej scenie róg znów wraca na podkład; plansza serwisu zdejmuje pas podkładu z kadru

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZT220 nie odkleja etykiet od podkładu? | wielki model od pierwszej klatki; róg kadru i etykieta w drukarce trzy razy próbują się podnieść i wracają; żółte zalanie z krawędzi odrywania i NIE ODKLEJA |
| 0:04 | W trybie odklejania podkład zawija się do tyłu, a etykieta wychodzi sama. Wystarczy trochę kleju, żeby to stanęło. | kadr odjeżdża razem z podkładem; przekrój z boku: podpisy „podkład” i „etykieta”, etykieta wychodzi prosto, potem kropla kleju ściąga ją w dół |
| 0:10,5 | Otwórz pokrywę i podnieś głowicę. Uważaj, może być gorąca. | pokrywa w górę, głowica w górę, gorący pasek głowicy i żółte tło na „gorąca” |
| 0:15 | Naciśnij w dół dźwignię odklejania. Otworzy się klapka z wałkiem. | kadr schodzi z zacięciem; żółta dźwignia w dół, klapka z wałkiem otwiera się do przodu |
| 0:19 | Wyjmij podkład i wyczyść wałek patyczkiem z alkoholem izopropylowym. Obracaj go ręką. | podkład wysuwa się z klapki, taśma cofa się na rolkę; patyczek zbiera klej z wałka klapki, strzałka obrotu przy wałku |
| 0:24,5 | Zetrzyj klej z listwy. Rób to lekko, bo mocny nacisk ją wygnie. | patyczek lekko po listwie; czerwona linia przerywana pokazuje, jak mocny nacisk wygiąłby listwę |
| 0:29 | Odklej etykiety z pół metra podkładu i przełóż go za klapką. Zamknij ją dźwignią, tylko prawą ręką. | dziesięć etykiet odlatuje z pół metra podkładu z miarką; sam podkład wchodzi za klapkę, klapka zamyka się dźwignią, podpis „tylko prawą ręką” |
| 0:35,5 | Sprawdź jeszcze tryb druku w sterowniku na komputerze. Ma być odklejanie. | głowica i pokrywa zamykają się; monitor z prawdziwym oknem sterownika ZDesigner ZT220, ramka na pozycji „Operation Mode”, podpis „tryb druku: odklejanie” |
| 0:40 | Etykieta sama się odkleja? Gotowe. | kadr schodzi jednym czystym ruchem i odsłania zieleń; etykiety odklejają się same, GOTOWE |
| 0:43 | Dalej nic? Moduł odklejania albo jego czujnik wymaga naprawy. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | żółte tło: róg kadru i etykieta znów wracają na podkład, podpisy „moduł odklejania” i „moduł albo jego czujnik”; pas podkładu znika, plansza serwisu |

## Fakty

- w trybie odklejania podkład zawija się za klapkę, a etykieta wychodzi prosto
- przed czyszczeniem: pokrywa otwarta, głowica podniesiona (może być gorąca)
- dźwignię modułu naciska się w dół, wtedy klapka się otwiera
- wałek klapki czyści się patyczkiem z alkoholem izopropylowym 99,7%, obracając go ręką
- z listwy klej ściera się lekko: nacisk może ją wygiąć
- ok. 500 mm podkładu bez etykiet przekłada się za klapkę
- klapkę zamyka się dźwignią, tylko prawą ręką
- ZT230: SETTINGS → PRINT MODE → PEEL; ZT220 ustawia się w sterowniku
- ta usterka nie zapala żadnej diody
