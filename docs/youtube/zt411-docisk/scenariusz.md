# Zebra ZT411 drukuje blado z jednej strony: docisk głowicy

**Zlecenie:** Jakub, 20.12.2026 – seria „jedna usterka = jeden film” na ZT411 i ZT421 (port filmu `zt231-docisk`).
**Dlaczego ta usterka:** blady druk tylko po jednej stronie etykiety to prawie zawsze nierówny docisk głowicy; ZT411 ma do tego dwa żółte pokrętła z podziałką 1–4.
**Format:** 56 s, 1920×1080, 60 kl./s, kompozycja `zt411-docisk` (`wideo/src/zt411/Docisk.tsx`, eksport `Zt411Docisk`, wspólny zestaw `wideo/src/zt411/Zestaw.tsx`, model `wideo/src/zt411/model.ts` w wersji `'ZT411'` z częściami serii). Ta sama choreografia co ZT421 (`zt421-docisk`), ale inne liczby w tabeli ustawień startowych (ZT421 jest szersza).
**Lektor:** `lektor.mp3` (gotowy). Muzyka: utwór `docisk`, cięcia w `muzyka.json` (cisza 4,4–5,95 s, gdy kadr blednie i drukarka się rozkłada; muzyka wraca z uderzeniem głowicy o etykietę), montaż `wideo/scripts/zt-dzwiek.py <katalog utworów> zt411-docisk`. Efekty: `../zt231-*/efekty/`, `../zt-efekty/`, `../opaski-efekty/`.
**Render:** `wideo/scripts/zt-podglad.sh zt411/Docisk <katalog>`, potem `zt231-render.sh <paczka> <katalog gotowych> zt411-docisk zebra-zt411-docisk` (albo całość: `zt-final.sh <katalog> <gotowe> zt411/Docisk`); podgląd: `SERWIS=<paczka> FILM=zt411-docisk ./scripts/zt231-arkusz.sh <arkusz.jpg> 30`.
**Źródła:** ZT411/ZT421 User Guide (Zebra): Adjusting Printhead Pressure (tabela ustawień startowych), Cleaning the Printhead, Troubleshooting – Printing or Print Quality Issues.

## Pomysł na ruch

Jeden motyw: **nacisk głowicy jako rząd żółtych słupków na etykiecie**, a blady druk jako kadr, który blednie z jednej strony.

- kod kreskowy wyskakuje z drukarki i blednie z lewej; żółte koło z bladego brzegu zalewa kadr, za drukarką „BLADO”; potem lewa połowa kadru blednie tak samo jak etykieta,
- obudowa rozlatuje się na boki, głowica unosi się i uderza w etykietę: w miejscu styku wyrastają słupki – niskie po lewej („słabiej”), wysokie po prawej („mocniej”),
- pokrywa się otwiera, cała drukarka szarzeje, zostają tylko dwa żółte pokrętła; każde pokazuje swoją podziałkę (wewnętrzne przy ściance, zewnętrzne bliżej widza),
- jedno ujęcie bez cięcia: etykieta poszerza się do 90–100 mm i zwęża do 51 mm, pokrętła kręcą się na liczby z instrukcji, z boku tabela ustawień startowych z podświetlonym wierszem i wymiar na etykiecie,
- próbny wydruk blady po lewej: wewnętrzne o pół działki wyżej, słupki się wyrównują; to samo dla prawej strony i zewnętrznego,
- oba pokrętła na 4: czerwone koło z pokrętła, słupki czerwienieją, widok spod głowicy – pasek grzejny się wyciera,
- obudowa wraca na miejsce, kamera jedzie wzdłuż równego wydruku od brzegu do brzegu, zielone koło i „GOTOWE”,
- następna etykieta znów blada: kadr blednie, patyczek z alkoholem czyści pasek grzejny, koło otwiera planszę końcową.

## Sceny

| Czas | Lektor |
|---|---|
| 0:00 | Czy twoja Zebra ZT411 drukuje blado z jednej strony etykiety? |
| 0:04,5 | To znak, że głowica dociska nierówno. Z jednej strony mocniej, z drugiej słabiej. |
| 0:09,5 | Otwórz pokrywę. Docisk ustawiasz dwoma żółtymi pokrętłami. Wewnętrzne jest przy ściance, a zewnętrzne bliżej ciebie. |
| 0:16,5 | Zacznij od szerokości etykiet. Dziewięć centymetrów i więcej? Ustaw oba na dwa. |
| 0:21,5 | Im węższe etykiety, tym wyżej wewnętrzne, a niżej zewnętrzne. Przy pięciu centymetrach ustaw trzy i jeden. |
| 0:28,5 | Teraz wydrukuj etykietę. Blado po lewej? Przekręć wewnętrzne o jedną pozycję wyżej. Blado po prawej? Zewnętrzne. |
| 0:36 | Nie dokręcaj na zapas. Zbyt mocny docisk szybciej zużywa głowicę. |
| 0:40 | Druk jest równy od brzegu do brzegu? Gotowe. |
| 0:43,5 | Dalej blado? Wyczyść głowicę. Jeśli to nie pomoże, zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. |

## Fakty

- pokrętła: wewnętrzne (1) przy ściance drukarki, zewnętrzne (2) bliżej otwartej strony; podziałka od 1 do 4, co pół działki,
- ustawienia startowe ZT411 z instrukcji: 25 mm – 4 i 1, 51 mm – 3 i 1, 76 mm – 2,5 i 1,5, od 89 mm – 2 i 2 (lektor: „dziewięć centymetrów i więcej” = od 89 mm, „pięć centymetrów” = 51 mm); tabela w filmie pokazuje te cztery wiersze,
- „lewa” strona etykiety to strona przy ściance (dla widza stojącego przed drukarką – lewa); blado po lewej: wewnętrzne o jedną pozycję wyżej, blado po prawej: zewnętrzne,
- instrukcja: ustawiać najmniejszy docisk, który daje dobry druk; za mocny docisk przyspiesza zużycie głowicy,
- czyszczenie: alkohol izopropylowy 99,7%, głowica ostygnięta,
- „jedna pozycja” w filmie = pół działki na podziałce (próbny wydruk startuje z 3 i 1, po poprawce 3,5 i 1 albo 3 i 1,5).

## Tytuł i tagi

`tytul.txt`. Opis: `opis-youtube.txt`. Napisy: `napisy-pl.srt`.
