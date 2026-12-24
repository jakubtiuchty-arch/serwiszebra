# Zebra ZD220t: miga na czerwono, chociaż etykiety są w środku

**Zlecenie:** seria „jedna usterka = jeden film” na ZD220d, ZD220t, ZD230d i ZD230t.
**Dlaczego ta usterka:** najczęstszy alarm w tej klasie: rolka jest, a czujnik jej nie widzi, bo na podkładzie brakuje etykiety albo suwak czujnika stoi w złym miejscu.
**Format:** 58 s, 1920×1080, 60 kl./s, kompozycja `zd220t-brak-etykiet` (`wideo/src/zd220/BrakEtykiet.tsx`, eksport `Zd220tBrakEtykiet`, zestaw `wideo/src/zd220/Zestaw.tsx`, model `wideo/src/zd220/model.ts`, wersja `'ZD220t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `ZT_KAT=zd220 wideo/scripts/zt-final.sh <katalog> <gotowe> zd220/BrakEtykiet`; lista filmów serii: `ZT_KAT=zd220 node scripts/zt-seria.mjs` (pisze `src/zd220/Seria.ts`).
**Źródła:** ZD200 Series User Guide (Zebra), wersja termotransferowa: dioda STATUS, ruchomy czujnik (położenie dla przerw, czarnych znaczników i wycięć), tryby przycisku FEED.

## Pomysł na ruch

- film prowadzi słup światła z małego żółtego czujnika pod etykietami: czerwony, gdy nie trafia, zielony, gdy trafia
- otwarcie od diody: czerwone zalanie, BRAK ETYKIET, klapa w górę i pełna rolka w środku
- taśma etykiet unosi się nad pulpit, żeby było widać czujnik; z przodu widać spód podkładu z czarnymi znacznikami
- kalibracja: ramka wokół przycisku ze strzałką i kropki zapalane razem z diodą (jedna, potem dwie)
- zielone zalanie z diody i GOTOWE pół sekundy po starcie sceny 9

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZD220t miga na czerwono, a etykiety są w środku? | dioda miga na czerwono, odjazd, czerwone zalanie i BRAK ETYKIET; klapa w górę, „etykiety są w środku” |
| 0:05,5 | Drukarka ich nie widzi. Winny bywa podkład albo czujnik. | pulpit: taśma unosi się, czerwone światło czujnika; podpisy „podkład” i „czujnik” |
| 0:09,5 | Nie wyłączaj drukarki, bo stracisz zaczęty wydruk. Pociągnij dwa żółte zatrzaski i otwórz pokrywę. | panel ze znakiem zakazu na przycisku zasilania, potem oba żółte zatrzaski i klapa w górę |
| 0:15 | Czy na podkładzie nie brakuje etykiety? Jeśli tak, przeciągnij go dalej, aż następna przykryje wałek. | na podkładzie brakuje etykiety; taśma przesuwa się o jedną etykietę, następna przykrywa wałek |
| 0:20,5 | Teraz czujnik. To mały żółty suwak pod etykietami. Przy etykietach z przerwami ma stać na środku. | żółty suwak jedzie z boku na środek, światło zmienia się na zielone |
| 0:26,5 | Etykiety mają czarny znacznik albo wycięcie? Ustaw czujnik dokładnie pod nim. | spód podkładu z czarnymi znacznikami; suwak staje pod znacznikiem |
| 0:31,5 | Przetrzyj czujnik suchym patyczkiem. Dosuń żółte prowadnice do rolki i zamknij pokrywę. | suchy patyczek na okienku czujnika, prowadnice do rolki, klapa w dół |
| 0:36,5 | Drukarka musi zmierzyć etykiety. Przytrzymaj przycisk ze strzałką. Dioda mignie raz, a potem dwa razy. Wtedy puść. | przycisk ze strzałką: ramka, jedno i dwa mignięcia, puszczenie |
| 0:43,5 | Dioda świeci na zielono? Możesz drukować. | zielone zalanie, GOTOWE, druk etykiet |
| 0:46,5 | Dalej miga? Czujnik może być uszkodzony. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | dioda znów miga na czerwono, plansza serwisu |

## Fakty

- brak etykiet, taśmy albo otwarta klapa: STATUS miga na czerwono
- ruchomy czujnik: przy przerwach na środku, przy czarnym znaczniku albo wycięciu dokładnie pod nim
- kalibracja SmartCal: przycisk FEED przytrzymany do drugiej grupy mignięć (jedno, potem dwa)
- wyłączenie drukarki kasuje zaczęty wydruk
- czujnik czyści się suchym patyczkiem albo sprężonym powietrzem
