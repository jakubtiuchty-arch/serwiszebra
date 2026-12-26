# Zebra ZD621t: zostawia białe linie

**Zlecenie:** seria „jedna usterka = jeden film” na ZD620d, ZD620t, ZD621d i ZD621t.
**Dlaczego ta usterka:** bardzo częsty objaw: cienka biała linia wzdłuż każdej etykiety. Zwykle to brud na jednym punkcie głowicy, czasem punkt spalony.
**Format:** 52,5 s, 1920×1080, 60 kl./s, kompozycja `zd621t-biale-linie` (`wideo/src/zd62x/BialeLinie.tsx`, eksport `Zd621tBialeLinie`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'ZD621t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> zd62x/BialeLinie`; lista filmów serii: `ZT_KAT=zd62x node scripts/zt-seria.mjs` (pisze `src/zd62x/Seria.ts`).
**Źródła:** ZD620 User Guide i ZD621 User Guide (Zebra): instrukcje ZD620 i ZD621: czyszczenie głowicy i wałka, test z przyciskiem wysuwu; w wersjach t także marszczenie taśmy.

## Pomysł na ruch

- jeden punkt głowicy i jedna linia: przez cały film wraca to samo miejsce na etykiecie
- czerwone zalanie od białej linii i BIAŁE LINIE
- rząd punktów głowicy z bliska: widać, który nie grzeje i jaki ślad zostawia
- test pokazany na prawdziwym panelu: wyłączenie, przycisk wysuwu, włączenie
- zielone zalanie i GOTOWE pół sekundy po starcie przedostatniej sceny

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZD621t zostawia na etykietach białe linie? | nazwa modelu nad drukarką, z której wychodzą etykiety z białą linią; czerwone zalanie od linii i BIAŁE LINIE |
| 0:05,5 | Głowica drukuje rzędem setek małych punktów. Biała linia to punkt, który nie grzeje. | otwarta drukarka z bliska: rząd punktów głowicy drukuje etykietę, jeden punkt jest ciemny i dokładnie pod nim biegnie biała linia |
| 0:11 | Czasem jest tylko brudny. Otwórz pokrywę, ale uważaj, bo głowica może być gorąca. | ten punkt z bliska z podpisem „brud”; kamera z boku: żółty zatrzask, pokrywa w górę, żarząca się głowica |
| 0:16,5 | Patyczkiem z alkoholem przetrzyj głowicę od środka na zewnątrz. | patyczek z alkoholem czyści głowicę od środka na zewnątrz, ciemny punkt znika |
| 0:20,5 | Wyczyść też wałek. Obracaj go i zbieraj klej. | wałek z drobinami kleju: obraca się, a patyczek zbiera klej |
| 0:24 | Obejrzyj taśmę barwiącą. Pomarszczona też zostawia białe miejsca. | taśma barwiąca w drukarce marszczy się, a na etykiecie zostają ukośne białe miejsca |
| 0:28,5 | Zamknij pokrywę i zrób test. Wyłącz drukarkę, przytrzymaj przycisk wysuwu i włącz ją. | pokrywa w dół; panel z bliska: przycisk zasilania, potem przycisk wysuwu trzymany w czasie włączania |
| 0:34 | Linia zniknęła? Gotowe. Czyść głowicę co pięć rolek etykiet. | zielone zalanie od przycisku wysuwu, etykieta już bez białej linii, GOTOWE; obok drukarki pięć rolek etykiet |
| 0:38,5 | Linia jest zawsze w tym samym miejscu? Ten punkt jest spalony i trzeba wymienić głowicę. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | czerwone zalanie, linia wraca w tym samym miejscu; spalony punkt głowicy z bliska, plansza serwisu |

## Fakty

- biała linia wzdłuż etykiety to punkt głowicy, który nie grzeje
- głowica zaraz po druku jest gorąca
- głowicę czyści się patyczkiem z alkoholem, od środka na zewnątrz
- wałek czyści się, obracając go i zbierając klej
- po czyszczeniu trzeba odczekać minutę (wersje d)
- pomarszczona taśma barwiąca też zostawia białe miejsca (wersje t)
- test: wyłączyć drukarkę, przytrzymać przycisk wysuwu i włączyć
- czyszczenie co pięć rolek etykiet
- linia zawsze w tym samym miejscu po czyszczeniu to spalony punkt i głowica do wymiany
