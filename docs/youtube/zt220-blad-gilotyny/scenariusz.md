# Zebra ZT220: zacięta gilotyna

**Zlecenie:** seria „jedna usterka = jeden film” na ZT220 i ZT230.
**Dlaczego ta usterka:** drukarka z gilotyną staje w połowie pracy, a z diod nie widać, że chodzi o ostrze: ZT220 świeci wtedy tak samo jak przy otwartej głowicy.
**Format:** 1:01 s, 1920×1080, 60 kl./s, kompozycja `zt220-blad-gilotyny` (`wideo/src/zt231/Gilotyna200.tsx`, eksport `Zt220BladGilotyny`, zestawy `Zestaw.tsx` i `Zestaw200.tsx`, model `model.ts` + `obudowa200.ts`, wersja `'ZT220'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> Gilotyna200`; lista filmów serii: `node scripts/zt-seria.mjs` (pisze `src/zt231/Seria.ts`).
**Źródła:** ZT220/ZT230 User Guide (Zebra): tabela diod i komunikatów (Cut Error), czyszczenie modułu gilotyny (śruba osłony, śruba silnika, alkohol izopropylowy, olej silikonowy, co 2–3 rolki).

## Pomysł na ruch

- motyw: cięcie; jedna prosta linia rozcina kadr, dwie części rozsuwają się i odsłaniają następną scenę
- linia ma za każdym razem inny kąt; strome cięcia rozjeżdżają się na boki, płaskie w górę i w dół
- wielkie słowo jest najpierw całe, potem ostrze wjeżdża w nie z lewej, zacina się w połowie i kończy cięcie, a połówki odsłaniają następne słowo
- kształt ostrza (litera V) obrysowany na czerwono wraca trzy razy: zacięcie, OSTRE, gilotyna do naprawy
- zielone zalanie z diody STATUS pół sekundy po starcie sceny 9; schnięcie alkoholu w ciszy

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZT220 z gilotyną stanęła i świeci na czerwono i na żółto? | ZT220 za drukarką, gilotyna tnie w rytmie; etykieta staje w połowie, cięcie na panel, czerwone zalanie ze STATUS, prawa połowa kadru żółta od PAUSE |
| 0:05 | Ostrze zatrzymało się na drodze etykiet. Te same diody świecą przy otwartej głowicy, więc najpierw ją dociśnij. | BŁĄD GILOTYNY rozcięty, pod spodem OTWARTA GŁOWICA; ostrze na drodze etykiet, dźwignia dociska głowicę |
| 0:11,5 | Wyłącz drukarkę i wyjmij kabel z gniazdka. Ostrze jest ostre, nie dotykaj go palcami. | wyłącznik z tyłu, kabel z gniazdka, OSTRE i czerwony obrys ostrza, „nie dotykaj palcami” |
| 0:17 | Otwórz pokrywę i wyjmij etykiety z gilotyny. Odkręć śrubę i zdejmij osłonę. | pokrywa w górę, etykiety wyjeżdżają z gilotyny, śruba i osłona schodzą |
| 0:22 | Ostrze się schowało? Obróć śrubę silnika, aż będzie widać je całe. | sam moduł: ostrze schowane, śruba silnika ze strzałką, ostrze wychodzi w całości |
| 0:26 | Patyczkiem z alkoholem izopropylowym zetrzyj klej z ostrza i z górnej krawędzi. Poczekaj, aż wyschnie. | patyczek z alkoholem po ostrzu, potem po górnej krawędzi; schnięcie w ciszy |
| 0:32 | Nałóż cienką warstwę oleju silikonowego. Nadmiar zetrzyj, żeby nie trafił na głowicę ani na wałek. | cienka warstwa oleju, suchy patyczek zbiera nadmiar; podpisy „bez oleju na głowicy”, „ani na wałku” |
| 0:38 | Załóż osłonę, dokręć śrubę, podłącz kabel i włącz drukarkę. Ostrze samo wróci na miejsce. | osłona, śruba, kabel, włącznik; ostrze samo wraca na dół |
| 0:44 | Świeci tylko zielony STATUS? Gotowe. Czyść gilotynę co dwie, trzy rolki etykiet. | zielone zalanie ze STATUS, ZIELONY STATUS rozcięty na GOTOWE; trzy rolki, „co 2–3 rolki” |
| 0:49,5 | Błąd wraca? Gilotyna wymaga naprawy. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | czerwone zalanie, etykieta znów stoi w szczelinie, „gilotyna do naprawy”; ostatnie cięcie odsłania planszę serwisu |

## Fakty

- zacięta gilotyna: STATUS świeci na czerwono, PAUSE na żółto; ZT230 pokazuje CUT ERROR
- ZT220 świeci tak samo przy otwartej głowicy, dlatego najpierw dociska się głowicę
- przed pracą przy ostrzu drukarka jest wyłączona, a kabel wyjęty z gniazdka
- osłonę trzyma jedna śruba radełkowana; ostrze wysuwa się przez obrót śruby silnika
- ostrze i górną krawędź czyści się 90% alkoholem izopropylowym, potem idzie cienka warstwa oleju silikonowego
- olej nie może trafić na głowicę ani na wałek
- po włączeniu ostrze samo wraca na miejsce
- czyszczenie co 2–3 rolki etykiet
