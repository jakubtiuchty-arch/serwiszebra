# Skaner nie czyta kodów z drukarki Zebra ZT231

**Zlecenie:** seria „jedna usterka = jeden film” dla ZT231 i ZT111 (19.12.2026).
**Dlaczego ta usterka:** nieczytelny kod zatrzymuje magazyn, a zwykle wystarczy dobrać temperaturę i prędkość druku; film pokazuje, jak po samej etykiecie poznać, w którą stronę zmieniać.
**Format:** 48,5 s, 1920×1080, 60 kl./s, kompozycja `zt231-kody-sie-nie-skanuja` (`wideo/src/zt231/Kody.tsx`, model wspólny `model.ts` w wersji `'ZT231'`; ta sama choreografia obsługuje oba modele).
**Lektor:** ElevenLabs „Piotr”, eleven_v4, 1,25×, −14 LUFS. Muzyka: ElevenLabs Music, 120 BPM, utwór „kody”, cięcia w `muzyka.json`, montaż `wideo/scripts/zt-dzwiek.py`. Efekty: ElevenLabs (`../zt-efekty/`, `../zt231-*/efekty/`, `../zt111-dioda/efekty/`, `../opaski-efekty/`).
**Podgląd:** `wideo/scripts/zt-podglad.sh Kody <katalog>`, potem `zt231-arkusz.sh` (FILM=zt231-kody-sie-nie-skanuja) i `zt-kadry.mjs zt231-kody-sie-nie-skanuja`.

## Pomysł na ruch (ten sam styl, własny motyw)

- kamera lata wewnątrz kodu kreskowego: kreski są ścianami, między którymi przelatuje; puchną, strzępią się, a na końcu są równe,
- czerwona linia skanera przebiega dokładnie po kodzie, najpierw bez skutku, na końcu z piskiem; samego skanera nie widać,
- nowe sceny odsłaniają się kreskami, które grubieją, aż zleją się w cały kadr,
- kreski to osobne bryły, a litery mają brzeg liczony w shaderze, więc w dużych planach wszystko jest ostre.

## Sceny

| Czas | Lektor |
|---|---|
| 0:00 | Czy skaner nie czyta kodów z twojej drukarki Zebra ZT231? |
| 0:04 | Obejrzyj etykietę z bliska. Kreski są grube, a litery zalane? Druk jest za ciemny. |
| 0:10 | Kreski są poszarpane i mają dziury? Druk jest za jasny. |
| 0:14 | Wejdź w Menu, Print, Print Quality, Darkness. Zmieniaj liczbę po trochu i po każdej zmianie wydrukuj etykietę. |
| 0:21 | Zostaw najniższą liczbę, przy której kreski są czarne i równe. |
| 0:25 | Dalej nieostro? Zwolnij drukowanie. Print Speed jest w tym samym menu. |
| 0:30 | Zostaw też puste miejsce wokół kodu: ponad trzy milimetry z każdej strony. |
| 0:34 | Skaner pika? Gotowe. |
| 0:36 | Kod dalej się nie skanuje? Głowica może być zużyta. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. |

Obraz w scenach:

1. lot między kreskami, linia skanera przebiega dwa razy i nic; z góry widać kod, potem etykietę w drukarce; NIE CZYTA,
2. kamera nurkuje między kreski, które puchną i zamykają przejście; litery się zalewają; ZA CIEMNO,
3. kreski z bliska strzępią się i dziurawią; ZA JASNO,
4. Menu, Print, Print Quality, Darkness; liczba schodzi krokami, po każdym kroku wychodzi nowa etykieta,
5. liczba schodzi do 12, gdzie druk jest już za słaby, i wraca na 14; lot między równymi kreskami,
6. rozmazane etykiety zwalniają i robią się czyste; Print Speed z 6 na 3,
7. kod za szeroki nie daje się odczytać, zwęża się, po bokach zostaje zielone pole: „ponad 3 mm” z obu stron,
8. linia skanera, pisk, zieleń, GOTOWE,
9. białe przerwy w kreskach mimo ustawień; „głowica może być zużyta”; plansza końcowa.

## Fakty (User Guide Zebry)

- druk za ciemny: kreski rozlane, litery zalane; druk za jasny: przerwy i strzępy; szybki druk pogarsza jakość,
- zakresy na ekranie ZT231: Print Speed 2–14, Darkness 0–30; najniższa temperatura, która daje czytelny kod,
- test FEED (przytrzymany przy włączaniu) drukuje etykiety z różną temperaturą; na etykiecie jest wartość poprawki,
- puste miejsce po bokach kodu: ponad 3 mm.

Uproszczenie w obrazie: wysokie kreski w locie są umowne (na etykiecie druk jest płaski); etykiety próby pokazują tylko numer poprawki, bez pozostałych danych, które drukuje drukarka; liczby Darkness są przykładowe.

**YouTube:** opublikowany 20.12.2026: https://youtu.be/CTo13xxgCAI, miniatura: `miniatura.jpg` (zbliżenie etykiety z wyblakłym kodem kreskowym).
