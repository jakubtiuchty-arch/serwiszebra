# Zebra ZT411 nie ma sieci i pokazuje adres IP 0.0.0.0

**Zlecenie:** Jakub, 20.12.2026 – seria „jedna usterka = jeden film” na ZT411 i ZT421 (port filmu `zt231-brak-sieci`).
**Dlaczego ta usterka:** same zera na ekranie nie mówią, czy winny jest kabel, router czy ustawienie; dioda NETWORK pozwala to rozdzielić bez serwisu.
**Format:** 58 s, 1920×1080, 60 kl./s, kompozycja `zt411-brak-sieci` (`wideo/src/zt411/Siec.tsx`, eksport `Zt411BrakSieci`, wspólny zestaw `wideo/src/zt411/Zestaw.tsx`, model `wideo/src/zt411/model.ts` w wersji `'ZT411'`). Ta sama choreografia co ZT421 (`zt421-brak-sieci`); ZT411 jest węższa.
**Lektor:** `lektor.mp3` (gotowy). Muzyka: utwór `siec`, cięcia w `muzyka.json` (utwór gra bez cięć: dołek 12–14 s wypada na wejście w diody, cisza 46,5–50 s na „dalej same zera” i czerwień, krótkie wejście 50–54 s pod adres serwisu), montaż `wideo/scripts/zt-dzwiek.py <katalog utworów> zt411-brak-sieci`.
**Render:** `wideo/scripts/zt-podglad.sh zt411/Siec <katalog>`, potem `zt231-render.sh <paczka> <katalog gotowych> zt411-brak-sieci zebra-zt411-brak-sieci` (albo całość: `zt-final.sh <katalog> <gotowe> zt411/Siec`); podgląd: `SERWIS=<paczka> FILM=zt411-brak-sieci ./scripts/zt231-arkusz.sh <arkusz.jpg> 30`.
**Źródła:** ZT411/ZT421 User Guide (Zebra): diody na panelu, zakładka Printer Info, menu Connection (Networks › Reset Network, Wired IP Protocol), tryb chroniony (Protected Mode) w nowszym oprogramowaniu.

## Pomysł na ruch (jak w ZT231)

Jeden motyw: licznik na bębnach. Pokazuje adres IP tak długo, jak długo drukarka go szuka.

- bębny wirują przez cały kadr i stają po kolei na samych zerach; czerwień zalewa kadr od ostatniego bębna (bębny grają tu rolę wielkiego słowa, jak w ZT231),
- na ekranie zakładka Printer Info; mały licznik wysuwa się obok ekranu, powtarza zera, próbuje ruszyć i wraca,
- ten sam bęben liczy diody od 1 do 5 i staje nad NETWORK; dioda nie świeci, więc przeskakuje na kreskę i znika, zanim kamera odleci,
- jednym lotem wokół drukarki na tył: kabel wysuwa się i wchodzi w drukarkę, potem w router (zapalają się diody routera i NETWORK); niebieski kabel odjeżdża w górę, szary spada na jego miejsce, a bęben nad routerem przeskakuje z portu 1 na port 3,
- czerwona dioda NETWORK zalewa kadr; bębny opadają nad drukarkę, szarpią i nie mogą ruszyć z zer,
- ekrany menu leżą na obwodzie wielkiego bębna i przeskakują jak cyfry (Connection › Networks › Reset Network, Wired IP Protocol › Permanent, klawiatura adresu, znowu Reset Network); obok bębny układają wpisywany adres człon po członie,
- tryb chroniony: dotknięcia nic nie zmieniają, bębny tylko szarpią, kadr robi się żółty, kłódka otwiera się dopiero po haśle,
- zielona dioda: bębny stają na adresie, drukarka drukuje, „gotowe”; potem bębny wracają na zera, czerwień i kamera leci do gniazda sieciowego z tyłu, z którego otwiera się scena końcowa.

Dołożone tylko w tym filmie (w `Siec.tsx`, nie w modelu ani w dodatkach serii): bębny adresu (klasa licznika z serii ZT231), drugi, szary kabel sieciowy z wtyczkami, kłódka z polem hasła, lista Connection z rozwiniętą sekcją Wired (w zestawie serii jej nie ma). Bębny i kłódka to umowne znaki, nie wygląd drukarki. Adres 192.168.0.13 i wartości na liście Wired są przykładem.

## Sceny

| Czas | Lektor |
|---|---|
| 0:00 | Czy twoja Zebra ZT411 nie ma sieci, a zamiast adresu pokazuje same zera? |
| 0:05 | Adres sprawdzisz na ekranie, w zakładce Printer Info. Same zera znaczą: drukarka nie dostała adresu. |
| 0:12 | Spójrz na diodę NETWORK. Nie świeci? Drukarka nie czuje kabla. |
| 0:16 | Wciśnij kabel z obu stron: w gniazdo z tyłu drukarki i w router. Spróbuj też innego kabla i innego portu. |
| 0:23 | NETWORK świeci na czerwono? Kabel jest, ale sieć nie odpowiada. Wybierz Connection, Networks, Reset Network. |
| 0:30 | Potrzebujesz stałego adresu? Ustaw Wired IP Protocol na Permanent, wpisz adres i znowu zrób Reset Network. |
| 0:36 | Nie możesz nic zmienić? Nowsze drukarki mają tryb chroniony. Najpierw trzeba ustawić w nich hasło. |
| 0:42 | NETWORK świeci na zielono i jest adres? Gotowe. |
| 0:46 | Dalej same zera? Karta sieciowa może być uszkodzona. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. |

## Fakty

- NETWORK przy połączeniu kablem: nie świeci = brak połączenia, zielony = jest połączenie, czerwony = błąd,
- gniazdo sieciowe (Ethernet) jest z tyłu drukarki; tył w modelu jest uproszczony (płyta złącz: przełącznik, gniazdo zasilania, Ethernet z dwiema diodami, USB, port szeregowy), więc z bliska pokazujemy tylko te elementy,
- adres widać na ekranie w zakładce Printer Info (wiersz Active IP),
- reset sieci: menu Connection › Networks › Reset Network (z potwierdzeniem),
- stały adres: Wired IP Protocol na Permanent, potem adres (Wired IP Address) i znowu Reset Network,
- nowsze oprogramowanie ma tryb chroniony: zmiany ustawień wymagają najpierw ustawienia hasła.

## Tytuł i tagi

`tytul.txt`. Opis: `opis-youtube.txt`. Napisy: `napisy-pl.srt`.
