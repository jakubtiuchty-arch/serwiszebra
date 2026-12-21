# Zebra ZT421 „Head Open”, chociaż głowica jest zamknięta

**Zlecenie:** Jakub, 20.12.2026 – seria „jedna usterka = jeden film” na ZT411 i ZT421 (port filmu `zt231-head-open`).
**Dlaczego ta usterka:** drukarka stoi z komunikatem o otwartej głowicy, choć głowica wygląda na zamkniętą: najczęściej coś leży pod głowicą albo dźwignia nie jest dociśnięta do końca; jeśli to nie pomaga, zawodzi zamek albo czujnik otwarcia głowicy.
**Format:** 46 s, 1920×1080, 60 kl./s, kompozycja `zt421-head-open` (`wideo/src/zt411/Otwarta.tsx`, eksport `Zt421HeadOpen`, wspólny zestaw `wideo/src/zt411/Zestaw.tsx`, model `wideo/src/zt411/model.ts` w wersji `'ZT421'` z częściami serii). Ta sama choreografia co ZT411 (`zt411-head-open`); ZT421 jest szersza (wszystkie ogólne ujęcia odsunięte, zbliżenia na prawą stronę przesunięte o różnicę szerokości).
**Lektor:** `lektor.mp3` (gotowy). Muzyka: utwór `zawias`, cięcia w `muzyka.json` (uderzenie z 8. sekundy utworu wypada na 0:02, gdy kamera odsłania całą drukarkę z komunikatem; od 0:35,5 ostatni odcinek utworu do naturalnego końca), montaż `wideo/scripts/zt-dzwiek.py <katalog utworów> zt421-head-open`.
**Render:** `wideo/scripts/zt-podglad.sh zt411/Otwarta <katalog>`, potem `zt231-render.sh <paczka> <katalog gotowych> zt421-head-open zebra-zt421-head-open` (albo całość: `zt-final.sh <katalog> <gotowe> zt411/Otwarta`); podgląd: `SERWIS=<paczka> FILM=zt421-head-open ./scripts/zt231-arkusz.sh <arkusz.jpg> 30`.
**Źródła:** ZT411/ZT421 User Guide (Zebra): Alerts and Error Messages, Indicator Lights, Loading the Ribbon (otwieranie i zamykanie głowicy), Cleaning the Printhead and Platen Roller.

## Pomysł na ruch (jak w ZT231)

- motyw: szpara, która nie chce się domknąć. Film zaczyna się tuż przy szparze między głowicą a wałkiem, kamera odjeżdża, a obudowa składa się dookoła,
- każda scena otwiera się z cienkiej szpary w kadrze: przy „Head Open” szpara pęka na czerwono, przy „uważaj, może być gorąca” jest żółta, przy „komunikat zniknął” zielona plama wychodzi z diody STATUS,
- głowica dwa razy próbuje się zamknąć i odbija; ekran z komunikatem rozpada się na dwie połowy, które zderzają się jak szczęki,
- pod uniesioną głowicą leży pognieciona etykieta (wyjeżdża bokiem), zmarszczki taśmy wygładzają się, dźwignia schodzi w dół – i dopiero wtedy szpara zamyka się na „KLIK”,
- gdy komunikat nie znika, szpara zostaje otwarta mimo zamkniętej dźwigni: zbliżenie na mechanizm z boku i prosty schemat 2D (czujnik → ekran), na którym sygnał nie dociera; podpisy „zamek” przy dźwigni i „czujnik” na schemacie,
- na koniec drukarka rozłożona na części składa się z powrotem (naprawa w serwisie) i przechodzi w planszę końcową.

## Sceny

| Czas | Lektor |
|---|---|
| 0:00 | Czy twoja Zebra ZT421 pokazuje komunikat „Head Open”, chociaż głowica jest zamknięta? |
| 0:06,5 | Ten komunikat znaczy: głowica jest otwarta. Dopóki nie zamknie się do końca, drukarka stoi. |
| 0:12 | Otwórz pokrywę i podnieś głowicę dźwignią. Uważaj, może być gorąca. |
| 0:16,5 | Sprawdź, czy nic pod nią nie leży. Wyjmij pogięte etykiety i wygładź taśmę. |
| 0:21,5 | Teraz opuść dźwignię mocno, do samego końca. Ma się zablokować. |
| 0:26 | Komunikat zniknął? Naciśnij PAUSE i drukuj dalej. |
| 0:29,5 | Komunikat nie znika? Drukarka nie widzi zamkniętej głowicy. Winny bywa jej zamek albo czujnik. |
| 0:35,5 | To naprawa w serwisie. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. |

## Fakty

- alert: „Head Open – Printhead is open. Close the printhead.” (czerwony); diody przy otwartej głowicy: STATUS czerwona i PAUSE żółta,
- otwieranie: „Open the printhead assembly by rotating the printhead-open lever upward”; zamykanie: „Rotate the printhead-open lever downward until it locks the printhead in place” – dźwignia szara z żółtym uchwytem jak na rysunku z instrukcji,
- przyczyny wg instrukcji: głowica niedomknięta do końca albo uszkodzony czujnik otwarcia głowicy – wtedy kontakt z serwisem; zamek to w filmie dźwignia blokująca głowicę (instrukcja nie pokazuje osobnego zatrzasku, więc nie ma go w modelu), czujnik jest tylko na schemacie 2D z podpisem „schemat”,
- „uważaj, może być gorąca”: instrukcja ostrzega „HOT SURFACE: The printhead may be hot enough to cause severe burns”,
- po zamknięciu głowicy drukowanie wznawia PAUSE (instrukcja: „Press PAUSE to exit pause mode and enable printing”).

## Tytuł i tagi

`tytul.txt`. Opis: `opis-youtube.txt`. Napisy: `napisy-pl.srt`.
