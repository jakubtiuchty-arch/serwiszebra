# Zebra ZT231 nie ma sieci i pokazuje adres IP 0.0.0.0

**Zlecenie:** seria filmów o usterkach ZT231, jedna usterka = jeden film.
**Dlaczego ta usterka:** same zera na ekranie nie mówią, czy winny jest kabel, router czy ustawienie; dioda NETWORK pozwala to rozdzielić bez serwisu.
**Format:** 57 s, 1920×1080, 60 kl./s, kompozycja `zt231-brak-sieci` (`wideo/src/zt231/Siec.tsx`, `Zt231BrakSieci`; model wspólny `model.ts` w wersji `'ZT231'`).
**Lektor:** `lektor.mp3`, 1,25×, −14 LUFS. Muzyka: utwór „siec”, cięcia w `muzyka.json`, montaż w `wideo/scripts/zt-dzwiek.py`.
**Render:** `wideo/scripts/zt231-render.sh`; podgląd: `wideo/scripts/zt-podglad.sh Siec <katalog>`, potem `zt231-arkusz.sh` i `zt-kadry.mjs`.
**Źródła:** [ZT231 User Guide](https://docs.zebra.com/us/en/printers/industrial/zt231-industrial-printer-user-guide.html) (Zebra): diody, zakładka Printer Info, menu Connection.

## Pomysł na ruch

Jeden motyw: licznik na bębnach. Pokazuje adres IP tak długo, jak długo drukarka go szuka.

- bębny wirują przez cały kadr i stają po kolei na samych zerach, kadr zalewa czerwień,
- mały licznik wysuwa się obok ekranu i powtarza zera; próbuje ruszyć i wraca,
- ten sam bęben liczy diody od 1 do 5 i staje nad NETWORK; gdy dioda nie świeci, przeskakuje na kreskę,
- jednym lotem na tył: kabel wchodzi w drukarkę, potem w router; drugi, szary kabel zastępuje niebieski, a bęben nad routerem pokazuje numer portu,
- czerwona dioda zalewa kadr; bębny nad drukarką szarpią i nie mogą ruszyć z zer,
- ekrany menu leżą na obwodzie wielkiego bębna i przeskakują jak cyfry; obok bębny układają wpisywany adres człon po członie,
- tryb chroniony: dotknięcia nic nie zmieniają, kadr robi się żółty, kłódka otwiera się dopiero po haśle,
- zielona dioda: bębny stają na adresie, drukarka drukuje; potem wracają zera i kamera leci do gniazda sieciowego.

Nowe w filmie (w `Siec.tsx`, nie w modelu): bębny adresu, drugi (szary) kabel sieciowy, kłódka z polem hasła. Bębny i kłódka to umowne znaki, nie wygląd drukarki. Adres 192.168.0.13 jest przykładem.

## Sceny

| Czas | Lektor |
|---|---|
| 0:00 | Czy twoja Zebra ZT231 nie ma sieci, a zamiast adresu pokazuje same zera? |
| 0:05 | Adres sprawdzisz na ekranie, w zakładce Printer Info. Same zera znaczą: drukarka nie dostała adresu. |
| 0:12 | Spójrz na diodę NETWORK. Nie świeci? Drukarka nie czuje kabla. |
| 0:16 | Wciśnij kabel z obu stron: w gniazdo z tyłu drukarki i w router. Spróbuj też innego kabla i innego portu. |
| 0:23 | NETWORK świeci na czerwono? Kabel jest, ale sieć nie odpowiada. Wybierz Connection, Networks, Reset Network. |
| 0:30 | Potrzebujesz stałego adresu? Ustaw Wired IP Protocol na Permanent, wpisz adres i znowu zrób Reset Network. |
| 0:36 | Nie możesz nic zmienić? Nowsze drukarki mają tryb chroniony. Najpierw trzeba ustawić w nich hasło. |
| 0:41 | NETWORK świeci na zielono i jest adres? Gotowe. |
| 0:45 | Dalej same zera? Karta sieciowa może być uszkodzona. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. |

## Fakty (ZT231 User Guide)

- NETWORK przy połączeniu kablem: nie świeci = brak połączenia, zielony = jest połączenie, czerwony = błąd,
- gniazdo sieciowe jest z tyłu drukarki,
- adres widać na ekranie w zakładce Printer Info,
- reset sieci: Menu › Connection › Networks › Reset Network,
- stały adres: Wired IP Protocol na Permanent, potem adres i znowu Reset Network.

## Tytuł

Zebra ZT231 nie ma sieci i pokazuje adres IP 0.0.0.0

Opis: `opis-youtube.txt`. Napisy: `napisy-pl.srt`.

**Tagi:** zebra zt231 brak sieci, zebra zt231 adres ip, zebra zt231 0.0.0.0, zebra zt231 network, zt231 reset network, zt231 stały adres ip, zebra zt231 dioda network, zebra zt231 protected mode, drukarka zebra nie łączy się z siecią

**YouTube:** opublikowany 20.12.2026: https://youtu.be/GS_LtKlWaas, miniatura: `miniatura.jpg` (zbliżenie kabla sieciowego wysuniętego z gniazda Ethernet).
