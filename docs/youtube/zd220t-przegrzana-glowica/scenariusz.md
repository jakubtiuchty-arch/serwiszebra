# Zebra ZD220t: gorąca głowica, dioda miga na żółto

**Zlecenie:** seria „jedna usterka = jeden film” na ZD220d, ZD220t, ZD230d i ZD230t.
**Dlaczego ta usterka:** druk staje w połowie etykiety i wygląda to na awarię, a drukarka tylko czeka, aż głowica ostygnie; wyłączanie kasuje zaczętą pracę.
**Format:** 44,5 s, 1920×1080, 60 kl./s, kompozycja `zd220t-przegrzana-glowica` (`wideo/src/zd220/PrzegrzanaGlowica.tsx`, eksport `Zd220tPrzegrzanaGlowica`, zestaw `wideo/src/zd220/Zestaw.tsx`, model `wideo/src/zd220/model.ts`, wersja `'ZD220t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `ZT_KAT=zd220 wideo/scripts/zt-final.sh <katalog> <gotowe> zd220/PrzegrzanaGlowica`; lista filmów serii: `ZT_KAT=zd220 node scripts/zt-seria.mjs` (pisze `src/zd220/Seria.ts`).
**Źródła:** ZD200 Series User Guide (Zebra), wersja termotransferowa: dioda STATUS (żółte miganie: Over Temp; czerwony, czerwony, zielony: Critical Over Temp), wybór miejsca dla drukarki, warunki pracy.

## Pomysł na ruch

- motyw: żar linii grzejnej; przy zamkniętej klapie wychodzi wąskim paskiem ze szczeliny wylotu
- żar rośnie razem z drukiem, zatrzymuje go w połowie etykiety, w ciszy gaśnie, a ta sama etykieta wychodzi do końca
- każda rada jest pokazana przez to, jak mocno żarzy się linia: długie zadanie, słońce i miękka mata wzmacniają żar
- wykres temperatury głowicy: 500 etykiet naraz przekracza granicę, pięć razy po 100 zostaje pod nią
- zielone zalanie z diody i GOTOWE pół sekundy po starcie sceny 8; na czerwonym tle żar już nie gaśnie

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZD220t stanęła w połowie pracy i miga na żółto? | szybki druk, żar w szczelinie rośnie, druk staje w połowie etykiety; dioda miga na żółto i zalewa kadr |
| 0:05,5 | Głowica jest za gorąca. Drukarka zrobiła przerwę, żeby ostygła. | na żółtym GORĄCA GŁOWICA; potem otwarta głowica z rozżarzoną linią, „przerwa na ostygnięcie” |
| 0:09,5 | Nic nie wyłączaj. Gdy głowica ostygnie, drukarka sama ruszy dalej. | znak zakazu na przycisku zasilania; żar powoli gaśnie prawie w ciszy; druk rusza od tego samego miejsca |
| 0:13,5 | Nie dotykaj teraz głowicy, bo może poparzyć. | klapa w górę, rozżarzona linia: „nie dotykaj głowicy”, „może poparzyć” |
| 0:16,5 | Dzieje się to często? Podziel duże zadania na mniejsze. | wykres temperatury: jedno zadanie na 500 etykiet przekracza granicę, po podziale na pięć części już nie |
| 0:20 | Odsuń drukarkę od słońca. W pomieszczeniu może być najwyżej czterdzieści stopni. | drukarka zjeżdża z plamy słońca w cień, żar gaśnie; termometr rośnie do 40 °C |
| 0:24,5 | Zostaw też wolne miejsce dookoła i nie podkładaj pod drukarkę nic miękkiego. | obrys i strzałki wolnego miejsca dookoła; miękka mata wjeżdża pod spód, żar rośnie, mata znika |
| 0:29 | Dioda świeci na zielono? Drukuj dalej. | zielone zalanie z diody, GOTOWE, druk idzie dalej |
| 0:31,5 | Dioda miga dwa razy na czerwono i raz na zielono? To już awaria. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | dioda: dwa razy czerwono, raz zielono; czerwone tło, „awaria głowicy albo silnika”; plansza serwisu |

## Fakty

- żółte miganie STATUS: głowica za gorąca, druk wraca sam po ostygnięciu
- przyczyny: duże zadania z dużą ilością druku, za wysoka temperatura otoczenia, słońce
- praca w temperaturze od 5 do 40 °C (instrukcja: 41 °C w tabeli, 105 °F)
- wolne miejsce z każdej strony; nic miękkiego pod drukarką ani wokół podstawy, bo zatrzymuje powietrze
- czerwony, czerwony, zielony: awaria głowicy albo silnika, serwis
- liczby 500 i 100 na wykresie są przykładem, nie granicą z instrukcji
