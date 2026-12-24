# Zebra ZD220d, ZD220t, ZD230d, ZD230t: porównanie (reklama)

**Zlecenie Jakuba (23.12.2026):** jeden film porównujący wszystkie cztery modele, „bo klienci o to pytają”; w formie reklamy, z linkami do sklepu i kart produktów.
**Format:** 71,5 s, 1920×1080, 60 kl./s, kompozycja `zd220-zd230-porownanie` (`wideo/src/zd220/Porownanie.tsx`, rekwizyty `wideo/src/zd220/rekwizyty.ts`, drukarki `DrukarkaFilm` z `film.ts`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Paczka i render:** `wideo/scripts/zd-porownanie.sh <katalog>` drukuje ścieżkę paczki, potem `zt231-render.sh <paczka> <gotowe> zd220-zd230-porownanie zebra-zd220-zd230-porownanie`. Podkład miniatury: `zd220-zd230-porownanie-tlo` w tej samej paczce.

## Pomysł na ruch

- nazwa modelu to kod z dwóch części, każda ma swój kolor przez cały film: „d” żółte, „t” zielone, „230” niebieskie
- płytka litery albo liczby rozlewa się w tło następnej sceny
- każda różnica jest pokazana czynnością: rolka bez taśmy, nawlekanie taśmy, wyścig w prawdziwym tempie (102 i 152 mm/s), wtyczki, obcinak, rolki 74 m i 300 m w jednej skali
- na końcu ta sama czwórka z początku: pasujące modele wychodzą do przodu, reszta szarzeje

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy nie wiesz, którą drukarkę wybrać: Zebra ZD220 czy ZD230? | cztery drukarki w rzędzie z nazwami; najpierw wychodzi para ZD220, potem para ZD230 |
| 0:05,5 | Modele są cztery, ale różnice tylko dwie: litera i liczba. | na „litera” i „liczba” zapalają się płytki w nazwach |
| 0:10 | Litera „d” to druk bez taśmy. Kupujesz same etykiety. | żółte tło, ZD220d otwiera klapę, wpada sama rolka etykiet; BEZ TAŚMY |
| 0:14,5 | Taki wydruk z czasem blednie. Na etykietę kurierską w zupełności wystarczy. | kod kreskowy blednie; etykieta kurierska przykleja się do paczki |
| 0:19 | Litera „t” to druk z taśmą barwiącą. Nie blednie i trudniej go zetrzeć. | zielone tło, taśma wchodzi do ZD220t; dwa wydruki obok siebie, gumka trze wydruk z taśmą |
| 0:24,5 | Wybierz ją na towar, półki i sprzęt. | etykiety na kartonie, belce regału i laptopie |
| 0:27,5 | Teraz liczba. ZD230 drukuje o połowę szybciej niż ZD220. | niebieskie tło, wyścig dwóch taśm etykiet w prawdziwym tempie |
| 0:33,5 | ZD220 podłączysz tylko przez USB. ZD230 może mieć też Ethernet albo Wi-Fi. | tył obu drukarek: USB w obu, Ethernet albo Wi-Fi tylko w ZD230 |
| 0:40,5 | Może też mieć obcinak. Sieć i obcinak wybierz przy zamówieniu, bo później ich nie dołożysz. | ZD230d obcina trzy etykiety |
| 0:46 | A ZD230t mieści taśmę cztery razy dłuższą: 300 metrów. | ZD220t i ZD230t otwarte, rolki 74 m i 300 m w jednej skali |
| 0:52 | Wysyłasz paczki? Wybierz „d”. Etykiety mają przetrwać lata? Wybierz „t”. Drukujesz dużo albo w sieci? Wybierz ZD230. | rząd czterech, pasujące modele wychodzą do przodu |
| 1:01 | Wszystkie cztery kupisz w naszym sklepie na serwis-zebry.pl. Linki masz w opisie. | drukarki zjeżdżają na prawo, adres i logo; lewa połowa pusta na ekran końcowy YouTube |

## Fakty

- ZD220: do 102 mm/s, tylko USB, bez obcinaka (jest wersja z odklejakiem); ZD220t tylko taśma 74 m
- ZD230: do 152 mm/s, USB, fabrycznie Ethernet albo Wi-Fi z Bluetooth, fabrycznie odklejak albo obcinak; ZD230t taśma 74 m albo 300 m (4 razy dłuższa: 300/74 = 4,05)
- wspólne: 203 dpi, druk do 104 mm, nośnik 25,4–112 mm, rolka do 127 mm, ZPL II i EPL 2
- sieci i obcinaka nie dokłada się później, są tylko w wersjach fabrycznych
- źródła: karty katalogowe ZD220 i ZD230, ZD200 Series FAQ, ZD200d/ZD200t User Guide (Zebra) oraz nasze karty produktów
- bez cen w filmie i opisie, bo się zmieniają

Dane na etykietach (nadawca, odbiorca, kody) są zmyślone.
