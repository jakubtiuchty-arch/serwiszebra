# Zebra ZT421 „Head Over Temp”: głowica za gorąca

**Zlecenie:** Jakub, 20.12.2026 – seria „jedna usterka = jeden film” na ZT411 i ZT421 (port filmu `zt231-head-over-temp`).
**Dlaczego ta usterka:** drukarka staje w połowie pracy i świeci na żółto; głowica przegrzewa się, gdy drukarka nie ma czym oddychać, w pomieszczeniu jest za gorąco albo druk jest za szybki i za ciemny.
**Format:** 55 s, 1920×1080, 60 kl./s, kompozycja `zt421-head-over-temp` (`wideo/src/zt411/Goraco.tsx`, eksport `Zt421HeadOverTemp`, wspólny zestaw `wideo/src/zt411/Zestaw.tsx`, model `wideo/src/zt411/model.ts` w wersji `'ZT421'` z częściami serii). Ta sama choreografia co ZT411 (`zt411-head-over-temp`); ZT421 jest szersza (ogólne ujęcia odsunięte o 12 %, zbliżenia samej głowicy o 38 %, bo jej pasek jest dłuższy).
**Lektor:** `lektor.mp3` (gotowy). Muzyka: utwór `temperatura`, cięcia w `muzyka.json`: od 0 utwór leci od początku, w chwili zatrzymania drukarki (2,56–3,56 s) muzyka milknie na sekundę; od 0:43,5 (komunikat wraca przy chłodnej głowicy) ostatni odcinek utworu od 50 s do naturalnego końca. Montaż `wideo/scripts/zt-dzwiek.py <katalog utworów> zt421-head-over-temp`.
**Render:** `wideo/scripts/zt-podglad.sh zt411/Goraco <katalog>`, potem `zt231-render.sh <paczka> <katalog gotowych> zt421-head-over-temp zebra-zt421-head-over-temp` (albo całość: `zt-final.sh <katalog> <gotowe> zt411/Goraco`); podgląd: `SERWIS=<paczka> FILM=zt421-head-over-temp ./scripts/zt231-arkusz.sh <arkusz.jpg> 30`.
**Źródła:** ZT411/ZT421 User Guide (Zebra): Indicator Lights, Alerts and Error Messages (Printhead over temperature), Site Requirements (Space, Operating Temperature), Print › Print Quality (Darkness, Print Speed).

## Pomysł na ruch (jak w ZT231)

- motyw: kadr jest termometrem. Tło to poziome warstwy ciepła od błękitu po pomarańcz; podnoszą się, gdy robi się gorąco, i opadają, gdy drukarka stygnie,
- gdy robi się goręcej, następna scena wjeżdża od dołu; gdy chłodniej – od góry,
- otwarcie: etykiety lecą coraz szybciej, warstwy rosną, drukarka staje, żółty zalewa kadr od dołu; za drukarką „ZA GORĄCO”, podpis „STATUS na żółto” przy diodzie,
- brązowy pasek grzejny pod głowicą (widok od spodu) żarzy się tymi samymi warstwami i stygnie razem z tłem; znaki pauzy i ostrzeżenia obok napisów,
- wolne miejsce: na podłodze rysuje się przerywany obrys tuż przy drukarce (ciasno, ciepło rośnie), potem obrys rozsuwa się strzałkami na wszystkie strony i ciepło opada; „nic pod drukarką” ze znakiem 2D (drukarka na stosie, przekreślona). Zamiast kartonów i ściany z ZT231 – tylko schemat na podłodze, bez wymyślonej scenerii,
- 40 stopni: tło staje się termometrem z podziałką przy prawym brzegu, poziom i liczba jadą do 40 °C,
- menu: plansze ekranu ZT411 (Print › Print Quality › Print Speed 6 → 3, potem Darkness 20 → 12, za jasno, więc 14); obok jedzie pionowa wstęga etykiet, która zwalnia i jaśnieje,
- STATUS zielony: zielony podnosi się od dołu jak słupek termometru, za drukarką „GOTOWE”,
- na koniec komunikat wraca, a głowica od spodu jest zimna (błękit) – stąd do serwisu.

## Sceny

| Czas | Lektor |
|---|---|
| 0:00 | Czy twoja Zebra ZT421 stanęła w połowie pracy i świeci na żółto? |
| 0:05 | Na ekranie jest komunikat „Head Over Temp”. Głowica jest za gorąca, więc drukarka zrobiła przerwę. |
| 0:11 | Poczekaj i nie dotykaj głowicy, bo może poparzyć. Kiedy ostygnie, drukarka sama ruszy dalej. |
| 0:16,5 | Komunikat wraca? Daj drukarce powietrze. Zostaw wolne miejsce z każdej strony i nic pod nią nie wkładaj. |
| 0:23 | W pomieszczeniu może być najwyżej czterdzieści stopni. |
| 0:26,5 | Potem zwolnij drukowanie. Wejdź w Menu, Print, Print Quality, Print Speed i wybierz mniejszą liczbę. |
| 0:34 | Sprawdź też Darkness, czyli temperaturę druku. Ustaw najniższą, przy której druk jest wyraźny. |
| 0:40 | STATUS znowu jest zielony? Drukuj dalej. |
| 0:43,5 | Komunikat wraca, chociaż głowica jest chłodna? Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. |

## Fakty

- diody: przegrzana głowica = tylko STATUS świeci na żółto („STATUS light steady yellow. The printhead is over temperature”),
- alert: „Head Over Temp – Printhead is too hot. All printing is halted.” (żółty, tekst jak w ZT231),
- „Allow the printer to cool. Printing automatically resumes when the printhead elements cool… If this error persists, consider changing where the printer is located or using a slower print speed.”,
- „HOT SURFACE: The printhead may be hot enough to cause severe burns”,
- miejsce: „To allow for proper ventilation and cooling, leave open space on all sides of the printer”; „nic pod nią nie wkładaj” – z tekstu lektora (w instrukcji nie ma osobnego zdania), w filmie tylko znak 2D,
- temperatura pracy: Thermal Transfer 5–40 °C, Direct Thermal 0–40 °C,
- Print Speed: 2–6 ips, „Slower print speeds typically yield better print quality”; Darkness: 0,0–30,0, „Set the print darkness to the lowest setting that provides good print quality”; ścieżka Menu › Print › Print Quality,
- wartości na ekranie (6,0 → 3,0 i 20,0 → 14,0) są przykładowe.

## Tytuł i tagi

`tytul.txt`. Opis: `opis-youtube.txt`. Napisy: `napisy-pl.srt`.
