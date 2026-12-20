# Zebra ZT231 zostawia na etykietach białe linie

**Zlecenie:** seria „jedna usterka = jeden film” dla ZT231 i ZT111 (19.12.2026).
**Dlaczego ta usterka:** biała linia wzdłuż wydruku to najbardziej widoczny objaw brudnej albo zużytej głowicy; film pokazuje, jak odróżnić jedno od drugiego.
**Format:** 53,5 s, 1920×1080, 60 kl./s, kompozycja `zt231-biale-linie` (`wideo/src/zt231/Linie.tsx`, model wspólny `model.ts` w wersji `'ZT231'`; ta sama choreografia obsługuje oba modele).
**Lektor:** ElevenLabs „Piotr”, eleven_v4, 1,25×, −14 LUFS. Muzyka: ElevenLabs Music, 120 BPM, utwór „linie”, cięcia w `muzyka.json`, montaż `wideo/scripts/zt-dzwiek.py`. Efekty: ElevenLabs (`../zt-efekty/`, `../zt231-*/efekty/`, `../zt111-dioda/efekty/`, `../opaski-efekty/`).
**Podgląd:** `wideo/scripts/zt-podglad.sh Linie <katalog>`, potem `zt231-arkusz.sh` (FILM=zt231-biale-linie) i `zt231-kadry.sh zt231-biale-linie`.

## Pomysł na ruch (ten sam styl, własny motyw)

- jedna biała pionowa linia stoi przez pierwsze pięć scen w tej samej kolumnie kadru; za nią zmienia się obraz: etykiety, cała drukarka, wielkie słowo BIAŁE LINIE, głowica od spodu, wnętrze,
- kolejne sceny otwierają się z tej linii na boki jak drzwi,
- linia na etykietach jest naprawdę w druku (brak czerni w jednej kolumnie), a kamera jest tak ustawiona, że pokrywa się z linią w kadrze,
- przy ładunku z rąk linia na chwilę łamie się w zygzak wyładowania,
- znika w chwili, gdy mija ją patyczek z alkoholem; ten sam ruch zmienia ciemne tło na jasne i kończy się słowem CZYSTO,
- po teście w jej miejscu zostaje tylko zielony przerywany ślad; w ostatniej scenie linia wraca dokładnie w to samo miejsce i prowadzi do spalonego punktu.

## Sceny

| Czas | Lektor |
|---|---|
| 0:00 | Czy twoja Zebra ZT231 zostawia na etykietach białe linie? |
| 0:04 | Głowica drukuje rzędem setek małych punktów. Biała linia to punkt, który nie grzeje. |
| 0:09 | Czasem jest tylko brudny. Otwórz pokrywę, podnieś głowicę i wyjmij taśmę oraz etykiety. |
| 0:15 | Dotknij metalowej ramy drukarki. Ładunek z rąk może uszkodzić głowicę. |
| 0:19 | Patyczkiem z alkoholem izopropylowym przetrzyj brązowy pasek, od końca do końca. |
| 0:24 | Wyczyść też wałek i obracaj go ręką. Poczekaj, aż alkohol odparuje. |
| 0:29 | Teraz test. Wyłącz drukarkę, przytrzymaj PAUSE i włącz ją. Wydrukuje piętnaście etykiet. |
| 0:35 | Linia zniknęła? Gotowe. Czyść głowicę przy każdej nowej rolce taśmy. |
| 0:39 | Linia jest zawsze w tym samym miejscu? Ten punkt jest spalony i trzeba wymienić głowicę. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. |

Obraz w scenach:

1. etykiety jadą na widza, odjazd do całej drukarki, linia wyrasta z etykiety, czerwień, BIAŁE LINIE,
2. rząd punktów głowicy zapala się, jeden zostaje ciemny, spod niego rośnie linia; „nie grzeje”, zbliżenie na „brud”,
3. pokrywa i głowica w górę, taśma i etykiety wyjeżdżają,
4. „najpierw metalowa rama”, wyładowanie, fala dochodzi do głowicy: „ładunek szkodzi głowicy”,
5. patyczek od końca do końca po brązowym pasku, linia znika, CZYSTO,
6. wałek: patyczek, obrót, mokra warstwa wysycha od lewej do prawej,
7. wyłącznik i PAUSE w podzielonym kadrze, 15 etykiet z licznikiem,
8. „linii nie ma”, zieleń, GOTOWE; patyczek i nowa rolka taśmy,
9. linia wraca na kolejnych etykietach w tym samym miejscu, „spalony punkt”, „głowica do wymiany”, plansza końcowa.

## Fakty (User Guide Zebry i `../czyszczenie-glowicy/`)

- głowicę i wałek czyści się alkoholem izopropylowym, najlepiej przy każdej nowej rolce taśmy; patyczek prowadzi się od jednego końca brązowego paska do drugiego,
- przed dotknięciem głowicy rozładować ładunek elektrostatyczny, np. dotykając metalowej ramy drukarki,
- test z PAUSE przytrzymanym przy włączaniu drukuje 15 etykiet,
- linie, które po czyszczeniu zostają w tym samym miejscu, oznaczają spalone punkty: głowica do wymiany.

Uproszczenie w obrazie: punkty głowicy pokazane schematycznie (w rzeczywistości 8 na milimetr przy 203 dpi i 12 przy 300 dpi).

**YouTube:** opublikowany 20.12.2026: https://youtu.be/2me_pH8gJpQ, miniatura: `miniatura.jpg` (zbliżenie etykiet z białą linią przez cały nadruk).
