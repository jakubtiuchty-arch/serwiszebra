# Zebra ZT220: wydruk rozmazuje się i zostawia czarne smugi

**Zlecenie:** seria „jedna usterka = jeden film” na ZT220 i ZT230.
**Dlaczego ta usterka:** diody nie pokazują błędu, a przyczyn jest kilka: zła taśma do etykiet, brudna głowica, za mocno napięta taśma na nowej rolce, za szybki albo za ciemny druk.
**Format:** 56 s, 1920×1080, 60 kl./s, kompozycja `zt220-wydruk-sie-rozmazuje` (`wideo/src/zt231/Rozmazuje200.tsx`, eksport `Zt220WydrukSieRozmazuje`, zestawy `Zestaw.tsx` i `Zestaw200.tsx`, model `model.ts` + `obudowa200.ts`, wersja `'ZT220'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> Rozmazuje200`; lista filmów serii: `node scripts/zt-seria.mjs` (pisze `src/zt231/Seria.ts`).
**Źródła:** ZT220/ZT230 User Guide (Zebra): opis usterek (smugi na etykietach, dobór taśmy do materiału, czyszczenie głowicy i wałka), regulacja napięcia taśmy końcówkami trzpieni, ustawienia prędkości i zaczernienia.

## Pomysł na ruch

- motyw: smuga, która się wyostrza; sceny i wielkie słowa wjeżdżają jako długa pozioma smuga druku i ostrzeją do czystych krawędzi
- z każdą sceną smuga na przejściu jest krótsza, bo druk robi się czystszy
- próba palcem pokazana schematycznie: żółty krąg nacisku ze strzałką; na początku ciągnie farbę po etykiecie, na końcu niczego nie rozmazuje
- żółte zalanie wychodzi z rozmazanej etykiety, bo drukarka nie pokazuje błędu diodą
- zielone zalanie pół sekundy po starcie sceny 8

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy wydruk z twojej drukarki Zebra ZT220 rozmazuje się i zostawia czarne smugi? | ZT220 wjeżdża jako długa pozioma smuga druku i ostrzeje; zbliżenie etykiety, druk rozciąga się w prawo, żółte koło z etykiety, „druk się rozmazuje”; nowe etykiety mają „czarne smugi” |
| 0:05,5 | Przesuń mocno palcem po wydruku. Druk schodzi? Taśma barwiąca nie pasuje do etykiet. | kadr wjeżdża smugą; jedna etykieta z bliska, żółty krąg nacisku ciągnie kod, potem nagłówek, „druk schodzi”; z prawej wsuwa się rolka taśmy, znak ≠, „taśma nie pasuje do etykiet” |
| 0:11 | Taśma woskowa trzyma się papieru. Do folii potrzebna jest żywiczna. | WOSK nad etykietą „do papieru”, taśma zjeżdża i zostawia druk, krąg nacisku niczego nie rozmazuje; kamera jedzie w bok: ŻYWICA nad etykietą „do folii” i ta sama próba |
| 0:15,5 | Smugi są nawet w pustych miejscach? Wyczyść głowicę. Otwórz pokrywę, podnieś głowicę i wyjmij taśmę oraz etykiety. | smugi na etykiecie, żółte ramki, „smugi w pustych miejscach”; jedno ujęcie: pokrywa w górę, dźwignia, głowica, „taśma i etykiety na bok” |
| 0:23 | Patyczkiem z alkoholem izopropylowym przetrzyj brązowy pasek i wałek. Poczekaj, aż wyschną. | patyczek z alkoholem po brązowym pasku głowicy, potem po wałku; oba wysychają, „aż wyschną” |
| 0:28,5 | Smugi są tylko na początku nowej rolki taśmy? Poluzuj ją. Wciśnij końcówki obu trzpieni, aż klikną. | nowa, pełna rolka, smugi tylko na pierwszych etykietach; końcówki obu trzpieni wciskają się po kolei, „słabsze napięcie taśmy”, „obie końcówki wciśnięte” |
| 0:35 | Zwolnij też druk i zmniejsz zaczernienie. Zmienisz to w sterowniku na komputerze. | z lewej prawdziwe okno sterownika ZT220: Speed w dół, potem Darkness o cztery kroki w dół; z prawej druk wychodzi coraz czystszy |
| 0:40 | Druk jest czysty i nie schodzi pod palcem? Gotowe. | zielone koło z diody STATUS; ten sam krąg nacisku jedzie po czystym druku i nic nie schodzi, „druk nie schodzi”; GOTOWE ostrzeje ze smugi |
| 0:43,5 | Smugi zostają? Głowica albo wałek mogą być zużyte. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | podniesiona głowica od przodu, „głowica”; kamera unosi się i zza srebrnej listwy wychodzi czarny „wałek”; plansza serwisu |

## Fakty

- przy rozmazanym druku diody nie pokazują błędu, STATUS świeci na zielono
- taśma woskowa jest do papieru, żywiczna do folii
- smugi w pustych miejscach: brudna głowica
- głowicę i wałek czyści się alkoholem izopropylowym i czeka, aż wyschną
- końcówki trzpieni wysunięte to zwykłe napięcie, wciśnięte to słabsze; obie ustawia się tak samo
- słabsze napięcie pomaga na smugi na początku nowej rolki taśmy
- wolniejszy druk i niższe zaczernienie zmniejszają rozmazywanie
