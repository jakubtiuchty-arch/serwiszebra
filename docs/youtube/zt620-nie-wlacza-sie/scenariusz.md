# Zebra ZT620 nie włącza się, ekran jest czarny: sprawdź drogę prądu

**Zlecenie:** seria „jedna usterka = jeden film” na ZT610 i ZT620.
**Dlaczego ta usterka:** zanim drukarka pojedzie do serwisu, warto sprawdzić przełącznik, oba końce kabla, gniazdko i listwę. To kilka minut, a część zgłoszeń „nie włącza się” kończy się właśnie tutaj.
**Format:** 58,5 s, 1920×1080, 60 kl./s, kompozycja `zt620-nie-wlacza-sie` (`wideo/src/zt610/Prad.tsx`, eksport `Zt620NieWlaczaSie`, wspólna choreografia dla obu modeli (ZT620 jest szersza, więc kadry ogólne są dalsze); zestaw `wideo/src/zt610/Zestaw.tsx`, model `wideo/src/zt610/model.ts`). Punkt wyjścia: film ZT411 (`wideo/src/zt411/Prad.tsx`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-podglad.sh zt610/Prad <katalog>`, potem `zt231-render.sh <paczka> <katalog gotowych> zt620-nie-wlacza-sie zebra-zt620-nie-wlacza-sie` (albo całość: `zt-final.sh <katalog> <gotowe> zt610/Prad`). Lista filmów serii: `ZT_KAT=zt610 node scripts/zt-seria.mjs`.
**Źródła:** docs.zebra.com, „ZT610/ZT620 Industrial Printer with Color Touch Display User Guide”: podłączenie zasilania, Indicator Lights, rozwiązywanie problemów (wszystkie diody świecą, a ekran jest pusty; drukarka zawiesza się przy starcie).

## Pomysł na ruch

- motyw: prąd to jedna żółta linia w ciemnym świecie; biegnie w kablu, staje tam, gdzie coś ją przerywa, a gdy dojdzie do drukarki, robi się jasno,
- na ZT620 gniazdo zasilania jest pod przełącznikiem: linia wychodzi z gniazda w górę i czeka tuż pod przełącznikiem; kreska ją łączy, kółko rozłącza,
- sceny 1–4 to jedno ujęcie: kabel, front, tył, wtyczki, gniazdko, lampka; światło zmienia się tylko kołem z przełącznika albo z żarówki,
- 24,5 s: listwa jest przerwą na drodze; linia próbuje przejść i się cofa, a po usunięciu listwy biegnie prosto do drukarki,
- 29,5 s: diody 2 s na żółto, potem sam zielony STATUS i ekran startowy, na końcu zielony kadr i GOTOWE,
- 34,0 s: przyczyna i skutek w jednym kadrze: z przodu panel, w okrągłym podglądzie przełącznik z tyłu; obręcz podglądu żółknie, gdy wraca prąd,
- 39,5 s: obudowa zostaje zamknięta, wnętrze jest tylko schematem na boku drukarki; linia cofa się między miejscami, nie znika,
- 46,0 s: osłona się zatrzaskuje, a ta sama linia rysuje znak napięcia,
- nic nie mruga: linia gaśnie, bo ogon dogania głowę albo robi się coraz cieńsza; części wjeżdżają i zjeżdżają.

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00,0 | Czy twoja Zebra ZT620 nie włącza się, a ekran jest czarny? | kamera leci za żółtą linią prądu w kablu; linia staje przy wtyczce i gaśnie, drukarka stoi w ciemności, żadna dioda nie świeci, wielkie słowo CIEMNO; zbliżenie „czarny ekran” |
| 0:04,5 | Zacznij od prądu. Z tyłu drukarki jest przełącznik. Kreska znaczy: włączona. Kółko znaczy: wyłączona. | obrót na tył, podpis „przełącznik”; kreska: linia łączy się z przełącznikiem, robi się jasno, wielkie I, „włączona”; kółko: linia się cofa, znowu ciemno, wielkie O, „wyłączona” |
| 0:12,0 | Wyłącz drukarkę i wyjmij kabel z obu stron. Potem wciśnij go do końca: najpierw w drukarkę, później w gniazdko. | „najpierw wyłącz”, „wyjmij z obu stron”: wtyczka wychodzi z drukarki i z gniazdka, linia gaśnie; „wciśnij do końca”, „najpierw drukarka” (ostatnie 1,5 cm z uderzeniem), „potem gniazdko” |
| 0:19,0 | Sprawdź samo gniazdko. Podłącz do niego coś, co na pewno działa, na przykład lampkę. | wtyczka wychodzi, „samo gniazdko”; wchodzi wtyczka lampki, linia biegnie do żarówki i od lampki robi się jasno: „coś, co na pewno działa”, „na przykład lampka” |
| 0:24,5 | Masz listwę albo przedłużacz? Omiń je i podłącz drukarkę prosto do ściany. | kabel idzie przez listwę, linia w niej staje i się cofa (podpis „listwa”); listwa odjeżdża: „bez listwy”, wtyczka leci do ściany: „prosto do ściany”, linia biegnie do przełącznika |
| 0:29,5 | Włącz drukarkę. Zapalają się diody, a po chwili ekran? Gotowe. | przełącznik na kreskę; pięć diod: STATUS zielony, reszta 2 s na żółto; zostaje STATUS i rusza ekran startowy, potem ekran główny: zielony kadr, wielkie słowo GOTOWE, drukarka drukuje |
| 0:34,0 | Świecą wszystkie diody, a ekran jest pusty? Wyłącz drukarkę i włącz ją jeszcze raz. | znowu ciemno: „świecą wszystkie diody” i „pusty ekran” obok panelu; w okrągłym podglądzie widać tył: „wyłącz” (kółko, diody gasną), „włącz jeszcze raz” (kreska, po obręczy przebiega prąd, diody wracają); ekran główny, robi się jasno, „znowu działa”, drukarka drukuje |
| 0:39,5 | Dalej nic? W środku mógł poluzować się kabel panelu. Mógł też zepsuć się zasilacz albo płyta główna. | drukarka z lewej strony, zamknięta; na boku prosty schemat: linia dochodzi do miejsca, o którym mowa, i tam się urywa: „kabel panelu”, „zasilacz”, „płyta główna” |
| 0:46,0 | Nie otwieraj elektroniki, bo w środku jest wysokie napięcie. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | „nie otwieraj”: lewa osłona odchyla się i od razu zatrzaskuje; linia prądu rysuje znak ostrzegawczy, „wysokie napięcie”; plansza końcowa z adresem |

## Fakty

- przełącznik: kreska (I) = włączona, kółko (O) = wyłączona; zasilanie 100–240 V,
- po włączeniu STATUS świeci na zielono, pozostałe diody 2 s na żółto, potem zostaje zielony STATUS,
- świecą wszystkie diody, a ekran jest pusty: drukarka się zablokowała; wyłącz i włącz, a gdy to wraca, serwis,
- drukarka zawiesza się przy starcie: możliwe uszkodzenie płyty głównej,
- instrukcja nie podaje kolorów diod przy zablokowanej drukarce: w filmie świecą tak jak przy starcie (STATUS na zielono, reszta na żółto),
- w scenie 7 start drukarki jest skrócony: diody świecą na żółto ok. 1,3 s zamiast 2 s,
- schemat w scenie 8 jest umowny: nie pokazuje prawdziwego położenia zasilacza, płyty głównej ani kabla panelu,
- gniazdko, lampka i listwa są tylko tłem czynności.

## Tytuł i tagi

`tytul.txt`, `opis-youtube.txt`. Napisy: `napisy-pl.srt`.
