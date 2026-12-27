# Zebra GC420d: wysuwa całkiem puste etykiety

**Zlecenie:** seria „jedna usterka = jeden film” na GK420d, GK420t, GC420d i GC420t.
**Dlaczego ta usterka:** drukarka pracuje, dioda jest zielona, a na etykiecie nic nie ma. Przyczyna jest zwykle w materiale: etykiety nie są termiczne albo leżą odwrotnie, a w wersji z taśmą barwiącą skończyła się taśma, jest założona odwrotnie albo sterownik ma zły rodzaj druku.
**Format:** 57 s, 1920×1080, 60 kl./s, kompozycja `gc420d-puste-etykiety` (`wideo/src/gk420/PusteEtykiety.tsx`, eksport `Gc420dPusteEtykiety`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'GC420d'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> gk420/PusteEtykiety`; lista filmów serii: `ZT_KAT=gk420 node scripts/zt-seria.mjs` (pisze `src/gk420/Seria.ts`).
**Źródła:** instrukcje GK420d, GK420t, GC420d i GC420t (Zebra): rozwiązywanie problemów z drukiem, test materiału paznokciem, zakładanie etykiet i taśmy barwiącej, metoda druku w sterowniku, czyszczenie głowicy, raport konfiguracji z przycisku FEED.

## Pomysł na ruch

- film prowadzi biała, pusta etykieta, na której w końcu coś się pojawia
- wersja „d”: ciepło głowicy rysuje obraz, etykieta sama ciemnieje; ten sam czarny ślad robi rysa paznokciem
- wersja „t”: farba schodzi z taśmy barwiącej na etykietę; ten sam ślad zostaje na kartce
- rolka i taśma obracają się w kadrze na właściwą stronę, stara strona ma czerwony podpis, dobra zielony
- zielone zalanie z etykiety i GOTOWE pół sekundy po starcie sceny 9

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra GC420d wysuwa etykiety, ale są całkiem puste? | z drukarki wychodzą puste etykiety; czerwień zalewa kadr z pustej etykiety, PUSTE ETYKIETY |
| 0:05 | Ta drukarka nie używa farby. Grzeje etykietę, a ona sama ciemnieje. Potrzebuje etykiet termicznych. | drukarka bez klapy, podpis „głowica”; linia grzejna świeci, na etykiecie sama ciemnieje grafika |
| 0:11,5 | Zrób test. Szybko i mocno zarysuj etykietę paznokciem. | etykieta na blacie z bliska: rośnie na niej czarna rysa |
| 0:15,5 | Jest czarny ślad? Etykieta jest dobra. Nie ma śladu? Załóż etykiety termiczne. | czarna rysa z zielonym podpisem, obok etykieta bez śladu z czerwonym; odjeżdża, na jej miejsce wsuwa się etykieta termiczna i rysa na niej czernieje |
| 0:21 | Ślad jest, a wydruk pusty? Rolka może leżeć odwrotnie. Otwórz pokrywę. | pusty wydruk; okrągłe okno pokazuje rolkę założoną odwrotnie, potem klapa w górę |
| 0:26 | Strona do druku ma być na górze, od strony głowicy. Obróć rolkę i załóż ją od nowa. | podkład na wierzchu (czerwony podpis); rolka wyjeżdża, obraca się i wraca stroną do druku do głowicy (zielony podpis) |
| 0:31,5 | Przetrzyj głowicę patyczkiem z alkoholem, od środka na zewnątrz. Odczekaj minutę. | patyczek na głowicy od środka na zewnątrz, osad znika; tarcza minuty |
| 0:36,5 | Zamknij pokrywę i wydrukuj test. Przytrzymaj przycisk wysuwu i puść po pierwszym mignięciu. | klapa w dół; ramka wokół przycisku wysuwu, dioda miga raz, puszczenie i wydruk testowy |
| 0:42 | Na etykiecie są napisy? Gotowe. | zielone zalanie z zadrukowanej etykiety i GOTOWE |
| 0:44,5 | Test też jest pusty? Nie działa głowica albo elektronika. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | znów pusta etykieta na czerwonym tle, napis „głowica albo elektronika”, plansza serwisu |

## Fakty

- GK420d i GC420d drukują samym ciepłem: potrzebują etykiet termicznych, ułożonych stroną do druku w górę, ku głowicy
- test materiału: szybka i mocna rysa paznokciem; czarny ślad oznacza etykietę termiczną
- GK420t: nowa rolka taśmy na dolny trzpień, pusta gilza na górny; GC420t odwrotnie: nowa na górny, gilza na dolny
- farba dotyka etykiety, nie głowicy
- z taśmą barwiącą w sterowniku musi być druk termotransferowy; etykiety termiczne drukuje się bez taśmy, w trybie termicznym
- głowicę czyści się patyczkiem z alkoholem od środka na zewnątrz, potem minuta przerwy
- raport konfiguracji: przycisk FEED przytrzymany do pierwszego mignięcia i puszczony
