# Zebra ZT610 „Ribbon Out”, chociaż taśma jest w środku

**Zlecenie:** seria „jedna usterka = jeden film” na ZT610 i ZT620; film wzorcowy serii i nowy model 3D (`wideo/src/zt610/`).
**Dlaczego ta usterka:** komunikat najczęściej daje źle założony papier: etykiety poprowadzone nad czujnikiem zasłaniają czujnik taśmy i drukarka zgłasza fałszywy brak taśmy.
**Format:** 57,0 s, 1920×1080, 60 kl./s, kompozycja `zt610-ribbon-out` (`wideo/src/zt610/Tasma.tsx`, eksport `Zt610RibbonOut`, wspólna choreografia dla obu modeli; zestaw `wideo/src/zt610/Zestaw.tsx`, model `wideo/src/zt610/model.ts`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, `muzyka.json` (utwór „swiatlo”). Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-podglad.sh zt610/Tasma <katalog>`, potem `zt231-render.sh <paczka> <katalog gotowych> zt610-ribbon-out zebra-zt610-ribbon-out` (albo całość: `zt-final.sh <katalog> <gotowe> zt610/Tasma`). Lista filmów serii: `ZT_KAT=zt610 node scripts/zt-seria.mjs`.
**Źródła:** docs.zebra.com, „ZT610/ZT620 Industrial Printer with Color Touch Display User Guide”: zakładanie etykiet i taśmy, Indicator Lights, Alerts and Error Messages, kalibracja czujników, Print Quality.

## Pomysł na ruch

- film prowadzi światło czujnika taśmy: etykiety założone górą zatrzymują je tuż nad okienkiem (czerwona plamka), poprowadzone dołem przepuszczają je do taśmy (zielona kolumna),
- otwarcie: kamera stoi przy okienku, odjeżdża do całej drukarki, drzwi opadają, alarm zalewa kadr na czerwono,
- przekrój z prawej strony (bez ramy mechanizmu): tor etykiet przechodzi płynnie z „górą” na „dołem”,
- menu leci planszami kolorowego ekranu dotykowego, kalibracja to talia kart z krokami,
- 44,0 s: zielone zalanie z diody STATUS i GOTOWE nad drukarką,
- części nie mrugają: drzwi, dźwignia, prowadnica i taśma wjeżdżają lub zjeżdżają.

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00,0 | Czy twoja Zebra ZT610 pokazuje komunikat „Ribbon Out”, chociaż taśma barwiąca jest w środku? | okienko czujnika pod etykietami (czerwona plamka), odjazd, drzwi opadają; alarm: STATUS czerwony, SUPPLIES miga na czerwono, ekran Ribbon Out, wielkie słowo RIBBON OUT; drzwi w górę, „taśma jest” |
| 0:06,5 | Sprawdź najpierw etykiety. Założone górą zasłaniają czujnik taśmy. | przekrój z prawej: etykiety leżą na czujniku i zatrzymują jego światło, „czujnik nie widzi taśmy” |
| 0:11,5 | Podnieś pokrywę i obróć dźwignię do góry. Uważaj, głowica może być gorąca. | drzwi w górę, dźwignia obraca się, głowica się unosi, „głowica może być gorąca” |
| 0:16,5 | Etykiety prowadź dołem: pod napinaczem, przez czujnik etykiet i pod głowicą. | przekrój: tor etykiet schodzi na dół, podpisy „napinacz” i „czujnik etykiet”, światło zmienia się na zielone, „pod głowicą” |
| 0:21,5 | Taśma barwiąca też idzie pod głowicą, aż do ścianki. Tylko tam widzi ją czujnik. | taśma dojeżdża do ścianki; przekrój: zielona kolumna światła dochodzi do taśmy, „czujnik widzi taśmę” |
| 0:26,5 | Dosuń prowadnicę do etykiet i opuść dźwignię, aż zablokuje głowicę. | prowadnica dojeżdża do krawędzi etykiet, dźwignia w dół z zatrzaskiem |
| 0:31,0 | Komunikat zostaje? Skalibruj drukarkę: Menu, Print, Sensors, Manual Calibration. Dalej prowadzi cię ekran. | panel z alarmem; lot przez ekran dotykowy: Menu › Print › Sensors › Manual Calibration, karty 15 kroków kalibracji i zielony znak |
| 0:38,5 | Masz etykiety termiczne i drukujesz bez taśmy? Zmień Print Type na Direct Thermal. | taśma wyjeżdża z drukarki; ekran: Print › Print Quality › Print Type › Direct Thermal |
| 0:43,5 | STATUS świeci na zielono? Możesz drukować. | dioda STATUS, zielone zalanie i GOTOWE, druk |
| 0:46,5 | Komunikat dalej wraca? Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | komunikat wraca na czerwono, plansza końcowa |

## Fakty

- Ribbon Out: STATUS świeci na czerwono, SUPPLIES miga na czerwono; ekran „Ribbon is out. Replace the ribbon.”,
- etykiety: wieszak → pod napinaczem → przez czujnik etykiet → pod głowicą; prowadnica tylko dotyka krawędzi; dźwignia w dół, aż zablokuje,
- taśma: na trzpień podający do końca, pod głowicą, jak najbliżej ścianki, na trzpień nawijający,
- kalibracja: Menu > Print > Sensors > Manual Calibration,
- druk bez taśmy: Print > Print Quality > Print Type = Direct Thermal,
- czujnik przesuwa się w poprzek toru; w filmie stoi blisko prawej krawędzi etykiet, żeby w przekroju było widać jego światło.

## Tytuł i tagi

`tytul.txt`, `opis-youtube.txt`. Napisy: `napisy-pl.srt`.
