# Zebra ZT230: drukarka stoi, dioda PAUSE świeci na żółto

**Zlecenie:** seria „jedna usterka = jeden film” na ZT220 i ZT230.
**Dlaczego ta usterka:** wygląda jak awaria, a najczęściej to zwykła pauza: drukarka przyjmuje wydruki, ale nic nie wychodzi.
**Format:** 52,5 s, 1920×1080, 60 kl./s, kompozycja `zt230-pauza` (`wideo/src/zt231/Pauza200.tsx`, eksport `Zt230Pauza`, zestawy `Zestaw.tsx` i `Zestaw200.tsx`, model `model.ts` + `obudowa200.ts`, wersja `'ZT230'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> Pauza200`; lista filmów serii: `node scripts/zt-seria.mjs` (pisze `src/zt231/Seria.ts`).
**Źródła:** ZT220/ZT230 User Guide (Zebra): tabela diod (PAUSE), opis przycisków PAUSE, FEED i CANCEL, otwarta głowica (Head Open), kalibracja i testy wydruku, po których drukarka stoi w pauzie.

## Pomysł na ruch

- motyw: dwie pionowe kreski znaku pauzy; zjeżdżają się i w tej samej klatce staje wszystko: kamera, etykiety, kolejka wydruków
- rozjeżdżają się i ruch rusza dalej
- te same kreski są oknami na zbliżenia (dioda, przyciski), dzielą kadr na trzy kolumny i zamykają kolejkę wydruków
- znak pauzy kurczy się do ikony PAUSE na panelu i z niej wyrasta: tak samo zaczynają się zalania kolorem
- kreski stoją obok wielkich słów, nigdy na literach
- na ZT230 zbliżenia w pauzie omijają ekran, bo instrukcja nie podaje komunikatu dla pauzy

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZT230 nie drukuje, a dioda PAUSE świeci na żółto? | ZT230 za drukarką, etykiety jadą; żółte kreski zjeżdżają się i drukarka staje w pół etykiety, rozjeżdżają się, zbliżenie na diody, żółte zalanie z diody PAUSE |
| 0:05 | Drukarka jest zatrzymana. Wydruki czekają w środku, ale nic nie wychodzi. | PAUZA między dwiema kreskami; na pokrywie kolejka wydruków stoi między kreskami: „wydruki czekają w środku”, „nic nie wychodzi” |
| 0:09,5 | Naciśnij PAUSE. Dioda gaśnie i drukarka rusza dalej. | dwa okna-kreski: dioda PAUSE i przycisk PAUSE; po naciśnięciu dioda gaśnie, żółć chowa się za oknami, okna odjeżdżają i druk rusza |
| 0:13,5 | Pauza włącza się też sama: po otwarciu głowicy, po kalibracji i po teście wydruku. | kreski wracają same i dzielą kadr na trzy: otwarta głowica, kalibracja, test wydruku |
| 0:18,5 | Dioda nie gaśnie? Otwórz pokrywę i dociśnij dźwignię głowicy do samego końca. | kreski kurczą się do ikony PAUSE, na ekranie HEAD OPEN; pokrywa w górę, dźwignia głowicy „do samego końca”, w oknie obok STATUS zmienia się z czerwonego na zielony |
| 0:23,5 | Nie chcesz starych wydruków? W czasie pauzy przytrzymaj CANCEL przez dwie sekundy. Skasujesz wszystkie. | kolejka starych wydruków, żółte zalanie, okno z przyciskiem CANCEL, „2 sekundy”; kreski zgniatają kolejkę, „wszystkie skasowane” |
| 0:30 | Teraz naciśnij PAUSE, a potem FEED. Powinna wyjść jedna pusta etykieta. | dwa okna: PAUSE i FEED; żółć znika, wychodzi jedna pusta etykieta |
| 0:35,5 | Na ekranie jest „Printer Ready”? Gotowe. | zielone zalanie z diody STATUS, najazd na ekran PRINTER READY; białe kreski odsłaniają GOTOWE, druk idzie dalej |
| 0:39,5 | Pauza włącza się bez powodu? Panel albo elektronika mogą być uszkodzone. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | kreski zjeżdżają się same i zatrzymują druk; podpisy „panel” i „elektronika”, „możliwe uszkodzenie”; plansza serwisu |

## Fakty

- PAUSE świeci na żółto = drukarka stoi w pauzie, wydruki czekają w pamięci
- przycisk PAUSE zatrzymuje i wznawia druk
- pauza włącza się też po otwarciu głowicy, po kalibracji i po teście wydruku
- przy niedociśniętej głowicy STATUS świeci na czerwono, PAUSE na żółto; ZT230 pokazuje HEAD OPEN / CLOSE HEAD
- CANCEL w pauzie: jedno naciśnięcie kasuje następny wydruk, przytrzymanie przez dwie sekundy kasuje wszystkie
- FEED wysuwa jedną pustą etykietę
- gotowa drukarka: tylko zielony STATUS, ZT230 dodatkowo PRINTER READY
