# Zebra ZT220: etykiety zjeżdżają na bok podczas druku

**Zlecenie:** seria „jedna usterka = jeden film” na ZT220 i ZT230.
**Dlaczego ta usterka:** pas etykiet z każdym odcinkiem odsuwa się od ścianki, a przyczyny są dwie: źle ustawione prowadnice albo nierówny docisk głowicy; lektor mówi, którym pokrętłem ruszyć przy zjeździe w lewo, a którym w prawo.
**Format:** 49 s, 1920×1080, 60 kl./s, kompozycja `zt220-etykiety-uciekaja-na-bok` (`wideo/src/zt231/NaBok200.tsx`, eksport `Zt220EtykietyUciekajaNaBok`, zestawy `Zestaw.tsx` i `Zestaw200.tsx`, model `model.ts` + `obudowa200.ts`, wersja `'ZT220'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> NaBok200`; lista filmów serii: `node scripts/zt-seria.mjs` (pisze `src/zt231/Seria.ts`).
**Źródła:** ZT220/ZT230 User Guide (Zebra): ładowanie etykiet (rolka do ścianki, prowadnica rolki, prowadnica przy głowicy), regulacja docisku głowicy (skala 1–4 co pół, kierunek zjazdu i pokrętło, najniższy docisk, przy którym druk jest dobry).

## Pomysł na ruch

- motyw: zjazd w bok i prowadnica; za drukarką stoi pas etykiet z cienką linią, przy której ma iść jego lewa krawędź
- pas zjeżdża z linii razem z etykietami w drukarce i z wielkim słowem, które na nim leży
- sceny też zsuwają się w bok: wpycha je ciemna prowadnica ze złotą krawędzią, a szczelina domyka się z kliknięciem
- czerwona linia na torze etykiet pokazuje, gdzie powinna iść krawędź; gdy etykiety do niej wrócą, linia zielenieje
- na końcu pas, słowo GOTOWE i etykiety stoją równo, a prowadnica dojeżdża do pasa i tylko go dotyka
- zielone zalanie pół sekundy po starcie sceny 8

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy etykiety w twojej drukarce Zebra ZT220 uciekają na bok? | nazwa modelu na pasie etykiet od pierwszej klatki; etykiety z każdym odcinkiem schodzą w prawo z czerwonej linii, pas i nazwa jadą razem z nimi; żółte zalanie od krawędzi etykiet, NA BOK zsunięte w bok |
| 0:04,5 | Najpierw rolka. Dosuń ją do ścianki, a prowadnicę rolki przysuń tak, żeby tylko jej dotykała. | prowadnica wpycha scenę z prawej; wnętrze bez obudowy: rolka dobija do ścianki, żółta prowadnica rolki dojeżdża i „tylko dotyka” |
| 0:10,5 | To samo zrób z prowadnicą przy głowicy. Ma dotykać krawędzi etykiet, ale ich nie ściskać. | to samo ujęcie dalej: głowica odjeżdża w górę, prowadnica przy głowicy dosuwa pas do linii, „dotyka krawędzi”; pokaz ściskania: pas wybrzusza się i wraca, „ale nie ściska” |
| 0:16 | Dalej uciekają? Wyrównaj docisk głowicy dwoma pokrętłami. | mechanizm z przodu: etykiety uciekają raz w prawo, raz w lewo, potem wracają na linię; DOCISK, dwa pokrętła ze skalą, wewnętrzne i zewnętrzne |
| 0:20 | Etykiety jadą w lewo? Zwiększ docisk na zewnętrznym pokrętle o jedną pozycję. | W LEWO na zsuniętym pasie; zewnętrzne pokrętło z 2 na 2,5, „o jedną pozycję wyżej”, etykiety wracają na linię, linia zielenieje |
| 0:25 | Jadą w prawo? Zwiększ docisk na wewnętrznym, tym przy ściance. | scena wjeżdża z drugiej strony; W PRAWO; wewnętrzne pokrętło, to przy ściance, z 2 na 2,5, etykiety wracają na linię |
| 0:29 | Druk jest już mocny? Zamiast zwiększać, zmniejsz docisk po drugiej stronie. | zbliżenie na mocny druk; plus przy zewnętrznym pokrętle przekreślony, minus przy wewnętrznym, skala z 2 na 1,5, etykiety wracają na linię |
| 0:33,5 | Etykiety idą prosto? Gotowe. | etykiety idą równo przy zielonej linii; zielone zalanie, prowadnica dojeżdża do pasa i go dotyka, GOTOWE stoi prosto |
| 0:36 | Nic nie pomaga? Głowica albo wałek mogą być krzywo zamontowane. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | etykiety znów uciekają, żółte zalanie; głowica skręcona względem czerwonej linii, potem odjeżdża i widać krzywy wałek, „krzywo zamontowane”; plansza serwisu |

## Fakty

- diody nie pokazują tej usterki, STATUS świeci na zielono; żółty kadr to samo ostrzeżenie filmu
- rolka stoi przy ściance, prowadnica rolki i prowadnica przy głowicy tylko dotykają, bez ściskania
- etykiety jadą w lewo: większy docisk na zewnętrznym pokrętle; w prawo: na wewnętrznym
- gdy druk jest już mocny, zamiast zwiększać zmniejsza się docisk po drugiej stronie
- skala pokręteł ma wartości 1–4 co pół, jedna pozycja to 0,5
