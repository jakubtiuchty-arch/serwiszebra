# Zebra ZT421 „Cutter Error”: jak odblokować gilotynę

**Zlecenie:** Jakub, 20.12.2026 – seria „jedna usterka = jeden film” na ZT411 i ZT421 (port filmu `zt231-cutter-error`).
**Dlaczego ta usterka:** gilotyna staje w połowie cięcia, bo na ostrzu zbiera się klej z etykiet; drukarka czeka, aż ostrze zejdzie z drogi etykiet. Większość przypadków załatwia czyszczenie i olej według instrukcji, bez serwisu.
**Format:** 54 s, 1920×1080, 60 kl./s, kompozycja `zt421-cutter-error` (`wideo/src/zt411/Gilotyna.tsx`, eksport `Zt421CutterError`, wspólny zestaw `wideo/src/zt411/Zestaw.tsx`, model `wideo/src/zt411/model.ts` z gilotyną serii). Ta sama choreografia co ZT411 (`zt411-cutter-error`); ZT421 jest szersza o 6,7 cm (dłuższa gilotyna, plany ogólne oddalone 1,12 raza).
**Lektor:** `lektor.mp3` (gotowy). Muzyka: utwór `noz` (120 BPM), cięcia w `muzyka.json`, montaż `wideo/scripts/zt-dzwiek.py <katalog utworów> zt421-cutter-error`. Utwór gra do 44,5 s źródła (scena 9 trafia w jego koniec, więc muzyka gaśnie, gdy gilotyna znowu staje), cisza 52–56 s źródła nie jest używana, a uderzenie z 56 s pada na cięcie do planszy końcowej i wybrzmiewa pod adresem. Krótkie cisze tuż przed obu czerwonymi alarmami (do najbliższego taktu). Efekty: `../zt231-*/efekty/`, `../zt-efekty/`, `../opaski-efekty/`.
**Render:** `wideo/scripts/zt-podglad.sh zt411/Gilotyna <katalog>`, potem `zt231-render.sh <paczka> <katalog gotowych> zt421-cutter-error zebra-zt421-cutter-error` (albo całość: `zt-final.sh <katalog> <gotowe> zt411/Gilotyna`); podgląd: `SERWIS=<paczka> FILM=zt421-cutter-error ./scripts/zt231-arkusz.sh <arkusz.jpg> 30`.
**Źródła:** ZT411/ZT421 User Guide (Zebra): Cleaning and Lubricating the Standard Cutter Module, Cleaning Schedule and Procedures, Troubleshooting (komunikat o ostrzu na drodze etykiet).

## Pomysł na ruch

Motyw: cięcie. Ostrze gilotyny tnie nie tylko etykiety, ale też kadr.

- film zaczyna się zbliżeniem mechanizmu bez obudowy: ostrze w kształcie V tnie etykiety w rytm muzyki, trzecie cięcie rozcina kadr i spod spodu wyłania się cała drukarka, a obudowa składa się dookoła,
- przy „Cutter Error” ostrze staje w połowie: kadr jest rozcięty tylko do połowy (pęknięcie leży na wysokości ostrza i kończy się przy etykiecie) i wisi, dopóki gilotyna jest zablokowana; czerwień wylewa się z ekranu, za drukarką staje „CUTTER ERROR”,
- osłona robi się przezroczysta, czerwona linia obrysowuje ostrze, które stoi na drodze etykiety; ostrze szarpie się kilka razy w rytm słów,
- każda następna scena odsłania się cięciem kadru pod innym kątem (z lewej, z prawej, ukośnie) – przejścia biorą się z tego, co robi gilotyna,
- wyłącznik i gniazdko za drukarką; sama gilotyna na żółtym tle i „OSTRE” (żółć wylewa się z czubka ostrza),
- jedno długie ujęcie: pokrywa, etykiety wyciągnięte spod gilotyny, śruba radełkowa wykręca się kilkoma obrotami i odlatuje, osłona wysuwa się do przodu i w górę, na ostrzu widać klej, patyczek z alkoholem jedzie wzdłuż ostrza i zbiera klej, mokry ślad wysycha,
- olej: patyczek kładzie grubą warstwę, nadmiar spływa w czubek litery V, drugie przejście zostawia cienką; osłona i śruba wracają tą samą drogą,
- kabel wraca do gniazdka, wyłącznik na I, ostrze samo podnosi się na miejsce, zieleń wylewa się z diody STATUS, „GOTOWE”, gilotyna znowu tnie w rytm, obok drukarki wtacza się nowa rolka („po każdej rolce”),
- błąd wraca: ostrze znowu staje, kadr znowu rozcięty do połowy; plansza końcowa wchodzi ostatnim cięciem, a etykieta z adresem przechodzi przez gilotynę prosto.

## Sceny

| Czas | Lektor |
|---|---|
| 0:00 | Czy twoja Zebra ZT421 z gilotyną pokazuje komunikat „Cutter Error”? |
| 0:05 | Ostrze zatrzymało się na drodze etykiet. Drukarka czeka, aż je odblokujesz. |
| 0:10 | Najpierw wyłącz drukarkę i wyjmij kabel z gniazdka. Ostrze jest ostre, nie dotykaj go palcami. |
| 0:16 | Otwórz pokrywę i wyjmij etykiety z gilotyny. Odkręć śrubę i zdejmij osłonę. |
| 0:21 | Patyczkiem z alkoholem izopropylowym zetrzyj klej z ostrza. Poczekaj, aż wyschnie. |
| 0:26 | Nałóż na ostrze cienką warstwę oleju silikonowego. Nadmiar zetrzyj. |
| 0:31 | Załóż osłonę, dokręć śrubę, podłącz kabel i włącz drukarkę. Ostrze samo wróci na miejsce. |
| 0:37 | Komunikat zniknął? Gotowe. Czyść gilotynę po każdej rolce etykiet. |
| 0:42 | Błąd wraca? Gilotyna wymaga naprawy. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. |

## Fakty

- komunikat: „Cutter Error – A cutter error occurred. Restart the printer.” (czerwony alert, dioda STATUS na czerwono); przyczyna wg instrukcji: „The cutter blade is in the media path” – wyłączyć, odłączyć zasilanie, obejrzeć gilotynę i wyczyścić wg „Cleaning and Lubricating the Standard Cutter Module”,
- czyszczenie wg instrukcji: wyłącznik na O i kabel z gniazdka, podnieść pokrywę, wyjąć etykiety przechodzące przez gilotynę, odkręcić śrubę radełkową z podkładką i zdjąć osłonę gilotyny, przetrzeć górną krawędź tnącą i ostrze w kształcie V patyczkiem z alkoholem izopropylowym 99,7%, poczekać, aż odparuje; potem patyczek z olejem silikonowym (albo PTFE), równa warstwa, nadmiar zetrzeć, żeby nie trafił na głowicę ani wałek; osłona, śruba, etykiety, pokrywa, zasilanie, wyłącznik na I – „The cutter blade returns to its operating position”,
- ostrzeżenie z instrukcji: ostrze jest ostre, nie dotykać go palcami,
- harmonogram: gilotynę przy cięciu etykiet samoprzylepnych czyścić po każdej rolce (albo częściej),
- w instrukcji jest też krok „obróć śrubę silnika gilotyny, żeby odsłonić ostrze” (jeśli trzeba) – lektor go nie wymienia, w filmie ostrze po zdjęciu osłony jest odsłonięte,
- komunikat „CUTTER ERROR” w tabeli instrukcji dotyczy też gilotyny do etykiet bez podkładu (otwarta obudowa gilotyny) – ten film jest o zwykłej gilotynie,
- w modelu wspólnym nie ma kleju ani oleju na ostrzu: warstwy kleju, alkoholu i oleju oraz ruch osłony i śruby są w pliku filmu.

## Tytuł i tagi

`tytul.txt`. Opis: `opis-youtube.txt`. Napisy: `napisy-pl.srt`.
