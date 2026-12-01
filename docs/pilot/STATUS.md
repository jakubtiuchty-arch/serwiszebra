# Status pilotażu — 1 grudnia 2026

## Wdrożenie testowe

- Projekt Vercel: `takma-zebra-diagnostics-pilot`.
- ID projektu: `prj_NnYQCA3Q8cs02up0VEFQVSwkdRuA`.
- Zespół: `team_bYq5thpqkpFD4DdnicO2tJ6B`.
- URL: https://takma-zebra-diagnostics-pilot.vercel.app
- MCP: https://takma-zebra-diagnostics-pilot.vercel.app/mcp
- Deployment: `dpl_H3s3YHnDux1dQUDwaLEJWZ2ffPWC`, READY.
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
- 15 testów pilota (w tym rzeczywisty SDK przez HTTP): OK.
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
