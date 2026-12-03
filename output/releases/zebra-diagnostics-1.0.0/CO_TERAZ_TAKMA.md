# Zebra Diagnostics by TAKMA — co teraz zrobić

Przygotowano 3 grudnia 2026 r. Wersja 1.0.0.

Strona i zaplecze aplikacji działają: https://diagnostics.serwis-zebry.pl
Paczka do OpenAI: `zebra-diagnostics-takma-1.0.0.zip` w tym folderze.
Są w niej opis, konfiguracja połączenia, ikony oraz 5 dobrych i 3 negatywne scenariusze.
Film i wyniki dla recenzenta: https://diagnostics.serwis-zebry.pl/review

**Aplikacja nie jest jeszcze opublikowana w katalogu ChatGPT.** Nie wysłałem zgłoszenia,
ponieważ panel OpenAI blokuje nawet wgrywanie paczki przed weryfikacją wydawcy.
To osobny etap od testów drukarki i od działającego serwera.

## Twoje zadanie: potwierdzenie firmy w OpenAI

1. Otwórz https://platform.openai.com/settings/organization/billing/payment-methods
   na tym samym koncie. Wybrana obecnie organizacja nazywa się **rejestratory**.
   Dodaj ważną metodę płatności i ustaw ją jako domyślną. Przy próbie rozpoczęcia
   weryfikacji OpenAI wyświetlił dokładnie takie wymaganie („Payment method required”).
   Danych karty nie przesyłaj w tej rozmowie. Nie dokonałem płatności.
2. Otwórz https://platform.openai.com/settings/organization/general
   i w sekcji **Verifications → Business** kliknij **Start**.
   Wybierz weryfikację firmy, jeśli wydawcą ma być TAKMA.
   Podaj pełne dane zgodne z aktualnym wpisem firmy, nie samą nazwę marki.
   Na publicznej stronie TAKMA widnieją: **TAKMA Tadeusz Tiuchty**, NIP **9151004377**,
   ul. **Poświęcka 1a, 51-128 Wrocław**. Jeśli formularz wymaga osoby reprezentującej
   firmę, powinien to być właściciel albo upoważniona osoba. Kieruj się wymaganiami
   wyświetlonymi w formularzu; kolejnych pól nie można było jeszcze zobaczyć.
3. Przekaż dokumenty i wykonaj ewentualne potwierdzenie tożsamości **bezpośrednio
   w OpenAI / jego formularzu weryfikacji**. Nie wysyłaj tutaj skanów dokumentów,
   danych karty ani haseł. Po zatwierdzeniu napisz: **„TAKMA zweryfikowana”**.

Nie trzeba kupować ani tworzyć klucza API dla tej wersji aplikacji. Serwer odczytuje
publiczne instrukcje; odpowiedź w rozmowie formułuje ChatGPT.

## Co zrobię po zatwierdzeniu firmy

Wgram gotowy ZIP jako aplikację z MCP, sprawdzę wyniki kontroli OpenAI, połączę serwer,
uzupełnię uzasadnienia dwóch narzędzi i potwierdzę domenę kodem wygenerowanym przez panel.
Nie musisz samodzielnie zmieniać DNS ani plików serwera.

Na końcu pokażę Ci gotowe zgłoszenie. Sprawdzisz dane wydawcy, opis i oświadczenia
wymagane przez OpenAI, zanim zostanie wysłane do oceny. Po akceptacji OpenAI pozostaje
osobny przycisk publikacji; dopiero wtedy dodamy na stronie publiczny link instalacji.

Przed końcowym zgłoszeniem przeczytaj krótkie strony:
- Prywatność: https://diagnostics.serwis-zebry.pl/privacy
- Zasady: https://diagnostics.serwis-zebry.pl/terms
- Pomoc i dane kontaktowe: https://diagnostics.serwis-zebry.pl/support

Zwróć uwagę na aktualność nazwy/adresu, maila i telefonu oraz przyjęty okres
przechowywania zgłoszeń pomocy: do 12 miesięcy po zamknięciu sprawy, z opisanymi wyjątkami.

## Co zostało sprawdzone i czego nie obiecujemy

Serwer przeszedł osiem scenariuszy zgłoszeniowych przez rzeczywiste połączenie MCP.
Zachowuje ograniczony zakres pomocy: ZD421d/t, ZD220d/t, ZD230d/t, ZT411.
Nie ma połączenia z bazą klientów, historią napraw, gwarancjami, płatnościami ani drukarką.

Twoją informację o udanych próbach ZD421 zachowano jako zgłoszony wynik. Nie rozciągamy
jej na wszystkie modele. GK420 nie jest obsługiwana w tej wersji.
Film pokazuje prawdziwe wyniki narzędzi na syntetycznych pytaniach; nie udaje nagrania
rozmowy ChatGPT ani fizycznego testu drukarki. Portal OpenAI może zgłosić dodatkowe uwagi;
jego automatyczne kontrole można uruchomić dopiero po weryfikacji wydawcy.

Aktualna instrukcja OpenAI: https://developers.openai.com/plugins/deploy/submission
