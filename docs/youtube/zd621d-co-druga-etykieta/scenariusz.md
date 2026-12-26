# Zebra ZD621d: drukarka pomija co drugą etykietę

**Zlecenie:** seria „jedna usterka = jeden film” na ZD620d, ZD620t, ZD621d i ZD621t.
**Dlaczego ta usterka:** co druga etykieta wychodzi pusta, bo drukarka nie wie, gdzie kończy się etykieta: czujnik stoi z boku, pokrywa nie jest domknięta, brakuje kalibracji albo w sterowniku jest inny rodzaj lub inna wysokość etykiety.
**Format:** 48 s, 1920×1080, 60 kl./s, kompozycja `zd621d-co-druga-etykieta` (`wideo/src/zd62x/CoDrugaEtykieta.tsx`, eksport `Zd621dCoDrugaEtykieta`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'ZD621d'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> zd62x/CoDrugaEtykieta`; lista filmów serii: `ZT_KAT=zd62x node scripts/zt-seria.mjs` (pisze `src/zd62x/Seria.ts`).
**Źródła:** ZD620 User Guide i ZD621 User Guide (Zebra): ustawienie ruchomego czujnika (przerwy na środku), domknięcie pokrywy na oba zatrzaski, kalibracja SmartCal (PAUSE i CANCEL przez 2 sekundy), rodzaj i wysokość etykiety w sterowniku ZDesigner.

## Pomysł na ruch

- film prowadzi wstęga etykiet: zadrukowana, pusta, zadrukowana, pusta; pusta etykieta jest oknem, przez które kadr przechodzi do wyjaśnienia
- klamra przy wstędze pokazuje, co drukarka bierze za jedną etykietę: czerwona obejmuje dwie, zielone po jednej
- przerwa między etykietami jest cały czas wyróżniona: w czujniku, przy mierzeniu po kalibracji, w oknie sterownika
- zielone zalanie rusza z ostatniej etykiety, gdy cała wstęga jest zadrukowana
- na końcu pusta etykieta wraca, a w niej widać czujnik, który przepuszcza przerwę i dalej świeci na czerwono

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZD621d pomija co drugą etykietę? | nazwa modelu nad drukarką, z drukarki wychodzą na zmianę zadrukowane i puste etykiety; czerwone zalanie z pustej etykiety, CO DRUGA ETYKIETA |
| 0:05 | Drukarka nie wie, gdzie kończy się etykieta. Trzeba jej to pokazać. | czerwona klamra obejmuje dwie etykiety, „dla drukarki to jedna etykieta”; przerwa się wyróżnia, „przerwa = koniec etykiety”, klamry robią się zielone, po jednej na etykietę |
| 0:09 | Otwórz pokrywę i znajdź czujnik, mały żółty suwak. Przy etykietach z przerwami ma stać na środku. | pokrywa w górę, żółty suwak czujnika stoi z boku i świeci na czerwono, jedzie na środek, światło robi się zielone |
| 0:15,5 | Zamknij pokrywę, aż klikną oba zatrzaski. | pokrywa w dół, strzałki na dwóch rogach, „dociśnij oba rogi”, panel wraca do stanu gotowości |
| 0:18,5 | Przytrzymaj przyciski pauzy i anulowania przez dwie sekundy. | panel: ramki na przyciskach pauzy i anulowania, dwie sekundy |
| 0:22 | Drukarka wysuwa kilka etykiet i mierzy przerwy między nimi. | drukarka wysuwa puste etykiety, przy każdej przerwie pojawia się wymiar, „mierzy każdą przerwę” |
| 0:26 | Sprawdź sterownik. Mają być ustawione etykiety z przerwami, a nie ciągłe. | monitor z oknem sterownika: zielona ramka na polu rodzaju etykiety, pod nim rysunek etykiet z przerwami i przekreślone etykiety ciągłe |
| 0:30,5 | Wysokość etykiety też ma być taka jak na rolce. | w tym samym oknie wysokość zmienia się z 10 na 5 cm; obok drukarka z rolką, klamra „na rolce: 5 cm” |
| 0:33,5 | Każda etykieta jest zadrukowana? Gotowe. | wszystkie etykiety zadrukowane, zielone zalanie, GOTOWE |
| 0:36,5 | Dalej pomija? Czujnik może być uszkodzony. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | czerwone tło, znów pusta etykieta, przez nią widać czujnik: przerwa mija go, a światło zostaje czerwone, „może być uszkodzony”; plansza serwisu |

## Fakty

- drukarka rozpoznaje koniec etykiety po przerwie, znaczniku albo wycięciu, które widzi czujnik
- przy etykietach z przerwami ruchomy czujnik stoi na środku
- pokrywę domyka się naciskiem na oba rogi, aż klikną oba zatrzaski
- SmartCal: przyciski PAUSE i CANCEL razem przez 2 sekundy, drukarka wysuwa i mierzy kilka etykiet
- w sterowniku ZDesigner rodzaj etykiety to „Labels with gaps”, a wysokość ma się zgadzać z rolką (5 cm to przykład)
