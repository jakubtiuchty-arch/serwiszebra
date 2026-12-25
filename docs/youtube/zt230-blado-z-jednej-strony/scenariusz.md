# Zebra ZT230: drukuje blado z jednej strony etykiety

**Zlecenie:** seria „jedna usterka = jeden film” na ZT220 i ZT230.
**Dlaczego ta usterka:** wygląda to na uszkodzoną głowicę, a zwykle głowica tylko dociska nierówno i wystarczy jedno pokrętło o jedną pozycję wyżej.
**Format:** 50 s, 1920×1080, 60 kl./s, kompozycja `zt230-blado-z-jednej-strony` (`wideo/src/zt231/JednaStrona200.tsx`, eksport `Zt230BladoZJednejStrony`, zestawy `Zestaw.tsx` i `Zestaw200.tsx`, model `model.ts` + `obudowa200.ts`, wersja `'ZT230'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> JednaStrona200`; lista filmów serii: `node scripts/zt-seria.mjs` (pisze `src/zt231/Seria.ts`).
**Źródła:** ZT220/ZT230 User Guide (Zebra): regulacja docisku głowicy: dwa pokrętła, skala od 1 do 4, zasada najniższego docisku; czyszczenie głowicy i wałka.

## Pomysł na ruch

- film prowadzi waga: za drukarką biegnie jedna linia, oparta w środku kadru jak belka szali
- kadr opada na stronę, po której docisk jest słabszy, i kołysze się, zanim stanie
- na końcach belki stoją wartości obu pokręteł; pozycja wyżej podnosi swoją stronę i kadr wraca do poziomu
- nowe sceny otwierają się z tej samej linii, w górę i w dół
- gdy obie strony ważą tyle samo, pół sekundy po starcie sceny 8 zieleń otwiera się wprost z poziomej linii

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZT230 drukuje blado z jednej strony etykiety? | nazwa modelu i drukarka na szali, która staje w poziomie; na „blado” żółte zalanie z etykiety, kadr opada w lewo, lewa strona druku blednie; zbliżenie, „lewa strona blada” |
| 0:04,5 | To znak, że głowica dociska nierówno. Z jednej strony mocniej, z drugiej słabiej. | sam mechanizm: głowica opada na wałek, NIERÓWNO, kadr się przechyla; duża strzałka „mocniej” i mała „słabiej” nad pokrętłami |
| 0:09,5 | Otwórz pokrywę. Docisk ustawiasz dwoma pokrętłami, w skali od jednego do czterech. Wewnętrzne jest przy ściance, zewnętrzne przy dźwigni. | pokrywa otwiera się, „dwa pokrętła docisku”, oba przechodzą całą skalę od 1 do 4; „wewnętrzne przy ściance”, „zewnętrzne przy dźwigni”, szala wskazuje właściwą stronę |
| 0:18 | Wydrukuj kilka etykiet i zobacz, z której strony jest jaśniej. | trzy etykiety próbne, na końcach belki wartości 2 i 2; na „jaśniej” kadr opada w lewo, „jaśniejsza strona” |
| 0:22 | Blado po lewej? Przekręć wewnętrzne pokrętło o jedną pozycję wyżej. | „blado po lewej”, wewnętrzne pokrętło z 2 na 2,5: kadr wraca do poziomu, następne etykiety są równe |
| 0:26,5 | Blado po prawej? O jedną pozycję wyżej przekręć zewnętrzne. | „blado po prawej”, kadr opada w prawo; zewnętrzne pokrętło z 2 na 2,5 i znowu poziom |
| 0:30,5 | Nie dokręcaj na zapas. Za mocny docisk szybciej zużywa głowicę. | oba pokrętła dokręcone do 4: głowica dobija, czerwone zalanie spod głowicy; pasek grzejny z przetarciami, „głowica zużywa się szybciej” |
| 0:34,5 | Druk jest równy od brzegu do brzegu? Gotowe. | szala staje w poziomie, z linii otwiera się zieleń, „druk równy”, wymiar od brzegu do brzegu etykiety, GOTOWE |
| 0:37,5 | Dalej blado? Wyczyść głowicę i wałek. Jeśli to nie pomoże, zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | kadr znowu opada; obok siebie czyszczenie głowicy i wałka; plansza serwisu |

## Fakty

- docisk ustawiają dwa pokrętła w skali od 1 do 4, co pół
- blado z lewej: wewnętrzne o jedną pozycję wyżej; blado z prawej: zewnętrzne o jedną pozycję wyżej
- jedna pozycja to pół działki, dlatego w filmie 2 przechodzi na 2,5
- zawsze najniższy docisk, przy którym druk jest dobry; za mocny szybciej zużywa głowicę
- nierówny druk nie zapala diody błędu: STATUS świeci na zielono
- wartości 2, 2,5 i 4 są przykładem, nie zaleceniem
