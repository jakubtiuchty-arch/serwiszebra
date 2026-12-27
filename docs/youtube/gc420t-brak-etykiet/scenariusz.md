# Zebra GC420t: miga na czerwono, chociaż etykiety są w środku

**Zlecenie:** seria „jedna usterka = jeden film” na GK420d, GK420t, GC420d i GC420t.
**Dlaczego ta usterka:** najczęstszy alarm w tych drukarkach: rolka jest w środku, a czujnik nie widzi etykiet, bo na podkładzie brakuje etykiety albo czujnik jest zakurzony.
**Format:** 1:04 s, 1920×1080, 60 kl./s, kompozycja `gc420t-brak-etykiet` (`wideo/src/gk420/BrakEtykiet.tsx`, eksport `Gc420tBrakEtykiet`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'GC420t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> gk420/BrakEtykiet`; lista filmów serii: `ZT_KAT=gk420 node scripts/zt-seria.mjs` (pisze `src/gk420/Seria.ts`).
**Źródła:** instrukcje GK420d, GK420t, GC420d i GC420t (Zebra): znaczenie diody, zakładanie etykiet i prowadnice, czyszczenie czujników, tryby przycisku FEED (dwa mignięcia: kalibracja).

## Pomysł na ruch

- film prowadzi słup światła z czujnika pod etykietami: czerwony, gdy drukarka nie widzi etykiet, zielony po przetarciu
- otwarcie od diody: czerwone zalanie, BRAK ETYKIET, pokrywa w górę i pełna rolka w środku
- strzałki przy czujniku przekreślone na czerwono: czujnika się nie przesuwa
- kalibracja: ramka wokół przycisku i kropki zapalane razem z diodą (jedna, potem dwie)
- zielone zalanie z diody i GOTOWE pół sekundy po starcie sceny 9

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra GC420t miga na czerwono, chociaż etykiety są w środku? | dioda miga na czerwono, czerwone zalanie i BRAK ETYKIET; pokrywa w górę, „etykiety są w środku” |
| 0:05,5 | Drukarka ich nie widzi. Winny bywa podkład albo czujnik. | taśma etykiet unosi się nad pulpit, pod nią czerwone światło czujnika; podpisy „podkład” i „czujnik” |
| 0:09,5 | Nie wyłączaj drukarki, bo stracisz zaczęty wydruk. Pociągnij do siebie oba zatrzaski i otwórz pokrywę. | włącznik z tyłu przekreślony, kamera okrąża drukarkę do przodu, dwa zatrzaski, pokrywa się otwiera |
| 0:15,5 | Czy na podkładzie nie brakuje etykiety? Jeśli tak, przeciągnij go dalej, aż następna przykryje wałek. | na podkładzie brakuje etykiety; podkład przesuwa się dalej, aż następna etykieta przykryje wałek |
| 0:21,5 | Teraz czujniki. Są zamocowane na stałe i nie trzeba ich ustawiać. Przetrzyj je tylko suchym patyczkiem. | czujnik zamocowany na stałe: strzałki w bok przekreślone; suchy patyczek na okienku, światło zmienia się na zielone |
| 0:27,5 | Wsuń etykiety pod obie prowadnice. Potem dosuń prowadnice pokrętłem, żeby tylko dotykały etykiet. | etykiety pod obie prowadnice; pokrętło dosuwa prowadnice, żeby tylko dotykały etykiet |
| 0:33,5 | Naciśnij blokadę, która podpiera pokrywę, i opuść pokrywę. Dociśnij ją, aż kliknie, i raz naciśnij przycisk wysuwu. | blokada pokrywy, pokrywa w dół, strzałki na obu rogach, klik; jedno naciśnięcie przycisku wysuwu, dioda zielona |
| 0:41 | Dalej miga? Drukarka musi zmierzyć etykiety. Przytrzymaj przycisk wysuwu. Dioda mignie raz, a potem dwa razy. Wtedy puść. | przycisk wysuwu z ramką: jedno mignięcie, dwa mignięcia, puszczenie; drukarka wysuwa etykiety |
| 0:49 | Dioda świeci na zielono? Możesz drukować. | zielone zalanie z diody, GOTOWE, druk etykiet |
| 0:52 | Dalej miga na czerwono? Czujnik może być uszkodzony. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | dioda znów miga na czerwono, „czujnik może być uszkodzony”; plansza serwisu |

## Fakty

- brak etykiet, brak taśmy albo otwarta głowica: dioda miga na czerwono
- czujniki etykiet są zamocowane na stałe, nie ma suwaka
- czujniki czyści się z kurzu suchym patyczkiem
- GC420: prowadnice ustawia się pokrętłem i mają tylko dotykać etykiet; GK420: prowadnice same dociskają się do etykiet
- kalibracja: przycisk FEED przytrzymany do drugiej serii mignięć (jedno, potem dwa)
- wyłączenie drukarki kasuje zaczęty wydruk
- GC420t: pokrywę podpiera blokada, trzeba ją nacisnąć przed zamknięciem
