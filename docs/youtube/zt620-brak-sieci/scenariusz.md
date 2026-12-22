# Zebra ZT620 nie ma sieci i pokazuje adres 0.0.0.0

**Zlecenie:** seria „jedna usterka = jeden film” na ZT610 i ZT620 (punkt wyjścia: `zt510-brak-sieci`, menu dotykowe jak w `zt411-brak-sieci`).
**Dlaczego ta usterka:** same zera na ekranie nie mówią, czy winny jest kabel, sieć czy ustawienie; dioda NETWORK i menu Connection pozwalają to rozdzielić bez serwisu.
**Format:** 57,5 s, 1920×1080, 60 kl./s, kompozycja `zt620-brak-sieci` (`wideo/src/zt610/Siec.tsx`, eksport `Zt620BrakSieci`, wspólna choreografia dla obu modeli; zestaw `wideo/src/zt610/Zestaw.tsx`, model `wideo/src/zt610/model.ts`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, `muzyka.json` (utwór „kabel”); cisza 12,5–15,5 s = dioda NETWORK nie świeci, mocne wejście 17,0 s = oba końce kabla, 47,0 s = czerwień i znowu zera. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-podglad.sh zt610/Siec <katalog>`, potem `zt231-render.sh <paczka> <katalog gotowych> zt620-brak-sieci zebra-zt620-brak-sieci` (albo całość: `zt-final.sh <katalog> <gotowe> zt610/Siec`). Lista filmów serii: `ZT_KAT=zt610 node scripts/zt-seria.mjs`.
**Źródła:** docs.zebra.com, „ZT610/ZT620 Industrial Printer with Color Touch Display User Guide”: ekran główny, Indicator Lights, połączenie kablem, problemy z łącznością, tryb chroniony; układ menu Connection › Wired z instrukcji ZT411/ZT421 (to samo menu na ekranie dotykowym).

## Pomysł na ruch

Jeden motyw: droga adresu. Adres to biała tabliczka na kablu sieciowym; jedzie od routera do drukarki, a kamera leci razem z nią.

- otwarcie: tabliczka 192.168.0.13 rusza z routera; przed gniazdem drukarki adres staje, bo wtyczka jest luźna; kamera obiega drukarkę, czerwień z ekranu i słowo 0.0.0.0,
- ekran: ramka na zakładce Printer Info, dotknięcie, ramka zjeżdża na wiersz z zerami; potem powrót na drogę, tabliczka próbuje ruszyć i odbija się od przerwy,
- cisza w muzyce: tło szarzeje, dioda NETWORK nie świeci, kamera powoli dochodzi do luźnej wtyczki,
- mocne wejście: widać całą drogę; oba końce próbują wejść, klik w drukarce, przelot wzdłuż kabla, klik w routerze, niebieski kabel odjeżdża w górę, szary spada na jego miejsce i tak już zostaje do końca,
- NETWORK na czerwono zalewa kadr; kabel jest wpięty z obu stron, ale tabliczka rusza z routera i cofa się,
- ekrany menu to bramki na tym samym kablu: tabliczka staje przed ekranem i przejeżdża za nim dopiero po właściwym dotknięciu (Wired IP Protocol, DHCP), potem wjeżdża do gniazda i w miejscu zer, na zielono, stoi 192.168.0.13,
- stały adres: Permanent, klawiatura z adresem; wpisany adres odrywa się od pola na ekranie i siada na kablu, a przepuszcza go Reset Network,
- tryb chroniony: na ekranie drukarki trzy dotknięcia nic nie zmieniają, słowo OD SIERPNIA 2025, żółty kadr i kłódka z polem hasła,
- zakończenie: czerwień, znowu 0.0.0.0, scena końcowa.

Umowne, nie są częścią drukarki: tabliczka z adresem, router, kłódka z polem hasła, kabel przy ekranach menu. Adres 192.168.0.13 jest przykładem.

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00,0 | Czy twoja Zebra ZT620 nie ma sieci, a zamiast adresu pokazuje same zera? | lot z adresem wzdłuż kabla, luźna wtyczka, obieg drukarki, „brak sieci”, czerwień i 0.0.0.0 |
| 0:05,5 | Adres sprawdzisz na ekranie, w zakładce Printer Info. Same zera znaczą: drukarka nie dostała adresu. | ekran główny, dotknięcie zakładki Printer Info, ramka na 0.0.0.0, „brak adresu”; z tyłu adres odbija się od przerwy |
| 0:12,5 | Spójrz na diodę NETWORK. Nie świeci? Drukarka nie widzi kabla. | dioda NETWORK zgaszona, szare tło, przelot do luźnej wtyczki, „drukarka nie widzi kabla” |
| 0:17,0 | Wciśnij kabel z obu stron: w gniazdo z tyłu drukarki i w router. Spróbuj też innego kabla. | cała droga z tyłu, klik w drukarce, przelot, klik w routerze, szary kabel zamiast niebieskiego |
| 0:23,0 | NETWORK świeci na czerwono? Kabel jest, ale sieć nie działa. | dioda NETWORK na czerwono zalewa kadr, „kabel jest”, adres cofa się do routera, „sieć nie działa” |
| 0:27,5 | Wybierz Connection, Wired i sprawdź Wired IP Protocol. Zwykle ma być DHCP. | Connection › Wired › Wired IP Protocol: Permanent zmienione na DHCP; adres przejeżdża przez obie bramki |
| 0:33,5 | Potrzebujesz stałego adresu? Ustaw Permanent i wpisz adres. Na koniec zrób Reset Network. | zielono, 192.168.0.13 za drukarką; Permanent, Wired IP Address na klawiaturze, Connection › Networks › Reset Network |
| 0:39,5 | Nie możesz nic zmienić? Drukarki kupione od sierpnia 2025 roku mają tryb chroniony. Potrzebne jest hasło. | ekran drukarki: trzy dotknięcia bez skutku, „zmiany zablokowane”; OD SIERPNIA 2025; żółty kadr, kłódka, „tryb chroniony”, „potrzebne hasło” |
| 0:47,0 | Sieć dalej nie działa? Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | czerwono, 0.0.0.0, NETWORK czerwona; plansza końcowa z adresem na ekranie |

## Fakty

- adres pokazuje zakładka Printer Info na ekranie głównym; 0.0.0.0 = drukarka nie ma adresu,
- NETWORK przy połączeniu kablem: nie świeci = brak łącza, zielony = 100Base-T, żółty = 10Base-T, czerwony = błąd,
- brak adresu po kablu: sprawdzić oba końce kabla i Wired IP Protocol; zwykle DHCP,
- Wired IP Protocol: All, Gleaning Only, RARP, BOOTP, DHCP, DHCP & BOOTP, Permanent. Film pokazuje przypadek, w którym ktoś zostawił Permanent bez wpisanego adresu (dlatego są zera),
- stały adres: protokół Permanent, potem Wired IP Address; przy innej sieci ustawia się też maskę i bramę (Wired Subnet Mask, Wired Gateway) – w filmie widać je na liście, bez omawiania,
- reset: Menu › Connection › Networks › Reset Network, potwierdza ptaszek,
- drukarki kupione w regionie EMEA po 1 sierpnia 2025 mają tryb chroniony: ustawień sieci nie zmieni się bez hasła,
- położenie złączy z tyłu jest w modelu uproszczone, dlatego kadry na nie są z umiarkowanej odległości.

## Tytuł i tagi

`tytul.txt`, `opis-youtube.txt`. Napisy: `napisy-pl.srt`.
