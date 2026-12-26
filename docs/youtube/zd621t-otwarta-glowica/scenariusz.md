# Zebra ZD621t: komunikat Head Open, chociaż pokrywa jest zamknięta

**Zlecenie:** seria „jedna usterka = jeden film” na ZD620d, ZD620t, ZD621d i ZD621t.
**Dlaczego ta usterka:** pokrywa wygląda na zamkniętą, a drukarka zgłasza otwartą głowicę, bo z dwóch zatrzasków trzyma tylko jeden; klient dociska pokrywę z jednej strony i komunikat zostaje.
**Format:** 1:00,5 s, 1920×1080, 60 kl./s, kompozycja `zd621t-otwarta-glowica` (`wideo/src/zd62x/OtwartaGlowica.tsx`, eksport `Zd621tOtwartaGlowica`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'ZD621t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> zd62x/OtwartaGlowica`; lista filmów serii: `ZT_KAT=zd62x node scripts/zt-seria.mjs` (pisze `src/zd62x/Seria.ts`).
**Źródła:** ZD620 User Guide i ZD621 User Guide (Zebra): komunikat Head Open, diody STATUS i PAUSE, zamykanie pokrywy przez naciśnięcie przednich górnych rogów, zatrzaski, czujnik otwartej głowicy, największa średnica rolki.

## Pomysł na ruch

- motyw „para”: dwa zatrzaski, więc kadr dzieli się na lewą i prawą stronę, każda połowa leci do swojego zatrzasku i obie schodzą się w jeden obraz, gdy dzieje się na nich to samo
- zatrzask, który nie trzyma: prawy przód pokrywy odstaje o niecałe 4 mm, połowa z tym zatrzaskiem zalewa się czerwienią
- ekran z komunikatem i osobno rząd diod dla drukarek bez ekranu: pierwsza czerwona, druga żółta
- na pokrywie para pierścieni i para strzałek z góry na obu przednich rogach, dwa kliknięcia w tej samej chwili
- zielone zalanie i GOTOWE na słowie „zniknął”, na końcu kadr dzieli się jeszcze raz: zatrzask i schemat czujnika pokrywy

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZD621t świeci na czerwono i pokazuje komunikat „Head Open”, chociaż pokrywa jest zamknięta? | nazwa modelu; pokrywa opada i klika tylko jedna strona; czerwone zalanie z diody, zbliżenie ekranu z komunikatem Head Open, najazd na szparę z prawej |
| 0:08 | To znaczy: głowica jest otwarta. Siedzi w pokrywie, więc drukarka stoi, dopóki pokrywa się nie domknie. | GŁOWICA OTWARTA za drukarką; głowica z bliska w otwartej pokrywie; kadr dzieli się na dwa zatrzaski: lewy „trzyma”, prawy „nie trzyma” i jego połowa robi się czerwona |
| 0:14 | Nie masz ekranu? Wtedy pierwsza dioda świeci na czerwono, a druga na żółto. | rząd diod bez ekranu w kadrze: pierwsza czerwona, druga żółta |
| 0:18,5 | Połóż dłonie na przednich rogach pokrywy i naciśnij oba naraz. Mają kliknąć dwa zatrzaski. | pierścienie i strzałki na obu przednich rogach pokrywy, podział kadru, dwa kliknięcia naraz |
| 0:24 | Nie klika? Pociągnij żółte zatrzaski i otwórz pokrywę. Uważaj, głowica może być gorąca. | prawy róg odskakuje, żółte zatrzaski jadą do przodu, połowy schodzą się, pokrywa się otwiera; linia grzejna głowicy żarzy się na słowach o gorącej głowicy |
| 0:30 | Sprawdź rolkę. Może mieć najwyżej 12,7 centymetra średnicy. Większa nie zmieści się pod pokrywą. | rolka wyjeżdża, linia wymiarowa „najwyżej 12,7 cm”, czerwony obrys za dużej; pokrywa zatrzymuje się na za dużej rolce |
| 0:37 | Zobacz też, czy taśma barwiąca i pusta gilza siedzą do końca na swoich miejscach. | taśma barwiąca i pusta gilza stoją pół centymetra od końca trzpieni, dwie strzałki i obie rolki wskakują na miejsce |
| 0:42 | Zamknij pokrywę i jeszcze raz dociśnij oba rogi. Komunikat zniknął? Drukuj dalej. | pokrywa opada, pierścienie i strzałki na obu rogach, dwa kliknięcia; komunikat znika, zielone zalanie, GOTOWE, druk etykiet |
| 0:47,5 | Komunikat zostaje? Zatrzask albo czujnik pokrywy może być uszkodzony. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | komunikat wraca na ekran; z lewej zatrzask, z prawej schemat czujnika pokrywy; plansza serwisu |

## Fakty

- Head Open na ekranie = głowica (pokrywa) otwarta albo niedomknięta; STATUS świeci na czerwono, PAUSE na żółto, obie stale
- zamykanie: nacisnąć przednie górne rogi pokrywy, aż zatrzaski klikną
- otwieranie: pociągnąć oba żółte zatrzaski do siebie i unieść pokrywę
- rolka etykiet: średnica najwyżej 12,7 cm
- komunikat zostaje po domknięciu: czujnik otwartej głowicy do serwisu
- szpara z prawej jest pokazana lekkim przechyłem samej pokrywy; położenia czujnika pokrywy instrukcja nie podaje, dlatego jest schemat
