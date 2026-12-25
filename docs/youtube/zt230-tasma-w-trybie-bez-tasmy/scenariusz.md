# Zebra ZT230: taśma założona, a ustawiony druk bez taśmy

**Zlecenie:** seria „jedna usterka = jeden film” na ZT220 i ZT230.
**Dlaczego ta usterka:** drukarka ostrzega, ale drukuje dalej, więc usterkę łatwo zlekceważyć albo szukać jej w czujniku; o tym, czy zdjąć taśmę, czy zmienić ustawienie, decyduje rodzaj etykiet.
**Format:** 57 s, 1920×1080, 60 kl./s, kompozycja `zt230-tasma-w-trybie-bez-tasmy` (`wideo/src/zt231/TrybTasmy200.tsx`, eksport `Zt230TasmaWTrybieBezTasmy`, zestawy `Zestaw.tsx` i `Zestaw200.tsx`, model `model.ts` + `obudowa200.ts`, wersja `'ZT230'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> TrybTasmy200`; lista filmów serii: `node scripts/zt-seria.mjs` (pisze `src/zt231/Seria.ts`).
**Źródła:** ZT220/ZT230 User Guide (Zebra): tabela diod i komunikatów (Ribbon In), próba paznokciem dla etykiet termicznych, zakładanie i zdejmowanie taśmy, menu PRINT METHOD, sterownik ZDesigner (Printing mode).

## Pomysł na ruch

- motyw: przełącznik; kadr dzieli pionowa granica z uchwytem, z lewej „z taśmą”, z prawej „bez taśmy”
- granica przesuwa się jak suwak: połowa, która wygrywa, zajmuje cały ekran
- próba paznokciem idzie jednym śladem przez obie połówki; ciemnieje tylko po stronie „bez taśmy”
- każda odpowiedź ma swoje wielkie słowo: BEZ TAŚMY (zdjęcie taśmy) i Z TAŚMĄ (zmiana ustawienia)
- żółte zalanie z diody STATUS w 1,5 s, zielone pół sekundy po starcie sceny 9

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZT230 miga na żółto i pokazuje komunikat „Ribbon In”? | ZT230 za drukarką, żółte zalanie z diody STATUS, granica między diodami i powiększonym ekranem WARNING / RIBBON IN |
| 0:05,5 | Taśma barwiąca jest założona, ale drukarka ma ustawiony druk bez taśmy. | taśma barwiąca w środku; kadr dzieli się na Z TAŚMĄ „w środku” i BEZ TAŚMY „w ustawieniach” |
| 0:10 | Możesz drukować dalej, ale sprawdź, jakie masz etykiety. Szybko zarysuj jedną paznokciem. | drukarka drukuje dalej; etykieta i „próba paznokciem”, jasny ślad przez całą szerokość |
| 0:15,5 | Została ciemna kreska? To etykiety termiczne. Taśma jest niepotrzebna. | ślad ciemnieje tylko po stronie „bez taśmy”; ta połowa zajmuje kadr, „etykiety termiczne”, BEZ TAŚMY |
| 0:20 | Otwórz pokrywę i podnieś głowicę. Przetnij taśmę i zsuń obie rolki z trzpieni. | pokrywa i głowica w górę, nożyczki przecinają taśmę, obie rolki schodzą z trzpieni |
| 0:25,5 | Opuść dźwignię, aż zablokuje głowicę, i naciśnij PAUSE. | dźwignia w dół, panel i przycisk pauzy |
| 0:29,5 | Nie ma ciemnej kreski? Te etykiety potrzebują taśmy. Zostaw ją i zmień ustawienie. | granica wraca, „nie ma kreski”, wygrywa strona „z taśmą”; Z TAŚMĄ i taśma na miejscu |
| 0:35 | Naciśnij lewy przycisk pod ekranem i wejdź w ustawienia. Znajdź rodzaj druku i wybierz druk z taśmą. | panel i powiększony ekran: lewy przycisk, SETTINGS, strzałka do PRINT METHOD, DIRECT THERMAL na THERMAL TRANS |
| 0:41 | Na ekranie jest „Printer Ready”? Gotowe. | PRINTER READY, zielone zalanie ze STATUS, GOTOWE, druk etykiet |
| 0:45 | Komunikat zostaje? Czujnik taśmy może być uszkodzony. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | żółte zalanie; „taśmy nie ma” i „komunikat zostaje” obok siebie, „czujnik taśmy może być uszkodzony”, plansza serwisu |

## Fakty

- taśma założona przy druku termicznym: STATUS świeci na żółto, SUPPLIES miga na żółto; ZT230 pokazuje WARNING / RIBBON IN
- to ostrzeżenie nie zatrzymuje druku
- etykieta termiczna ciemnieje od szybkiego zarysowania paznokciem, zwykła nie
- etykiety termiczne drukuje się bez taśmy, pozostałe z taśmą
- ZT230: rodzaj druku w menu SETTINGS, pozycja PRINT METHOD (THERMAL TRANS albo DIRECT THERMAL)
- ZT220 nie ma ekranu, rodzaj druku ustawia się w sterowniku na komputerze
- położenia czujnika taśmy dokumentacja nie pokazuje, dlatego w filmie jest tylko napis
