# Zebra ZT230: drukarka ciągle zrywa taśmę barwiącą

**Zlecenie:** seria „jedna usterka = jeden film” na ZT220 i ZT230.
**Dlaczego ta usterka:** po zerwaniu zwykle zakłada się taśmę od nowa i pęka znowu; przyczyną najczęściej jest za wysokie zaczernienie, a nie sama taśma.
**Format:** 1:02 s, 1920×1080, 60 kl./s, kompozycja `zt230-zrywa-tasme` (`wideo/src/zt231/Zrywa200.tsx`, eksport `Zt230ZrywaTasme`, zestawy `Zestaw.tsx` i `Zestaw200.tsx`, model `model.ts` + `obudowa200.ts`, wersja `'ZT230'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> Zrywa200`; lista filmów serii: `node scripts/zt-seria.mjs` (pisze `src/zt231/Seria.ts`).
**Źródła:** ZT220/ZT230 User Guide (Zebra): tabela diod i komunikatów (Ribbon Out), opis usterek (zerwana lub stopiona taśma: za wysokie zaczernienie, zmniejszyć i wyczyścić głowicę), ładowanie taśmy, próba strony z farbą etykietą samoprzylepną, zakres zaczernienia 0–30.

## Pomysł na ruch

- motyw: napięcie; czarna taśma napina się przez cały kadr, cienieje w środku i pęka, a kadr pęka razem z nią i rozskakuje się na dwie strony
- brzeg rozdarcia jest poszarpany i biały jak na przedartej folii, a obie połowy taśmy odskakują i falują
- po każdej czynności z lektora taśma jest szersza i wytrzymuje więcej szarpnięć
- podział kadru w scenie ustawień to ta sama taśma ustawiona pionowo: z każdym krokiem zaczernienia w dół przewężenie się cofa
- na końcu taśma nie pęka: ciągnie za sobą następną scenę i biegnie równo za drukarką
- zielone zalanie pół sekundy po starcie sceny 9

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy w twojej drukarce Zebra ZT230 ciągle zrywa się taśma barwiąca? | ZT230 od pierwszej klatki, drukarka drukuje; czarna taśma wpada w kadr, trzy razy się napina, cienieje i pęka razem z kadrem; panel z ekranem ALERT / RIBBON OUT i migającą SUPPLIES, czerwone koło z tej diody, ZERWANA TAŚMA |
| 0:05 | Najczęściej przepala ją głowica. Zaczernienie jest za wysokie. | głowica od spodu: rozgrzana linia przepala przeciąganą taśmę, „głowica przepala taśmę”; skala zaczernienia rośnie, „za wysokie zaczernienie”; taśma pęka w poprzek, kadr rozchodzi się w górę i w dół |
| 0:09 | Otwórz pokrywę, podnieś głowicę i wyjmij zerwaną taśmę. Uważaj, głowica może być gorąca. | pokrywa w górę, dźwignia, głowica podniesiona; „zerwana taśma” zjeżdża z trzpieni razem z rolkami; „głowica może być gorąca”; szersza taśma w poprzek kadru pęka |
| 0:15 | Na głowicy zostają resztki taśmy. Przetrzyj ją patyczkiem z alkoholem izopropylowym i poczekaj, aż wyschnie. | głowica od spodu, strzępki na brązowym pasku, „resztki taśmy”; patyczek zbiera je po drodze, „alkohol izopropylowy”; mokry ślad wysycha od lewej, „aż wyschnie” |
| 0:21 | Załóż taśmę od nowa. Przeciągnij ją pod głowicą, nawiń na gilzę i zrób kilka obrotów. | rolka i gilza na trzpienie, taśma „pod głowicą”, „na gilzę”, „kilka obrotów”, dźwignia w dół; taśma w poprzek kadru wytrzymuje dłużej, zanim pęknie |
| 0:27 | Naciśnij lewy przycisk pod ekranem i wejdź w ustawienia. Zmniejsz zaczernienie o kilka kroków. Ustaw najniższe, przy którym druk jest wyraźny. | z lewej panel ZT230: lewy przycisk, menu, DARKNESS od 20.0 w dół, z prawej druk; dzieli je pionowa taśma, która z każdym krokiem cienieje mniej; „druk za blady”, krok w górę, „najniższe z wyraźnym drukiem” |
| 0:35,5 | Dalej się zrywa? Sprawdź, po której stronie taśmy jest farba. Ma być na zewnątrz rolki. | szeroka taśma opiera się najdłużej i pęka; rolka taśmy w pustej przestrzeni odwija koniec i wywija go spodem do góry: matowa „farba”, błyszcząca „folia”; koniec nawija się z powrotem, „farba na zewnątrz rolki” |
| 0:41 | Przyklej do rolki róg etykiety i oderwij go. Została na nim farba? Taśma jest dobra. | etykieta przykleja się rogiem do rolki, odrywa i odwraca: na kleju czarna plama, „farba na rogu”, „taśma dobra”; na rolce zostaje jaśniejsze miejsce |
| 0:46,5 | Taśma przechodzi cała, a druk jest czysty? Gotowe. | taśma nie pęka: ciągnie za sobą następną scenę i biegnie równo za drukarką; ekran PRINTER READY, zielone koło z diody STATUS, „taśma cała”, „czysty druk”, GOTOWE rozciąga się na całą szerokość |
| 0:50 | Dalej się zrywa? Głowica może być uszkodzona. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | taśma za drukarką pęka razem z kadrem; porysowana linia druku głowicy od spodu, „głowica do sprawdzenia”; plansza serwisu |

## Fakty

- zerwana taśma: STATUS świeci na czerwono, SUPPLIES miga na czerwono; ZT230 pokazuje ALERT / RIBBON OUT
- za wysokie zaczernienie przepala taśmę; ustawia się najniższe, przy którym druk jest wyraźny
- skala zaczernienia od 0 do 30
- głowica może być gorąca zaraz po druku
- głowicę czyści się patyczkiem z alkoholem izopropylowym i czeka, aż wyschnie
- zerwanej taśmy nie skleja się, tylko zakłada od nowa pod głowicą i na gilzę
- farba na taśmie ma być na zewnątrz rolki
- próba: klejąca strona etykiety przyłożona do zewnętrznej strony rolki; jeśli zostaje na niej farba, taśma jest nawinięta właściwie
