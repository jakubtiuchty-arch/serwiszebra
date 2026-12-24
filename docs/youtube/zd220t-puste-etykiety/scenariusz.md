# Zebra ZD220t: wysuwa całkiem puste etykiety

**Zlecenie:** seria „jedna usterka = jeden film” na ZD220d, ZD220t, ZD230d i ZD230t.
**Dlaczego ta usterka:** drukarka pracuje, dioda jest zielona, a na etykiecie nic nie ma. Przyczyna jest zwykle w materiale: etykiety nie są termiczne albo leżą odwrotnie, a w wersji z taśmą barwiącą skończyła się taśma, jest założona odwrotnie albo sterownik ma zły rodzaj druku.
**Format:** 56,5 s, 1920×1080, 60 kl./s, kompozycja `zd220t-puste-etykiety` (`wideo/src/zd220/PusteEtykiety.tsx`, eksport `Zd220tPusteEtykiety`, zestaw `wideo/src/zd220/Zestaw.tsx`, model `wideo/src/zd220/model.ts`, wersja `'ZD220t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `ZT_KAT=zd220 wideo/scripts/zt-final.sh <katalog> <gotowe> zd220/PusteEtykiety`; lista filmów serii: `ZT_KAT=zd220 node scripts/zt-seria.mjs` (pisze `src/zd220/Seria.ts`).
**Źródła:** ZD200 Series User Guide (Zebra), wersja termotransferowa: rozwiązywanie problemów z drukiem („No Print”), test materiału paznokciem, zakładanie etykiet i taśmy barwiącej, metoda druku w sterowniku, czyszczenie głowicy, raport konfiguracji z przycisku FEED.

## Pomysł na ruch

- film prowadzi biała, pusta etykieta, na której w końcu coś się pojawia
- wersja „d”: ciepło głowicy rysuje obraz, etykieta sama ciemnieje; ten sam czarny ślad robi rysa paznokciem
- wersja „t”: farba schodzi z taśmy barwiącej na etykietę; ten sam ślad zostaje na kartce
- rolka i taśma obracają się w kadrze na właściwą stronę, stara strona ma czerwony podpis, dobra zielony
- zielone zalanie z etykiety i GOTOWE pół sekundy po starcie sceny 9

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZD220t wysuwa etykiety, ale są całkiem puste? | z drukarki wychodzą puste etykiety; czerwień zalewa kadr z pustej etykiety, PUSTE ETYKIETY |
| 0:06 | Zacznij od taśmy barwiącej. To z niej farba przechodzi na etykietę. | drukarka bez klapy: taśma barwiąca idzie pod głowicą, farba zostaje na etykiecie |
| 0:10 | Otwórz pokrywę. Taśma się skończyła? Nowa rolka idzie na dół, a pusta gilza na górę. | klapa w górę, koniec taśmy barwiącej; nowa rolka na dolny trzpień, pusta gilza na górny, taśma się nawija |
| 0:15 | Taśma jest, a druku nie ma? Może leżeć odwrotnie. Farba ma dotykać etykiety, a nie głowicy. | sama głowica, taśma i etykieta: farba po stronie głowicy (czerwony podpis), taśma obraca się, na etykiecie zostaje druk |
| 0:21 | Zrób test. Połóż taśmę na kartce i zarysuj ją paznokciem. Ślad zostawia strona z farbą. | taśma na kartce: rysa na taśmie, pod spodem czarny ślad, podpis „strona z farbą” |
| 0:27 | Sprawdź sterownik w komputerze. Z taśmą barwiącą druk ma być termotransferowy. | monitor: rodzaj druku zmienia się na termotransferowy |
| 0:32 | Masz etykiety termiczne? Wyjmij taśmę i wybierz druk termiczny. | etykiety termiczne: taśma barwiąca wyjeżdża z drukarki, na monitorze druk termiczny |
| 0:36 | Zamknij pokrywę i wydrukuj test. Przytrzymaj przycisk ze strzałką i puść po pierwszym mignięciu. | klapa w dół; ramka wokół przycisku ze strzałką, dioda miga raz, puszczenie i wydruk testowy |
| 0:41,5 | Na etykiecie są napisy? Gotowe. | zielone zalanie z zadrukowanej etykiety i GOTOWE |
| 0:44 | Test też jest pusty? Nie działa głowica albo elektronika. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | znów pusta etykieta na czerwonym tle, napis „głowica albo elektronika”, plansza serwisu |

## Fakty

- ZD220d i ZD230d drukują samym ciepłem: potrzebują etykiet termicznych, ułożonych stroną do druku w górę, ku głowicy
- test materiału: szybka i mocna rysa paznokciem; czarny ślad oznacza etykietę termiczną
- ZD220t i ZD230t: nowa rolka taśmy na dolny trzpień, pusta gilza na górny, nawijający; farba dotyka etykiety, nie głowicy
- z taśmą barwiącą w sterowniku musi być druk termotransferowy; etykiety termiczne drukuje się bez taśmy, w trybie termicznym
- głowicę czyści się patyczkiem z alkoholem od środka na zewnątrz, potem minuta przerwy
- raport konfiguracji: przycisk FEED przytrzymany do pierwszego mignięcia i puszczony
