# Zebra ZT230: komunikat ERROR CONDITION POWER SUPPLY

**Zlecenie:** seria „jedna usterka = jeden film” na ZT220 i ZT230.
**Dlaczego ta usterka:** drukarka zgłasza błąd zasilacza; część przyczyn da się sprawdzić samemu (gniazdko, kabel, miejsce wokół drukarki, oprogramowanie), a samego zasilacza nie wolno otwierać.
**Format:** 55,5 s, 1920×1080, 60 kl./s, kompozycja `zt230-blad-zasilania` (`wideo/src/zt231/Zasilanie200.tsx`, eksport `Zt230BladZasilania`, zestawy `Zestaw.tsx` i `Zestaw200.tsx`, model `model.ts` + `obudowa200.ts`, wersja `'ZT230'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> Zasilanie200`; lista filmów serii: `node scripts/zt-seria.mjs` (pisze `src/zt231/Seria.ts`).
**Źródła:** ZT220/ZT230 User Guide (Zebra): tylko opis przegrzanego zasilacza (STATUS miga na żółto) i dane zasilania; komunikatu ERROR CONDITION / POWER SUPPLY w tej instrukcji nie ma, jego treść pochodzi ze scenariusza lektora, a kroki naprawy z pliku FAKTY-ZT220-ZT230.md.

## Pomysł na ruch

- film prowadzi poziom napięcia: pięć szerokich słupków przez cały kadr, po jednym na każdą część zasilaną z zasilacza
- czerwone słupki skaczą nierówno, gdy zasilanie zawodzi; po wyłączeniu opadają do zera, po podłączeniu stają równo
- nowe sceny wchodzą na tych słupkach: odsłaniają się, gdy poziom rośnie albo opada
- te same słupki odliczają pięć sekund i pokazują pięć części drukarki
- zielone zalanie rośnie od diody STATUS pół sekundy po starcie sceny 8; na planszy serwisu poziom jest już równy

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZT230 pokazuje komunikat „Error Condition Power Supply”? | ZT230 i nierówne czerwone słupki u dołu kadru; na „pokazuje” rosną i zalewają cały kadr; zbliżenie ekranu ERROR CONDITION / POWER SUPPLY, „komunikat na ekranie” |
| 0:05,5 | To znaczy: błąd zasilania. Zasilacz jest w środku drukarki i daje prąd wszystkim jej częściom. | odjazd, BŁĄD ZASILANIA; słupki opadają i odsłaniają bok drukarki z umownym rysunkiem zasilacza, „zasilacz w środku drukarki”; pięć słupków z podpisami: głowica, silnik, ekran, czujniki, płyta główna |
| 0:11,5 | Wyłącz drukarkę i wyjmij kabel z gniazdka. Poczekaj pięć sekund i podłącz go z powrotem. | słupki zakrywają kadr, wyłącznik z tyłu, poziom spada do zera, „wyłącz drukarkę”; wtyczka wychodzi z gniazdka, słupki 1–5 odliczają pięć sekund; wtyczka wraca, poziom staje równo |
| 0:17 | Błąd wraca? Podłącz drukarkę do innego gniazdka, prosto do ściany, bez listwy i przedłużacza. | czerwone słupki i ten sam komunikat, „błąd wraca”; wtyczka przechodzi z listwy do gniazdka w ścianie, „prosto do ściany”; listwa odjeżdża, „bez listwy i przedłużacza” |
| 0:23 | Potem spróbuj innego kabla zasilającego. | zbliżenie gniazda w drukarce: stary kabel wychodzi, wchodzi nowy, jaśniejszy, „inny kabel zasilający” |
| 0:26 | Drukarka jest gorąca? Zostaw wolne miejsce z każdej strony i nic pod nią nie podkładaj. | czerwony kadr i GORĄCA, drukarka ściśnięta między klockami; klocki po bokach opadają, strzałki, „wolne miejsce z każdej strony”; podstawka znika, drukarka staje na podłodze, „nic pod drukarką” |
| 0:31,5 | Pomaga też nowsze oprogramowanie. Program do wgrywania znajdziesz na naszej stronie, w zakładce Sterowniki. | drukarka i monitor, słupki podnoszą się po kolei, „nowsze oprogramowanie”; strona sterowników na monitorze, „program do wgrywania”, „serwis-zebry.pl/sterowniki” |
| 0:37,5 | Na ekranie jest „Printer Ready”? Gotowe. | zielone słupki rosną od diody STATUS i zmieniają komunikat na PRINTER READY; GOTOWE, pięć podpisanych słupków stoi równo, druk etykiet |
| 0:41,5 | Błąd zostaje? Zasilacz trzeba wymienić. Nie otwieraj go, bo w środku jest wysokie napięcie. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | czerwone słupki wracają, „błąd zostaje”; bok drukarki: stary zasilacz wyjeżdża, wjeżdża nowy, „wymiana zasilacza”; „nie otwieraj zasilacza”, trójkąt ostrzegawczy, WYSOKIE NAPIĘCIE; plansza serwisu |

## Fakty

- komunikat dotyczy tylko ZT230, bo ZT220 nie ma ekranu; DO POTWIERDZENIA: dokładny tekst na ekranie (w instrukcji go nie znaleziono)
- kroki z pliku faktów: odłączenie na pięć sekund, inne gniazdko, inny kabel, aktualizacja, serwis; miejsce wokół drukarki jest z tekstu lektora
- DO POTWIERDZENIA: kolor diody STATUS przy tym komunikacie; w filmie świeci na czerwono, a lektor o diodzie nie mówi
- zasilacz jest pokazany jako umowny rysunek, bez wyglądu prawdziwej części
- wysokość słupków jest umowna, nie podaje wartości napięcia
- strona sterowników to prawdziwy zrzut serwis-zebry.pl/sterowniki
