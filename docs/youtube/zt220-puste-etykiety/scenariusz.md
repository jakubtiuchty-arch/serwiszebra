# Zebra ZT220: etykiety wychodzą z drukarki całkiem puste

**Zlecenie:** seria „jedna usterka = jeden film” na ZT220 i ZT230.
**Dlaczego ta usterka:** drukarka nie zgłasza błędu i normalnie wysuwa etykiety, tylko bez druku; test z przyciskiem CANCEL od razu dzieli przyczyny na komputer i drukarkę, a najczęściej brakuje taśmy barwiącej albo leży ona farbą w złą stronę.
**Format:** 56 s, 1920×1080, 60 kl./s, kompozycja `zt220-puste-etykiety` (`wideo/src/zt231/Puste200.tsx`, eksport `Zt220PusteEtykiety`, zestawy `Zestaw.tsx` i `Zestaw200.tsx`, model `model.ts` + `obudowa200.ts`, wersja `'ZT220'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> Puste200`; lista filmów serii: `node scripts/zt-seria.mjs` (pisze `src/zt231/Seria.ts`).
**Źródła:** ZT220/ZT230 User Guide (Zebra): włączanie z przytrzymanym CANCEL (wydruk ustawień i sieci), próba paznokciem na etykiecie, ładowanie taśmy barwiącej (farba na zewnątrz rolki, taśma pod głowicą, gilza, dźwignia), wydruk konfiguracji ZT200.

## Pomysł na ruch

- motyw: biel, w której czegoś brakuje; druk schodzi z nazwy modelu i zostaje kontur z białym środkiem
- długi pas czystych etykiet jedzie ze szczeliny na podłogę i w stronę kamery
- sceny zmienia czysta etykieta: rośnie ze swojego miejsca na cały kadr i zjeżdża dołem, jak przy wysuwaniu z drukarki
- taśma barwiąca, której nie ma w drukarce, jest narysowana takim samym konturem na pustych trzpieniach; prawdziwe rolki wjeżdżają dokładnie w ten kontur
- wstęga taśmy odwraca się z błyszczącej folii na matową stronę z napisem FARBA, potem kamera obchodzi rolkę i widać, że ta strona dotyka etykiety
- kontur słowa GOTOWE zapełnia się drukiem dopiero po założeniu taśmy
- zielone zalanie pół sekundy po starcie sceny 8

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZT220 wysuwa etykiety, ale wszystkie są puste? | nazwa modelu od pierwszej klatki, druk z niej schodzi i zostaje kontur; pas czystych etykiet z bliska, żółte zalanie od etykiet, PUSTE jako kontur |
| 0:05 | Zrób test bez komputera. Wyłącz drukarkę, przytrzymaj CANCEL i włącz ją. Puść, kiedy zgaśnie pierwsza dioda. | komputer z prawdziwym oknem sterownika odjeżdża z kadru, „test bez komputera”; kadr na pół: przełącznik z tyłu i panel; „wyłącz”, „przytrzymaj CANCEL”, „włącz”, „puść, gdy zgaśnie” |
| 0:12,5 | Wyszła etykieta pełna tekstu? Drukarka jest sprawna. Szukaj błędu w sterowniku albo w projekcie etykiety. | etykieta z ustawieniami drukarki, „etykieta pełna tekstu”; kontur słowa SPRAWNA zapełnia się drukiem; prawdziwe okno sterownika z ramką przy zaczernieniu i rodzaju druku, obok projekt etykiety z pustymi polami |
| 0:19 | Test też jest pusty? Sprawdź, czy etykiety potrzebują taśmy barwiącej. Szybko zarysuj jedną paznokciem. | żółty kadr, czysta etykieta z testu; pokrywa w górę, na pustych trzpieniach kontur brakującej taśmy barwiącej; jedna etykieta z bliska, paznokieć zostawia ślad |
| 0:25,5 | Została ciemna kreska? To etykieta termiczna, drukuje bez taśmy. | ślad ciemnieje, „etykieta termiczna”; drukarka z otwartą pokrywą i pustymi trzpieniami drukuje, „drukuje bez taśmy” |
| 0:30 | Nie ma kreski? Załóż taśmę. Farba ma być na zewnątrz rolki i dotykać etykiety. | ślad zostaje blady, „nie ma kreski”; rolka taśmy i gilza wjeżdżają w kontur; wstęga odwraca się farbą na zewnątrz, „farba dotyka etykiety” i zostaje na niej druk |
| 0:35,5 | Przeciągnij ją pod głowicą, nawiń na gilzę i opuść dźwignię, aż zablokuje głowicę. | nawlekanie w jednym ujęciu: pod głowicą, na gilzę, dźwignia w dół, „głowica zablokowana”, pokrywa w dół |
| 0:41 | Tekst jest na etykiecie? Gotowe. | za czystą etykietą wychodzą etykiety z tekstem; zielone zalanie, kontur GOTOWE zapełnia się drukiem |
| 0:43,5 | Dalej pusto? Głowica albo jej kabel mogą być uszkodzone. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | druk schodzi ze słowa, żółty kadr i znów czyste etykiety; głowica z kablem uniesiona nad czystym pasem, „kabel głowicy”, „mogą być uszkodzone”; plansza serwisu |

## Fakty

- diody nie pokazują tej usterki, STATUS świeci na zielono; żółty kadr to samo ostrzeżenie filmu
- CANCEL trzymany przy włączaniu, aż zgaśnie pierwsza dioda (STATUS), daje wydruk ustawień drukarki i sieci
- gdy ten wydruk ma tekst, drukarka działa, a błąd jest w sterowniku albo w projekcie etykiety
- ciemna kreska po szybkim zarysowaniu paznokciem oznacza etykietę termiczną, która drukuje bez taśmy
- do ZT220 i ZT230 pasuje tylko taśma z farbą na zewnątrz rolki; farba leży na etykiecie
- taśma idzie pod głowicą na pustą gilzę, potem dźwignia w dół aż do zablokowania głowicy
