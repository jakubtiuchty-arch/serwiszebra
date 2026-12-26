# Zebra ZD620t: rozmazuje wydruk i zostawia czarne smugi

**Zlecenie:** seria „jedna usterka = jeden film” na ZD620d, ZD620t, ZD621d i ZD621t.
**Dlaczego ta usterka:** usterka widoczna tylko na etykiecie: diody i ekran pokazują gotowość. Przyczyną jest taśma niedobrana do materiału, za szybki druk, za duże zaczernienie albo brudna głowica i wałek.
**Format:** 54,5 s, 1920×1080, 60 kl./s, kompozycja `zd620t-wydruk-sie-rozmazuje` (`wideo/src/zd62x/WydrukSieRozmazuje.tsx`, eksport `Zd620tWydrukSieRozmazuje`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'ZD620t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> zd62x/WydrukSieRozmazuje`; lista filmów serii: `ZT_KAT=zd62x node scripts/zt-seria.mjs` (pisze `src/zd62x/Seria.ts`).
**Źródła:** ZD620 User Guide i ZD621 User Guide (Zebra): instrukcja ZD620/ZD621: rodzaje taśm (wosk, wosk i żywica, żywica) i materiałów, wpływ prędkości i zaczernienia na druk, „Cleaning the Printhead” i „Cleaning the Platen Roller” (patyczek z alkoholem, gorąca głowica, przerwa na wyschnięcie); okno sterownika ZDesigner ZD620/ZD621.

## Pomysł na ruch

- smuga farby, która się wyostrza: sceny i wielkie słowa wjeżdżają jako pozioma smuga i ostrzeją
- próba palcem (żółty krąg nacisku) na początku ciągnie farbę po etykiecie, na końcu ten sam ruch niczego nie rozmazuje
- lupa nad kodem zmienia się razem z zaczernieniem w sterowniku
- zielone zalanie i GOTOWE pół sekundy po starcie sceny 8

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy wydruk z twojej drukarki Zebra ZD620t rozmazuje się i zostawia czarne smugi? | nazwa modelu nad drukarką, smuga przechodzi po etykietach, żółte zalanie, ROZMAZANY WYDRUK, potem czarne smugi wzdłuż etykiet |
| 0:06 | Przesuń mocno palcem po wydruku. Druk schodzi? Taśma barwiąca nie pasuje do etykiet. | etykieta z bliska: krąg nacisku rozmazuje kod i nagłówek; etykieta nie pasuje do rolki taśmy |
| 0:11,5 | Taśma woskowa trzyma się papieru. Do folii potrzebna jest żywiczna. | WOSK do papieru; ŻYWICA do folii: taśma żywiczna przechodzi po rozmazanym wydruku i zostawia ostry |
| 0:16 | Taśmy żywiczne drukują wolniej. Ustaw w sterowniku najwyżej dziesięć centymetrów na sekundę. | druk zwalnia z 20 do 10 cm/s; w sterowniku pole Speed 4.0"/s z podpisem 4 cale = 10 cm |
| 0:21,5 | Zmniejsz też zaczernienie. Ustaw najniższe, przy którym druk jest wyraźny. | zaczernienie 19, 18, 17, 16, 15 i z powrotem 16, lupa pokazuje kreski kodu |
| 0:26 | Smugi są nawet w pustych miejscach? Wyczyść głowicę. Otwórz pokrywę, ale uważaj, może być gorąca. | smugi w pustych miejscach etykiety w ramkach; pokrywa w górę, gorąca głowica |
| 0:32,5 | Patyczkiem z alkoholem przetrzyj ją od środka na zewnątrz. Wyczyść też wałek i odczekaj minutę. | patyczek czyści głowicę od środka na zewnątrz, potem wałek; zegar jednej minuty |
| 0:38,5 | Druk jest czysty i nie schodzi pod palcem? Gotowe. | zielone zalanie, GOTOWE, próba palcem niczego nie rozmazuje, znak zgody |
| 0:42 | Smugi zostają? Głowica albo wałek mogą być zużyte. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | żółte zalanie, smugi zostają; otwarta drukarka z głowicą i wałkiem w czerwonych ramkach, plansza serwisu |

## Fakty

- do papieru taśma woskowa, do folii żywiczna
- 4 cale na sekundę to około 10 cm na sekundę
- zaczernienie: najniższe, przy którym druk jest wyraźny
- głowicę i wałek czyści się patyczkiem z alkoholem, głowica może być gorąca
- wartości zaczernienia w oknie są przykładowe
