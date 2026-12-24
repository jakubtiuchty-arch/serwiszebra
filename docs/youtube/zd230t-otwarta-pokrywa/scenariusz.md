# Zebra ZD230t: miga na czerwono, chociaż pokrywa jest zamknięta

**Zlecenie:** seria „jedna usterka = jeden film” na ZD220d, ZD220t, ZD230d i ZD230t.
**Dlaczego ta usterka:** pokrywa wygląda na zamkniętą, a drukarka zgłasza otwartą, bo z dwóch zatrzasków trzyma tylko jeden; klient dociska pokrywę z jednej strony i alarm zostaje.
**Format:** 52,5 s, 1920×1080, 60 kl./s, kompozycja `zd230t-otwarta-pokrywa` (`wideo/src/zd220/OtwartaPokrywa.tsx`, eksport `Zd230tOtwartaPokrywa`, zestaw `wideo/src/zd220/Zestaw.tsx`, model `wideo/src/zd220/model.ts`, wersja `'ZD230t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `ZT_KAT=zd220 wideo/scripts/zt-final.sh <katalog> <gotowe> zd220/OtwartaPokrywa`; lista filmów serii: `ZT_KAT=zd220 node scripts/zt-seria.mjs` (pisze `src/zd220/Seria.ts`).
**Źródła:** ZD200 Series User Guide (Zebra), wersja termotransferowa: dioda STATUS przy otwartej pokrywie, zamykanie pokrywy przez naciśnięcie przednich górnych rogów, zatrzaski, największa średnica rolki.

## Pomysł na ruch

- motyw „para”: dwa zatrzaski, więc kadr dzieli się na lewą i prawą stronę, każda połowa leci do swojego zatrzasku i obie schodzą się w jeden obraz, gdy dzieje się na nich to samo
- zatrzask, który nie trzyma: prawy przód pokrywy odstaje o niecałe 4 mm, połowa z tym zatrzaskiem zalewa się czerwienią
- na pokrywie para pierścieni i para strzałek z góry na obu przednich rogach, dwa kliknięcia w tej samej chwili
- rolka wyjeżdża do góry, linia wymiarowa 12,7 cm i obrys; na za dużej rolce pokrywa zatrzymuje się w połowie drogi
- zielone zalanie z diody i GOTOWE pół sekundy po starcie sceny 8, na końcu kadr dzieli się jeszcze raz: zatrzask i schemat czujnika pokrywy

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZD230t miga na czerwono, chociaż pokrywa jest zamknięta? | pokrywa opada, klika tylko jedna strona; dioda miga, czerwone zalanie i POKRYWA OTWARTA, najazd na szparę z prawej |
| 0:06 | Zatrzaski są dwa, po jednym z każdej strony. Wystarczy, że jeden nie trzyma, i drukarka stoi. | widok z przodu dzieli się na dwa zatrzaski; lewy „trzyma”, prawy „nie trzyma” i jego połowa robi się czerwona, potem zajmuje cały kadr |
| 0:11,5 | Połóż dłonie na przednich rogach pokrywy i naciśnij oba naraz. Mają kliknąć dwa zatrzaski. | pierścienie i strzałki na obu przednich rogach pokrywy, podział kadru, dwa kliknięcia naraz |
| 0:17 | Nie klika? Pociągnij żółte zatrzaski do siebie i otwórz pokrywę. | prawy róg odskakuje, żółte zatrzaski jadą do przodu, połowy schodzą się i pokrywa się otwiera |
| 0:21 | Sprawdź rolkę. Może mieć najwyżej 12,7 centymetra średnicy. Większa nie zmieści się pod pokrywą. | rolka wyjeżdża, linia wymiarowa „najwyżej 12,7 cm”, czerwony obrys za dużej; pokrywa zatrzymuje się na za dużej rolce |
| 0:28 | Zobacz też, czy rolka i taśma barwiąca siedzą do końca na swoich miejscach. | uchwyty dojeżdżają do rolki, potem obie rolki taśmy barwiącej wskakują do końca na trzpienie |
| 0:32,5 | Zamknij pokrywę i jeszcze raz dociśnij oba przednie rogi. | pokrywa opada, pierścienie i strzałki na obu rogach, dwa kliknięcia, dioda zmienia się na zieloną |
| 0:36 | Dioda świeci na zielono? Możesz drukować. | zielone zalanie, GOTOWE, druk etykiet |
| 0:39 | Dalej miga na czerwono? Zatrzask albo czujnik pokrywy może być uszkodzony. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | dioda znów miga na czerwono; z lewej zatrzask, z prawej schemat czujnika pokrywy; plansza serwisu |

## Fakty

- otwarta pokrywa, brak etykiet albo błąd obcinaka: STATUS miga na czerwono
- zamykanie: nacisnąć przednie górne rogi pokrywy, aż zatrzaski klikną
- otwieranie: pociągnąć oba żółte zatrzaski do siebie i unieść pokrywę
- rolka etykiet: średnica najwyżej 127 mm
- szpara z prawej jest pokazana lekkim przechyłem samej pokrywy; położenie czujnika pokrywy nie jest wskazane, bo instrukcja go nie podaje (schemat)
