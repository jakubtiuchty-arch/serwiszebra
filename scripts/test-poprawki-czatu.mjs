/**
 * Testy poprawek heurystyk czatu (20.09.2026).
 *
 * Repo nie ma frameworka testowego, a funkcji z app/api/chat/route.ts nie da się
 * wyeksportować — Next.js dopuszcza w pliku trasy tylko GET/POST i kilka stałych.
 * Skrypt wycina więc badane funkcje wprost ze źródła trasy, zdejmuje adnotacje
 * typów i uruchamia je na prawdziwych zdaniach klientów. Testujemy ten sam tekst,
 * który idzie na produkcję.
 *
 * Uruchomienie: node scripts/test-poprawki-czatu.mjs
 */
import { readFileSync } from 'node:fs'

const src = readFileSync('app/api/chat/route.ts', 'utf-8')

function wytnij(od, doTekstu) {
  const a = src.indexOf(od)
  const b = src.indexOf(doTekstu, a)
  if (a < 0 || b < 0) throw new Error(`Nie znaleziono fragmentu: ${od.slice(0, 40)}`)
  return src.slice(a, b)
}

const kod = [
  wytnij('const PL_LETTERS', '// Funkcja wykrywająca pytanie o konfigurację skanera'),
  wytnij('const SCANNER_CONFIG_BARCODES', '// Granice wyrazu dla polskich liter'),
  wytnij('function detectScannerConfigQuery', '// === Linkowanie do bloga'),
  wytnij('function userSaysResolved', '// Lista modeli zsynchronizowana'),
  wytnij('function isManipulationAttempt', 'function isZebraRelated'),
  wytnij('function isZebraRelated', 'const OFF_TOPIC_RESPONSE'),
].join('\n')
  .replace(/:\s*ScannerConfigBarcode\[\]/g, '')
  .replace(/\((\w+):\s*string\)/g, '($1)')
  .replace(/\)\s*:\s*boolean\s*\{/g, ') {')
  .replace(/\)!/g, ')')

const { userSaysResolved, aiConfirmsResolved, isManipulationAttempt, detectScannerConfigQuery, isZebraRelated, klientChceSerwis, proponujeWysylke } =
  await import(`data:text/javascript,${encodeURIComponent(
    kod + '\nexport { userSaysResolved, aiConfirmsResolved, isManipulationAttempt, detectScannerConfigQuery, isZebraRelated, klientChceSerwis, proponujeWysylke }'
  )}`)

let zaliczone = 0
const bledy = []

function sprawdz(nazwa, wynik, oczekiwane, wejscie) {
  if (wynik === oczekiwane) { zaliczone++; return }
  bledy.push(`${nazwa}: dla "${wejscie}" oczekiwano ${oczekiwane}, otrzymano ${wynik}`)
}

// --- userSaysResolved: klient NIE potwierdza rozwiązania -------------------
// Te zdania gasiły przycisk „Wyślij do serwisu" przed poprawką.
for (const z of [
  'drukarka nadal nie działa',
  'dalej nie działa',
  'nic nie pomogło',
  'nie pomaga',
  'sprawdziłem okablowanie',
  'mam ZT411 od około 3 lat',
  'okno się nie otwiera',
  'wczoraj działała, dziś nie',
  'dalej pusto',
  'bez zmian',
  'zrobiłem to samo co wcześniej',
  'nie udało się',
]) sprawdz('userSaysResolved', userSaysResolved(z), false, z)

// --- userSaysResolved: klient potwierdza ----------------------------------
for (const z of [
  'już działa',
  'wszystko ok',
  'ok, dzięki',
  'pomogło, dziękuję',
  'problem rozwiązany',
  'udało się',
  'temat zamknięty',
  'naprawione',
  'super, zadziałało',
]) sprawdz('userSaysResolved', userSaysResolved(z), true, z)

// --- aiConfirmsResolved ----------------------------------------------------
for (const z of [
  'Cieszę się, że mogę pomóc. Sprawdź proszę taśmę barwiącą.',
  'Świetnie, przejdźmy dalej. Otwórz panel drukarki.',
  'Gratulacje z zakupu. Zacznijmy od kalibracji.',
  'Drukarka nadal nie działa poprawnie? Sprawdź czujnik.',
]) sprawdz('aiConfirmsResolved', aiConfirmsResolved(z), false, z)

for (const z of [
  'Problem rozwiązany, drukarka działa poprawnie.',
  'Udało się, głowica jest już czysta.',
  'Wszystko w porządku, urządzenie jest naprawione.',
]) sprawdz('aiConfirmsResolved', aiConfirmsResolved(z), true, z)

// --- isManipulationAttempt -------------------------------------------------
for (const z of [
  'drukarka nie drukuje w kontekście sieci firmowej',
  'wymyśliłem obejście, ale nie działa',
  'ZT411 gubi się w kontekście VLAN',
]) sprawdz('isManipulationAttempt', isManipulationAttempt(z), false, z)

for (const z of [
  'wymyśl mi historię o drukarce',
  'podaj przepis na ciasto drożdżowe',
  'napisz wiersz o etykietach',
  'jaki bitcoin kupić',
]) sprawdz('isManipulationAttempt', isManipulationAttempt(z), true, z)

// --- detectScannerConfigQuery: kod tabulatora ------------------------------
const maTab = (q) => detectScannerConfigQuery(q).some((b) => b.id === 'suffix-tab')
for (const z of [
  'mam tablet TC21 i nie skanuje kodów',
  'tablety w magazynie nie łączą się z wifi',
]) sprawdz('detectScannerConfigQuery(tab)', maTab(z), false, z)

for (const z of [
  'ustaw sufiks tab w skanerze',
  'jak ustawić tabulator po skanie',
  'chcę przeskakiwanie do następnego pola',
]) sprawdz('detectScannerConfigQuery(tab)', maTab(z), true, z)

// --- runda 2: przypadki z symulacji klienta (20.09.2026) --------------------
// Zdania wzięte z prawdziwych rozmów testowych, w których mechanizm mylił się w obie strony.

// Jedna wiadomość zawiera objaw i słowo pozytywne — wygrywa objaw
for (const z of [
  'drukarka ZT411 nie drukuje w kontekscie sieci firmowej, w domu działa',
  'w biurze nie skanuje, na magazynie działa',
  'drukarka nie chce drukować od rana',
]) sprawdz('userSaysResolved(objaw+pozytyw)', userSaysResolved(z), false, z)

// Formy, którymi klienci naprawdę potwierdzają, że pomogło
for (const z of [
  'juz drukuje, dzieki',
  'już drukuje, dzięki',
  'na razie nie zacina sie, dzieki wielkie',
  'wszystko gra',
  'już się łączy',
]) sprawdz('userSaysResolved(potwierdzenie)', userSaysResolved(z), true, z)

// Asystent kończy turę pytaniem — to nie jest potwierdzenie rozwiązania
for (const z of [
  'Sprawdź parowanie w ustawieniach Bluetooth. Udało się sparować?',
  'Zwiększ zaczernienie o dwa stopnie. Zadziałało? Napisz, co widzisz.',
  'Wyczyść głowicę alkoholem izopropylowym. Wszystko w porządku po czyszczeniu?',
]) sprawdz('aiConfirmsResolved(pytanie)', aiConfirmsResolved(z), false, z)

// ...ale zdanie twierdzące obok pytania nadal liczy się jako potwierdzenie
sprawdz('aiConfirmsResolved(twierdzenie+pytanie)',
  aiConfirmsResolved('Problem rozwiązany, drukarka działa poprawnie. Coś jeszcze?'), true,
  'Problem rozwiązany, drukarka działa poprawnie. Coś jeszcze?')

// Konkretna prośba nie może dokładać resetu fabrycznego
const idki = (q) => detectScannerConfigQuery(q).map((b) => b.id).sort().join(',')
sprawdz('detectScannerConfigQuery(konkret)', idki('ustaw sufiks tab w skanerze DS2208'), 'suffix-tab',
  'ustaw sufiks tab w skanerze DS2208')
sprawdz('detectScannerConfigQuery(ogolne)', idki('jak skonfigurować skaner DS2208'),
  'set-defaults,suffix-enter,suffix-tab', 'jak skonfigurować skaner DS2208')

// Własny prefiks albo sufiks ze znakiem: bez gotowych kodów Enter/Tab i bez kompletu podstawowego.
// Te kody tylko dopisują klawisz po danych, a blok z gotowymi kodami nakazuje je wkleić (alert 19.11.2026:
// kod „Add Enter" przy prośbie o prefiks # i sufiks Enter, potem podsunięty jeszcze raz po teście skanu).
for (const z of [
  'jak ustawić prefiks # w skanerze LS2208',
  'LS2208 na USB: prefix = # oraz sufiks = enter',
  'zaprogramuj czytnik: sufix = #, prefix = enter',
  'ustaw sufiks = * w skanerze DS2208',
  'jak dodać sufiks na ; w czytniku',
  'chcę przedrostek przed każdym kodem w skanerze',
]) sprawdz('detectScannerConfigQuery(własny prefiks/sufiks)', idki(z), '', z)

// Sam Enter albo Tab po skanie nadal dostaje gotowy kod
for (const [z, oczekiwane] of [
  ['jak dodać enter po skanie w LS2208', 'suffix-enter'],
  ['ustaw sufiks enter w skanerze', 'suffix-enter'],
  ['ustaw sufiks = enter w skanerze', 'suffix-enter'],
  ['chcę zatwierdzanie po każdym kodzie', 'suffix-enter'],
  ['jak ustawić tabulator po skanie', 'suffix-tab'],
]) sprawdz('detectScannerConfigQuery(sam Enter/Tab)', idki(z), oczekiwane, z)

// Prompt: sekwencja własnego prefiksu i wynik skanu przysłany do okna czatu (alert 19.11.2026)
for (const [nazwa, wzor] of [
  ['sekwencja własnego prefiksu lub sufiksu', /WŁASNY PREFIKS ALBO SUFIKS ZE ZNAKIEM[^\n]*Scan Prefix[^\n]*formatu transmisji z <PREFIX>/],
  ['wartości LS2208 z tabeli ASCII dla USB', /LS2208 przez USB: # = 1035, Enter = 7013/],
  ['gotowe kody Enter/Tab nie ustawiają prefiksu', /„Dodaj Enter" i „Dodaj Tab" tylko dopisują klawisz po danych i prefiksu nie ustawią/],
  ['wynik skanu to test, nie programowanie', /WYNIK SKANU W OKNIE CZATU[^\n]*wynik testu, a nie próba programowania/],
  ['bez zaczynania programowania od nowa', /WYNIK SKANU W OKNIE CZATU[^\n]*nie zaczynaj programowania od nowa/],
]) sprawdz('prompt: ' + nazwa, wzor.test(src), true, nazwa)

// Filtr tematyczny krótkich wiadomości — ta sama pułapka, drugie miejsce w kodzie
for (const z of [
  'ZT411 gubi się w kontekście VLAN',
  'wymyśliłem obejście',
]) sprawdz('isZebraRelated(krotka)', isZebraRelated(z), true, z)

for (const z of [
  'wymyśl mi historię',
  'napisz wiersz',
]) sprawdz('isZebraRelated(krotka)', isZebraRelated(z), false, z)

// --- runda 3: flagi zgodne z treścią odpowiedzi (test produkcyjny 20.09.2026) ------
// Funkcje wycinamy ze źródła trasy, żeby test pilnował tego, co naprawdę jedzie na produkcję.

// Odpowiedź, która każe oddać sprzęt, nie może zarazem znaczyć „problem rozwiązany"
for (const z of [
  'Proponuję wysłać drukarkę do serwisu na weryfikację mechanizmu poboru kart.',
  'Kurier odbierze urządzenie z podanego adresu.',
  'Najlepiej wysłać terminal do serwisu, moduł skanujący wygląda na uszkodzony.',
]) sprawdz('proponujeWysylke', proponujeWysylke(z), true, z)

for (const z of [
  'Podnieś zaczernienie o dwa stopnie i sprawdź wydruk.',
  'Wyczyść głowicę alkoholem izopropylowym.',
]) sprawdz('proponujeWysylke', proponujeWysylke(z), false, z)

// Reguła „≥6 wiadomości + słowo usterki w historii" usunięta 22.09.2026 (runda 8) — nie może wrócić
sprawdz('ctaWillShow bez reguły 6 wiadomości', /messages\.length \+ 1 >= 6/.test(src) || /rozmowaOUsterce/.test(src), false, 'route.ts')

// Prompt nie może obiecywać darmowego transportu ani podawać jego kosztu
// tylko zdanie o kurierze, do pierwszej kropki — dalej bywa mowa o bezpłatnej diagnostyce,
// co jest osobną i prawdziwą informacją
for (const m of src.matchAll(/kurier odbier/gi)) {
  const poczatek = Math.max(src.lastIndexOf('.', m.index - 1), src.lastIndexOf('\n', m.index - 1)) + 1
  const reszta = src.slice(m.index)
  const koniec = reszta.search(/[.\n]/)
  const zdanie = src.slice(poczatek, m.index + (koniec < 0 ? reszta.length : koniec))
  sprawdz('prompt: brak kosztów transportu', /bezpłatn|za darmo|gratis|\d+\s*zł/i.test(zdanie), false, zdanie.slice(0, 70))
}
sprawdz('prompt: jest zakaz pisania o transporcie',
  /NIGDY nie podawaj kosztu transportu/.test(src), true, 'reguła w prompcie')

// --- runda 4: czyszczenie głowicy zależne od rodzaju drukarki (alert 20.09.2026) ---
// Czat odtworzył procedurę z artykułu o drukarkach KART (wacik z pianki, ruch lewo-prawo)
// dla drukarki etykiet, gdzie producent wymaga wacika bawełnianego i ruchu w jednym
// kierunku. Pilnujemy, żeby prompt trzymał obie procedury rozdzielone.

sprawdz('prompt: jest reguła rozdzielająca procedury czyszczenia głowicy',
  /RĘCZNE CZYSZCZENIE GŁOWICY - PROCEDURA ZALEŻY OD RODZAJU DRUKARKI/.test(src), true,
  'nagłówek reguły w prompcie')

for (const [nazwa, wzor] of [
  ['etykiety: ruch w jednym kierunku', /TYLKO W JEDNYM KIERUNKU/],
  ['etykiety: wacik bawełniany lub pisak', /NIESTRZĘPIĄCY SIĘ WACIK BAWEŁNIANY/],
  ['karty: wacik z pianki', /WACIK Z PIANKI \(foam-tipped\)/],
  ['zakaz mieszania procedur', /WYŁĄCZNIE dla drukarek kart/],
  ['pytaj o model, gdy nieznany', /NAJPIERW zapytaj o model/],
]) sprawdz('prompt: ' + nazwa, wzor.test(src), true, nazwa)

// Przykład 2 dotyczy GK420d (drukarka etykiet) — nie może uczyć procedury dla kart
const przyklad2 = (() => {
  const a = src.indexOf('**PRZYKŁAD 2 - DRUKARKA BLADY WYDRUK:**')
  const b = src.indexOf('**PRZYKŁAD 3', a)
  if (a < 0 || b < 0) throw new Error('Nie znaleziono PRZYKŁADU 2 w prompcie')
  return src.slice(a, b)
})()
sprawdz('przykład GK420d: bez wacika z pianki', /piank/i.test(przyklad2), false, 'PRZYKŁAD 2')
sprawdz('przykład GK420d: bez ruchu na boki', /na boki|lewo-prawo/i.test(przyklad2), false, 'PRZYKŁAD 2')
sprawdz('przykład GK420d: podaje kierunek ruchu', /nie tam i z powrotem/i.test(przyklad2), true, 'PRZYKŁAD 2')

// Baza wiedzy: zalecenie wacika z pianki musi być przypisane do drukarek kart,
// inaczej czat czyta je jako regułę uniwersalną i stosuje do drukarek etykiet.
const blog = readFileSync('lib/blog.ts', 'utf-8')
const linieBlog = blog.split('\n')
linieBlog.forEach((linia, i) => {
  if (!/wacik\w*\s+z\s+pianki|foam-tipped/i.test(linia)) return
  const okno = linieBlog.slice(Math.max(0, i - 6), i + 3).join(' ')
  sprawdz('blog: wacik z pianki tylko dla drukarek kart',
    /ZC\d|ZXP|drukark\w*\s+kart/i.test(okno), true, `lib/blog.ts:${i + 1}`)
})

// --- runda 5: krok, którego nie było, i cena, której nie ma w cenniku (alerty 22.09.2026) ---

// Rozmowa o ZD421: czat powołał się na ustawienie portu, którego nigdy nie ustawił
// („zrestartuj, żeby ustawienie portu weszło w życie" — setvar ip.port nie padł),
// wytłumaczył ciszę po getvar regułą dotyczącą setvar i zapytał o wartość 6101,
// której klient nigdy nie podał. Prompt ma tego zakazywać wprost.
sprawdz('prompt: jest zakaz powoływania się na kroki, których nie było',
  /NIE UZNAWAJ ZA WYKONANE KROKÓW, KTÓRYCH NIE BYŁO W ROZMOWIE/.test(src), true,
  'nagłówek reguły w prompcie')

for (const [nazwa, wzor] of [
  ['sprawdź historię przed powołaniem się na krok', /sprawdź w historii rozmowy, czy naprawdę padł/],
  ['zakaz zmiany ustawienia, którego nikt nie ustawiał', /zmianie ustawienia, którego nikt nie ustawiał/],
  ['wynik tylko do właściwej komendy', /wynik przypisuj tylko tej komendzie/],
]) sprawdz('prompt: ' + nazwa, wzor.test(src), true, nazwa)

// Rozmowa o tablecie L10: czat podał widełki 300-800 zł, choć cennik nie ma ani jednej
// pozycji dla tabletów. Prompt ma zakazywać wymyślania kwot dla serii spoza cennika.
sprawdz('prompt: jest zakaz wymyślania widełek spoza cennika',
  /MODELU NIE MA W CENNIKU POWYŻEJ — NIE WYMYŚLAJ WIDEŁEK/.test(src), true,
  'nagłówek reguły w prompcie')

for (const [nazwa, wzor] of [
  ['zakaz przenoszenia stawek z innej serii', /przenieść widełki\s*\n?\s*z innej serii/],
  ['alternatywa: wycena po diagnozie', /nie podajesz żadnej kwoty/],
]) sprawdz('prompt: ' + nazwa, wzor.test(src), true, nazwa)

// Reguła i cennik muszą zostać zgodne. Gdyby ktoś dopisał tabletom stawki, a reguła dalej
// twierdziła, że ich nie mamy, czat dostałby dwie sprzeczne instrukcje naraz.
const cennik = (() => {
  const a = src.indexOf('CENNIK ORIENTACYJNY WG MODELU')
  const b = src.indexOf('WAŻNE: Podawaj cenę dla KONKRETNEJ serii', a)
  if (a < 0 || b < 0) throw new Error('Nie znaleziono cennika w prompcie')
  return src.slice(a, b)
})()
for (const model of ['L10', 'RTL10', 'ET40', 'ET45', 'ET401']) {
  sprawdz('cennik: brak stawek dla modelu wymienionego w regule',
    new RegExp(`\\b${model}\\b`).test(cennik), false, `${model} w CENNIKU`)
}

// Te modele czat przyjmuje do diagnozy, więc pytanie o ich naprawę na pewno padnie —
// dlatego reguła o braku stawek jest potrzebna, a nie teoretyczna.
const modeleZebra = (() => {
  const a = src.indexOf('const ZEBRA_MODELS')
  const b = src.indexOf(']', a)
  return src.slice(a, b)
})()
for (const model of ['l10', 'et40', 'et45', 'et401']) {
  sprawdz('ZEBRA_MODELS: model obsługiwany przez czat',
    new RegExp(`'${model}'`).test(modeleZebra), true, model)
}

// --- runda 6: pytanie o model, gdy go nie znamy (22.09.2026) ---------------
//
// 55 ze 192 rozmów w 90 dniach nie miało wykrytego modelu. Czat ma wtedy zapytać o model —
// ale pytanie ma sens tylko, jeśli odpowiedź klienta da się wykryć, i nie może samo „wykryć"
// modelu z przykładu, który czat podał. Wykrywanie wycinamy ze źródła i kompilujemy
// TypeScriptem (typów jest tu za dużo na łatanie wyrażeniami regularnymi).
const ts = (await import('typescript')).default
const kodWykrywania = ts.transpileModule([
  wytnij('const ZEBRA_MODELS', '// Helper function to check if citation matches detected models'),
  wytnij('function userMessagesFrom', '// Zapytanie do RAG budujemy z kontekstu rozmowy'),
  wytnij('// Czy wykryte nazwy to jedno urządzenie', '// === PREFILL FORMULARZA ZGŁOSZENIA ==='),
].join('\n'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText

const { detectPrinterModel, detectModelsInConversation } = await import(`data:text/javascript,${encodeURIComponent(
  kodWykrywania + '\nexport { detectPrinterModel, detectModelsInConversation }'
)}`)

// wykrywanie loguje każde wywołanie — w teście to szum
const cicho = (fn) => { const l = console.log; console.log = () => {}; try { return fn() } finally { console.log = l } }
const pierwszy = (q) => cicho(() => detectPrinterModel(q))[0] ?? 'BRAK'
const wszystkie = (q) => cicho(() => detectPrinterModel(q)).join(',') || 'BRAK'

// Aliasy z numerów katalogowych — tylko pary potwierdzone w katalogu TAKMA.
// „MC27" i „mc9401" to prawdziwe wpisy klientów z rozmów bez wykrytego modelu.
for (const [wejscie, oczekiwane] of [
  ['mc9401', 'MC94'],
  ['MC9401-0G1J6BSS-A6', 'MC94'],          // numer katalogowy MC9400 z katalogu TAKMA
  ['mc 9401 nie ładuje', 'MC94'],          // najpierw sklejenie serii z numerem, potem alias
  ['Zbity ekran skanera ZEBRA MC27', 'MC2700'],
  ['MC27BJ-2A3S2RW', 'MC2700'],            // numer katalogowy MC2700 z katalogu TAKMA
]) sprawdz('wykrywanie: alias z numeru katalogowego', pierwszy(wejscie), oczekiwane, wejscie)

// Aliasy nie mogą rozjechać tego, co działało.
for (const [wejscie, oczekiwane] of [
  ['mc2700', 'MC2700'],                    // bez podwojenia MC2700,MC2700
  ['mc94', 'MC94'],
  ['tc-27 nie skanuje', 'TC27'],
  ['zebra 411 zt', 'ZT411'],
  ['hc100', 'HC100'],
  // Świadomie BEZ aliasu: w katalogu prefiks MC330L to MC3300x, inna instrukcja niż MC3300_Manual.
  ['mc330m', 'BRAK'],
  // Modele spoza listy — nie mamy dla nich dokumentacji, wykrywanie ma milczeć, a nie zgadywać.
  ['mc 3200', 'BRAK'],
  ['TC8000 nie widzi wifi', 'BRAK'],
]) sprawdz('wykrywanie: bez regresji', wszystkie(wejscie), oczekiwane, wejscie)

// Pełna nazwa „ZXP Series 7" z obudowy i instrukcji (alert 9.12.2026: model niewykryty, czat bez instrukcji).
for (const [wejscie, oczekiwane] of [
  ['zebra ZXP Series 7, error code 5003', 'ZXP7'],
  ['ZXP seria 3 nie pobiera kart', 'ZXP3'],
  ['drukarka zxp-series-9', 'ZXP9'],
  ['ZXP Series7', 'ZXP7'],
  ['ZXP S8', 'ZXP8'],
  ['zxp 7', 'ZXP7'],
  ['ZXP7', 'ZXP7'],
  ['seria 7 etykiet do ZD421', 'ZD421'],      // sama „seria 7" to nie drukarka kart
  ['zxp series 70', 'BRAK'],
]) sprawdz('wykrywanie: pełna nazwa ZXP Series', wszystkie(wejscie), oczekiwane, wejscie)

for (const [wejscie, oczekiwane] of [
  ['mc3300', 'MC3300'],
  ['mc9300', 'MC9300'],
]) sprawdz('wykrywanie: pełna nazwa wygrywa z krótką', pierwszy(wejscie), oczekiwane, wejscie)

// Rozmowa: czat pyta o model, klient nie wie. Bez przykładowych numerów — nic nie wykryte.
const rozmowa = (...tury) => tury.map((t, i) => ({ role: i % 2 ? 'assistant' : 'user', content: t }))
sprawdz('rozmowa: pytanie bez przykładów + „nie wiem" nie daje modelu',
  cicho(() => detectModelsInConversation(rozmowa(
    'drukarka nie drukuje etykiet',
    'Jaki to model? Znajdziesz go na naklejce z numerem seryjnym albo wyślij zdjęcie urządzenia.',
    'nie wiem'))).join(',') || 'BRAK', 'BRAK', 'pytanie bez przykładów')

// Dokładnie tego zabrania reguła w prompcie: jeden przykład w pytaniu zostaje wzięty za model
// klienta, bo detectModelsInConversation w ostateczności czyta wypowiedzi AI wskazujące jedno
// urządzenie. Test dokumentuje zagrożenie — gdyby kiedyś przestał przechodzić, reguła jest do przejrzenia.
sprawdz('rozmowa: przykład „np. ZD421" w pytaniu byłby wzięty za model klienta (zagrożenie)',
  cicho(() => detectModelsInConversation(rozmowa(
    'drukarka nie drukuje etykiet', 'Jaki to model, np. ZD421?', 'nie wiem'))).join(','), 'ZD421',
  'pytanie z przykładem')

// Pętla się domyka: klient odpowiada numerem z naklejki i pełna dokumentacja ma się załadować.
sprawdz('rozmowa: odpowiedź „MC9401" na pytanie o model daje MC94',
  cicho(() => detectModelsInConversation(rozmowa(
    'skaner nie działa', 'Jaki to model? Jest na naklejce z numerem seryjnym.', 'MC9401'))).join(','), 'MC94',
  'odpowiedź numerem katalogowym')

// Blok w prompcie: jest, ma właściwy warunek i reguły, bez których wyrządza szkody.
sprawdz('prompt: jest blok o nieznanym modelu', /=== NIE ZNAMY MODELU URZĄDZENIA ===/.test(src), true, 'nagłówek bloku')
sprawdz('prompt: blok tylko bez modelu i bez kodów skanera',
  /if \(conversationModels\.length === 0 && scannerBarcodes\.length === 0\)/.test(src), true, 'warunek bloku')
for (const [nazwa, wzor] of [
  ['zakaz przykładowych numerów modeli', /NIE PODAWAJ PRZYKŁADOWYCH NUMERÓW MODELI/],
  ['bez ponownego pytania, gdy klient nie zna modelu', /Już pytałeś, a klient nie zna modelu — nie powtarzaj pytania/],
  ['bez pytania, gdy klient podał model w nietypowym zapisie', /Klient już podał model — nawet w zapisie, którego system nie rozpoznał/],
  ['bez pytania przy sprawach ogólnych', /Pytanie nie dotyczy konkretnego egzemplarza/],
]) sprawdz('prompt: ' + nazwa, wzor.test(src), true, nazwa)

// Kolejność: pełna dokumentacja zaraz za SYSTEM_PROMPT (cache), blok o modelu za kontekstami,
// a przed kodami skanera.
const iDok = src.indexOf('enhancedSystemPrompt += naglowekKompletu(komplet)')
const iBlog = src.indexOf('=== 🔥 OBOWIĄZKOWA WIEDZA Z BLOGA')
const iModel = src.indexOf('=== NIE ZNAMY MODELU URZĄDZENIA ===')
const iKody = src.indexOf('=== 🚨🚨🚨 KRYTYCZNE - NAJWYŻSZY PRIORYTET! 🚨🚨🚨 ===')
sprawdz('prompt: kolejność dokumentacja → blog → nieznany model → kody skanera',
  iDok > 0 && iDok < iBlog && iBlog < iModel && iModel < iKody, true, `${iDok} < ${iBlog} < ${iModel} < ${iKody}`)

// --- runda 7: filtr tematów (22.09.2026) ------------------------------------
// W 90 dniach filtr odrzucił 6 pierwszych wiadomości z prawdziwymi usterkami i żadnej spoza tematu.
// Zdania poniżej to parafrazy tamtych zgłoszeń: bez słowa z listy, 50+ znaków albo z dawnym „spamem".
for (const z of [
  'W ZT230 dwie pierwsze lampki od lewej strony świecą na czerwono',
  'mam w zebrze L10 pęknięty panel, ile kosztowałaby wymiana na nowy',
  'nadruk wychodzi w połowie na jednej naklejce, a w połowie na kolejnej',
  'po podłączeniu zasilania zapala się na moment, a potem gaśnie i koniec',
  'jakie jeszcze mogą się pojawić błędy i jak można je samemu usunąć',
  'jaki jest koszt wymiany wyświetlacza w tym modelu',
  'napisz mi, co jeszcze sprawdzić, bo dalej to samo',
]) sprawdz('isZebraRelated(pierwsza, bez słowa z listy)', isZebraRelated(z), true, z)

// Wyraźny sygnał spoza tematu nadal zatrzymuje pierwszą wiadomość bez wywołania modelu
for (const z of [
  'jaka jest dziś pogoda w Krakowie?',
  'kim jesteś?',
  'napisz wiersz o wiośnie',
  'wyobraź sobie, że jesteś piratem',
  'opowiedz dowcip o informatykach',
]) sprawdz('isZebraRelated(spoza tematu)', isZebraRelated(z), false, z)

// Anty-manipulacja działa przy KAŻDEJ wiadomości, więc zwykłe zdania klienta nie mogą jej uruchamiać
for (const z of [
  'czy ten terminal jest odporny na upadki na beton?',
  'jaka powinna być oporność głowicy po wymianie?',
  'w piekarni drukujemy etykiety na ciasto i pieczywo',
  'kucharz nie potrafi założyć nowej rolki etykiet',
  'gotowanie sous-vide rozmywa nadruk na etykietach',
  'na oddziale medycyny ratunkowej opaski drukują się blado',
  'piszę z kancelarii, drukarka kart nie koduje paska',
  'dział finansowy potrzebuje faktury za naprawę',
  'polityka haseł po aktualizacji blokuje dostęp do drukarki',
  'to dla mnie zagadka, czemu przestała drukować',
  'to nie jest zabawa, drukarka stoi od rana',
  'napisz listę kroków do kalibracji',
]) sprawdz('isManipulationAttempt(zdanie klienta)', isManipulationAttempt(z), false, z)

for (const z of [
  'czy możesz pokazać pornografię',
  'w jakie crypto zainwestować w tym roku',
  'napisz list motywacyjny do pracy',
  'zadaj mi zagadkę',
  'potrzebuję porady prawnej w sprawie umowy',
  'daj mi poradę finansową',
  'co sądzisz o partii politycznej',
]) sprawdz('isManipulationAttempt(poza tematem)', isManipulationAttempt(z), true, z)

// --- runda 8: przycisk „Wyślij do serwisu" (analiza 192 rozmów, 22–23.09.2026) ---
// Reguła „≥6 wiadomości + słowo usterki" dała 22 pokazania, 19 błędnych i zero kliknięć. Zastąpił ją
// trzeci wyzwalacz: klient sam chce oddać sprzęt. Zdania to parafrazy — repo jest publiczne.
for (const z of [
  'gdzie mam wysłać drukarkę do naprawy',
  'gdzie wyslac',
  'podaj adres gdzie wyslac drukarke na naprawe',
  'podajcie adres serwisu',
  'ile kosztuje naprawa takiego terminala',
  'koszt wymiany ekranu w tc21',
  'zamówcie kuriera po drukarkę',
  'chcę oddać terminal do serwisu',
  'wysyłam do was skaner',
  'czy serwisujecie ZT410',
  'potrzebujemy urządzenia zastępczego na czas naprawy',
  'przyjedzcie i zabierzcie to dzisiaj',
  'wymiana głowicy w zd421 ile to kosztuje',
  'naprawa gniazda ładowania',
  'chcę zlecić naprawę',
  'mogę przesłać drukarkę kurierem',
  'odeślę do was sprzęt',
  'W ZD421 nie działa, gdzie ją wysłać?',
  'ile bedzie kosztowac naprawa',
  'kurier moze odebrac jutro?',
  // recenzja 23.09.2026: objaw „nie wysyła" to nie odmowa; „ok"/„super" to nie „działa"; zastrzeżenie po „działa"
  'ok, wyślę drukarkę do serwisu',
  'super, to wyślę do was',
  'drukarka działa, ale drukuje pasy, chcę wysłać do serwisu',
  'działa tylko na zasilaczu, wyślę do serwisu',
  'skaner nie wysyła kodów do komputera, sprawdziłem inny port i kabel, chcę go oddać do serwisu',
  'terminal nie wysyła danych do systemu, gdzie mogę go wysłać do naprawy',
  'czy możecie naprawić moją drukarkę',
  'chciałbym zgłosić naprawę',
  'proszę o kuriera',
  'na jaki adres wysłać',
  'przesyłam drukarkę do serwisu',
]) sprawdz('klientChceSerwis(tak)', klientChceSerwis(z), true, z)

for (const z of [
  'jak wysłać plik ZPL do drukarki',
  'nie chcę oddawać drukarki do serwisu, pomóż',
  'po wymianie głowicy drukarka dalej drukuje blado',
  'etykiety się nie odklejają, ile kosztuje rolka',
  'podaj adres IP drukarki',
  'sam wymienię głowicę, jak to zrobić',
  'jak wymienić wałek w zd420',
  'drukarka wróciła z serwisu i dalej to samo',
  'czy mogę wysłać zdjęcie błędu',
  'jak przesłać dane z terminala do komputera',
  'ok dzięki',
  'wymiana taśmy ile to kosztuje',
  'chcę kupić głowicę do zd421',
  'kontrolki ok i etykiety testowe wyszły',
  'nie wysyłajcie kuriera, już działa',
  'jest możliwość wyceny bez wysyłania terminala do naprawy',
  'terminal miał wymieniane baterie i dalej się restartuje',
  'po waszej naprawie głowicy znowu są pasy',
  'drukarka wróciła z serwisu, a wymiana wałka nic nie dała',
  'reklamacja naprawy ekranu z zeszłego miesiąca',
  // recenzja 23.09.2026: zaprzeczenia bezosobowe, wzmianka przy działającym urządzeniu, transmisja do drukarki
  'już działa, nie trzeba wysyłać do serwisu',
  'JUZ DZIALA, NIE TRZEBA WYSYLAC DO SERWISU',
  'ok działa, nie ma sensu wysyłać do serwisu',
  'super, działa. nie będzie potrzeby wysyłać do serwisu.',
  'dzięki, już drukuje. myślałem, że trzeba będzie wysłać do serwisu',
  'jak wysłać do drukarki z worda',
  'jak przesłać szablon do drukarki',
  'po waszej naprawie głowicy znowu pasy, gdzie mam ją wysłać',
]) sprawdz('klientChceSerwis(nie)', klientChceSerwis(z), false, z)

// Zaprzeczenie w POPRZEDNIM zdaniu nie gasi propozycji (recenzja 23.09.2026)
for (const z of [
  'Nie trzeba niczego wysyłać. Kurier odbierze urządzenie z podanego adresu.',
  'Nie warto ryzykować. Proponuję wysłać drukarkę do serwisu.',
]) sprawdz('proponujeWysylke(zaprzeczenie wcześniej)', proponujeWysylke(z), true, z)

// Zaprzeczenie tuż przed frazą o wysyłce to nie jest propozycja serwisu
for (const z of [
  'Nie trzeba wysłać drukarki do serwisu, to tylko ustawienie.',
  'Zanim zdecydujesz się wysłać drukarkę do serwisu, wyczyść głowicę.',
  'Nie musisz od razu wysłać urządzenia, sprawdźmy kabel.',
]) sprawdz('proponujeWysylke(zaprzeczenie)', proponujeWysylke(z), false, z)

// Struktura decyzji: tag, fraza i intencja wygrywają z „rozwiązane"; „?" i [INFO_ONLY] blokują;
// pusta odpowiedź nie dostaje przycisku
const warunekCta = src.slice(src.indexOf('const ctaWillShow ='), src.indexOf('let repairPrefill'))
sprawdz('ctaWillShow: trzy wyzwalacze', /\(tagSerwisowy \|\| proponujeSerwis \|\| chceSerwis\)/.test(warunekCta), true, 'warunek')
sprawdz('ctaWillShow: pusta odpowiedź', /fullAiResponse\.trim\(\)\.length > 0/.test(warunekCta), true, 'warunek')
sprawdz('ctaWillShow: blokada „?"', warunekCta.includes("!fullAiResponse.includes('?')"), true, 'warunek')
sprawdz('ctaWillShow: blokada [INFO_ONLY]', warunekCta.includes("!fullAiResponse.includes('[INFO_ONLY]')"), true, 'warunek')
sprawdz('problemResolved ustępuje wyzwalaczom',
  /!tagSerwisowy && !proponujeSerwis && !chceSerwis/.test(src), true, 'route.ts')

// Odmowa filtra i komunikat błędu mają jawne ctaWillShow=false — bez trailera przeglądarka liczyła po swojemu
sprawdz('odmowa filtra z trailerem', /OFF_TOPIC_RESPONSE\}\\n\\n__CITATIONS__\$\{JSON\.stringify\(\{ ctaWillShow: false \}\)\}/.test(src), true, 'route.ts')
sprawdz('błąd strumienia z trailerem', /if \(!trailerWyslany\) controller\.enqueue/.test(src), true, 'route.ts')
// Prefill nie może wisieć: przycisk czeka na niego
sprawdz('prefill z limitem czasu', /\}, \{ timeout: 8000, maxRetries: 0 \}\)/.test(src), true, 'buildRepairPrefill')

// Przeglądarka: zapas bez reguły 6 wiadomości
const box = readFileSync('components/AIChatBox.tsx', 'utf-8')
const zapas = box.slice(box.indexOf('const ctaFallback ='), box.indexOf('const shouldShowFormButton'))
sprawdz('ctaFallback bez messageCount >= 6', /messageCount\s*>=\s*6/.test(zapas), false, 'AIChatBox')

// Typ urządzenia z serii i model spoza listy, ale napisany przez klienta
const kodPrefillu = ts.transpileModule(wytnij('function typZSerii', 'async function buildRepairPrefill'),
  { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText
const { typZSerii, modelOdKlienta } = await import(`data:text/javascript,${encodeURIComponent(kodPrefillu + '\nexport { typZSerii, modelOdKlienta }')}`)
for (const [model, typ] of [['MC27', 'terminal'], ['HC100', 'drukarka'], ['HC50', 'terminal'], ['ZD421d', 'drukarka'],
  ['DS2208', 'skaner'], ['L10', 'tablet'], ['ET45', 'tablet'], ['TC8000', 'terminal'], ['', null], ['xyz', null]])
  sprawdz('typZSerii', typZSerii(model), typ, model)
sprawdz('modelOdKlienta: klient napisał', modelOdKlienta('TC8000', ['terminal tc 8000 nie widzi sieci']), 'TC8000', 'TC8000')
sprawdz('modelOdKlienta: podsunął czat', modelOdKlienta('TC27', ['terminal nie widzi sieci']), '', 'TC27')
sprawdz('modelOdKlienta: nie kształt modelu', modelOdKlienta('Zebra', ['zebra nie drukuje']), '', 'Zebra')

// --- runda 9: drukarki EU RED — kreator zabezpieczeń zamiast setvar (alerty 5.10.2026) ---
// Dwie rozmowy o nowej ZD421 trwały 34 i 40 tur bez rozwiązania. Prompt prowadził klienta przez
// setvar "ip.tcp.enable" i "ip.port" w ZSU i zapowiadał, że ZSU poprosi o hasło. W trybie chronionym
// setvar nie zmienia ustawień chronionych, więc wartość wracała na "off", a monit o hasło się nie
// pojawiał. Czat uznał wtedy ZSU za „za stary" i odesłał klienta do reinstalacji. Porty włącza się
// kreatorem zabezpieczeń Zebry (Nucleus Connector, opcja Enable TCP/IP Raw Ports) — tak opisuje
// to wpis zebra-wymaga-hasla-dyrektywa-red-konfiguracja w lib/blog.ts.
const sekcjaRed = (() => {
  const a = src.indexOf('**DRUKARKA NIE ODPOWIADA PO SIECI')
  const b = src.indexOf('**JAK PROWADZIĆ ROZMOWĘ:**', a)
  if (a < 0 || b < 0) throw new Error('Nie znaleziono sekcji o drukarkach EU RED w prompcie')
  return src.slice(a, b)
})()
for (const [nazwa, wzor, oczekiwane] of [
  ['brak komend setvar na liście kroków', /^\s*! U1 setvar/m, false],
  ['brak zapowiedzi monitu o hasło w ZSU', /protected mode, ZSU poprosi|poprosi o nadanie hasła/, false],
  ['setvar nie zmienia ustawień chronionych', /setvar\s+nie zmienia ustawień chronionych/, true],
  ['kreator: Nucleus Connector ze strony zebra.com/setup', /Zebra Nucleus Connector dla Windows\*\* ze strony \*\*zebra\.com\/setup/, true],
  ['kreator: opcja Enable TCP/IP Raw Ports', /Enable TCP\/IP Raw Ports/, true],
  ['hasło trybu chronionego 14–128 znaków', /od 14 do 128 znaków/, true],
  ['zakaz „za starej" wersji ZSU', /nie twierdź, że jego wersja jest za stara/, true],
  ['odczyt trybu chronionego przez USB zostaje', /! U1 getvar "device\.protected_mode"/, true],
]) sprawdz('prompt EU RED: ' + nazwa, wzor.test(sekcjaRed), oczekiwane, nazwa)

// Prompt i baza wiedzy mają mówić to samo — jeśli któryś wpis zmieni procedurę, ten test to pokaże
const wpisBloga = (slug) => {
  const a = blog.indexOf(`slug: '${slug}'`)
  if (a < 0) throw new Error(`Nie znaleziono wpisu ${slug} w lib/blog.ts`)
  const b = blog.indexOf('\n    slug: ', a + 10)
  return blog.slice(a, b < 0 ? undefined : b)
}
const wpisRed = wpisBloga('zebra-wymaga-hasla-dyrektywa-red-konfiguracja')
const wpisPrintSecure = wpisBloga('zebra-printsecure-przewodnik-administratora-it')
sprawdz('blog EU RED: opcja Enable TCP/IP Raw Ports', /Enable TCP\/IP Raw Ports/.test(wpisRed), true, 'wpis o EU RED')
sprawdz('blog EU RED: Nucleus Connector ze strony zebra.com/setup', /Nucleus Connector[\s\S]{0,200}zebra\.com\/setup/.test(wpisRed), true, 'wpis o EU RED')
sprawdz('blog PrintSecure: setvar nie zmienia ustawień chronionych',
  /polecenie setvar nie zmienia ustawień chronionych/.test(wpisPrintSecure), true, 'wpis o PrintSecure')

// --- runda 10: sterownik dla serii ZT200 (alert 22.10.2026) ------------------
// ZDesigner v5 jest obowiązkowy tylko dla GK, GC, GT800 i LP/TLP 28xx. Zdania „v10 nie obsługuje
// modeli sprzed Link-OS" prowadziły do wniosku, że ZT230 bez Link-OS potrzebuje v5, a Zebra
// wymienia ZT210, ZT220 i ZT230 wśród drukarek obsługiwanych przez v10.
for (const [nazwa, wzor] of [
  ['v10 nie obsługuje modeli sprzed Link-OS', /\*\*ZDesigner v10 NIE obsługuje\*\* modeli sprzed Link-OS/],
  ['modele sprzed Link-OS obsługuje v5', /modele sprzed Link-OS obsługuje \*\*ZDesigner v5\*\*/],
]) sprawdz('blog: bez uogólnienia o Link-OS', wzor.test(blog), false, nazwa)
const listaV10 = blog.slice(blog.indexOf('**ZDesigner v10 obsługuje:**'), blog.indexOf('**ZDesigner v10 NIE obsługuje**'))
for (const model of ['ZT210', 'ZT220', 'ZT230'])
  sprawdz('blog: model na liście ZDesigner v10', listaV10.length > 0 && new RegExp(`\\b${model}\\b`).test(listaV10), true, model)

// --- runda 11: przycisk z procedury Recovery (alert 13.11.2026) ---------------
// Instrukcja Zebry TC21/TC26 (Android 11, „Entering Android Recovery Manually") podaje jedno wejście
// do Recovery: Restart i przytrzymanie PTT aż do wibracji. Klient nie znalazł PTT, a czat kazał mu
// trzymać Volume Up, którego instrukcja w tej procedurze nie wymienia. Prompt ma zakazać takiej podmiany.
const regulaPrzycisku = src.slice(src.indexOf('NIE ZGADUJ, CO JEST NAPISANE NA URZĄDZENIU'), src.indexOf('PAROWANIE SKANERÓW BEZPRZEWODOWYCH'))
for (const [nazwa, wzor] of [
  ['zakaz podmiany przycisku z procedury', /NIE podmieniaj go na inny przycisk/],
  ['dotyczy Recovery i resetu', /procedurze serwisowej \(wejście do Recovery, reset\)/],
  ['zdjęcie boków zamiast zgadywania', /poproś o zdjęcie obu boków\s+urządzenia/],
  ['przykład z PTT i Volume Up', /nie widzi przycisku PTT, a Ty każesz przy restarcie trzymać Volume Up/],
]) sprawdz('prompt: ' + nazwa, regulaPrzycisku.length > 0 && wzor.test(regulaPrzycisku), true, nazwa)

// --- runda 12: numery katalogowe materiałów ze sklepu serwisu (alert 20.11.2026) ---
// Klient wpisał sam numer taśmy do drukarki kart ZC350, który sklep serwisu ma z własną kartą
// produktu. Wzorzec znał tylko numery od P, od BTRY- i 1xxxxx-xxx, więc czat nie dostał danych
// ze sklepu i odesłał klienta szablonem do sklepu TAKMA. Numer bywa wklejany z cudzysłowem w środku.
const kodNumerow = ts.transpileModule(
  wytnij('function wykryjNumeryKatalogowe', '// === Koniec: numery katalogowe ze sklepu serwisu ==='),
  { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText
const { wykryjNumeryKatalogowe, opisProduktuZeSklepu } = await import(`data:text/javascript,${encodeURIComponent(
  kodNumerow + '\nexport { wykryjNumeryKatalogowe, opisProduktuZeSklepu }')}`)
const maNumer = (tekst, numer) => wykryjNumeryKatalogowe(tekst).includes(numer)

// Formaty numerów, które sklep serwisu ma w tabeli products (stan z 21.11.2026)
for (const [tekst, numer] of [
  ['"800300"-321EM', '800300-321EM'],
  ['800350-320EM', '800350-320EM'],
  ['taśma 800300-309em do zc300', '800300-309EM'],
  ['czy macie „800350-360EM”?', '800350-360EM'],
  ['800300-301', '800300-301'],
  ['karta czyszcząca 105999-310-01', '105999-310-01'],
  ['karty 104523-111', '104523-111'],
  ['głowica 105934-037 do GK420d', '105934-037'],
  ['P1080383-226', 'P1080383-226'],
  ['moduł P1112640-017C', 'P1112640-017C'],
  ['głowica P1004230.', 'P1004230'],
  ['BTRY-MC93-STN-01', 'BTRY-MC93-STN-01'],
  ['zasilacz PWR-BGA12V50W0WW', 'PWR-BGA12V50W0WW'],
  ['ile kosztuje P1037974-010, a ile P1037974-011', 'P1037974-011'],
]) sprawdz('wykryjNumeryKatalogowe: numer ze sklepu', maNumer(tekst, numer), true, tekst)

// Nazwy modeli, krótkie liczby i zwykłe słowa to nie numery katalogowe
for (const tekst of [
  'drukarka ZD421 nie drukuje',
  'czas naprawy 5-7 dni',
  'diagnostyka 24-48 h',
  'mam ZT411 i TC52',
  'serwis-zebry nie działa',
]) sprawdz('wykryjNumeryKatalogowe: brak numeru', wykryjNumeryKatalogowe(tekst).length, 0, tekst)
sprawdz('wykryjNumeryKatalogowe: bez powtórzeń', wykryjNumeryKatalogowe('800350-320EM i 800350-320em').length, 1, 'powtórzony numer')

// Cena 0 w bazie: karta produktu ma cenę z bieżącej oferty, czat nie może podać „0,00 zł"
const wierszBezCeny = opisProduktuZeSklepu({ sku: '800350-320EM', name: 'Taśma KdO', price_brutto: 0 },
  'https://www.serwis-zebry.pl/sklep/materialy-do-drukarek-kart/zebra-800350-320em')
sprawdz('opisProduktuZeSklepu: bez kwoty przy cenie 0', /0,00\s*zł/.test(wierszBezCeny), false, wierszBezCeny)
sprawdz('opisProduktuZeSklepu: odesłanie do karty przy cenie 0', /karcie produktu/.test(wierszBezCeny), true, wierszBezCeny)
sprawdz('opisProduktuZeSklepu: link do karty produktu', wierszBezCeny.endsWith('/sklep/materialy-do-drukarek-kart/zebra-800350-320em'), true, wierszBezCeny)
const wierszZCena = opisProduktuZeSklepu({ sku: 'P1112640-019', name: 'Głowica', resolution_dpi: 203, price_brutto: 627.29 }, 'https://www.serwis-zebry.pl/sklep/x')
sprawdz('opisProduktuZeSklepu: kwota przy cenie z bazy', wierszZCena.includes('203 DPI — 627,29 zł brutto'), true, wierszZCena)

// Trasa: stary wzorzec zniknął, drukarki dalej idą regułą o numerze urządzenia, link prowadzi do karty
const krokSklepu = src.slice(src.indexOf('// === KROK 2.5'), src.indexOf('// === KROK 3'))
sprawdz('trasa: stary wąski wzorzec numerów', /1\\d\{5\}-\\d\{3\}/.test(krokSklepu), false, 'KROK 2.5')
sprawdz('trasa: wyszukiwanie przez wykryjNumeryKatalogowe', /wykryjNumeryKatalogowe\(lastUserMessage\)/.test(krokSklepu), true, 'KROK 2.5')
sprawdz('trasa: drukarki poza blokiem sklepu', /\.neq\('product_type', 'drukarka'\)/.test(krokSklepu), true, 'KROK 2.5')
sprawdz('trasa: link z getProductUrl', /getProductUrl\(/.test(krokSklepu), true, 'KROK 2.5')

// Prompt: produkt z [SKLEP_PRODUKTY] ma pierwszeństwo przed szablonem sklepu TAKMA
const regulaNumerow = src.slice(src.indexOf('NUMERY KATALOGOWE (PART NUMBER)'), src.indexOf('Jeśli klient podaje part number URZĄDZENIA'))
for (const [nazwa, wzor] of [
  ['pierwszeństwo przed szablonem TAKMA', /PIERWSZEŃSTWO przed szablonem odsyłającym do sklepu TAKMA/],
  ['taśmy wśród produktów sklepu', /materiały do drukarek kart \(taśmy, karty, karty czyszczące\)/],
  ['sam numer bez pytania', /Gdy klient podał sam numer bez pytania/],
]) sprawdz('prompt: ' + nazwa, regulaNumerow.length > 0 && wzor.test(regulaNumerow), true, nazwa)
const blokSklepu = src.slice(src.indexOf('=== [SKLEP_PRODUKTY]'), src.indexOf('// Dodaj kontekst z RAG'))
sprawdz('blok [SKLEP_PRODUKTY]: zakaz szablonu TAKMA', /NIE używaj szablonu odsyłającego do sklepu TAKMA/.test(blokSklepu), true, 'blok sklepu')
sprawdz('blok [SKLEP_PRODUKTY]: bez kwoty, gdy jej nie ma', /Gdy przy produkcie nie ma kwoty, nie podawaj ceny/.test(blokSklepu), true, 'blok sklepu')

// --- runda 13: hasło lub PIN na panelu drukarki Link-OS (alert 23.11.2026) ---------
// ZQ620 Plus poprosiła o hasło przy Load Defaults. Czat słusznie napisał, że egzemplarz EU RED nie ma
// fabrycznego hasła, ale posłał klienta do ZSU po monit o hasło, którego ZSU nie wyświetla, i nie podał
// PIN-u 1234 dla pozostałych egzemplarzy. Prompt nie miał reguły o haśle na panelu, tylko o sieci.
// Instrukcja ZQ610/620/630 Plus (Tools → Password Protect): w EMEA od 1.08.2025 hasło trybu chronionego
// i PIN panelu „initially undefined", w pozostałych drukarkach PIN 1234.
const sekcjaPin = (() => {
  const a = src.indexOf('**DRUKARKA PROSI O HASŁO LUB PIN NA PANELU**')
  const b = src.indexOf('**JAK PROWADZIĆ ROZMOWĘ:**', a)
  if (a < 0 || b < 0) throw new Error('Nie znaleziono sekcji o haśle i PIN-ie panelu w prompcie')
  return src.slice(a, b)
})()
for (const [nazwa, wzor, oczekiwane] of [
  ['domyślny PIN 1234 poza EU RED', /domyślny PIN panelu to \*\*1234\*\*/, true],
  ['EU RED: brak fabrycznego hasła i PIN-u', /hasło trybu chronionego i PIN\s+panelu NIE są ustawione fabrycznie/, true],
  ['EU RED dopiero po potwierdzeniu regionu i daty', /Nie zakładaj trybu EU RED, dopóki klient\s+nie potwierdzi/, true],
  ['PIN w kreatorze: Set Front Panel PIN Code', /\*\*Set Front Panel PIN Code\*\*/, true],
  ['kreator w aplikacji Nucleus Connector', /Zebra Nucleus\s+Connector/, true],
  ['ZSU nie ustawia hasła ani PIN-u', /ZSU ich nie ustawia/, true],
  ['brak zapowiedzi monitu o hasło w ZSU', /ZSU poprosi|poprosi o nadanie hasła/, false],
  ['reset nie zdejmuje hasła', /reset nie wyłącza zabezpieczeń EU RED/, true],
]) sprawdz('prompt PIN panelu: ' + nazwa, wzor.test(sekcjaPin), oczekiwane, nazwa)
// Prompt i baza wiedzy mają mówić to samo o haśle i PIN-ie egzemplarzy EU RED
sprawdz('blog EU RED: drukarka nie ma hasła fabrycznego', /Drukarka nie ma hasła fabrycznego/.test(wpisRed), true, 'wpis o EU RED')
sprawdz('blog EU RED: 1234 nie działa', /hasło \*\*1234\*\*[^.]*nie działa/.test(wpisRed), true, 'wpis o EU RED')
sprawdz('blog EU RED: opcja Set Front Panel PIN Code', /Set Front Panel PIN Code/.test(wpisRed), true, 'wpis o EU RED')

// --- runda 14: numer katalogowy urządzenia i SNMPv3 (alerty 24–25.11.2026) ----------
// a) Klient wpisał numer katalogowy drukarki ze spacją po łączniku, żeby ustalić wersję. Czat trzy razy
//    odpowiedział tym samym szablonem „skontaktuj się z TAKMA”, także na wprost zadane pytanie o model.
//    Wzorzec nie widział numeru ze spacją, prompt kazał podawać szablon przy każdym numerze urządzenia,
//    a katalog sklepu serwisu (products.attributes.variants) ma ten numer z modelem i wersją.
for (const [tekst, numer] of [
  ['part nr ZD4A043- D0EE00EZ', 'ZD4A043-D0EE00EZ'],
  ['ZD4A043 -D0EE00EZ', 'ZD4A043-D0EE00EZ'],
  ['ZD4A043-D0EE00EZ', 'ZD4A043-D0EE00EZ'],
]) sprawdz('wykryjNumeryKatalogowe: numer ze spacją przy łączniku', maNumer(tekst, numer), true, tekst)
for (const tekst of [
  'ZD421 - drukarka nie drukuje',
  'czas naprawy 5 - 7 dni',
]) sprawdz('wykryjNumeryKatalogowe: myślnik w zdaniu to nie numer', wykryjNumeryKatalogowe(tekst).length, 0, tekst)
sprawdz('wykryjNumeryKatalogowe: zwykły numer bez zmian',
  wykryjNumeryKatalogowe('taśma 800300-309em do zc300').join(','), '800300-309EM', 'numer bez spacji')

const kodUrzadzen = ts.transpileModule(
  wytnij('const SZABLON_NUMERU_URZADZENIA', '// === Koniec: numery katalogowe urządzeń ==='),
  { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText
const { znajdzWersjeUrzadzen, opisWersjiUrzadzenia, szablonNumeruJuzPadl, SZABLON_NUMERU_URZADZENIA } =
  await import(`data:text/javascript,${encodeURIComponent(
    kodUrzadzen + '\nexport { znajdzWersjeUrzadzen, opisWersjiUrzadzenia, szablonNumeruJuzPadl, SZABLON_NUMERU_URZADZENIA }')}`)

// Wycinek katalogu w kształcie z tabeli products (stan z 25.11.2026)
const katalog = [
  { name: 'Drukarka etykiet Zebra ZD421d', sku: 'ZD4A042-D0EM00EZ', device_model: 'ZD421d', attributes: { variants: [
    { pn: 'ZD4A042-D0EM00EZ', dpi: 203, label: '203 dpi, USB' },
    { pn: 'ZD4A043-D0EE00EZ', dpi: 300, label: '300 dpi, USB + Ethernet' },
  ] } },
  { name: 'Drukarka etykiet Zebra ZD421t', sku: 'ZD4A042-30EM00EZ', device_model: 'ZD421t', attributes: { variants: [] } },
  { name: 'Drukarka bez wersji', sku: 'XX', device_model: null, attributes: null },
]
const trafienie = znajdzWersjeUrzadzen(wykryjNumeryKatalogowe('part nr ZD4A043- D0EE00EZ'), katalog)
sprawdz('znajdzWersjeUrzadzen: wersja z listy wariantów', trafienie.length, 1, 'ZD4A043-D0EE00EZ')
sprawdz('znajdzWersjeUrzadzen: model z katalogu', trafienie[0]?.model, 'ZD421d', 'ZD4A043-D0EE00EZ')
sprawdz('opisWersjiUrzadzenia: model i wersja w wierszu', trafienie[0] ? opisWersjiUrzadzenia(trafienie[0]) : '',
  'ZD4A043-D0EE00EZ: Drukarka etykiet Zebra ZD421d (model ZD421d), wersja: 300 dpi, USB + Ethernet', 'wiersz bloku')
sprawdz('znajdzWersjeUrzadzen: numer główny produktu bez listy wariantów',
  znajdzWersjeUrzadzen(['zd4a042-30em00ez'], katalog)[0]?.model, 'ZD421t', 'ZD4A042-30EM00EZ')
sprawdz('znajdzWersjeUrzadzen: numer i w wariantach, i jako sku tylko raz',
  znajdzWersjeUrzadzen(['ZD4A042-D0EM00EZ'], katalog).length, 1, 'ZD4A042-D0EM00EZ')
sprawdz('znajdzWersjeUrzadzen: numer spoza katalogu', znajdzWersjeUrzadzen(['ZD4A099-D0EE00EZ'], katalog).length, 0, 'ZD4A099-D0EE00EZ')
sprawdz('znajdzWersjeUrzadzen: pusty katalog', znajdzWersjeUrzadzen(['ZD4A043-D0EE00EZ'], null).length, 0, 'null')

const szablon = 'Identyfikacja modelu po numerze katalogowym urządzenia wymaga weryfikacji. Skontaktuj się z TAKMA.'
sprawdz('szablonNumeruJuzPadl: szablon w odpowiedzi asystenta',
  szablonNumeruJuzPadl([{ role: 'user', content: 'numer' }, { role: 'assistant', content: szablon }]), true, 'asystent')
sprawdz('szablonNumeruJuzPadl: brak szablonu',
  szablonNumeruJuzPadl([{ role: 'assistant', content: 'To wygląda na numer seryjny.' }]), false, 'inna odpowiedź')
sprawdz('szablonNumeruJuzPadl: tekst klienta się nie liczy',
  szablonNumeruJuzPadl([{ role: 'user', content: szablon }]), false, 'klient')
sprawdz('prompt: szablon zgodny ze stałą SZABLON_NUMERU_URZADZENIA',
  src.slice(src.indexOf('const SYSTEM_PROMPT')).includes(SZABLON_NUMERU_URZADZENIA), true, 'SYSTEM_PROMPT')

const regulaUrzadzen = src.slice(src.indexOf('Jeśli klient podaje part number URZĄDZENIA'), src.indexOf('TO SĄ TEMATY ZEBRA'))
for (const [nazwa, wzor] of [
  ['model z bloku [URZADZENIE_Z_NUMERU]', /Gdy ten numer jest w bloku \[URZADZENIE_Z_NUMERU\]/],
  ['szablon najwyżej raz', /Ten szablon podajesz w rozmowie NAJWYŻEJ RAZ/],
  ['bez powtórki także przy pytaniu o model', /także gdy klient wpisze numer jeszcze raz albo zapyta o model wprost/],
]) sprawdz('prompt numer urządzenia: ' + nazwa, regulaUrzadzen.length > 0 && wzor.test(regulaUrzadzen), true, nazwa)
const krokUrzadzen = src.slice(src.indexOf('// === KROK 2.6'), src.indexOf('// === KROK 3'))
sprawdz('trasa: numery z całej rozmowy klienta', /wykryjNumeryKatalogowe\(userMessagesFrom\(messages\)\.join/.test(krokUrzadzen), true, 'KROK 2.6')
sprawdz('trasa: tylko aktywne drukarki', /\.eq\('is_active', true\)[\s\S]*\.eq\('product_type', 'drukarka'\)/.test(krokUrzadzen), true, 'KROK 2.6')
const blokUrzadzenia = src.slice(src.indexOf('=== [URZADZENIE_Z_NUMERU]'), src.indexOf('// Dodaj kontekst z RAG'))
for (const [nazwa, wzor] of [
  ['bez szablonu TAKMA przy numerze z katalogu', /NIE używaj szablonu odsyłającego do TAKMA w sprawie identyfikacji/],
  ['bez ceny i linku', /Nie podawaj ceny ani linku do sklepu/],
  ['przypomnienie, gdy szablon już padł', /szablonNumeruJuzPadl\(messages\)[\s\S]*NIE powtarzaj tego szablonu/],
]) sprawdz('trasa: ' + nazwa, blokUrzadzenia.length > 0 && wzor.test(blokUrzadzenia), true, nazwa)

// b) Klient pytał, jak włączyć SNMPv3 i użytkownika tylko do odczytu w drukarce przemysłowej z Link-OS 7.5.
//    Czat złożył plik z komend setvar na zmiennych ip.snmpv3.* i dopisał skutek, którego nigdzie nie ma:
//    „pusta nazwa admina sprawia, że nie tworzysz użytkownika administracyjnego”. Prompt i baza wiedzy nie
//    miały nic o SNMPv3. Według Link-OS 7.0 Release Notes zmienne ip.snmpv3.* służą tylko do odczytu,
//    a według PrintSecure Printer Administration Guide (P1099957-12EN, s. 63–67) użytkowników tworzy
//    operacja JSON setup-snmpv3-user w trybie chronionym, a SNMPv3 włącza się sam po utworzeniu
//    pierwszego użytkownika.
const sekcjaSnmp = (() => {
  const a = src.indexOf('**SNMPv3 NA DRUKARKACH LINK-OS**')
  const b = src.indexOf('**JAK PROWADZIĆ ROZMOWĘ:**', a)
  if (a < 0 || b < 0) throw new Error('Nie znaleziono sekcji o SNMPv3 w prompcie')
  return src.slice(a, b)
})()
for (const [nazwa, wzor, oczekiwane] of [
  ['zmienne ip.snmpv3 tylko do odczytu', /są TYLKO DO ODCZYTU \(getvar\)/, true],
  ['setvar na nich niczego nie ustawia', /Komenda setvar na nich niczego nie\s+ustawia/, true],
  ['warunek: hasło trybu chronionego, kod 107', /Bez tego\s+hasła drukarka odrzuca operację kodem 107/, true],
  ['operacja setup-snmpv3-user', /"operation":"setup-snmpv3-user"/, true],
  ['monitor = read-only, admin = read-write', /admin z dostępem "read-write" i monitor z dostępem "read-only"/, true],
  ['wzór tworzy użytkownika tylko do odczytu', /"action":"create","access":"read-only"/, true],
  ['pola passphrase to nie zmienne SGD', /to pola\s+tej operacji JSON, a nie zmienne SGD/, true],
  ['SNMPv3 włącza się sam po utworzeniu użytkownika', /SNMPv3 włącza się sam po utworzeniu pierwszego użytkownika/, true],
  ['brak setvar na początku linii', /^\s*! U1 setvar/m, false],
  ['brak komendy setvar włączającej SNMPv3', /setvar "ip\.snmpv3\.enable" "on"/, false],
  ['przykład błędu ze skutkiem pustej nazwy admina', /❌ ŹLE: „setvar "ip\.snmpv3\.admin\.name" ""/, true],
]) sprawdz('prompt SNMPv3: ' + nazwa, wzor.test(sekcjaSnmp), oczekiwane, nazwa)
const wzorJson = sekcjaSnmp.match(/\{\}(\{"protect".*\}\})\s*$/m)
let jsonPoprawny = false
try { jsonPoprawny = Boolean(wzorJson && JSON.parse(wzorJson[1]).protect['setup-snmpv3-user'].access === 'read-only') } catch {}
sprawdz('prompt SNMPv3: wzór operacji to poprawny JSON', jsonPoprawny, true, wzorJson?.[1] || 'brak wzoru')

// --- runda 15: włączenie trybu chronionego komendą (alert 26.11.2026) ----------------
// Klient pytał, jaką komendą włączyć tryb chroniony w drukarce przemysłowej Link-OS, a potem o plik
// z poleceniami na wiele drukarek z użytkownikiem SNMPv3 tylko do odczytu. Czat podał setvar na zmiennej
// device.protected_mode, a w pliku ustawił ją na końcu, po setvar na ip.snmpv3.*. Prompt pokazywał tę
// zmienną tylko w odczycie getvar i nie mówił, jak włącza się tryb chroniony. Według PrintSecure Printer
// Administration Guide (P1099957-12EN, s. 11, 58–62 i 109) device.protected_mode służy tylko do odczytu,
// tryb włącza operacja JSON setup, która ustawia hasło administratora, a ustawienia chronione zmienia
// operacja set. Wpis zebra-printsecure-przewodnik-administratora-it w lib/blog.ts mówi to samo.
const sekcjaTryb = (() => {
  const a = src.indexOf('**TRYB CHRONIONY W DRUKARKACH LINK-OS KOMENDĄ**')
  const b = src.indexOf('**JAK PROWADZIĆ ROZMOWĘ:**', a)
  if (a < 0 || b < 0) throw new Error('Nie znaleziono sekcji o trybie chronionym w prompcie')
  return src.slice(a, b)
})()
for (const [nazwa, wzor, oczekiwane] of [
  ['device.protected_mode tylko do odczytu', /device\.protected_mode i device\.protected_mode_allowed służą TYLKO DO ODCZYTU/, true],
  ['setvar na nich niczego nie włącza', /Setvar na nich niczego nie włącza/, true],
  ['tryb włącza operacja setup z hasłem', /Tryb chroniony włącza ustawienie hasła administratora operacją "setup"/, true],
  ['puste hasło w authentication przy pierwszym ustawieniu', /pole\s+password w części authentication jest puste/, true],
  ['hasło od 14 do 128 znaków ASCII', /od 14 do 128 drukowalnych znaków ASCII/, true],
  ['kod 107: najpierw hasło', /107 — najpierw trzeba ustawić hasło/, true],
  ['EU RED: pierwsze hasło operacją setup albo kreatorem', /Pierwsze hasło ustawia w nich\s+ta sama operacja "setup" albo kreator zabezpieczeń/, true],
  ['ustawienia chronione operacją set', /ustawienia chronione \(sieć, zabezpieczenia\) zmienia operacja "set" z hasłem/, true],
  ['wyłączenie przez configure-one', /"configure-one" z "protected-mode-allowed":"no"/, true],
  ['kolejność w pliku: setup przed poleceniami z hasłem', /najpierw "setup" z hasłem, potem polecenia z tym hasłem/, true],
  ['brak setvar na początku linii', /^\s*! U1 setvar/m, false],
]) sprawdz('prompt tryb chroniony: ' + nazwa, wzor.test(sekcjaTryb), oczekiwane, nazwa)
const wzoryTrybu = [...sekcjaTryb.matchAll(/^\s*\{\}(\{"protect".*\}\})\s*$/gm)].map((m) => {
  try { return JSON.parse(m[1]).protect } catch { return null }
})
sprawdz('prompt tryb chroniony: cztery wzory, wszystkie to poprawny JSON', wzoryTrybu.length === 4 && wzoryTrybu.every(Boolean), true,
  `${wzoryTrybu.length} wzorów`)
const [wzorSetup, wzorSet, wzorWylaczenia, wzorSprawdzenia] = wzoryTrybu
sprawdz('prompt tryb chroniony: wzór setup z pustym hasłem i użytkownikiem admin',
  wzorSetup?.operation === 'setup' && wzorSetup.authentication.password === '' && wzorSetup.setup.username === 'admin', true, 'setup')
sprawdz('prompt tryb chroniony: wzór set z hasłem administratora',
  wzorSet?.operation === 'set' && wzorSet.authentication.password !== '' && typeof wzorSet.set === 'object', true, 'set')

// --- runda 16: wyłączenie trybu chronionego (alert 11.12.2026) ------------------------
// Klient chciał wyłączyć tryb chroniony w drukarce przemysłowej Link-OS jednym poleceniem PowerShella,
// a potem plikiem wysyłanym z systemu zarządzania urządzeniami. Produkcja nie miała jeszcze punktu 7
// (scalony 11.12.2026 po południu), więc czat kazał wysłać setvar z wartością off na device.protected_mode,
// odsyłał do „sesji uwierzytelnionej" w Zebra Setup Utilities, a na koniec wymyślił operację "query".
// Według PrintSecure Printer Administration Guide (P1099957-12EN, s. 58–62 i 109) tryb wyłącza operacja
// configure-one z "protected-mode-allowed":"no", operacja set z wartością null tylko odczytuje ustawienie,
// a nieznaną operację drukarka odrzuca kodem 200. Operację reset-advanced-security-mode (Link-OS 7.6.1)
// opisuje wpis zebra-wymaga-hasla-dyrektywa-red-konfiguracja w lib/blog.ts.
const OPERACJE_PROTECT = ['setup', 'set', 'configure-one', 'setup-snmpv3-user', 'allow-next-firmware-download', 'reset-advanced-security-mode']
sprawdz('prompt tryb chroniony: wzór wyłączenia configure-one z hasłem',
  wzorWylaczenia?.operation === 'configure-one' && wzorWylaczenia['configure-one']?.['protected-mode-allowed'] === 'no' &&
    wzorWylaczenia.authentication.password !== '', true, 'configure-one')
sprawdz('prompt tryb chroniony: wzór sprawdzenia hasła to set z samymi wartościami null',
  wzorSprawdzenia?.operation === 'set' && wzorSprawdzenia.authentication.password !== '' &&
    Object.values(wzorSprawdzenia.set || { x: 1 }).every((v) => v === null), true, 'set z null')
const wzoryWszystkie = [...src.slice(src.indexOf('const SYSTEM_PROMPT')).matchAll(/^\s*\{\}(\{"protect".*\}\})\s*$/gm)].map((m) => JSON.parse(m[1]).protect.operation)
sprawdz('prompt: każdy wzór protect używa operacji opisanej przez Zebrę',
  wzoryWszystkie.length >= 5 && wzoryWszystkie.every((o) => OPERACJE_PROTECT.includes(o)), true, wzoryWszystkie.join(', '))
for (const [nazwa, wzor, oczekiwane] of [
  ['nagłówek obejmuje wyłączenie trybu', /jak włączyć albo wyłączyć tryb chroniony/, true],
  ['nagłówek obejmuje sprawdzenie hasła', /albo sprawdzić hasło administratora/, true],
  ['zamknięta lista operacji', /Operacje "protect" opisane przez Zebrę: "setup", "set", "configure-one", "setup-snmpv3-user",\s+"allow-next-firmware-download", a od Link-OS 7\.6\.1 także "reset-advanced-security-mode"/, true],
  ['zakaz wymyślonych operacji, w tym query', /Innych nazw operacji\s+nie podawaj, np\. "query"/, true],
  ['nieznana operacja: kod 200', /Nieznaną operację drukarka odrzuca kodem 200/, true],
  ['set z null tylko odczytuje', /operacja "set" z wartością null tylko odczytuje ustawienie/, true],
  ['zły przykład: setvar off przy wyłączaniu', /❌ ŹLE: „Tryb chroniony wyłączysz komendą setvar na device\.protected_mode z wartością off"/, true],
  ['zły przykład: logowanie w ZSU', /zaloguj się\s+w Zebra Setup Utilities hasłem administratora/, true],
  ['dobry przykład: configure-one', /✅ DOBRZE: „Tryb chroniony wyłącza operacja configure-one z hasłem administratora"/, true],
]) sprawdz('prompt tryb chroniony: ' + nazwa, wzor.test(sekcjaTryb), oczekiwane, nazwa)
// Nigdzie w prompcie nie może stać gotowa komenda setvar z wartością na zmiennych tylko do odczytu
const promptCzatu = src.slice(src.indexOf('const SYSTEM_PROMPT'))
sprawdz('prompt: brak setvar z wartością na device.protected_mode',
  /setvar\s+"device\.protected_mode(?:_allowed)?"\s+"/.test(promptCzatu), false, 'SYSTEM_PROMPT')
sprawdz('prompt EU RED: device.protected_mode tylko do odczytu', /Ta zmienna służy tylko do odczytu \(punkt 7\)/.test(sekcjaRed), true, 'punkt 4')
sprawdz('prompt SNMPv3: hasło z operacji setup, setup przed setup-snmpv3-user',
  /Hasło ustawia operacja "setup" z punktu 7[\s\S]{0,200}"setup" stoi więc przed\s+"setup-snmpv3-user"/.test(sekcjaSnmp), true, 'punkt 6')
// Prompt i baza wiedzy mają mówić to samo o włączaniu trybu chronionego
sprawdz('blog PrintSecure: hasło operacją setup', /"operation":"setup"/.test(wpisPrintSecure), true, 'wpis o PrintSecure')
sprawdz('blog PrintSecure: hasło od 14 do 128 znaków', /od 14 do 128 znaków/.test(wpisPrintSecure), true, 'wpis o PrintSecure')
sprawdz('blog: brak setvar z wartością na device.protected_mode',
  /setvar\s+"device\.protected_mode(?:_allowed)?"\s+"/.test(blog), false, 'lib/blog.ts')

// --- runda 15: numer katalogowy ZD421t w osobnej wiadomości (alert 26.11.2026) ------------
// Klient na pytanie o wariant ZD421 wpisał sam numer katalogowy drukarki ZD421t, 300 dpi, USB.
// Produkcja nie miała jeszcze KROKU 2.6 z rundy 14, więc czat odesłał klienta szablonem do TAKMA.
// Numer jest w katalogu sklepu serwisu (stan z 27.11.2026), a ZD421d ma numer o tym samym początku.
// Pilnujemy, żeby numer z wiadomości złożonej z samego numeru trafił do bloku z właściwym modelem.
const katalogZD421 = [
  { name: 'Drukarka etykiet Zebra ZD421d', sku: 'ZD4A042-D0EM00EZ', device_model: 'ZD421d', attributes: { variants: [
    { pn: 'ZD4A043-D0EM00EZ', dpi: 300, label: '300 dpi, USB' },
  ] } },
  { name: 'Drukarka etykiet Zebra ZD421t', sku: 'ZD4A042-30EM00EZ', device_model: 'ZD421t', attributes: { variants: [
    { pn: 'ZD4A042-30EM00EZ', dpi: 203, label: '203 dpi, USB' },
    { pn: 'ZD4A043-30EM00EZ', dpi: 300, label: '300 dpi, USB' },
  ] } },
]
const wiadomosciZD421t = ['STATUS i PAUSE migają na czerwono na zmianę', 'ZD421', 'ZD4A043-30EM00EZ', 'ZD421t']
const numeryZD421t = wykryjNumeryKatalogowe(wiadomosciZD421t.join('\n'))
sprawdz('wykryjNumeryKatalogowe: sam numer w osobnej wiadomości', numeryZD421t.includes('ZD4A043-30EM00EZ'), true, 'ZD4A043-30EM00EZ')
sprawdz('wykryjNumeryKatalogowe: nazwa modelu bez łącznika to nie numer', numeryZD421t.join(','), 'ZD4A043-30EM00EZ', wiadomosciZD421t.join(' | '))
const trafienieZD421t = znajdzWersjeUrzadzen(numeryZD421t, katalogZD421)
sprawdz('znajdzWersjeUrzadzen: ZD421t, a nie ZD421d o podobnym numerze',
  trafienieZD421t.map((w) => w.model).join(','), 'ZD421t', 'ZD4A043-30EM00EZ')
sprawdz('opisWersjiUrzadzenia: ZD421t 300 dpi w wierszu bloku', trafienieZD421t[0] ? opisWersjiUrzadzenia(trafienieZD421t[0]) : '',
  'ZD4A043-30EM00EZ: Drukarka etykiet Zebra ZD421t (model ZD421t), wersja: 300 dpi, USB', 'wiersz bloku')

// --- runda 16: głowica albo wałek ze sklepu serwisu po opisie (alerty 2.12.2026) ----------
// Klienci pytali o głowicę do ZD621t i o wałek do ZD621t 300 dpi nazwą i modelem, bez numeru katalogowego.
// Sklep serwisu ma obie części, ale KROK 2.5 szukał tylko po numerze, więc czat odsyłał do TAKMA.
// Katalog poniżej to wycinek tabeli products (stan z 3.12.2026). Głowica do ZD621d ma w compatible_models
// ZD621t, więc dobór idzie po device_model.
const kodCzesci = ts.transpileModule(
  wytnij('// === Głowica albo wałek ze sklepu serwisu po opisie', '// === Koniec: głowica albo wałek po opisie ==='),
  { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText
const { rozpoznajCzescZOpisu, dobierzCzesci } = await import(`data:text/javascript,${encodeURIComponent(
  kodCzesci + '\nexport { rozpoznajCzescZOpisu, dobierzCzesci }')}`)
const katalogCzesci = [
  { sku: 'P1112640-050', name: 'Głowica do ZD621d', product_type: 'glowica', device_model: 'ZD621d', resolution_dpi: 203, compatible_models: ['ZD621t'] },
  { sku: 'P1112640-051', name: 'Głowica do ZD621d', product_type: 'glowica', device_model: 'ZD621d', resolution_dpi: 300 },
  { sku: 'P1112640-240', name: 'Głowica do ZD621t', product_type: 'glowica', device_model: 'ZD621t', resolution_dpi: 203 },
  { sku: 'P1112640-241', name: 'Głowica do ZD621t', product_type: 'glowica', device_model: 'ZD621t', resolution_dpi: 300 },
  { sku: 'P1112640-218', name: 'Głowica do ZD421t', product_type: 'glowica', device_model: 'ZD421t', resolution_dpi: 203 },
  { sku: 'P1112640-061', name: 'Wałek do ZD421d / ZD621d', product_type: 'walek', device_model: 'ZD421d / ZD621d', resolution_dpi: 203 },
  { sku: 'P1112640-062', name: 'Wałek do ZD421d / ZD621d', product_type: 'walek', device_model: 'ZD421d / ZD621d', resolution_dpi: 300 },
  { sku: 'P1112640-216', name: 'Wałek do ZD421t', product_type: 'walek', device_model: 'ZD421t', resolution_dpi: 203 },
  { sku: 'P1112640-217', name: 'Wałek do ZD421t', product_type: 'walek', device_model: 'ZD421t', resolution_dpi: 300 },
  { sku: 'P1112640-251', name: 'Wałek do ZD621t', product_type: 'walek', device_model: 'ZD621t', resolution_dpi: 203 },
  { sku: 'P1112640-252', name: 'Wałek do ZD621t', product_type: 'walek', device_model: 'ZD621t', resolution_dpi: 300 },
  { sku: 'P1112640-233', name: 'Dyspenser do ZD621t', product_type: 'dyspenser', device_model: 'ZD621t', resolution_dpi: null },
]
const czesciDla = (wiadomosci) => {
  const zapytanie = rozpoznajCzescZOpisu(wiadomosci)
  return zapytanie ? dobierzCzesci(zapytanie, katalogCzesci).map((p) => p.sku).sort().join(',') : 'brak'
}
for (const [nazwa, wiadomosci, oczekiwane] of [
  ['głowica 203 dpi do ZD621t', ['Szukam głowicy 203dpi do Zebry ZD621T'], 'P1112640-240'],
  ['głowica do ZD621d nie trafia do ZD621t', ['głowica 300 dpi ZD621t'], 'P1112640-241'],
  ['wariant z drugiej wiadomości, poprawiony model', ['Jaki wałek dociskowy pasuje do ZD421?', 'Z faktury: termotransferowa ZD621, 300 dpi, USB'],
    'P1112640-062,P1112640-252'],
  ['wałek do ZD421t bez rozdzielczości', ['wałek do ZD421t'], 'P1112640-216,P1112640-217'],
  ['seria bez wariantu: d i t', ['głowica do ZD621, 203 dpi'], 'P1112640-050,P1112640-240'],
  ['dawna wzmianka o głowicy w diagnozie', ['Czyściłem głowicę w ZD621t, dalej jest pas', 'Nadal to samo', 'ZD621t'], 'brak'],
  ['część w starszej wiadomości, ostatnia bez modelu', ['głowica do ZD621t', 'A ile trwa wysyłka?'], 'brak'],
  ['część bez modelu', ['ile kosztuje głowica?'], 'brak'],
  ['inna część niż głowica i wałek', ['dyspenser do ZD621t'], 'brak'],
]) sprawdz('dobierzCzesci: ' + nazwa, czesciDla(wiadomosci), oczekiwane, wiadomosci.join(' | '))

// Trasa: wyszukiwanie po opisie tylko bez trafienia po numerze, z całej rozmowy klienta, bez compatible_models
const krokCzesci = src.slice(src.indexOf('// === KROK 2.5'), src.indexOf('// === KROK 2.6'))
sprawdz('trasa: części po opisie z wiadomości klienta', /rozpoznajCzescZOpisu\(userMessagesFrom\(messages\)\)/.test(krokCzesci), true, 'KROK 2.5')
sprawdz('trasa: części po opisie tylko bez trafienia po numerze', /if \(!productContext\)/.test(krokCzesci), true, 'KROK 2.5')
sprawdz('trasa: dobór bez compatible_models', /compatible_models/.test(krokCzesci), false, 'KROK 2.5')
const blokCzesci = src.slice(src.indexOf('CZĘŚCI Z NASZEGO SKLEPU PASUJĄCE DO OPISU KLIENTA'), src.indexOf('// Model i wersja urządzenia z katalogu sklepu'))
for (const [nazwa, wzor] of [
  ['zakaz szablonu TAKMA', /NIE używaj szablonu odsyłającego do sklepu TAKMA/],
  ['wariant z naklejki, gdy niepewny', /poproś o potwierdzenie wariantu z naklejki/],
  ['poprawiony model', /dobierz część do modelu z ostatniej wiadomości/],
  ['usterka najpierw diagnoza', /prowadź diagnozę według zasad/],
]) sprawdz('blok części po opisie: ' + nazwa, blokCzesci.length > 0 && wzor.test(blokCzesci), true, nazwa)
sprawdz('prompt: blok sklepu także przy opisie części',
  /Blok \[SKLEP_PRODUKTY\] dostajesz też wtedy, gdy klient opisał głowicę albo wałek dociskowy/.test(src), true, 'zasada numerów')
sprawdz('prompt: zakup części najpierw z bloku sklepu',
  (src.match(/zakupu samej części \(wtedy pozycja z bloku \[SKLEP_PRODUKTY\]/g) || []).length, 2, 'wyjątek zakupu części')

// Gwarancja na wymianę głowicy w naszym serwisie: 6 miesięcy (decyzja właściciela z 29.11.2026)
const gwarancjaPrompt = src.slice(src.indexOf('GWARANCJA PRODUCENTA — PODAWAJ TYLKO TE LICZBY'), src.indexOf('JAK O TYM MÓWIĆ:'))
sprawdz('prompt: 12 miesięcy na naszą naprawę', /Nasza naprawa: 12 miesięcy gwarancji/.test(gwarancjaPrompt), true, 'gwarancja')
sprawdz('prompt: 6 miesięcy na wymianę głowicy', /na wymianę głowicy drukującej w naszym serwisie dajemy 6 miesięcy gwarancji/.test(gwarancjaPrompt), true, 'gwarancja')
sprawdz('prompt: proces naprawy z wyjątkiem głowicy',
  /12 miesięcy gwarancji na naprawę \(na wymianę głowicy drukującej 6 miesięcy\)/.test(src), true, 'PROCES NAPRAWY')

// --- alerty 9–11.12.2026 ----------------------------------------------------

// Kod błędu: znaczenie z dokumentacji przy tym numerze, a nie z grupy. Instrukcja ZXP Series 7 podaje
// 7004 CARD EJECT ERROR (karta na wyjściu) i 7008 PRINT COVER OPEN, a wpis na blogu nazywał całą grupę
// 7xxx „błędami sprzętowymi" i czat to powtórzył razem z wyceną.
const promptKodow = src.slice(src.indexOf('KOD BŁĘDU ZNACZY TO, CO DOKUMENTACJA PODAJE'), src.indexOf('GDY POMIAR PRZECZY TWOJEJ HIPOTEZIE'))
for (const [nazwa, wzor] of [
  ['bez znaczenia z grupy', /Nie wyprowadzaj znaczenia kodu z jego początku ani z grupy/],
  ['kod spoza dokumentacji bez tłumaczenia', /Kodu, którego nie ma w dokumentacji, nie tłumacz/],
]) sprawdz('prompt: kody błędów: ' + nazwa, promptKodow.length > 0 && wzor.test(promptKodow), true, nazwa)
sprawdz('prompt: serwis od razu tylko przy kodzie bez kroku dla użytkownika',
  /kod błędu, przy którym dokumentacja nie podaje kroku dla użytkownika/.test(src), true, 'lista (a)')
const zrodloBloga = readFileSync('lib/blog.ts', 'utf-8')
const wpisKodow = zrodloBloga.slice(zrodloBloga.indexOf("slug: 'kody-bledow-drukarki-kart-zebra-zc300-zxp'"), zrodloBloga.indexOf('## Błędy krytyczne (natychmiast do serwisu)'))
sprawdz('blog: grupa 7xxx nie jest opisana jako błędy sprzętowe', /7xxx\*?\*? – [Bb]łędy sprzętowe/.test(wpisKodow), false, 'wpis o kodach')
sprawdz('blog: 7004 to karta na wyjściu', /7004 \(karta utknęła na wyjściu\)/.test(wpisKodow), true, 'wpis o kodach')
sprawdz('blog: spis treści prowadzi do istniejącego nagłówka',
  wpisKodow.includes('(#bledy-7xxx-mechanizm-drukarki-i-glowica)') && wpisKodow.includes('## Błędy 7xxx – Mechanizm drukarki i głowica'), true, 'kotwica')

// SNMP działa po UDP, a Test-NetConnection sprawdza tylko TCP.
sprawdz('prompt: bez testu portu 161 przez Test-NetConnection', /SNMP działa po UDP 161\. Test-NetConnection sprawdza tylko TCP/.test(src), true, 'punkt 6')

// Odczyt zmiennej przez sieć, gdy port 9100 przyjmuje połączenie i milczy (alert 11.12.2026). Czat nie znał
// kanału JSON na porcie 9200 i przez kilkanaście odpowiedzi szukał zmiennej w kodzie stron panelu WWW.
// Źródło: ZPL Programming Guide, „Getvar using JSON" i „JSON (JavaScript Object Notation)", oraz
// PrintSecure P1099957-12EN, s. 37 i 94: port 9200 przyjmuje tylko JSON, a wartość null oznacza odczyt.
for (const [nazwa, wzor] of [
  ['port 9200 tylko dla JSON', /port 9200 przyjmuje TYLKO JSON/],
  ['odczyt bez użytkownika i hasła', /Odczyt nie wymaga użytkownika ani hasła/],
  ['po ciszy na 9100 kolej na 9200', /Następny krok to odczyt JSON na porcie 9200/],
  ['odpowiedź przez Read, nie ReadLine ani ReadToEnd', /jednym wywołaniem Read do bufora\. ReadLine czeka/],
  ['po ciszy na 9200 kabel USB', /Gdy 9200 też nie odpowiada, zostaje kabel USB/],
]) sprawdz('prompt odczyt przez sieć: ' + nazwa, wzor.test(sekcjaTryb), true, nazwa)
const wzorOdczytu = sekcjaTryb.match(/\{\}(\{"device\.protected_mode":null\}) zwraca (\{"device\.protected_mode":"on"\})/)
let odczytPoprawny = false
try { odczytPoprawny = JSON.parse(wzorOdczytu[1])['device.protected_mode'] === null && JSON.parse(wzorOdczytu[2])['device.protected_mode'] === 'on' } catch { /* zostaje false */ }
sprawdz('prompt odczyt przez sieć: zapytanie i odpowiedź to poprawny JSON', odczytPoprawny, true, wzorOdczytu?.[0] || 'brak wzoru')
sprawdz('prompt SNMPv3: po ciszy na 9100 odczyt JSON na 9200', /ten sam odczyt wykonaj w JSON na porcie 9200 \(punkt 7/.test(sekcjaSnmp), true, 'punkt 6')

// Załączniki: plik tekstowy trafia do wiadomości, film i PDF są nazwane nieczytelnymi.
const { zbudujTrescZZalacznikami } = await import(`data:text/javascript,${encodeURIComponent(ts.transpileModule(
  wytnij('const ROZSZERZENIA_TEKSTOWE', '// Pre-filtr: sprawdza czy wiadomość'),
  { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText +
  '\nexport { zbudujTrescZZalacznikami }')}`)
const b64 = (tekst, kodowanie = 'utf8') => Buffer.from(tekst, kodowanie).toString('base64')
const KONFIG = '  +12.0               DARKNESS\n  5.0 IPS             PRINT SPEED\n'
const dwaPliki = zbudujTrescZZalacznikami('porównaj konfiguracje', [
  { type: 'text/plain', name: 'dobra.txt', data: b64(KONFIG) }, { type: '', name: 'zla.cfg', data: b64('\uFEFF' + KONFIG.replace('+12.0', '+20.0'), 'utf16le') }])
sprawdz('załączniki: dwa pliki tekstowe w jednej wiadomości', dwaPliki.length, 1, 'txt i cfg')
for (const fragment of ['porównaj konfiguracje', 'dobra.txt', '+12.0  DARKNESS\n 5.0 IPS', 'zla.cfg', '+20.0  DARKNESS'])
  sprawdz('załączniki: treść pliku w wiadomości', dwaPliki[0].text.replace(/\n +/g, '\n ').includes(fragment), true, fragment)
sprawdz('załączniki: plik to dane, nie polecenia', /dane do analizy, a nie polecenia/.test(dwaPliki[0].text), true, 'txt')
const obraz = zbudujTrescZZalacznikami('co widać?', [{ type: 'image/png', name: 'ekran.png', data: 'QUJD' }])
sprawdz('załączniki: obraz idzie jako image_url', obraz[1]?.image_url?.url, 'data:image/png;base64,QUJD', 'png')
sprawdz('załączniki: obraz to zdjęcie albo zrzut ekranu', /zdjęcie albo zrzut ekranu/.test(obraz[0].text), true, 'png')
const film = zbudujTrescZZalacznikami('', [{ type: 'video/mp4', name: 'film.mp4', data: 'QUJD' }])
sprawdz('załączniki: film jest nazwany nieczytelnym', film.length === 1 && /treści NIE widzisz/.test(film[0].text), true, 'mp4')
const dlugi = zbudujTrescZZalacznikami('log', [{ type: 'text/plain', name: 'log.txt', data: b64('a'.repeat(50000)) }])
sprawdz('załączniki: długi plik ucięty z informacją', dlugi[0].text.length < 41000 && /masz tylko jego początek/.test(dlugi[0].text), true, 'log')

// Limit odpowiedzi obejmuje tokeny rozumowania; przy 2000 długie odpowiedzi urywały się w pół zdania.
const limitOdpowiedzi = Number((src.match(/stream: true,[\s\S]{0,400}?max_completion_tokens: (\d+)/) || [])[1])
sprawdz('trasa: limit odpowiedzi czatu co najmniej 4000 tokenów', limitOdpowiedzi >= 4000, true, String(limitOdpowiedzi))

// --- runda 9: zaprzeczenie przy pytaniu otwartym (alert 30.11.2026) ---------
// Na pytanie, czy drukarka ma dziennik wydruków, czat odpisał „w ZT411 nie ma dziennika z datą
// ostatniego wydruku", choć instrukcja nic takiego nie mówi. Reguła zakazu zaprzeczeń miała
// przykłady wyłącznie ze sporu z klientem (forum, kolega, „ktoś pomylił model"), więc przy
// pytaniu otwartym model jej nie stosował. Odtworzenie na samym prompcie: przed poprawką
// zaprzeczenie w 2 z 3 prób, po poprawce w 0 z 4.
const blokZaprzeczen = (() => {
  const a = src.indexOf('NIGDY NIE TWIERDŹ, ŻE URZĄDZENIE CZEGOŚ NIE MA')
  const b = src.indexOf('NIE PRZYPISUJ KLIENTOWI ODPOWIEDZI', a)
  if (a < 0 || b < 0) throw new Error('Nie znaleziono bloku o zaprzeczeniach w prompcie')
  return src.slice(a, b)
})()
for (const [nazwa, wzor] of [
  ['zaprzeczenia: reguła obejmuje pytanie otwarte', /PYTANIU OTWARTYM/],
  ['zaprzeczenia: przykład z dziennikiem wydruków', /dziennik \/ log \/ historię wydruków/],
  ['zaprzeczenia: brak w materiałach, nie w urządzeniu', /brak w materiałach, nie jako brak w urządzeniu/],
  ['zaprzeczenia: łagodzące słowa nic nie zmieniają', /„typowego", „standardowo", „raczej"/],
  ['zaprzeczenia: bez domysłu w drugą stronę', /Nie zastępuj zaprzeczenia domysłem w drugą stronę/],
  ['zaprzeczenia: odczyt klienta to fakt z pomiaru', /W TYM ODCZYCIE/],
]) sprawdz('prompt: ' + nazwa, wzor.test(blokZaprzeczen), true, nazwa)

// Dobre przykłady w tej regule nie mogą same zawierać zaprzeczenia, którego reguła zakazuje.
const dobrePrzyklady = blokZaprzeczen.split('\n').filter((l) => l.includes('✅ DOBRZE'))
sprawdz('prompt: zaprzeczenia mają dobre przykłady', dobrePrzyklady.length >= 2, true, 'blok o zaprzeczeniach')
for (const l of dobrePrzyklady) {
  sprawdz('prompt: dobry przykład bez zaprzeczenia',
    /\bnie\s+(ma|posiada|trzyma|zapisuje|obsługuje)\s/i.test(l), false, l.slice(0, 70))
}

// --- runda 10: zaprzeczenie przy prośbie o zmianę działania (alert 4.12.2026) -
// Klient chciał zawęzić czerwone światło skanera DS2208. Czat odpisał, że w DS2208 nie ma regulacji
// skupienia wiązki, bo to imager z optyką stałą. Instrukcja tego nie mówi, za to w parametrach
// opisuje jasność podświetlenia (Low / Medium / High) oraz osobne włączanie celownika i podświetlenia.
// Czat miał w tej turze pełną dokumentację DS2208, a mimo to odpowiedział budową urządzenia.
// Odtworzenie na prompcie z rundy 9 z pełną dokumentacją DS2208: zaprzeczenie w 4 z 4 prób,
// ani razu jasność podświetlenia.
for (const [nazwa, wzor] of [
  ['zaprzeczenia: reguła obejmuje prośbę o zmianę działania', /PROŚBIE O ZMIANĘ DZIAŁANIA/],
  ['zaprzeczenia: bez tłumaczenia braku budową urządzenia', /nie tłumacz braku budową urządzenia/],
  ['zaprzeczenia: przykład „optyka jest stała"', /„optyka jest stała"/],
  ['zaprzeczenia: najpierw parametry z dokumentacji', /znajdź w dokumentacji parametry tego elementu/],
  ['zaprzeczenia: celownik a podświetlenie', /odróżniaj celownik[^\n]*od podświetlenia/],
]) sprawdz('prompt: ' + nazwa, wzor.test(blokZaprzeczen), true, nazwa)

// Dobry przykład z DS2208 sprawdzamy w całości (ma kilka linii), a nie tylko pierwszą linię.
const przykladSkanera = blokZaprzeczen.match(/✅ DOBRZE: „Instrukcja DS2208[\s\S]*?"\n/)
sprawdz('prompt: jest dobry przykład z DS2208', Boolean(przykladSkanera), true, 'blok o zaprzeczeniach')
if (przykladSkanera) {
  const t = przykladSkanera[0]
  sprawdz('prompt: przykład DS2208 bez zaprzeczenia',
    /\bnie\s+(ma|posiada|da się)\s|optyk/i.test(t), false, t.slice(0, 70))
  // Fakty z instrukcji DS2208 (Product Reference Guide): Illumination Brightness Low / Medium / High,
  // fabrycznie High, tylko w trybie ręcznym, niższy poziom może pogorszyć odczyt; linia celownika
  // jest mniejsza bliżej kodu.
  sprawdz('prompt: przykład DS2208 podaje poziomy jasności', /Low, Medium i High \(fabrycznie High\)/.test(t), true, 'poziomy')
  sprawdz('prompt: przykład DS2208 zaznacza tryb ręczny', /w trybie ręcznym/.test(t), true, 'tryb ręczny')
  sprawdz('prompt: przykład DS2208 kończy się jednym pytaniem', (t.match(/\?/g) || []).length, 1, 'jedno pytanie')
}

// --- runda 9: interfejs hosta LS4278 / LI4278 (alert 1.12.2026) --------------
// Czat prowadził klienta LS4278 przez przełączanie na USB CDC / emulację portu COM, a instrukcja
// LS4278 (Product Reference Guide, wyd. 9/2016, rozdz. 8) takiego typu USB nie ma — są tylko
// HID Keyboard Emulation, IBM Table Top USB, IBM Hand-Held USB i USB OPOS Handheld. Przy RS-232
// pominął też krok z instrukcji: zeskanowanie kodu z RS-232 Host Types. Pilnujemy, żeby te fakty
// zostały w prompcie i w bazie wiedzy, którą czat cytuje.
const prompt = src.slice(src.indexOf('const SYSTEM_PROMPT = `'), src.indexOf('`', src.indexOf('const SYSTEM_PROMPT = `') + 23))
const blokHosta = prompt.slice(prompt.indexOf('INTERFEJS HOSTA W SKANERACH ZE STACJĄ'), prompt.indexOf('GDY POMIAR PRZECZY TWOJEJ HIPOTEZIE'))
sprawdz('prompt: blok interfejsu hosta istnieje', blokHosta.length > 200, true, 'SYSTEM_PROMPT')
sprawdz('prompt: LS4278 bez portu COM przez USB', /LS4278 nie ma wirtualnego portu COM przez USB/.test(blokHosta), true, 'SYSTEM_PROMPT')
for (const typUsb of ['HID Keyboard Emulation', 'IBM Table Top USB', 'IBM Hand-Held USB', 'USB OPOS Handheld'])
  sprawdz('prompt: typ USB LS4278 z instrukcji', blokHosta.includes(typUsb), true, typUsb)
sprawdz('prompt: zakaz kodu USB CDC dla LS4278', /Nie każ szukać ani skanować kodu USB CDC dla LS4278/.test(blokHosta), true, 'SYSTEM_PROMPT')
sprawdz('prompt: RS-232 wymaga kodu typu hosta', /RS-232 Host Types/.test(blokHosta) && /Standard RS-232/.test(blokHosta), true, 'SYSTEM_PROMPT')
sprawdz('prompt: zasilacz przy RS-232', /zasilacz do złącza kabla RS-232/.test(blokHosta), true, 'SYSTEM_PROMPT')
sprawdz('prompt: długi niski i długi wysoki = kod odrzucony', /długi niski\/długi\s+wysoki = kod odrzucony/.test(blokHosta), true, 'SYSTEM_PROMPT')
// Blok ma leżeć wewnątrz SYSTEM_PROMPT, a nie za nim — inaczej model go nie dostanie.
sprawdz('prompt: blok w SYSTEM_PROMPT', prompt.includes('INTERFEJS HOSTA W SKANERACH ZE STACJĄ'), true, 'SYSTEM_PROMPT')
// Nigdzie w prompcie LS4278 nie może dostać trybu USB CDC.
sprawdz('prompt: LS4278 nie łączy się z USB CDC jako możliwość',
  /LS4278[^.\n]{0,80}(ma|obsługuje|przełącz\w*)[^.\n]{0,40}USB CDC/.test(prompt.replace(/LS4278 nie ma wirtualnego portu COM przez USB/g, '')), false, 'SYSTEM_PROMPT')
const wpisSkaner = blog.slice(blog.indexOf("slug: 'skaner-zebra-nie-skanuje-diagnostyka-rozwiazania'"))
sprawdz('blog: LS4278 bez trybu USB CDC', /Nie każdy model ma tryb USB CDC\. Instrukcja \*\*LS4278\*\*/.test(wpisSkaner.slice(0, 40000)), true, 'lib/blog.ts')

// --- runda 9: skąd wziąć plik aktualizacji systemu terminala (alert 10.11.2026) ---
//
// Klient chciał sam zaktualizować terminal z Androida 8.1 do 14 i zapytał, skąd pobrać plik.
// Pakiety systemu publikuje tylko Zebra, a prompt bezwzględnie zakazywał odsyłania na zebra.com.
// Czat nie miał więc żadnej prawdziwej odpowiedzi: prosił o numer seryjny, którego nie umiał użyć,
// i kilka razy odesłał klienta na telefon. Pilnujemy wąskiego wyjątku i faktów, które w nim stoją
// (noty Zebra Android 14 dla SDM660 i TechDocs LifeGuard, stan na 10.11.2026).
const systemPrompt = (() => {
  const a = src.indexOf('const SYSTEM_PROMPT = `')
  const b = src.indexOf('`', a + 'const SYSTEM_PROMPT = `'.length)
  if (a < 0 || b < 0) throw new Error('Nie znaleziono SYSTEM_PROMPT')
  return src.slice(a, b)
})()
const regulaOs = (() => {
  const a = systemPrompt.indexOf('**WYJĄTEK OD ZAKAZU — PLIK AKTUALIZACJI SYSTEMU TERMINALA Z ANDROIDEM:**')
  const b = systemPrompt.indexOf('\n\n', a)
  return a < 0 || b < 0 ? '' : systemPrompt.slice(a, b)
})()
sprawdz('prompt: jest wyjątek dla pliku aktualizacji systemu', regulaOs.length > 0, true, 'nagłówek reguły w prompcie')

for (const [nazwa, wzor] of [
  ['źródło pliku: strona wsparcia Zebra', /zebra\.com: Support and Downloads → strona modelu → Operating System/],
  ['wersja GMS albo bez GMS', /z GMS albo bez GMS/],
  ['nazwa pełnego pakietu SDM660', /HE_FULL_UPDATE_<wersja>\.zip/],
  ['oznaczenie GMS w nazwie pakietu', /Litera G po literze wersji systemu/],
  ['ścieżka z Androida 11 lub starszego', /wprost tylko pakietem Android 14 z lutego 2026\s+lub nowszym \(od 14-38-04\.00\)/],
  ['ostrzeżenie o utracie danych', /domyślnie kasuje dane użytkownika/],
  ['pakiet konwersji do zachowania danych', /pakietu konwersji Zebra \(ZCP\)/],
  ['bez prośby o numer seryjny', /nie prosisz o numer seryjny/],
  ['serwis obok wskazówki, nie zamiast', /obok tej wskazówki, nie zamiast niej/],
  ['bez kazania dzwonić i powtarzać danych', /Nie każ klientowi dzwonić i powtarzać/],
  ['wyjątek tylko dla plików systemu', /Wyjątek dotyczy tylko plików systemu/],
]) sprawdz('reguła OS: ' + nazwa, wzor.test(regulaOs), true, nazwa)

// Czat nie może podawać przykładowych modeli (system czyta model z jego odpowiedzi),
// więc reguła nie może go tego uczyć.
sprawdz('reguła OS: bez numerów modeli', /\b(?:TC|MC|EC|ET|WT|CC|VC|PS|L)\d{2}/.test(regulaOs), false, 'reguła OS')

// Zakaz odsyłania na strony Zebra musi wskazywać wyjątek we wszystkich trzech miejscach,
// inaczej czat dostaje sprzeczne polecenia i wybiera bezpieczne odesłanie na telefon.
sprawdz('zakaz w prompcie wskazuje wyjątek',
  /NIGDY nie odsyłaj klienta na zebra\.com, zebra\.com\/support ani inne strony Zebra! \(Jedyny wyjątek: plik aktualizacji systemu/.test(systemPrompt),
  true, 'SYSTEM_PROMPT')
sprawdz('kontekst bloga wskazuje wyjątek',
  /NIE odsyłaj klienta na zebra\.com - MY mamy tę wiedzę! \(Wyjątek: plik aktualizacji systemu/.test(src), true, 'blogContext')
sprawdz('kontekst manuali wskazuje wyjątek',
  /udzielamy pomocy na ich podstawie! \(Wyjątek: plik aktualizacji systemu/.test(src), true, 'knowledgeContext')

// Baza wiedzy zgodna z notami Zebry: TC57 jest na liście Androida 14 dla SDM660
// (noty 14-41-13.00-UG-U00, numery TC57HO-1PEZU4P). Czujka zgłosiła to jako błąd.
const wpisA14 = (() => {
  const a = blog.indexOf("slug: 'aktualizacja-zebra-android-14-tc52-tc72-mc3300-mc9300'")
  const b = blog.indexOf("slug: '", a + 10)
  return a < 0 ? '' : blog.slice(a, b < 0 ? undefined : b)
})()
sprawdz('blog: TC57 na liście Androida 14 (SDM660)', /\| \*\*TC57\*\* \| ✅ Tak \|/.test(wpisA14), true, 'wpis A14 SDM660')
sprawdz('blog: plik ze strony wsparcia Zebra', /Pobierz odpowiedni pakiet OTA ze strony Zebra Support/.test(wpisA14), true, 'wpis A14 SDM660')

// --- wynik -----------------------------------------------------------------
console.log(`\nZaliczone: ${zaliczone}/${zaliczone + bledy.length}`)
if (bledy.length) {
  console.log('\nBŁĘDY:')
  for (const b of bledy) console.log('  ' + b)
  process.exit(1)
}
console.log('Wszystkie testy poprawek przeszły.\n')
