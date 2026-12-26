# Zebra ZD620t: komunikat Media Out, choć etykiety są w środku

**Zlecenie:** seria „jedna usterka = jeden film” na ZD620d, ZD620t, ZD621d i ZD621t.
**Dlaczego ta usterka:** drukarka zgłasza brak etykiet, a rolka jest założona: mały czujnik pod etykietami ich nie widzi, bo brakuje etykiety na podkładzie, stoi w złym miejscu albo jest zakurzony.
**Format:** 1:06 s, 1920×1080, 60 kl./s, kompozycja `zd620t-brak-etykiet` (`wideo/src/zd62x/BrakEtykiet.tsx`, eksport `Zd620tBrakEtykiet`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'ZD620t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> zd62x/BrakEtykiet`; lista filmów serii: `ZT_KAT=zd62x node scripts/zt-seria.mjs` (pisze `src/zd62x/Seria.ts`).
**Źródła:** ZD620 User Guide i ZD621 User Guide (Zebra): komunikat Media Out, diody STATUS i SUPPLIES, ustawienie ruchomego czujnika (przerwa, czarny znacznik, wycięcie), czyszczenie czujnika, kalibracja SmartCal (PAUSE i CANCEL przez 2 sekundy).

## Pomysł na ruch

- film prowadzi słup światła z małego żółtego czujnika: czerwony, gdy czujnik stoi źle albo jest zakurzony, zielony, gdy trafia dobrze
- po nazwie modelu zbliżenie rzędu diod: zielona zmienia się na dwie czerwone i z niej wychodzi czerwone zalanie
- pokrywa otwiera się nad czerwonym tłem i pokazuje pełną rolkę, zatrzaskuje się na słowie BRAK ETYKIET
- kalibracja i koniec to jedno ujęcie: przyciski, wysuwane etykiety, zmiana ekranu, zielone zalanie i GOTOWE
- na końcu światło czujnika gaśnie

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZD620t świeci na czerwono i pokazuje komunikat „Media Out”, chociaż etykiety są w środku? | nazwa modelu nad drukarką, wydruk staje w połowie etykiety; rząd diod: zielona zmienia się na dwie czerwone; czerwone zalanie, ekran z komunikatem Media Out, pokrywa w górę: „etykiety są w środku” |
| 0:08 | To znaczy: brak etykiet. Nie masz ekranu? Wtedy na czerwono świecą dwie diody, pierwsza i czwarta. | pokrywa się zatrzaskuje, BRAK ETYKIET za drukarką; zbliżenie rzędu diod: pierwsza i czwarta czerwona |
| 0:14,5 | Nie wyłączaj drukarki, bo stracisz zaczęty wydruk. Pociągnij żółte zatrzaski i otwórz pokrywę. | znak zakazu na przycisku zasilania, zaczęty wydruk przy szczelinie, żółty zatrzask z boku, pokrywa w górę |
| 0:20,5 | Czy na podkładzie nie brakuje etykiety? Jeśli tak, przeciągnij go dalej, aż następna przykryje wałek. | na podkładzie brakuje jednej etykiety; podkład wysuwa się, aż następna etykieta leży na wałku |
| 0:26,5 | Teraz czujnik. To mały żółty suwak pod etykietami. Przy etykietach z przerwami ma stać na środku. | taśma unosi się nad pulpitem; żółty suwak jedzie z boku na środek, światło zmienia się z czerwonego na zielone |
| 0:33 | Etykiety mają czarny znacznik albo wycięcie? Ustaw czujnik dokładnie pod nim. | spód podkładu z czarnym znacznikiem i mały schemat wycięcia; czujnik jedzie dokładnie pod znacznik, światło zielone |
| 0:38 | W czujniku zbiera się kurz. Przetrzyj go suchym patyczkiem. Potem dosuń prowadnice do rolki i zamknij pokrywę. | kurz na okienku czujnika, suchy patyczek go zbiera i światło robi się zielone; prowadnice dosuwają się do rolki, pokrywa w dół |
| 0:44,5 | Drukarka musi zmierzyć etykiety. Przytrzymaj przyciski pauzy i anulowania przez dwie sekundy. | panel: ramki na przyciskach pauzy i anulowania, dwie sekundy; drukarka wysuwa puste etykiety |
| 0:50 | Komunikat zniknął i świeci zielona dioda? Drukuj dalej. | komunikat znika z ekranu, dioda zielona, zielone zalanie, GOTOWE; z drukarki wychodzą zadrukowane etykiety |
| 0:54 | Komunikat wraca? Czujnik może być uszkodzony. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | czerwone tło, komunikat Media Out wraca; światło czujnika gaśnie, „może być uszkodzony”; plansza serwisu |

## Fakty

- Media Out: diody STATUS i SUPPLIES świecą na czerwono, na ekranie ZD621 „Media Out / Media is Out / Please Load Media”, na ZD620 „MEDIA OUT / LOAD MEDIA”
- wyłączenie drukarki kasuje zaczęty wydruk
- brakująca etykieta na podkładzie wygląda dla drukarki jak koniec rolki; podkład przeciąga się, aż następna etykieta przykryje wałek
- ruchomy czujnik: przy etykietach z przerwami na środku, przy czarnym znaczniku albo wycięciu dokładnie pod nim
- czujnik przeciera się z kurzu suchym patyczkiem
- SmartCal: przyciski PAUSE i CANCEL razem przez 2 sekundy, drukarka wysuwa i mierzy kilka etykiet
