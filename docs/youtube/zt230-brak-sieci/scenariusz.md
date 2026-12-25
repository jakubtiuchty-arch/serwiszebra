# Zebra ZT230: nie widać jej w sieci (kabel)

**Zlecenie:** seria „jedna usterka = jeden film” na ZT220 i ZT230.
**Dlaczego ta usterka:** częste zgłoszenie po zmianie routera, przeniesieniu drukarki albo zmianie sieci; zwykle winny jest kabel albo brak adresu, a nie drukarka.
**Format:** 55,5 s, 1920×1080, 60 kl./s, kompozycja `zt230-brak-sieci` (`wideo/src/zt231/Siec200.tsx`, eksport `Zt230BrakSieci`, zestawy `Zestaw.tsx` i `Zestaw200.tsx`, model `model.ts` + `obudowa200.ts`, wersja `'ZT230'`).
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
| 0:00 | Czy twojej drukarki Zebra ZT230 nie widać w sieci? | ZT230 za siatką z trzema węzłami; paczka skacze z komputera na router i odbija się od przerwy przed drukarką, „przerwane połączenie” |
| 0:04 | Spójrz na ostatnią diodę, NETWORK. Nie świeci? Drukarka nie czuje kabla. | pierścień skacze po diodach od STATUS do NETWORK, „NETWORK nie świeci”; z tyłu wtyczka wysunięta z gniazda |
| 0:09,5 | Wciśnij kabel z obu stron: w gniazdo z tyłu drukarki i w router. Spróbuj też innego kabla i innego portu. | dwa węzły połączone belką: router i drukarka, obie wtyczki wchodzą do końca, belka się domyka; potem inny kabel i inny port, połączenie całe, paczka dociera do drukarki |
| 0:16,5 | NETWORK świeci na czerwono? Kabel jest, ale sieć nie odpowiada. | NETWORK zapala się na czerwono i zalewa kadr siecią; paczka idzie z drukarki do routera i wraca, BRAK ODPOWIEDZI |
| 0:21 | Sprawdź adres. Ekran pokazuje go na zmianę z numerem oprogramowania. | powiększony ekran drukarki: na zmianę 0.0.0.0 i numer oprogramowania |
| 0:25,5 | Same zera? Drukarka nie dostała adresu. Wejdź w menu sieci, wybierz adres stały i wpisz go. | cztery kostki z zerami przed drukarką; menu na ekranie: NETWORK, IP PROTOCOL z ALL na PERMANENT, IP ADDRESS |
| 0:32 | Adres, maskę i bramę poda ci administrator sieci. Na koniec wybierz reset sieci, bez niego nic się nie zmieni. | SUBNET MASK, GATEWAY, „dane od administratora sieci”, RESET NETWORK; kostki przewracają się na 192.168.1.45, „zmiany działają po resecie” |
| 0:39 | NETWORK świeci na zielono albo na żółto i jest adres? Gotowe. | zielone zalanie z diody NETWORK, węzeł z żółtą diodą, „drukarka ma adres”, paczki docierają do drukarki, GOTOWE |
| 0:43,5 | Dalej nic? Karta sieciowa może być uszkodzona. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | połączenie pęka, paczka się odbija; karta sieciowa z tyłu w ramce, czerwone zalanie z gniazda; plansza serwisu |

## Fakty

- NETWORK przy kablu: zgaszona = brak połączenia, zielona = 100 Mb/s, żółta = 10 Mb/s, czerwona = błąd sieci Ethernet
- FEED + CANCEL przytrzymane 2 sekundy w gotowości drukują dwie etykiety: ustawienia drukarki i ustawienia sieci
- adres 0.0.0.0 oznacza, że drukarka nie dostała adresu
- CANCEL + PAUSE przy włączaniu przywracają fabryczne ustawienia sieci; trzyma się je do zgaśnięcia pierwszej diody
- ZT230: adres stały wymaga IP PROTOCOL = PERMANENT; zmiany działają dopiero po RESET NETWORK
- ZT220 nie ma ekranu, więc adres stały ustawia się programem Zebra Setup Utilities przez kabel USB
- 192.168.1.45 to adres przykładowy
