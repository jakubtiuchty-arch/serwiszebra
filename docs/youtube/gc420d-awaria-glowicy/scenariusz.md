# Zebra GC420d: dioda miga czerwony, czerwony, zielony

**Zlecenie:** seria „jedna usterka = jeden film” na GK420d, GK420t, GC420d i GC420t.
**Dlaczego ta usterka:** poważny błąd głowicy albo silnika: drukarka nie wznowi pracy sama; warto ją raz wyłączyć, ostudzić i sprawdzić wałek, a gdy te same błyski wracają, oddać do serwisu.
**Format:** 48,5 s, 1920×1080, 60 kl./s, kompozycja `gc420d-awaria-glowicy` (`wideo/src/gk420/AwariaGlowicy.tsx`, eksport `Gc420dAwariaGlowicy`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'GC420d'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> gk420/AwariaGlowicy`; lista filmów serii: `ZT_KAT=gk420 node scripts/zt-seria.mjs` (pisze `src/gk420/Seria.ts`).
**Źródła:** instrukcje GK420d, GK420t, GC420d i GC420t (Zebra): tabela diody stanu (czerwony, czerwony, zielony: krytyczna awaria głowicy albo silnika), włącznik z tyłu, ostrzeżenie o gorącej głowicy.

## Pomysł na ruch

- film prowadzi rytm czerwony, czerwony, zielony: ta sama faza w diodzie, w trzech kropkach u góry i w kręgach koloru rozchodzących się od diody na tło
- kręgi trafiają w słowa lektora: czerwony w „czerwono”, zielony w „zielono”; następny czerwony zalewa kadr i wchodzi POWAŻNY BŁĄD
- rytm bije także podczas lotu na tył drukarki i gaśnie dokładnie z włącznikiem: kropki robią się szare
- stygnięcie bez rytmu i prawie w ciszy: zegar obiega tarczę, a tło stygnie razem z drukarką
- w scenie 9 ten sam wzór wraca na słowach „te same błyski”, a ostatni czerwony zostaje na tle: potrzebny serwis

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy dioda w twojej drukarce Zebra GC420d miga dwa razy na czerwono i raz na zielono? | dioda z bliska i trzy kropki w tym samym rytmie; odjazd, z diody rozchodzą się kręgi: czerwony, czerwony, zielony |
| 0:06 | To poważny błąd. Zepsuła się głowica albo silnik, który przesuwa etykiety. | czerwone zalanie, POWAŻNY BŁĄD; klapa w górę, „głowica”; koło zębate wałka szarpie i staje, „głowica albo silnik”, „napęd wałka” |
| 0:11 | Drukarka sama już nie ruszy. Wyłącz ją przełącznikiem z tyłu. | rytm bije dalej, „sama nie ruszy”; kamera okrąża drukarkę, włącznik z tyłu, „przełącznik z tyłu”, kropki gasną |
| 0:15 | Wyjmij kabel zasilania i daj jej kilka minut, żeby ostygła. | wtyczka zasilania wychodzi z gniazda; potem ciepłe tło, tarcza zegara, „poczekaj kilka minut”, wszystko stygnie |
| 0:19 | Otwórz pokrywę, ale nie dotykaj głowicy. Zobacz, czy etykiety nie owinęły się wokół wałka. | klapa w górę, znak zakazu na głowicy; na wałek nawija się etykieta, „etykieta owinięta na wałku” |
| 0:25 | Zamknij pokrywę, podłącz kabel i włącz drukarkę. | klapa w dół widziana od tyłu, wtyczka do gniazda, włącznik |
| 0:28,5 | Dioda świeci na zielono? Wydrukuj jedną etykietę na próbę. | dioda z żółtej na zieloną, zielone zalanie, GOTOWE; wychodzi jedna etykieta, „jedna etykieta na próbę” |
| 0:32,5 | Duże zadania dziel na mniejsze i nie stawiaj drukarki w słońcu. | pasek 12 etykiet dzieli się na trzy grupy, drukarka drukuje je z przerwami; żółte tło i przekreślone słońce |
| 0:36,5 | Te same błyski wracają? Tego nie naprawisz sam. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | rytm wraca w kropkach i kręgach, „te same błyski”; czerwone zalanie, „potrzebny serwis”; plansza serwisu |

## Fakty

- czerwony, czerwony, zielony: krytyczna awaria głowicy albo silnika, naprawia serwis
- włącznik jest z tyłu drukarki; po włączeniu dioda świeci około 10 s na żółto, potem na zielono (w filmie skrócone)
- głowica może być gorąca i poparzyć: nie dotykać
- etykieta owinięta wokół wałka blokuje napęd
- przegrzewaniu sprzyjają duże zadania i ustawienie w słońcu
