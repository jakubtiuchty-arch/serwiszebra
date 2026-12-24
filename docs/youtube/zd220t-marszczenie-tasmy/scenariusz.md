# Zebra ZD220t: taśma barwiąca się marszczy, na etykietach są ukośne kreski

**Zlecenie:** seria „jedna usterka = jeden film” na ZD220d, ZD220t, ZD230d i ZD230t.
**Dlaczego ta usterka:** kreski wyglądają jak uszkodzona głowica, a zwykle wystarczy naciągnąć taśmę, wymienić gilzę z wytartymi wycięciami albo założyć rolkę prosto.
**Format:** 53,5 s, 1920×1080, 60 kl./s, kompozycja `zd220t-marszczenie-tasmy` (`wideo/src/zd220/MarszczenieTasmy.tsx`, eksport `Zd220tMarszczenieTasmy`, zestaw `wideo/src/zd220/Zestaw.tsx`, model `wideo/src/zd220/model.ts`, wersja `'ZD220t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `ZT_KAT=zd220 wideo/scripts/zt-final.sh <katalog> <gotowe> zd220/MarszczenieTasmy`; lista filmów serii: `ZT_KAT=zd220 node scripts/zt-seria.mjs` (pisze `src/zd220/Seria.ts`).
**Źródła:** ZD200 Series User Guide (Zebra), wersja termotransferowa: górne pokrętło, gilzy z wycięciami, średnica i szerokość taśmy, trzpienie, przycisk FEED, docisk głowicy.

## Pomysł na ruch

- film prowadzi jedna wstęga taśmy barwiącej: na początku w ukośnych fałdach, z każdym krokiem gładsza
- fałdy na taśmie i jasne kreski na etykiecie spotykają się dokładnie w linii grzejnej
- przekrój 2D: pod fałdą farba nie dotyka etykiety i zostaje jasny ślad
- dwie gilzy obok siebie, dobra i wytarta; wytarta stoi, choć trzpień się kręci
- miarka 20 cm: ile etykiet przechodzi, zanim taśma się wyprostuje
- żółte zalanie, gdy fałdy wracają; zielone zalanie i GOTOWE pół sekundy po starcie sceny 8

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy taśma barwiąca w twojej drukarce Zebra ZD220t marszczy się? Na etykietach widać wtedy ukośne kreski. | fałdy rosną na samej taśmie, potem w drukarce bez klapy; czerwone zalanie, MARSZCZENIE TAŚMY, etykieta z ukośnymi kreskami |
| 0:07,5 | W zmarszczce farba nie dotyka etykiety. Zostaje po niej jasny ślad. | zbliżenie linii grzejnej: z fałdy wychodzi jasna kreska; przekrój, odstęp pod fałdą, farba zostaje z obu stron |
| 0:12 | Otwórz pokrywę i obróć górne pokrętło do tyłu, aż taśma będzie gładka i napięta. | klapa w górę, górne pokrętło do tyłu, fałdy maleją i znikają, taśma się napina |
| 0:17,5 | Dalej się marszczy? Wyjmij taśmę i obejrzyj wycięcia w gilzach. Wytarte ślizgają się na trzpieniu. | żółte zalanie, fałdy wracają; taśma wychodzi z drukarki, dobre i wytarte wycięcie, wytarta gilza ślizga się na trzpieniu |
| 0:23,5 | Pusta gilza na górze musi mieć taką samą średnicę w środku jak gilza nowej taśmy. | pusta gilza i nowa rolka od czoła, linie średnicy schodzą z jednej na drugą i robią się zielone |
| 0:28,5 | Taśma ma być szersza niż etykiety. Załóż ją prosto: prawa strona, potem lewa. | wymiary na modelu: taśma szersza niż etykiety; rolka wchodzi najpierw prawą stroną, potem lewą |
| 0:33,5 | Zamknij pokrywę i naciśnij przycisk ze strzałką. Po dwudziestu centymetrach taśma się wyprostuje. | klapa w dół, przycisk ze strzałką, 20 cm etykiet i coraz mniej fałd |
| 0:39 | Kreski zniknęły? Gotowe. | zielone zalanie, GOTOWE, czysta etykieta |
| 0:41,5 | Dalej się marszczy? Głowica może dociskać nierówno. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | żółte zalanie, fałdy wracają, dwie nierówne strzałki docisku; plansza serwisu |

## Fakty

- w fałdzie taśma nie przylega do etykiety, farba się nie przenosi i zostaje jasna ukośna kreska
- pokrętło obraca się górą do tyłu, aż taśma będzie gładka
- wycięcia w gilzie muszą być prostokątne, zaokrąglone i zgniecione ślizgają się na trzpieniu
- pusta gilza na górze musi mieć tę samą średnicę w środku co rolka taśmy
- taśma ma być szersza niż etykiety razem z podkładem
- przycisk FEED przesuwa co najmniej 20 cm i prostuje taśmę
