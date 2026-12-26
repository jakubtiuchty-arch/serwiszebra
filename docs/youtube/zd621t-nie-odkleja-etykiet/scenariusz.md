# Zebra ZD621t: odklejak nie odkleja etykiet od podkładu

**Zlecenie:** seria „jedna usterka = jeden film” na ZD620d, ZD620t, ZD621d i ZD621t.
**Dlaczego ta usterka:** odklejak działa dopiero po właściwym założeniu podkładu i po zmianie sposobu odbioru etykiet w sterowniku; większość zgłoszeń to błąd zakładania albo klej na krawędzi, a nie awaria modułu.
**Format:** 58 s, 1920×1080, 60 kl./s, kompozycja `zd621t-nie-odkleja-etykiet` (`wideo/src/zd62x/NieOdklejaEtykiet.tsx`, eksport `Zd621tNieOdklejaEtykiet`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'ZD621t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> zd62x/NieOdklejaEtykiet`; lista filmów serii: `ZT_KAT=zd62x node scripts/zt-seria.mjs` (pisze `src/zd62x/Seria.ts`).
**Źródła:** ZD620 User Guide i ZD621 User Guide (Zebra): instrukcje ZD620 i ZD621: używanie odklejaka („Label Dispenser”), czyszczenie odklejaka, najmniejsza długość etykiety przy odklejaniu.

## Pomysł na ruch

- kadr jest etykietą na podkładzie: wokół obrazu biegnie pas podkładu, a sceny są kolejnymi etykietami na tej samej taśmie
- dopóki jest usterka, róg obrazu próbuje się podnieść i wraca, a cała scena odjeżdża razem z podkładem
- żółte zalanie od krawędzi odklejania i NIE ODKLEJA
- droga podkładu z boku: podkład w dół za drzwiczki, etykieta prosto
- od założenia podkładu za drzwiczki obraz schodzi z podkładu, najpierw z zacięciem, potem gładko; po GOTOWE pas podkładu znika z obrazu

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZD621t nie odkleja etykiet od podkładu? | nazwa modelu nad drukarką z odklejakiem; etykiety wychodzą razem z podkładem, róg obrazu podnosi się i wraca; żółte zalanie i NIE ODKLEJA |
| 0:05 | Potrzebny jest do tego odklejak, moduł z przodu drukarki. Podkład zawija się w dół, a etykieta wychodzi sama. | odklejak z przodu drukarki, potem kamera z boku: podkład idzie w dół za drzwiczki, etykieta wychodzi prosto |
| 0:11,5 | Sprawdź sterownik. Sposób odbioru etykiet ma być ustawiony na odklejanie. | monitor z prawdziwym oknem sterownika ZDesigner i pozycją Operation Mode, napis: odklejanie (Peel-Off) |
| 0:16 | Naciskaj przycisk wysuwu, aż wyjdzie dziesięć centymetrów etykiet. | dwa naciśnięcia przycisku wysuwu, przy etykietach rośnie miara 10 cm |
| 0:20 | Unieś je do góry i pociągnij do siebie złoty zatrzask. Drzwiczki się otworzą. | etykiety idą w górę, złoty zatrzask do siebie, drzwiczki się otwierają |
| 0:24,5 | Włóż podkład między drzwiczki a drukarkę, napnij go i zamknij drzwiczki. | podkład wchodzi między drzwiczki a drukarkę, pętla znika przy napinaniu, drzwiczki się zamykają |
| 0:29 | Raz naciśnij przycisk wysuwu. Etykieta sama odkleja się od podkładu? Gotowe. | jedno naciśnięcie, etykieta sama schodzi z podkładu; zielone zalanie, GOTOWE |
| 0:34 | Dalej nic? Otwórz drzwiczki i patyczkiem z alkoholem wyczyść krawędź, wałek i okienko czujnika. | drzwiczki otwarte, patyczek z alkoholem czyści krawędź, wałek i okienko czujnika |
| 0:40,5 | Zabieraj każdą etykietę od razu. Inaczej skleją się i zablokują odklejak. | dwie etykiety zabrane od razu; następne wsuwają się pod siebie, sklejają i blokują odklejak |
| 0:45,5 | Dalej nie odkleja? Moduł albo jego czujnik wymaga naprawy. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | etykieta znowu idzie z podkładem w dół, żółte zalanie, podpisy: moduł i czujnik; plansza serwisu |

## Fakty

- do odklejania służy moduł z przodu drukarki (Label Dispenser), opcja fabryczna albo zestaw do dołożenia
- w sterowniku trzeba ustawić odbiór etykiet z odklejaniem (Peel-Off)
- przed założeniem wysuwa się co najmniej 10 cm etykiet
- etykiety zostają na podkładzie, podkład przechodzi między drzwiczkami a drukarką i musi być napięty przy zamykaniu
- drzwiczki otwiera się, odciągając złoty zatrzask od drukarki
- przycisk wysuwu naciska się raz albo kilka razy, aż pojawi się odklejona etykieta
- krawędź odklejania, wałek i okienko czujnika czyści się alkoholem izopropylowym
- nieodebrane etykiety sklejają się i mogą zablokować odklejak
- najkrótsza etykieta przy odklejaniu to 12,7 mm
