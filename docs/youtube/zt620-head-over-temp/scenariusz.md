# Zebra ZT620 „Head Over Temp”: głowica za gorąca

**Zlecenie:** seria „jedna usterka = jeden film” na ZT610 i ZT620; motyw z filmu `zt510-head-over-temp`, menu dotykowe z serii ZT411, budowa i ekran ZT610/ZT620.
**Dlaczego ta usterka:** drukarka staje w połowie pracy, a STATUS świeci na żółto; zwykle wystarczy poczekać, dać drukarce powietrze i zwolnić druk.
**Format:** 52,0 s, 1920×1080, 60 kl./s, kompozycja `zt620-head-over-temp` (`wideo/src/zt610/Goraco.tsx`, eksport `Zt620HeadOverTemp`, wspólna choreografia dla ZT610 i ZT620; zestaw `wideo/src/zt610/Zestaw.tsx`, model `wideo/src/zt610/model.ts`).
**Lektor:** `lektor.mp3` (gotowy). Muzyka: `muzyka.mp3`, `muzyka.json` bez zmian; gęsto do 11,0 s; prawie cisza 11,0–14,0 s = głowica stygnie; mocne wejście w 14,0 s = z góry wjeżdża drukarka i sama rusza dalej; wejście w 23,5 s = termometr; wejście w 37,5 s = STATUS na zielono i GOTOWE. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-podglad.sh zt610/Goraco <katalog>`, potem `zt231-render.sh <paczka> <katalog gotowych> zt620-head-over-temp zebra-zt620-head-over-temp` (albo całość: `zt-final.sh <katalog> <gotowe> zt610/Goraco`).
**Źródła:** docs.zebra.com, „ZT610/ZT620 Industrial Printer with Color Touch Display User Guide”: Alerts and Error Messages, Indicator Lights, miejsce na drukarkę, temperatura pracy, Print Quality.

## Pomysł na ruch

- kadr jest termometrem: tło to poziome warstwy ciepła od błękitu po pomarańcz; podnoszą się, gdy robi się gorąco, i opadają, gdy głowica stygnie; gdy robi się goręcej, nowa scena wjeżdża od dołu, gdy chłodniej – od góry,
- otwarcie: etykiety lecą szybko, warstwy rosną; na słowie „stanęła” druk staje, STATUS robi się żółty, a żółty dochodzi do góry kadru,
- komunikat z ekranu wraca wielkimi literami: HEAD OVER TEMP na pomarańczowym zalaniu, które otwiera się z ekranu drukarki,
- głowica od spodu: pasek grzejny żarzy się i stygnie razem z tłem przez całą cichą część muzyki; w 14,0 s z góry wjeżdża drukarka, na słowie „ostygnie” STATUS robi się zielony, a etykiety same ruszają,
- komunikat wraca: ciepło rośnie, na podłodze rysuje się przerywany obrys tuż przy drukarce, potem rozsuwa się ze strzałkami na boki, a ciepło opada,
- „nic miękkiego pod spodem” jako schemat 2D z profilem ZT610/ZT620: powietrze płynie pod drukarką, wsuwa się miękka podkładka, strzałki stają, czerwona kreska przekreśla układ,
- najwyżej 40 °C: tło staje się termometrem z podziałką, poziom i liczba jadą do 40,
- menu leci planszami kolorowego ekranu dotykowego: Menu › Print › Print Quality › Print Speed 8.0 → 5.0, potem Darkness 20.0 → 12.0 (za blado) → 14.0; obok jedzie wstęga etykiet, która zwalnia, blednie i wraca do wyraźnego druku,
- 37,5 s: dioda STATUS robi się zielona, zielony zalewa kadr z diody, za drukarką GOTOWE; potem kamera wraca do ekranu i komunikat pojawia się znowu,
- na koniec ta sama głowica od spodu, tym razem zimna.

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00,0 | Czy twoja Zebra ZT620 stanęła w połowie pracy, a STATUS świeci na żółto? | szybki druk z bliska, odjazd; etykiety stają, warstwy rosną do żółtego; „STATUS na żółto”; najazd na diodę i ekran z komunikatem |
| 0:05,0 | Na ekranie jest komunikat „Head Over Temp”. Głowica jest za gorąca, więc druk stanął. | ekran Head Over Temp z bliska, pomarańczowe zalanie, HEAD OVER TEMP; głowica od spodu, pasek się żarzy, „za gorąca”, „druk stanął” |
| 0:11,0 | Poczekaj i nie dotykaj głowicy, bo może poparzyć. Gdy ostygnie, drukarka sama ruszy dalej. | pasek i warstwy stygną; „poczekaj”, „nie dotykaj głowicy”, „może poparzyć”; drukarka wjeżdża z góry, STATUS zielony, „ruszy sama”, etykiety jadą |
| 0:16,5 | Komunikat wraca? Daj drukarce powietrze. Zostaw wolne miejsce dookoła i nie podkładaj pod nią nic miękkiego. | żółty ekran i ciepło wracają, „komunikat wraca”; obrys na podłodze rozsuwa się, „wolne miejsce dookoła”; schemat z podkładką, „nic miękkiego pod spodem” |
| 0:23,5 | W pomieszczeniu może być najwyżej czterdzieści stopni. | termometr od 18 do 40 °C, „w pomieszczeniu najwyżej” |
| 0:27,0 | Potem zwolnij druk. Wybierz Print, Print Quality, Print Speed i ustaw mniejszą liczbę. | etykiety zwalniają, „wolniejszy druk”; plansze Menu, Print, Print Quality, Print Speed 8.0 → 5.0, „mniejsza liczba” |
| 0:33,0 | Sprawdź też Darkness. Ustaw najniższe, przy którym druk jest wyraźny. | Darkness 20.0 → 12.0 → 14.0, „jak najniższe”, „druk ma być wyraźny” |
| 0:37,5 | STATUS znowu jest zielony? Drukuj dalej. | dioda na zielono, zielone zalanie, GOTOWE, „STATUS”, druk rusza |
| 0:40,5 | Komunikat wraca, chociaż głowica jest chłodna? Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | na ekranie znowu Head Over Temp, żółte zalanie z diody; zimna głowica, „głowica jest chłodna”; plansza końcowa |

## Fakty

- ekran: Head Over Temp / „Printhead is too hot. All printing is halted.”; STATUS świeci stale na żółto,
- poczekaj, aż głowica ostygnie: druk rusza sam; jeśli komunikat wraca, zmień miejsce drukarki albo zwolnij druk,
- głowica może być na tyle gorąca, że spowoduje ciężkie oparzenia,
- temperatura pracy: z taśmą 5–40 °C, bez taśmy 0–40 °C,
- Print Speed i Darkness są w Menu › Print › Print Quality; zakres na planszach: Print Speed 2–12 cali/s (ZT620), Darkness 0–30; najniższe zaczernienie, przy którym druk jest dobry,
- wartości na planszach (8.0 → 5.0, 20.0 → 14.0) są przykładowe; odległość obrysu na podłodze jest umowna; pasek grzejny w rzeczywistości nie świeci, żar pokazuje temperaturę.

## Tytuł i tagi

`tytul.txt`, `opis-youtube.txt` – przygotowuje koordynator. Napisy: `napisy-pl.srt`.
