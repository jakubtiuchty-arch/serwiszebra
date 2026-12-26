# Zebra ZD621t: komunikat Ribbon Out, skończyła się taśma barwiąca

**Zlecenie:** seria „jedna usterka = jeden film” na ZD620d, ZD620t, ZD621d i ZD621t.
**Dlaczego ta usterka:** drukarka zatrzymuje się w połowie etykiety, a odruchowe wyłączenie kasuje zaczęty wydruk; do wymiany rolek trzeba wiedzieć, która gilza idzie na górę i kiedy rolka jest zablokowana.
**Format:** 1:04,5 s, 1920×1080, 60 kl./s, kompozycja `zd621t-brak-tasmy` (`wideo/src/zd62x/BrakTasmy.tsx`, eksport `Zd621tBrakTasmy`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'ZD621t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> zd62x/BrakTasmy`; lista filmów serii: `ZT_KAT=zd62x node scripts/zt-seria.mjs` (pisze `src/zd62x/Seria.ts`).
**Źródła:** ZD620 User Guide i ZD621 User Guide (Zebra): komunikat Ribbon Out, diody STATUS i SUPPLIES, trzpienie taśmy (prawy na sprężynie, lewy z wycięciami), górne pokrętło, przycisk wysuwu, rodzaj druku w sterowniku.

## Pomysł na ruch

- film prowadzi koniec taśmy: na początku srebrny koniec starej, w środku filmu klejący początek nowej, tą samą drogą z dolnej rolki pod głowicę i na górę
- po nazwie modelu sama taśma bez drukarki: rolka się kończy, srebro dochodzi do głowicy, czerwone zalanie, ekran z komunikatem i BRAK TAŚMY
- rząd pięciu diod w zbliżeniu dla drukarek bez ekranu: pierwsza czerwona, czwarta miga
- cała wymiana rolek od pełnej z góry do napięcia pokrętłem to jedno ujęcie; zbliżenie wycięć w gilzie, które wskakują na lewy trzpień
- zielone zalanie i GOTOWE na zatrzaśnięciu pokrywy, potem jedno naciśnięcie i wydruk rusza dalej

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZD621t świeci na czerwono i pokazuje komunikat „Ribbon Out”? | nazwa modelu nad drukarką; sama taśma: na dolnej gilzie zostaje srebrny koniec i biegnie do głowicy; czerwone zalanie, zbliżenie ekranu z komunikatem Ribbon Out |
| 0:06 | To znaczy: skończyła się taśma barwiąca. Nie masz ekranu? Wtedy pierwsza dioda świeci na czerwono, a czwarta miga. | BRAK TAŚMY za drukarką; rząd diod bez ekranu w kadrze: pierwsza czerwona, czwarta miga |
| 0:13 | Nie wyłączaj drukarki, bo stracisz zaczęty wydruk. Pociągnij żółte zatrzaski i otwórz pokrywę. | znak zakazu na przycisku zasilania, zaczęty wydruk przy szczelinie, żółty zatrzask z boku i pokrywa w górę |
| 0:18,5 | Koniec taśmy jest srebrny. Po nim drukarka poznaje, że trzeba założyć nową. | sama taśma ze srebrnym końcem, potem wnętrze drukarki: srebro przy głowicy zatrzymuje druk |
| 0:23,5 | Zdejmij pełną rolkę z góry. Na jej miejsce przełóż pustą gilzę z dołu. | pełna rolka schodzi z góry, pusta gilza przechodzi z dołu na górę |
| 0:28 | Nową taśmę załóż na dół. Najpierw prawa strona, potem lewa, aż wycięcia wskoczą na miejsce. | nowa rolka wjeżdża pochylona, najpierw prawa strona na sprężynę, potem lewa; zbliżenie, wycięcia wskakują |
| 0:34 | Przeprowadź taśmę przed głowicą i przyklej ją do górnej gilzy. Obróć pokrętło do tyłu, aż będzie napięta. | klejący początek taśmy idzie przed głowicą i przykleja się do górnej gilzy; górne pokrętło obraca się do tyłu, taśma się napina |
| 0:40,5 | Zamknij pokrywę i raz naciśnij przycisk wysuwu. Drukarka dokończy wydruk. | pokrywa w dół, zielone zalanie, GOTOWE; jedno krótkie naciśnięcie przycisku wysuwu, wydruk idzie dalej |
| 0:45,5 | Masz etykiety termiczne? Drukują bez taśmy. Wyjmij ją i ustaw w sterowniku druk termiczny. | etykiety termiczne: taśma wyjeżdża z drukarki, w prawdziwym oknie sterownika rodzaj druku zmienia się na termiczny |
| 0:51,5 | Taśma jest nowa, a komunikat wraca? Czujnik taśmy może być uszkodzony. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | nowa taśma jest w środku, pokrywa się zamyka, komunikat wraca na ekran; plansza serwisu |

## Fakty

- Ribbon Out na ekranie = skończyła się taśma barwiąca; STATUS świeci na czerwono, SUPPLIES miga na czerwono
- koniec taśmy barwiącej jest srebrny (odblaskowy), po nim drukarka rozpoznaje brak taśmy
- wyłączenie drukarki przed wymianą taśmy kasuje dane wydruku
- pustą gilzę z dołu przekłada się na górę, nową rolkę zakłada na dół
- rolkę zakłada się najpierw prawą stroną na trzpień ze sprężyną, potem lewą, i obraca, aż wycięcia wskoczą
- po wymianie jedno naciśnięcie przycisku wysuwu (FEED) wznawia druk
- przy etykietach termicznych taśmy się nie zakłada
