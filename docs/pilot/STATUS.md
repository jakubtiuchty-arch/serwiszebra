# Status pilotażu — 3 grudnia 2026

## Wdrożenie testowe

- Projekt Vercel: `takma-zebra-diagnostics-pilot`.
- ID projektu: `prj_NnYQCA3Q8cs02up0VEFQVSwkdRuA`.
- Zespół: `team_bYq5thpqkpFD4DdnicO2tJ6B`.
- URL: https://takma-zebra-diagnostics-pilot.vercel.app
- MCP: https://takma-zebra-diagnostics-pilot.vercel.app/mcp
- Deployment: `dpl_BJiRNF1DS7cJH9h31JbeV9ZyLcAD`, READY.
- Jest to osobny projekt testowy. Jego środowisko Vercel jest nazwane `production`,
  ponieważ daje stabilny URL dostępny dla ChatGPT. Nie jest to wdrożenie portalu
  serwis-zebry.pl ani publikacja w katalogu ChatGPT.
- Paczka obejmuje wyłącznie MCP, wybrane publiczne poradniki i strony informacyjne.
  Nie otrzymała kluczy bazy, modeli AI ani płatności.

## Bezpieczeństwo portalu

Poprawki przygotowano na gałęzi `codex/zebra-diagnostics-pilot`, w oddzielnym worktree.
Nie zostały połączone z main i nie wdrożono ich do działającej strony:

- admin przed importem, synchronizacją i endpointami testowymi;
- wyłączenie HTTP do masowego kasowania RAG i jednorazowego zakładania administratora;
- poprawka kończenia chunkowania, limit importu i właściwy parser PDF;
- brak wymyślonych numerów stron dla importu bez wiarygodnej mapy stron;
- dry-run nie usuwa częściowych wpisów, a --only ogranicza sprzątanie;
- walidacja wiadomości czatu, ról, rozmiarów i podstawowy limiter na instancję;
- Next 14.2.35 oraz Zod 4.6.7. Next 14 jest poza bieżącym wsparciem: większą
  migrację należy zaplanować oddzielnie. Ten patch nie jest deklaracją pełnego
  usunięcia wszystkich ryzyk istniejącego portalu.

Nie zmieniano płatności, statusów napraw, rekordów klientów ani polityk żywej bazy.

## Weryfikacja

- 30 testów bezpieczeństwa: OK.
- 26 testów pilota (w tym rzeczywisty SDK przez HTTP): OK.
- 55 istniejących sprawdzeń jednostkowych i 16 kontraktowych: OK.
- TypeScript: OK.
- Build portalu: OK z pustą atrapą danych i fałszywymi kluczami, bez dostępu do
  produkcyjnych danych. To sprawdzenie kompilacji, nie pełna regresja biznesowa.
- Build osobnej paczki MCP: OK.
- HTTP na lokalnym buildzie portalu: osiem tras administracyjnych odmawia 401
  przed parsowaniem nieprawidłowego body; stare trasy zwracają 410, a próba
  wstrzyknięcia roli system w czacie kończy się 400.
- npm audit --omit=dev dla zależności MCP: 0 zgłoszonych podatności.
- Publiczny serwer: strona i informacja o danych 200; MCP GET 405 zgodnie z kontraktem;
  pliki danych i kod serwera nie są publicznie serwowane; /api/repairs 404.
- Publiczny SDK: initialize, tools/list i tools/call działają bez uwierzytelnienia.
  PL/EN kalibracja ma źródła i filmy, model bez wariantu wymaga wyjaśnienia,
  eksport napraw nie zwraca danych.
- Po ostatnim wdrożeniu ponownie sprawdzono: dwa narzędzia są dostępne,
  film o kalibracji ZD220d ma pierwszeństwo, a nieobsługiwany TC52 nie dostaje
  instrukcji innej drukarki.

Nie sprawdzono jeszcze rozmowy na koncie ChatGPT właściciela ani poprawności
technicznej każdej instrukcji przez serwisanta. Publiczne szerokie udostępnienie
wymaga tej oceny, pełnej polityki danych i ograniczeń WAF. Limiter w pamięci nie
jest rozproszoną ochroną globalnych kosztów ani zastępstwem dla WAF.

## Kontrola jakości — 3 grudnia 2026

- Kalibracja siedmiu wariantów ma oddzielne polskie opracowania procedur producenta
  i bezpośrednie źródła Zebry. Porównanie dokumentacji nie jest zatwierdzeniem
  serwisanta ani próbą na fizycznej drukarce.
- ZD421: dodano wymagania dotyczące materiału, taśmy i zamknięcia pokrywy.
- ZD220/ZD230: opis rozróżnia grupę jednego błysku i następującą grupę dwóch,
  zamiast niejednoznacznego liczenia pojedynczych błysków od początku. Ostrzeżenie
  dotyczy późniejszej grupy trzech błysków, która uruchamia reset.
- ZT411: polecenia ekranu mają pierwszeństwo przed uproszczoną, ogólną listą
  czynności. Uwzględniono informację o dodatkowych wymaganiach wersji linerless.
- Filmy muszą pasować do głównego tematu i modelu. Film o diodach ZD421 nie
  jest proponowany jako kalibracja. Przy braku właściwego filmu zwracamy pustą listę.
- Osobne wyszukiwanie filmów również odmawia procedur przy zagrożeniu i nie
  wybiera wariantu d/t, gdy model jest niejednoznaczny.
- Dodano 11 regresji: razem 127 sprawdzeń automatycznych (26 + 30 + 55 + 16).
- Przed rozmową na koncie właściciela przeglądarka zatrzymała się na ekranie
  logowania ChatGPT. Nie wpisywano danych logowania i nie założono nowego konta.

Źródła do porównania:

- [ZD421: SmartCal](https://docs.zebra.com/us/en/printers/desktop/zd421-and-zd621-desktop-printers-user-guide/c-zd620-420-setup/c-zd421-zd621-ug-smartcal-media-calibration.html)
- [ZD220/ZD230: sekwencje FEED, artykuł 000027417](https://support.zebra.com/article/000027417?language=pl)
- [ZT411: kalibracja z ekranu](https://docs.zebra.com/us/en/printers/industrial/zt411-zt421-ug/c-zt4x1-configuration/r-zt4x1-calibrating-the-ribbon-and-media-sensors/t-zt4x1-performing-manual-sensor-calibration.html)
