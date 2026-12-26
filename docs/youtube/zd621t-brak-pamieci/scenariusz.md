# Zebra ZD621t: komunikat Out Of Memory, brak pamięci

**Zlecenie:** seria „jedna usterka = jeden film” na ZD620d, ZD620t, ZD621d i ZD621t.
**Dlaczego ta usterka:** etykieta nie wychodzi albo wychodzi bez grafiki, choć drukarka jest sprawna; najczęściej wystarczy poprawić szerokość etykiety, odchudzić projekt i usunąć stare pliki.
**Format:** 55 s, 1920×1080, 60 kl./s, kompozycja `zd621t-brak-pamieci` (`wideo/src/zd62x/BrakPamieci.tsx`, eksport `Zd621tBrakPamieci`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'ZD621t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> zd62x/BrakPamieci`; lista filmów serii: `ZT_KAT=zd62x node scripts/zt-seria.mjs` (pisze `src/zd62x/Seria.ts`).
**Źródła:** ZD620 User Guide i ZD621 User Guide (Zebra): komunikaty OUT OF MEMORY (ZD620) i Out of Memory Storing Format (ZD621), diody STATUS i DATA, zalecenia z instrukcji: mniejszy obszar druku, usunięcie grafik, czcionek i formatów, wyłączenie i włączenie drukarki.

## Pomysł na ruch

- motywem są pola pamięci: cały kadr to siatka 16 na 9 pól
- na początku pola zapełniają się rzędami, a gdy zajmą wszystko, kadr robi się żółty
- potem scena po scenie pola się zwalniają: szerokość etykiety, projekt, stare pliki, pamięć robocza
- sceny zmieniają się pole po polu, od punktu, o którym mówi lektor

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZD621t świeci na żółto i pokazuje komunikat „Out Of Memory”? | nazwa modelu nad drukarką, pola pamięci zapełniają się od dołu; pierwsza dioda żółta, żółte zalanie polami, ramka na pierwszym wierszu komunikatu |
| 0:06,5 | Drukarce zabrakło pamięci. Drugi wiersz mówi, czego nie zapisała, na przykład grafiki albo czcionki. | BRAK PAMIĘCI; ramka na drugim wierszu; grafika i czcionka odbijają się od pełnej pamięci |
| 0:13 | Nie masz ekranu? Wtedy pierwsza dioda świeci na żółto, a trzecia miga. | okienko z rzędem diod: pierwsza świeci na żółto, trzecia miga |
| 0:17,5 | Sprawdź w sterowniku szerokość etykiety. Ma być taka jak na rolce. Większa zajmuje pamięć na próżno. | sterownik z ramką na szerokości; etykieta z rolki, a za szeroka zajmuje puste pola |
| 0:23,5 | Odchudź projekt etykiety: mniejsze logo, mniej zdjęć i czcionek. | projekt etykiety: logo maleje, zdjęcie znika, zostaje jedna czcionka; wskaźnik pamięci opada |
| 0:28 | Usuń z drukarki stare grafiki, czcionki i wzory etykiet, których już nie używasz. | grafiki, czcionki i wzory etykiet znikają z pól wokół drukarki |
| 0:33 | Wyłącz drukarkę i włącz ją jeszcze raz. To opróżnia jej pamięć roboczą. | wyłączenie i włączenie, pamięć robocza pusta |
| 0:37,5 | Wyślij etykietę jeszcze raz. Komunikat zniknął? Gotowe. | etykieta mieści się w wolnych polach, komunikat zniknął; zielone zalanie, GOTOWE |
| 0:41,5 | Komunikat wraca nawet przy prostej etykiecie? Uszkodzona może być płyta główna. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | komunikat wraca przy prostej etykiecie TEST; płyta główna; plansza serwisu |

## Fakty

- brak pamięci: STATUS świeci na żółto, DATA miga na żółto
- ZD620: OUT OF MEMORY, drugi wiersz mówi, czego nie zapisała (np. STORING GRAPHIC)
- ZD621: Out of Memory Storing Format, pod spodem Format not stored.
- za szeroka etykieta w sterowniku zajmuje pamięć pustym obszarem
- wyłączenie drukarki opróżnia pamięć roboczą
