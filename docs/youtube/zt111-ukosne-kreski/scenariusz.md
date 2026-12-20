# Zebra ZT111 zostawia ukośne kreski na etykietach

**Zlecenie:** Jakub, 19.12.2026 – seria „jedna usterka = jeden film” (ZT231 i ZT111).
**Dlaczego ta usterka:** cienkie ukośne kreski wyglądają jak wada głowicy, a powstają przez zmarszczki na taśmie barwiącej. Zwykle wystarczy założyć taśmę od nowa i poprawić ustawienia.
**Format:** 56 s, 1920×1080, 60 kl./s, kompozycja `zt111-ukosne-kreski` (`wideo/src/zt231/Ukosne.tsx`, model wspólny `model.ts` w wersji `'ZT111'`, zestaw ruchów `Zestaw.tsx`).
**Lektor:** ElevenLabs „Piotr”, eleven_v4, 1,25×, −14 LUFS. Muzyka: ElevenLabs Music, utwór `zt231-kreski`, cięcia w `muzyka.json`, montaż `wideo/scripts/zt-dzwiek.py`. Efekty: ElevenLabs (`../zt-efekty/`, `../zt231-*/efekty/`, `../zt111-dioda/efekty/`, `../opaski-efekty/`).
**Render:** kompozycja z `wideo/src/zt231/Seria.ts`; podgląd: `./scripts/zt-podglad.sh Ukosne <katalog>`, potem `SERWIS=<paczka> node scripts/zt-kadry.mjs zt111-ukosne-kreski <wynik.jpg> <klatki>`.
**Źródła:** [ZT111 User Guide](https://docs.zebra.com/us/en/printers/industrial/zt111-industrial-printer-user-guide.html) (Zebra) oraz ustalenia z briefu serii.

## Pomysł na ruch (ten sam styl, własny motyw)

- motyw: skos fałdy. Nowa scena wchodzi ukośnymi pasami, które otwierają się falą od lewej, pod tym samym kątem co zmarszczka na taśmie,
- tam, gdzie dwie rzeczy mają być ustawione razem (dwa trzpienie, okno sterownika i wydruk), kadr dzieli jedna ukośna linia,
- taśma działa jak stempel: pomarszczona opada na czystą etykietę i zostawia kreski, na końcu gładka zostawia czysty druk,
- nawijanie widać na wprost: fałdy na taśmie wygładzają się z każdym obrotem.

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZT111 zostawia na etykietach cienkie, ukośne kreski? | lot nad wychodzącymi etykietami z kreskami, odjazd do drukarki, czerwień ukośnymi pasami, UKOŚNE KRESKI |
| 0:05 | To marszczy się taśma barwiąca. Każda zmarszczka odbija się na etykiecie. | żółty kadr, taśma marszczy się w powietrzu, opada na etykietę jak stempel, „zmarszczka” i „kreska” |
| 0:10 | Otwórz pokrywę i załóż taśmę od nowa. Rolkę i pustą gilzę wsuń na trzpienie do samego końca. | pokrywa, stara taśma schodzi z trzpieni, nowa rolka i pusta gilza dojeżdżają do ścianki |
| 0:16 | Przeciągnij taśmę pod głowicą i nawiń ją na gilzę. Zrób kilka obrotów, aż będzie gładka i napięta. | taśma idzie pod głowicą na gilzę, kamera staje na wprost, fałdy znikają z każdym obrotem |
| 0:22 | Wyciągnij końcówki obu trzpieni, aż klikną. Wąska taśma? Wciśnij obie. Zawsze tak samo. | kadr przecięty skosem: tylny i przedni trzpień, końcówki ruszają się zawsze razem |
| 0:28 | Teraz temperatura druku. W ustawieniach sterownika wybierz najniższą, przy której druk jest wyraźny. | okno ustawień sterownika, obok kolejne wydruki: −2, 0, +2, coraz wyraźniejsze |
| 0:33,5 | Etykiety nie mogą jeździć na boki. Dosuń prowadnicę do ich krawędzi i wyrównaj docisk głowicy. | etykiety i kadr kołyszą się na boki, prowadnica je zatrzymuje, oba pokrętła na 2 |
| 0:39,5 | Taśma jest gładka, a etykieta czysta? Gotowe. | ten sam stempel z gładką taśmą, czysta etykieta, zieleń, GOTOWE |
| 0:43 | Dalej się marszczy? Głowica albo wałek dociskowy mogą być źle zamontowane. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | głowica i wałek osobno, linie przerywane pokazują położenie równoległe, czerwone rzeczywiste, plansza serwisu |

## Fakty

- ukośne kreski to ślad zmarszczek na taśmie barwiącej,
- rolka i gilza na trzpieniach do samego końca, taśma napięta kilkoma obrotami gilzy,
- końcówki obu trzpieni ustawia się tak samo: wyciągnięte przy szerokiej taśmie, wciśnięte przy wąskiej,
- po otwarciu pokrywy głowica może być gorąca (podpis w scenie 4),
- wartości temperatury w oknie sterownika są przykładowe; okno jest celowo zwykłe, nie kopiuje programu Zebry,
- prowadnica ma dotykać krawędzi etykiet; pokrętła na 2 i 2 odpowiadają etykietom o szerokości 9 cm i większej.

## Tytuł i tagi

`tytul.txt`. Opis: `opis-youtube.txt`. Napisy: `napisy-pl.srt`.

**YouTube:** opublikowany 20.12.2026: https://youtu.be/xKFd-mGvT08, miniatura: `miniatura.jpg` (zbliżenie etykiet z ukośnymi białymi kreskami).
