# Zebra ZD220t: drukuje co drugą etykietę

**Zlecenie:** seria „jedna usterka = jeden film” na ZD220d, ZD220t, ZD230d i ZD230t.
**Dlaczego ta usterka:** drukarka nie widzi przerw i dwie etykiety z rolki bierze za jedną; pusta etykieta wychodzi po każdej zadrukowanej.
**Format:** 50 s, 1920×1080, 60 kl./s, kompozycja `zd220t-co-druga-etykieta` (`wideo/src/zd220/CoDrugaEtykieta.tsx`, eksport `Zd220tCoDrugaEtykieta`, zestaw `wideo/src/zd220/Zestaw.tsx`, model `wideo/src/zd220/model.ts`, wersja `'ZD220t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `ZT_KAT=zd220 wideo/scripts/zt-final.sh <katalog> <gotowe> zd220/CoDrugaEtykieta`; lista filmów serii: `ZT_KAT=zd220 node scripts/zt-seria.mjs` (pisze `src/zd220/Seria.ts`).
**Źródła:** ZD200 Series User Guide (Zebra), wersja termotransferowa: ruchomy czujnik (pozycja domyślna dla przerw), zamykanie pokrywy (oba zatrzaski), tryby przycisku FEED i liczba mignięć diody STATUS.

## Pomysł na ruch

- film prowadzi wstęga etykiet: zadrukowana, pusta, zadrukowana, pusta; na końcu każda jest zadrukowana
- przejścia wychodzą z pustej etykiety: jej obrys rośnie do pełnego kadru
- klamry i linie wymiarowe przy taśmie: czerwona obejmuje dwie etykiety, zielone każdą osobno
- mignięcia diody liczone na małej wstędze etykiet; trzecia grupa czerwona i przekreślona
- rozmiar w sterowniku zestawiony z etykietą na rolce: 50 mm i 50 mm

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZD220t pomija co drugą etykietę? | z drukarki wychodzi zadrukowana, pusta, zadrukowana, pusta; z pustej etykiety rośnie czerwone tło, CO DRUGA ETYKIETA |
| 0:05 | Drukarka nie wie, gdzie kończy się etykieta. Trzeba jej to pokazać. | klamra na dwie etykiety („dla drukarki to jedna etykieta”), potem żółte przerwy i osobna klamra dla każdej etykiety |
| 0:09 | Otwórz pokrywę i znajdź czujnik, mały żółty suwak. Przy etykietach z przerwami ma stać na środku. | klapa w górę, taśma unosi się; żółty czujnik jedzie z boku na środek, światło zmienia się z czerwonego na zielone, nad czujnikiem przerwa |
| 0:15 | Zamknij pokrywę, aż klikną oba zatrzaski. | klapa w dół, strzałki dociskają po kolei oba przednie rogi |
| 0:18 | Przytrzymaj przycisk ze strzałką. Dioda mignie raz, a potem dwa razy. Wtedy puść. | panel: ramka na przycisku ze strzałką, jedno i dwa mignięcia na wstędze, puszczenie |
| 0:23 | Drukarka wysuwa etykiety i mierzy przerwy między nimi. | wychodzą puste etykiety, przy każdej przerwie linia wymiarowa |
| 0:26,5 | Nie trzymaj dłużej. Po trzech kolejnych mignięciach wracają ustawienia fabryczne. | żółte tło, trzy grupy mignięć, trzecia przekreślona; „ustawienia fabryczne” |
| 0:31 | Sprawdź też wysokość etykiety w sterowniku. Ma być taka jak na rolce. | monitor: wysokość etykiety 100 mm zmienia się na 50 mm; obok otwarta drukarka i klamra 50 mm na etykiecie |
| 0:35,5 | Każda etykieta jest zadrukowana? Gotowe. | wszystkie etykiety zadrukowane, zielone tło, GOTOWE |
| 0:38,5 | Dalej pomija? Czujnik może być uszkodzony. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | czerwone tło, światło czujnika gaśnie, „może być uszkodzony”, plansza serwisu |

## Fakty

- ruchomy czujnik: przy etykietach z przerwami pozycja domyślna, na środku
- pokrywę dociska się w obu przednich górnych rogach, aż klikną zatrzaski
- kalibracja SmartCal: przycisk FEED przytrzymany do drugiej grupy mignięć (jedno, potem dwa)
- trzecia grupa (trzy mignięcia) przywraca ustawienia fabryczne
- po kalibracji drukarka wysuwa kilka etykiet i mierzy przerwy
- rozmiar etykiety w sterowniku ma być taki jak na rolce (w filmie 100 × 50 mm jako przykład)
