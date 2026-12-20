# Zebra ZT111 drukuje blado z jednej strony etykiety

**Zlecenie:** Jakub, 19.12.2026 – seria „jedna usterka = jeden film” (ZT231 i ZT111).
**Dlaczego ta usterka:** blady druk tylko po lewej albo tylko po prawej nie wynika z temperatury, tylko z nierównego docisku głowicy. W ZT111 ustawia się go dwoma żółtymi pokrętłami i łatwo pomylić ich kolejność.
**Format:** 56 s, 1920×1080, 60 kl./s, kompozycja `zt111-blado-z-jednej-strony` (`wideo/src/zt231/Blado.tsx`, model wspólny `model.ts` w wersji `'ZT111'`, zestaw ruchów `Zestaw.tsx`).
**Lektor:** ElevenLabs „Piotr”, eleven_v4, 1,25×, −14 LUFS. Muzyka: ElevenLabs Music, utwór `zt231-docisk`, cięcia w `muzyka.json`, montaż `wideo/scripts/zt-dzwiek.py`. Efekty: ElevenLabs (`../zt-efekty/`, `../zt231-*/efekty/`, `../zt111-dioda/efekty/`, `../opaski-efekty/`).
**Render:** kompozycja z `wideo/src/zt231/Seria.ts`; podgląd: `./scripts/zt-podglad.sh Blado <katalog>`, potem `SERWIS=<paczka> node scripts/zt-kadry.mjs zt111-blado-z-jednej-strony <wynik.jpg> <klatki>`.
**Źródła:** [ZT111 User Guide](https://docs.zebra.com/us/en/printers/industrial/zt111-industrial-printer-user-guide.html) (Zebra) oraz ustalenia z briefu serii.

## Pomysł na ruch (ten sam styl, własny motyw)

- motyw: dwie strony kadru. Lewa połowa obrazu to lewa strona etykiety i ścianka drukarki, prawa to prawa strona i dźwignia,
- przy obu brzegach kadru stoją złote słupy: wysokość słupa to nacisk z tej strony, potem pozycja pokrętła,
- gdy głowica dociska nierówno, przechyla się głowica, słupy i cały kadr,
- kadr dzieli się na pół tam, gdzie mowa o dwóch pokrętłach i dwóch stronach wydruku,
- „na zapas”: słupy rosną ponad kadr, czerwienieją i ściskają obraz jak prasa,
- finał: równe słupy łączy linia od brzegu do brzegu, a z tej linii kadr zalewa się zielenią.

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZT111 drukuje blado z jednej strony etykiety? | makro etykiety bladej z lewej, złota linia dzieli kadr, połowy się rozsuwają, za nimi drukarka; czerwień z bladego miejsca, BLADO, etykieta z podpisami „blado” i „wyraźnie” |
| 0:04,5 | To znak, że głowica dociska nierówno. Z jednej strony mocniej, z drugiej słabiej. | głowica opada i przechyla się, kadr razem z nią, słupy „mocniej” i „słabiej” |
| 0:09,5 | Otwórz pokrywę. Docisk ustawiasz dwoma żółtymi pokrętłami. Wewnętrzne jest przy ściance, a zewnętrzne przy dźwigni. | pokrywa, dwa pokrętła, kadr dzieli się na pół: z lewej wewnętrzne, z prawej zewnętrzne |
| 0:16,5 | Zacznij od szerokości etykiet. Dziewięć centymetrów i więcej? Ustaw oba na dwa. | miarka pod etykietą „9 cm i więcej”, linie od słupów do pokręteł, oba słupy na 2 |
| 0:21,5 | Im węższe etykiety, tym wyżej wewnętrzne, a niżej zewnętrzne. Przy pięciu centymetrach ustaw trzy i jeden. | etykieta zwęża się do 5 cm, lewy słup w górę do 3, prawy w dół do 1 |
| 0:28,5 | Teraz wydrukuj etykietę. Blado po lewej? Przekręć wewnętrzne o jedną pozycję wyżej. Blado po prawej? Zewnętrzne. | wydruk próbny, dwie połowy kadru: po każdej stronie blady druk, słup rośnie ze strzałką, pokrętło o jedną pozycję (2 → 2,5) i czysty druk |
| 0:36 | Nie dokręcaj na zapas. Zbyt mocny docisk szybciej zużywa głowicę. | słupy czerwienieją i ściskają kadr, w szczelinie pasek głowicy z rysami |
| 0:40 | Druk jest równy od brzegu do brzegu? Gotowe. | równe słupy, linia między nimi, zieleń z linii, GOTOWE |
| 0:43,5 | Dalej blado? Wyczyść głowicę. Jeśli to nie pomoże, zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | bladość wraca, czyszczenie zimnej głowicy alkoholem izopropylowym, plansza serwisu |

## Fakty

- docisk ustawiają dwa pokrętła: wewnętrzne przy ściance (lewa strona etykiety), zewnętrzne przy dźwigni (prawa strona),
- etykiety 9 cm i szersze: oba na 2; 5 cm: wewnętrzne 3, zewnętrzne 1,
- blado po lewej: wewnętrzne o jedną pozycję wyżej; blado po prawej: zewnętrzne,
- zbyt mocny docisk skraca życie głowicy,
- czyszczenie: głowica zimna, alkohol izopropylowy.

## Tytuł i tagi

`tytul.txt`. Opis: `opis-youtube.txt`. Napisy: `napisy-pl.srt`.

**YouTube:** opublikowany 20.12.2026: https://youtu.be/z1OoFyh2lJE, miniatura: `miniatura.jpg` (zbliżenie pokręteł docisku i etykiety bladej z jednej strony).
