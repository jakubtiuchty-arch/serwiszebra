# Zebra ZT220: otwarta głowica

**Zlecenie:** seria „jedna usterka = jeden film” na ZT220 i ZT230.
**Dlaczego ta usterka:** drukarka stoi, choć z zewnątrz wygląda na zamkniętą: wystarczy, że dźwignia nie doszła do końca albo pod głowicą leży pogięta etykieta.
**Format:** 47,5 s, 1920×1080, 60 kl./s, kompozycja `zt220-otwarta-glowica` (`wideo/src/zt231/Otwarta200.tsx`, eksport `Zt220OtwartaGlowica`, zestawy `Zestaw.tsx` i `Zestaw200.tsx`, model `model.ts` + `obudowa200.ts`, wersja `'ZT220'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> Otwarta200`; lista filmów serii: `node scripts/zt-seria.mjs` (pisze `src/zt231/Seria.ts`).
**Źródła:** ZT220/ZT230 User Guide (Zebra): tabela diod i komunikatów (Head Open, czujnik otwarcia głowicy, Cut Error), zakładanie etykiet i taśmy, ostrzeżenie o gorącej głowicy.

## Pomysł na ruch

- motyw: zatrzask; kadr składa się z dwóch szczęk na wspólnym zawiasie pod dolnym brzegiem
- szczęki wpadają z boków i uderzają o siebie; dopóki głowica jest niedomknięta, zostaje między nimi klin w kolorze błędu
- szew idzie tam, gdzie drukarka naprawdę się dzieli (panel i pokrywa); wielkie słowo łączy się w locie i stoi jako całość, a klin kończy się pod jego literami
- klin zamyka się razem z dźwignią głowicy i znika dopiero przy zablokowaniu
- ostatnie sceny: klin wraca, z lewej diody albo komunikat, z prawej przyczyna
- zielone zalanie z diody STATUS przy słowach o zielonej diodzie albo o zniknięciu komunikatu

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZT220 świeci naraz na czerwono i na żółto? | dwie połowy ZT220 i drukarki zatrzaskują się; czerwone zalanie ze STATUS, prawa szczęka żółta od PAUSE, klin między diodami |
| 0:04,5 | Czerwony STATUS i żółta PAUSE znaczą: głowica jest otwarta. Dopóki nie zamknie się do końca, drukarka stoi. | OTWARTA na czerwonym, pod słowem klin w drukarce; z boku dwie próby domknięcia, „głowica niedomknięta”; STOI, pod słowem znów klin |
| 0:11,5 | Otwórz pokrywę i obróć dźwignię do góry. Uważaj, głowica może być gorąca. | pokrywa w górę, dźwignia do góry, klin rośnie razem z głowicą; żółty podpis „gorąca głowica” |
| 0:16,5 | Sprawdź, czy nic pod nią nie leży. Wyjmij pogięte etykiety i wygładź taśmę. | zbliżenie pod głowicę: pogięta etykieta wyjeżdża, taśma się prostuje |
| 0:21,5 | Teraz obróć dźwignię w dół, do samego końca. Ma zablokować głowicę. | dźwignia w dół „do samego końca”, klin się zwęża i znika przy zatrzaśnięciu, „głowica zablokowana” |
| 0:26 | STATUS jest zielony? Naciśnij PAUSE i drukuj dalej. | zielone zalanie ze STATUS, przycisk pauzy, DRUKUJE |
| 0:30 | Masz drukarkę z gilotyną? Te same diody świecą też, gdy zatnie się ostrze. | przednia osłona zjeżdża, moduł gilotyny wjeżdża na jej miejsce i zaskakuje; klin wraca: z lewej „te same diody”, z prawej „zacięte ostrze” z czerwoną krawędzią |
| 0:34,5 | Dalej nic? Nie działa czujnik zamknięcia głowicy. To naprawa w serwisie. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | schemat: zatrzask wchodzi w czujnik, sygnał się urywa, „czujnik zamknięcia głowicy”, „naprawa w serwisie”; plansza serwisu |

## Fakty

- otwarta albo niedomknięta głowica: STATUS świeci na czerwono, PAUSE na żółto; ZT230 pokazuje HEAD OPEN / CLOSE HEAD
- drukarka nie drukuje, dopóki głowica nie jest zablokowana
- głowica może być gorąca i oparzyć
- ZT220 świeci tak samo przy zaciętej gilotynie
- gdy głowica jest zamknięta, a błąd zostaje, nie działa czujnik jej otwarcia: naprawa w serwisie
- miejsca i budowy czujnika dokumentacja nie pokazuje, dlatego w filmie jest schemat podpisany „schemat”
