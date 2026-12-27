# Zebra GC420t: miga na czerwono, chociaż pokrywa jest zamknięta

**Zlecenie:** seria „jedna usterka = jeden film” na GK420d, GK420t, GC420d i GC420t.
**Dlaczego ta usterka:** pokrywa wygląda na zamkniętą, a drukarka zgłasza otwartą głowicę, bo z dwóch zatrzasków trzyma tylko jeden.
**Format:** 59 s, 1920×1080, 60 kl./s, kompozycja `gc420t-otwarta-glowica` (`wideo/src/gk420/OtwartaGlowica.tsx`, eksport `Gc420tOtwartaGlowica`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'GC420t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> gk420/OtwartaGlowica`; lista filmów serii: `ZT_KAT=gk420 node scripts/zt-seria.mjs` (pisze `src/gk420/Seria.ts`).
**Źródła:** instrukcje GK420d, GK420t, GC420d i GC420t (Zebra): znaczenie diody przy otwartej głowicy, zamykanie pokrywy i zatrzaski, największa średnica rolki, zakładanie taśmy barwiącej.

## Pomysł na ruch

- motyw „para”: dwa zatrzaski, więc kadr dzieli się na lewą i prawą stronę, a obie połowy schodzą się w jeden obraz, gdy dzieje się na nich to samo
- zatrzask, który nie trzyma: prawy przód pokrywy odstaje o kilka milimetrów, połowa z tym zatrzaskiem zalewa się czerwienią
- para pierścieni i para strzałek z góry po obu stronach pokrywy, dwa kliknięcia w tej samej chwili
- rolka wyjeżdża do góry, linia wymiarowa 12,7 cm i obrys; na za dużej rolce pokrywa zatrzymuje się w połowie drogi
- zielone zalanie i GOTOWE na słowo „świeci na zielono”, na końcu kadr dzieli się jeszcze raz: zatrzask i schemat czujnika pokrywy

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra GC420t miga na czerwono, chociaż pokrywa jest zamknięta? | pokrywa opada, klika tylko jedna strona; dioda miga, czerwone zalanie i GŁOWICA OTWARTA, najazd na szparę z prawej |
| 0:05,5 | Głowica siedzi w pokrywie. Dopóki pokrywa się nie domknie, drukarka nie ruszy. | głowica w otwartej pokrywie; pokrywa opada, kadr dzieli się na dwa zatrzaski: lewy „trzyma”, prawy „nie trzyma”, czerwień zajmuje cały kadr, „drukarka nie ruszy” |
| 0:10,5 | Połóż dłonie na pokrywie po obu stronach i naciśnij. Mają kliknąć dwa zatrzaski. | pierścienie i strzałki po obu stronach pokrywy, podział kadru, dwa kliknięcia naraz |
| 0:16 | Nie klika? Pociągnij do siebie oba zatrzaski i otwórz pokrywę. Uważaj, głowica może być gorąca. | prawy róg odskakuje, zatrzaski jadą do przodu, połowy schodzą się i pokrywa się otwiera; głowica rozżarza się, „głowica może być gorąca” |
| 0:22,5 | Sprawdź rolkę. Może mieć najwyżej 12,7 centymetra średnicy. Większa nie zmieści się pod pokrywą. | rolka wyjeżdża, linia wymiarowa „najwyżej 12,7 cm”, czerwony obrys większej; pokrywa zatrzymuje się na za dużej rolce |
| 0:29,5 | Zobacz też, czy taśma barwiąca i pusta gilza siedzą do końca na swoich miejscach. | taśma barwiąca i pusta gilza wskakują do końca na trzpienie |
| 0:34,5 | Naciśnij blokadę, która podpiera pokrywę, i opuść pokrywę. Jeszcze raz dociśnij ją z obu stron. | blokada pokrywy, pokrywa opada, pierścienie i strzałki z obu stron, dwa kliknięcia |
| 0:40,5 | Naciśnij raz przycisk wysuwu. Dioda świeci na zielono? Możesz drukować. | jedno naciśnięcie przycisku wysuwu, wychodzi pusta etykieta; dioda zielona, zielone zalanie, GOTOWE, druk etykiet |
| 0:45,5 | Dalej miga na czerwono? Zatrzask albo czujnik pokrywy może być uszkodzony. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | dioda znów miga na czerwono; z lewej zatrzask, z prawej schemat czujnika pokrywy; plansza serwisu |

## Fakty

- otwarta głowica, brak etykiet albo taśmy: dioda miga na czerwono
- głowica jest w pokrywie; pokrywę zamyka się naciskiem z obu stron, aż klikną zatrzaski
- otwieranie: pociągnąć oba zatrzaski do siebie i unieść pokrywę
- głowica może być gorąca zaraz po drukowaniu
- rolka etykiet: średnica najwyżej 127 mm
- GC420t: pokrywę podpiera blokada, trzeba ją nacisnąć przed zamknięciem
- szpara z prawej jest pokazana lekkim przechyłem samej pokrywy; położenie czujnika pokrywy pokazuje schemat, nie model
