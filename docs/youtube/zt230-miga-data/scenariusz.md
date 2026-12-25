# Zebra ZT230: miga trzecia dioda, a nic się nie drukuje

**Zlecenie:** seria „jedna usterka = jeden film” na ZT220 i ZT230.
**Dlaczego ta usterka:** komputer pokazuje, że wydruk poszedł, drukarka miga diodą DATA i nic nie drukuje; zwykle to zły sterownik, tryb testowy albo rozregulowane ustawienia.
**Format:** 58 s, 1920×1080, 60 kl./s, kompozycja `zt230-miga-data` (`wideo/src/zt231/Data200.tsx`, eksport `Zt230MigaData`, zestawy `Zestaw.tsx` i `Zestaw200.tsx`, model `model.ts` + `obudowa200.ts`, wersja `'ZT230'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> Data200`; lista filmów serii: `node scripts/zt-seria.mjs` (pisze `src/zt231/Seria.ts`).
**Źródła:** ZT220/ZT230 User Guide (Zebra): tabela „dioda DATA miga, a drukarka nie drukuje”, tryb diagnostyczny (PAUSE + FEED), ustawienia fabryczne i kalibracja przyciskami.

## Pomysł na ruch

- motyw: strumień znaków; dane stoją w przestrzeni jako rzędy dużych liter, które wychodzą zza komputera i biegną do drukarki
- co się dzieje z danymi, to się dzieje z rzędami: biegną, stają, zamieniają się w znaki zapytania, obracają się w ZPL, wpadają do drukarki
- te same znaki wychodzą z drugiej strony jako wydruk trybu testowego
- skasowane ustawienia też są rzędami znaków i przewracają się na podłogę
- widok w dwóch wierszach (panel i wyłącznik) wjeżdża z prawej i odjeżdża w lewo, tą samą drogą co dane
- rozkaz jest prawdziwy: opisuje etykietę, która na końcu wychodzi, od ^XA do ^XZ; w ostatniej scenie brakuje w nim jednego znaku
- ciemne tło zamiast koloru stanu, bo migająca DATA nie jest ani błędem, ani gotowością

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy w twojej drukarce Zebra ZT230 miga dioda DATA, a nic się nie drukuje? | wielkie ZT230 za drukarką; z komputera po prawej biegną w lewo trzy rzędy znaków i znikają za drukarką; od migającej diody DATA kadr ciemnieje, z drukarki nic nie wychodzi |
| 0:05,5 | Miga dioda danych. Komputer coś wysyła, ale drukarka tego nie rozumie. | DATA miga z bliska; kamera jedzie wzdłuż rzędów do komputera i z powrotem, rzędy stają i znak po znaku zamieniają się w znaki zapytania |
| 0:10 | Sprawdź sterownik. Ma być do modelu ZT230, w wersji ZPL. | okno sterownika, w tytule obrysowane ZT230 i ZPL; znaki zapytania obracają się w rozkazy ZPL |
| 0:15 | Zamiast etykiety wychodzą rzędy liter i cyfr? To tryb testowy. Wyłącz drukarkę i włącz ją jeszcze raz. | rzędy wpadają do drukarki, a wychodzą z niej rzędy liter i cyfr na etykiecie; kadr dzieli się na dwa wiersze: panel i wyłącznik, wyłącz i włącz, na ekranie wraca logo Zebry |
| 0:21,5 | Ten tryb włącza się, gdy przytrzymasz razem PAUSE i FEED. | przyciski PAUSE i FEED trzymane razem, tak włącza się tryb testowy |
| 0:25,5 | Dalej nic? Przywróć ustawienia fabryczne. Wyłącz drukarkę, przytrzymaj FEED i PAUSE i włącz ją. Puść, kiedy zgaśnie pierwsza dioda. | ten sam rozkaz znowu stoi przed drukarką, kadr ciemnieje od DATA, USTAWIENIA FABRYCZNE; dwa wiersze: wyłącz, FEED i PAUSE trzymane, włącz, gaśnie STATUS, puść przyciski |
| 0:34 | To kasuje twoje ustawienia, więc skalibruj etykiety od nowa. Przytrzymaj PAUSE i CANCEL przez dwie sekundy. | ustawienia wypisane rzędami znaków przewracają się na podłogę; PAUSE i CANCEL dwie sekundy, potem miga PAUSE i na ekranie pojawia się prośba o wyjęcie taśmy i założenie podkładu |
| 0:41 | Wyślij etykietę jeszcze raz. Wyszła? Gotowe. | zielone zalanie kwadratami jak na odświeżanym ekranie; cały rozkaz wpada do drukarki, na końcu samo ^XZ, wychodzi etykieta, wielkie GOTOWE |
| 0:44,5 | Dalej tylko miga? Błąd jest w projekcie etykiety albo w elektronice drukarki. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | rozkaz znowu stoi i kadr ciemnieje: na końcu ostatniego rzędu po ^X brakuje znaku, zaznacza go czerwona ramka; potem układ na boku drukarki, plansza serwisu |

## Fakty

- DATA miga, gdy drukarka odbiera albo przetwarza dane
- sterownik ma być do właściwego modelu i w wersji ZPL
- PAUSE i FEED przytrzymane razem w gotowości włączają tryb diagnostyczny: drukarka zamiast etykiet drukuje odebrane znaki i ich kody szesnastkowe; wyjście przez wyłączenie i włączenie
- FEED i PAUSE trzymane przy włączaniu, aż zgaśnie pierwsza dioda, przywracają ustawienia fabryczne; potem trzeba skalibrować etykiety
- PAUSE i CANCEL przez dwie sekundy uruchamiają kalibrację
- rozkaz etykiety ZPL zaczyna się od ^XA i kończy na ^XZ; bez ^XZ drukarka czeka na resztę danych
