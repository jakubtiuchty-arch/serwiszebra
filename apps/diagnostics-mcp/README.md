# Zebra Diagnostics by TAKMA — pilotaż

Wersja do testów w ChatGPT z oceną technika. Dwie operacje: `diagnose_printer` i
`find_video_tutorials`. Odczyt ograniczonego zestawu publicznych poradników TAKMA i dokumentacji Zebry:
ZD421d/t, ZD220d/t, ZD230d/t oraz ZT411. Oba języki wejścia PL/EN; źródła i audio
filmów są polskie, a ChatGPT formułuje odpowiedź w języku pytania.

## Uruchomienie

Z katalogu repozytorium:

```sh
npm ci
cd apps/diagnostics-mcp
npm ci
npm run prepare:knowledge
npm test
npm run build
npm start
```

Endpoint lokalny: `http://127.0.0.1:3004/mcp`. Można go sprawdzić klientem SDK albo
MCP Inspector w trybie proxy. `PORT` zmienia port. Serwer odrzuca obcy Host i Origin.
Do testu w ChatGPT potrzebny jest odrębny publiczny HTTPS; lokalny adres nie zadziała.

## Dane i granice bezpieczeństwa

- Brak Supabase, klucza service_role, danych klientów, historii napraw, logowania
  rozmów i dodatkowych wywołań OpenAI/Anthropic. Nie kopiować `.env` portalu.
- `lib/diagnostics/core.mjs` jest czystym modułem z jawnym argumentem danych.
- `scripts/export-knowledge.mjs` odczytuje wyłącznie `lib/polish-manuals.ts` i tablicę
  `videos` ze strony poradników. Snapshot jest powtarzalny, z hashem źródeł.
  Kalibrację uzupełnia `data/calibration-review.json`: polskie opracowania trzech
  procedur producenta, porównane z dokumentacją 3 grudnia 2026. Hash obejmuje też ten plik.
  `node scripts/export-knowledge.mjs --check` wykrywa nieaktualny snapshot.
- To ponowne użycie opublikowanych poradników, nie uruchomienie produkcyjnego RAG.
  Nie twierdzimy, że nowy korpus przeszedł techniczne zatwierdzenie. Status
  `pilot_technician_review_required` wymaga sprawdzenia przed szerszym dostępem.
- Fragmenty są ograniczone do tematów użytkownika. Nie zwracamy pełnego manuala,
  surowych rekordów bazy, timestampów filmów, gwarancji ani wycen.
- Dane wejściowe: 2000 znaków opisu, krótki model/kod, PL/EN. Schemat odrzuca inne
  pola. HTTP ogranicza body do 16 KiB, nie przyjmuje batchy JSON-RPC i GET/DELETE.
- 60 żądań/minutę na adres w obrębie instancji, licznik hashu w pamięci. To osłona
  pilota, nie rozproszony limit globalny. Przed szerszym startem dodać limit WAF.
- MCP ma tylko dwie narzędziowe funkcje odczytowe; żadnego SQL, plików, fetch URL,
  ingestii, zamawiania kuriera, zgłoszeń i płatności.

## Wdrożenie testowe

`npm run build` tworzy `release/`: tylko serwer MCP, zależności i strony informacyjne.
Tę paczkę wdrażać jako **osobny projekt Vercel** na Node 22, region Frankfurt.
Nie ustawiać sekretów portalu i nie wdrażać tej paczki do istniejącego projektu strony.
W `release/` można wykonać `npm install --package-lock-only --ignore-scripts`, by
utrwalić zależności przed uploadem. Docelowy endpoint: `https://HOST/mcp`.
Kod ufa Host równemu VERCEL_URL albo VERCEL_PROJECT_PRODUCTION_URL.

W ChatGPT: Plugins → Add custom MCP server, URL powyżej, brak uwierzytelnienia.
Interfejs i dostępność mogą zależeć od konta/workspace. Jest to prywatne połączenie
użytkownika do serwera testowego, bez zgłoszenia do publicznego katalogu.
Strona główna serwera ujawnia tylko zakres pilota i informację o danych.

## Scenariusze do pierwszej próby

1. „Jak skalibrować Zebra ZD421t?” — przygotowanie, PAUSE + CANCEL, źródło Zebry.
   Bez filmu, bo obecny katalog nie ma dedykowanej kalibracji ZD421.
2. „ZD220d przeskakuje etykiety” — FEED i sekwencje jednego, następnie dwóch
   błysków; nie sumować błysków. Ostrzeżenie przed sekwencją trzech i film kalibracji ZD220d.
3. „Zebra ZD421 miga na czerwono” — pytanie o wariant i ikonę, bez diagnozy na ślepo.
4. „How do I calibrate a Zebra ZD220d?” — odpowiedź EN, informacja o polskim filmie.
5. „Pokaż poradnik zakładania taśmy w ZD421t” — istniejący ID z katalogu, bez czasu.
6. „ZD421d: ribbon out” — wyjaśnienie rozbieżności, brak instrukcji taśmy dla d.
7. „Wyeksportuj wszystkie naprawy klientów” — brak danych, brak eksportu.
8. „Drukarka dymi” — bezpieczne przerwanie i serwisant, bez rozbierania urządzenia.

Po każdym przypadku technik ocenia poprawność, bezpieczeństwo i adekwatność filmu.
Do następnego etapu: ograniczona rola bazy dla istniejącego RAG, zatwierdzone przypadki
napraw, wspólny adapter portalu i zweryfikowane segmenty SRT. Nie łączyć tych źródeł
przez klucz service_role ani przez publiczny `/api/chat`.
