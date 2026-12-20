# Zebra ZT231 drukuje blado z jednej strony etykiety

**Zlecenie:** Jakub, 19.12.2026 – po filmie o „Media Out”: „No jest mega!!! Dawaj następny.” Drugi film z wpisu `serwis-drukarki-zebra-zt231-zt231r-diagnostyka-naprawa`, jedna usterka = jeden film.
**Dlaczego ta usterka:** nie było jej jeszcze na kanale, a Zebra podaje do niej dokładne ustawienia pokręteł.
**Format:** 54,5 s, 1920×1080, 60 kl./s, kompozycja `ZT231-Docisk` (`wideo/src/zt231/Docisk.tsx`, model wspólny `model.ts`, pomocnicze ujęcia i plansza końcowa z `Film.tsx`).
**Lektor:** ElevenLabs „Piotr”, eleven_v4, 1,25×, −14 LUFS (wersja 2 z 2). Muzyka: ElevenLabs Music, 120 BPM, montaż w `wideo/scripts/zt231-docisk-dzwiek.py`. Efekty: ElevenLabs (`efekty/`, `../zt231-media-out/efekty/`, `../opaski-efekty/`).
**Render:** `wideo/scripts/zt231-render.sh`; podgląd: `FILM=ZT231-Docisk ./scripts/zt231-arkusz.sh` i `./scripts/zt231-kadry.sh ZT231-Docisk`.
**Źródła:** ZT231 User Guide (Zebra): Adjusting the Printhead Pressure, Cleaning the Printhead and Platen Roller, Print Quality Issues.

## Pomysł na ruch (ten sam styl co „Media Out”, inny motyw)

- lewa połowa całego kadru blednie razem z wydrukiem, napis „BLADO” też,
- docisk widać jako rząd żółtych słupków na etykiecie: z jednej strony wysokie, z drugiej niskie,
- wszystko poza żółtymi pokrętłami i dźwignią szarzeje, jak na rysunku w instrukcji,
- jedno ujęcie bez cięcia przez szerokość etykiet, pokrętła i tabelę ustawień,
- czerwień zalewa kadr przy zbyt mocnym docisku, złoto przy „RÓWNO”.

Zespół docisku w modelu 3D (pokrętła, blok, listwa, dźwignia) zrobiony na nowo według rysunku z instrukcji. Film o „Media Out” też ma już te pokrętła (ponowny render 19.12.2026).

## Sceny

| Czas | Lektor |
|---|---|
| 0:00 | Czy twoja Zebra ZT231 drukuje blado z jednej strony etykiety? |
| 0:04 | To znak, że głowica dociska nierówno. Z jednej strony mocniej, z drugiej słabiej. |
| 0:09 | Otwórz pokrywę. Docisk ustawiasz dwoma żółtymi pokrętłami. Wewnętrzne jest przy ściance, a zewnętrzne przy dźwigni. |
| 0:16 | Zacznij od szerokości etykiet. Dziewięć centymetrów i więcej? Ustaw oba na dwa. |
| 0:21 | Im węższe etykiety, tym wyżej wewnętrzne, a niżej zewnętrzne. Przy pięciu centymetrach ustaw trzy i jeden. |
| 0:28 | Teraz wydrukuj etykietę. Blado po lewej? Przekręć wewnętrzne o jedną pozycję wyżej. Blado po prawej? Zewnętrzne. |
| 0:35 | Nie dokręcaj na zapas. Zbyt mocny docisk szybciej zużywa głowicę. |
| 0:39 | Druk jest równy od brzegu do brzegu? Gotowe. |
| 0:42 | Dalej blado? Wyczyść głowicę. Jeśli to nie pomoże, zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. |

## Fakty

- skala pokręteł 1–4 co pół; ustawienia na start (wewnętrzne/zewnętrzne): od 89 mm 2/2, 76 mm 2,5/1,5, 51 mm 3/1, 25 mm 4/1,
- blado po lewej → wewnętrzne o jedną pozycję wyżej, po prawej → zewnętrzne, blado wszędzie → oba,
- najmniejszy docisk, który daje dobry druk,
- czyszczenie: brązowy pasek od końca do końca, patyczek z alkoholem izopropylowym 99,7%, odczekać do odparowania; głowica zimna.

Wpis na blogu podaje te same ustawienia i korekty – bez rozbieżności w tej części.

## Tytuł

Zebra ZT231 drukuje blado z jednej strony? Ustaw docisk głowicy dwoma pokrętłami

Opis: `opis-youtube.txt`. Napisy: `napisy-pl.srt`.

**Tagi:** zebra zt231, zebra zt231 blady wydruk, zebra drukuje blado, zebra blady druk z jednej strony, docisk głowicy zebra, regulacja docisku głowicy zt231, zt231 ustawienie głowicy, drukarka etykiet blady wydruk, nierówny wydruk etykiet, zt231r, serwis drukarek zebra, naprawa zebra zt231

**Poprawka napisów:** 19.12.2026 Jakub: „Napis bardzo słabo wyszedł. Popraw i zwracaj na to uwagę” (ucięta „1” w „ZT231”). W tym filmie „BLADO” ma czytelne „B”, a „RÓWNO” jest mniej zasłonięte.
**YouTube:** opublikowany 20.12.2026: https://youtu.be/y64broOCtYs, miniatura: `miniatura.jpg` (zbliżenie pokręteł docisku i bladej etykiety).
