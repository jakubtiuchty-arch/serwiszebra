# Zebra TC22 — film produktowy (magazyn i e-commerce)

**Zlecenie:** Jakub, 6.12.2026: „Zrób film produktowy TC22 według tych zasad” (zasady: `docs/youtube/wideo-produktowe-zasady.md`, z artykułu o filmach produktowych Apple).
**Wybory Jakuba (6.12):** obraz „Minimalizm w kodzie” (jedno ciemne tło, TC22 na środku, bez świata 3D i poświat — po dwóch nieudanych wersjach reklamy TC201), odbiorca „Magazyn / e-commerce”.

**Źródła faktów:** karta katalogowa Zebry *TC22/TC27 Mobile Computers — Product Spec Sheet* (03/05/2025, `zebra.com/content/dam/zebra_dam/en/spec-sheets/tc22-tc27-spec-sheet-en-us.pdf`), karta produktu `lib/terminal-tc22-content.json` i akcesoria w `lib/terminal-accessories.json`.

**Format:** 1:09 (69,5 s), 1920×1080, 60 kl./s, kompozycja `TC22-Produkt` (`wideo/src/tc22/Tc22Produkt.tsx`).
Lektor ElevenLabs „Piotr”, eleven_v4, wersja 1 z 2, tempo 1,25×, przerwy 0,8 s, −14 LUFS. Podkład ElevenLabs Music v2.5 (wersja 1 z 2, 80 s przycięte do 69,5 s, −16 LUFS, ściszany pod lektorem 0,3, w przerwach 0,62) — ciche wejście, rozkręca się przy pokazaniu TC22 (~10 s).
Efekty: piknięcie skanera (czysty ton 2,73 kHz, generowany), upadek, kliknięcie baterii i szum przejścia z Epidemic Sound przez Higgsfield (licencja na ten film, `dzwieki/` poza gitem).
Napisy `napisy-pl.srt` (19). Czasy słów lektora: `slowa.json` (`wideo/scripts/slowa-sceny.py` z transkrypcji Scribe).

## Zasady z artykułu w tym filmie

- **Empatia:** film dla właściciela lub kierownika małego magazynu e-commerce (TC22 Zebra opisuje jako terminal dla małych i średnich firm). Pierwsze 10 s to jego problem: skanowanie telefonem (aparat nie łapie ostrości, upadek, bateria przed końcem zmiany). TC22 pojawia się dopiero jako odpowiedź.
- **Skupienie:** jedno tło `#0C0D0F`, jeden kolor akcentu — żółty jak przyciski skanowania TC22 (`#F2B231`), font Inter, urządzenie na środku kadru, jedna funkcja na scenę. Pięć funkcji zamiast pełnej specyfikacji; parametry w opisie i na karcie produktu.
- **Każda animacja to prawdziwa funkcja:** wiązka z okna skanera na górnej krawędzi, puls na prawdziwym żółtym przycisku (pozycja zmierzona na zdjęciu), czerwony celownik SE4710 i zielony SE55, kod wpisujący się w pole aplikacji (DataWedge), upadek, osłona SG-TC2L-BOOT-01, krople na ekranie (IP68), wyjęcie i włożenie baterii (wycinek prawdziwego zdjęcia z tyłu), uchwyt i stacja ze zdjęć producenta.
- **Rzemiosło:** prawdziwe zdjęcia Zebry (`public/sklep_photo/`), wycięte z białego tła (rembg birefnet + dekontaminacja krawędzi), bez generowanych ujęć urządzenia.

## Sceny

| Czas | Lektor | Obraz | Źródło |
|---|---|---|---|
| 0:00–0:03 | Czy w Twoim magazynie zamówienia wciąż skanujecie telefonem? | zarys telefonu, podgląd aparatu: etykieta wysyłkowa nieostra, ramka celownika, „Ustawianie ostrości…”; nagłówek „Skanujecie telefonem?” | — |
| 0:03–0:10 | Aparat długo łapie ostrość, telefon nie zawsze przeżyje upadek na beton, a bateria siada przed końcem zmiany. | ostrość dalej pływa → telefon spada na posadzkę, pęknięcia ekranu → ekran blokady 13:52, „Słaba bateria 3%” | ogólnie o telefonach (bez marek) |
| 0:10–0:14 | Zebra TC22 wygląda jak smartfon, ale powstał do pracy. | TC22 z przodu na środku; „Zebra TC22 / Terminal mobilny z Androidem”, „Wygląda jak smartfon. / Powstał do pracy.” | spec: smartphone styling, Android |
| 0:14–0:21 | Wbudowany skaner czyta kody niemal w połowie czasu, którego potrzebuje aparat telefonu. Wystarczy wcisnąć żółty przycisk. | TC22 od dołu kadru, czerwona wiązka do etykiety, ✓; paski „Aparat telefonu” vs „Skaner TC22 ≈ ½ czasu” z dopiskiem o badaniu Zebry (2022); puls na żółtym przycisku, „Przycisk skanowania” | spec: „nearly half the time, with half the muscle work” (przypis 4: white paper Zebry, 06/2022); „Dual dedicated scan buttons” |
| 0:21–0:27 | W wersji ze skanerem dalekiego zasięgu odczytasz kod z ręki i z najwyższej półki regału, bez sięgania po drabinę. | „SE55 / Skaner dalekiego zasięgu”; zielona wiązka do etykiety z bliska, potem do etykiety na najwyższej półce regału | spec: SE55 Advanced Range z IntelliFocus, „scan items in hand or on the highest warehouse shelf” |
| 0:27–0:32 | Zeskanowany kod od razu trafia do Twojego programu magazynowego, bez programowania. | ekran TC22 z aplikacją „Kompletacja”: kod wpisuje się w pole, pozycje dostają ✓, „Zamówienie skompletowane”; „DataWedge / Kod trafia prosto do Twojego programu / Bez programowania, w standardzie” | spec (Mobility DNA Professional, w standardzie): „Enter barcodes into your apps right out of the box — no programming required” |
| 0:32–0:42 | Terminal znosi wielokrotne upadki na twardą posadzkę, a w osłonie nawet z półtora metra na beton. Jest też wodoszczelny i pyłoszczelny w klasie IP68. | upadek TC22 na posadzkę, miara „1,3 m / wielokrotne upadki na płytki na betonie”; osłona SG-TC2L-BOOT-01, „1,5 m / na beton, w osłonie”; krople na ekranie, „Wodoszczelny / Pyłoszczelny / IP68” | spec: „Multiple 4.5 ft/1.3 m drops to tile over concrete”, „Multiple 5 ft./1.5 m drops to concrete … with protective boot”, „IP68 and IP65”, „waterproof, dustproof” |
| 0:42–0:49 | Standardowa bateria wystarcza na całą zmianę, a powiększona na kilka zmian. Jest wymienna, więc terminal nie musi czekać na ładowanie. | TC22 z tyłu; „3800 mAh / standardowa: cała zmiana”, „5200 mAh / powiększona: kilka zmian” z paskami zmian; bateria wysuwa się i wraca z kliknięciem; „Wymienna bateria / Terminal nie czeka na ładowanie” | spec: „standard 3800 mAh battery for full shift power; the extended 5200 mAh battery for multi-shift power”, „never need to take the device out of service for charging” |
| 0:49–0:54 | Do kompletacji dołóż uchwyt pistoletowy, a do ładowania stację na pięć terminali. | uchwyt TRG-TC2L-SNP1-01 (zdjęcie producenta), potem stacja CRD-TC2L-BS5CO-01 | spec: snap-on trigger handle, multi-slot cradles; sklep: akcesoria TC22 |
| 0:54–1:09 | Zebrę TC22 z akcesoriami kupisz w naszym sklepie na serwis-zebry.pl, a gdy będzie potrzebna naprawa, zajmie się nią autoryzowany serwis Zebra. Link masz w opisie. | lewa połowa pusta (elementy końcowe YouTube); TC22 i „Zebra TC22 / serwis-zebry.pl / Autoryzowany serwis Zebra”, logo TAKMA i Zebra, „Link masz w opisie ↓” | sklep `/sklep/terminale-mobilne/zebra-tc22`, serwis `/serwis-terminali-zebra` |

## Decyzje

- **Wi-Fi 6E pominięte:** według przypisu 2 karty Zebry wymaga licencji Mobility DNA Enterprise. Łączność nie jest w lektorze — w magazynie wystarcza Wi-Fi.
- **Upadki:** bez osłony Zebra podaje 1,3 m na płytki położone na betonie, a 1,5 m na beton tylko z osłoną (karta produktu w sklepie pisze tylko o 1,5 m z osłoną). Lektor: „wielokrotne upadki na twardą posadzkę, a w osłonie nawet z półtora metra na beton”, dokładne wartości na planszy.
- **Bez numerów skanerów w lektorze:** „skaner dalekiego zasięgu” zamiast „SE55” (pewna wymowa w eleven_v4); SE55 tylko na planszy. SE4710 nie pada wcale.
- **Bez „hot swap”, RFID, PTT, Workstation Connect:** hot swap nie jest podany dla TC22, reszta wymaga licencji albo dodatkowego sprzętu; nie w temacie magazynu e-commerce.
- **„w standardzie”, nie „za darmo”:** DataWedge jest w Mobility DNA Professional („no-cost” w karcie Zebry), ale zasady kanału zabraniają „darmowy / bezpłatny”.
- **Bez cen** (zasada kanału) i bez wyliczania modeli; pierwsze zdanie z „Czy”, „Link masz w opisie” po adresie.
- Produkty w aplikacji na ekranie (kubek, ręcznik, świeca) i etykieta „ZAMÓWIENIE 1042” to ilustracja — nie prawdziwe dane.

## YouTube (szkic — wgrywanie po decyzji Jakuba o miniaturze i terminie)

**Tytuł:** Zebra TC22 – terminal do magazynu i e-commerce: skaner, upadki, bateria na całą zmianę

**Opis:** `opis-youtube.txt`.

**Tagi:** zebra tc22, terminal zebra tc22, terminal mobilny do magazynu, terminal do e-commerce, skaner do magazynu, zebra tc22 se55, zebra tc22 datawedge, terminal mobilny android, zebra tc22 bateria, zebra tc22 akcesoria, kolektor danych zebra, terminal zebra cena

## Pliki

`sceny.json`, `slowa.json`, `lektor-surowy.mp3`, `lektor.mp3`, `muzyka.mp3`, `napisy-pl.srt`, `obrazy/` (wycięte zdjęcia producenta i logotypy), `fonty/` (Inter z Google Fonts, licencja OFL), `dzwieki/` (lokalnie, poza gitem).
Render (z `wideo/`):

```bash
npx remotion render src/index.ts TC22-Produkt out/tc22-produkt.mp4
```
