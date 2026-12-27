# Zebra GK420d: drukarki nie widać w sieci

**Zlecenie:** seria „jedna usterka = jeden film” na GK420d, GK420t, GC420d i GC420t.
**Dlaczego ta usterka:** drukarka stoi podłączona do routera, a komputer jej nie znajduje; winny bywa kabel, brak adresu z routera albo adres, który zmienił się po wyłączeniu.
**Format:** 55,5 s, 1920×1080, 60 kl./s, kompozycja `gk420d-brak-sieci` (`wideo/src/gk420/BrakSieci.tsx`, eksport `Gk420dBrakSieci`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'GK420d'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> gk420/BrakSieci`; lista filmów serii: `ZT_KAT=gk420 node scripts/zt-seria.mjs` (pisze `src/gk420/Seria.ts`).
**Źródła:** instrukcje GK420d, GK420t, GC420d i GC420t (Zebra): Ethernet 10/100 jako opcja (tylko GK420), dwie diody gniazda sieciowego, adres na etykiecie konfiguracji, DHCP i stały adres w Zebra Setup Utilities.

## Pomysł na ruch

- motyw: dwie małe diody gniazda sieciowego i krople danych biegnące z drukarki przez router do komputera
- otwarcie: wtyczka w gnieździe luzuje się, diody gasną, czerwone zalanie i BRAK SIECI
- adres drukarki pokazany na wydrukowanej etykiecie z konfiguracją, potem w prawdziwych oknach kreatora sieci i portu
- adres zmienia się w oczach: 192.168.1.45 na 192.168.1.62 po wyłączeniu i włączeniu
- zielone zalanie i GOTOWE na słowie „gotowe” na końcu sceny 9

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twojej drukarki Zebra GK420d nie widać w sieci? | wielka nazwa modelu, zbliżenie na dwie diody przy gnieździe sieciowym; wtyczka luzuje się, diody gasną, czerwone zalanie i BRAK SIECI |
| 0:04,5 | Gniazdo sieciowe to opcja, nie ma go każda sztuka. Masz je z tyłu? Spójrz na dwie małe diody przy nim. | tył drukarki: gniazdo sieciowe z podpisem „opcja, nie w każdej sztuce”, dwie diody przy gnieździe |
| 0:10,5 | Nie świecą? Drukarka nie czuje kabla. Wciśnij go z obu stron, aż kliknie. | diody zgaszone; wtyczka wciśnięta w drukarkę i w router, diody zapalają się |
| 0:15 | Spróbuj też innego kabla i innego gniazda w routerze. | inny kabel i inne gniazdo w routerze |
| 0:18,5 | Zielona albo żółta dioda świeci? Kabel działa. | dioda zielona, potem żółta; krople płyną przez router do komputera |
| 0:22 | Teraz adres. Przytrzymaj przycisk wysuwu i puść po pierwszym mignięciu. Wyjdzie etykieta z adresem drukarki. | przytrzymany przycisk wysuwu, jedno mignięcie, wychodzi etykieta z konfiguracją i adresem drukarki |
| 0:28,5 | Same zera? Drukarka nie dostała adresu. W programie Zebry ustaw DHCP. | adres 0.0.0.0, żółte zalanie; na monitorze DHCP w kreatorze sieci |
| 0:34 | Adres zmienia się po wyłączeniu? Ustaw stały. Adres, maskę i bramę poda ci administrator sieci. | drukarka wyłączona i włączona, adres zmienia się na inny; w kreatorze stały adres, maska i brama |
| 0:40 | Adres jest? Dodaj pod nim drukarkę w komputerze. Gotowe. | adres wpisany w porcie drukarki na komputerze, zielone zalanie i GOTOWE |
| 0:44 | Sieć dalej nie działa? Karta sieciowa może być uszkodzona. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | czerwone tło: tył drukarki, gniazdo sieciowe, podpis „karta sieciowa”; plansza serwisu |

## Fakty

- gniazdo sieciowe w GK420 to opcja, GC420 go nie ma
- obie diody zgaszone = brak połączenia; zielona = 100 Mb/s, żółta = 10 Mb/s
- jedno mignięcie przy przytrzymaniu przycisku FEED drukuje etykietę konfiguracji z adresem IP
- adres 0.0.0.0 = drukarka nie dostała adresu; DHCP albo stały adres, maska i brama
