# Zebra ZT421 zostawia cienkie, ukośne kreski na etykietach: marszczy się taśma

**Zlecenie:** Jakub, 20.12.2026 – seria „jedna usterka = jeden film” na ZT411 i ZT421 (port filmu `zt231-kreski`).
**Dlaczego ta usterka:** cienkie, ukośne szare linie na etykietach to w instrukcji objaw pomarszczonej taśmy barwiącej; przyczyny i kolejność kroków są te same co w ZT231, inna jest budowa drukarki (taśma zakładana z boku na dwa trzpienie, docisk dwoma żółtymi pokrętłami, prowadnica przy krawędzi etykiet).
**Format:** 57 s, 1920×1080, 60 kl./s, kompozycja `zt421-kreski` (`wideo/src/zt411/Kreski.tsx`, eksport `Zt421Kreski`, wspólny zestaw `wideo/src/zt411/Zestaw.tsx`, model `wideo/src/zt411/model.ts` w wersji `'ZT421'` z częściami serii; taśma 11,6 cm, etykieta 10,6 cm). Ta sama choreografia co ZT411 (`zt411-kreski`), kadry ogólne odsunięte o szerokość drukarki, inne liczby na pokrętłach docisku.
**Lektor:** `lektor.mp3` (gotowy). Muzyka: utwór `kreski`, cięcia w `muzyka.json` (przygaszenie pod pęknięciem kadru w 1. scenie, cisza 43,5–45,5 s na „Dalej się marszczy?”, muzyka wraca na „wałek”), montaż `wideo/scripts/zt-dzwiek.py <katalog utworów> zt421-kreski`. Efekty: `../zt231-*/efekty/`, `../zt-efekty/`, `../opaski-efekty/`.
**Render:** `wideo/scripts/zt-podglad.sh zt411/Kreski <katalog>`, potem `zt231-render.sh <paczka> <katalog gotowych> zt421-kreski zebra-zt421-kreski` (albo całość: `zt-final.sh <katalog> <gotowe> zt411/Kreski`); podgląd: `SERWIS=<paczka> FILM=zt421-kreski ./scripts/zt231-arkusz.sh <arkusz.jpg> 30`.
**Źródła:** ZT411/ZT421 User Guide (Zebra): Troubleshooting – Printing or Print Quality Issues („Fine, angular gray lines on blank labels” → Wrinkled ribbon), Loading the Ribbon, Adjusting the Print Quality (Darkness, Print Speed), Adjusting Printhead Pressure, ustawienie prowadnicy etykiet.

## Pomysł na ruch

Jeden motyw: **ukośne kreski tną kadr**. Te same kreski, które psują etykietę, rozcinają obraz pod kątem 63°.

- etykieta wychodzi z drukarki, na „cienkie, ukośne kreski” pojawiają się trzy kreski; na „kreski” kadr pęka wzdłuż nich: pasy obrazu zsuwają się w różne strony, cięcia żółte (ostrzeżenie),
- każda następna scena wchodzi pasami pod tym samym kątem: najpierw cienkie linie przecinają kadr, potem każda rozszerza się do sąsiadek,
- pionowy odcinek taśmy przed głowicą marszczy się na „marszczy”, kamera schodzi po nim na etykietę, na której fałdy zostają jako kreski,
- jedno ujęcie bez cięcia: pokrywa, obudowa odlatuje, stara pomarszczona taśma zjeżdża z trzpieni, nowa rolka i pusta gilza wjeżdżają i dobijają do ścianki, taśma przechodzi pod głowicą na gilzę, po kilku obrotach fałdy znikają, głowica opada,
- ekrany menu: Print Quality › Darkness w dół do najniższej wartości, przy której druk jest wyraźny, potem Print Speed niżej; obok wstęga etykiet: blednie przy za niskiej wartości, kreski schodzą z nowych etykiet,
- oba żółte pokrętła schodzą niżej (4 i 3,5 → 3 i 2 (etykieta 102 mm: ustawienie startowe 3 i 2)), kamera schodzi na równy wydruk,
- głowica i taśma odjeżdżają w górę, etykiety jeżdżą na boki, prowadnica dosuwa się, aż tylko dotyka krawędzi, i etykiety stają,
- pasy obrazu zjeżdżają się z obu stron w całość: gładka taśma, czysta etykieta, zielone koło z etykiety i „GOTOWE” za drukarką,
- następna etykieta znów z kreskami: kadr pęka drugi raz (cisza w muzyce), zostają same głowica i wałek dociskowy, rozsunięte; na „źle zamontowane” przekrzywiają się, czerwone koło z miejsca styku otwiera planszę końcową.

## Sceny

| Czas | Lektor |
|---|---|
| 0:00 | Czy twoja Zebra ZT421 zostawia na etykietach cienkie, ukośne kreski? |
| 0:05,5 | To marszczy się taśma barwiąca. Każda zmarszczka odbija się na etykiecie. |
| 0:10,5 | Otwórz pokrywę i załóż taśmę od nowa. Rolkę i pustą gilzę wsuń na trzpienie do samego końca. |
| 0:17 | Przeciągnij taśmę pod głowicą i nawiń ją na gilzę. Zrób kilka obrotów, aż będzie gładka i napięta. |
| 0:23,5 | Teraz temperatura druku. Ustaw najniższą, przy której druk jest wyraźny, i zwolnij drukowanie. |
| 0:29,5 | Docisk głowicy też zmniejsz do najniższego, przy którym druk jest równy. |
| 0:34 | Etykiety nie mogą jeździć na boki. Dosuń prowadnicę tak, żeby tylko dotykała ich krawędzi. |
| 0:40 | Taśma jest gładka, a etykieta czysta? Gotowe. |
| 0:43,5 | Dalej się marszczy? Głowica albo wałek dociskowy mogą być źle zamontowane. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. |

## Fakty

- objaw z instrukcji: „Fine, angular gray lines on blank labels” – przyczyna: pomarszczona taśma barwiąca (wrinkled ribbon),
- przyczyny według instrukcji: źle założona taśma (założyć od nowa), za wysoka temperatura druku (najniższe zaczernienie dające dobry wydruk; wolniejszy druk zwykle daje lepszą jakość), nierówny albo za mocny docisk głowicy (ustawić najmniejszy potrzebny), etykiety jeżdżą na boki (prowadnicę dosunąć, aż tylko dotyka krawędzi etykiet), głowica albo wałek dociskowy mogą być źle zamontowane (serwis),
- Darkness przyjmuje wartości 0,0–30,0 (w filmie przykład: 20 → 12, za blado, z powrotem 14), Print Speed w filmie 6 → 4 (zakres na ekranie 2–6),
- ścieżka w menu: Menu › Print › Print Quality › Darkness, potem Print Quality › Print Speed,
- liczby na pokrętłach są przykładem „najniższego docisku, przy którym druk jest równy” dla etykiet z filmu; startowe ustawienia z tabeli instrukcji podaje film o docisku (`zt421-docisk`).

## Tytuł i tagi

`tytul.txt`. Opis: `opis-youtube.txt`. Napisy: `napisy-pl.srt`.
