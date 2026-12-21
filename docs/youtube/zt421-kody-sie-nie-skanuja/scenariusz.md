# Skaner nie czyta kodów z drukarki Zebra ZT421

**Zlecenie:** Jakub, 20.12.2026 – seria „jedna usterka = jeden film” na ZT411 i ZT421 (port filmu `zt231-kody-sie-nie-skanuja`).
**Dlaczego ta usterka:** nieczytelny kod zatrzymuje magazyn, a zwykle wystarczy dobrać Darkness i Print Speed; film pokazuje, jak po samej etykiecie poznać, w którą stronę zmieniać.
**Format:** 49 s, 1920×1080, 60 kl./s, kompozycja `zt421-kody-sie-nie-skanuja` (`wideo/src/zt411/Kody.tsx`, eksport `Zt421KodySieNieSkanuja`, wspólny zestaw `wideo/src/zt411/Zestaw.tsx`, model `wideo/src/zt411/model.ts`). Ta sama choreografia co ZT411 (`zt411-kody-sie-nie-skanuja`); ZT421 jest szersza o 6,7 cm (plany ogólne oddalone 1,12 raza).
**Lektor:** `lektor.mp3` (gotowy). Muzyka: utwór `kod` (120 BPM), cięcia w `muzyka.json`, montaż `wideo/scripts/zt-dzwiek.py <katalog utworów> zt421-kody-sie-nie-skanuja`. Cichy początek utworu gra pod diagnozą (sceny 1–3), mocniejsza część pod menu, a pod scenę 9 wchodzi przygaszenie z 48 s źródła, więc koniec utworu wypada równo z końcem filmu. Cisza przed piskiem skanera w scenie 8 (do najbliższego taktu). Efekty: `../zt231-*/efekty/`, `../zt-efekty/`, `../zt111-dioda/efekty/`, `../opaski-efekty/`.
**Render:** `wideo/scripts/zt-podglad.sh zt411/Kody <katalog>`, potem `zt231-render.sh <paczka> <katalog gotowych> zt421-kody-sie-nie-skanuja zebra-zt421-kody-sie-nie-skanuja` (albo całość: `zt-final.sh <katalog> <gotowe> zt411/Kody`); podgląd: `SERWIS=<paczka> FILM=zt421-kody-sie-nie-skanuja ./scripts/zt231-arkusz.sh <arkusz.jpg> 30`.
**Źródła:** ZT411/ZT421 User Guide (Zebra): Evaluating Barcode Quality, Print Quality Issues (barcode does not scan), Print › Print Quality › Darkness, Print Speed.

## Pomysł na ruch

Motyw: wnętrze kodu kreskowego (jak w ZT231).

- kamera lata wewnątrz kodu kreskowego: kreski są ścianami, między którymi przelatuje; puchną, strzępią się, a na końcu są równe,
- czerwona linia skanera przebiega dokładnie po kodzie, najpierw bez skutku, na końcu z piskiem; samego skanera nie widać; w scenach 1 i 8 przebiega też po kodzie na etykiecie, która wychodzi z ZT421,
- nowe sceny odsłaniają się kreskami, które grubieją, aż zleją się w cały kadr,
- menu leci planszami ekranu ZT421: ekran główny (Menu), karta Print, Print Quality, Darkness; obok ekranu zjeżdża taśma etykiet, a każdy krok liczby daje nową etykietę,
- kreski to osobne bryły, a litery mają brzeg liczony w shaderze, więc w dużych planach wszystko jest ostre.

## Sceny

| Czas | Lektor |
|---|---|
| 0:00 | Czy skaner nie czyta kodów z twojej drukarki Zebra ZT421? |
| 0:04 | Obejrzyj etykietę z bliska. Kreski są grube, a litery zalane? Druk jest za ciemny. |
| 0:10 | Kreski są poszarpane i mają dziury? Druk jest za jasny. |
| 0:14 | Wejdź w Menu, Print, Print Quality, Darkness. Zmieniaj liczbę po trochu i po każdej zmianie wydrukuj etykietę. |
| 0:21 | Zostaw najniższą liczbę, przy której kreski są czarne i równe. |
| 0:25 | Dalej nieostro? Zwolnij drukowanie. Print Speed jest w tym samym menu. |
| 0:30 | Zostaw też puste miejsce wokół kodu: ponad trzy milimetry z każdej strony. |
| 0:34 | Skaner pika? Gotowe. |
| 0:37 | Kod dalej się nie skanuje? Głowica może być zużyta. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. |

Obraz w scenach:

1. lot między kreskami, linia skanera przebiega dwa razy i nic; z góry widać kod, potem etykietę wychodzącą z ZT421; NIE CZYTA (czerwień),
2. kamera nurkuje między kreski, które puchną i zamykają przejście; litery się zalewają; ZA CIEMNO,
3. kreski z bliska strzępią się i dziurawią; ZA JASNO,
4. ekran główny i przycisk Menu, karta Print, Print Quality, Darkness; liczba schodzi krokami od 26, po każdym kroku wychodzi nowa etykieta,
5. liczba schodzi do 12, gdzie druk jest już za słaby, i wraca na 14; lot między równymi kreskami,
6. rozmazane etykiety zwalniają i robią się czyste; Print Speed z 6 na 3,
7. kod za szeroki nie daje się odczytać, zwęża się, po bokach zostaje zielone pole: „ponad 3 mm” z obu stron,
8. linia skanera, pisk, zieleń, GOTOWE; etykiety wychodzą z drukarki,
9. białe przerwy w kreskach mimo ustawień; głowica od spodu, „głowica może być zużyta”; plansza końcowa.

## Fakty

- Darkness: Menu › Print › Print Quality › Darkness, zakres 0.0–30.0; instrukcja: ustawić najniższą wartość, przy której jakość jest dobra (za wysoka: niewyraźny druk, kody się nie skanują, szybsze zużycie głowicy),
- Print Speed w tym samym menu (Print › Print Quality); instrukcja podaje zakres 2–6 ips i że wolniejszy druk zwykle daje lepszą jakość – na ekranie liczba 6.0 → 3.0, skala 2.0–6.0,
- puste miejsce wokół kodu: instrukcja każe zostawić co najmniej 3,2 mm (1/8 cala) między kodem a innymi elementami i brzegiem etykiety – lektor mówi „ponad trzy milimetry”,
- ekrany: wierne układy ekranu dotykowego ZT421 (karta Print, lista Print Quality z wartościami), wartości przykładowe,
- etykieta w zbliżeniach jest umowna (10 × 5,1 cm, kod z osobnych brył), etykiety w drukarce mają druk serii (10 cm szerokości).

## Tytuł i tagi

`tytul.txt`. Opis: `opis-youtube.txt`. Napisy: `napisy-pl.srt`.
