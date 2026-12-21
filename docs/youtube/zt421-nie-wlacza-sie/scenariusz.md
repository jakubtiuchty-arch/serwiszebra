# Zebra ZT421 nie włącza się, ekran jest czarny

**Zlecenie:** Jakub, 20.12.2026 – seria „jedna usterka = jeden film” na ZT411 i ZT421 (port filmu `zt231-nie-wlacza-sie`).
**Dlaczego ta usterka:** czarny ekran nie podaje żadnego komunikatu, więc nie wiadomo, od czego zacząć; pierwsze, co da się sprawdzić samemu, to droga prądu do drukarki.
**Format:** 52,5 s, 1920×1080, 60 kl./s, kompozycja `zt421-nie-wlacza-sie` (`wideo/src/zt411/Prad.tsx`, eksport `Zt421NieWlaczaSie`, wspólny zestaw `wideo/src/zt411/Zestaw.tsx`, model `wideo/src/zt411/model.ts` w wersji `'ZT421'`). Ta sama choreografia co ZT411 (`zt411-nie-wlacza-sie`); ZT421 jest szersza (kadry ogólne odsunięte, środek przesunięty o połowę różnicy szerokości).
**Lektor:** `lektor.mp3` (gotowy). Muzyka: utwór `zasilanie`, cięcia w `muzyka.json` (pełne wejście utworu pod zapalenie diod, cicha część pod „Dalej nic?”, ostatni odcinek kończy się naturalnym wygaszeniem utworu), montaż `wideo/scripts/zt-dzwiek.py <katalog utworów> zt421-nie-wlacza-sie`.
**Render:** `wideo/scripts/zt-podglad.sh zt411/Prad <katalog>`, potem `zt231-render.sh <paczka> <katalog gotowych> zt421-nie-wlacza-sie zebra-zt421-nie-wlacza-sie` (albo całość: `zt-final.sh <katalog> <gotowe> zt411/Prad`); podgląd: `SERWIS=<paczka> FILM=zt421-nie-wlacza-sie ./scripts/zt231-arkusz.sh <arkusz.jpg> 30`.
**Źródła:** ZT411/ZT421 User Guide (Zebra): złącza z tyłu drukarki, włącznik, diody po włączeniu.

## Pomysł na ruch (jak w ZT231)

Jeden motyw: żółta linia prądu w ciemnym świecie. Tam, gdzie jest przerwa, linia staje.

- linia biegnie kablem od gniazdka i gaśnie tuż przed drukarką; „CIEMNO” nad zgaszoną drukarką,
- z tyłu drukarki linia przechodzi przez gniazdo zasilania i czeka nad przełącznikiem (w modelu ZT411 gniazdo jest nad przełącznikiem, odwrotnie niż w ZT231): przy kresce przechodzi dalej i kadr jaśnieje (wielkie „I”), przy kółku cofa się i kadr ciemnieje (wielkie „O”),
- kabel zasilania schodzi za wtyczką pionowo w dół obok płyty złącz, żeby nie zasłaniał przełącznika,
- linia znika, gdy wtyczki wychodzą z obu stron, i wraca dopiero po wciśnięciu ostatniej,
- w gniazdku sprawdza ją lampka: linia dochodzi do żarówki i światło lampki zalewa kadr,
- w listwie ginie; listwa odjeżdża, a linia idzie prosto ze ściany do przełącznika,
- po włączeniu światło zalewa kadr od przełącznika: diody zapalają się według instrukcji, po nich ekran startowy i ekran główny; zieleń od diody STATUS, „GOTOWE”,
- znowu ciemno: obudowa się rozsuwa (lewa osłona kolumny unosi się), linia biegnie po ściance oddzielającej elektronikę od komory etykiet i urywa się kolejno przed trzema piktogramami: wtyczka (kabel panelu), błyskawica (zasilacz), układ scalony (płyta główna),
- obudowa się zatrzaskuje, a ta sama linia rysuje znak ostrzegawczy; znak zwija się w punkt, z którego otwiera się scena końcowa.

Dołożone tylko w tym filmie (w `Prad.tsx`, nie w modelu ani w dodatkach serii): nić prądu, druga wtyczka w ścianie, lampka z kablem, listwa z kablem. Piktogramy i znak to umowne nakładki, nie wygląd części drukarki.

## Sceny

| Czas | Lektor |
|---|---|
| 0:00 | Czy twoja Zebra ZT421 nie włącza się, a ekran jest czarny? |
| 0:04 | Zacznij od prądu. Z tyłu drukarki jest przełącznik. Kreska znaczy: włączona. Kółko znaczy: wyłączona. |
| 0:11 | Wyłącz drukarkę i wyjmij kabel z obu stron. Potem wciśnij go do końca: najpierw w drukarkę, później w gniazdko. |
| 0:18 | Sprawdź samo gniazdko. Podłącz do niego coś, co na pewno działa, na przykład lampkę. |
| 0:23 | Masz listwę albo przedłużacz? Omiń je i podłącz drukarkę prosto do ściany. |
| 0:28 | Włącz drukarkę. Zapalają się diody, a po chwili ekran? Gotowe. |
| 0:33 | Dalej nic? W środku mógł poluzować się kabel panelu. Mógł też zepsuć się zasilacz albo płyta główna. |
| 0:40 | Nie otwieraj elektroniki, bo w środku jest wysokie napięcie. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. |

## Fakty

- przełącznik i gniazdo zasilania są z tyłu drukarki; tył w modelu jest uproszczony (płyta złącz: przełącznik, gniazdo zasilania, Ethernet, USB, port szeregowy), więc z bliska pokazujemy tylko te elementy,
- kreska (I) = włączona, kółko (O) = wyłączona,
- po włączeniu pozostałe diody świecą przez 2 s na żółto, potem zostaje STATUS i pojawia się ekran główny (sekwencja `poWlaczeniu` z zestawu serii),
- wnętrze (kabel panelu, zasilacz, płyta główna) pokazane umownie piktogramami: model nie ma elektroniki.

## Tytuł i tagi

`tytul.txt`. Opis: `opis-youtube.txt`. Napisy: `napisy-pl.srt`.
