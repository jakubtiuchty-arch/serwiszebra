# Zebra GK420t: świeci na żółto i nie drukuje

**Zlecenie:** seria „jedna usterka = jeden film” na GK420d, GK420t, GC420d i GC420t.
**Dlaczego ta usterka:** żółta dioda raz jest normalna (pierwsze sekundy po włączeniu), a raz oznacza błąd; film pokazuje, po czym to odróżnić i ile czekać.
**Format:** 50 s, 1920×1080, 60 kl./s, kompozycja `gk420t-swieci-na-zolto` (`wideo/src/gk420/SwieciNaZolto.tsx`, eksport `Gk420tSwieciNaZolto`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'GK420t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> gk420/SwieciNaZolto`; lista filmów serii: `ZT_KAT=gk420 node scripts/zt-seria.mjs` (pisze `src/gk420/Seria.ts`).
**Źródła:** instrukcje GK420d, GK420t, GC420d i GC420t (Zebra): znaczenie diody (stałe żółte światło), włączanie drukarki przełącznikiem z tyłu, ostrzeżenie o gorącej głowicy.

## Pomysł na ruch

- film prowadzi pierścień czasu wokół diody: dziesięć pól to dziesięć sekund po włączeniu, pięć pól to pięć minut stygnięcia
- pierścień zamyka się na zielono albo zostaje żółty i od tego zależy, co dzieje się dalej
- otwarcie od żółtej diody: żółte zalanie i NIE DRUKUJE
- drugie okno pokazuje rozgrzaną głowicę, która stygnie razem z upływem czasu na pierścieniu
- zielone zalanie z diody i GOTOWE pół sekundy po starcie sceny 8

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra GK420t świeci na żółto i nie drukuje? | nazwa modelu, zjazd do żółtej diody, żółte zalanie i NIE DRUKUJE |
| 0:04,5 | Zaraz po włączeniu żółte światło jest normalne. Przez około dziesięć sekund drukarka sprawdza samą siebie. | przełącznik z tyłu; w okrągłym oknie zapala się żółta dioda, pierścień odmierza dziesięć sekund |
| 0:10,5 | Potem dioda ma się zmienić na zieloną. Została żółta? Drukarka znalazła błąd. | pierścień zamyka się na zielono; kadr dzieli się na dwa: „gotowa” i „została żółta”; żółte zalanie i BŁĄD |
| 0:16 | Powodem bywa błąd pamięci albo za gorąca głowica. | po bokach drukarki dwa okna: układ pamięci z wykrzyknikiem i rozgrzana głowica |
| 0:20 | Wyłącz drukarkę przełącznikiem z tyłu i włącz ją jeszcze raz. Potem ponów wydruk. | przełącznik wyłącza i włącza drukarkę, pierścień opada i biegnie od nowa, potem wydruk na próbę |
| 0:25,5 | Dalej świeci na żółto? Wyłącz ją na co najmniej pięć minut, żeby głowica ostygła. | dioda dalej żółta; lot nad drukarką do przełącznika, w oknie gorąca głowica, pięć pól pierścienia to pięć minut |
| 0:30,5 | Nie dotykaj w tym czasie głowicy, bo może poparzyć. | okno z głowicą rośnie na cały kadr, znak zakazu na głowicy |
| 0:34 | Włącz drukarkę. Dioda świeci na zielono? Drukuj dalej. | przełącznik, pierścień zamyka się na zielono, zielone zalanie, GOTOWE i wydruk |
| 0:38 | Dioda zostaje żółta? Drukarka wymaga naprawy. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | pierścień pełny, dioda dalej żółta; żółte zalanie, DO NAPRAWY, plansza serwisu |

## Fakty

- po włączeniu dioda świeci na żółto około dziesięciu sekund, potem na zielono
- stałe żółte światło: błąd pamięci albo za gorąca głowica
- kolejność: wyłączyć i włączyć, ponowić wydruk; jeśli dalej żółta, wyłączyć na co najmniej pięć minut
- żółte światło po ostygnięciu: drukarka do serwisu
- głowica po druku jest gorąca i może poparzyć
