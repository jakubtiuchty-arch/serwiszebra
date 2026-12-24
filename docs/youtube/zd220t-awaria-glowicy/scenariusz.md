# Zebra ZD220t: dioda miga czerwony, czerwony, zielony

**Zlecenie:** seria „jedna usterka = jeden film” na ZD220d, ZD220t, ZD230d i ZD230t.
**Dlaczego ta usterka:** poważny błąd: drukarka nie wznowi pracy sama; trzeba ją wyłączyć, poczekać, aż głowica ostygnie, i włączyć, a gdy te same błyski wracają, oddać do serwisu.
**Format:** 45 s, 1920×1080, 60 kl./s, kompozycja `zd220t-awaria-glowicy` (`wideo/src/zd220/AwariaGlowicy.tsx`, eksport `Zd220tAwariaGlowicy`, zestaw `wideo/src/zd220/Zestaw.tsx`, model `wideo/src/zd220/model.ts`, wersja `'ZD220t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `ZT_KAT=zd220 wideo/scripts/zt-final.sh <katalog> <gotowe> zd220/AwariaGlowicy`; lista filmów serii: `ZT_KAT=zd220 node scripts/zt-seria.mjs` (pisze `src/zd220/Seria.ts`).
**Źródła:** ZD200 Series User Guide (Zebra), wersja termotransferowa: dioda STATUS (czerwony, czerwony, zielony), PRINTHEAD SHUTDOWN, włączanie i wyłączanie przyciskiem POWER, ostrzeżenie o gorącej głowicy.

## Pomysł na ruch

- film prowadzi rytm czerwony, czerwony, zielony: ta sama faza w diodzie, w trzech kropkach u góry i w kręgach koloru rozchodzących się od diody na tło
- kręgi trafiają w słowa lektora: czerwony w „czerwono”, zielony w „zielono”; następny czerwony zalewa kadr i wchodzi AWARIA GŁOWICY
- rytm bije także przy panelu, aż do wyłączenia: ostatni czerwony błysk powoli gaśnie razem z diodą
- scena stygnięcia bez rytmu i prawie w ciszy: żar linii grzejnej gaśnie, a tło stygnie razem z nim
- w scenie 9 ten sam wzór wraca na słowach „te same błyski”, a ostatni czerwony zostaje na tle: potrzebny serwis

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy dioda w twojej drukarce Zebra ZD220t miga dwa razy na czerwono i raz na zielono? | dioda z bliska i trzy kropki w tym samym rytmie; odjazd, z diody rozchodzą się kręgi: czerwony, czerwony, zielony |
| 0:06,5 | To poważny błąd. Głowica jest mocno przegrzana albo zepsuła się głowica lub silnik. | czerwone zalanie, AWARIA GŁOWICY; klapa w górę, żar linii grzejnej przebija przez taśmę barwiącą, „mocno przegrzana”; koło zębate wałka szarpie i staje, „napęd wałka” |
| 0:12 | Drukarka sama już nie ruszy. Trzeba ją wyłączyć. | zamknięta drukarka, kręgi w rytmie diody; „sama nie wznowi pracy”, „wyłącz drukarkę” |
| 0:15 | Przytrzymaj przycisk zasilania przez pięć sekund. Poczekaj, aż dioda zgaśnie. | panel: ramka przytrzymania, liczby od 1 do 5; ostatni czerwony błysk gaśnie, „poczekaj, aż dioda zgaśnie” |
| 0:19,5 | Daj drukarce ostygnąć i nie dotykaj głowicy. | żar gaśnie, tło stygnie; „poczekaj, aż ostygnie”, znak zakazu na głowicy, „nie dotykaj głowicy” |
| 0:22,5 | Teraz włącz drukarkę krótkim naciśnięciem. | klapa w dół, panel, krótkie naciśnięcie, dioda żółta, potem zielona |
| 0:25,5 | Dioda świeci na zielono? Wydrukuj jedną etykietę na próbę. | zielone zalanie, GOTOWE; wylot, wychodzi jedna etykieta, „jedna etykieta na próbę” |
| 0:29 | Duże zadania dziel na mniejsze i nie stawiaj drukarki w słońcu. | pasek 12 etykiet dzieli się na trzy grupy, drukarka drukuje je z przerwami; żółte tło i przekreślone słońce |
| 0:33 | Te same błyski wracają? Tego nie naprawisz sam. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | rytm wraca w kropkach i kręgach, „te same błyski”; czerwone zalanie, „potrzebny serwis”; plansza serwisu |

## Fakty

- czerwony, czerwony, zielony: awaria głowicy albo silnika; głowica osiągnęła krytyczną temperaturę lub zawiodło zasilanie
- wyłączyć przyciskiem zasilania (około 5 s), poczekać na pełne wyłączenie, włączyć; gdy błąd wraca, serwis
- głowica może być gorąca i poparzyć: pozwolić jej ostygnąć, nie dotykać
- przegrzewaniu sprzyjają duże zadania i ustawienie w słońcu
- przycisk zasilania: krótko włącza, przytrzymany 4–9 s wyłącza; podczas startu dioda świeci na żółto, potem stale na zielono
