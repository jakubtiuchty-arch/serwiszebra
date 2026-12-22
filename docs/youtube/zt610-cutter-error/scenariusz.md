# Zebra ZT610 „Cutter Error”: ostrze gilotyny stanęło na drodze etykiet

**Zlecenie:** seria „jedna usterka = jeden film” na ZT610 i ZT620.
**Dlaczego ta usterka:** gilotyna to opcja ZT610; gdy ostrze zbierze klej z etykiet, staje w połowie cięcia. Instrukcja każe wyłączyć drukarkę, odłączyć ją od prądu i wyczyścić ostrze.
**Format:** 54,0 s, 1920×1080, 60 kl./s, kompozycja `zt610-cutter-error` (`wideo/src/zt610/Gilotyna.tsx`, eksport `Zt610CutterError`, wspólna choreografia dla obu modeli; zestaw `wideo/src/zt610/Zestaw.tsx`, model `wideo/src/zt610/model.ts`, moduł gilotyny: `d.gilotynaUstaw({ widac, oslona, sruba, noz })`, stałe `GIL`, `GIL_W`, `ostrzeY`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, `muzyka.json` (utwór „ostrze”): cisza 9,5–14,0 s = drukarka bez prądu, 39,0 s = zielony kadr. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-podglad.sh zt610/Gilotyna <katalog>`, potem `zt231-render.sh <paczka> <katalog gotowych> zt610-cutter-error zebra-zt610-cutter-error` (albo całość: `zt-final.sh <katalog> <gotowe> zt610/Gilotyna`). Lista filmów serii: `ZT_KAT=zt610 node scripts/zt-seria.mjs`.
**Źródła:** docs.zebra.com, „ZT610/ZT620 Industrial Printer with Color Touch Display User Guide”: czyszczenie i smarowanie modułu gilotyny, Alerts and Error Messages (Cutter Error), Indicator Lights.

## Pomysł na ruch

- motyw: cięcie. Ostrze ma kształt płytkiego V i jedzie z dołu do góry: najpierw tną końce, na końcu środek. Tak samo cięty jest kadr: dwie białe linie biegną od brzegów do środka, dolna część starej sceny spada, górna ucieka w górę,
- 6,0 s: ostrze staje w połowie etykiety, a kadr zostaje nacięty tylko z boków; dolne rogi zwisają, w szparach widać czerwień; wisi tak, aż w 9,5 s kadr zostaje docięty i muzyka milknie,
- ostrze na żółtym tle ma czerwony obrys krawędzi (OSTRE),
- śruba radełkowana wykręca się i opada poza kadr, osłona schodzi do góry; patyczek przejeżdża po ostrzu i po górnej krawędzi, klej znika za nim, mokry ślad schnie od brzegów do środka,
- olej: gruba warstwa, potem patyczek zostawia cienką; widok z prawej pokazuje, że wałek i głowica są tuż za ostrzem,
- ok. 37,5 s: po włączeniu ostrze samo zjeżdża na miejsce; ta sama linia V, która była czerwona, jedzie z nim i zielenieje, a nacięty kadr się zamyka,
- 39,0 s: zielony kadr i GOTOWE, gilotyna znowu tnie w rytm,
- błąd wraca: czerwień z ekranu, kadr znowu nacięty w połowie, docięcie do planszy serwisu,
- zdjęcie osłony na potrzeby zbliżeń zmienia się tylko pod pełnym cięciem kadru; w ujęciach ciągłych osłona i śruba jadą.

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00,0 | Czy twoja Zebra ZT610 z gilotyną pokazuje komunikat „Cutter Error”? | zbliżenie modułu bez osłony: ostrze tnie etykiety w rytm muzyki; trzecie cięcie przecina też kadr i odsłania całą drukarkę z podpisem „gilotyna”; alarm: STATUS czerwony, ekran Cutter Error, wielkie słowo CUTTER ERROR |
| 0:05,5 | Ostrze stanęło na drodze etykiet, a STATUS świeci na czerwono. | ostrze staje w połowie etykiety, kadr zostaje nacięty z obu stron („ostrze na drodze etykiet”), czerwony obrys ostrza; panel: podpis STATUS, na ekranie „A cutter error occurred. Restart the printer.” |
| 0:09,5 | Wyłącz drukarkę i wyjmij kabel z gniazdka. Ostrze jest ostre, nie dotykaj go palcami. | kadr docięty do końca, muzyka milknie: „wyłącznik z tyłu”, „kabel z gniazdka”; moduł z wysuniętym ostrzem na żółtym tle, wielkie słowo OSTRE, „nie dotykaj palcami” |
| 0:15,0 | Podnieś pokrywę i wyjmij etykiety z gilotyny. Odkręć śrubę i zdejmij osłonę. | pokrywa i głowica w górę, etykieta cofa się z gilotyny, śruba radełkowana się wykręca, osłona wychodzi do góry |
| 0:20,0 | Patyczkiem z alkoholem izopropylowym przetrzyj ostrze i górną krawędź tnącą. Poczekaj, aż wyschnie. | patyczek z alkoholem jedzie po ostrzu w prawo i po górnej krawędzi tnącej z powrotem, klej znika za nim, mokry ślad schnie („poczekaj, aż wyschnie”) |
| 0:26,0 | Potem nałóż cienką warstwę oleju silikonowego. Nadmiar zetrzyj, żeby nie trafił na głowicę ani wałek. | olej na ostrzu („olej silikonowy, cienko”), patyczek zbiera nadmiar; widok z prawej bez płyty mechanizmu: „tu bez oleju”, podpisy „głowica” i „wałek” |
| 0:32,5 | Załóż osłonę, dokręć śrubę, podłącz kabel i włącz drukarkę. Ostrze samo wróci na miejsce. | osłona zjeżdża na miejsce, śruba się wkręca, wtyczka do gniazdka, wyłącznik; osłona robi się przezroczysta i widać, jak ostrze samo zjeżdża: czerwona linia ostrza zielenieje, nacięcie kadru się zamyka („ostrze samo wraca”) |
| 0:39,0 | Komunikat zniknął? Gotowe. | zielony kadr, wielkie słowo GOTOWE, na ekranie zwykły ekran Home, „komunikat zniknął”, gilotyna znowu tnie i etykiety spadają |
| 0:42,0 | Błąd wraca? Gilotyna wymaga naprawy. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | Cutter Error wraca na czerwono z ekranu, ostrze znowu stoi, kadr nacięty, „gilotyna do naprawy”; plansza końcowa, etykieta z adresem schodzi po gilotynie |

## Fakty

- Cutter Error: STATUS świeci na czerwono, pozostałe diody zgaszone; ekran „A cutter error occurred. Restart the printer.”,
- wyłącz drukarkę i odłącz ją od prądu, usuń resztki, wyczyść; ostrze jest ostre, nie wolno dotykać go palcami,
- kolejność: wyłącznik i kabel, pokrywa, etykiety z gilotyny, śruba radełkowana, osłona do góry, czyszczenie, olej, osłona i śruba, zasilanie,
- czyszczenie: patyczek z alkoholem izopropylowym po ostrzu i górnej krawędzi tnącej; poczekać, aż alkohol odparuje,
- smarowanie: cienka warstwa oleju silikonowego; nadmiar usunąć, żeby nie trafił na głowicę ani wałek,
- po włączeniu ostrze wraca do położenia roboczego; pozostałe diody świecą 2 s na żółto, potem zostaje zielony STATUS,
- przezroczysta osłona w scenie 7 to zabieg filmowy: prawdziwa jest z blachy,
- instrukcja nie podaje kolorów modułu: w modelu obudowa jest ciemnoszara, osłona i blacha modułu szare; gniazdko i kabel są tylko tłem czynności.

## Tytuł i tagi

`tytul.txt`, `opis-youtube.txt`. Napisy: `napisy-pl.srt`.
