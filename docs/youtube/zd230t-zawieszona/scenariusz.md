# Zebra ZD230t: świeci na żółto i na nic nie reaguje

**Zlecenie:** seria „jedna usterka = jeden film” na ZD220d, ZD220t, ZD230d i ZD230t.
**Dlaczego ta usterka:** zawieszona drukarka wygląda na sprawną: świeci, a nie drukuje i nie słucha przycisków; pomaga dopiero kolejność od wyłączenia, przez reset, do oprogramowania.
**Format:** 52 s, 1920×1080, 60 kl./s, kompozycja `zd230t-zawieszona` (`wideo/src/zd220/Zawieszona.tsx`, eksport `Zd230tZawieszona`, zestaw `wideo/src/zd220/Zestaw.tsx`, model `wideo/src/zd220/model.ts`, wersja `'ZD230t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `ZT_KAT=zd220 wideo/scripts/zt-final.sh <katalog> <gotowe> zd220/Zawieszona`; lista filmów serii: `ZT_KAT=zd220 node scripts/zt-seria.mjs` (pisze `src/zd220/Seria.ts`).
**Źródła:** ZD200 Series User Guide (Zebra), wersja termotransferowa: zablokowana drukarka (wszystkie światła świecą), przycisk zasilania, tryby przycisku FEED, ponowne wgranie oprogramowania programem Zebra Setup Utilities.

## Pomysł na ruch

- motyw „zamrożony obraz”: druk staje w połowie etykiety, razem z nim staje kamera, a żółta linia obiega cały kadr
- ta sama żółta linia obiega potem to, na co trzeba poczekać: przycisk zasilania z licznikiem sekund, wtyczkę, przycisk ze strzałką, a na ekranie komputera zmienia się w pasek postępu
- żółte zalanie z diody i ZAWIESZONA; gdy dioda gaśnie, żółte tło kurczy się do niej
- z tyłu drukarki okienko z diodą pokazuje, że po wyjęciu kabla światło gaśnie; okienko rośnie do następnej sceny
- etykieta zatrzymana w połowie rusza na dobre dopiero w scenie GOTOWE (pół sekundy po starcie sceny 9)

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja drukarka Zebra ZD230t świeci na żółto i na nic nie reaguje? | druk staje w połowie etykiety, kadr zamiera; zbliżenie diody, trzy naciśnięcia przycisków bez skutku |
| 0:06 | Drukarka się zawiesiła. Przytrzymaj przycisk zasilania przez pięć sekund, aż zgaśnie. | żółte zalanie, ZAWIESZONA; przycisk zasilania z licznikiem do pięciu sekund, dioda gaśnie i zabiera żółte tło |
| 0:11 | Nie gaśnie? Wyjmij kabel zasilania, poczekaj chwilę i podłącz go z powrotem. | dioda dalej świeci, przelot do tyłu: wtyczka zasilania wychodzi, chwila przerwy, wraca do gniazda; w okienku widać diodę |
| 0:15,5 | Włącz drukarkę krótkim naciśnięciem. | okienko rośnie do pełnego kadru, krótkie naciśnięcie, dioda zapala się na zielono |
| 0:18 | Zawiesza się znowu? Przywróć ustawienia fabryczne. Przytrzymaj przycisk ze strzałką. | druk rusza i znowu staje; panel, przycisk ze strzałką z linią czekania |
| 0:23 | Dioda mignie raz, potem dwa razy, a na końcu trzy razy. Dopiero wtedy puść. | jedno, dwa i trzy mignięcia diody z kropkami, puszczenie po trzeciej grupie |
| 0:28 | To kasuje twoje ustawienia, więc potem skalibruj etykiety od nowa. | karta „twoje ustawienia”: trzy suwaki wracają na środek; kalibracja etykiet do dwóch mignięć |
| 0:32 | Nie pomogło? Wgraj oprogramowanie drukarki jeszcze raz, programem z naszej strony. | komputer i kabel USB, pasek postępu w programie Zebra Setup Utilities, dioda miga na zielono |
| 0:36,5 | Dioda świeci na zielono, a drukarka drukuje? Gotowe. | zielone zalanie, GOTOWE, etykieta jedzie do końca |
| 0:40 | Dalej się zawiesza? Uszkodzona może być płyta główna. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | druk staje jeszcze raz, żółte zalanie, schemat płyty głównej; plansza serwisu |

## Fakty

- zablokowana drukarka: świecą się wszystkie światła i nic nie miga; model ma jedną diodę, więc świeci stale na żółto (lektor mówi o tym w pierwszym zdaniu)
- wyłączenie: przycisk zasilania przytrzymany od 4 do 9 sekund; włączenie: krótkie naciśnięcie, krócej niż 2 sekundy
- ustawienia fabryczne: przycisk FEED przytrzymany do trzeciej grupy mignięć (jedno, dwa, trzy)
- kalibracja: przycisk FEED przytrzymany do drugiej grupy mignięć (jedno, dwa)
- ponowne wgranie oprogramowania: Zebra Setup Utilities; w trakcie STATUS miga na zielono
- karta ustawień i schemat płyty głównej są umowne; okno programu nie naśladuje prawdziwego wyglądu
