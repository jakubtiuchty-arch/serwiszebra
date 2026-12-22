# Zebra ZT510 „CUT ERROR”: ostrze gilotyny stanęło na drodze etykiet

**Zlecenie:** seria „jedna usterka = jeden film” na ZT510.
**Dlaczego ta usterka:** gilotyna to opcja ZT510; gdy ostrze zbierze klej z etykiet, staje w połowie cięcia. Instrukcja każe wyłączyć drukarkę, wyczyścić ostrze i nasmarować je olejem.
**Format:** 51,5 s, 1920×1080, 60 kl./s, kompozycja `zt510-cut-error` (`wideo/src/zt510/Gilotyna.tsx`, eksport `Zt510CutError`, zestaw `wideo/src/zt510/Zestaw.tsx`, model `wideo/src/zt510/model.ts`, wersja `'ZT510'`; moduł gilotyny: `d.gilotynaUstaw({ widac, oslona, sruba, noz })`, stałe `GIL`, `ostrzeY`).
**Lektor:** `lektor.mp3` (gotowy). Muzyka: `muzyka.mp3`, `muzyka.json` bez zmian; cisza 6,0–10,0 s = ostrze i kadr stoją w połowie cięcia, wejście 10,0 s = kadr docięty, 37,0 s = zielone zalanie, cisza 40–41,6 s = błąd wraca, wejście 41,6 s = zbliżenie gilotyny. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-podglad.sh zt510/Gilotyna <katalog>`, potem `zt231-render.sh <paczka> <katalog gotowych> zt510-cut-error zebra-zt510-cut-error` (albo całość: `zt-final.sh <katalog> <gotowe> zt510/Gilotyna`); podgląd: `SERWIS=<paczka> FILM=zt510-cut-error ./scripts/zt231-arkusz.sh <arkusz.jpg> 30`. Lista filmów serii: `ZT_KAT=zt510 node scripts/zt-seria.mjs` (pisze `src/zt510/Seria.ts`).
**Źródła:** ZT510 User Guide (Zebra): czyszczenie i smarowanie modułu gilotyny (s. 161–168), komunikat CUT ERROR i diody (s. 187), diody po włączeniu (s. 181).

## Pomysł na ruch

- motyw: cięcie. Ostrze ZT510 ma kształt płytkiego V i jedzie z dołu do góry: najpierw tną końce, na końcu środek. Tak samo cięty jest kadr: dwie białe linie biegną od brzegów do środka, dolna część starej sceny spada, górna ucieka w górę,
- otwarcie: zbliżenie modułu bez osłony, trzy cięcia w rytm muzyki; trzecie cięcie przecina też kadr i odsłania całą drukarkę,
- 6,0 s: ostrze staje w połowie etykiety, muzyka milknie, a kadr zostaje nacięty tylko z boków; dolne rogi zwisają, w szparach widać czerwień; wisi tak, aż w 10,0 s wejście muzyki dotnie go do końca,
- ostrze ma na żółtym tle czerwony obrys krawędzi (OSTRE),
- śruba radełkowana wykręca się i opada poza kadr, osłona schodzi do góry; patyczek przejeżdża po ostrzu w prawo i po górnej krawędzi z powrotem, klej znika za nim, mokry ślad schnie od brzegów do środka,
- olej: gruba warstwa, potem patyczek zostawia cienką; widok z prawej bez płyty mechanizmu pokazuje, że wałek i głowica są tuż za ostrzem,
- 37,0 s: zielone zalanie z diody STATUS, GOTOWE, gilotyna znowu tnie, odcięte etykiety spadają,
- błąd wraca: czerwień z ekranu, kadr znowu nacięty w połowie, docięcie do planszy serwisu,
- zdjęcie osłony na potrzeby zbliżeń zmienia się tylko pod pełnym cięciem kadru; w ujęciach ciągłych osłona i śruba jadą.

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZT510 z gilotyną pokazuje komunikat „CUT ERROR”? | ostrze tnie etykiety, cięcie kadru, cała drukarka z podpisem „gilotyna”, alarm: STATUS czerwony, PAUSE żółty, ekran CUT ERROR, słowo CUT ERROR |
| 0:05 | Ostrze stanęło na drodze etykiet. STATUS świeci na czerwono, PAUSE na żółto. | ostrze staje w połowie etykiety, kadr nacięty z boków; panel z podpisami STATUS i PAUSE |
| 0:10 | Wyłącz drukarkę i wyjmij kabel z gniazdka. Ostrze jest ostre, nie dotykaj go palcami. | wyłącznik z tyłu, wtyczka wychodzi z gniazdka; moduł z wysuniętym ostrzem na żółtym tle, OSTRE, „nie dotykaj palcami” |
| 0:15,5 | Podnieś pokrywę i wyjmij etykiety z gilotyny. Odkręć śrubę i zdejmij osłonę. | drzwi w górę, etykieta cofa się z gilotyny, śruba się wykręca, osłona wychodzi do góry |
| 0:20,5 | Patyczkiem z alkoholem izopropylowym przetrzyj ostrze i górną krawędź tnącą. Poczekaj, aż wyschnie. | patyczek po ostrzu i po górnej krawędzi, klej znika, mokry ślad schnie |
| 0:26,5 | Potem nałóż cienką warstwę oleju silikonowego. Nadmiar zetrzyj, żeby nie trafił na głowicę ani wałek. | olej na ostrzu, nadmiar zebrany; widok z prawej: „tu bez oleju”, głowica, wałek |
| 0:32,5 | Załóż osłonę, dokręć śrubę, podłącz kabel i włącz drukarkę. | osłona zjeżdża na miejsce, śruba się wkręca, wtyczka do gniazdka, wyłącznik |
| 0:37 | Komunikat zniknął? Gotowe. | dioda STATUS zalewa kadr zielenią, po 2 s gasną żółte diody i jest PRINTER READY, GOTOWE, gilotyna tnie |
| 0:40 | Błąd wraca? Gilotyna wymaga naprawy. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | CUT ERROR na czerwono, ostrze znowu stoi, kadr nacięty; plansza końcowa, etykieta z adresem schodzi po gilotynie |

## Fakty

- CUT ERROR: STATUS stale czerwony, PAUSE stale żółty; „The cutter blade is in the media path. Turn off the printer power and unplug the printer” (s. 187),
- ostrze jest ostre: „Do not touch or rub the blade with your fingers” (s. 162),
- kolejność: wyłącznik i kabel, drzwi, etykiety z gilotyny, śruba radełkowana z podkładką, osłona do góry, czyszczenie, olej, osłona i śruba, etykiety, zasilanie (s. 161–168),
- czyszczenie: patyczek z zestawu 47362 albo z alkoholem izopropylowym 90%, po górnej krawędzi tnącej i po ostrzu; poczekać, aż alkohol odparuje (s. 166),
- smarowanie: silikon albo olej PTFE o większej lepkości, równa warstwa; nadmiar usunąć, żeby nie dotknął głowicy ani wałka (s. 166–167),
- gdy ostrze jest opuszczone, instrukcja każe wyjąć moduł i obrócić pokrętło silnika, ale tylko doświadczonym (s. 163–165); film pokazuje ostrze wysunięte, więc ten krok pomija,
- po włączeniu STATUS świeci na zielono, pozostałe diody 2 s na żółto (s. 181); „The cutter blade returns to its operating position” (s. 168),
- instrukcja nie podaje kolorów modułu: w modelu obudowa ciemnoszara, osłona z ciemnej blachy, blacha modułu jasna.

## Tytuł i tagi

`tytul.txt`, `opis-youtube.txt` – przygotowuje koordynator. Napisy: `napisy-pl.srt`.
