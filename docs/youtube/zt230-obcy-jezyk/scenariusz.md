# Zebra ZT230: obcy język na ekranie

**Zlecenie:** seria „jedna usterka = jeden film” na ZT220 i ZT230.
**Dlaczego ta usterka:** ktoś zmienił język w menu albo zrobił to program z komputera, a w obcym menu trudno trafić do ustawienia języka; prowadzą układ ikon i nazwy języków zapisane po swojemu.
**Format:** 52 s, 1920×1080, 60 kl./s, kompozycja `zt230-obcy-jezyk` (`wideo/src/zt231/Jezyk200.tsx`, eksport `Zt230ObcyJezyk`, zestawy `Zestaw.tsx` i `Zestaw200.tsx`, model `model.ts` + `obudowa200.ts`, wersja `'ZT230'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> Jezyk200`; lista filmów serii: `node scripts/zt-seria.mjs` (pisze `src/zt231/Seria.ts`).
**Źródła:** ZT220/ZT230 User Guide (Zebra): menu LANGUAGE (kolejność języków, polecenie ZPL ^KL), HOME MENU z ikonami, przyciski ZT230.

## Pomysł na ruch

- motyw: słowa, które się przerzucają jak na tablicy odjazdów
- klapkami, wiersz po wierszu, zmienia się ekran drukarki; tak samo przerzuca się wielkie słowo za drukarką, lista języków i wiersz w projekcie etykiety
- kolejne sceny też wchodzą klapkami: kadr opada rzędami i odsłania następny
- teksty ekranu w obcym języku są zastąpione nieczytelnymi polami, bo ich brzmienia nie ma w dokumentacji; prawdziwe są układ, ikony, strzałki i nazwy języków
- gdy ekran nie reaguje na przyciski, klapki tylko drgają i wracają
- jedno zalanie kolorem: zieleń z diody STATUS przy PRINTER READY

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy ekran twojej drukarki Zebra ZT230 jest w języku, którego nie rozumiesz? | przez wielkie ZT230 przechodzi fala klapek; duży ekran PRINTER READY przerzuca się na nieczytelne pola, a słowo za drukarką na DEUTSCH i SUOMI |
| 0:05 | Ktoś zmienił język w menu albo zrobił to program z komputera. | ekran LANGUAGE: ENGLISH przerzuca się na DEUTSCH, „zmiana w menu”; monitor z oknem sterownika, drukarka drukuje i jej ekran zmienia język, „program z komputera” |
| 0:09 | Naciśnij lewy przycisk pod ekranem. Otworzy się menu z ikonami. | panel: lewy przycisk, ekran przerzuca się na HOME MENU, ramka przebiega po sześciu ikonach, „menu z ikonami” |
| 0:13 | Strzałkami przejdź na ikonę języka i naciśnij OK. | strzałka w dół, ramka na ikonie języka, OK |
| 0:16,5 | Strzałkami w górę i w dół przewijaj języki. Każdy jest zapisany po swojemu, więc łatwo znajdziesz ten, który znasz. | strzałki przewijają nazwy: ITALIANO, NORSK, DEUTSCH; potem za drukarką wielkie NORSK, SVENSKA, NEDERLANDS i ENGLISH, „wybierz znany język” |
| 0:23 | Polskiego nie ma na liście. Najwygodniejszy będzie angielski. | tablica dwunastu języków po polsku; wiersz „polski” przerzuca się na pusty, reszta gaśnie, „angielski” robi się żółty |
| 0:27 | Drukarka zapisze wybór od razu. Lewym przyciskiem wrócisz na ekran główny. | ekran przerzuca się na LANGUAGE / ENGLISH, „zapis od razu”; lewy przycisk: HOME MENU, potem PRINTER READY, „ekran główny” |
| 0:32 | Na ekranie jest „Printer Ready”? Gotowe. | zielone zalanie ze STATUS, ramka na PRINTER READY, z klapek składa się GOTOWE |
| 0:36 | Język zmienia się po każdym wydruku? Usuń z projektu etykiety komendę ^KL. | wydruk i ekran zmienia język; projekt etykiety z wierszami ZPL, ^KL4 robi się żółty, przerzuca się na pusty i wiersze się zsuwają, ekran wraca do PRINTER READY |
| 0:41 | Ekran nie reaguje na przyciski? Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | naciskane przyciski, klapki tylko drgają, „ekran nie reaguje”; plansza serwisu |

## Fakty

- język zmienia się w menu LANGUAGE; wartość zapisuje się od razu
- kolejność na liście: angielski, hiszpański, francuski, niemiecki, włoski, norweski, portugalski, szwedzki, duński, hiszpański 2, holenderski, fiński; nazwy są wyświetlane w danym języku
- polskiego na liście nie ma
- ikona języka leży w dolnym rzędzie, pod ikoną ustawień
- język zmienia też polecenie ZPL ^KL w projekcie etykiety; ^KL4 to niemiecki
- lewy przycisk wyboru z ustawienia wraca do HOME MENU, a stamtąd na ekran główny
