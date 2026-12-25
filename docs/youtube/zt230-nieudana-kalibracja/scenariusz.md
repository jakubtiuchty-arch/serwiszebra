# Zebra ZT230: kalibracja się nie udaje, drukarka gubi etykiety

**Zlecenie:** seria „jedna usterka = jeden film” na ZT220 i ZT230.
**Dlaczego ta usterka:** kalibracja przeszła, a drukarka dalej nie trafia w odstępy i zgłasza brak etykiet; przyczyną zwykle jest kurz, źle założony pas albo zły rodzaj etykiet w ustawieniach.
**Format:** 1:05 s, 1920×1080, 60 kl./s, kompozycja `zt230-nieudana-kalibracja` (`wideo/src/zt231/Kalibracja200.tsx`, eksport `Zt230NieudanaKalibracja`, zestawy `Zestaw.tsx` i `Zestaw200.tsx`, model `model.ts` + `obudowa200.ts`, wersja `'ZT230'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> Kalibracja200`; lista filmów serii: `node scripts/zt-seria.mjs` (pisze `src/zt231/Seria.ts`).
**Źródła:** ZT220/ZT230 User Guide (Zebra): ręczna kalibracja (PAUSE i CANCEL przez dwie sekundy, sam podkład, potem etykieta), czyszczenie czujników sprężonym powietrzem, zakładanie etykiet i prowadnica, odstępy 2–4 mm, Media Type, tabela diod i komunikatów (Media Out).

## Pomysł na ruch

- motyw: odmierzanie odstępów; cyrkiel o dwóch nóżkach kroczy po pasie etykiet i szuka przerwy
- krok trafiony w przerwę zostawia zieloną kreskę, krok w środek etykiety czerwoną; po dobrej kalibracji każdy krok trafia
- ten sam cyrkiel robi trzy kroki przez kadr i odsłania następną scenę
- drugi rodzaj przejścia: dwie kreski wymiaru rozchodzą się z jednego punktu, a między nimi otwiera się nowy obraz; tak samo rozchodzi się kolor z diody
- odległość do ścianki, do prowadnicy i szerokość przerwy mierzy wymiar z dwiema kreskami; czerwony, dopóki jest luz, zielony po dosunięciu
- dwie sekundy trzymania przycisków to dwa równe kroki cyrkla

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZT230 po kalibracji dalej gubi etykiety i świeci na czerwono? | ZT230 za drukarką, cyrkiel mierzy kolejne etykiety; od „gubi” trafia obok i zostawia czerwone kreski; STATUS i SUPPLIES na czerwono, MEDIA OUT / LOAD MEDIA, czerwone zalanie ze STATUS |
| 0:05,5 | Kalibracja uczy drukarkę, gdzie kończy się etykieta. Czujnik musi widzieć i podkład, i etykietę. | KALIBRACJA odsłonięta krokami cyrkla; pas z boku, „koniec etykiety”; czujnik z bliska: „podkład w czujniku”, „etykieta w czujniku” |
| 0:11,5 | Najpierw wyczyść czujniki. Otwórz pokrywę, podnieś głowicę i wydmuchaj kurz sprężonym powietrzem. | kurz w czujniku, pokrywa i głowica w górę, sprężone powietrze wydmuchuje kurz |
| 0:17,5 | Etykiety mają leżeć w szczelinie czujnika, przy samej ściance. Dosuń do nich prowadnicę. | etykiety wjeżdżają w szczelinę czujnika, wymiar do ścianki kurczy się do zera, prowadnica dojeżdża do brzegu |
| 0:22,5 | Przerwa między etykietami musi mieć od dwóch do czterech milimetrów. | przerwa między etykietami z bliska: 2 mm, potem od 2 do 4 mm |
| 0:26,5 | Sprawdź też rodzaj etykiet w ustawieniach na ekranie. Ma być taki jak na rolce: z przerwami, z czarnym znakiem albo ciągłe. | menu na ekranie: MEDIA TYPE z CONTINUOUS na GAP/NOTCH; trzy pasy: z przerwami, z czarnym znakiem, ciągłe |
| 0:33,5 | Teraz zacznij od nowa. Przytrzymaj PAUSE i CANCEL przez dwie sekundy. | OD NOWA, PAUSE + CANCEL; dwa kroki cyrkla = 2 sekundy, diody mrugają na żółto, na ekranie MEDIA/RIBBON CAL |
| 0:38,5 | Wsuń w czujnik sam podkład, wyjmij taśmę, zamknij głowicę i naciśnij PAUSE. | sam podkład w czujniku, taśma wyjęta, głowica zamknięta, PAUSE |
| 0:43,5 | Potem wsuń etykietę, załóż taśmę, zamknij głowicę i znowu naciśnij PAUSE. | etykieta w czujniku, taśma założona, głowica zamknięta, znowu PAUSE |
| 0:48,5 | Naciśnij FEED. Wychodzi dokładnie jedna etykieta? Gotowe. | zielone zalanie ze STATUS, FEED, wychodzi dokładnie jedna etykieta, krok trafia w przerwę; GOTOWE |
| 0:53 | Dalej się nie udaje? Czujnik może być uszkodzony. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | czerwone tło, kroki znów trafiają obok; czujnik gaśnie, „możliwe uszkodzenie”; plansza serwisu |

## Fakty

- brak etykiet w czujniku: STATUS i SUPPLIES świecą na czerwono; ZT230 pokazuje MEDIA OUT / LOAD MEDIA
- czujniki czyści się sprężonym powietrzem
- etykiety leżą w szczelinie czujnika, przy samej ściance; prowadnica tylko dotyka brzegu
- przerwa między etykietami ma od 2 do 4 mm
- rodzaj etykiet: Media type w sterowniku ZT220; MEDIA TYPE w ustawieniach ZT230 (CONTINUOUS, GAP/NOTCH, MARK)
- ręczna kalibracja: PAUSE i CANCEL przez dwie sekundy; najpierw sam podkład bez taśmy, potem etykieta z taśmą, po każdym kroku PAUSE
- kontrola: jedno naciśnięcie FEED wysuwa dokładnie jedną etykietę
