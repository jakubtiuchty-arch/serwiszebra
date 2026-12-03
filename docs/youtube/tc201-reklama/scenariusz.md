# Zebra TC201 — reklama z lektorem

**Zlecenie:** Jakub, 1.12.2026 — „film, w którym omówisz ten produkt, czyli normalna reklama na podstawie załącznika
i tego linku https://www.takma.com.pl/produkt/zebra-tc201”.

**Źródła faktów:** karta katalogowa Zebry *TC201 Mobile Computer — Product Spec Sheet* (06/16/2026, plik
`tc201-spec-sheet-en-us.pdf` od Jakuba) i strona produktu TAKMA (warianty, opis po polsku).

**Format:** 1:44, 1920×1080, 60 kl./s; kompozycja `TC201-Reklama` (`wideo/src/tc201/Tc201Reklama.tsx`).
Lektor ElevenLabs eleven_v4 (głos z filmów kanału), tempo 1,25×, −14 LUFS. Podkład: ElevenLabs Music v2.5,
instrumentalny, 104 s, ściszany pod lektorem (0,2) i głośniejszy w przerwach (0,42). Napisy: `napisy-pl.srt` (28).

### Wersja 2 (1.12 wieczorem) — świat 3D zamiast studia

Uwaga Jakuba do wersji 1: „Nie podoba mi się to tło i poświata pod urządzeniem. Wygląda slopowo. To musi być
klimat taki, do czego to urządzenie się nadaje. Użyj bardziej three.js — wyciśnij z niego i Remotion maxa.”

- Studio z gradientem, poświatą i limonkowym kręgiem usunięte. Urządzenie (zdjęcia producenta, skala 1:1 — 165 mm)
  pracuje w trzech miejscach zbudowanych w three.js (`wideo/src/tc201/swiat/`):
  **magazyn wysokiego składowania** (aleja z regałami: niebieskie słupy, pomarańczowe belki, ~10 tys. kartonów
  z etykietami i kodami, palety, żółte linie, lampy LED ze snopami światła i kurzem, przecznica z przenośnikiem
  i jadącymi paczkami, punkty dostępowe Wi-Fi pod sufitem), **plac przed rampą nocą w deszczu** (mokry asfalt
  z odbiciami, krople na kałużach, lampa sodowa, otwarta brama, naczepa) i **sklep** (gondole z towarem, cenówki,
  świetlówki, błyszcząca posadzka).
- Postprocessing (`@react-three/postprocessing`): głębia ostrości ustawiona na urządzenie (tło rozmyte jak
  z obiektywu), bloom świateł, aberracja chromatyczna, ziarno, winieta, SMAA. Posadzki z prawdziwymi odbiciami
  (`MeshReflectorMaterial` z drei).
- Kamera przelatuje przez strefy, urządzenie trzyma się kadru; przy zmianie strefy cięcie przez czerń.
- Efekty z akcją: lampy zapalają się kolejno na starcie; upadek na mokry asfalt z rozbryzgiem i kręgami na wodzie;
  wiązka skanera z górnej krawędzi do etykiety palety ok. 13 m dalej, przeniesienie ostrości na etykietę
  i dymek „✓ ODCZYTANO · 13 m · 5 901234 123457”; impulsy danych z punktów dostępowych Wi-Fi.
- Render bez MSAA (z multisamplingiem bloom dawał czarny kadr, a głębia ostrości — artefakty w snopach), krawędzie
  wygładza SMAA. Wiązki jako wstęgi zwrócone do kamery (walec patrzący wzdłuż osi był niewidoczny).

### Stan (3.12.2026) — wstrzymana

Jakub o wersji 2: „Nie, to jest lipa, ale na razie to zostawiamy”. Film nie jest wgrany i nie wgrywać go bez nowej
decyzji Jakuba. Przed kolejnym podejściem zapytać, co konkretnie nie gra. Obie wersje (studio i świat 3D) opierają się
na płaskich zdjęciach producenta wstawionych w scenę, więc to może być ograniczenie samego podejścia.

## Sceny

| # | Lektor | Obraz / plansza | Źródło |
|---|--------|-----------------|--------|
| 1 | Czy Twoje TC21 i TC22 nie nadążają…? Poznaj Zebrę TC201 | aleja magazynu, lampy zapalają się kolejno, urządzenie wyłania się z ciemności; „NOWOŚĆ / Zebra TC201 / następca TC21, TC22, TC26 i TC27” | strona TAKMA |
| 2 | Qualcomm Dragonwing, nawet o 150% wydajniej niż TC2 | szybki przelot alejką, pełny obrót urządzenia, „do +150%”, Q-6690 do 2,0 GHz, 6/64 lub 8/128 GB | spec: „up to 150%+ over legacy TC2x”, przypis 1: vs TC21/TC26/TC22/TC27 |
| 3 | 6″ Full HD+, Gorilla Glass (ekran i okno skanera), rękawiczki, krople wody | sklep, zbliżenie ekranu, 2160×1080, 450 nitów | spec: Display, Touch Panel |
| 4 | najbardziej wytrzymały w serii TC2, IP68, upadki z ponad 1,5 m, −20…+50°C | plac przed rampą w deszczu: upadek na mokry asfalt, rozbryzg i kręgi na wodzie, IP68/IP65, 1,53 / 1,83 / 2,13 m | spec: Sealing, Drop, Operating Temp. |
| 5 | SR500 z żółtym celownikiem, AC670 do 30 m + kolorowe zdjęcia | regały wysokiego składowania: wiązka do etykiety palety ~13 m wyżej, przeniesienie ostrości, „✓ ODCZYTANO”; wersja bez skanera = aparat 16 Mpx | spec: New best-in-class scanners, Rear Camera |
| 6 | Wi-Fi 7, wersja z modemem 5G, SIM + dwie eSIM, Bluetooth 6, NFC | impulsy danych z punktów dostępowych Wi-Fi pod sufitem, GPS L1+L5 (wersje 5G) | spec: Network, SIM, GPS (WWAN SKU only) |
| 7 | bateria wymienna 3800 / 5200 mAh, hot swap w wybranych, baterie z TC22/TC27 | przenośnik z jadącymi paczkami (praca na całą zmianę), ładowanie paska baterii | spec: Power (Hot Swap select SKUs), „reusing existing TC22/TC27 accessories, including batteries” |
| 8 | certyfikaty FIPS i Common Criteria, Secure Element w wybranych, AI usuwa echo i hałas | sklep, FIPS 140-3 na planszy | spec: Security, AI audio |
| 9 | wersje: Wi-Fi / 5G, SR500 / AC670 / bez skanera, 6 / 8 GB RAM | szereg pięciu ujęć w alei magazynu + etykiety konfiguracji | warianty na stronie TAKMA |
| 10 | zamówisz w TAKMA, autoryzowanym partnerze Zebra, na takma.com.pl. Link masz w opisie | aleja magazynu, urządzenie po lewej, „Zebra TC201 / takma.com.pl” | — |

## Decyzje

- **FIPS 140-3:** w pierwszym nagraniu lektor przeczytał „sto czterdzieści trzy” (Scribe: „FIPS 143”) — to brzmi jak
  inna norma. Scena 8 nagrana drugi raz jako „certyfikaty bezpieczeństwa FIPS” (`lektor-podmien.py`), pełna nazwa
  FIPS 140-3 tylko na planszy.
- **Bez RFID:** wersje z RFID w EMEA planowo w IV kw. 2026 (przypis 2), na stronie TAKMA nie ma ich wśród wariantów.
- **Bez Workcloud Sync / DNA Advanced:** wymagają subskrypcji lub nie są dostępne we wszystkich regionach.
- **Bez cen i „darmowej dostawy”** (zasady kanału: lektor nie czyta cen, nic „za darmo”).
- Upadki: lektor mówi „z ponad półtora metra” (1,53 m na beton w całym zakresie −10…+50°C), dokładne wartości na planszy.
- Pierwsze zdanie z „Czy”, „Link masz w opisie” zaraz po adresie — jak w pozostałych filmach kanału.

## Pliki

`sceny.json`, `lektor-surowy.mp3` (nagranie 1 + scena 8 z drugiego), `lektor.mp3`, `muzyka.mp3`, `napisy-pl.srt`;
gotowy film `~/Desktop/filmy-youtube/tc201-reklama.mp4`. Render (z `wideo/`):

```bash
npx remotion render src/index.ts TC201-Reklama out/tc201-reklama.mp4 --gl=angle
```
