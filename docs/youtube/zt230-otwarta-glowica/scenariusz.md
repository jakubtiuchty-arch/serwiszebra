# Zebra ZT230: otwarta głowica

**Zlecenie:** seria „jedna usterka = jeden film” na ZT220 i ZT230.
**Dlaczego ta usterka:** drukarka stoi, choć z zewnątrz wygląda na zamkniętą: wystarczy, że dźwignia nie doszła do końca albo pod głowicą leży pogięta etykieta.
**Format:** 45,5 s, 1920×1080, 60 kl./s, kompozycja `zt230-otwarta-glowica` (`wideo/src/zt231/Otwarta200.tsx`, eksport `Zt230OtwartaGlowica`, zestawy `Zestaw.tsx` i `Zestaw200.tsx`, model `model.ts` + `obudowa200.ts`, wersja `'ZT230'`).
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
| 0:00 | Czy twoja Zebra ZT230 pokazuje komunikat „Head Open”, chociaż głowica jest zamknięta? | dwie połowy ZT230 i drukarki zatrzaskują się; czerwone zalanie ze STATUS, HEAD OPEN / CLOSE HEAD na ekranie, w prawej szczęce zamknięta głowica |
| 0:06 | To znaczy: głowica jest otwarta. Dopóki nie zamknie się do końca, drukarka stoi. | OTWARTA na czerwonym, pod słowem klin w drukarce; z boku dwie próby domknięcia, „głowica niedomknięta”; STOI, pod słowem znów klin |
| 0:11 | Otwórz pokrywę i obróć dźwignię do góry. Uważaj, głowica może być gorąca. | pokrywa w górę, dźwignia do góry, klin rośnie razem z głowicą; żółty podpis „gorąca głowica” |
| 0:16 | Sprawdź, czy nic pod nią nie leży. Wyjmij pogięte etykiety i wygładź taśmę. | zbliżenie pod głowicę: pogięta etykieta wyjeżdża, taśma się prostuje |
| 0:21 | Teraz obróć dźwignię w dół, do samego końca. Ma zablokować głowicę. | dźwignia w dół „do samego końca”, klin się zwęża i znika przy zatrzaśnięciu, „głowica zablokowana” |
| 0:25,5 | Komunikat zniknął? Naciśnij PAUSE i drukuj dalej. | PRINTER READY, zielone zalanie ze STATUS, przycisk pauzy, DRUKUJE |
| 0:29 | Komunikat nie znika? Drukarka dalej nie widzi, że głowica jest zamknięta. | klin wraca: z lewej HEAD OPEN, „komunikat zostaje”, z prawej zamknięta głowica i próba domknięcia |
| 0:33,5 | Nie działa czujnik zamknięcia głowicy. To naprawa w serwisie. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | schemat: zatrzask wchodzi w czujnik, sygnał się urywa, „czujnik zamknięcia głowicy”, „naprawa w serwisie”; plansza serwisu |

## Fakty

- otwarta albo niedomknięta głowica: STATUS świeci na czerwono, PAUSE na żółto; ZT230 pokazuje HEAD OPEN / CLOSE HEAD
- drukarka nie drukuje, dopóki głowica nie jest zablokowana
- głowica może być gorąca i oparzyć
- ZT220 świeci tak samo przy zaciętej gilotynie
- gdy głowica jest zamknięta, a błąd zostaje, nie działa czujnik jej otwarcia: naprawa w serwisie
- miejsca i budowy czujnika dokumentacja nie pokazuje, dlatego w filmie jest schemat podpisany „schemat”
