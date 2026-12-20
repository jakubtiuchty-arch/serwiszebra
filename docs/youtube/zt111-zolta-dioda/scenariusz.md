# Zebra ZT111 świeci na żółto i nie drukuje

**Zlecenie:** seria „jedna usterka = jeden film” dla ZT231 i ZT111 (19.12.2026).
**Dlaczego ta usterka:** ZT111 nie ma ekranu, więc o przegrzaniu mówi tylko żółty STATUS; film tłumaczy, czym różni się świecenie od migania.
**Format:** 52,0 s, 1920×1080, 60 kl./s, kompozycja `zt111-zolta-dioda` (`wideo/src/zt231/Goraco.tsx`, model wspólny `model.ts` w wersji `'ZT111'`; ta sama choreografia obsługuje oba modele).
**Lektor:** ElevenLabs „Piotr”, eleven_v4, 1,25×, −14 LUFS. Muzyka: ElevenLabs Music, 120 BPM, utwór „temp”, cięcia w `muzyka.json`, montaż `wideo/scripts/zt-dzwiek.py`. Efekty: ElevenLabs (`../zt-efekty/`, `../zt231-*/efekty/`, `../zt111-dioda/efekty/`, `../opaski-efekty/`).
**Podgląd:** `wideo/scripts/zt-podglad.sh Goraco <katalog>`, potem `zt231-arkusz.sh` (FILM=zt111-zolta-dioda) i `zt-kadry.mjs zt111-zolta-dioda`.

## Pomysł na ruch (ten sam styl, własny motyw)

- kadr jest termometrem: ciepło stoi w nim poziomymi warstwami od błękitu przez żółty po pomarańcz, podnosi się i opada razem z temperaturą w opowieści,
- gdy robi się goręcej, nowa scena wchodzi od dołu; gdy chłodniej, od góry,
- pasek grzejny głowicy ma te same warstwy i stygnie razem z tłem; bez poświaty i rozmycia,
- w scenie o pomieszczeniu poziom dostaje podziałkę i staje się prawdziwym termometrem.

## Sceny

| Czas | Lektor |
|---|---|
| 0:00 | Czy twoja Zebra ZT111 stanęła w połowie pracy i świeci na żółto? |
| 0:04 | Sam żółty STATUS znaczy: głowica jest za gorąca. Drukarka zrobiła sobie przerwę. |
| 0:10 | Poczekaj i nie dotykaj głowicy, bo może poparzyć. Kiedy ostygnie, drukarka sama ruszy dalej. |
| 0:16 | Dioda wraca? Daj drukarce powietrze. Zostaw wolne miejsce z każdej strony i nic pod nią nie wkładaj. |
| 0:22 | W pomieszczeniu może być najwyżej czterdzieści stopni. |
| 0:25 | Potem zwolnij drukowanie. Prędkość i temperaturę druku zmienisz na komputerze, w ustawieniach sterownika. |
| 0:31 | STATUS znowu jest zielony? Drukuj dalej. |
| 0:34 | A jeśli żółty STATUS miga? Głowica jest za zimna albo przegrzewa się elektronika. Uważaj, głowica i tak może być gorąca. |
| 0:41 | Żółta dioda wraca? Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. |

Obraz w scenach:

1. szybki druk z bliska, warstwy ciepła rosną, nagłe zatrzymanie, cały kadr żółty, ZA GORĄCO,
2. „tylko STATUS”: pozostałe diody zgaszone; rozgrzany pasek głowicy od spodu, „za gorąca”, „przerwa w druku”,
3. „nie dotykaj głowicy”; pasek i tło stygną razem, drukarka sama dokańcza etykiety,
4. ściana, kartony i papier pod spodem zamykają drukarkę, robi się gorąco; przedmioty po kolei odjeżdżają,
5. poziom staje się termometrem, licznik dochodzi do 40 °C,
6. etykiety zwalniają; w ustawieniach sterownika w dół prędkość, potem temperatura druku,
7. STATUS z żółtego na zielony, zieleń podnosi się od dołu, GOTOWE,
8. STATUS miga, a poziom skacze razem z nim; „głowica za zimna”, „przegrzana elektronika” (obudowa zamknięta, obok napisu znak układu scalonego), „głowica może być gorąca”,
9. żółty STATUS wraca; plansza końcowa.

## Fakty (User Guide Zebry)

- Head Over Temp: głowica jest za gorąca, druk wstrzymany; po ostygnięciu drukarka sama wznawia pracę; głowica może poparzyć,
- żółty STATUS świeci: za wysoka temperatura głowicy; żółty STATUS miga: za niska temperatura głowicy albo przegrzana elektronika,
- temperatura otoczenia podczas pracy: do 40 °C; wokół drukarki zostawić wolne miejsce, nic nie podkładać pod spód,
- zakresy na ekranie ZT231: Print Speed 2–14, Darkness 0–30; używać najniższej temperatury, która daje dobry druk.

Uproszczenie w obrazie: kolorowe warstwy na pasku grzejnym i w tle są umownym obrazem temperatury; kartony i ściana to proste bryły.

**YouTube:** opublikowany 20.12.2026: https://youtu.be/e3aTBmwfPtQ, miniatura: `miniatura.jpg` (zbliżenie panelu z żółtą diodą STATUS).
