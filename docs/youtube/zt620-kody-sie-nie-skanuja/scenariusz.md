# Zebra ZT620: kody się nie skanują

**Zlecenie:** seria „jedna usterka = jeden film” na ZT610 i ZT620.
**Dlaczego ta usterka:** skaner nie czyta kodu, a przyczynę widać gołym okiem na etykiecie; Darkness, Print Speed i puste miejsce wokół kodu użytkownik poprawi sam.
**Format:** 50,0 s, 1920×1080, 60 kl./s, kompozycja `zt620-kody-sie-nie-skanuja` (`wideo/src/zt610/Kody.tsx`, eksport `Zt620KodySieNieSkanuja`, wspólna choreografia dla obu modeli; zestaw `wideo/src/zt610/Zestaw.tsx`, model `wideo/src/zt610/model.ts`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, `muzyka.json` (utwór „kod”). Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-podglad.sh zt610/Kody <katalog>`, potem `zt231-render.sh <paczka> <katalog gotowych> zt620-kody-sie-nie-skanuja zebra-zt620-kody-sie-nie-skanuja` (albo całość: `zt-final.sh <katalog> <gotowe> zt610/Kody`). Lista filmów serii: `ZT_KAT=zt610 node scripts/zt-seria.mjs`.
**Źródła:** docs.zebra.com, „ZT610/ZT620 Industrial Printer with Color Touch Display User Guide”: Print Quality, dobór zaczernienia i prędkości, problemy z jakością druku i kody, których nie da się odczytać.

## Pomysł na ruch

- wnętrze kodu kreskowego: kamera leci między kreskami jak między ścianami; za ciemny druk zamyka przejście, dobry zostawia równe korytarze,
- jedna etykieta przez cały film: ten sam rysunek z bliska, w drukarce i na pasie obok ekranu dotykowego (podkład 16,8 cm (pełna szerokość podkładu tej drukarki)),
- etykieta jest szersza niż na ZT610, więc kod i napisy są większe w tej samej proporcji, a dłuższy kod ma więcej kresek; nic nie jest rozciągnięte,
- czerwona linia skanera przebiega po kodzie i nic nie odczytuje; dopiero na końcu słychać pisk i kadr zalewa zieleń; skanera jako urządzenia nie ma,
- ZA CIEMNO i ZA JASNO mają identyczny kadr, więc różnicę w druku widać od razu,
- nowe sceny wchodzą kodem kreskowym: kreski grubieją, aż zasłonią kadr,
- wielkie słowa: NIE CZYTA białe na czerwonym, ZA CIEMNO białe na czarnym, ZA JASNO czarne na jasnym, GOTOWE białe na zielonym.

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy skaner nie czyta kodów z twojej drukarki Zebra ZT620? | lot między kreskami, po ścianach przebiega linia skanera; kod z góry, ta sama etykieta w drukarce; czerwone zalanie, NIE CZYTA |
| 0:04,5 | Obejrzyj etykietę z bliska. Kreski są grube, a litery zalane? Druk jest za ciemny. | kreski puchną i zamykają przejścia między sobą, „grube kreski”; napis A12-04 zlewa się w plamę, „zalane litery”; ZA CIEMNO nad całą etykietą |
| 0:10 | Kreski są poszarpane i mają dziury? Druk jest za jasny. | równe kreski strzępią się i dziurawią, „poszarpane kreski”, „dziury w druku”; ZA JASNO w tym samym kadrze |
| 0:14 | Wejdź w Menu, Print, Print Quality, Darkness. Zmieniaj liczbę po trochu i po każdej zmianie wydrukuj etykietę. | najazd na ekran drukarki, ekran przechodzi na lewo, z prawej pas etykiet; Darkness od 22.0 w dół co 1, po każdym kliknięciu wysuwa się nowa etykieta z cieńszymi kreskami |
| 0:21,5 | Zostaw najniższą liczbę, przy której kreski są czarne i równe. | 16.0 dobrze, 15.0 już dziury, powrót na 16.0; zielona ramka na dobrej etykiecie, „najniższa dobra liczba”; lot między czarnymi, równymi kreskami |
| 0:25,5 | Dalej nieostro? Zwolnij drukowanie. Print Speed jest w tym samym menu. | nieostre etykiety pędzą, zwalniają i robią się czyste; Print Quality › Print Speed od 6.0 do 3.0, pas obok zwalnia, a druk się poprawia |
| 0:30,5 | Zostaw też puste miejsce wokół kodu: ponad trzy milimetry z każdej strony. | kod prawie do krawędzi etykiety, linia skanera bez skutku; kod się zwęża, zielony pas 3,2 mm dookoła; miarka z zerem na krawędzi kodu, „ponad 3 mm”, potem miarki z czterech stron |
| 0:35,5 | Skaner pika? Gotowe. | linia skanera schodzi po kodzie, pisk, zielone zalanie, GOTOWE, z drukarki wychodzą dobre etykiety |
| 0:38 | Kod dalej się nie skanuje? Głowica może być zużyta. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | czerwone zalanie, etykieta z białymi liniami w druku, linia skanera przebiega dwa razy bez skutku; głowica od spodu ze startym paskiem; plansza końcowa |

## Fakty

- Menu > Print > Print Quality: Darkness i Print Speed; najniższe zaczernienie, przy którym druk jest dobry, wolniejszy druk zwykle poprawia jakość,
- puste miejsce wokół kodu i do brzegu etykiety: co najmniej 3,2 mm; lektor mówi „ponad trzy milimetry”, zielony pas i odcinek na miarce mają 3,2 mm w skali etykiety,
- skala Darkness 0,0–30,0; wartości w filmie (od 22.0 do 16.0) są przykładowe, dobra liczba zależy od etykiet i taśmy,
- Print Speed od 6.0 do 3.0 to przykład; zakres na suwaku 2.0–12.0 **nie pochodzi z zebranych faktów, do sprawdzenia przed publikacją**,
- grubość kresek, dziury i białe linie to schemat wyglądu wydruku, nie zdjęcia; rysy na pasku głowicy też,
- numer i napisy na etykiecie są zmyślone, kod jest rysunkiem i niczego nie koduje,
- w filmie drukarka cały czas jest gotowa: STATUS świeci na zielono, ekran bez komunikatu.

## Tytuł i tagi

`tytul.txt`, `opis-youtube.txt`. Napisy: `napisy-pl.srt`.
