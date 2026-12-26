# Zebra ZD620t: komunikat Head Over Temp, drukarka stanęła w połowie pracy

**Zlecenie:** seria „jedna usterka = jeden film” na ZD620d, ZD620t, ZD621d i ZD621t.
**Dlaczego ta usterka:** druk staje w połowie etykiety i wygląda to na awarię, a drukarka tylko czeka, aż głowica ostygnie, i sama rusza dalej; wyłączanie przerywa zaczętą pracę.
**Format:** 52 s, 1920×1080, 60 kl./s, kompozycja `zd620t-przegrzana-glowica` (`wideo/src/zd62x/PrzegrzanaGlowica.tsx`, eksport `Zd620tPrzegrzanaGlowica`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'ZD620t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> zd62x/PrzegrzanaGlowica`; lista filmów serii: `ZT_KAT=zd62x node scripts/zt-seria.mjs` (pisze `src/zd62x/Seria.ts`).
**Źródła:** ZD620 User Guide i ZD621 User Guide (Zebra): komunikat o przegrzanej głowicy, dioda STATUS świecąca stale na żółto, wznowienie druku po ostygnięciu, wybór miejsca dla drukarki (słońce, temperatura, nic miękkiego pod podstawą), zaczernienie i prędkość w sterowniku.

## Pomysł na ruch

- motyw: żar linii grzejnej; przy zamkniętej pokrywie wychodzi wąskim paskiem ze szczeliny wylotu
- żar rośnie razem z drukiem, zatrzymuje go w połowie etykiety, w ciszy gaśnie, a ta sama etykieta wychodzi do końca
- każda rada jest pokazana przez temperaturę głowicy: długie zadanie, słońce i miękka mata wzmacniają żar, powietrze pod spodem go gasi
- wykres: 500 etykiet naraz przekracza granicę, pięć razy po 100 zostaje pod nią; w oknie sterownika każdy krok zaczernienia i prędkości obniża słupek temperatury
- zielone zalanie z pierwszej diody i GOTOWE pół sekundy po starcie sceny 9; na końcu linia jest już ciemna, a komunikat i tak wraca

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZD620t stanęła w połowie pracy i świeci na żółto? | szybki druk, żar w szczelinie rośnie, druk staje w połowie etykiety; pierwsza dioda żółknie i zalewa kadr na żółto |
| 0:05,5 | Na ekranie jest komunikat „Printhead Over Temp”. Głowica jest za gorąca, więc drukarka zrobiła przerwę. | ekran z komunikatem z bliska, na żółtym tle GORĄCA GŁOWICA; potem otwarta głowica z rozżarzoną linią, „przerwa na ostygnięcie” |
| 0:12,5 | Nic nie wyłączaj. Gdy głowica ostygnie, drukarka sama ruszy dalej. | znak zakazu na przycisku zasilania; żar powoli gaśnie prawie w ciszy; druk rusza od tego samego miejsca |
| 0:17 | Nie dotykaj teraz głowicy, bo może poparzyć. | pokrywa w górę, rozżarzona linia: „nie dotykaj głowicy”, „może poparzyć” |
| 0:20 | Dzieje się to często? Podziel duże zadania na mniejsze. | wykres temperatury: jedno zadanie na 500 etykiet przekracza granicę, po podziale na pięć części już nie |
| 0:23,5 | Odsuń drukarkę od słońca. W pomieszczeniu może być najwyżej czterdzieści stopni. | drukarka zjeżdża z plamy słońca w cień, żar gaśnie; termometr rośnie do 40 °C |
| 0:28 | Nie podkładaj pod nią nic miękkiego. Powietrze musi przechodzić pod spodem. | miękka mata wjeżdża pod spód, żar rośnie, mata przekreślona i wyjeżdża; pod uniesioną drukarką płyną strzałki powietrza, żar gaśnie, drukarka staje na stole |
| 0:32,5 | W sterowniku zmniejsz też zaczernienie i prędkość druku. | prawdziwe okno sterownika na monitorze: zaczernienie z 19 do 15, prędkość z 4 do 3 cali na sekundę; z prawej słupek temperatury głowicy schodzi pod granicę |
| 0:36 | Pierwsza dioda znowu jest zielona? Drukuj dalej. | zielone zalanie z pierwszej diody, GOTOWE, druk idzie dalej od tego samego miejsca |
| 0:39,5 | Głowica jest chłodna, a komunikat wraca? To już awaria. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | otwarta głowica bez żaru, „głowica jest chłodna”; na ekranie gotowość zmienia się znowu w komunikat, żółte zalanie, „awaria drukarki”; plansza serwisu |

## Fakty

- komunikat o przegrzaniu + STATUS świeci stale na żółto: głowica za gorąca, druk wstrzymany, po ostygnięciu rusza sam
- przyczyny: duże zadania z dużą ilością druku, za wysoka temperatura otoczenia, słońce
- praca do 40 °C (ZD621 w instrukcji: 41 °C)
- nic miękkiego pod drukarką ani wokół podstawy, bo zatrzymuje powietrze
- mniejsze zaczernienie i prędkość = mniej ciepła w głowicy; wartości 19, 15, 4 i 3 cale na sekundę to przykład z okna sterownika
- liczby 500 i 100 na wykresie są przykładem, nie granicą z instrukcji
- unoszenie drukarki nad stołem jest umowne: pokazuje, że powietrze przechodzi pod spodem
