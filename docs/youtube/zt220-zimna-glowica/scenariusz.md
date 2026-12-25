# Zebra ZT220: miga na żółto, bo głowica jest za zimna

**Zlecenie:** seria „jedna usterka = jeden film” na ZT220 i ZT230.
**Dlaczego ta usterka:** typowe zimą w magazynach i na rampach; to samo miganie na ZT220 oznacza też przegrzany zasilacz albo płytę główną, więc trzeba rozróżnić zimno od gorąca.
**Format:** 50 s, 1920×1080, 60 kl./s, kompozycja `zt220-zimna-glowica` (`wideo/src/zt231/Zimna200.tsx`, eksport `Zt220ZimnaGlowica`, zestawy `Zestaw.tsx` i `Zestaw200.tsx`, model `model.ts` + `obudowa200.ts`, wersja `'ZT220'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> Zimna200`; lista filmów serii: `node scripts/zt-seria.mjs` (pisze `src/zt231/Seria.ts`).
**Źródła:** ZT220/ZT230 User Guide (Zebra): znaczenie diody STATUS, komunikat HEAD COLD, warunki pracy (z taśmą i bez taśmy), zakres temperatur.

## Pomysł na ruch

- film prowadzi pozioma linijka temperatury: drukarka i kamera jadą po niej w bok, w lewo w zimno, w prawo w ciepło
- niebieska strefa to za zimno, biała to praca, żółta zaczyna się za 40 °C
- wskaźnik pod drukarką zatrzymuje się na 5 °C (z taśmą) i 0 °C (bez taśmy); granica niebieskiej strefy cofa się, gdy taśma wyjeżdża
- przejścia między ujęciami są poziome, w tę samą stronę co ruch po linijce
- układ odwrotny do filmu o przegrzanej głowicy: tam pion i napełnianie, tu poziom i przesuw
- zielone zalanie z diody i GOTOWE pół sekundy po starcie sceny 8

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy w twojej drukarce Zebra ZT220 dioda STATUS miga na żółto? | drukarka jedzie wzdłuż linijki temperatury od 20 °C w stronę zera; wjeżdża w niebieską strefę, dioda zaczyna migać i kolor zalewa tło na żółto; zbliżenie diody, „STATUS miga na żółto” |
| 0:04,5 | Głowica jest za zimna. Najczęściej w pomieszczeniu jest po prostu za chłodno. | odjazd na linijkę, ZA ZIMNA; żółte tło zjeżdża w bok, zbliżenie na wskaźnik przy 0 °C, „za chłodno” |
| 0:09 | Drukuj dalej. Głowica nagrzeje się w trakcie pracy. | drukarka stoi, a tabliczka „głowica” jedzie po linijce w prawo do 10 °C: „drukowanie nagrzewa głowicę”, etykiety wychodzą |
| 0:12,5 | Dioda dalej miga? Przenieś drukarkę w cieplejsze miejsce. Z taśmą barwiącą potrzebuje co najmniej pięciu stopni. | dioda dalej miga; drukarka jedzie do granicy strefy, „cieplejsze miejsce”; klapa w górę, „taśma barwiąca”, OD 5 °C przy wskaźniku na 5 °C |
| 0:19 | Bez taśmy, na etykietach termicznych, wystarczy zero stopni. | taśma barwiąca wyjeżdża, zostają „etykiety termiczne”; granica niebieskiej strefy cofa się z 5 na 0 °C, drukarka jedzie za nią, OD 0 °C |
| 0:23 | Jest ciepło, a dioda miga? Może przegrzewać się zasilacz albo płyta główna. Wyłącz drukarkę i daj jej ostygnąć. | przejazd do 24 °C, „w pomieszczeniu jest ciepło”, dioda miga; kamera jedzie dalej za 40 °C: tabliczki „zasilacz” i „płyta główna”; tył drukarki i wyłącznik; tabliczki wracają poza gorącą strefę, „wyłączona drukarka stygnie” |
| 0:30 | Nie dotykaj wtedy głowicy. Ona też może być bardzo gorąca. | głowica od spodu, „nie dotykaj głowicy”; pasek robi się żółty, „może być bardzo gorąca” |
| 0:34 | STATUS świeci na zielono i nie miga? Drukuj dalej. | dioda świeci na zielono, zielone zalanie z diody, GOTOWE przy 24 °C, druk etykiet |
| 0:37,5 | Dioda znowu miga? Głowica albo elektronika wymaga naprawy. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | „STATUS znowu miga”; klapa w górę, „głowica”, „głowica albo elektronika do naprawy”; plansza serwisu |

## Fakty

- STATUS miga na żółto: głowica za zimna, a na ZT220 także przegrzany zasilacz albo płyta główna (bez ekranu nie widać różnicy)
- ZT230 pokazuje HEAD COLD / PRINTING HALTED
- instrukcja: drukować dalej, aż głowica osiągnie temperaturę pracy; jeśli komunikat zostaje, przenieść drukarkę w cieplejsze miejsce
- temperatura pracy: z taśmą 5–40 °C, bez taśmy 0–40 °C
- komunikat HEAD COLD w ciepłym pomieszczeniu: kabel głowicy albo czujnik temperatury; głowica może być wtedy gorąca
- tabliczki „głowica”, „zasilacz” i „płyta główna” na linijce pokazują kierunek zmiany, nie zmierzone wartości
