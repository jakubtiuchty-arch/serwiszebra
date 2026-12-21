# Zebra ZT421 zostawia na etykietach białe linie

**Zlecenie:** Jakub, 20.12.2026 – seria „jedna usterka = jeden film” na ZT411 i ZT421 (port filmu `zt231-biale-linie`).
**Dlaczego ta usterka:** biała linia wzdłuż wydruku to najbardziej widoczny objaw brudnej albo zużytej głowicy; film pokazuje, jak odróżnić jedno od drugiego.
**Format:** 53,5 s, 1920×1080, 60 kl./s, kompozycja `zt421-biale-linie` (`wideo/src/zt411/Linie.tsx`, eksport `Zt421BialeLinie`, wspólny zestaw `wideo/src/zt411/Zestaw.tsx`, model `wideo/src/zt411/model.ts`). Ta sama choreografia co ZT411 (`zt411-biale-linie`); ZT421: głowica i etykiety szersze (podkład 10,6 cm), linia 4,4 cm w poprzek drukarki, plany ogólne oddalone 1,12 raza.
**Lektor:** `lektor.mp3` (gotowy). Muzyka: utwór `linie` (120 BPM), cięcia w `muzyka.json`, montaż `wideo/scripts/zt-dzwiek.py <katalog utworów> zt421-biale-linie`. Cięcia takie same jak w filmie ZT231 (te same początki scen): scena 1 z 16 s źródła, scena 2 wraca na pulsujący początek, od sceny 5 pełne falowanie, scena 9 z 46 s, koniec utworu razem z końcem filmu. Krótkie cisze przed głowicą od spodu (scena 2) i przed powrotem linii (scena 9). Efekty: `../zt231-*/efekty/`, `../zt-efekty/`, `../zt111-dioda/efekty/`, `../opaski-efekty/`.
**Render:** `wideo/scripts/zt-podglad.sh zt411/Linie <katalog>`, potem `zt231-render.sh <paczka> <katalog gotowych> zt421-biale-linie zebra-zt421-biale-linie` (albo całość: `zt-final.sh <katalog> <gotowe> zt411/Linie`); podgląd: `SERWIS=<paczka> FILM=zt421-biale-linie ./scripts/zt231-arkusz.sh <arkusz.jpg> 30`.
**Źródła:** ZT411/ZT421 User Guide (Zebra): Cleaning Schedule and Procedures, Cleaning the Printhead and Platen Roller, PAUSE Self-Test.

## Pomysł na ruch

Motyw: jedna biała pionowa linia (jak w ZT231).

- jedna biała pionowa linia stoi przez pierwsze pięć scen w tej samej kolumnie kadru; za nią zmienia się obraz: etykiety, cała drukarka, wielkie słowo BIAŁE LINIE, głowica od spodu, wnętrze ZT421,
- kolejne sceny otwierają się z tej linii na boki jak drzwi,
- linia na etykietach jest naprawdę w druku (brak czerni w jednej kolumnie, `martwe` wstęgi wydruku), a kamera stoi w płaszczyźnie tej kolumny, więc pokrywa się z linią w kadrze,
- przy ładunku z rąk linia na chwilę łamie się w zygzak wyładowania,
- znika w chwili, gdy mija ją patyczek z alkoholem; ten sam ruch zmienia ciemne tło na jasne i kończy się słowem CZYSTO,
- po teście w jej miejscu zostaje tylko zielony przerywany ślad; w ostatniej scenie linia wraca dokładnie w to samo miejsce i prowadzi do spalonego punktu.

## Sceny

| Czas | Lektor |
|---|---|
| 0:00 | Czy twoja Zebra ZT421 zostawia na etykietach białe linie? |
| 0:04 | Głowica drukuje rzędem setek małych punktów. Biała linia to punkt, który nie grzeje. |
| 0:09 | Czasem jest tylko brudny. Otwórz pokrywę, podnieś głowicę i wyjmij taśmę oraz etykiety. |
| 0:15 | Dotknij metalowej ramy drukarki. Ładunek z rąk może uszkodzić głowicę. |
| 0:19 | Patyczkiem z alkoholem izopropylowym przetrzyj brązowy pasek, od końca do końca. |
| 0:24 | Wyczyść też wałek i obracaj go ręką. Poczekaj, aż alkohol odparuje. |
| 0:29 | Teraz test. Wyłącz drukarkę, przytrzymaj PAUSE i włącz ją. Wydrukuje piętnaście etykiet. |
| 0:35 | Linia zniknęła? Gotowe. Czyść głowicę przy każdej nowej rolce taśmy. |
| 0:39 | Linia jest zawsze w tym samym miejscu? Ten punkt jest spalony i trzeba wymienić głowicę. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. |

Obraz w scenach:

1. etykiety jadą po podłodze na widza, odjazd do całej drukarki, linia wyrasta z etykiety, czerwień, BIAŁE LINIE (linia przechodzi między słowami),
2. rząd punktów pod brązowym paskiem zapala się, jeden zostaje ciemny, spod niego zjeżdża etykieta z linią; „nie grzeje”, zbliżenie na „brud”,
3. drzwi komory w górę, dźwignia i głowica w górę, taśma zjeżdża z trzpieni przez otwarty bok, etykiety cofają się spod głowicy i rolka wyjeżdża,
4. „najpierw metalowa rama” (ścianka mechanizmu), wyładowanie, fala dochodzi do głowicy: „ładunek szkodzi głowicy”,
5. patyczek od końca do końca po brązowym pasku, linia znika, CZYSTO,
6. wałek: patyczek, obrót, mokra warstwa wysycha od lewej do prawej,
7. wyłącznik z tyłu i PAUSE w podzielonym kadrze, 15 etykiet z licznikiem,
8. „linii nie ma”, zieleń, GOTOWE; patyczek po głowicy i nowa rolka taśmy na trzpieniu,
9. linia wraca na kolejnych etykietach w tym samym miejscu, „spalony punkt”, „głowica do wymiany”, plansza końcowa.

## Fakty (User Guide ZT411/ZT421)

- głowicę czyści się patyczkiem z zestawu Zebry albo patyczkiem z alkoholem izopropylowym 99,7%, wzdłuż brązowego paska od końca do końca, potem czeka się, aż alkohol odparuje,
- przed dotknięciem głowicy rozładować ładunek elektrostatyczny, dotykając metalowej ramy drukarki (albo opaską antystatyczną),
- kolejność z instrukcji: podnieść drzwi komory, dźwignią otworzyć głowicę, wyjąć taśmę i etykiety, wyczyścić pasek, standardowy (biały) wałek czyścić, obracając go ręką,
- harmonogram: głowica po każdej rolce taśmy (druk termotransferowy) albo po każdej rolce etykiet (druk termiczny); lektor mówi „przy każdej nowej rolce taśmy”,
- wałka linerless (ciemnobrązowego) nie czyści się alkoholem – film pokazuje standardowy wałek,
- PAUSE Self-Test: wyłączyć drukarkę, przytrzymać PAUSE przy włączaniu (do zgaśnięcia pierwszej diody panelu); drukarka drukuje 15 etykiet i sama się pauzuje; test służy m.in. do sprawdzenia, czy wszystkie punkty głowicy działają,
- linie, które po czyszczeniu zostają w tym samym miejscu, oznaczają spalone punkty: głowica do wymiany.

Uproszczenia w obrazie: punkty głowicy pokazane schematycznie (co 1 mm; w rzeczywistości 8 na milimetr przy 203 dpi i 12 przy 300 dpi; ZT421 nie ma wersji 600 dpi), etykieta testowa ma umowny nadruk z czarnym pasem (na samych kreskach kodu linia ginie).

## Tytuł i tagi

`tytul.txt`. Opis: `opis-youtube.txt`. Napisy: `napisy-pl.srt`.
