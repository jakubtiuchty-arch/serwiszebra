# Zebra ZT230: OUT OF MEMORY

**Zlecenie:** seria „jedna usterka = jeden film” na ZT220 i ZT230.
**Dlaczego ta usterka:** etykieta się nie drukuje, a drugi wiersz komunikatu mówi, czego drukarka nie zdołała zapisać; zwykle wystarczy ustawić szerokość druku i odchudzić projekt.
**Format:** 53,5 s, 1920×1080, 60 kl./s, kompozycja `zt230-brak-pamieci` (`wideo/src/zt231/Pamiec200.tsx`, eksport `Zt230BrakPamieci`, zestawy `Zestaw.tsx` i `Zestaw200.tsx`, model `model.ts` + `obudowa200.ts`, wersja `'ZT230'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> Pamiec200`; lista filmów serii: `node scripts/zt-seria.mjs` (pisze `src/zt231/Seria.ts`).
**Źródła:** ZT220/ZT230 User Guide (Zebra): tabela komunikatów (Out of Memory: Storing Graphic, Format, Bitmap), ustawienie PRINT WIDTH, przyciski i menu ZT230.

## Pomysł na ruch

- motyw: pojemnik, który się przelewa; pamięć drukarki to pojemnik o stałej wysokości, a grafiki, czcionki i formaty to klocki sypiące się z góry
- na dnie leży pole druku: szerokość druku większa niż etykieta to puste pole, które też zajmuje miejsce
- gdy brakuje miejsca, klocki przechodzą przez krawędź i zalewają cały kadr; kolejne sceny też spadają z góry jak klocki
- każdy krok naprawy robi miejsce: puste pole znika i stos opada, potem wylatują grafiki i czcionki, na końcu etykieta mieści się z zapasem
- ruch klocków to policzona wcześniej symulacja brył zapisana w pliku, więc każda klatka jest powtarzalna
- czerwone zalanie z diody STATUS przy słowach „Out of memory”, zielone z tej samej diody, gdy komunikat znika

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZT230 pokazuje komunikat „Out Of Memory”? | wielkie ZT230, obok pojemnik „pamięć drukarki”, klocki sypią się ponad krawędź; zbliżenie na OUT OF MEMORY, czerwone zalanie ze STATUS, wielkie OUT OF MEMORY |
| 0:04,5 | Drukarce zabrakło pamięci. Drugi wiersz mówi, czego nie zapisała: grafiki, formatu albo obrazu etykiety. | klocki zasłaniają cały kadr; za nimi duży ekran: drugi wiersz podświetlony na żółto, STORING GRAPHIC, FORMAT, BITMAP razem z klockami „grafika”, „format”, „obraz etykiety” |
| 0:12 | Sprawdź szerokość druku. Fabrycznie obejmuje całą głowicę i zajmuje pamięć na próżno. | dno pojemnika: linia „szerokość druku” rośnie do całej głowicy, puste pole obok etykiety robi się żółte |
| 0:17,5 | Naciśnij lewy przycisk pod ekranem i wejdź w ustawienia. Znajdź szerokość druku. | panel i duży ekran: lewy przycisk, SETTINGS, OK, strzałka w prawo do PRINT WIDTH 832 |
| 0:22,5 | Podaje się ją w punktach. W wersji 203 dpi osiem punktów to jeden milimetr. Etykieta szeroka na 5 centymetrów to 400 punktów. | osiem czarnych punktów staje obok siebie, „1 mm”; pojemnik: „5 cm”, licznik 832 → 400, puste pole znika, stos opada |
| 0:31,5 | Odchudź też projekt etykiety: mniej dużych grafik i czcionek. | z pojemnika wylatują formaty („mniejszy projekt etykiety”), grafiki i czcionki: „mniej dużych grafik”, „mniej czcionek” |
| 0:35,5 | Sprawdź, czy program nie zapisuje danych w pamięci, której drukarka nie ma. | monitor z oknem sterownika; klocek „dane” leci do pamięci narysowanej przerywaną linią i spada na podłogę: „pamięć, której drukarka nie ma” |
| 0:39,5 | Wyślij etykietę jeszcze raz. Komunikat zniknął? Gotowe. | etykieta wpada do pojemnika, zielone zalanie ze STATUS, PRINTER READY, wydruk, GOTOWE |
| 0:43,5 | Komunikat wraca? Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | klocki znowu się przelewają, czerwone zalanie ze STATUS, „komunikat wraca”; plansza serwisu |

## Fakty

- OUT OF MEMORY: STATUS świeci na czerwono, drugi wiersz to STORING GRAPHIC, STORING FORMAT albo STORING BITMAP
- instrukcja każe ustawić szerokość druku na rzeczywistą szerokość etykiety, uprościć format i sprawdzić, czy dane nie idą do pamięci, której drukarka nie ma
- fabrycznie PRINT WIDTH ma wartość największą dla głowicy: 832 punkty w wersji 203 dpi
- 203 dpi to 8 punktów na milimetr, więc 50 mm to 400 punktów
- jeśli komunikat wraca, instrukcja odsyła do serwisu
- pojemnik i klocki to schemat; drukarka nie pokazuje zajętości pamięci na ekranie
