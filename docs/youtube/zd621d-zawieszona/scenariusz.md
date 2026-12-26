# Zebra ZD621d: zawiesza się przy starcie, świecą wszystkie diody

**Zlecenie:** seria „jedna usterka = jeden film” na ZD620d, ZD620t, ZD621d i ZD621t.
**Dlaczego ta usterka:** drukarka nie wstaje i nie reaguje, a pięć świecących diod nie mówi, co zrobić; większość przypadków rozwiązuje pełne odcięcie zasilania, ustawienia fabryczne albo ponowne wgranie oprogramowania.
**Format:** 1:00,5 s, 1920×1080, 60 kl./s, kompozycja `zd621d-zawieszona` (`wideo/src/zd62x/Zawieszona.tsx`, eksport `Zd621dZawieszona`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'ZD621d'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> zd62x/Zawieszona`; lista filmów serii: `ZT_KAT=zd62x node scripts/zt-seria.mjs` (pisze `src/zd62x/Seria.ts`).
**Źródła:** ZD620 User Guide i ZD621 User Guide (Zebra): instrukcja ZD620 i ZD420, opis usterki The printer locks up; ustawienia fabryczne przyciskami PAUSE i FEED przy włączaniu; kalibracja PAUSE i CANCEL przez dwie sekundy; program Zebra Setup Utilities.

## Pomysł na ruch

- motywem jest pięć kropek, czyli rząd diod drukarki powiększony na cały kadr
- kropki rosną z prawdziwych diod i zalewają obraz, a każda zmiana sceny to pięć rosnących kropek
- te same kropki odliczają pięć sekund, pół minuty bez zasilania i wgrywanie oprogramowania
- prawidłowy start to zawsze to samo zdarzenie: cztery kropki gasną, pierwsza zostaje zielona
- na końcu ta jedna zielona kropka rośnie na cały kadr

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZD621d zawiesza się przy starcie, a wszystkie diody świecą i nie gasną? | nazwa modelu nad drukarką; po włączeniu zapala się pięć diod i nie gaśnie; żółte zalanie z pięciu kropek, ZAWIESZONA |
| 0:06,5 | To błąd w pamięci drukarki. Przytrzymaj przycisk zasilania przez pięć sekund. | BŁĄD PAMIĘCI; przycisk zasilania przytrzymany, pięć kropek odlicza pięć sekund |
| 0:11 | Nie gaśnie? Wyjmij kabel zasilania, poczekaj pół minuty i podłącz go z powrotem. | diody nie gasną; kabel wychodzi z gniazda i kropki gasną; pół minuty; kabel wraca |
| 0:16 | Włącz drukarkę krótkim naciśnięciem. Po chwili ma świecić tylko pierwsza dioda, na zielono. | krótkie naciśnięcie; cztery diody gasną, pierwsza zostaje zielona |
| 0:21,5 | Zawiesza się znowu? Przywróć ustawienia fabryczne. Wyłącz drukarkę, przytrzymaj przyciski pauzy i wysuwu i włącz ją. | znowu wszystkie; USTAWIENIA FABRYCZNE; wyłączenie, pauza i wysuw trzymane, włączenie |
| 0:28,5 | Trzymaj, aż zostanie tylko pierwsza dioda. | przyciski trzymane, aż zostanie tylko pierwsza dioda |
| 0:31,5 | To kasuje twoje ustawienia, więc skalibruj etykiety od nowa. Przytrzymaj przyciski pauzy i anulowania przez dwie sekundy. | trzy suwaki ustawień wracają na środek; etykieta przesuwa się przy kalibracji; pauza i anulowanie przez dwie sekundy |
| 0:38,5 | Nie pomogło? Wgraj oprogramowanie drukarki jeszcze raz. Program do tego znajdziesz na naszej stronie, w zakładce Sterowniki. | okno programu Zebra z wysyłaniem pliku, kropki pokazują postęp; strona serwis-zebry.pl, zakładka Sterowniki |
| 0:45,5 | Drukarka startuje i drukuje? Gotowe. | drukarka startuje, etykiety wychodzą; zielona kropka zalewa kadr, GOTOWE |
| 0:48,5 | Dalej się zawiesza? Uszkodzona może być płyta główna. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | znowu pięć diod; układ na płycie głównej; plansza serwisu |

## Fakty

- wszystkie diody świecą i drukarka nie reaguje = uszkodzona zawartość pamięci drukarki
- po prawidłowym starcie świeci tylko dioda STATUS na zielono
- ustawienia fabryczne bez sieci: przy włączaniu trzymać PAUSE i FEED, aż zostanie sama dioda STATUS
- po ustawieniach fabrycznych trzeba zrobić kalibrację: PAUSE i CANCEL przez dwie sekundy
- kolejność w instrukcji: ustawienia fabryczne, oprogramowanie, serwis
- Zebra nie podaje tekstu na ekranie dla tego stanu, więc ekran jest czarny
