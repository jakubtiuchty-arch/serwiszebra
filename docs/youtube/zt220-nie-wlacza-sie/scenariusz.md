# Zebra ZT220: nie włącza się

**Zlecenie:** seria „jedna usterka = jeden film” na ZT220 i ZT230.
**Dlaczego ta usterka:** drukarka bez oznak życia trafia do serwisu także wtedy, gdy winna jest listwa, luźna wtyczka albo gniazdko; film sprawdza drogę prądu po kolei.
**Format:** 53,5 s, 1920×1080, 60 kl./s, kompozycja `zt220-nie-wlacza-sie` (`wideo/src/zt231/NieWlacza200.tsx`, eksport `Zt220NieWlaczaSie`, zestawy `Zestaw.tsx` i `Zestaw200.tsx`, model `model.ts` + `obudowa200.ts`, wersja `'ZT220'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> NieWlacza200`; lista filmów serii: `node scripts/zt-seria.mjs` (pisze `src/zt231/Seria.ts`).
**Źródła:** ZT220/ZT230 User Guide (Zebra): wyłącznik i gniazdo zasilania z tyłu drukarki, podłączanie zasilania, tabela diod po włączeniu.

## Pomysł na ruch

- motyw: droga prądu; jedna żółta linia biegnie od gniazdka przez wtyczkę, kabel, gniazdo zasilania i wyłącznik aż do diod
- gdzie linia się urywa, tam film staje i sprawdza ten element
- ciemny kadr znaczy brak prądu; jasno robi się tylko z punktu, do którego prąd dotarł (lampka, wyłącznik)
- w obudowie linia jest umownym rysunkiem widocznym na wylot, tak samo prostokąty zasilacza i płyty głównej
- kadr podzielony na pół: z lewej wtyczka w gniazdku, z prawej wtyczka w drukarce; szersza jest ta połowa, o której mówi lektor
- po włączeniu cisza, dopóki świecą żółte diody; zielone zalanie dopiero wtedy, gdy zostaje sam zielony STATUS

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZT220 nie włącza się i nie świeci żadna dioda? | ZT220 za drukarką, linia biegnie z gniazdka i staje przy wyłączniku; kadr gaśnie od diody, NIE WŁĄCZA SIĘ, zbliżenie zgaszonych diod |
| 0:05 | Zacznij od prądu. Z tyłu drukarki jest przełącznik. Kreska znaczy: włączona. Kółko znaczy: wyłączona. | jedno ujęcie dookoła na tył; linia czeka pod wyłącznikiem, rysuje kreskę „włączona” i kółko „wyłączona” |
| 0:12 | Wyłącz drukarkę i wyjmij kabel z obu stron. Potem wciśnij go do końca: najpierw w drukarkę, później w gniazdko. | kadr dzieli się na dwoje, obie wtyczki wychodzą; najpierw wchodzi wtyczka w drukarkę, potem w gniazdko |
| 0:19 | Sprawdź samo gniazdko. Podłącz do niego coś, co na pewno działa, na przykład lampkę. | samo gniazdko; wjeżdża lampka, linia dochodzi do żarówki i robi się jasno |
| 0:24,5 | Masz listwę albo przedłużacz? Omiń je i podłącz drukarkę prosto do ściany. Spróbuj też innego kabla. | linia staje w listwie, kadr gaśnie; listwa odjeżdża, wtyczka leci prosto do ściany; ciemny kabel wyjeżdża, wjeżdża jasny |
| 0:31 | Włącz drukarkę. Diody świecą na żółto, a po dwóch sekundach zostaje zielony STATUS? Gotowe. | wyłącznik na kreskę, jasno; linia przebiega przez drukarkę do diod; żółte diody w ciszy, zielone zalanie ze STATUS, GOTOWE |
| 0:37 | Dalej nic? Mógł zepsuć się zasilacz albo płyta główna. | kadr gaśnie; z boku linia dochodzi do zasilacza, potem do płyty głównej i się urywa |
| 0:41 | Nie otwieraj elektroniki, bo w środku jest wysokie napięcie. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | linia rysuje na boku drukarki trójkąt „wysokie napięcie”; plansza serwisu |

## Fakty

- wyłącznik i gniazdo zasilania są z tyłu drukarki; na górze klawisza jest kreska
- ZT220 nie ma ekranu, o zasilaniu mówią tylko diody
- po włączeniu STATUS świeci na zielono, pozostałe diody na żółto; po około 2 sekundach zostaje sam zielony STATUS
- drukarka bez listwy i przedłużacza, prosto do ściany; potem inny kabel
- gdy to nie pomaga, winny bywa zasilacz albo płyta główna
- elektroniki nie otwiera się samemu: w środku jest wysokie napięcie
