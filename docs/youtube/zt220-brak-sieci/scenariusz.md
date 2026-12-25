# Zebra ZT220: nie widać jej w sieci (kabel)

**Zlecenie:** seria „jedna usterka = jeden film” na ZT220 i ZT230.
**Dlaczego ta usterka:** częste zgłoszenie po zmianie routera, przeniesieniu drukarki albo zmianie sieci; zwykle winny jest kabel albo brak adresu, a nie drukarka.
**Format:** 57,5 s, 1920×1080, 60 kl./s, kompozycja `zt220-brak-sieci` (`wideo/src/zt231/Siec200.tsx`, eksport `Zt220BrakSieci`, zestawy `Zestaw.tsx` i `Zestaw200.tsx`, model `model.ts` + `obudowa200.ts`, wersja `'ZT220'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> Siec200`; lista filmów serii: `node scripts/zt-seria.mjs` (pisze `src/zt231/Seria.ts`).
**Źródła:** ZT220/ZT230 User Guide (Zebra): znaczenie diody NETWORK przy połączeniu kablem, etykiety konfiguracji (FEED + CANCEL), przywracanie ustawień sieci (CANCEL + PAUSE), menu NETWORK w ZT230.

## Pomysł na ruch

- motyw: węzły i połączenia; komputer, router i drukarka to trzy węzły jednej siatki rozpiętej na podłodze, a kamera przeskakuje z węzła na węzeł
- paczka danych skacze od węzła do węzła i odbija się od przerwanego połączenia; gdy połączenie się domyka, dociera na drukarkę
- kolor diody NETWORK zalewa kadr siecią: od diody biegną połączenia do sąsiednich węzłów, a węzły rosną, aż zakryją obraz
- zbliżenia otwierają się w okrągłych węzłach połączonych belką; belka domyka się, gdy wtyczki siedzą do końca
- adres to cztery kostki: najpierw same zera, potem kostki przewracają się na właściwe liczby
- na końcu połączenie znowu pęka i siatka prowadzi do karty sieciowej

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twojej drukarki Zebra ZT220 nie widać w sieci? | ZT220 za siatką z trzema węzłami; paczka skacze z komputera na router i odbija się od przerwy przed drukarką, „przerwane połączenie” |
| 0:04 | Spójrz na ostatnią diodę, NETWORK. Nie świeci? Drukarka nie czuje kabla. | pierścień skacze po diodach od STATUS do NETWORK, „NETWORK nie świeci”; z tyłu wtyczka wysunięta z gniazda |
| 0:09,5 | Wciśnij kabel z obu stron: w gniazdo z tyłu drukarki i w router. Spróbuj też innego kabla i innego portu. | dwa węzły połączone belką: router i drukarka, obie wtyczki wchodzą do końca, belka się domyka; potem inny kabel i inny port, połączenie całe, paczka dociera do drukarki |
| 0:16,5 | NETWORK świeci na czerwono? Kabel jest, ale sieć nie odpowiada. | NETWORK zapala się na czerwono i zalewa kadr siecią; paczka idzie z drukarki do routera i wraca, BRAK ODPOWIEDZI |
| 0:21 | Sprawdź adres. Przytrzymaj FEED i CANCEL przez dwie sekundy. Zobaczysz go na drugiej etykiecie. | FEED + CANCEL przytrzymane razem, „2 sekundy”; wychodzą dwie etykiety, na drugiej IP ADDRESS 000.000.000.000 |
| 0:27,5 | Same zera? Zresetuj sieć. Wyłącz drukarkę, przytrzymaj CANCEL i PAUSE i włącz ją. | cztery kostki z zerami przed drukarką; dwa węzły: wyłącznik i panel z przytrzymanymi CANCEL i PAUSE |
| 0:34 | Potrzebujesz stałego adresu? Ustawisz go programem Zebry, przez kabel USB. Dane poda ci administrator sieci. | monitor z prawdziwym oknem Zebra Setup Utilities (ZT220), klik „Configure Printer Connectivity”, okno z adresem stałym; w węźle kabel USB; kostki przewracają się na 192.168.1.45 |
| 0:41 | NETWORK świeci na zielono albo na żółto i jest adres? Gotowe. | zielone zalanie z diody NETWORK, węzeł z żółtą diodą, „drukarka ma adres”, paczki docierają do drukarki, GOTOWE |
| 0:45,5 | Dalej nic? Karta sieciowa może być uszkodzona. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | połączenie pęka, paczka się odbija; karta sieciowa z tyłu w ramce, czerwone zalanie z gniazda; plansza serwisu |

## Fakty

- NETWORK przy kablu: zgaszona = brak połączenia, zielona = 100 Mb/s, żółta = 10 Mb/s, czerwona = błąd sieci Ethernet
- FEED + CANCEL przytrzymane 2 sekundy w gotowości drukują dwie etykiety: ustawienia drukarki i ustawienia sieci
- adres 0.0.0.0 oznacza, że drukarka nie dostała adresu
- CANCEL + PAUSE przy włączaniu przywracają fabryczne ustawienia sieci; trzyma się je do zgaśnięcia pierwszej diody
- ZT230: adres stały wymaga IP PROTOCOL = PERMANENT; zmiany działają dopiero po RESET NETWORK
- ZT220 nie ma ekranu, więc adres stały ustawia się programem Zebra Setup Utilities przez kabel USB
- 192.168.1.45 to adres przykładowy
