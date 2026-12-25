# Zebra ZT220: drukarka zgłasza brak taśmy, chociaż taśma barwiąca jest w środku

**Zlecenie:** seria „jedna usterka = jeden film” na ZT220 i ZT230.
**Dlaczego ta usterka:** taśma jest w drukarce, a ta i tak staje; czujnik patrzy tylko przy ściance, więc wystarczy, że rolka stoi kilka centymetrów za daleko.
**Format:** 1:07,5 s, 1920×1080, 60 kl./s, kompozycja `zt220-brak-tasmy` (`wideo/src/zt231/BrakTasmy200.tsx`, eksport `Zt220BrakTasmy`, zestawy `Zestaw.tsx` i `Zestaw200.tsx`, model `model.ts` + `obudowa200.ts`, wersja `'ZT220'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> BrakTasmy200`; lista filmów serii: `node scripts/zt-seria.mjs` (pisze `src/zt231/Seria.ts`).
**Źródła:** ZT220/ZT230 User Guide (Zebra): tabela diod i komunikatów (Ribbon Out), ładowanie taśmy (rolka i gilza do ścianki, taśma pod głowicą przy ściance), kalibracja ręczna, tryb druku termicznego.

## Pomysł na ruch

- motyw: czarna taśma; rolka toczy się za drukarką i rozwija pas, na którym stoją wielkie słowa, druga rolka nawija go z powrotem
- ten sam czarny pas przeciągnięty przez cały kadr zmienia sceny, za każdym razem w innym kierunku
- pas przy ściance, na który patrzy czujnik: czerwony i pusty na początku, zielony, gdy taśma leży na miejscu, czerwony przy uszkodzonym czujniku
- nawlekanie w jednym długim ujęciu z bliska: rolka, gilza, do samej ścianki, pod głowicą, tuż przy ściance, kilka obrotów, dźwignia w dół
- na końcu cały czarny pas nawija się na gilzę i odsłania zieleń, a zwinięta rolka przetacza się i zostawia słowo GOTOWE
- zielone zalanie pół sekundy po starcie sceny 10

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy w twojej drukarce Zebra ZT220 miga czerwona dioda, chociaż taśma barwiąca jest w środku? | ZT220 od pierwszej klatki, rolka rozwija za nazwą czarną taśmę i zwija ją; panel, miga SUPPLIES, czerwone koło z tej diody; pokrywa w górę, „taśma jest w środku” |
| 0:06 | Miga czwarta dioda, SUPPLIES. To znaczy: brak taśmy. Czujnik po prostu jej nie widzi. | czarny pas przez kadr; cztery diody odliczone, czwarta to SUPPLIES; BRAK TAŚMY na rozwiniętej taśmie; wnętrze bez obudowy, czerwony pusty pas przy ściance, „czujnik jej nie widzi” |
| 0:11 | Otwórz pokrywę i podnieś głowicę. Uważaj, może być gorąca. | pokrywa w górę, dźwignia, głowica podniesiona, „głowica może być gorąca”; źle założona taśma zjeżdża z trzpieni |
| 0:15,5 | Rolkę taśmy i pustą gilzę wsuń na trzpienie, aż do samej ścianki. | rolka taśmy i pusta gilza wjeżdżają na trzpienie i dobijają „do samej ścianki” |
| 0:20 | Przeciągnij taśmę pod głowicą, tuż przy ściance. Tylko tam widzi ją czujnik. | taśma idzie pod głowicą i do góry; zbliżenie: zielony pas „tuż przy ściance”, „tu patrzy czujnik” |
| 0:24,5 | Nawiń ją na gilzę i zrób kilka obrotów. Opuść dźwignię, aż zablokuje głowicę, i naciśnij PAUSE. | taśma na gilzie, kilka obrotów, dźwignia w dół, pokrywa; PAUSE, STATUS świeci na zielono |
| 0:31 | Dioda dalej miga? Skalibruj drukarkę. Przytrzymaj PAUSE i CANCEL przez dwie sekundy. | SUPPLIES znów miga, czerwone koło; KALIBRACJA na taśmie; PAUSE i CANCEL razem, „2 sekundy” |
| 0:37 | Najpierw sam podkład w czujniku i taśma odłożona na bok. Potem etykieta i taśma na miejscu. Za każdym razem zamknij głowicę i naciśnij PAUSE. | okienko z panelem obok drukarki: sam podkład w czujniku, taśma na bok, głowica w dół i PAUSE; etykieta w czujniku, taśma na miejscu, głowica w dół i PAUSE |
| 0:46 | Masz etykiety termiczne? Drukują bez taśmy. W sterowniku na komputerze wybierz druk termiczny. | etykiety termiczne: taśma zjeżdża z trzpieni, druk bez taśmy; prawdziwe okno sterownika ZT220, Printing mode z Thermal transfer na Direct thermal |
| 0:52 | Świeci tylko zielony STATUS? Gotowe. | czarny pas nawija się na gilzę i odsłania zieleń, świeci tylko STATUS; rolka zostawia słowo GOTOWE |
| 0:55 | Dioda dalej miga? Czujnik taśmy może być uszkodzony. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | czerwone koło z SUPPLIES, pas przez kadr do ścianki pod głowicą, „czujnik taśmy do sprawdzenia”; plansza serwisu |

## Fakty

- brak taśmy: STATUS świeci na czerwono, SUPPLIES miga na czerwono; ZT230 pokazuje ALERT / RIBBON OUT
- czujnik taśmy jest pod głowicą, przy wewnętrznej ściance, więc taśma musi iść tuż przy niej
- rolka i pusta gilza wchodzą na trzpienie do samej ścianki
- taśmę nawija się na gilzę kilkoma obrotami, potem dźwignia w dół i PAUSE
- głowica może być gorąca zaraz po druku
- kalibracja ręczna: PAUSE i CANCEL razem przez 2 sekundy; najpierw sam podkład bez taśmy, potem etykieta z taśmą, po każdym kroku głowica w dół i PAUSE
- etykiety termiczne drukują bez taśmy; wtedy druk termiczny wybiera się w sterowniku (ZT220) albo w ustawieniach na ekranie (ZT230)
