# Zebra ZD621t: ekran nie reaguje na dotyk

**Zlecenie:** seria „jedna usterka = jeden film” na ZD620d, ZD620t, ZD621d i ZD621t.
**Dlaczego ta usterka:** ekran świeci i drukarka drukuje, więc usterki nie widać na diodach. Trzeba pokazać różnicę między miejscem dotknięcia a miejscem, które ekran odczytał.
**Format:** 52 s, 1920×1080, 60 kl./s, kompozycja `zd621t-ekran-nie-reaguje` (`wideo/src/zd62x/EkranNieReaguje.tsx`, eksport `Zd621tEkranNieReaguje`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'ZD621t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> zd62x/EkranNieReaguje`; lista filmów serii: `ZT_KAT=zd62x node scripts/zt-seria.mjs` (pisze `src/zd62x/Seria.ts`).
**Źródła:** ZD620 User Guide i ZD621 User Guide (Zebra): instrukcja ZD621: System > Settings > Screen Calibration („Touch each crosshair to calibrate the screen”), czyszczenie ekranu suchą, miękką ściereczką, wyłączanie przyciskiem zasilania, opis przycisków i diod panelu.

## Pomysł na ruch

- dwa znaki: żółty krąg to palec, niebieski punkt z falami to miejsce, które odczytał ekran
- na początku fal nie ma, po włączeniu biją obok palca, przy kalibracji schodzą się do krzyżyka, na końcu oba znaki są jednym punktem
- te same fale otwierają kolejne sceny
- zielone zalanie pół sekundy po starcie sceny 8, GOTOWE przy słowie lektora

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy ekran dotykowy w twojej drukarce Zebra ZD621t nie reaguje na palec? | nazwa modelu, palec dotyka trzech pól bez skutku, czerwone zalanie, BRAK REAKCJI |
| 0:06 | Przetrzyj go miękką, suchą ściereczką. Brud i wilgoć przeszkadzają. | odciski i krople na ekranie, ściereczka wyciera ekran trzema przejazdami |
| 0:10,5 | Potem wyłącz drukarkę. Przytrzymaj przycisk zasilania przez pięć sekund. | przycisk zasilania przez 5 sekund, fala na każdą sekundę, ekran gaśnie |
| 0:15 | Włącz ją krótkim naciśnięciem i sprawdź ekran jeszcze raz. | krótkie naciśnięcie, ekran wraca; palec na polu Menu, a otwiera się Wizards |
| 0:19 | Reaguje, ale obok palca? Trzeba go skalibrować. | żółte zalanie, odczyt obok palca, strzałka pokazuje odległość |
| 0:23 | Wejdź w menu, potem w ustawienia systemu i wybierz kalibrację ekranu. | Menu, System, Screen Calibration z podświetlonym wierszem |
| 0:27,5 | Pojawią się krzyżyki. Dotknij każdego dokładnie w środku. | pięć krzyżyków, z każdym odczyt bliżej środka palca, ostatni zielony |
| 0:31,5 | Ekran reaguje tam, gdzie dotykasz? Gotowe. | zielone zalanie, Menu reaguje pod palcem, GOTOWE |
| 0:34,5 | Na czas naprawy możesz drukować dalej. Przyciski obok ekranu działają osobno, a stan pokazują diody. | ekran czarny, etykiety drukują się dalej, przyciski wysuwu i pauzy działają, diody pokazują stan |
| 0:40,5 | Ekran dalej nie reaguje? Trzeba go wymienić. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | czerwone zalanie, moduł ekranu wysuwa się z panelu, plansza serwisu |

## Fakty

- kalibracja: System > Settings > Screen Calibration, dotknąć środka każdego krzyżyka
- wyłączenie: przycisk zasilania przez 5 sekund, włączenie krótkim naciśnięciem
- przyciski obok ekranu i diody działają niezależnie od ekranu dotykowego
- wygląd ekranu z krzyżykami jest schematem, instrukcja nie pokazuje go na rysunku
