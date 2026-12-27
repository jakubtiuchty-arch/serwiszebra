# Zebra GC420t: gorąca głowica, dioda miga na żółto

**Zlecenie:** seria „jedna usterka = jeden film” na GK420d, GK420t, GC420d i GC420t.
**Dlaczego ta usterka:** druk staje w połowie etykiety i wygląda to na awarię, a drukarka tylko czeka, aż głowica ostygnie; wyłączanie kasuje zaczętą pracę.
**Format:** 44,5 s, 1920×1080, 60 kl./s, kompozycja `gc420t-przegrzana-glowica` (`wideo/src/gk420/PrzegrzanaGlowica.tsx`, eksport `Gc420tPrzegrzanaGlowica`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'GC420t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> gk420/PrzegrzanaGlowica`; lista filmów serii: `ZT_KAT=gk420 node scripts/zt-seria.mjs` (pisze `src/gk420/Seria.ts`).
**Źródła:** instrukcje GK420d, GK420t, GC420d i GC420t (Zebra): tabela diody stanu (żółte miganie: głowica za gorąca), wybór miejsca i temperatura pracy, prędkość i zaczernienie w sterowniku, włącznik z tyłu.

## Pomysł na ruch

- motyw: żar linii grzejnej; przy zamkniętej klapie wychodzi wąskim paskiem ze szczeliny wylotu
- żar rośnie razem z drukiem, zatrzymuje go w połowie etykiety, w ciszy gaśnie, a ta sama etykieta wychodzi do końca
- każda rada jest pokazana przez to, jak mocno żarzy się linia: długie zadanie, słońce, ustawienia sterownika
- w sterowniku zaczernienie i prędkość schodzą krok po kroku, a pasek „temperatura głowicy” maleje razem z nimi
- zielone zalanie z diody i GOTOWE pół sekundy po starcie sceny 8; w scenie 9 linia jest ciemna, a dioda dalej miga na żółto: to już awaria

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra GC420t stanęła w połowie pracy i miga na żółto? | szybki druk, żar w szczelinie rośnie, druk staje w połowie etykiety; dioda miga na żółto i zalewa kadr |
| 0:05 | Głowica jest za gorąca. Drukarka zrobiła przerwę, żeby ostygła. | na żółtym GORĄCA GŁOWICA; potem otwarta głowica z rozżarzoną linią, „przerwa na ostygnięcie” |
| 0:09 | Nic nie wyłączaj. Gdy głowica ostygnie, drukarka sama ruszy dalej. | tył drukarki, znak zakazu na włączniku; żar powoli gaśnie prawie w ciszy; druk rusza od tego samego miejsca |
| 0:13,5 | Nie dotykaj teraz głowicy, bo może poparzyć. | klapa w górę, rozżarzona linia: „nie dotykaj głowicy”, „może poparzyć” |
| 0:16,5 | Dzieje się to często? Podziel duże zadania na mniejsze. | wykres temperatury: jedno zadanie na 500 etykiet przekracza granicę, po podziale na pięć części już nie |
| 0:20 | Odsuń drukarkę od słońca. W pomieszczeniu może być najwyżej czterdzieści stopni. | drukarka zjeżdża z plamy słońca w cień, żar gaśnie; termometr rośnie do 40 °C |
| 0:24,5 | W sterowniku zmniejsz też zaczernienie i prędkość druku. | okno sterownika: zaczernienie z 19 na 15, prędkość z 4 na 3 cale na sekundę, pasek temperatury głowicy spada |
| 0:28,5 | Dioda świeci na zielono? Drukuj dalej. | zielone zalanie z diody, GOTOWE, druk idzie dalej |
| 0:31,5 | Głowica jest chłodna, a dioda dalej miga na żółto? To już awaria. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | otwarta głowica bez żaru, „głowica chłodna”; dioda dalej miga na żółto i zalewa kadr, AWARIA; plansza serwisu |

## Fakty

- żółte miganie: głowica za gorąca, druk wraca sam po ostygnięciu
- praca w temperaturze najwyżej 40 °C
- włącznik jest z tyłu; drukarki nie trzeba wyłączać, bo rusza sama
- mniejsze zaczernienie i mniejsza prędkość to mniej ciepła na głowicy
- liczby 500 i 100 na wykresie oraz wartości w sterowniku są przykładem, nie granicą z instrukcji
