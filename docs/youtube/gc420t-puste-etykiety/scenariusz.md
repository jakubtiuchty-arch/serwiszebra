# Zebra GC420t: wysuwa całkiem puste etykiety

**Zlecenie:** seria „jedna usterka = jeden film” na GK420d, GK420t, GC420d i GC420t.
**Dlaczego ta usterka:** drukarka pracuje, dioda jest zielona, a na etykiecie nic nie ma. Przyczyna jest zwykle w materiale: etykiety nie są termiczne albo leżą odwrotnie, a w wersji z taśmą barwiącą skończyła się taśma, jest założona odwrotnie albo sterownik ma zły rodzaj druku.
**Format:** 57,5 s, 1920×1080, 60 kl./s, kompozycja `gc420t-puste-etykiety` (`wideo/src/gk420/PusteEtykiety.tsx`, eksport `Gc420tPusteEtykiety`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'GC420t'`).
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
| 0:00 | Czy twoja Zebra GC420t wysuwa etykiety, ale są całkiem puste? | z drukarki wychodzą puste etykiety; czerwień zalewa kadr z pustej etykiety, PUSTE ETYKIETY |
| 0:05 | Zacznij od taśmy barwiącej. To z niej farba przechodzi na etykietę. | drukarka bez klapy: taśma barwiąca idzie pod głowicą, farba zostaje na etykiecie |
| 0:09,5 | Otwórz pokrywę. Taśma się skończyła? Nowa rolka idzie na górę, a pusta gilza na dół. | klapa w górę, koniec taśmy barwiącej; nowa rolka na górny trzpień, pusta gilza na dolny (odwrotnie niż w GK420t), taśma się nawija |
| 0:15 | Taśma jest, a druku nie ma? Może leżeć odwrotnie. Farba ma dotykać etykiety, a nie głowicy. | sama głowica, taśma i etykieta: farba po stronie głowicy (czerwony podpis), taśma obraca się, na etykiecie zostaje druk |
| 0:21 | Zrób test. Połóż taśmę na kartce i zarysuj ją paznokciem. Ślad zostawia strona z farbą. | taśma na kartce: rysa na taśmie, pod spodem czarny ślad, podpis „strona z farbą” |
| 0:27 | Sprawdź sterownik w komputerze. Z taśmą barwiącą druk ma być termotransferowy. | monitor: rodzaj druku zmienia się na termotransferowy |
| 0:32 | Masz etykiety termiczne? Wyjmij taśmę i wybierz druk termiczny. | etykiety termiczne: taśma barwiąca wyjeżdża z drukarki, na monitorze druk termiczny |
| 0:36,5 | Zamknij pokrywę i wydrukuj test. Przytrzymaj przycisk wysuwu i puść po pierwszym mignięciu. | klapa w dół; ramka wokół przycisku wysuwu, dioda miga raz, puszczenie i wydruk testowy |
| 0:42,5 | Na etykiecie są napisy? Gotowe. | zielone zalanie z zadrukowanej etykiety i GOTOWE |
| 0:45 | Test też jest pusty? Nie działa głowica albo elektronika. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | znów pusta etykieta na czerwonym tle, napis „głowica albo elektronika”, plansza serwisu |

## Fakty

- GK420d i GC420d drukują samym ciepłem: potrzebują etykiet termicznych, ułożonych stroną do druku w górę, ku głowicy
- test materiału: szybka i mocna rysa paznokciem; czarny ślad oznacza etykietę termiczną
- GK420t: nowa rolka taśmy na dolny trzpień, pusta gilza na górny; GC420t odwrotnie: nowa na górny, gilza na dolny
- farba dotyka etykiety, nie głowicy
- z taśmą barwiącą w sterowniku musi być druk termotransferowy; etykiety termiczne drukuje się bez taśmy, w trybie termicznym
- głowicę czyści się patyczkiem z alkoholem od środka na zewnątrz, potem minuta przerwy
- raport konfiguracji: przycisk FEED przytrzymany do pierwszego mignięcia i puszczony
