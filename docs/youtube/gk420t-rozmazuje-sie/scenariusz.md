# Zebra GK420t: wydruk się rozmazuje i zostawia czarne smugi

**Zlecenie:** seria „jedna usterka = jeden film” na GK420d, GK420t, GC420d i GC420t.
**Dlaczego ta usterka:** drukarka nie zgłasza błędu, usterkę widać tylko na etykiecie; najczęściej taśma barwiąca nie pasuje do etykiet, a test palcem odróżnia to od brudnej głowicy.
**Format:** 54 s, 1920×1080, 60 kl./s, kompozycja `gk420t-rozmazuje-sie` (`wideo/src/gk420/RozmazujeSie.tsx`, eksport `Gk420tRozmazujeSie`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'GK420t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> gk420/RozmazujeSie`; lista filmów serii: `ZT_KAT=gk420 node scripts/zt-seria.mjs` (pisze `src/gk420/Seria.ts`).
**Źródła:** instrukcje GK420d, GK420t, GC420d i GC420t (Zebra): instrukcje GK420t i GC420t: „Print Quality Problems”, „Adjusting Print Quality”, „Cleaning the Printhead”, „Platen Cleaning”.

## Pomysł na ruch

- jeden ruch: przesunięcie palcem po druku; na początku rozmazuje, na końcu ten sam ruch niczego nie zmienia
- wielkie słowa wychodzą ze smugi i w smugę odchodzą
- WOSK i ŻYWICA: taśma odsłania druk na papierze i na folii
- kolejność przyczyn: taśma, prędkość, zaczernienie, brudna głowica i wałek

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy wydruk z twojej drukarki Zebra GK420t rozmazuje się i zostawia czarne smugi? | wielka nazwa modelu, drukarka drukuje rozmazane etykiety; żółte zalanie i ROZMAZANY WYDRUK; czarne smugi z bliska |
| 0:06 | Przesuń mocno palcem po wydruku. Druk schodzi? Taśma barwiąca nie pasuje do etykiet. | etykieta z kodem, krąg nacisku przesuwa się po druku, druk się rozmazuje; etykieta obok rolki taśmy ze znakiem „nie równa się” |
| 0:11,5 | Taśma woskowa trzyma się papieru. Do folii potrzebna jest żywiczna. | WOSK: taśma odsłania czysty druk na papierze; na folii ten sam druk się rozmazuje; ŻYWICA: na folii druk zostaje |
| 0:16 | Na taśmie żywicznej drukuje się wolniej. Zmniejsz w sterowniku prędkość druku. | druk zwalnia, wskazówka na podziałce schodzi z 10 cm na sekundę; w sterowniku pole Speed zmienia się z 4.0 na 3.0 cala na sekundę |
| 0:21 | Zmniejsz też zaczernienie. Ustaw najniższe, przy którym druk jest wyraźny. | w sterowniku pole Darkness schodzi krok po kroku z 19 na 15 i wraca na 16; szkło powiększające pokazuje kreski kodu |
| 0:25,5 | Smugi są nawet w pustych miejscach? Wyczyść głowicę. Otwórz pokrywę, ale uważaj, może być gorąca. | smugi w pustych miejscach etykiety w żółtych ramkach; pokrywa w górę, taśma barwiąca zjeżdża, podpis „gorąca głowica” |
| 0:32 | Patyczkiem z alkoholem przetrzyj ją od środka na zewnątrz. Wyczyść też wałek i odczekaj minutę. | patyczek z alkoholem czyści głowicę od środka na zewnątrz, potem wałek; zegar odlicza minutę |
| 0:38 | Druk jest czysty i nie schodzi pod palcem? Gotowe. | zielone zalanie i GOTOWE; krąg nacisku przesuwa się po druku i nic się nie rozmazuje |
| 0:41,5 | Smugi zostają? Głowica albo wałek mogą być zużyte. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | żółte zalanie, smugi zostają; otwarta drukarka z podpisami „głowica” i „wałek”; plansza serwisu |

## Fakty

- taśma woskowa jest do papieru, żywiczna do folii
- na taśmie żywicznej drukuje się wolniej
- ustawia się najniższe zaczernienie, przy którym druk jest wyraźny
- głowica po druku może być gorąca; czyści się ją alkoholem od środka na zewnątrz
- wałek czyści się tak samo, a przed drukiem odczekuje minutę
- okno sterownika ZDesigner właściwego modelu; wartości 3.0 i 15–19 to przykład
