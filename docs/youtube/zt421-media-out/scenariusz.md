# Zebra ZT421: „Media Out”, a etykiety są założone

**Zlecenie:** Jakub, 20.12.2026 – seria „jedna usterka = jeden film” na ZT411 i ZT421: ten sam film co przyjęty `zt411-media-out`, ale na modelu ZT421, z lektorem i czasami tej wersji.
**Dlaczego ta usterka:** w ZT421 czujnik etykiet jeździ w poprzek toru na żółtym suwaku; gdy stoi obok etykiet (w szerszej drukarce łatwo go zostawić za krawędzią węższych etykiet), drukarka pokazuje „Media Out”, choć etykiety są założone.
**Format:** 51,5 s, 1920×1080, 60 kl./s, kompozycja `zt421-media-out` (`wideo/src/zt411/MediaOut421.tsx`, eksport `Zt421MediaOut`; kopia reżyserii z `wideo/src/zt411/Film.tsx`, który został bez zmian, model `wideo/src/zt411/model.ts` w wersji `'ZT421'` bez części serii, tak jak film ZT411). Zmiany względem ZT411: kadry ogólne odsunięte 1,12× i przesunięte o połowę poszerzenia (6,7 cm), etykiety 10,6 cm (taśmę etykiet układa funkcja w pliku filmu), czujnik „obok etykiet” 1,9 cm za ich krawędzią (x = 10,9 zamiast 5,9) i ujęcia przy nim przesunięte tak samo, słowo za drukarką „ZT421”.
**Lektor:** `lektor.mp3` (gotowy; nazwy z ekranu mówi po angielsku: Print, Sensors, Manual Calibration, PAUSE). Muzyka: utwór `mediaout`, cięcia w `muzyka.json` (pełna część utworu do 39,5 s, od „Komunikat wraca?” cichsza część), montaż `wideo/scripts/zt-dzwiek.py <katalog utworów> zt421-media-out`. Efekty: `../zt411-media-out/efekty/` (uderzenie, dźwignia, dotyk) i `../opaski-efekty/`.
**Render:** `wideo/scripts/zt-podglad.sh zt411/MediaOut421 <katalog>` (plik ma eksport `Zt421MediaOut = utworzFilm('ZT421')`, więc `zt-seria.mjs` dopisuje go do serii; `utworzFilm` jest tu własną funkcją pliku, nie z `Zestaw.tsx`), potem `zt231-render.sh <paczka> <katalog gotowych> zt421-media-out zebra-zt421-media-out`; podgląd: `SERWIS=<paczka> FILM=zt421-media-out ./scripts/zt231-arkusz.sh <arkusz.jpg> 30`.
**Źródła:** ZT411/ZT421 User Guide (Zebra): czujnik przesuwny (transmisyjny) i jego ustawienie, kolory ekranu, kalibracja ręczna (Print › Sensors › Manual Calibration).

## Pomysł na ruch

Jak w `zt411-media-out` (styl ZT231, przyjęty): **zielona plamka czujnika szuka etykiety**.

- jasne studio; kolor zalewa kadr kołem z jednego punktu: czerwień z napisu „Media Out” na ekranie, ciemność z plamki czujnika, błękit z ekranu po pauzie,
- wielkie słowa za drukarką: „ZT421” na początku, „MEDIA OUT” po zalaniu czerwienią i przy powrocie komunikatu,
- obudowa rozkłada się na części, głowica i taśma odlatują w górę, kamera wjeżdża do czujnika,
- ekrany menu wylatują z drukarki (Print › Sensors › Manual Calibration), kamera przelatuje przez wybraną pozycję,
- czujnik jeździ w poprzek toru na żółtym suwaku: w szerszej drukarce stoi obok etykiet dalej w prawo niż w ZT411.

## Sceny

| Czas | Lektor |
|---|---|
| 0:00 | Czy twoja Zebra ZT421 pokazuje komunikat „Media Out”, a etykiety są założone? |
| 0:06 | W tej drukarce czujnik etykiet się przesuwa. Gdy stoi obok etykiet, drukarka ich nie widzi. |
| 0:11,5 | Otwórz pokrywę, podnieś głowicę i wyjmij taśmę barwiącą. |
| 0:15,5 | Znajdź zielone światło czujnika. Ma padać na etykiety i przechodzić tylko przez przerwę między nimi. |
| 0:21,5 | Jeśli świeci obok, przesuń czujnik żółtym suwakiem. |
| 0:25 | Przy etykietach z otworem ustaw światło dokładnie na otworze. |
| 0:29 | Załóż taśmę, zamknij głowicę i pokrywę. Na ekranie wybierz Print, Sensors i Manual Calibration. |
| 0:35,5 | Naciśnij PAUSE. Niebieski ekran oznacza, że drukarka jest gotowa. |
| 0:39,5 | Komunikat wraca? Czujnik może być uszkodzony. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. |

## Fakty

- czujnik etykiet w ZT411/ZT421 jest przesuwny: jego światło (zielone) ma padać na etykiety i przechodzić tylko przez przerwę między nimi; przy etykietach z otworem – dokładnie na otwór,
- położenie czujnika zmienia się żółtym suwakiem pod torem etykiet,
- po zmianie: Print › Sensors › Manual Calibration, potem PAUSE; niebieski ekran = drukarka gotowa,
- komunikat wraca mimo poprawnie ustawionego czujnika – czujnik może być uszkodzony (serwis).

## Tytuł i tagi

`tytul.txt`. Opis: `opis-youtube.txt`. Napisy: `napisy-pl.srt`.
