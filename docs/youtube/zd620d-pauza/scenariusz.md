# Zebra ZD620d: pauza, druga dioda świeci na żółto

**Zlecenie:** seria „jedna usterka = jeden film” na ZD620d, ZD620t, ZD621d i ZD621t.
**Dlaczego ta usterka:** drukarka stoi bez komunikatu o błędzie i wygląda na zepsutą; stare wydruki czekają w środku i po naciśnięciu pauzy wyjdą wszystkie, jeśli ich wcześniej nie skasować.
**Format:** 52,5 s, 1920×1080, 60 kl./s, kompozycja `zd620d-pauza` (`wideo/src/zd62x/Pauza.tsx`, eksport `Zd620dPauza`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'ZD620d'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> zd62x/Pauza`; lista filmów serii: `ZT_KAT=zd62x node scripts/zt-seria.mjs` (pisze `src/zd62x/Seria.ts`).
**Źródła:** ZD620 User Guide i ZD621 User Guide (Zebra): dioda PAUSE, przycisk pauzy, przycisk anulowania działający tylko w czasie pauzy, stan Head Open z żółtą diodą obok czerwonej, przycisk wysuwu.

## Pomysł na ruch

- motywem są dwie pionowe kreski znaku pauzy: zjeżdżają się i staje wszystko naraz, rozjeżdżają się i ruch rusza dalej
- kreski wyrastają z ikony pauzy w rzędzie diod, są oknami na zbliżenia przycisków i ramą napisu PAUZA
- wydruki czekające w drukarce to kolejka kart na przodzie obudowy; przy kasowaniu kreski zgniatają całą kolejkę albo znika tylko najniższa karta
- te same kreski dociskają oba przednie rogi pokrywy, aż klikną zatrzaski
- na końcu kreski zderzają się same, bez naciśnięcia przycisku, i to jest znak usterki

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZD620d nie drukuje, a druga dioda świeci na żółto? | nazwa modelu nad drukującą drukarką; dwie żółte kreski zderzają się i wszystko staje; rząd diod w zbliżeniu, druga świeci na żółto, żółte zalanie wyrasta z niej jako dwie kreski |
| 0:05,5 | Drukarka jest zatrzymana. Wydruki czekają w środku, ale nic nie wychodzi. | PAUZA między kreskami; kolejka wydruków na przodzie drukarki zatrzymuje się; zbliżenie szczeliny, nic nie wychodzi |
| 0:10 | Naciśnij przycisk pauzy. Dioda gaśnie i drukarka rusza dalej. | dwa okna: druga dioda i przycisk pauzy; naciśnięcie, dioda gaśnie, zapala się zielona, etykiety ruszają |
| 0:14,5 | Obok świeci też czerwona? Wtedy otwarta jest pokrywa. Dociśnij oba przednie rogi, aż klikną zatrzaski. | rząd diod: czerwona obok żółtej; czerwone zalanie, POKRYWA OTWARTA; dwie kreski dociskają przednie rogi, zatrzaski klikają |
| 0:21 | Nie chcesz starych wydruków? W czasie pauzy przytrzymaj przycisk anulowania przez dwie sekundy. Skasujesz wszystkie. | kolejka starych wydruków, żółta pauza, przycisk anulowania przytrzymany dwie sekundy, kreski zgniatają wszystkie karty |
| 0:27,5 | Krótkie naciśnięcie kasuje tylko następny wydruk. | krótkie naciśnięcie przekreśla tylko najniższą kartę, reszta zsuwa się o jedno miejsce |
| 0:31 | Teraz naciśnij pauzę, a potem przycisk wysuwu. Powinna wyjść jedna pusta etykieta. | dwa okna: przycisk pauzy, potem wysuwu; ze szczeliny wychodzi jedna pusta etykieta |
| 0:36,5 | Świeci sama zielona dioda? Drukuj dalej. | zielone zalanie, GOTOWE; okno z rzędem diod, świeci sama zielona; druk idzie dalej |
| 0:39,5 | Pauza włącza się bez powodu? Panel albo elektronika mogą być uszkodzone. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | kreski zderzają się same i druk staje; podpisy panel i elektronika; plansza serwisu |

## Fakty

- PAUSE świeci na żółto = drukarka zatrzymana, wydruki zostają w kolejce
- naciśnięcie przycisku pauzy wznawia wydruki z kolejki; drukarka zatrzymuje się po skończeniu zaczętej etykiety
- otwarta pokrywa: STATUS czerwony i PAUSE żółty; zamyka się ją, dociskając oba przednie rogi, aż klikną zatrzaski
- przycisk anulowania działa tylko w czasie pauzy: krótkie naciśnięcie kasuje następny wydruk, przytrzymany dwie sekundy kasuje wszystkie
- przycisk wysuwu przesuwa jedną pustą etykietę
- gotowa drukarka: świeci tylko zielona dioda STATUS
