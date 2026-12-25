# Zebra ZT230: drukuje blado, a kody ledwo widać

**Zlecenie:** seria „jedna usterka = jeden film” na ZT220 i ZT230.
**Dlaczego ta usterka:** diody nie pokazują żadnego błędu, więc klient nie wie, od czego zacząć; w większości przypadków wystarczy czysta głowica, wyższe zaczernienie albo właściwa taśma.
**Format:** 58,5 s, 1920×1080, 60 kl./s, kompozycja `zt230-blady-wydruk` (`wideo/src/zt231/Blady200.tsx`, eksport `Zt230BladyWydruk`, zestawy `Zestaw.tsx` i `Zestaw200.tsx`, model `model.ts` + `obudowa200.ts`, wersja `'ZT230'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> Blady200`; lista filmów serii: `node scripts/zt-seria.mjs` (pisze `src/zt231/Seria.ts`).
**Źródła:** ZT220/ZT230 User Guide (Zebra): czyszczenie głowicy i wałka, skala zaczernienia i prędkość druku, dobór taśmy barwiącej do materiału, zużycie głowicy.

## Pomysł na ruch

- film prowadzi gęstość druku: bladość i czerń to ten sam raster, w którym punkty rosną, aż zleją się w pełną czerń
- przy lewym brzegu kadru stoi pasek próbny z sześcioma polami; każda czynność z lektora drukuje następne, gęstsze pole
- razem z paskiem gęstnieje tło kadru i kreski na etykietach
- sceny wchodzą rastrem, wiersz po wierszu od góry, tak jak drukuje się etykieta
- ostatnie pole jest pełną czernią: zalewa kadr, a pół sekundy po starcie sceny 8 wychodzi z niej zieleń i GOTOWE

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZT230 drukuje blado, a kody ledwo widać? | wielkie ZT230 drukuje się od bladego rastra do czerni; na „blado” żółte zalanie z etykiety, a nazwa i druk bledną; zbliżenie etykiety, „kody ledwo widać” |
| 0:04,5 | Zacznij od głowicy. Otwórz pokrywę, podnieś głowicę i wyjmij taśmę oraz etykiety. | pokrywa otwiera się, głowica odskakuje, taśma i etykiety wyjeżdżają; pojawia się pasek próbny |
| 0:10 | Dotknij metalowej ramy. Potem patyczkiem z alkoholem izopropylowym przetrzyj brązowy pasek, od końca do końca. | zbliżenie metalowej ramy, potem głowica od spodu: patyczek przeciera brązowy pasek od końca do końca, pierwsze pole paska próbnego |
| 0:17 | Wyczyść też wałek, obracając go ręką. Poczekaj, aż alkohol odparuje. | patyczek na wałku, wałek się obraca, mokry ślad znika, gdy alkohol odparowuje; drugie pole |
| 0:22 | Dalej blado? Naciśnij lewy przycisk pod ekranem i wejdź w ustawienia. Podnieś zaczernienie o kilka kroków. Skala jest od zera do trzydziestu. | słowo BLADO; kadr podzielony: panel drukarki, lewy przycisk pod ekranem, ustawienia, DARKNESS z 15.0 na 19.0, etykieta obok ciemnieje; skala od 0 do 30; trzecie pole |
| 0:30,5 | Zwolnij też druk. Im wolniej, tym głowica lepiej grzeje. | PRINT SPEED z 6.0 na 3.0, „wolniejszy druk”; pasek głowicy grzeje; czwarte pole |
| 0:34,5 | Sprawdź taśmę barwiącą. Musi pasować do etykiet. Inna farba trzyma się papieru, a inna folii. | taśma barwiąca w drukarce; dwie etykiety, papier i folia, każda dostaje swoją taśmę i pełny druk; piąte pole |
| 0:40,5 | Kreski są czarne i równe? Gotowe. Zostaw najniższe zaczernienie, przy którym druk jest wyraźny. | pełna czerń zalewa kadr, z diody wychodzi zieleń, GOTOWE, „czarne, równe kreski”; trzy wydruki 17, 19 i 21, zielona ramka na najniższym wyraźnym |
| 0:46,5 | Dalej blado? Głowica może być zużyta. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | słowo BLADO blednie rastrem; pasek głowicy z przetarciami, „zużyta głowica”; plansza serwisu |

## Fakty

- blady druk nie zapala diody błędu: STATUS świeci na zielono
- głowicę i wałek czyści się alkoholem izopropylowym, pasek od końca do końca
- zaczernienie od 0 do 30; ZT220 w sterowniku, ZT230 także w menu ustawień (DARKNESS)
- wolniejszy druk pozwala głowicy lepiej się nagrzać
- taśma barwiąca musi pasować do materiału etykiety
- zostaje najniższe zaczernienie, przy którym druk jest wyraźny
- wartości 15/19 i 17/19/21 oraz prędkości 4.0/3.0 (ZT220) i 6.0/3.0 (ZT230) są przykładem, nie zaleceniem
