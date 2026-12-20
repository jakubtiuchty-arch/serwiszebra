# Zebry ZT111 nie widać w sieci? Reset sieci i wydruk adresu IP

**Zlecenie:** seria filmów o usterkach ZT111, jedna usterka = jeden film.
**Dlaczego ta usterka:** ZT111 nie ma ekranu, więc adresu nie widać; trzeba wiedzieć, co mówi dioda NETWORK i jak wydrukować adres.
**Format:** 55 s, 1920×1080, 60 kl./s, kompozycja `zt111-brak-sieci` (`wideo/src/zt231/Siec.tsx`, `Zt111BrakSieci`; model wspólny `model.ts` w wersji `'ZT111'`).
**Lektor:** `lektor.mp3`, 1,25×, −14 LUFS. Muzyka: utwór „siec”, cięcia w `muzyka.json`, montaż w `wideo/scripts/zt-dzwiek.py`.
**Render:** `wideo/scripts/zt231-render.sh`; podgląd: `wideo/scripts/zt-podglad.sh Siec <katalog>`, potem `zt231-arkusz.sh` i `zt-kadry.mjs`.
**Źródła:** ZT111 User Guide (Zebra): diody, złącza z tyłu, reset sieci i wydruk konfiguracji przyciskami.

## Pomysł na ruch

Jeden motyw: licznik na bębnach. Pokazuje adres IP tak długo, jak długo drukarka go szuka.

- bębny wirują przez cały kadr i stają na kreskach, bo adresu nie ma; wielkie „BRAK SIECI”,
- ten sam bęben liczy diody od 1 do 5 i staje nad NETWORK; gdy dioda nie świeci, przeskakuje na kreskę,
- jednym lotem na tył: kabel wchodzi w drukarkę, potem w router; drugi, szary kabel zastępuje niebieski, a bęben nad routerem pokazuje numer portu,
- czerwona dioda zalewa kadr; bębny szarpią, a przy resecie przewijają się z zer na kreski,
- reset przyciskami w podzielonym kadrze, bęben liczy kroki,
- FEED i CANCEL: bęben odlicza dwie sekundy, potem wychodzą dwie etykiety, na drugiej „IP ADDRESS 0.0.0.0”,
- te same zera stają na bębnach; żółty kadr i kłódka, która otwiera się dopiero po haśle,
- zielona dioda: bębny stają na adresie, drukarka drukuje; potem wracają zera i kamera leci do gniazda sieciowego.

Nowe w filmie (w `Siec.tsx`, nie w modelu): bębny adresu, drugi (szary) kabel sieciowy, kłódka z polem hasła, wydruk z adresem. Bębny i kłódka to umowne znaki, nie wygląd drukarki. Adres 192.168.0.13 jest przykładem.

## Sceny

| Czas | Lektor |
|---|---|
| 0:00 | Czy twojej drukarki Zebra ZT111 nie widać w sieci? |
| 0:03 | Spójrz na ostatnią diodę, NETWORK. Nie świeci? Drukarka nie czuje kabla. |
| 0:09 | Wciśnij kabel z obu stron: w gniazdo z tyłu drukarki i w router. Spróbuj też innego kabla i innego portu. |
| 0:15 | NETWORK świeci na czerwono? Kabel jest, ale sieć nie odpowiada. Zresetuj ustawienia sieci. |
| 0:21 | Wyłącz drukarkę, przytrzymaj CANCEL i PAUSE i włącz ją. |
| 0:26 | Teraz sprawdź adres. Przytrzymaj FEED i CANCEL przez dwie sekundy. Na drugiej etykiecie zobaczysz adres IP. |
| 0:33 | Same zera? Router nie dał adresu. Nowsze drukarki mają też tryb chroniony i najpierw trzeba ustawić w nich hasło. |
| 0:39 | NETWORK świeci na zielono i jest adres? Gotowe. |
| 0:43 | Dalej nic? Karta sieciowa może być uszkodzona. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. |

## Fakty (ZT111 User Guide)

- NETWORK przy połączeniu kablem: nie świeci = brak połączenia, zielony = jest połączenie, czerwony = błąd,
- gniazdo sieciowe jest z tyłu drukarki,
- reset ustawień sieci: włączenie drukarki z przytrzymanymi CANCEL i PAUSE,
- wydruk konfiguracji: FEED i CANCEL przez 2 s; adres IP jest na drugiej etykiecie.

Etykiety z konfiguracją są uproszczone: pierwsza to same wiersze, na drugiej czytelny jest tylko adres.

## Tytuł

Zebry ZT111 nie widać w sieci? Reset sieci i wydruk adresu IP

Opis: `opis-youtube.txt`. Napisy: `napisy-pl.srt`.

**Tagi:** zebra zt111 nie widać w sieci, zebra zt111 adres ip, zebra zt111 reset sieci, zebra zt111 network, zebra zt111 dioda network, jak sprawdzić ip drukarki zebra, zebra zt111 protected mode, zebra zt111 konfiguracja sieci

**YouTube:** opublikowany 20.12.2026: https://youtu.be/FNxWtbURPvU, miniatura: `miniatura.jpg` (zbliżenie gniazda Ethernet i wyjętego kabla).
