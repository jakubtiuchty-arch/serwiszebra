# Zebra ZD220t: nie drukuje w zimnym pomieszczeniu

**Zlecenie:** seria „jedna usterka = jeden film” na ZD220d, ZD220t, ZD230d i ZD230t.
**Dlaczego ta usterka:** w zimnym pomieszczeniu drukarka nie drukuje, dopóki głowica się nie ogrzeje, a przy zbyt szybkim ogrzaniu w środku może skroplić się woda.
**Format:** 45,5 s, 1920×1080, 60 kl./s, kompozycja `zd220t-zimna-glowica` (`wideo/src/zd220/ZimnaGlowica.tsx`, eksport `Zd220tZimnaGlowica`, zestaw `wideo/src/zd220/Zestaw.tsx`, model `wideo/src/zd220/model.ts`, wersja `'ZD220t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `ZT_KAT=zd220 wideo/scripts/zt-final.sh <katalog> <gotowe> zd220/ZimnaGlowica`; lista filmów serii: `ZT_KAT=zd220 node scripts/zt-seria.mjs` (pisze `src/zd220/Seria.ts`).
**Źródła:** ZD200 Series User Guide (Zebra), wersja termotransferowa: warunki pracy (5–41 °C), błąd PRINTHEAD UNDER TEMP, włączanie i wyłączanie przyciskiem POWER.

## Pomysł na ruch

- film prowadzi temperatura: tło przechodzi płynnie z ciepłego w chłodny błękit i z powrotem, a termometr z progiem 5 °C przy lewym brzegu rośnie i spada razem z nim
- otwarcie: ciepło ucieka z kadru, słupek mija 5 °C i dokładnie wtedy druk staje; na zimnym tle ZA ZIMNO
- przeniesienie: cała drukarka unosi się i przejeżdża przez granicę stref z zimnego tła na ciepłe
- nagłe ogrzanie: słupek i tło skaczą na pomarańczowo, na częściach w środku pojawiają się krople
- odwrócenie motywu na końcu: w kadrze jest ciepło, a termometr pokazuje zimno, bo uszkodzony jest czujnik w głowicy
- dioda świeci stale albo jest zgaszona, bez podpisu: instrukcja przy tym błędzie nie podaje kodu migania

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZD220t stoi w zimnym pomieszczeniu i nie drukuje? | drukarka drukuje, tło stygnie, słupek spada poniżej 5 °C i druk staje; ZA ZIMNO |
| 0:05,5 | Głowica może być za zimna. Drukarka potrzebuje co najmniej pięciu stopni. | klapa w górę, głowica za taśmą barwiącą, podpis „głowica za zimna” przy odsłoniętym końcu płytki; próg rozwija się w „co najmniej 5 °C” |
| 0:10 | Wyłącz ją. Przytrzymaj przycisk zasilania przez pięć sekund. | panel: ramka przytrzymania na przycisku zasilania, liczby od 1 do 5, dioda gaśnie |
| 0:13,5 | Przenieś drukarkę w cieplejsze miejsce i zostaw, niech ogrzeje się sama. | drukarka unosi się, przejeżdża do ciepłej strefy i staje; słupek sam dochodzi do 5 °C |
| 0:17,5 | Nie używaj suszarki ani grzejnika. Przy nagłym ogrzaniu w środku skrapla się woda. | znaki suszarki i grzejnika przekreślone; tło pomarańczowe, klapa w górę, krople na głowicy, w pokrywie i na pulpicie |
| 0:22,5 | Dopiero ciepłą drukarkę włącz krótkim naciśnięciem. | tło ciepłe, próg zielony; panel, krótkie naciśnięcie, dioda żółta, potem zielona |
| 0:26 | Wydruk jest wyraźny? Gotowe. | zielone zalanie, GOTOWE, „wyraźny wydruk” |
| 0:28,5 | Drukarka jest ciepła, a błąd wraca? Wyłącz ją i włącz jeszcze raz. | żółte zalanie z diody, „błąd wraca”; wyłączenie z ramką i ponowne krótkie naciśnięcie |
| 0:33 | To nie pomaga? Uszkodzony może być czujnik temperatury w głowicy. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | klapa w górę, głowica; słupek spada mimo ciepła, termometr przekreślony, „uszkodzony czujnik temperatury”; plansza serwisu |

## Fakty

- praca drukarki: od 5 do 41 °C
- za zimna głowica: wyłączyć, przenieść w cieplejsze miejsce i poczekać, aż drukarka ogrzeje się sama
- przy zbyt szybkiej zmianie temperatury w drukarce i na niej może skroplić się wilgoć
- drugi powód tego błędu: uszkodzony czujnik temperatury (termistor) głowicy; wyłączyć, włączyć, potem serwis
- przycisk zasilania: krótko włącza, przytrzymany 4–9 s wyłącza; podczas startu dioda świeci na żółto, potem stale na zielono
