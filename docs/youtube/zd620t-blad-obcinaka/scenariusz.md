# Zebra ZD620t: komunikat Cut Error, zablokowany nóż obcinaka

**Zlecenie:** seria „jedna usterka = jeden film” na ZD620d, ZD620t, ZD621d i ZD621t.
**Dlaczego ta usterka:** nóż staje w połowie cięcia i drukarka nie pracuje dalej, a odruchowe wydłubywanie etykiety albo czyszczenie noża alkoholem niszczy obcinak; o tej opcji fabrycznej nie ma polskich materiałów.
**Format:** 59 s, 1920×1080, 60 kl./s, kompozycja `zd620t-blad-obcinaka` (`wideo/src/zd62x/BladObcinaka.tsx`, eksport `Zd620tBladObcinaka`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'ZD620t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> zd62x/BladObcinaka`; lista filmów serii: `ZT_KAT=zd62x node scripts/zt-seria.mjs` (pisze `src/zd62x/Seria.ts`).
**Źródła:** ZD620 User Guide i ZD621 User Guide (Zebra): instrukcje ZD620 i ZD621: „Alert: Cutter Error”, test po włączeniu, czyszczenie obcinaka, najmniejsza długość odcinka 25,4 mm.

## Pomysł na ruch

- nóż opada z góry na dół: tnie etykiety w szczelinie, a tym samym ruchem odcina całe sceny, nowy obraz wjeżdża za ostrzem
- nóż staje w połowie etykiety, czerwone zalanie od pierwszej diody i BŁĄD OBCINAKA
- schemat noża z przodu: co mogło go zatrzymać, a potem cięcie w przerwie i cięcie przez etykietę
- cztery karty z zakazem: palce, patyczek, śrubokręt, alkohol
- zielone zalanie i GOTOWE pół sekundy po starcie siódmej sceny, potem jedna próbna etykieta

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZD620t z obcinakiem świeci na czerwono i pokazuje komunikat „Cut Error”? | nazwa modelu nad drukarką z obcinakiem, który tnie etykiety; nóż staje w połowie, czerwone zalanie, BŁĄD OBCINAKA i zbliżenie ekranu z komunikatem |
| 0:07 | Nóż stanął w połowie drogi. Zatrzymała go etykieta, klej albo coś obcego. | szczelina z bliska: nóż wbity w etykietę; schemat: pod ostrzem etykieta, klej i coś obcego |
| 0:12,5 | Nie masz ekranu? Wtedy na czerwono świeci tylko pierwsza dioda. | rząd diod bez ekranu w kadrze: pierwsza czerwona, pozostałe zgaszone |
| 0:16,5 | Przytrzymaj przycisk zasilania przez pięć sekund. Poczekaj, aż drukarka całkiem się wyłączy. | przycisk zasilania przytrzymany pięć sekund, ekran i diody gasną |
| 0:22 | Włącz ją krótkim naciśnięciem. Nóż sprawdzi, czy droga jest wolna. | krótkie naciśnięcie, diody zapalają się po kolei; nóż przechodzi całą drogę w pustej szczelinie |
| 0:26,5 | Nie wkładaj do szczeliny palców, patyczka ani śrubokręta. Alkoholu też nie, bo zniszczy powłokę noża. | nóż odcina scenę; na tle szczeliny cztery karty z zakazem: palce, patyczek, śrubokręt, alkohol |
| 0:32,5 | Pierwsza dioda świeci na zielono? Wydrukuj i utnij jedną etykietę na próbę. | zielone zalanie od pierwszej diody, GOTOWE; próbna etykieta wychodzi i zostaje odcięta |
| 0:37,5 | Nóż ma ciąć w przerwie między etykietami. Gdy tnie przez etykietę, zbiera się na nim klej. | obok drukarki schemat noża: cięcie w przerwie, potem cięcie przez etykietę i klej na ostrzu |
| 0:43 | Każdy odcinek ma mieć co najmniej dwa i pół centymetra. | nóż odcina scenę; na wysuniętym odcinku miara 2,5 cm |
| 0:46,5 | Błąd wraca? W środku nie ma części, które wymienisz sam. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | nóż znowu staje, czerwone zalanie; plansza serwisu |

## Fakty

- Cut Error (ZD620) i Cutter Error (ZD621) = nóż jest zablokowany i nie porusza się prawidłowo
- drukarkę wyłącza się przyciskiem zasilania przytrzymanym pięć sekund i włącza ponownie
- do szczeliny obcinaka nie wkłada się palców ani przedmiotów
- patyczki i rozpuszczalniki, także alkohol, mogą uszkodzić nóż; ostrze ma powłokę, do której klej się nie przykleja
- nóż ma ciąć w przerwie między etykietami
- najkrótszy odcinek przy obcinaku to 25,4 mm
- w obcinaku nie ma części do samodzielnej wymiany
