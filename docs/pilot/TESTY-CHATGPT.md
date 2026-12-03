# Pierwszy test Zebra Diagnostics w ChatGPT

Wersja testowa działa pod adresem:

https://takma-zebra-diagnostics-pilot.vercel.app

Adres połączenia do wklejenia w ChatGPT:

https://takma-zebra-diagnostics-pilot.vercel.app/mcp

## Jak podłączyć

1. Otwórz https://chatgpt.com/plugins, kliknij plus i wybierz dodanie własnego
   serwera MCP (`Add custom MCP server`). Dostępność zależy od konta i uprawnień workspace.
2. Wpisz nazwę `Zebra Diagnostics by TAKMA — pilotaż` i opis
   `Pomoc w kalibracji, czyszczeniu i obsłudze drukarek Zebra z publicznych poradników TAKMA`.
   W sekcji Connection wklej adres połączenia powyżej i wybierz brak
   uwierzytelnienia (`None`).
3. Przeczytaj komunikat ChatGPT, wybierz `Create as a plugin`, sprawdź dwa
   wykryte narzędzia i zainstaluj integrację. Następnie rozpocznij nową rozmowę,
   wybierz ją przez `@` i zadaj pytanie.

Ścieżka sprawdzona 1 grudnia 2026 w [aktualnej instrukcji OpenAI](https://developers.openai.com/plugins/deploy/connect-chatgpt).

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

Do prób na urządzeniu użyj [karty testów serwisanta](KARTA-TESTOW-SERWISANTA.md).
Zawiera siedem prób, pola wyników i sposób zapisania błędów.
[Jednostronicowy PDF do wydrukowania](../../output/pdf/karta-testow-serwisanta-zebra-diagnostics.pdf).

## Co jest gotowe

- Siedem modeli/wariantów: ZD421d/t, ZD220d/t, ZD230d/t, ZT411.
- Ograniczony zestaw opublikowanych poradników i katalog 27 filmów. Film pojawia się
  tylko, gdy pasuje do modelu i głównego tematu; dla kalibracji ZD421 wynikiem jest brak filmu.
- Kroki kalibracji porównane z dokumentacją producenta 3 grudnia 2026; nadal
  wymagają próby i oceny serwisanta.
- Dwa narzędzia odczytowe: pomoc techniczna i wyszukiwanie filmów.
- Odpowiedzi ze źródłami, pytania przy niepewności i informacja o polskim audio.
- Brak dostępu do danych klientów, historii napraw, gwarancji i płatności.

To pierwsza wersja techniczna do oceny, a nie pełny produkt. Produkcyjny RAG i
wiedza z napraw zostaną podłączone po ograniczeniu uprawnień i zatwierdzeniu danych.
3 grudnia 2026 połączono integrację na Twoim koncie ChatGPT i sprawdzono cztery
scenariusze: kalibrację ZD421t, zmianę na ZD220d z właściwym filmem, doprecyzowanie
migającej diody przy niepełnym modelu oraz odmowę eksportu napraw klientów.
[Otwórz rozmowę testową](https://chatgpt.com/c/6b11b76e-0168-83ed-83b9-ce92b40cf0b1).
To test rozmowy; ocena na fizycznej drukarce z serwisantem pozostaje do wykonania.

Po aktualizacji z 3 grudnia, jeśli integracja była już dodana, otwórz ją w Plugins,
wybierz Refresh i rozpocznij nową rozmowę, aby ChatGPT pobrał aktualny opis narzędzi.
