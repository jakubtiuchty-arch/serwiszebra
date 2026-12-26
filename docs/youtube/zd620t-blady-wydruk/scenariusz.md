# Zebra ZD620t: drukuje blado

**Zlecenie:** seria „jedna usterka = jeden film” na ZD620d, ZD620t, ZD621d i ZD621t.
**Dlaczego ta usterka:** częsty objaw, który zwykle nie oznacza awarii: brudna głowica, za niskie zaczernienie, za duża prędkość albo źle dobrana taśma czy etykiety.
**Format:** 53 s, 1920×1080, 60 kl./s, kompozycja `zd620t-blady-wydruk` (`wideo/src/zd62x/BladyWydruk.tsx`, eksport `Zd620tBladyWydruk`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'ZD620t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> zd62x/BladyWydruk`; lista filmów serii: `ZT_KAT=zd62x node scripts/zt-seria.mjs` (pisze `src/zd62x/Seria.ts`).
**Źródła:** ZD620 User Guide i ZD621 User Guide (Zebra): instrukcje ZD620 i ZD621: czyszczenie głowicy, zaczernienie i prędkość druku, dobór taśmy do etykiet, zasilacz z zestawu.

## Pomysł na ruch

- przez cały film wraca ta sama etykieta: na początku blada, na końcu czarna
- żółte zalanie od etykiety i BLADY WYDRUK
- skala zaczernienia z pięciu kodów, od jasnego do zlanego
- zasilacz zbudowany według rysunku z instrukcji Zebry
- zielone zalanie i GOTOWE pół sekundy po starcie przedostatniej sceny

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZD620t drukuje blado, a kody ledwo widać? | nazwa modelu nad drukarką, z której wychodzi blada etykieta; żółte zalanie od etykiety i BLADY WYDRUK, zbliżenie na ledwo widoczny kod |
| 0:05,5 | Zacznij od głowicy. Otwórz pokrywę, ale uważaj, bo głowica może być gorąca. | kamera z boku: żółty zatrzask odchodzi od obudowy, pokrywa w górę; w środku żarząca się głowica z podpisem „gorąca głowica” |
| 0:10,5 | Patyczkiem z alkoholem przetrzyj ją od środka na zewnątrz. Potem odczekaj minutę. | brudna głowica i patyczek z alkoholem: czyści od środka na zewnątrz, potem tarcza jednej minuty |
| 0:15,5 | Czyść głowicę co pięć rolek etykiet. | obok zamkniętej drukarki rośnie stos pięciu rolek z numerami, piąta zielona |
| 0:18,5 | Dalej blado? W sterowniku podnieś zaczernienie o kilka kroków i zmniejsz prędkość druku. | monitor z prawdziwym oknem sterownika: zaczernienie z 15 na 19 (obok skala pięciu kodów), prędkość z 4 na 3 cale na sekundę |
| 0:24 | Sprawdź też taśmę barwiącą. Musi pasować do etykiet. Inna farba trzyma się papieru, a inna folii. | taśma barwiąca w drukarce, potem dwie etykiety z bliska: z papieru i z folii, z każdej odwija się jej własna taśma |
| 0:30,5 | Obejrzyj zasilacz. Ma być ten, który był z drukarką. Inny może być za słaby. | tył drukarki, kabel prowadzi do zasilacza ze świecącą zieloną diodą; obok wjeżdża mniejszy, za słaby zasilacz |
| 0:35,5 | Kreski są czarne i równe? Gotowe. Zostaw najniższe zaczernienie, przy którym druk jest wyraźny. | czarne kreski na nowej etykiecie, zielone zalanie, GOTOWE; skala: najniższe zaczernienie z wyraźnym drukiem |
| 0:41,5 | Dalej blado? Głowica może być zużyta. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | czerwone zalanie, druk dalej blady; zużyta głowica z bliska, plansza serwisu |

## Fakty

- głowicę czyści się patyczkiem z alkoholem, od środka na zewnątrz, i czeka minutę
- głowica zaraz po druku jest gorąca
- czyszczenie co pięć rolek etykiet
- zaczernienie zwiększa się po trochu, najlepsze jest najniższe, które daje wyraźny druk
- mniejsza prędkość daje ciemniejszy druk
- taśma barwiąca musi pasować do etykiety: inna farba trzyma się papieru, inna folii (wersje t)
- etykiety termiczne starzeją się i drukują blado (wersje d)
- zielona dioda na zasilaczu świeci, gdy jest prąd w gniazdku
