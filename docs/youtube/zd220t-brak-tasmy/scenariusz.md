# Zebra ZD220t: nie ma taśmy barwiącej, dioda miga na czerwono

**Zlecenie:** seria „jedna usterka = jeden film” na ZD220d, ZD220t, ZD230d i ZD230t.
**Dlaczego ta usterka:** drukarka zatrzymuje się w połowie etykiety, a odruchowe wyłączenie kasuje zaczęty wydruk; do wymiany rolek trzeba wiedzieć, która gilza idzie na górę i kiedy rolka jest zablokowana.
**Format:** 57,5 s, 1920×1080, 60 kl./s, kompozycja `zd220t-brak-tasmy` (`wideo/src/zd220/BrakTasmy.tsx`, eksport `Zd220tBrakTasmy`, zestaw `wideo/src/zd220/Zestaw.tsx`, model `wideo/src/zd220/model.ts`, wersja `'ZD220t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `ZT_KAT=zd220 wideo/scripts/zt-final.sh <katalog> <gotowe> zd220/BrakTasmy`; lista filmów serii: `ZT_KAT=zd220 node scripts/zt-seria.mjs` (pisze `src/zd220/Seria.ts`).
**Źródła:** ZD200 Series User Guide (Zebra), wersja termotransferowa: srebrny koniec taśmy, dioda STATUS, trzpienie taśmy (prawy na sprężynie, lewy z wycięciami), górne pokrętło, przycisk FEED, rodzaj druku w sterowniku.

## Pomysł na ruch

- film prowadzi koniec taśmy: na początku srebrny koniec starej, w środku filmu klejący początek nowej, tą samą drogą z dolnej rolki pod głowicę i na górę
- otwarcie na samej taśmie bez drukarki: rolka się kończy, srebro dochodzi do głowicy, czerwone zalanie i BRAK TAŚMY
- drukarka bez klapy: srebro dochodzi do linii grzejnej i druk staje w pół etykiety
- cała wymiana rolek od pełnej z góry do napięcia pokrętłem to jedno ujęcie; zbliżenie wycięć w gilzie, które wskakują na lewy trzpień
- zielone zalanie z diody i GOTOWE na zatrzaśnięciu klapy, potem jedno naciśnięcie i wydruk rusza dalej

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy w twojej drukarce Zebra ZD220t skończyła się taśma barwiąca, a dioda miga na czerwono? | sama taśma: na dolnej gilzie zostaje srebrny koniec i biegnie do głowicy; czerwone zalanie, BRAK TAŚMY, zbliżenie migającej diody STATUS |
| 0:07 | Koniec taśmy jest srebrny. Drukarka go widzi i zatrzymuje druk. | srebrny koniec na całej drodze taśmy; drukarka bez klapy drukuje i staje w pół etykiety |
| 0:11,5 | Nie wyłączaj jej, bo stracisz zaczęty wydruk. Pociągnij żółte zatrzaski i otwórz pokrywę. | znak zakazu na przycisku zasilania, „zaczęty wydruk” przy szczelinie, żółte zatrzaski i klapa w górę |
| 0:17 | Zdejmij pełną rolkę z góry. Na jej miejsce przełóż pustą gilzę z dołu. | srebrny koniec nawija się na górną rolkę, pełna rolka schodzi z góry, pusta gilza przechodzi z dołu na górę |
| 0:21,5 | Nową taśmę załóż na dół. Najpierw prawa strona, potem lewa, aż wycięcia wskoczą na miejsce. | nowa rolka wjeżdża pochylona, najpierw prawa strona na sprężynę, potem lewa; zbliżenie, wycięcia wskakują |
| 0:27 | Przeprowadź taśmę przed głowicą i przyklej ją do górnej gilzy. | klejący początek taśmy idzie przed głowicą i przykleja się do górnej gilzy |
| 0:31 | Obróć górne pokrętło do tyłu, aż taśma będzie napięta. | górne pokrętło obraca się górą do tyłu, taśma się napina |
| 0:34,5 | Zamknij pokrywę i raz naciśnij przycisk ze strzałką. Drukarka dokończy wydruk. | klapa w dół, zielone zalanie, GOTOWE; jedno krótkie naciśnięcie przycisku ze strzałką, wydruk idzie dalej |
| 0:39,5 | Drukujesz na etykietach termicznych? Wyjmij taśmę i ustaw w sterowniku druk termiczny. | etykiety termiczne: taśma wyjeżdża z drukarki, w sterowniku rodzaj druku zmienia się na termiczny |
| 0:44,5 | Taśma jest nowa, a dioda dalej miga? Czujnik może być uszkodzony. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | nowa taśma jest w środku, klapa się zamyka, dioda dalej miga na czerwono; plansza serwisu |

## Fakty

- koniec taśmy barwiącej jest srebrny (odblaskowy), po nim drukarka rozpoznaje brak taśmy i miga na czerwono
- wyłączenie drukarki przed wymianą taśmy kasuje dane wydruku
- pustą gilzę z dołu przekłada się na górę, nową rolkę zakłada na dół
- rolkę zakłada się najpierw prawą stroną na trzpień ze sprężyną, potem lewą, i obraca, aż wycięcia wskoczą
- po wymianie jedno naciśnięcie przycisku FEED wznawia druk
- przy etykietach termicznych taśmy się nie zakłada
