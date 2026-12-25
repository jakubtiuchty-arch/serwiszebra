# Zebra ZT230: brakuje znaków na ekranie

**Zlecenie:** seria „jedna usterka = jeden film” na ZT220 i ZT230.
**Dlaczego ta usterka:** na ekranie brakuje liter albo ich fragmentów; kontrast i ponowne włączenie pozwalają odróżnić ustawienie od uszkodzonego wyświetlacza, a stan drukarki do czasu naprawy widać po diodach.
**Format:** 49,5 s, 1920×1080, 60 kl./s, kompozycja `zt230-brakuje-znakow` (`wideo/src/zt231/Znaki200.tsx`, eksport `Zt230BrakujeZnakow`, zestawy `Zestaw.tsx` i `Zestaw200.tsx`, model `model.ts` + `obudowa200.ts`, wersja `'ZT230'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> Znaki200`; lista filmów serii: `node scripts/zt-seria.mjs` (pisze `src/zt231/Seria.ts`).
**Źródła:** ZT220/ZT230 User Guide (Zebra): tabela usterek (na ekranie brakuje znaków albo ich części), LCD CONTRAST w menu TOOLS, znaczenie diod STATUS i PAUSE.

## Pomysł na ruch

- motyw: litery z ubytkami; wielkie słowa i ekran są z pikseli, z których wypadają kawałki
- po każdym kroku widać, czy piksele wróciły: kontrast zmienia tylko zaczernienie, a dziury zostają
- przejścia między scenami to ten sam ruch: z kadru wypadają pola, a za nimi jest następna scena
- gdy ekran gubi litery, stan niosą diody: kolor z diody zalewa kadr, a całe słowa GOTOWA, PAUZA, BŁĄD układają się z pikseli jedno z drugiego
- w ostatniej scenie treść ekranu się zmienia, a dziury stoją w tym samym miejscu; uszkodzony wyświetlacz wypada, wjeżdża nowy
- zalania: zielone, żółte i czerwone z diod przy słowach lektora, zielone GOTOWE na końcu

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy na ekranie twojej drukarki Zebra ZT230 brakuje liter albo ich fragmentów? | z wielkiego ZT230 wypadają piksele; duży ekran PRINTER READY traci litery, a potem ich fragmenty |
| 0:05,5 | Najpierw sprawdź kontrast. Naciśnij lewy przycisk pod ekranem i wejdź w narzędzia. | panel i duży ekran: lewy przycisk, strzałka na TOOLS, OK; ekran cały czas ma ubytki |
| 0:11 | Znajdź kontrast ekranu. Zmieniasz go strzałkami, w skali od trzech do piętnastu. | LCD CONTRAST i skala od 3 do 15: litery bledną i ciemnieją, dziury zostają |
| 0:16 | Litery dalej są niepełne? Wyłącz drukarkę. Poczekaj pół minuty i włącz ją jeszcze raz. | żółte ramki wokół dziur, „litery dalej niepełne”; wyłącznik z tyłu, z ekranu spadają wszystkie piksele, 30 pól odlicza pół minuty, włączenie i te same dziury |
| 0:21,5 | Na czas naprawy możesz drukować dalej. To, co ważne, pokażą ci diody. | drukarka drukuje, zbliżenie na diody, „stan pokazują diody” |
| 0:26 | Zielony STATUS: drukarka gotowa. Żółta PAUSE: druk zatrzymany. Czerwony STATUS: błąd. | zielone zalanie ze STATUS i GOTOWA; żółte z PAUSE, PAUZA, „druk zatrzymany”; czerwone ze STATUS, BŁĄD |
| 0:33 | Wszystkie litery są całe? Gotowe. | zielone zalanie, piksele wracają na miejsca, „wszystkie litery całe”, GOTOWE |
| 0:35,5 | Brakuje ich zawsze w tym samym miejscu? Uszkodzony jest wyświetlacz i trzeba go wymienić. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | treść ekranu się zmienia, ramki pokazują dziury „zawsze w tym samym miejscu”; uszkodzony wyświetlacz spada, wjeżdża nowy i wraca na panel; plansza serwisu |

## Fakty

- LCD CONTRAST jest w menu TOOLS, zakres od 3 do 15
- gdy na ekranie brakuje znaków albo ich części, instrukcja podaje wymianę wyświetlacza przez serwis
- STATUS zielony: gotowa; PAUSE żółta: pauza; STATUS czerwony: błąd
- drukowanie nie zależy od ekranu, więc drukarka drukuje dalej
- kształt i miejsce ubytków to przykład, w każdej drukarce mogą być inne
