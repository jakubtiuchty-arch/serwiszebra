# Zebra ZT220: świecą dwie czerwone diody, chociaż etykiety są w środku

**Zlecenie:** seria „jedna usterka = jeden film” na ZT220 i ZT230.
**Dlaczego ta usterka:** etykiety leżą w drukarce, a ona ich nie widzi; ZT220 nie ma ekranu, więc jedyną wskazówką są dwie diody.
**Format:** 1:07 s, 1920×1080, 60 kl./s, kompozycja `zt220-brak-etykiet` (`wideo/src/zt231/Etykiety200.tsx`, eksport `Zt220BrakEtykiet`, zestawy `Zestaw.tsx` i `Zestaw200.tsx`, model `model.ts` + `obudowa200.ts`, wersja `'ZT220'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> Etykiety200`; lista filmów serii: `node scripts/zt-seria.mjs` (pisze `src/zt231/Seria.ts`).
**Źródła:** ZT220/ZT230 User Guide (Zebra): tabela diod (Media Out), ładowanie etykiet (szczelina czujnika, prowadnica), czyszczenie czujnika etykiet, kalibracja ręczna przyciskami PAUSE i CANCEL.

## Pomysł na ruch

- motyw: światło diod; STATUS i SUPPLIES wychodzą z panelu jako dwa białe koła, stają nad drukarką, zbiegają się do punktów i rozjeżdżając się otwierają wielkie słowo
- czerwień zalewa kadr dwoma kołami naraz (dwie diody), zieleń jednym (sam STATUS)
- każda zmiana sceny to okrąg z miejsca, o którym mowa: z diody, z czujnika, z przycisku
- okrąg z diody SUPPLIES prowadzi kamerę do czujnika etykiet i tam zostaje: czerwony, gdy w wiązce nic nie ma, zielony, gdy etykieta jest na miejscu
- przy kalibracji panel z diodami stoi w okienku obok drukarki, więc widać, co robi PAUSE i które diody migają
- zielone zalanie wychodzi z diody STATUS w tym okienku, pół sekundy po starcie sceny 10

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy w twojej drukarce Zebra ZT220 świecą dwie czerwone diody, chociaż etykiety są w środku? | ZT220 za drukarką, etykiety wychodzą; cięcie na panel, z diod STATUS i SUPPLIES dwa czerwone koła zalewają kadr; diody stają nad drukarką jako dwa znaki, pokrywa w górę, podpis „etykiety są w środku” |
| 0:06 | To znaczy: brak etykiet. Drukarka nie widzi rolki. Widzi tylko to, co przechodzi przez ten czujnik. | diody zbiegają się i otwierają słowo BRAK ETYKIET; rolka przekreślona („rolki nie widzi”), okrąg prowadzi do czujnika etykiet pod głowicą |
| 0:12 | Otwórz pokrywę i podnieś głowicę. Uważaj, może być gorąca. | pokrywa i dźwignia w górę, głowica podniesiona, „głowica może być gorąca” |
| 0:16 | Wsuń etykiety w szczelinę czujnika, do samego końca. Potem dosuń prowadnicę, żeby tylko dotykała etykiet. | etykiety wjeżdżają z boku w szczelinę czujnika „do samego końca”, okrąg przy czujniku zmienia się z czerwonego na zielony; prowadnica podjeżdża i „tylko dotyka” |
| 0:22,5 | W czujniku zbiera się kurz. Wydmuchaj go sprężonym powietrzem. | wnętrze szczeliny na ciemnym tle: kurz w wiązce czujnika, sprężone powietrze go wydmuchuje, wiązka czysta |
| 0:26,5 | Zamknij głowicę i naciśnij PAUSE. Czerwone diody zgasły? Drukuj dalej. | głowica w dół, panel, przycisk PAUSE; dwie czerwone diody gasną, STATUS świeci na zielono |
| 0:32 | Diody wracają? Skalibruj drukarkę. Przytrzymaj PAUSE i CANCEL przez dwie sekundy. | dwa czerwone koła wracają, KALIBRACJA między diodami; PAUSE i CANCEL wciśnięte razem, „2 sekundy” |
| 0:38 | Zdejmij kilka etykiet i wsuń w czujnik sam podkład. Wyjmij taśmę barwiącą, zamknij głowicę i naciśnij PAUSE. | okienko z panelem obok drukarki: etykiety schodzą z podkładu, sam podkład w czujniku, taśma na bok, głowica w dół, PAUSE |
| 0:45 | Teraz wsuń w czujnik etykietę i załóż taśmę z powrotem. Zamknij głowicę i jeszcze raz naciśnij PAUSE. | etykieta w czujniku, taśma wraca, głowica w dół, drugi raz PAUSE |
| 0:51,5 | Świeci tylko zielony STATUS? Gotowe. | z okienka z panelem wychodzi zielone koło ze STATUS i zalewa kadr; jeden biały znak STATUS otwiera słowo GOTOWE, drukarka drukuje |
| 0:54,5 | Czerwone diody dalej świecą? Czujnik może być uszkodzony. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | dwa czerwone koła, okrąg prowadzi do czujnika etykiet, „czujnik do sprawdzenia”; plansza serwisu |

## Fakty

- brak etykiet w ZT220: STATUS i SUPPLIES świecą stale na czerwono
- czujnik widzi tylko to, co przechodzi przez jego szczelinę, nie rolkę
- etykiety wsuwa się w szczelinę do końca, prowadnica ma tylko dotykać ich brzegu
- głowica może być gorąca zaraz po druku
- czujnik czyści się sprężonym powietrzem
- kalibracja ręczna: PAUSE i CANCEL razem przez 2 sekundy; najpierw sam podkład bez taśmy, potem etykieta z taśmą, po każdym kroku głowica w dół i PAUSE
- po udanej kalibracji świeci tylko zielony STATUS
