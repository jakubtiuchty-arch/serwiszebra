# Zebra ZD621d: akumulator w podstawie drukarki nie ładuje się

**Zlecenie:** seria „jedna usterka = jeden film” na ZD620d, ZD620t, ZD621d i ZD621t.
**Dlaczego ta usterka:** czerwona dioda na podstawie ma dwa znaczenia: miganie to temperatura, światło stałe to błąd akumulatora; bez tej wiedzy wymienia się sprawny akumulator albo czeka na ładowanie, które rusza dopiero poniżej 90%.
**Format:** 1:00,5 s, 1920×1080, 60 kl./s, kompozycja `zd621d-akumulator-nie-laduje` (`wideo/src/zd62x/AkumulatorNieLaduje.tsx`, eksport `Zd621dAkumulatorNieLaduje`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'ZD621d'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> zd62x/AkumulatorNieLaduje`; lista filmów serii: `ZT_KAT=zd62x node scripts/zt-seria.mjs` (pisze `src/zd62x/Seria.ts`).
**Źródła:** ZD620 User Guide i ZD621 User Guide (Zebra): instrukcje ZD620 i ZD621: „Battery Indicators and Controls”, tabela znaczeń diod, ładowanie akumulatora, usuwanie problemów z akumulatorem.

## Pomysł na ruch

- kadr jest wskaźnikiem naładowania: sceny wchodzą od dołu trzema pasami, jak trzy kreski na podstawie drukarki
- dopóki akumulator nie ładuje, pasy ruszają i opadają; po naprawie idą w górę jednym ruchem, a gdy błąd wraca, obraz się rozładowuje
- czerwone, żółte i zielone zalanie wychodzi zawsze z samej diody na podstawie
- duży wskaźnik z podziałką godzin i linią 90% oraz termometr z trzema strefami
- zielone zalanie i GOTOWE na słowach „górna dioda”, potem czerwona dioda i wymiana akumulatora

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy akumulator w twojej drukarce Zebra ZD621d świeci na czerwono i nie ładuje się? | nazwa modelu nad drukarką na podstawie z akumulatorem; górna dioda zapala się na czerwono, czerwone zalanie, BRAK ŁADOWANIA |
| 0:06,5 | Naciśnij przycisk na akumulatorze. Diody migną trzy razy, a potem pokażą, ile zostało prądu. | tył akumulatora: biały przycisk wciśnięty; kamera okrąża drukarkę, wszystkie diody migają trzy razy; obok trzy ikony: pełny, niepełny, do naładowania |
| 0:12,5 | Górna dioda pokazuje stan akumulatora. Żółta znaczy: ładuje się. Zielona: jest naładowany. | górna dioda z bliska: żółte zalanie, ładuje się; zielone zalanie, naładowany |
| 0:19 | Podłącz zasilacz do gniazda w akumulatorze. Ładowanie od zera trwa około dwóch godzin. | wtyczka zasilacza wchodzi do gniazda w akumulatorze; duży wskaźnik rośnie od 0 do 100% przy podziałce 0, 1 i 2 godziny |
| 0:24,5 | Ładowanie rusza dopiero poniżej dziewięćdziesięciu procent i zatrzymuje się, gdy drukarka drukuje. Tak ma być. | wskaźnik spada poniżej linii 90% i ładowanie rusza; drukarka drukuje, wskaźnik stoi ze znakiem pauzy, potem rośnie dalej |
| 0:30,5 | Miga na czerwono? Akumulator jest za gorący albo za zimny. Zostaw go w pokojowej temperaturze i sprawdź później. | górna dioda miga na czerwono, termometr: za gorący, za zimny, temperatura pokojowa; dioda zmienia się na żółtą |
| 0:37,5 | Świeci na czerwono bez przerwy? W środku jest błąd. Wyjmij akumulator, włóż go z powrotem i naładuj. | dioda świeci na czerwono bez przerwy, czerwone zalanie; akumulator wyjeżdża z podstawy, wraca, wtyczka zasilacza wchodzi do gniazda |
| 0:44 | Górna dioda jest zielona? Gotowe. | górna dioda zielona, zielone zalanie, GOTOWE |
| 0:47 | Dalej czerwona? Akumulator jest zużyty albo uszkodzony i trzeba go wymienić. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | obraz się rozładowuje, dioda znowu czerwona; stary akumulator wyjeżdża, wjeżdża nowy; plansza serwisu |

## Fakty

- przycisk kontrolny jest z tyłu akumulatora; po naciśnięciu diody migają trzy razy, a potem kreski pokazują poziom naładowania
- górna dioda: zielona = akumulator naładowany i sprawny, żółta = ładuje się, czerwona = błąd wewnętrzny, migająca na czerwono = za wysoka albo za niska temperatura
- zasilacz podłącza się do gniazda w akumulatorze; pełne ładowanie trwa około dwóch godzin
- ładowanie rusza dopiero poniżej 90% pojemności
- akumulator nie ładuje się w czasie druku
- akumulator za gorący albo za zimny zostawia się w temperaturze pokojowej i sprawdza ponownie
- przy stałej czerwonej diodzie akumulator wyjmuje się i sprawdza; gdy błąd wraca, akumulator wymienia się na nowy
