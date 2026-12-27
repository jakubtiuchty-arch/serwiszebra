# Zebra GC420t: białe linie na etykietach

**Zlecenie:** seria „jedna usterka = jeden film” na GK420d, GK420t, GC420d i GC420t.
**Dlaczego ta usterka:** typowy objaw brudnej albo zużytej głowicy: jeden punkt w rzędzie nie grzeje i zostawia białą linię przez całą etykietę.
**Format:** 52 s, 1920×1080, 60 kl./s, kompozycja `gc420t-biale-linie` (`wideo/src/gk420/BialeLinie.tsx`, eksport `Gc420tBialeLinie`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'GC420t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> gk420/BialeLinie`; lista filmów serii: `ZT_KAT=gk420 node scripts/zt-seria.mjs` (pisze `src/gk420/Seria.ts`).
**Źródła:** instrukcje GK420d, GK420t, GC420d i GC420t (Zebra): czyszczenie głowicy i wałka, raport konfiguracji z przycisku FEED, usuwanie usterek z jakością druku, 832 punkty przy 203 dpi.

## Pomysł na ruch

- motyw: rząd punktów grzejnych, w którym jeden nie świeci; biała linia na etykiecie i ten punkt stoją przez cały film w tej samej kolumnie kadru
- sceny z głowicą rozsuwają się z poziomego rzędu, sceny z wydrukiem z pionowej linii
- brudny punkt po przetarciu zaczyna świecić; na końcu ten sam punkt zostaje ciemny, bo jest spalony
- w wersji „d” minuta na wyschnięcie to 60 punktów w okręgu; rolki i patyczki stają na zmianę w rzędzie jak punkty
- zielone zalanie i GOTOWE pół sekundy po starcie sceny 8

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra GC420t zostawia na etykietach białe linie? | jazda wzdłuż białej linii po etykietach aż do wylotu; czerwone zalanie z tego miejsca i BIAŁE LINIE |
| 0:04,5 | Głowica drukuje rzędem ponad ośmiuset małych punktów. Biała linia to punkt, który nie grzeje. | rząd punktów zapala się przed kamerą, jeden zostaje ciemny; spod głowicy wychodzi etykieta z linią dokładnie pod nim, podpis „nie grzeje” |
| 0:10,5 | Czasem jest tylko brudny. Otwórz pokrywę, ale uważaj, bo głowica może być gorąca. | na punkcie leży brud; klapa w górę, taśma barwiąca wyjeżdża z wózka, linia grzejna żarzy się: „głowica może być gorąca” |
| 0:16 | Patyczkiem z alkoholem przetrzyj głowicę od środka na zewnątrz. | patyczek z alkoholem od środka w prawo, potem w lewo; za nim punkty zaczynają świecić, także ten ciemny |
| 0:20 | Wyczyść też wałek. Obracaj go i zbieraj klej. | wałek z resztkami kleju obraca się pod patyczkiem i robi się czysty |
| 0:23,5 | Obejrzyj taśmę barwiącą. Pomarszczona też zostawia białe miejsca. | taśma barwiąca marszczy się na głowicy, a na etykietach powstają ukośne białe miejsca |
| 0:27,5 | Zamknij pokrywę i wydrukuj test. Przytrzymaj przycisk wysuwu i puść po pierwszym mignięciu. | klapa w dół, przycisk wysuwu przytrzymany do pierwszego błysku, wychodzi raport konfiguracji |
| 0:33,5 | Linia zniknęła? Gotowe. Czyść głowicę po każdej rolce etykiet. | zielone zalanie, GOTOWE, etykiety bez linii; trzy rolki stają w rzędzie, o każdą opiera się patyczek: czyszczenie po każdej rolce |
| 0:38 | Linia jest zawsze w tym samym miejscu? Ten punkt jest spalony i trzeba wymienić głowicę. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | czerwone tło: linia na każdej etykiecie w tym samym miejscu, zbliżenie na punkt spalony, głowica do wymiany; plansza serwisu |

## Fakty

- głowica 203 dpi ma 832 punkty (8 na milimetr); na schemacie punkty są powiększone i rzadsze
- głowicę czyści się od środka na zewnątrz patyczkiem z alkoholem, potem minuta przerwy; w tej serii po każdej rolce etykiet
- FEED puszczony po pierwszym mignięciu drukuje raport konfiguracji
- zmarszczki taśmy barwiącej (tylko wersja „t”) też zostawiają puste miejsca
- punkt spalony nie wraca po czyszczeniu, głowicę wymienia serwis
