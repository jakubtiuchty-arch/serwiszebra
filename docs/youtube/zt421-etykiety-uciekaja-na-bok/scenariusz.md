# Zebra ZT421: etykiety uciekają na bok

**Zlecenie:** Jakub, 20.12.2026 – seria „jedna usterka = jeden film” na ZT411 i ZT421 (port filmu `zt231-etykiety-uciekaja-na-bok`).
**Dlaczego ta usterka:** etykiety zjeżdżają w lewo albo w prawo i wydruk wychodzi krzywo; najczęściej winna jest odsunięta prowadnica, odrywanie w złą stronę albo nierówny docisk głowicy. Krzywo zamontowana głowica lub wałek to już naprawa w serwisie.
**Format:** 48.0 s, 1920×1080, 60 kl./s, kompozycja `zt421-etykiety-uciekaja-na-bok` (`wideo/src/zt411/Bok.tsx`, eksport `Zt421EtykietyUciekajaNaBok`, wspólny zestaw `wideo/src/zt411/Zestaw.tsx`, model `wideo/src/zt411/model.ts` w wersji `'ZT421'`). Ta sama choreografia co ZT411 (`zt411-etykiety-uciekaja-na-bok`); ZT421 jest szersza (etykiety 10,6 cm, komora szersza o 6,7 cm).
**Lektor:** `lektor.mp3` (gotowy). Muzyka: utwór `bok` (120 BPM, gra pełno do 48 s i urywa się), cięcia w `muzyka.json` (`[[0.0, 0], [4.5, 4], [9.5, 10], [15.5, 16], [20.0, 20], [24.5, 24], [28.5, 28], [32.5, 32], [35.0, 36]]`, cisza [[33.14, 33.46]]), montaż `wideo/scripts/zt-dzwiek.py <katalog utworów> zt421-etykiety-uciekaja-na-bok`. Każda scena zaczyna się na mocnej mierze; krótka cisza tuż przed zielonym „PROSTO”; ostatni odcinek kończy się naturalnym końcem utworu pod planszą końcową. Efekty: `../zt231-*/efekty/`, `../zt-efekty/`, `../zt111-dioda/efekty/`, `../opaski-efekty/`.
**Render:** `wideo/scripts/zt-podglad.sh zt411/Bok <katalog>`, potem `zt231-render.sh <paczka> <katalog gotowych> zt421-etykiety-uciekaja-na-bok zebra-zt421-etykiety-uciekaja-na-bok` (albo całość: `zt-final.sh <katalog> <gotowe> zt411/Bok`); podgląd: `SERWIS=<paczka> FILM=zt421-etykiety-uciekaja-na-bok ./scripts/zt231-arkusz.sh <arkusz.jpg> 30`.
**Źródła:** ZT411/ZT421 User Guide (Zebra): Loading the Media (prowadnica ma tylko dotykać krawędzi), Removing the labels in Tear-Off mode („Pull down and to the left”), Adjusting the Printhead Pressure (pokrętła wewnętrzne 1 i zewnętrzne 2, skala 1–4, ustawienia startowe, „Shifts left while printing / Shifts right while printing”).

## Pomysł na ruch: ucieczka w bok

- cały kadr zjeżdża w tę stronę, w którą uciekają etykiety: każda scena wyjeżdża w bok, a następna wjeżdża za nią,
- na początku każda etykieta wychodzi bardziej w lewo, kadr przesuwa się za nimi, czerwona linia pokazuje, gdzie powinna iść krawędź; „W BOK” na żółtym,
- prowadnica: drukarka bez obudowy, głowica z belką odjeżdżają w górę, pas jeździ w luzie na boki, prowadnica dosuwa się, aż tylko dotyka krawędzi; zielona linia biegnie wzdłuż krawędzi,
- odrywanie: zielone strzałki w dół i w lewo, oderwana etykieta odlatuje w tę stronę; szarpnięcie w prawo zmienia tło na czerwone, obudowa odlatuje i z góry widać, że cały pas stoi obok białej linii,
- docisk: żółte tło, pokrętła wyskakują po kolei (wewnętrzne przy ściance, zewnętrzne bliżej drzwi),
- „w lewo › zewnętrzne › o pozycję wyżej” i „w prawo › wewnętrzne › o pozycję wyżej”: płytka rośnie słowo po słowie, pokrętło obraca się o pół działki, a cyfry skali (start 3 i 2 (etykiety szersze niż 102 mm)) pokazują nowe ustawienie; czerwona linia krawędzi zmienia się w zieloną, gdy pas wraca na miejsce,
- kilka etykiet z góry: wahania maleją, krawędź trafia w linię, obudowa wraca, „PROSTO” na zielonym, kadr staje na osi,
- na końcu żółte tło: głowica skręca się względem czerwonej linii, potem odjeżdża i widać wałek, którego prawy koniec nie siedzi na miejscu.

## Sceny

| Czas | Lektor |
|---|---|
| 0:00 | Czy etykiety w twojej drukarce Zebra ZT421 uciekają na bok? |
| 0:04,5 | Najpierw prowadnica. Dosuń ją tak, żeby tylko dotykała krawędzi etykiet. |
| 0:09,5 | Potem odrywanie. Ciągnij etykietę w dół i w lewo. Szarpnięcie w prawo przesuwa cały pas. |
| 0:15,5 | Dalej uciekają? Wyrównaj docisk głowicy dwoma żółtymi pokrętłami. |
| 0:20 | Etykiety jadą w lewo? Zwiększ docisk na zewnętrznym pokrętle o jeden. |
| 0:24,5 | Jadą w prawo? Zwiększ docisk na wewnętrznym, tym przy ściance. |
| 0:28,5 | Po każdej zmianie wydrukuj kilka etykiet i sprawdź krawędź. |
| 0:32,5 | Etykiety idą prosto? Gotowe. |
| 0:35 | Nic nie pomaga? Głowica albo wałek mogą być krzywo zamontowane. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. |

## Fakty (ZT411/ZT421 User Guide)

- prowadnicę dosuwa się, aż tylko dotyka krawędzi etykiet (nie może ich ściskać),
- w trybie odrywania etykietę ciągnie się w dół i w lewo,
- docisk głowicy ustawia się dwoma pokrętłami: wewnętrznym (1, przy ściance) i zewnętrznym (2); skala od 1 do 4, ustawienie startowe zależy od szerokości etykiet (ZT421: 3 i 2 (etykiety szersze niż 102 mm)),
- etykiety jadą w lewo → zwiększ zewnętrzne o jedną pozycję (albo zmniejsz wewnętrzne); jadą w prawo → zwiększ wewnętrzne o jedną pozycję (albo zmniejsz zewnętrzne),
- w filmie jedna pozycja to pół działki skali (np. z 1 na 1,5); tak samo pokazuje to film o docisku z tej serii.

Czerwone, zielone i białe linie oraz strzałki to grafika objaśniająca, nie część drukarki. Cyfry skali unoszące się wokół pokrętła to pomoc w filmie; na drukarce oznaczenia 1–4 są na samym pokrętle.

## Tytuł i tagi

`tytul.txt`. Opis: `opis-youtube.txt`. Napisy: `napisy-pl.srt`.
