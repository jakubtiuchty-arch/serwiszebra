# Przekazanie techniczne — publiczne zgłoszenie 1.0.0

## Stan i zakres

Oddzielny projekt Vercel `takma-zebra-diagnostics-pilot` w zespole `kubas-projects-c93bb872`.
Project ID: `prj_NnYQCA3Q8cs02up0VEFQVSwkdRuA`; team ID: `team_bYq5thpqkpFD4DdnicO2tJ6B`.
Nowy endpoint: https://diagnostics.serwis-zebry.pl/mcp
Stary alias pilota zachowany wyłącznie dla dotychczasowych prywatnych połączeń.
Apex i www istniejącego portalu, baza, płatności i dane klientów nie są zmieniane.
Nie połączono gałęzi z main i nie wdrożono portalu na produkcję.

Publiczny zakres danych: 7 wariantów, 62 wybrane opublikowane sekcje, 27 powiązanych
filmów, 3 procedury kalibracyjne producenta opracowane po polsku.
To deterministyczne wyszukiwanie w wydzielonym korpusie, bez uruchamiania portalu RAG.
Brak dostępu do plików użytkownika, SQL, zewnętrznych modeli i dowolnych URL.
Nie wymaga sekretów. Region funkcji fra1; region budowania nie jest regionem funkcji.

## Zgłoszenie po weryfikacji firmy

1. https://platform.openai.com/plugins → Upload new or existing plugin → **With MCP**.
   Wybrać organizację/projekt docelowy oraz zweryfikowaną tożsamość Business TAKMA.
   Obecne konto pokazało organizację `rejestratory` i Default project. Nie tworzono
   innej organizacji ani nie zmieniano uprawnień. Dla MCP wymagana globalna rezydencja
   projektu OpenAI; nie mylić z regionem Frankfurt na Vercel. Sprawdzić przed uploadem.
2. ZIP root: plugin.json + mcp.json + 4 PNG; jeden remote streamable-http, bez auth.
   Brak .app.json, prywatnego plugin_asdk_app ID, hooków, kodu portalu i sekretów.
   Kraje pierwszego wydania: PL. Wejście PL/EN; polskie źródła i audio wideo.
3. Wyniki lokalnej walidacji i SHA-256: validation.json i plik .sha256 obok ZIP.
   Walidacja oficjalnych schematów Agent Plugins nie zastępuje walidacji portalu.
4. Uzupełnić uzasadnienia adnotacji obu narzędzi (tekst poniżej) i uruchomić skan.
   Rozwiązać rzeczywiste błędy portalu bez zgadywania stanu „approved”.
5. Po otrzymaniu dokładnego challenge z portalu uruchomić w katalogu aplikacji:
   `node scripts/set-domain-challenge.mjs TOKEN_Z_PANELU`.
   Nie stosować przykładowego tokenu ani klucza API. Skrypt nie nadpisze innego tokenu.
   Rebuild i deploy TYLKO `apps/diagnostics-mcp/release/` do wskazanego projektu.
   Sprawdzić dokładne plain text pod
   https://diagnostics.serwis-zebry.pl/.well-known/openai-apps-challenge
   i użyć Verify Domain w portalu. Obecnie endpoint jest celowo pusty/404:
   tokenu jeszcze nie wydano, bo upload jest blokowany weryfikacją tożsamości.
6. Zweryfikować 5+3 case, film, dane wydawcy i URL. Konta recenzenta nie potrzeba.
   Właściciel przegląda oświadczenia przed Submit for review. Po akceptacji: Publish
   plugin i dodanie uzyskanego linku instalacji na stronie/support. Nie ma gwarancji
   terminu oceny lub akceptacji.

## Uzasadnienia adnotacji — oba narzędzia

- readOnlyHint=true: reads a bundled snapshot of public guides and tutorial metadata;
  no writes to customer records, files, accounts or printer state.
- destructiveHint=false: no deletion, reset, firmware update, payment or device operation.
- openWorldHint=false: execution does not browse or call external APIs; external source
  and YouTube URLs are returned as references for the user to open voluntarily.
- idempotentHint=true: same arguments and published corpus yield the same result;
  no durable session or account state is modified.

## Dodatkowa reguła WAF: przygotowany szkic, nie aktywna blokada

Standardowa ochrona platformy działa. Kod ogranicza żądania do 16 KiB, sprawdza
schematy i dokładny Host/Origin oraz ma lokalny licznik 300/min na adres połączenia.
Licznik instancji nie jest rozproszoną kwotą użytkownika, a adres proxy może być wspólny.

WAF draft: `MCP POST rate protection`, ID `rule_mcp_post_rate_protection_EOnxWE`.
Warunek: (path=/mcp AND method=POST) OR (path=/api/mcp AND method=POST).
600 żądań / 60 s / IP, fixed_window, po przekroczeniu **log**, bez blokowania.
Potwierdzono przez `vercel firewall diff` i `rules inspect`.

Nie opublikowano szkicu. Obowiązujący skill Vercel mówi:
“ask the user to run `vercel firewall publish --yes` themselves — don't push to
production on their behalf.”
Źródło: /Users/jakubtiuchty/.codex/plugins/cache/openai-curated-remote/vercel/0.54.1/skills/vercel-firewall/SKILL.md

Jeśli właściciel chce rozpocząć obserwację reguły: po przejrzeniu diff wykonuje
`vercel firewall publish --yes --scope kubas-projects-c93bb872` w katalogu aplikacji
połączonym z tym projektem. Następnie ocenia trafienia:
https://vercel.com/kubas-projects-c93bb872/takma-zebra-diagnostics-pilot/firewall/traffic?filter=rule_mcp_post_rate_protection_EOnxWE
To dodatkowy etap operacyjny, odrębny od obowiązkowej weryfikacji firmy OpenAI.
Dopiero po obserwacji rozważać rzeczywiste blokowanie; nie włączać szerokiej blokady
na wspólny adres infrastruktury ChatGPT i nie deklarować, że szkic już chroni produkcję.

## Materiały i dowody

https://diagnostics.serwis-zebry.pl/review — film + scenariusze + uzasadnienia.
https://diagnostics.serwis-zebry.pl/review/results.json — rzeczywiste odpowiedzi SDK,
wyłącznie syntetyczne pytania. Nie jest to zapis końcowych odpowiedzi ChatGPT.
https://diagnostics.serwis-zebry.pl/review/demo.mp4 — 120 s, H.264, 1920×1080,
opisy na ekranie, bez audio i bez danych użytkownika.

Oficjalne źródła sprawdzono 3 grudnia 2026:
- https://developers.openai.com/plugins/deploy/submission
- https://developers.openai.com/plugins/deploy/submission-errors
- https://developers.openai.com/plugins/build/plugins
- https://vercel.com/docs/logs/runtime
- https://vercel.com/legal/dpa

Dane publiczne TAKMA potwierdzono na istniejącej stronie polityki prywatności;
publiczny wykaz VAT potwierdził NIP i podmiot. Nie zastępuje to weryfikacji Business
w OpenAI ani upoważnienia reprezentanta. Dokumenty tożsamości i karty pozostają poza paczką.
