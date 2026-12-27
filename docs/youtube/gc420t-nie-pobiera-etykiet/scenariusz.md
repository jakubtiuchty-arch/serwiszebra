# Zebra GC420t: nie wysuwa etykiet, chociaż słychać silnik

**Zlecenie:** seria „jedna usterka = jeden film” na GK420d, GK420t, GC420d i GC420t.
**Dlaczego ta usterka:** silnik pracuje, więc problem wygląda na poważny, a zwykle winny jest brudny gumowy wałek, który da się wyjąć i wyczyścić bez narzędzi.
**Format:** 55 s, 1920×1080, 60 kl./s, kompozycja `gc420t-nie-pobiera-etykiet` (`wideo/src/gk420/NiePobieraEtykiet.tsx`, eksport `Gc420tNiePobieraEtykiet`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'GC420t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> gk420/NiePobieraEtykiet`; lista filmów serii: `ZT_KAT=gk420 node scripts/zt-seria.mjs` (pisze `src/gk420/Seria.ts`).
**Źródła:** instrukcje GK420d, GK420t, GC420d i GC420t (Zebra): instrukcje GK420/GC420, rozdział o czyszczeniu i wymianie wałka: zaczepy po obu stronach, czyszczenie od środka na zewnątrz, koło zębate po lewej, minuta schnięcia.

## Pomysł na ruch

- film prowadzi gumowy wałek: najpierw kręci się w miejscu i niczego nie przesuwa
- ten sam wałek przetacza się przez cały kadr i odsłania następne miejsce, na początku brudny, na końcu czysty
- strzałka wokół koła zębatego pokazuje, że wałek się obraca, a etykiety stoją
- zaczepy zbudowane według rysunku z instrukcji: pociągnięcie do przodu, obrót do góry, wyjęcie wałka
- zielone zalanie z wysuniętej etykiety na słowo „gotowe”

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra GC420t nie wysuwa etykiet, chociaż słychać silnik? | wielka nazwa modelu; etykieta rusza, zacina się i drga; żółte zalanie i BRAK WYSUWU; brudny wałek kręci się w miejscu na dole kadru |
| 0:05 | Etykiety przesuwa gumowy wałek. Gdy jest brudny albo wytarty, ślizga się. | otwarta drukarka: wałek przesuwa etykiety; taśma unosi się i widać brud na gumie; potem wałek kręci się, a etykiety stoją |
| 0:10 | Wyłącz drukarkę przełącznikiem z tyłu, otwórz pokrywę i wyjmij etykiety. Uważaj, głowica może być gorąca. | włącznik z tyłu, przelot do przodu, pokrywa w górę, rolka wychodzi; głowica z podpisem „może być gorąca” |
| 0:17 | Po obu stronach wałka są zaczepy. Pociągnij je do przodu, obróć do góry i wyjmij wałek. | dwa zaczepy z podpisami i strzałkami: do przodu, do góry; wałek wychodzi z drukarki |
| 0:22,5 | Patyczkiem z alkoholem przetrzyj cały wałek, od środka na zewnątrz. | patyczek czyści wyjęty wałek od środka w lewo, potem od środka w prawo; brud znika za patyczkiem |
| 0:26,5 | Włóż wałek z powrotem, kołem zębatym w lewo. Obróć zaczepy, aż klikną. | wałek wraca kołem zębatym w lewo, siada, zaczepy opadają i klikają |
| 0:31,5 | Odczekaj minutę, aż alkohol wyschnie. Potem włóż etykiety i zamknij pokrywę. | tarcza jednej minuty, rolka etykiet do środka, pokrywa w dół |
| 0:36,5 | Włącz drukarkę i raz naciśnij przycisk wysuwu. Wyszła jedna etykieta? Gotowe. | włącznik z tyłu, przelot do przycisku wysuwu, jedno naciśnięcie, wychodzi jedna etykieta; zielone zalanie i GOTOWE |
| 0:42 | Dalej nie wysuwa? Wałek może być zużyty albo zepsuł się silnik. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | czysty wałek dalej kręci się w miejscu, podpis „zużyty wałek”; potem wszystko staje, podpis „silnik”; plansza serwisu |

## Fakty

- wałek wyjmuje się bez narzędzi: zaczepy po obu stronach pociąga się do przodu i obraca do góry
- wałek czyści się patyczkiem z alkoholem od środka na zewnątrz
- wałek zakłada się kołem zębatym w lewo, zaczepy obraca się z powrotem aż do kliknięcia
- po czyszczeniu trzeba odczekać minutę
- jedno naciśnięcie przycisku wysuwa jedną etykietę
