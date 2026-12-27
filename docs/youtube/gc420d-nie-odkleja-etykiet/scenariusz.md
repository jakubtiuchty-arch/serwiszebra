# Zebra GC420d: odklejak nie oddziela etykiet od podkładu

**Zlecenie:** seria „jedna usterka = jeden film” na GK420d, GK420t, GC420d i GC420t.
**Dlaczego ta usterka:** podkład nie jest przełożony między drzwiczki odklejaka a drukarkę, w sterowniku nie ma trybu odklejania albo krawędź i czujnik są brudne.
**Format:** 56 s, 1920×1080, 60 kl./s, kompozycja `gc420d-nie-odkleja-etykiet` (`wideo/src/gk420/NieOdklejaEtykiet.tsx`, eksport `Gc420dNieOdklejaEtykiet`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'GC420d'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> gk420/NieOdklejaEtykiet`; lista filmów serii: `ZT_KAT=gk420 node scripts/zt-seria.mjs` (pisze `src/gk420/Seria.ts`).
**Źródła:** instrukcje GK420d, GK420t, GC420d i GC420t (Zebra): instrukcje GK420d, GK420t, GC420d, GC420t: rozdział o opcji odklejaka (podkład nad drukarkę, otwarcie drzwiczek, podkład między drzwiczki a korpus, zamknięcie, przycisk FEED), czyszczenie krawędzi odklejania alkoholem, czujnik etykiety; tryb Label Dispense (Peel-Off) w sterowniku.

## Pomysł na ruch

- kadr filmu jest etykietą na podkładzie: na początku jego róg próbuje się podnieść i wraca, a od założenia podkładu za drzwiczki kolejne sceny odklejają się od rogu
- sceny przewijają się w dół jak taśma etykiet; po GOTOWE podkład znika z obrazu, a w scenie końcowej etykieta znowu zostaje na podkładzie

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra GC420d nie odkleja etykiet od podkładu? | wielka nazwa modelu, etykiety wychodzą razem z podkładem, róg kadru podnosi się i wraca; żółte zalanie i NIE ODKLEJA |
| 0:04,5 | Potrzebny jest do tego odklejak, moduł z przodu drukarki. To opcja, nie ma jej każda sztuka. | moduł odklejaka z przodu drukarki, etykieta odchodzi od podkładu; kadr dzieli się na dwa: z odklejakiem i bez odklejaka |
| 0:10 | Sprawdź sterownik. Sposób odbioru etykiet ma być ustawiony na odklejanie. | prawdziwe okno sterownika z zaznaczonym trybem pracy i ustawieniem Peel-Off |
| 0:14,5 | Naciskaj przycisk wysuwu, aż wyjdzie dziesięć centymetrów etykiet. Zdejmij je z podkładu. | przycisk wysuwu, miarka przy 10 cm etykiet, obie etykiety schodzą z podkładu |
| 0:19,5 | Unieś pusty podkład do góry i otwórz drzwiczki odklejaka. | pusty podkład idzie w górę, drzwiczki odklejaka się otwierają |
| 0:23,5 | Włóż podkład między drzwiczki a drukarkę i zamknij drzwiczki. | podkład wchodzi między drzwiczki a drukarkę i wychodzi dołem, drzwiczki się zamykają |
| 0:27,5 | Raz naciśnij przycisk wysuwu. Etykieta sama odkleja się od podkładu? Gotowe. | jedno naciśnięcie przycisku, etykieta sama odchodzi od podkładu, zielone zalanie i GOTOWE |
| 0:32,5 | Dalej nic? Patyczkiem z alkoholem wyczyść krawędź odklejaka. Czujnik przetrzyj suchym. | drzwiczki otwarte, patyczek z alkoholem zdejmuje klej z krawędzi; drzwiczki zamknięte, suchy patyczek czyści okienko czujnika |
| 0:38 | Zabieraj każdą etykietę od razu. Drukarka czeka na to i dopiero wtedy drukuje następną. | etykiety są zabierane jedna po drugiej, drukarka czeka na zabranie i dopiero potem drukuje następną |
| 0:43,5 | Dalej nie odkleja? Moduł albo jego czujnik wymaga naprawy. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | etykieta zostaje na podkładzie i wychodzi pod drzwiczkami, żółte tło, moduł i czujnik do naprawy, potem plansza końcowa |

## Fakty

- odklejak jest opcją we wszystkich czterech modelach, nie każda drukarka go ma
- w sterowniku musi być włączony tryb odklejania (Peel-Off)
- przed założeniem wysuwa się około 10 cm etykiet i zdejmuje je z podkładu
- podkład przechodzi między drzwiczkami odklejaka a korpusem drukarki
- krawędź odklejania czyści się alkoholem, czujnik suchym patyczkiem
- drukarka czeka na zabranie etykiety i dopiero potem drukuje następną
