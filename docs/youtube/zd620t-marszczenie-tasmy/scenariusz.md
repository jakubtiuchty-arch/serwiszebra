# Zebra ZD620t: marszczy taśmę barwiącą i na etykietach widać ukośne kreski

**Zlecenie:** seria „jedna usterka = jeden film” na ZD620d, ZD620t, ZD621d i ZD621t.
**Dlaczego ta usterka:** usterka widoczna tylko na wydruku: diody i ekran pokazują gotowość, a przyczyną jest luźna, krzywo założona albo za wąska taśma barwiąca, wytarta gilza lub nierówny docisk głowicy.
**Format:** 53,5 s, 1920×1080, 60 kl./s, kompozycja `zd620t-marszczenie-tasmy` (`wideo/src/zd62x/MarszczenieTasmy.tsx`, eksport `Zd620tMarszczenieTasmy`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'ZD620t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> zd62x/MarszczenieTasmy`; lista filmów serii: `ZT_KAT=zd62x node scripts/zt-seria.mjs` (pisze `src/zd62x/Seria.ts`).
**Źródła:** ZD620 User Guide i ZD621 User Guide (Zebra): instrukcja ZD620/ZD621: „Loading Zebra Transfer Roll Ribbon” (wycięcia w gilzie, ta sama średnica gilz, taśma szersza niż etykiety, prawa strona, potem lewa, pokrętło do tyłu, przycisk FEED prostuje taśmę po co najmniej 20 cm).

## Pomysł na ruch

- ta sama wstęga taśmy barwiącej przez cały film: na początku w ukośnych fałdach, każdy krok ją prostuje
- kreski na wydruku znikają razem z fałdami
- przekrój 2D pokazuje, dlaczego pod fałdą zostaje jasny ślad
- fałdy wracają na żółtym tle, zanim film przechodzi do następnej przyczyny
- zielone zalanie i GOTOWE pół sekundy po starcie sceny 8

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy taśma barwiąca w twojej drukarce Zebra ZD620t marszczy się, a na etykietach widać ukośne kreski? | nazwa modelu nad drukarką, zbliżenie na taśmę w fałdach, mechanizm bez klapy; czerwone zalanie, MARSZCZENIE TAŚMY, etykieta z ukośnymi kreskami |
| 0:07,5 | W zmarszczce farba nie dotyka etykiety. Zostaje po niej jasny ślad. | linia grzejna z bliska, potem przekrój: pod fałdą farba nie dotyka etykiety, zostaje jasny ślad |
| 0:12 | Otwórz pokrywę i obróć górne pokrętło do tyłu, aż taśma będzie gładka i napięta. | klapa w górę, górne pokrętło do tyłu ze strzałką: fałdy znikają, taśma gładka i napięta |
| 0:17,5 | Dalej się marszczy? Wyjmij taśmę i obejrzyj wycięcia w gilzach. Wytarte ślizgają się na trzpieniu. | fałdy wracają na żółtym tle, taśma wychodzi z drukarki; dwie gilzy: dobre i wytarte wycięcie; wytarta gilza ślizga się na trzpieniu |
| 0:23,5 | Pusta gilza na górze musi mieć taką samą średnicę w środku jak gilza nowej taśmy. | dwie gilzy od czoła z wymiarem: ta sama średnica w środku |
| 0:28,5 | Taśma ma być szersza niż etykiety. Załóż ją prosto: prawa strona, potem lewa. | wymiary na modelu: taśma szersza niż etykiety; nowa rolka wchodzi najpierw prawą, potem lewą stroną |
| 0:33,5 | Zamknij pokrywę i przytrzymaj przycisk wysuwu. Po dwudziestu centymetrach taśma się wyprostuje. | klapa w dół, przytrzymany przycisk wysuwu z ramką, 20 cm etykiet na podziałce i coraz gładsza taśma |
| 0:39 | Kreski zniknęły? Gotowe. | zielone zalanie, GOTOWE, czysta etykieta |
| 0:41,5 | Dalej się marszczy? Głowica może dociskać nierówno. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | fałdy wracają, strzałki nierównego docisku na głowicy, plansza serwisu |

## Fakty

- pod zmarszczką farba nie dotyka etykiety i zostaje jasny ślad
- górne pokrętło obrócone do tyłu napina taśmę
- wycięcia gilzy po lewej stronie zabiera koło trzpienia; wytarte się ślizgają
- pusta gilza na górze musi mieć tę samą średnicę w środku co gilza nowej taśmy
- taśma ma być szersza niż etykiety z podkładem
- po co najmniej 20 cm wysuwu taśma się prostuje
