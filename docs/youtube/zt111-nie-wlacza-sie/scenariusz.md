# Zebra ZT111 nie włącza się i nie świeci żadna dioda

**Zlecenie:** seria filmów o usterkach ZT111, jedna usterka = jeden film.
**Dlaczego ta usterka:** ZT111 nie ma ekranu, więc o braku prądu mówią tylko zgaszone diody.
**Format:** 53 s, 1920×1080, 60 kl./s, kompozycja `zt111-nie-wlacza-sie` (`wideo/src/zt231/Prad.tsx`, `Zt111NieWlaczaSie`; model wspólny `model.ts` w wersji `'ZT111'`).
**Lektor:** `lektor.mp3`, 1,25×, −14 LUFS. Muzyka: utwór „prad”, cięcia w `muzyka.json`, montaż w `wideo/scripts/zt-dzwiek.py`.
**Render:** `wideo/scripts/zt231-render.sh`; podgląd: `wideo/scripts/zt-podglad.sh Prad <katalog>`, potem `zt231-arkusz.sh` i `zt231-kadry.sh`.
**Źródła:** ZT111 User Guide (Zebra): złącza z tyłu drukarki, włącznik, diody po włączeniu.

## Pomysł na ruch

Jeden motyw: żółta linia prądu w ciemnym świecie. Tam, gdzie jest przerwa, linia staje.

- linia biegnie kablem od gniazdka i gaśnie tuż przed drukarką; „CIEMNO” nad zgaszoną drukarką,
- czeka pod przełącznikiem: przy kresce przechodzi dalej i kadr jaśnieje (wielkie „I”), przy kółku cofa się i kadr ciemnieje (wielkie „O”),
- znika, gdy wtyczki wychodzą z obu stron, i wraca dopiero po wciśnięciu ostatniej,
- w gniazdku sprawdza ją lampka: linia dochodzi do żarówki i światło lampki zalewa kadr,
- w listwie ginie; listwa odjeżdża, a linia idzie prosto ze ściany do przełącznika,
- po włączeniu światło zalewa kadr: nad panelem licznik „na żółto: 1 sekunda, 2 sekundy”, potem zostaje zielony STATUS i z niego wychodzi zielony kadr; „GOTOWE”,
- znowu ciemno: obudowa się rozsuwa, linia biegnie po gołej ściance i urywa się kolejno przed trzema piktogramami: wtyczka (kabel panelu), błyskawica (zasilacz), układ scalony (płyta główna),
- obudowa się zatrzaskuje, a ta sama linia rysuje znak ostrzegawczy; znak zwija się w punkt, z którego otwiera się scena końcowa.

Nowe w filmie (w `Prad.tsx`, nie w modelu): nić prądu, druga wtyczka w ścianie i kabel lampki, piktogramy i znak ostrzegawczy. Piktogramy i znak to umowne nakładki, nie wygląd części drukarki; elektronika z modelu jest w tym filmie ukryta.

## Sceny

| Czas | Lektor |
|---|---|
| 0:00 | Czy twoja Zebra ZT111 nie włącza się i nie świeci żadna dioda? |
| 0:04 | Zacznij od prądu. Z tyłu drukarki jest przełącznik. Kreska znaczy: włączona. Kółko znaczy: wyłączona. |
| 0:11 | Wyłącz drukarkę i wyjmij kabel z obu stron. Potem wciśnij go do końca: najpierw w drukarkę, później w gniazdko. |
| 0:18 | Sprawdź samo gniazdko. Podłącz do niego coś, co na pewno działa, na przykład lampkę. |
| 0:23 | Masz listwę albo przedłużacz? Omiń je i podłącz drukarkę prosto do ściany. |
| 0:28 | Włącz drukarkę. Diody świecą na żółto, a po dwóch sekundach zostaje zielony STATUS? Gotowe. |
| 0:34 | Dalej nic? W środku mógł poluzować się kabel panelu. Mógł też zepsuć się zasilacz albo płyta główna. |
| 0:40 | Nie otwieraj elektroniki, bo w środku jest wysokie napięcie. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. |

## Fakty (ZT111 User Guide)

- przełącznik i gniazdo zasilania są z tyłu drukarki, przełącznik nad gniazdem,
- kreska (I) = włączona, kółko (O) = wyłączona,
- po włączeniu STATUS świeci na zielono, a pozostałe diody przez 2 s na żółto; potem zostaje zielony STATUS.

## Tytuł

Zebra ZT111 nie włącza się i nie świeci żadna dioda

Opis: `opis-youtube.txt`. Napisy: `napisy-pl.srt`.

**Tagi:** zebra zt111 nie włącza się, zebra zt111 nie świeci, zebra zt111 brak zasilania, zebra zt111 nie uruchamia się, zebra zt111 zasilacz, zebra zt111 płyta główna, zebra zt111 przełącznik zasilania

**YouTube:** opublikowany 20.12.2026: https://youtu.be/rXfJKsxtggw, miniatura: `miniatura.jpg` (zbliżenie przełącznika i wtyczki zasilania).
