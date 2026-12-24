# Zebra ZD230t: drukuje blado, kody ledwo widać

**Zlecenie:** seria „jedna usterka = jeden film” na ZD220d, ZD220t, ZD230d i ZD230t.
**Dlaczego ta usterka:** blady kod nie skanuje się. Zwykle wystarczy wyczyścić głowicę, podnieść zaczernienie i zwolnić druk; rzadziej winny jest materiał, obcy zasilacz albo zużyta głowica.
**Format:** 52 s, 1920×1080, 60 kl./s, kompozycja `zd230t-blady-wydruk` (`wideo/src/zd220/BladyWydruk.tsx`, eksport `Zd230tBladyWydruk`, zestaw `wideo/src/zd220/Zestaw.tsx`, model `wideo/src/zd220/model.ts`, wersja `'ZD230t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `ZT_KAT=zd220 wideo/scripts/zt-final.sh <katalog> <gotowe> zd220/BladyWydruk`; lista filmów serii: `ZT_KAT=zd220 node scripts/zt-seria.mjs` (pisze `src/zd220/Seria.ts`).
**Źródła:** ZD200 Series User Guide (Zebra), wersja termotransferowa: rozwiązywanie problemów z jakością druku, czyszczenie głowicy, ustawienia zaczernienia (DARKNESS) i prędkości, dobór taśmy barwiącej, zasilacz.

## Pomysł na ruch

- film prowadzi ten sam kod kreskowy, który ciemnieje ze sceny na scenę: ledwo widoczny, jasnoszary, ciemnoszary, czarny
- skala zaczernienia z ramką w scenach 5 i 8 pokazuje, ile dodać i gdzie się zatrzymać
- linia grzejna głowicy świeci tylko tam, gdzie lektor ostrzega przed gorącą głowicą
- stos pięciu rolek jako licznik czyszczenia
- zielone zalanie i GOTOWE pół sekundy po starcie sceny 8

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZD230t drukuje blado, a kody ledwo widać? | blady kod z bliska, odjazd, żółte zalanie i BLADY WYDRUK, powrót do kodu, który ledwo widać |
| 0:06 | Zacznij od głowicy. Otwórz pokrywę, ale uważaj, bo głowica może być gorąca. | klapa w górę; linia grzejna świeci na czerwono, czerwony podpis „gorąca głowica” |
| 0:11 | Patyczkiem z alkoholem przetrzyj ją od środka na zewnątrz. Potem odczekaj minutę. | patyczek na głowicy od środka na zewnątrz, osad znika; tarcza minuty |
| 0:16 | Czyść głowicę co pięć rolek etykiet. | obok drukarki spada pięć rolek i układa się w stos, na każdej cyfra, piąta zielona |
| 0:18,5 | Dalej blado? W sterowniku podnieś zaczernienie o kilka kroków i zmniejsz prędkość druku. | monitor: zaczernienie 10 → 14, potem prędkość 102 → 76 mm/s; kod wychodzący z drukarki ciemnieje, w rogu skala zaczernienia |
| 0:24 | Sprawdź też taśmę barwiącą. Musi pasować do etykiet. Inna farba trzyma się papieru, a inna folii. | taśma barwiąca w drukarce; dwie etykiety pod taśmą, z papieru i z folii, taśma odkleja się i na każdej zostaje czarny kod |
| 0:30 | Obejrzyj zasilacz. Ma być ten, który był z drukarką. Inny może być za słaby. | tył drukarki: kabel idzie do zasilacza z zieloną lampką (podpis „był z drukarką”), pod nim drugi, mniejszy (podpis „za słaby”) |
| 0:35 | Kreski są czarne i równe? Gotowe. Zostaw najniższe zaczernienie, przy którym druk jest wyraźny. | czarny kod z bliska, zielone zalanie i GOTOWE; skala schodzi z 18 na 14, najniższą wartość z wyraźnym drukiem |
| 0:40,5 | Dalej blado? Głowica może być zużyta. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | znów blady kod na czerwonym tle, głowica z podpisem „zużyta głowica”, plansza serwisu |

## Fakty

- głowica jest gorąca podczas druku; czyści się ją od środka na zewnątrz i czeka minutę
- czyszczenie głowicy co pięć rolek etykiet
- blady druk: za niskie zaczernienie, za duża prędkość, brudna głowica, niedopasowana taśma barwiąca, zły zasilacz albo zużyta głowica
- zaczernienie fabrycznie 10; prędkość ZD220 do 102 mm/s, ZD230 do 152 mm/s; wartości 14 i 76 mm/s w filmie są przykładem
- taśma woskowa, woskowo-żywiczna i żywiczna trzymają się różnych materiałów, dlatego taśmę dobiera się do etykiet
- zasilacz ma być ten, który był z drukarką
