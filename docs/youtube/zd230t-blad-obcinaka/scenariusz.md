# Zebra ZD230t: z obcinakiem miga na czerwono: zablokowany nóż

**Zlecenie:** seria „jedna usterka = jeden film” na ZD220d, ZD220t, ZD230d i ZD230t.
**Dlaczego ta usterka:** obcinak to częsta opcja ZD230 w magazynach; po zablokowaniu noża drukarka staje, a użytkownicy próbują dłubać w szczelinie, co instrukcja zabrania.
**Format:** 50 s, 1920×1080, 60 kl./s, kompozycja `zd230t-blad-obcinaka` (`wideo/src/zd220/BladObcinaka.tsx`, eksport `Zd230tBladObcinaka`, zestaw `wideo/src/zd220/Zestaw.tsx`, model `wideo/src/zd220/model.ts`, wersja `'ZD230t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `ZT_KAT=zd220 wideo/scripts/zt-final.sh <katalog> <gotowe> zd220/BladObcinaka`; lista filmów serii: `ZT_KAT=zd220 node scripts/zt-seria.mjs` (pisze `src/zd220/Seria.ts`).
**Źródła:** ZD200 Series User Guide (Zebra), wersja termotransferowa: budowa modułu obcinaka, dioda STATUS przy błędzie cięcia, wyłączanie i włączanie, zakaz wkładania czegokolwiek do szczeliny, najmniejsza długość odcinka 25,4 mm.

## Pomysł na ruch

- motyw: nóż opada z góry; tnie etykiety w szczelinie, a tym samym ruchem wprowadza arkusz schematu, który po odcięciu spada
- otwarcie od cięcia: pierwsza etykieta odcięta, przy drugiej nóż staje, czerwone zalanie ze szczeliny i BŁĄD OBCINAKA
- schemat: nóż uderza kolejno w zagiętą etykietę, klej i spinacz
- obok drukarki etykiety z góry: cięcie w przerwie (zielona linia) i przez etykietę (czerwona linia, klej na nożu)
- zielone zalanie z diody i GOTOWE pół sekundy po starcie sceny 6

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZD230t z obcinakiem stanęła i miga na czerwono? | druk i cięcie w szczelinie; druga etykieta: nóż staje, czerwone zalanie, BŁĄD OBCINAKA |
| 0:06 | Nóż stanął w połowie drogi. Zatrzymała go etykieta, klej albo coś obcego. | szczelina z bliska, nóż oparty o etykietę próbuje dwa razy; schemat z etykietą, klejem i spinaczem pod nożem |
| 0:11 | Przytrzymaj przycisk zasilania przez pięć sekund. Poczekaj, aż drukarka całkiem się wyłączy. | przycisk zasilania z ramką przytrzymania, dioda gaśnie |
| 0:16 | Włącz ją krótkim naciśnięciem. Nóż sprawdzi, czy droga jest wolna. | krótkie naciśnięcie, żółta dioda, nóż przejeżdża całą drogę i wraca |
| 0:20 | Nie wkładaj do szczeliny palców, patyczka ani śrubokręta. Alkoholu też nie. | szczelina i cztery przekreślone znaki: palce, patyczek, śrubokręt, alkohol |
| 0:24,5 | Dioda świeci na zielono? Wydrukuj i utnij jedną etykietę na próbę. | zielone zalanie, GOTOWE, druk i odcięcie próbnej etykiety, kawałek ląduje przed drukarką |
| 0:29 | Nóż ma ciąć w przerwie między etykietami. Gdy tnie przez etykietę, zbiera się na nim klej. | z lewej drukarka tnie, z prawej etykiety z góry: cięcie w przerwie, potem przez etykietę i klej na nożu |
| 0:34 | Każdy odcinek ma mieć co najmniej dwa i pół centymetra. | etykieta z zaznaczonym wymiarem 2,5 cm, cięcie |
| 0:37,5 | Błąd wraca? W środku nie ma części, które wymienisz sam. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | nóż znów staje, czerwone zalanie, plansza serwisu |

## Fakty

- obcinak jest opcją fabryczną ZD230; ZD220 go nie ma
- błąd cięcia: STATUS miga na czerwono
- wyłączenie: przycisk zasilania przytrzymany 4–9 sekund; włączenie: krótko, do 2 sekund; podczas startu dioda świeci na żółto
- do obcinaka niczego nie wkładać i nie czyścić go alkoholem
- ciąć w przerwie między etykietami; najmniejszy odcinek 25,4 mm
- w obcinaku nie ma części do wymiany przez użytkownika
