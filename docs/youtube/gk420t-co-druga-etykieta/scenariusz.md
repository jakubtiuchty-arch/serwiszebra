# Zebra GK420t: drukarka pomija co drugą etykietę

**Zlecenie:** seria „jedna usterka = jeden film” na GK420d, GK420t, GC420d i GC420t.
**Dlaczego ta usterka:** po zmianie etykiet drukarka liczy długość etykiety razem z następną i co druga wychodzi pusta; wystarcza kalibracja.
**Format:** 53 s, 1920×1080, 60 kl./s, kompozycja `gk420t-co-druga-etykieta` (`wideo/src/gk420/CoDrugaEtykieta.tsx`, eksport `Gk420tCoDrugaEtykieta`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'GK420t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> gk420/CoDrugaEtykieta`; lista filmów serii: `ZT_KAT=gk420 node scripts/zt-seria.mjs` (pisze `src/gk420/Seria.ts`).
**Źródła:** instrukcje GK420d, GK420t, GC420d i GC420t (Zebra): tryby przycisku FEED (dwa, cztery i siedem mignięć), zakładanie etykiet i prowadnice, rozmiar etykiety w sterowniku ZDesigner.

## Pomysł na ruch

- wstęga etykiet: zadrukowana, pusta, zadrukowana, pusta; pusta etykieta jest oknem, przez które otwiera się następna scena
- klamra przy brzegu taśmy pokazuje, co drukarka uważa za jedną etykietę: najpierw dwie naraz, potem każdą osobno
- mignięcia diody liczone na małej wstędze etykiet: dwie serie dobrze, cztery przekreślone, siedem dla etykiet z nadrukiem
- zielone zalanie i GOTOWE pół sekundy po starcie sceny 9: nie ma już pustej etykiety

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra GK420t pomija co drugą etykietę? | wstęga: zadrukowana, pusta, zadrukowana, pusta; z pustej etykiety wychodzi czerwone zalanie i CO DRUGA ETYKIETA |
| 0:04 | Drukarka nie wie, gdzie kończy się etykieta. Trzeba jej to pokazać. | klamra obejmuje dwie etykiety („dla drukarki to jedna etykieta”), przerwy zapalają się na żółto, potem każda etykieta ma swoją klamrę |
| 0:08 | Otwórz pokrywę. Etykiety mają leżeć płasko, pod obiema prowadnicami. | pokrywa w górę, etykiety kładą się płasko, prowadnice dojeżdżają z obu stron |
| 0:12,5 | Zamknij pokrywę. Przytrzymaj przycisk wysuwu. Dioda mignie raz, a potem dwa razy. Wtedy puść. | pokrywa w dół, strzałki na obu rogach, klik; przycisk wysuwu: jedno mignięcie, dwa mignięcia, puszczenie |
| 0:18,5 | Drukarka wysuwa od jednej do czterech etykiet i mierzy przerwy między nimi. | drukarka wysuwa cztery puste etykiety, przy każdej przerwie linia wymiarowa |
| 0:23 | Nie trzymaj dłużej. Po serii czterech mignięć wracają ustawienia fabryczne. | żółty kadr: cztery serie mignięć, czwarta przekreślona, „ustawienia fabryczne” |
| 0:27,5 | Etykiety mają nadruk? Wtedy potrzebna jest dokładniejsza kalibracja. Puść przycisk po serii siedmiu mignięć. | etykiety z kolorowym nadrukiem; przycisk trzymany przez siedem serii mignięć i puszczony po siódmej |
| 0:34 | Sprawdź też wysokość etykiety w sterowniku. Ma być taka jak na rolce. | okno sterownika: wysokość zmienia się z 10 cm na 5 cm; obok otwarta drukarka i klamra „na rolce: 50 mm” |
| 0:38,5 | Każda etykieta jest zadrukowana? Gotowe. | każda etykieta zadrukowana, zielone zalanie, GOTOWE |
| 0:41,5 | Dalej pomija? Czujnik może być uszkodzony. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | światło czujnika gaśnie, „może być uszkodzony”; plansza serwisu |

## Fakty

- kalibracja: przycisk FEED przytrzymany do drugiej serii mignięć (jedno, potem dwa); drukarka wysuwa 1–4 etykiety i mierzy przerwy
- po czwartej serii mignięć wracają ustawienia fabryczne
- po siódmej serii mignięć rusza kalibracja ręczna
- czujniki etykiet są zamocowane na stałe, nie ma suwaka
- wysokość etykiety w sterowniku ma być taka jak na rolce
- serie 1–6 na wstędze są przyspieszone, w drukarce trwają dłużej
