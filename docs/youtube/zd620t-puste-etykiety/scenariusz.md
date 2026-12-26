# Zebra ZD620t: drukarka wysuwa całkiem puste etykiety

**Zlecenie:** seria „jedna usterka = jeden film” na ZD620d, ZD620t, ZD621d i ZD621t.
**Dlaczego ta usterka:** drukarka pracuje, dioda jest zielona, na ekranie nie ma błędu, a na etykiecie nic nie ma. Przyczyna jest zwykle w materiale: etykiety nie są termiczne albo leżą odwrotnie, a w wersji z taśmą barwiącą skończyła się taśma, jest założona odwrotnie albo sterownik ma zły rodzaj druku.
**Format:** 57 s, 1920×1080, 60 kl./s, kompozycja `zd620t-puste-etykiety` (`wideo/src/zd62x/PusteEtykiety.tsx`, eksport `Zd620tPusteEtykiety`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'ZD620t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> zd62x/PusteEtykiety`; lista filmów serii: `ZT_KAT=zd62x node scripts/zt-seria.mjs` (pisze `src/zd62x/Seria.ts`).
**Źródła:** ZD620 User Guide i ZD621 User Guide (Zebra): rozwiązywanie problemów z drukiem, test materiału i taśmy paznokciem, zakładanie etykiet i taśmy barwiącej, metoda druku w sterowniku ZDesigner, czyszczenie głowicy, raport konfiguracji (FEED i CANCEL przez 2 sekundy).

## Pomysł na ruch

- film prowadzi biała, pusta etykieta, na której w końcu coś się pojawia
- wersja „d”: ciepło głowicy rysuje obraz, etykieta sama ciemnieje; ten sam czarny ślad robi rysa paznokciem
- wersja „t”: farba schodzi z taśmy barwiącej na etykietę; ten sam ślad zostaje na kartce
- rolka i taśma obracają się w kadrze na właściwą stronę, stara strona ma czerwony podpis, dobra zielony
- zielone zalanie rusza z wydrukowanego testu, GOTOWE pół sekundy po starcie sceny 9

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZD620t wysuwa etykiety, ale są całkiem puste? | nazwa modelu nad drukarką, wychodzą puste etykiety; czerwień zalewa kadr z pustej etykiety, PUSTE ETYKIETY |
| 0:05,5 | Zacznij od taśmy barwiącej. To z niej farba przechodzi na etykietę. | drukarka bez pokrywy, podpis „głowica”; linia grzejna świeci, na etykiecie sama ciemnieje grafika |
| 0:09,5 | Otwórz pokrywę. Taśma się skończyła? Nowa rolka idzie na dół, a pusta gilza na górę. | etykieta na blacie z bliska: rośnie na niej czarna rysa |
| 0:15 | Taśma jest, a druku nie ma? Może leżeć odwrotnie. Farba ma dotykać etykiety, a nie głowicy. | czarna rysa z zielonym podpisem, obok etykieta bez śladu z czerwonym; odjeżdża, na jej miejsce wsuwa się etykieta termiczna i rysa na niej czernieje |
| 0:21 | Zrób test. Połóż taśmę na kartce i zarysuj ją paznokciem. Ślad zostawia strona z farbą. | pusty wydruk; okrągłe okno pokazuje rolkę założoną odwrotnie, potem pokrywa w górę |
| 0:27 | Sprawdź sterownik w komputerze. Z taśmą barwiącą druk ma być termotransferowy. | podkład na wierzchu (czerwony podpis); rolka wyjeżdża, obraca się i wraca stroną do druku do głowicy (zielony podpis) |
| 0:32 | Masz etykiety termiczne? Wyjmij taśmę i wybierz druk termiczny. | patyczek na głowicy od środka na zewnątrz, osad znika; tarcza minuty |
| 0:36,5 | Zamknij pokrywę i wydrukuj test. Przytrzymaj przyciski wysuwu i anulowania przez dwie sekundy. | pokrywa w dół; ramki na przyciskach wysuwu i anulowania, dwie sekundy, wychodzi wydruk testowy |
| 0:42 | Na etykiecie są napisy? Gotowe. | zielone zalanie z wydrukowanego testu i GOTOWE, za testem zwykłe etykiety z kodem |
| 0:44,5 | Test też jest pusty? Nie działa głowica albo elektronika. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | znów pusta etykieta na czerwonym tle, napis „głowica albo elektronika”, plansza serwisu |

## Fakty

- ZD620d i ZD621d drukują samym ciepłem: potrzebują etykiet termicznych, ułożonych stroną do druku w górę, ku głowicy
- test materiału: szybka i mocna rysa paznokciem; czarny ślad oznacza etykietę termiczną
- ZD620t i ZD621t: nowa rolka taśmy na dolny trzpień, pusta gilza na górny, nawijający; farba dotyka etykiety, nie głowicy
- z taśmą barwiącą w sterowniku musi być druk termotransferowy; etykiety termiczne drukuje się bez taśmy, w trybie termicznym
- głowicę czyści się patyczkiem z alkoholem od środka na zewnątrz, potem minuta przerwy
- raport konfiguracji: przyciski FEED i CANCEL razem przez 2 sekundy
