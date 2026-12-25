# Zebra ZT220: trzy czerwone diody po wymianie głowicy

**Zlecenie:** seria „jedna usterka = jeden film” na ZT220 i ZT230.
**Dlaczego ta usterka:** drukarka sprawdza głowicę i nie rusza z zamiennikiem; po wymianie głowicy wygląda to na awarię drukarki.
**Format:** 49 s, 1920×1080, 60 kl./s, kompozycja `zt220-nieoryginalna-glowica` (`wideo/src/zt231/Nieoryginalna200.tsx`, eksport `Zt220NieoryginalnaGlowica`, zestawy `Zestaw.tsx` i `Zestaw200.tsx`, model `model.ts` + `obudowa200.ts`, wersja `'ZT220'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> Nieoryginalna200`; lista filmów serii: `node scripts/zt-seria.mjs` (pisze `src/zt231/Seria.ts`).
**Źródła:** ZT220/ZT230 User Guide (Zebra): znaczenie diod STATUS, PAUSE i DATA, komunikat PH NOT AUTHENTICATED / REPLACE PRINT HEAD, budowa i wymiana głowicy (ZT200 Series Maintenance Manual).

## Pomysł na ruch

- film prowadzi jedna jasna linia, która sprawdza oryginalność: obudowa za linią staje się przezroczysta, bo linia ją odsłania
- w scenie 1 linia prześwietla drukarkę, wraca do diody STATUS i zatrzymuje się na niej; stąd rusza czerwone zalanie
- w scenie 2 zostawia w prześwietlonej drukarce samą głowicę, a drukarka wysuwa ją na zewnątrz
- w scenie 3 ta sama linia odmierza pół minuty od 30 do 0 s
- w scenach 4–6 porównuje dwie głowice: zamiennik robi się czerwony, oryginalna zielona; w poziomie sprawdza, czy rozdzielczość jest ta sama
- w scenie 7 pokazuje przerwany przewód wewnątrz kabla
- zielone zalanie z diody STATUS pół sekundy po starcie sceny 8 i GOTOWE; na końcu linia przejeżdża ostatni raz i pokazuje głowicę z kablem na swoim miejscu

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy w twojej drukarce Zebra ZT220 świecą naraz trzy czerwone diody? | nazwa ZT220 za drukarką; pionowa linia prześwietla drukarkę i wraca; na „trzy” czerwone zalanie z diody STATUS |
| 0:05 | Świecą STATUS, PAUSE i DATA. To znaczy: głowica nie jest oryginalna i drukarka jej nie przyjmuje. | zbliżenie diod: STATUS, PAUSE i DATA podpisane po kolei; linia prześwietla drukarkę, NIEORYGINALNA, „głowica” wysuwa się z drukarki, „drukarka jej nie przyjmuje” |
| 0:11,5 | Wyłącz drukarkę, poczekaj pół minuty i włącz ją jeszcze raz. | tył drukarki, wyłącznik; linia jedzie z licznikiem od 30 do 0 s, „pół minuty bez prądu”; za linią panel, diody zapalają się przy starcie |
| 0:15,5 | Diody wracają? Sprawdź, czy ktoś ostatnio wymieniał głowicę. Zamiennik nie zadziała. | trzy czerwone diody wracają, drugie czerwone zalanie; głowica wyjeżdża z prześwietlonej drukarki, linia zmienia ją na czerwoną: „zamiennik nie zadziała” |
| 0:20,5 | Potrzebna jest oryginalna głowica Zebry. | obok staje druga głowica; linia zmienia ją na zieloną: „oryginalna głowica Zebry”, zamiennik zjeżdża z kadru |
| 0:23,5 | Są dwie wersje: 203 i 300 dpi. Weź taką samą, jaka była. | dwie głowice z próbkami druku: 203 dpi (8 punktów na milimetr) i 300 dpi (12 punktów na milimetr); linia pozioma, „ta sama rozdzielczość”, „poprzednia” i „nowa” |
| 0:29 | Głowica jest oryginalna? Winny bywa też jej kabel: luźny albo uszkodzony. | głowica od strony gniazda, wtyczka wchodzi; „kabel głowicy”, „luźna wtyczka”, linia odsłania w kablu „uszkodzony przewód” |
| 0:34 | Po naprawie świeci tylko zielony STATUS. Drukarka znowu pracuje. | linia odsłania drukarkę, zielone zalanie z diody STATUS, „tylko zielony STATUS”, GOTOWE, druk etykiet |
| 0:38 | Głowicę i kabel wymienisz w serwisie. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | ostatni przejazd linii: w prześwietlonej drukarce „głowica” i „kabel głowicy”, „wymiana w serwisie”; plansza serwisu |

## Fakty

- STATUS, PAUSE i DATA świecą na czerwono: głowica nie jest oryginalna (ZT220 nie ma ekranu, ZT230 pokazuje PH NOT AUTHENTICATED / REPLACE PRINT HEAD)
- naprawa: oryginalna głowica Zebry w tej samej rozdzielczości (203 albo 300 dpi)
- 203 dpi to 8 punktów na milimetr, 300 dpi to 12 punktów na milimetr
- głowica ma dwa kołki zatrzasku i jedno gniazdo; jeden kabel z jedną wtyczką rozdziela się na dwie wiązki
- na głowicy w filmie nie ma znaków ani naklejek; kolor (czerwony, zielony) nadaje linia, nie jest cechą części
- przerwany przewód w kablu to schemat, kolor żył jest umowny
