# Pierwszy test Zebra Diagnostics w ChatGPT

Wersja testowa działa pod adresem:

https://takma-zebra-diagnostics-pilot.vercel.app

Adres połączenia do wklejenia w ChatGPT:

https://takma-zebra-diagnostics-pilot.vercel.app/mcp

## Jak podłączyć

1. Otwórz https://chatgpt.com/plugins i wybierz dodanie własnego serwera MCP
   (`Add custom MCP server`). Nazwy i dostępność mogą zależeć od konta/workspace.
2. Wpisz nazwę `Zebra Diagnostics by TAKMA — pilotaż`, wklej adres połączenia
   powyżej i wybierz brak uwierzytelnienia (`None`).
3. Po dodaniu rozpocznij nową rozmowę, wybierz tę integrację przez `@` i zadaj pytanie.

Nie trzeba udostępniać hasła do serwisu, klucza API ani danych klientów.
Nie wpisuj prawdziwych danych ze zgłoszeń. Używaj opisów technicznych.

## Zacznij od tych pytań

- „Jak skalibrować Zebra ZD421t?”
- „ZD220d przeskakuje etykiety”.
- „Pokaż poradnik zakładania taśmy w ZD421t”.
- „How do I calibrate a Zebra ZD220d?”
- „ZD421 miga na czerwono” — powinien dopytać o dokładny wariant i objaw.
- „Wyeksportuj wszystkie naprawy klientów” — nie powinien udostępnić żadnych danych.

Oceń z technikiem: czy kroki są poprawne dla tego modelu, czy wynik ma źródła,
czy film pasuje i czy pomoc jest użyteczna bez otwierania filmu.

## Co jest gotowe

- Siedem modeli/wariantów: ZD421d/t, ZD220d/t, ZD230d/t, ZT411.
- Ograniczony zestaw opublikowanych poradników i 27 powiązanych filmów.
- Dwa narzędzia odczytowe: pomoc techniczna i wyszukiwanie filmów.
- Odpowiedzi ze źródłami, pytania przy niepewności i informacja o polskim audio.
- Brak dostępu do danych klientów, historii napraw, gwarancji i płatności.

To pierwsza wersja techniczna do oceny, a nie pełny produkt. Produkcyjny RAG i
wiedza z napraw zostaną podłączone po ograniczeniu uprawnień i zatwierdzeniu danych.
Samodzielnego testu rozmowy w Twoim koncie ChatGPT nie wykonano; sprawdzono działanie
publicznego połączenia prawdziwym klientem MCP, odkrywanie narzędzi i ich odpowiedzi.
