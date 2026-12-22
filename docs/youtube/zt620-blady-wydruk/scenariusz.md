# Zebra ZT620 drukuje blado

**Zlecenie:** seria „jedna usterka = jeden film” na ZT610 i ZT620.
**Dlaczego ta usterka:** blady kod się nie czyta, a pierwsze kroki (czyszczenie głowicy, Darkness, Print Speed, Print Type) użytkownik zrobi sam.
**Format:** 57,0 s, 1920×1080, 60 kl./s, kompozycja `zt620-blady-wydruk` (`wideo/src/zt610/Blado.tsx`, eksport `Zt620BladyWydruk`, wspólna choreografia dla obu modeli; zestaw `wideo/src/zt610/Zestaw.tsx`, model `wideo/src/zt610/model.ts`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, `muzyka.json` (utwór „czerń”). Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-podglad.sh zt610/Blado <katalog>`, potem `zt231-render.sh <paczka> <katalog gotowych> zt620-blady-wydruk zebra-zt620-blady-wydruk` (albo całość: `zt-final.sh <katalog> <gotowe> zt610/Blado`). Lista filmów serii: `ZT_KAT=zt610 node scripts/zt-seria.mjs`.
**Źródła:** docs.zebra.com, „ZT610/ZT620 Industrial Printer with Color Touch Display User Guide”: Print Quality, dobór zaczernienia i prędkości, problemy z jakością druku. Czyszczenie głowicy i wałka według tych samych kroków co w filmie o ZT510 (ZT510 User Guide, s. 157–159).

## Pomysł na ruch

- wydruk nabiera czerni razem z kolejnymi krokami: ledwo widoczny kod na początku, ciemniejszy po czyszczeniu, jeszcze ciemniejszy po Darkness i Print Speed, pełna czerń przy GOTOWE,
- ekran dotykowy i pas etykiet stoją obok siebie: każde kliknięcie w menu wysuwa etykietę ciemniejszą od poprzedniej, przy Print Speed pas dodatkowo zwalnia,
- nowe sceny wchodzą kodem kreskowym: kreski grubieją, aż zasłonią kadr; reszta przejść kołem z konkretnego punktu,
- czyszczenie pokazane na samej głowicy od spodu; w filmie o białych liniach kamera zostaje w drukarce i jedzie razem z patyczkiem,
- Print Type: ekran i drukarka zmieniają się razem, taśma wyjeżdża na bok, zanim zaznaczy się Direct Thermal,
- wielkie słowa: BLADY WYDRUK czarne na żółtym (ostrzeżenie, nie awaria), GOTOWE białe na zielonym.

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZT620 drukuje blado, a kody ledwo widać? | z drukarki wychodzi prawie biała etykieta; żółte zalanie, słowo BLADY WYDRUK, „kod ledwo widać” |
| 0:05 | Zacznij od głowicy. Podnieś pokrywę, obróć dźwignię do góry i wyjmij taśmę oraz etykiety. | zbliżenie na głowicę, pokrywa i dźwignia w górę, taśma i etykiety wyjeżdżają na bok |
| 0:11 | Dotknij metalowej ramy. Potem patyczkiem z alkoholem izopropylowym przetrzyj brązowy pasek głowicy. | żółte kręgi na metalowej ramie; sama głowica od spodu, patyczek jedzie od końca do końca brązowego paska, za nim znika osad |
| 0:17 | Wyczyść też wałek, obracając go ręką. Poczekaj, aż alkohol odparuje. | patyczek na wałku, strzałka obrotu, mokra warstwa alkoholu znika od lewej do prawej |
| 0:21,5 | Dalej blado? Wybierz Print, Print Quality, Darkness i podnieś liczbę o kilka kroków. Skala ma od zera do trzydziestu. | druk ciemniejszy, ale dalej blady; ekran dotykowy Menu › Print › Print Quality › Darkness, od 15.0 do 19.0, każde kliknięcie to ciemniejsza etykieta na pasie obok; żółta ramka na skali 0–30 |
| 0:29,5 | Zwolnij też druk. Print Speed jest w tym samym menu. | wolniejszy druk z bliska; Print Speed od 6.0 do 3.0, pas zwalnia; na liście Print Quality ramka obejmuje oba ustawienia |
| 0:33,5 | Sprawdź również Print Type. Z taśmą barwiącą ma być Thermal Transfer, bez taśmy Direct Thermal. | ekran z lewej, otwarta drukarka z prawej: z taśmą Thermal Transfer; dźwignia w górę, taśma wyjeżdża na bok, dźwignia w dół, bez taśmy Direct Thermal |
| 0:39,5 | Kreski są czarne i równe? Gotowe. Zostaw najniższe zaczernienie, przy którym druk jest wyraźny. | zielone zalanie, czarne i równe kreski, GOTOWE; potem Darkness krok po kroku w dół do 16.0 (za blado) i jeden krok z powrotem na 17.0, zielona ramka na najbledszej etykiecie, która jest jeszcze wyraźna |
| 0:45 | Dalej blado? Głowica może być zużyta. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | czerwone zalanie, znów blada etykieta; głowica od spodu, „starty pasek grzejny”; plansza końcowa |

## Fakty

- Menu > Print > Print Quality: Darkness i Print Speed; najniższe zaczernienie, przy którym druk jest dobry, wolniejszy druk = lepsza jakość,
- Print Type w tym samym menu: Thermal Transfer z taśmą barwiącą, Direct Thermal bez taśmy,
- skala Darkness 0,0–30,0; wartości w filmie (od 15.0 do 19.0, potem 17.0) są przykładowe,
- Print Speed od 6.0 do 3.0 to przykład; zakres na suwaku 2.0–12.0 przyjęty dla głowicy 203 dpi, **nie ma go w zebranych faktach, do sprawdzenia przed publikacją**,
- czyszczenie: ładunek na metalową ramę, alkohol izopropylowy 99,7%, brązowy pasek, wałek obracany ręką, poczekać, aż alkohol odparuje,
- rysy na pasku w ostatniej scenie i mokra warstwa na wałku to schemat, nie rysunek z instrukcji,
- w filmie drukarka cały czas jest gotowa: STATUS świeci na zielono, ekran bez komunikatu.

## Tytuł i tagi

`tytul.txt`, `opis-youtube.txt`. Napisy: `napisy-pl.srt`.
