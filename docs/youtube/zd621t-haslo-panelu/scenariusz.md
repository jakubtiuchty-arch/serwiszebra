# Zebra ZD621t: pyta o hasło

**Zlecenie:** seria „jedna usterka = jeden film” na ZD620d, ZD620t, ZD621d i ZD621t.
**Dlaczego ta usterka:** drukarka działa, tylko menu jest zamknięte. Najwięcej zależy od daty zakupu, więc film ustawia drukarkę na osi czasu przed datą i po niej.
**Format:** 54,5 s, 1920×1080, 60 kl./s, kompozycja `zd621t-haslo-panelu` (`wideo/src/zd62x/HasloPanelu.tsx`, eksport `Zd621tHasloPanelu`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'ZD621t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> zd62x/HasloPanelu`; lista filmów serii: `ZT_KAT=zd62x node scripts/zt-seria.mjs` (pisze `src/zd62x/Seria.ts`).
**Źródła:** ZD620 User Guide i ZD621 User Guide (Zebra): instrukcja ZD621: System > Settings > Set Password („default printer password is 1234”; dla EMEA po 1 sierpnia 2025 hasło trzeba ustawić samemu), „Front Panel Password/PIN”, tryb chroniony (Protected Mode: ustawień nie można zmienić z panelu).

## Pomysł na ruch

- kłódka z czterema pierścieniami: kręcą się bez celu, stają na 1 2 3 4, robią się puste, dostają własne cyfry, na końcu kabłąk odskakuje
- kłódka zamyka pole Menu na ekranie, a etykiety drukują się dalej
- kalendarz i oś czasu: ta sama drukarka raz przed 1 sierpnia 2025, raz po tej dacie
- druga, niebieska kłódka to hasło trybu chronionego
- zielone zalanie pół sekundy po starcie sceny 9

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZD621t pyta na ekranie o hasło, którego nie znasz? | nazwa modelu, dotknięcie Menu, ekran prosi o cztery cyfry; czerwone zalanie, kłódka spada obok drukarki, NIEZNANE HASŁO |
| 0:05,5 | Hasło chroni ustawienia w menu. Drukować możesz bez niego. | kłódka zamyka Menu na ekranie; drukarka drukuje etykiety bez hasła |
| 0:09,5 | Ważna jest data zakupu. Drukarka kupiona przed 1 sierpnia 2025 roku? Wpisz hasło fabryczne: 1234. | kalendarz przewraca kartki do 1 sierpnia 2025, drukarka stoi przed datą; na ekranie 1 2 3 4, każda cyfra ustawia pierścień i kłódka się otwiera |
| 0:18,5 | Jest nowsza? Hasła fabrycznego nie ma. Ustawia się je przy pierwszym uruchomieniu. | drukarka po dacie, pierścienie robią się puste; pierwsze uruchomienie i ustawienie własnych cyfr |
| 0:23,5 | Zapytaj osobę, która konfigurowała drukarkę. Hasło to cztery cyfry. | dwa dymki rozmowy, cztery cyfry trafiają na pierścienie |
| 0:28 | Nowe ustawisz w menu: system, ustawienia, a potem hasło. | Menu, System, Set Password |
| 0:32,5 | Jest też drugie hasło, do trybu chronionego. Blokuje ustawienia sieci i nie zmienisz ich z ekranu. | druga, niebieska kłódka z trybem chronionym zamyka dane sieci, dotyk nic nie zmienia |
| 0:38,5 | Zapisz oba hasła w bezpiecznym miejscu. | karty z oboma hasłami wpadają do kasetki, wieko się zamyka |
| 0:41,5 | Drukarka przyjęła hasło? Gotowe. | zatwierdzenie hasła, zielone zalanie, kłódka się otwiera, GOTOWE |
| 0:44 | Nikt nie zna hasła? Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | czerwone zalanie, kłódka się zamyka, pierścienie znowu się kręcą, plansza serwisu |

## Fakty

- hasło fabryczne 1234 dotyczy drukarek kupionych przed 1 sierpnia 2025 roku
- nowsze drukarki nie mają hasła fabrycznego, ustawia się je przy pierwszym uruchomieniu
- hasło to cztery cyfry; zmiana: System > Settings > Set Password
- tryb chroniony ma osobne hasło i blokuje zmianę ustawień z ekranu
- ekran z klawiszami jest schematem bez napisów, instrukcja go nie pokazuje; cyfry 7392 są przykładowe
