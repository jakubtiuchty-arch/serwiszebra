# Zebra ZT510 nie ma sieci i pokazuje adres 0.0.0.0

**Zlecenie:** seria „jedna usterka = jeden film” na ZT510 (odpowiednik filmu `zt411-brak-sieci`, z własnym motywem ruchu).
**Dlaczego ta usterka:** same zera na ekranie nie mówią, czy winny jest kabel, sieć czy ustawienie; dioda NETWORK i menu NETWORK pozwalają to rozdzielić bez serwisu.
**Format:** 53 s, 1920×1080, 60 kl./s, kompozycja `zt510-brak-sieci` (`wideo/src/zt510/Siec.tsx`, eksport `Zt510BrakSieci`, zestaw `wideo/src/zt510/Zestaw.tsx`, model `wideo/src/zt510/model.ts`, wersja `'ZT510'`).
**Lektor:** `lektor.mp3` (gotowy). Muzyka: `muzyka.mp3`, `muzyka.json` bez zmian; cisza 12,0–15,5 s = dioda NETWORK nie świeci, mocne wejście 15,5 s = oba końce kabla, 42,5 s = czerwień i znowu zera. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-podglad.sh zt510/Siec <katalog>`, potem `zt231-render.sh <paczka> <katalog gotowych> zt510-brak-sieci zebra-zt510-brak-sieci` (albo całość: `zt-final.sh <katalog> <gotowe> zt510/Siec`); podgląd: `SERWIS=<paczka> FILM=zt510-brak-sieci ./scripts/zt231-arkusz.sh <arkusz.jpg> 30`. Lista filmów serii: `ZT_KAT=zt510 node scripts/zt-seria.mjs` (pisze `src/zt510/Seria.ts`).
**Źródła:** ZT510 User Guide (Zebra): ekran spoczynkowy i menu główne (s. 14–16), podłączenie do sieci i tryb chroniony (s. 31), menu NETWORK (WIRED IP ADDRESS s. 117, WIRED IP PROTOCOL s. 119, RESET NETWORK s. 125–126), diody (s. 181–182), problemy z łącznością (s. 192).

## Pomysł na ruch

Jeden motyw: droga adresu. Adres to biała tabliczka na kablu sieciowym; jedzie od routera do drukarki, a kamera leci razem z nią.

- otwarcie: tabliczka 192.168.0.13 rusza z routera, kamera leci wzdłuż niebieskiego kabla; przed gniazdem drukarki adres staje, bo wtyczka jest luźna; kamera obiega drukarkę i na ekranie są same zera, czerwień i słowo 0.0.0.0,
- na ekranie ramka przechodzi z wersji oprogramowania na wiersz niżej, na adres; potem powrót na drogę, tabliczka próbuje ruszyć i odbija się od przerwy,
- cisza w muzyce: tło szarzeje, dioda NETWORK nie świeci, kamera powoli dochodzi do luźnej wtyczki,
- 15,5 s: widać całą drogę; oba końce kabla próbują wejść, klik w drukarce, przelot wzdłuż kabla, klik w routerze (zapalają się jego diody), niebieski kabel odjeżdża w górę, szary spada na jego miejsce,
- NETWORK na czerwono zalewa kadr; kabel jest wpięty z obu stron, ale tabliczka rusza z routera i cofa się,
- ekrany menu to przystanki przy tym samym kablu: NETWORK, WIRED IP PROTOCOL od ALL do DHCP; na DHCP tabliczka przejeżdża przez kadr, wjeżdża do gniazda drukarki i w miejscu słowa 0.0.0.0, w tym samym kadrze, tylko na zielono, stoi 192.168.0.13,
- stały adres: tabliczka jedzie pod kamerą przez PERMANENT, WIRED IP ADDRESS i RESET NETWORK,
- tryb chroniony: na prawdziwym panelu strzałka w górę wciskana trzy razy nic nie zmienia, słowo OD SIERPNIA 2025 za drukarką, żółty kadr i kłódka z polem hasła,
- 42,5 s: czerwień, znowu 0.0.0.0, scena końcowa.

Umowne, nie są częścią drukarki: tabliczka z adresem, router, kłódka z polem hasła, kable przy ekranach menu. Adres 192.168.0.13 jest przykładem.

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZT510 nie ma sieci, a zamiast adresu pokazuje same zera? | lot z adresem wzdłuż kabla, luźna wtyczka, obieg drukarki, czerwień i 0.0.0.0 |
| 0:05 | Adres widać na ekranie, pod wersją oprogramowania. Same zera znaczą: drukarka nie dostała adresu. | ekran PRINTER READY, ramka: wersja, potem 0.0.0.0; adres odbija się od przerwy przed gniazdem |
| 0:11 | Spójrz na diodę NETWORK. Nie świeci? Drukarka nie widzi kabla. | dioda NETWORK zgaszona, szare tło, przelot do luźnej wtyczki |
| 0:15,5 | Wciśnij kabel z obu stron: w gniazdo z tyłu drukarki i w router. Spróbuj też innego kabla. | cała droga z tyłu, klik w drukarce, przelot, klik w routerze, szary kabel zamiast niebieskiego |
| 0:21 | NETWORK świeci na czerwono? Kabel jest, ale sieć nie działa. | dioda NETWORK na czerwono zalewa kadr, adres cofa się do routera |
| 0:25,5 | W menu NETWORK sprawdź WIRED IP PROTOCOL. Zwykle ma być DHCP. | HOME MENU › NETWORK, WIRED IP PROTOCOL: ALL, GLEANING ONLY, RARP, BOOTP, DHCP; adres rusza |
| 0:30 | Potrzebujesz stałego adresu? Ustaw PERMANENT, wpisz adres i wybierz RESET NETWORK. | zielono, 192.168.0.13 za drukarką; PERMANENT, WIRED IP ADDRESS 192.168.000.013, RESET NETWORK |
| 0:35,5 | Nie możesz nic zmienić? Drukarki kupione od sierpnia 2025 roku mają tryb chroniony. Potrzebne jest hasło. | panel: strzałka w górę bez skutku; OD SIERPNIA 2025; żółty kadr, kłódka, hasło |
| 0:42,5 | Sieć dalej nie działa? Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | czerwono, 0.0.0.0, plansza końcowa |

## Fakty

- ekran spoczynkowy: PRINTER READY, pod nim wersja oprogramowania, a pod nią adres (rys. 3, s. 16),
- NETWORK przy połączeniu kablem: nie świeci = brak łącza, zielony = łącze 100Base-T, żółty = 10Base-T, czerwony = błąd, drukarka nie jest połączona z siecią (s. 182),
- brak adresu po kablu: sprawdzić, czy oba końce kabla są dobrze wpięte, i ustawienie Wired IP Protocol („usually for DHCP”, s. 192),
- WIRED IP PROTOCOL w menu NETWORK, wartości po kolei: ALL, GLEANING ONLY, RARP, BOOTP, DHCP, DHCP & BOOTP, PERMANENT (s. 119); w filmie strzałka ▲ przechodzi je w tej kolejności,
- stały adres: protokół na PERMANENT, potem WIRED IP ADDRESS (na ekranie po trzy cyfry w każdym członie, np. 192.168.000.002, s. 117), na końcu RESET NETWORK (słowo RESET w prawym dolnym rogu ekranu, s. 125–126); przy zmianie sieci ustawia się też maskę i bramę (WIRED SUBNET MASK, WIRED GATEWAY) – w filmie tego nie ma,
- drukarki kupione w regionie EMEA po 1 sierpnia 2025 mają tryb chroniony: ustawień sieci nie zmieni się z panelu bez hasła (s. 31, 192),
- położenie gniazda LAN z tyłu jest w modelu przybliżone, dlatego kadry na nie są z umiarkowanej odległości.

## Tytuł i tagi

`tytul.txt`, `opis-youtube.txt` – przygotowuje koordynator. Napisy: `napisy-pl.srt`.
