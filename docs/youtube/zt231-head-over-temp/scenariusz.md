# Zebra ZT231 pokazuje „Head Over Temp” i staje w połowie druku

**Zlecenie:** seria „jedna usterka = jeden film” dla ZT231 i ZT111 (19.12.2026).
**Dlaczego ta usterka:** drukarka staje w połowie pracy i wygląda na zepsutą, a najczęściej robi tylko przerwę na ostygnięcie; film mówi, co wtedy zrobić i jak nie doprowadzić do tego ponownie.
**Format:** 52,5 s, 1920×1080, 60 kl./s, kompozycja `zt231-head-over-temp` (`wideo/src/zt231/Goraco.tsx`, model wspólny `model.ts` w wersji `'ZT231'`; ta sama choreografia obsługuje oba modele).
**Lektor:** ElevenLabs „Piotr”, eleven_v4, 1,25× (angielskie komunikaty z ekranu 1,0×, `lektor-nazwy.py`), −14 LUFS. Muzyka: ElevenLabs Music, 120 BPM, utwór „temp”, cięcia w `muzyka.json`, montaż `wideo/scripts/zt-dzwiek.py`. Efekty: ElevenLabs (`../zt-efekty/`, `../zt231-*/efekty/`, `../zt111-dioda/efekty/`, `../opaski-efekty/`).
**Podgląd:** `wideo/scripts/zt-podglad.sh Goraco <katalog>`, potem `zt231-arkusz.sh` (FILM=zt231-head-over-temp) i `zt-kadry.mjs zt231-head-over-temp`.

## Pomysł na ruch (ten sam styl, własny motyw)

- kadr jest termometrem: ciepło stoi w nim poziomymi warstwami od błękitu przez żółty po pomarańcz, podnosi się i opada razem z temperaturą w opowieści,
- gdy robi się goręcej, nowa scena wchodzi od dołu; gdy chłodniej, od góry,
- pasek grzejny głowicy ma te same warstwy i stygnie razem z tłem; bez poświaty i rozmycia,
- w scenie o pomieszczeniu poziom dostaje podziałkę i staje się prawdziwym termometrem.

## Sceny

| Czas | Lektor |
|---|---|
| 0:00 | Czy twoja Zebra ZT231 stanęła w połowie pracy i świeci na żółto? |
| 0:05 | Na ekranie jest komunikat „Head Over Temp”. Głowica jest za gorąca, więc drukarka zrobiła przerwę. |
| 0:11 | Poczekaj i nie dotykaj głowicy, bo może poparzyć. Kiedy ostygnie, drukarka sama ruszy dalej. |
| 0:16 | Komunikat wraca? Daj drukarce powietrze. Zostaw wolne miejsce z każdej strony i nic pod nią nie wkładaj. |
| 0:22 | W pomieszczeniu może być najwyżej czterdzieści stopni. |
| 0:25 | Potem zwolnij drukowanie. Wejdź w Menu, Print, Print Quality, Print Speed i wybierz mniejszą liczbę. |
| 0:32 | Sprawdź też Darkness, czyli temperaturę druku. Ustaw najniższą, przy której druk jest wyraźny. |
| 0:38 | STATUS znowu jest zielony? Drukuj dalej. |
| 0:41 | Komunikat wraca, chociaż głowica jest chłodna? Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. |

Obraz w scenach:

1. szybki druk z bliska, warstwy ciepła rosną, nagłe zatrzymanie, cały kadr żółty, ZA GORĄCO,
2. ekran z komunikatem „Head Over Temp”, potem rozgrzany pasek głowicy od spodu: „za gorąca”, „przerwa w druku”,
3. „nie dotykaj głowicy”, „może poparzyć”; pasek i tło stygną razem, drukarka sama dokańcza etykiety,
4. ściana, kartony i papier pod spodem zamykają drukarkę, robi się gorąco; przedmioty po kolei odjeżdżają, drukarka siada na podłodze,
5. poziom staje się termometrem, licznik dochodzi do 40 °C,
6. etykiety zwalniają; Menu, Print, Print Quality, Print Speed: z 8 na 3, obok wstęga etykiet jedzie coraz wolniej,
7. Darkness: z 24 w dół do 12, gdzie druk blednie, i o krok z powrotem na 15; tło prawie całe błękitne,
8. STATUS z żółtego na zielony, zieleń podnosi się od dołu, GOTOWE,
9. komunikat wraca, a głowica jest zimna; plansza końcowa.

## Fakty (User Guide Zebry)

- Head Over Temp: głowica jest za gorąca, druk wstrzymany; po ostygnięciu drukarka sama wznawia pracę; głowica może poparzyć,
- żółty STATUS świeci: za wysoka temperatura głowicy; żółty STATUS miga: za niska temperatura głowicy albo przegrzana elektronika,
- temperatura otoczenia podczas pracy: do 40 °C; wokół drukarki zostawić wolne miejsce, nic nie podkładać pod spód,
- zakresy na ekranie ZT231: Print Speed 2–14, Darkness 0–30; używać najniższej temperatury, która daje dobry druk.

Uproszczenie w obrazie: kolorowe warstwy na pasku grzejnym i w tle są umownym obrazem temperatury; kartony i ściana to proste bryły.

**YouTube:** opublikowany 20.12.2026: https://youtu.be/eXKSTFo9tr8, miniatura: `miniatura.jpg` (zbliżenie rozgrzanej listwy głowicy).
