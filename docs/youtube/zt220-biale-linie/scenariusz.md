# Zebra ZT220: białe pionowe linie na etykietach

**Zlecenie:** seria „jedna usterka = jeden film” na ZT220 i ZT230.
**Dlaczego ta usterka:** żadna dioda ani komunikat nie pokazuje tej usterki, a najczęściej wystarcza wyczyścić głowicę i wałek; dopiero linia zawsze w tym samym miejscu oznacza spalony punkt.
**Format:** 53,5 s, 1920×1080, 60 kl./s, kompozycja `zt220-biale-linie` (`wideo/src/zt231/BialeLinie200.tsx`, eksport `Zt220BialeLinie`, zestawy `Zestaw.tsx` i `Zestaw200.tsx`, model `model.ts` + `obudowa200.ts`, wersja `'ZT220'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> BialeLinie200`; lista filmów serii: `node scripts/zt-seria.mjs` (pisze `src/zt231/Seria.ts`).
**Źródła:** ZT220/ZT230 User Guide (Zebra): czyszczenie głowicy i wałka alkoholem izopropylowym, rozładowanie ładunku na metalowej ramie, test głowicy z przyciskiem PAUSE (15 etykiet), wymiana głowicy.

## Pomysł na ruch

- film prowadzi jedna biała linia: ta sama, która psuje wydruk, przecina cały kadr z góry na dół
- linia działa jak wycieraczka: przejeżdża od brzegu do brzegu i zostawia za sobą następną scenę
- w spoczynku linie stoją na tle, za drukarką i między literami wielkich słów, nigdy na nich
- patyczek mija chory punkt i jego linia spada z kadru; dwie znikają, trzecia zostaje, aż do testu po wyczyszczeniu wałka
- ostatnia linia spada tuż przed zielonym zalaniem z diody STATUS, pół sekundy po starcie sceny 8
- w ostatniej scenie linia wraca zawsze w to samo miejsce i wyjeżdża z kadru dopiero razem z głowicą

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZT220 zostawia na etykietach białe linie? | wielka nazwa modelu, drukarka drukuje i na etykietach przybywa białych linii; najazd na etykietę; linia przejeżdża przez kadr i zostawia czerń wydruku, BIAŁE LINIE |
| 0:04 | Głowica drukuje rzędem setek małych punktów. Biała linia to punkt, który nie grzeje. | głowica od spodu: rząd punktów zapala się od lewej, „setki małych punktów”; czarny druk wyjeżdża spod rzędu, „biała linia”; zbliżenie punktu, który „nie grzeje” |
| 0:09,5 | Czasem jest tylko brudny. Otwórz pokrywę, podnieś głowicę i wyjmij taśmę oraz etykiety. | makro: „brud” na punkcie; pokrywa i głowica w górę, „taśma i etykiety na bok” |
| 0:15 | Dotknij metalowej ramy drukarki. Ładunek z rąk może uszkodzić głowicę. | „metalowa rama” z falą dotyku; żółte tło, znak ładunku przeskakuje na głowicę, „ładunek szkodzi głowicy” |
| 0:19,5 | Patyczkiem z alkoholem izopropylowym przetrzyj brązowy pasek, od końca do końca. | patyczek z alkoholem, „alkohol izopropylowy”, „brązowy pasek”, „od końca do końca”; dwie linie spadają z kadru, trzecia zostaje |
| 0:24,5 | Wyczyść też wałek i obracaj go ręką. Poczekaj, aż alkohol odparuje. | wałek: patyczek, „obracaj wałek ręką”, mokra warstwa znika, „aż alkohol odparuje” |
| 0:29 | Teraz test. Wyłącz drukarkę, przytrzymaj PAUSE i włącz ją. Wydrukuje piętnaście etykiet. | linia dzieli kadr na przełącznik i panel: „wyłącz”, „przytrzymaj PAUSE”, „włącz”; drukarka wysuwa test, małe etykiety układają się w siatkę, „test: 15 etykiet” |
| 0:35 | Linia zniknęła? Gotowe. Czyść głowicę przy każdej nowej rolce taśmy. | ostatnia linia spada, zielone zalanie z diody STATUS, GOTOWE; głowica i nowa rolka taśmy, „czyść głowicę”, „przy każdej nowej rolce taśmy” |
| 0:39,5 | Linia jest zawsze w tym samym miejscu? Ten punkt jest spalony i trzeba wymienić głowicę. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | trzy etykiety nachodzą na siebie, ich linie są w jednym miejscu, „zawsze w tym samym miejscu”; makro: „spalony punkt”; stara głowica odjeżdża razem z linią, wjeżdża nowa, „głowica do wymiany”; plansza serwisu |

## Fakty

- białe linie nie wywołują błędu: STATUS świeci na zielono, na ekranie ZT230 nie ma komunikatu
- głowicę i wałek czyści się alkoholem izopropylowym, głowicę od końca do końca brązowego paska
- przed dotknięciem okolic głowicy trzeba rozładować ładunek o metalową ramę
- PAUSE przytrzymany przy włączaniu drukuje 15 etykiet testu głowicy; przycisk trzyma się do zgaśnięcia pierwszej diody (film przechodzi do wydruku wcześniej)
- czyszczenie głowicy po każdej rolce taśmy
- linia zawsze w tym samym miejscu po czyszczeniu: spalony punkt, głowica do wymiany
