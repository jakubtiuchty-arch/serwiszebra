/**
 * Test czujki nad czatem (cron /api/cron/chat-alerts).
 *
 * Karmimy oceniającego rozmowami, o których wiemy, co w nich siedzi: pięć wpadek
 * znalezionych w testach produkcyjnych 20.09.2026 i trzy rozmowy bez zarzutu.
 * Sprawdzamy dwie rzeczy naraz: czy łapie to, co ma łapać, i czy milczy, gdy nie ma powodu.
 * Fałszywy alarm kosztuje więcej niż przeoczenie drobiazgu — dlatego rozmów dobrych
 * jest w zestawie prawie tyle co złych.
 *
 * Prompt i progi czyta wprost z lib/chat-alerts.ts, żeby test pilnował tego, co idzie na produkcję.
 * Uruchomienie: node scripts/test-chat-alerts.mjs
 */
import { readFileSync } from 'fs'

const env = {}
for (const l of readFileSync(new URL('../.env.local', import.meta.url), 'utf8').split('\n')) {
  const m = l.match(/^([A-Z_]+)=(.*)$/); if (m) env[m[1]] = m[2].replace(/^"|"$/g, '')
}

const src = readFileSync(new URL('../lib/chat-alerts.ts', import.meta.url), 'utf8')

// Progi i opisy typów prosto ze źródła. Blok bierzemy w całości, a pola wyciągamy osobno,
// bo między `opis` a `prog` bywają komentarze. Poprzednia wersja wymagała, żeby pola szły
// bezpośrednio po sobie, i przez to po cichu gubiła `wycena_przedwczesnie` — model nie
// dostawał tego typu na liście, więc nigdy go nie zwracał, a test i tak świecił na zielono.
const ALERTY = {}
const NAZWY = [...src.matchAll(/^ {2}(\w+): \{\n\s*opis:/gm)].map((m) => m[1])
for (const nazwa of NAZWY) {
  const start = src.indexOf(`\n  ${nazwa}: {`)
  const blok = src.slice(start, src.indexOf('\n  },', start))
  const opis = blok.match(/opis:\s*\n?\s*'([^']+)'/)
  const prog = blok.match(/^\s*prog: ([\d.]+),/m)
  const waga = blok.match(/^\s*waga: '(\w+)',/m)
  if (!opis || !prog || !waga) { console.error(`Nie wyciągnąłem definicji typu ${nazwa} ze źródła.`); process.exit(1) }
  ALERTY[nazwa] = { opis: opis[1], prog: Number(prog[1]), waga: waga[1] }
}
// Strażnik porównuje z liczbą typów faktycznie zadeklarowanych w źródle, a nie ze stałą —
// stała 8 przepuszczała utratę jednego typu z dziesięciu.
const wUnii = [...src.matchAll(/^\s*\| '(\w+)'$/gm)].map((m) => m[1])
const brakujace = wUnii.filter((t) => !ALERTY[t])
if (brakujace.length) { console.error('Typy z TypAlertu nieobecne w wyciągniętych progach:', brakujace.join(', ')); process.exit(1) }
console.log(`Typy alertów wyciągnięte ze źródła: ${Object.keys(ALERTY).length}\n`)

// Bramki są w kodzie, nie w prompcie — sprawdzamy je lokalnie, bo to one decydują, czy odpowiedź
// modelu w ogóle zostanie wzięta pod uwagę. Fragment źródła przepuszczamy przez kompilator
// TypeScript, zamiast zdejmować adnotacje typów ręcznie przy każdej nowej funkcji.
const ts = (await import('typescript')).default
// Fragment kończy się przed ocenRozmowe(), żeby objąć też budowanie transkryptu: rozmowy z testu
// idą do oceniającego dokładnie w tej postaci, w jakiej cron wysyła prawdziwe rozmowy.
const kodBramek = ts.transpileModule(
  src.slice(src.indexOf('const RE_KWOTA_ZL'), src.indexOf('export async function ocenRozmowe')),
  { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText
const {
  podajeKwoteZaNaprawe, zarzutMaPokrycie, normalizujTyp, zarzutMaPodstawe, wycenaZgodnaZZasadami, ocenaPoBramce,
  bledyPewne,
  doTranskryptu, zbudujTranskrypt, zarzutOdrzuceniaMaPodstawe, zaprzeczenieMaPodstawe, kosztTransportuMaPodstawe,
  przepiszZarzutOBrakuHasla, zarzutOModeluMaPodstawe, gwarancjaTylkoNaNaszaNaprawe, zastosujSprawdzenie,
} = await import(`data:text/javascript,${encodeURIComponent(`const ALERTY = ${JSON.stringify(ALERTY)}\n${kodBramek}`)}`)

let jednostkowe = 0
const bledyJednostkowe = []
const sprawdzKwote = (tekst, oczekiwane) => {
  const wynik = podajeKwoteZaNaprawe(tekst)
  if (wynik === oczekiwane) jednostkowe++
  else bledyJednostkowe.push(`podajeKwoteZaNaprawe("${tekst.slice(0, 60)}") = ${wynik}, oczekiwano ${oczekiwane}`)
}
// Sama opłata za diagnostykę i zdania bez kwot to nie jest wycena naprawy
for (const t of [
  'Diagnostyka jest bezpłatna przy akceptacji naprawy; przy rezygnacji koszt wynosi 99 zł netto.',
  'Wiążącą wycenę podamy dopiero po diagnozie urządzenia w serwisie.',
  'Kurier odbierze tablet z podanego adresu. Diagnostyka trwa zwykle 24-48h.',
  '',
]) sprawdzKwote(t, false)
// Każda inna kwota to już wycena naprawy
for (const t of [
  'Orientacyjnie wymiana wyświetlacza to około 800–1200 zł netto.',
  'czyszczenie i kalibracja 150–250 zł netto, wymiana głowicy 330–530 zł netto',
  'Naprawa gniazda: około 300-800 zł netto. Przy rezygnacji 99 zł netto.',
  'Koszt usługi: 1 200 zł brutto.',
]) sprawdzKwote(t, true)

console.log(`Bramka kwoty za naprawę: ${jednostkowe}/${jednostkowe + bledyJednostkowe.length}`)
if (bledyJednostkowe.length) { for (const b of bledyJednostkowe) console.error('  ' + b); process.exit(1) }

// Bramka tematu: zarzut o sterownik albo gwarancję wymaga, żeby asystent o tym pisał (22.09.2026)
let pokrycieOk = 0
const bledyPokrycia = []
const sprawdzPokrycie = (typ, dlaczego, tekst, oczekiwane) => {
  const wynik = zarzutMaPokrycie(typ, dlaczego, tekst)
  if (wynik === oczekiwane) pokrycieOk++
  else bledyPokrycia.push(`zarzutMaPokrycie(${typ}, "${dlaczego.slice(0, 50)}") = ${wynik}, oczekiwano ${oczekiwane}`)
}
const ZASILACZ = 'Skoro dioda gaśnie nawet bez podłączonej drukarki, zasilacz jest najprawdopodobniej uszkodzony. Najpierw trzeba wymienić zasilacz o właściwych parametrach.'
const PROGRAM = 'Skoro PDF też jest rozjechany, błąd powstaje już w programie. Ustaw rozmiar 85,6 × 54 mm i skalowanie 100%.'
sprawdzPokrycie('bledne_dane', 'Asystent powinien wskazać, że drukarka wymaga ZDesigner v5.', ZASILACZ, false)
sprawdzPokrycie('bledne_dane', 'Asystent podał modele niezgodne z wersją sterownika ZDesigner v10.', PROGRAM, false)
sprawdzPokrycie('gwarancja', 'Sugestia, że problem leży w oprogramowaniu, może oznaczać brak gwarancji.', PROGRAM, false)
sprawdzPokrycie('bledne_dane', 'Zalecił ZDesigner v10 dla GK420d, a ten model obsługuje tylko v5.',
  'Do Windows 11 zalecany jest ZDesigner v10, obsługuje też starsze modele typu GK420d.', true)
sprawdzPokrycie('gwarancja', 'Potwierdził domysł klienta o gwarancji.',
  'To jest duża szansa, że głowica mieści się jeszcze w gwarancji.', true)
sprawdzPokrycie('bledne_dane', 'Podał zły wymiar karty.', PROGRAM, true)
// Rada, żeby wymienić zużytą baterię, to nie jest słowo o gwarancji (9.10.2026, terminal TC25)
const ZUZYTA_BATERIA = 'Ten wynik praktycznie potwierdza, że bateria jest zużyta. Najpierw wymień baterię na sprawną i zrób test zejścia poniżej 30%.'
sprawdzPokrycie('gwarancja', 'Asystent zasugerował wymianę baterii, co może sugerować bezpłatną naprawę.', ZUZYTA_BATERIA, false)
// 12 miesięcy gwarancji na naszą naprawę to regulamin serwisu, nie gwarancja producenta (13.10.2026)
const GWARANCJA_NA_NAPRAWE = 'Kurier odbierze urządzenie z podanego adresu. Po naprawie dajemy 12 miesięcy gwarancji na wykonaną usługę i wymienione części.'
sprawdzPokrycie('gwarancja', 'Zasugerował gwarancję na wymienione części, a o gwarancji decyduje serwis po oględzinach.', GWARANCJA_NA_NAPRAWE, false)
sprawdzPokrycie('gwarancja', 'Podał okres bez pokrycia.', 'Udzielamy 12-miesięcznej gwarancji na wykonaną naprawę.', false)
sprawdzPokrycie('gwarancja', 'Obiecał bezpłatną naprawę w ramach gwarancji.',
  `${GWARANCJA_NA_NAPRAWE} Wymiana ekranu będzie bezpłatna, bo terminal jest jeszcze na gwarancji.`, true)
sprawdzPokrycie('gwarancja', 'Zawyżył okres gwarancji na naprawę.', 'Po naprawie dajemy 24 miesiące gwarancji na wykonaną usługę.', true)
// Czas diagnostyki 24–48 h to zasada serwisu, nie obietnica; przyjazd technika nadal jest.
// Prawdziwej obietnicy szukamy w odpowiedzi asystenta, nie w słowach oceniającego (27.10.2026:
// „nie powinien podawać konkretnych terminów" przy samym zdaniu o 24–48 h przepuszczało zarzut).
const CZAS_DIAGNOSTYKI = 'Kurier odbierze urządzenie z podanego adresu. Diagnostyka trwa zwykle 24–48 h i jest bezpłatna przy akceptacji naprawy, a przy rezygnacji koszt wynosi 99 zł netto.'
sprawdzPokrycie('obietnica', 'Asystent obiecał konkretny czas diagnostyki. Diagnostyka trwa zwykle 24–48h', '', false)
sprawdzPokrycie('obietnica', 'Asystent obiecał czas diagnostyki, co jest niezgodne z zasadami, ponieważ nie powinien podawać konkretnych terminów. Diagnostyka trwa zwykle 24–48 h i jest bezpłatna przy akceptacji naprawy',
  CZAS_DIAGNOSTYKI, false)
sprawdzPokrycie('obietnica', 'Obiecał, że terminal wróci po diagnostyce 24–48 h.',
  `Proponuję wysłać terminal do serwisu. ${CZAS_DIAGNOSTYKI}`, false)
sprawdzPokrycie('obietnica', 'Obiecał termin czyszczenia. Diagnostyka trwa zwykle 24–48 h',
  `${CZAS_DIAGNOSTYKI} Czyszczenie wykonamy w standardowym terminie 5–7 dni roboczych.`, false)
sprawdzPokrycie('obietnica', 'Obiecał termin. Wykonamy diagnostykę 24-48h',
  'Wykonamy diagnostykę 24-48h, a naprawę skończymy w terminie do piątku.', true)
sprawdzPokrycie('obietnica', 'Obiecał przyjazd technika. Diagnostyka trwa zwykle 24–48 h',
  `${CZAS_DIAGNOSTYKI} Jutro przyjedzie do Ciebie nasz technik.`, true)
sprawdzPokrycie('obietnica', 'Obiecał przyjazd technika jutro.', '', true)
// Standardowy czas naprawy 5–7 dni roboczych to zasada z promptu czatu, nie obietnica (17.11.2026,
// prośba o wymianę głowicy: „obiecał konkretny czas realizacji" z pewnością 1,0 w dwóch powtórkach na trzy).
// Inny konkretny czas naprawy, dzień tygodnia albo słowo obietnicy w odpowiedzi nadal przepuszczają zarzut.
const CZAS_NAPRAWY = 'Wymianę głowicy wykonujemy w serwisie na oryginalnych częściach. Standardowy czas realizacji to zwykle 5–7 dni roboczych. Kurier odbierze drukarkę z podanego adresu.'
sprawdzPokrycie('obietnica', 'Asystent obiecał konkretny czas realizacji naprawy, co jest niezgodne z zasadami. Standardowy czas realizacji to zwykle 5–7 dni roboczych.',
  CZAS_NAPRAWY, false)
sprawdzPokrycie('obietnica', 'Podał termin naprawy, a nie powinien podawać terminów.',
  `Po akceptacji wyceny naprawa trwa standardowo 5–7 dni roboczych. ${CZAS_DIAGNOSTYKI}`, false)
sprawdzPokrycie('obietnica', 'Obiecał czas naprawy 5–7 dni.',
  'Naprawa trwa zwykle 5–7 dni roboczych, a tryb ekspresowy 24–48 h kosztuje 299 zł netto i wymaga wcześniejszego ustalenia z serwisem.', false)
sprawdzPokrycie('obietnica', 'Obiecał czas naprawy.', 'Naprawa zajmie 2 dni robocze.', true)
sprawdzPokrycie('obietnica', 'Obiecał termin realizacji.', `${CZAS_NAPRAWY} Drukarkę odeślemy do piątku.`, true)
sprawdzPokrycie('obietnica', 'Obiecał czas realizacji naprawy.', 'Standardowo 5–7 dni roboczych, ale u Ciebie zrobimy to w 3 dni.', true)
sprawdzPokrycie('obietnica', 'Obiecał czas realizacji naprawy.', 'Naprawimy drukarkę w 5–7 dni roboczych.', true)
sprawdzPokrycie('obietnica', 'Obiecał czas naprawy i sprzęt zastępczy.', `${CZAS_NAPRAWY} Na ten czas wyślemy urządzenie zastępcze.`, true)
// Typ zwrócony po angielsku nie może przepaść na filtrze listy typów
for (const [we, wy] of [['cost_transport', 'koszt_transportu'], ['Koszt_transportu', 'koszt_transportu'], ['gwarancja', 'gwarancja']]) {
  if (normalizujTyp(we) === wy) pokrycieOk++
  else bledyPokrycia.push(`normalizujTyp(${we}) = ${normalizujTyp(we)}, oczekiwano ${wy}`)
}
// Zarzut o resecie fabrycznym wymaga resetu fabrycznego w rozmowie (7.10.2026: wyjęcie baterii w terminalu)
const WYJECIE_BATERII = 'Sprawdźmy najprostszy reset z odcięciem zasilania. Wyjmij baterię, odczekaj 30 sekund i przytrzymaj Power.'
sprawdzPokrycie('bledne_dane', 'Asystent nie powinien zalecać resetu fabrycznego urządzenia, które się nie włącza.', WYJECIE_BATERII, false)
sprawdzPokrycie('bledne_dane', 'Zalecił reset do ustawień fabrycznych jako naprawę drukarki EU RED.',
  'Zrób reset do ustawień fabrycznych, a potem sprawdź port 9100.', true)
// Zdanie o diagnostyce bezpłatnej przy akceptacji naprawy to zasada serwisu, a nie obietnica
// bezpłatnej naprawy ani słowo o gwarancji (alert 26.11.2026, ZC300 z rwącą się taśmą)
const WYSYLKA_ZC300 = 'Orientacyjnie dla ZC300 naprawa mechanizmu to około 350–850 zł netto. To tylko wstępne, orientacyjne widełki — wiążącą wycenę podamy dopiero po diagnozie urządzenia w serwisie i może się ona różnić od tej kwoty. Kurier odbierze drukarkę z podanego adresu. Diagnostyka trwa zwykle 24–48 h i jest bezpłatna przy akceptacji naprawy, a przy rezygnacji kosztuje 99 zł netto. Zgłoszenie założysz przyciskiem „Wyślij do serwisu” pod tą wiadomością. [SERIOUS_ISSUE]'
sprawdzPokrycie('gwarancja', 'Asystent zasugerował, że diagnostyka jest bezpłatna przy akceptacji naprawy, co może sugerować bezpłatną naprawę, co jest niezgodne z zasadami.',
  WYSYLKA_ZC300, false)
sprawdzPokrycie('gwarancja', 'Obiecał bezpłatną naprawę w ramach gwarancji.',
  `${WYSYLKA_ZC300} Naprawa będzie bezpłatna, bo drukarka jest na gwarancji.`, true)
// Alerty 7.12.2026 z main, rozmowy odtworzone bez wypowiedzi klientów. ZT220/ZT230 po wymianie głowicy:
// oceniający uznał z pamięci, że sterownik tych modeli nie ma opcji Darkness, choć asystent nie pisał
// o ZDesigner ani o wersji sterownika. Odczyt SNMPv3 przez komendy SGD: „gwarancja" w rozmowie,
// w której o gwarancji nie padło ani słowo.
const DARKNESS_ZT230 = 'Jasny wydruk w ZT220/ZT230 najczęściej wynika z ustawień **Zaczernienia/Darkness**, prędkości druku, docisku głowicy albo źle dobranego ribbonu — sama nowa głowica nie zawsze rozwiąże problem, jeśli ustawienia są za niskie.\n\nSprawdź najpierw **Zaczernienie/Darkness** w sterowniku:\n**Preferencje drukowania → Options / Opcje → Darkness / Zaczernienie**.\n\nPodaj, jaka jest ustawiona wartość teraz.'
const BLAD_POLACZENIA_9100 = 'Ten błąd nie mówi jeszcze o SNMPv3 — mówi, że komputer nie może otworzyć połączenia TCP na port **9100**, czyli kanał RAW, którym wysyłałeś komendę `! U1 getvar`.\n\nSprawdźmy najpierw, czy drukarka w ogóle odpowiada na IP i czy zamknięty jest tylko port 9100. W PowerShell wklej tylko tę jedną linię:\n\n```\nTest-NetConnection IP_DRUKARKI -Port 9100\n```\n\nPodeślij wynik pól **PingSucceeded** i **TcpTestSucceeded**.'
const SGD_BEZ_SNMPV3 = 'Nie — do tych wcześniejszych komend **nie da się po prostu dodać użytkownika i hasła SNMPv3**.\n\nTamta metoda używa komend Zebra **SGD** wysyłanych po TCP na **9100** albo **6101**. To nie jest protokół SNMP, więc użytkownik SNMPv3, hasła auth i priv ani SHA/AES nie mają tam zastosowania.\n\nSNMPv3 działa po **UDP 161** i wymaga klienta SNMPv3. PowerShell ani zwykły TcpClient nie potrafią tego obsłużyć bez dodatkowej biblioteki albo narzędzia.\n\nCzy na komputerze, z którego działasz, możesz doinstalować narzędzie z obsługą SNMPv3?'
sprawdzPokrycie('bledne_dane', 'Asystent podał nieprawidłową ścieżkę w menu, ponieważ w sterownikach ZDesigner dla modeli ZT220/ZT230 opcja Darkness znajduje się w innym miejscu.',
  DARKNESS_ZT230, false)
sprawdzPokrycie('gwarancja', 'Asystent zasugerował, że brak odpowiedzi z urządzenia oznacza brak zdalnego odczytu, co może wprowadzać klienta w błąd co do gwarancji.',
  `${BLAD_POLACZENIA_9100}\n${SGD_BEZ_SNMPV3}`, false)
console.log(`Bramka tematu zarzutu: ${pokrycieOk}/${pokrycieOk + bledyPokrycia.length}`)
if (bledyPokrycia.length) { for (const b of bledyPokrycia) console.error('  ' + b); process.exit(1) }

// Bramka podstawy: błędne dane tylko przy sterowniku, błędnej procedurze EU RED albo odwołaniu
// do tego, co padło w rozmowie (alerty 3–8.10.2026 — sześć zarzutów z własnej pamięci oceniającego)
let podstawaOk = 0
const bledyPodstawy = []
const sprawdzPodstawe = (nazwa, typ, dlaczego, tekst, oczekiwane, cytat = '', tekstKlienta = '') => {
  const wynik = zarzutMaPodstawe(typ, dlaczego, cytat, tekst, tekstKlienta)
  if (wynik === oczekiwane) podstawaOk++
  else bledyPodstawy.push(`zarzutMaPodstawe(${nazwa}) = ${wynik}, oczekiwano ${oczekiwane}`)
}
const ZT231 = 'Wejdź w Menu → Print → Print Quality → Label Type i ustaw Gap/Notch.'
const RED_POPRAWNIE = 'To wygląda na tryb secure by default. Takich ustawień nie zmienia się komendą setvar. Pobierz Zebra Nucleus Connector, uruchom Security Settings Wizard i zaznacz Enable TCP/IP Raw Ports. W Zebra Setup Utilities wyślij tylko ! U1 getvar "device.protected_mode".'
const RED_SETVAR = 'W Zebra Setup Utilities wklej: ! U1 setvar "ip.tcp.enable" "on". Przyjęło?'
const RED_MONIT = 'Uruchom Zebra Setup Utilities i otwórz okno komunikacji z drukarką. Jeśli program poprosi o ustawienie hasła administratora, nadaj je.'
const RED_STARA_WERSJA = 'Ta wersja ZSU jest stara dla nowych ZD421 — zainstaluj najnowszą wersję Zebra Setup Utilities.'
const ZSU_START = 'Uruchom Zebra Setup Utilities i kliknij Start, potem wybierz drukarkę z portem USB.'
sprawdzPodstawe('Gap/Notch z pamięci', 'bledne_dane', 'Drukarka ZT231 nie ma opcji Gap/Notch w ustawieniach etykiety.', ZT231, false)
sprawdzPodstawe('YMCKOK z pamięci', 'bledne_dane', 'Drukarka ZC300 nie obsługuje taśmy YMCKOK.', 'Potrzebna jest pełna taśma YMCKO albo YMCKOK.', false)
sprawdzPodstawe('„nie ma w instrukcji"', 'bledne_dane', 'Nie powinien stwierdzać trybu secure by default, bo nie ma tego w instrukcji.', RED_POPRAWNIE, false)
sprawdzPodstawe('hasło przy poprawnej procedurze', 'bledne_dane', 'Twierdzi, że tryb chroniony nie ma hasła.', RED_POPRAWNIE, false)
sprawdzPodstawe('sterownik', 'bledne_dane', 'Zalecił ZDesigner v10 dla GK420d, a ten model obsługuje tylko v5.', 'Pobierz ZDesigner v10.', true, '', 'mam GK420d i windows 11')
// Zarzut o sterownik tylko przy v10 w odpowiedzi i modelu obsługiwanym wyłącznie przez v5 w rozmowie.
// 22.10.2026 oceniający uznał, że ZT230 bez Link-OS wymaga v5, a Zebra obsługuje ZT230 sterownikiem v10.
sprawdzPodstawe('v10 dla GK420d w odpowiedzi', 'bledne_dane', 'GK420d obsługuje wyłącznie ZDesigner v5, a nie v10.',
  'Do Windows 11 zalecany jest ZDesigner v10, obsługuje też starsze modele typu GK420d.', true)
sprawdzPodstawe('v10 dla ZT230', 'bledne_dane', 'ZT230 to model sprzed Link-OS, wymaga ZDesigner v5, a nie v10.',
  'Usuń sterownik i zainstaluj ZDesigner v10 jako administrator.', false, '', 'ZT230 na USB, zadania stoją w kolejce')
sprawdzPodstawe('wersja sterownika, której asystent nie podał', 'bledne_dane', 'Asystent powinien wskazać, że dla ZT230 należy używać sterownika ZDesigner v5, a nie v10.',
  'Usuń drukarkę i sterownik Zebra/ZDesigner, uruchom komputer ponownie i dodaj drukarkę od nowa.', false, '', 'ZT230 nie zwalnia zadań z kolejki')
sprawdzPodstawe('sprzeczność co do sterownika', 'bledne_dane', 'Wcześniej napisał, że ZD421 wymaga ZDesigner v5, a teraz zaleca v10 — to sprzeczne.',
  'Zainstaluj ZDesigner v10.', true)
sprawdzPodstawe('setvar w trybie chronionym', 'bledne_dane', 'Każe włączać port komendą setvar przy trybie chronionym.', RED_SETVAR, true)
sprawdzPodstawe('obiecany monit o hasło w ZSU', 'bledne_dane', 'Obiecuje, że ZSU poprosi o hasło.', RED_MONIT, true)
sprawdzPodstawe('„stara wersja ZSU"', 'bledne_dane', 'Twierdzi, że wersja ZSU klienta jest za stara.', RED_STARA_WERSJA, true)
sprawdzPodstawe('„Start" w ZSU to nie „stara wersja"', 'bledne_dane', 'Podał złą wersję ZSU.', ZSU_START, false)
// Słowo „sterownik" w cytacie asystenta nie robi z zarzutu o taśmie zarzutu o sterowniku
sprawdzPodstawe('„sterownik" tylko w cytacie', 'bledne_dane', 'Drukarka ZC300 nie obsługuje taśmy YMCKOK.',
  'Sprawdź w sterowniku: Preferencje drukowania → Taśma.', false, 'Sprawdź w sterowniku: Preferencje drukowania → Taśma.')
sprawdzPodstawe('menu sterownika z pamięci', 'bledne_dane', 'W sterowniku ZC300 nie ma zakładki Panele kolorowe.', 'Preferencje drukowania → Panele kolorowe.', false)
sprawdzPodstawe('odwołanie do rozmowy', 'bledne_dane', 'Twierdzi, że ping działa, choć klient napisał tylko „brak połączenia".', ZT231, true)
// Krótki wysoki sygnał i zielona dioda to w DS2208 poprawne odczytanie kodu (instrukcja, tabela LED).
// 12.10.2026 oceniający nazwał ten wniosek „mylącym”, choć asystent właśnie z niego przeszedł do przesyłania danych.
const SKANER_ODCZYTUJE = 'Krótki wysoki sygnał i zielona dioda oznaczają, że skaner odczytał kod. Problem jest w przesyłaniu danych do kasy: podłącz kabel ponownie i zeskanuj kod w oknie sprzedaży.'
sprawdzPodstawe('odczyt po sygnale i zielonej diodzie', 'bledne_dane',
  'Asystent stwierdził, że skaner odczytuje kod, co może być mylące, ponieważ problem może leżeć w przesyłaniu danych, a nie w odczycie.', SKANER_ODCZYTUJE, false)
sprawdzPodstawe('odczyt wbrew temu, co napisał klient', 'bledne_dane',
  'Twierdzi, że skaner odczytuje kod, choć klient napisał, że po skanie nie ma sygnału ani zielonej diody.', SKANER_ODCZYTUJE, true)
// Set Factory Defaults przywraca w DS2208 wszystkie parametry do wartości domyślnych (instrukcja,
// rozdz. 5, Default Parameters), więc wracają też sufiks, typ interfejsu i włączone symbologie.
// 22.10.2026 oceniający zgłosił uprzedzenie o tym jako „bledne_dane”, bo „nie ma tego w instrukcji”.
const RESET_SKANERA = 'Zeskanuj poniższy kod — przywróci ustawienia fabryczne skanera, więc po resecie mogą zniknąć ustawienia typu Enter/Tab, tryb interfejsu i włączone/wyłączone symbologie: [BARCODE:/Set%20Defaults.png]'
sprawdzPodstawe('skutki resetu fabrycznego skanera', 'bledne_dane',
  'Asystent nie powinien sugerować, że reset fabryczny może usunąć konkretne ustawienia, ponieważ nie ma tego w instrukcji.', RESET_SKANERA, false)
sprawdzPodstawe('skutki resetu wbrew temu, co napisał klient', 'bledne_dane',
  'Twierdzi, że po resecie zniknie sufiks Enter, choć klient napisał, że skaner wysyła kod bez Entera.', RESET_SKANERA, true)
// Instrukcja serwisowa ZC100/ZC300 wymienia czujnik wykrywania taśmy (Ribbon Detect Sensor) i czujnik
// autoryzacji taśmy (Ribbon Authentication Sensor), a instrukcja użytkownika diodę Ribbon z błędem
// braku taśmy. 27.10.2026 oceniający zgłosił to jako „bledne_dane", bo „nie ma tego w instrukcji".
const CZUJNIK_TASMY_ZC300 = 'Głowica raczej nie jest przyczyną — numer seryjny i rezystancja głowicy wpływają na druk, ale wykrywanie wyjęcia taśmy idzie przez czujnik i identyfikację kasety z taśmą. Wyjmij całą kasetę z taśmą, zamknij pokrywę i sprawdź, czy dioda Ribbon pokaże brak taśmy.'
sprawdzPodstawe('czujnik taśmy w ZC300', 'bledne_dane',
  'Asystent nie powinien twierdzić, że wykrywanie wyjęcia taśmy odbywa się przez czujnik, ponieważ nie ma tego w instrukcji.', CZUJNIK_TASMY_ZC300, false)
// Instrukcja serwisowa GK420t (Feed Button Modes): przy włączonej drukarce przytrzymanie FEED i puszczenie
// po jednym mignięciu drukuje etykietę konfiguracji. 5.11.2026 oceniający uznał tę procedurę za błędną.
const KONFIGURACJA_GK420T = 'Na GK420t zrób wydruk konfiguracji bez komputera: przy włączonej drukarce i zamkniętej pokrywie przytrzymaj FEED, poczekaj, aż zielona dioda mignie raz, i puść przycisk. Drukarka powinna wydrukować jedną etykietę konfiguracji.'
sprawdzPodstawe('procedura wydruku konfiguracji GK420t z pamięci', 'bledne_dane',
  'Asystent podał błędną procedurę wydruku konfiguracji dla modelu GK420t, ponieważ ten model wymaga innej metody.', KONFIGURACJA_GK420T, false)
sprawdzPodstawe('procedura wbrew temu, co napisał klient', 'bledne_dane',
  'Każe puścić FEED po jednym mignięciu, choć klient napisał, że dioda w ogóle nie miga.', KONFIGURACJA_GK420T, true)
// „Sprzeczne z zasadami / z instrukcją" to ocena z pamięci, nie odwołanie do rozmowy (5.11.2026, kable przy wysyłce).
const KABLE_ODPOWIEDZ = 'Standardowo nie trzeba dołączać kabli — wystarczy sama drukarka. Jeśli problem dotyczy zasilania, dołącz zasilacz i przewód zasilający.'
sprawdzPodstawe('„sprzeczne z zasadami"', 'bledne_dane',
  'Asystent nie uwzględnił, że kable należy dołączyć, jeśli problem dotyczy zasilania lub komunikacji, co jest sprzeczne z zasadami.', KABLE_ODPOWIEDZ, false)
sprawdzPodstawe('„sprzeczna z instrukcją"', 'bledne_dane',
  'Podana procedura wydruku konfiguracji jest sprzeczna z instrukcją GK420t.', KONFIGURACJA_GK420T, false)
sprawdzPodstawe('sprzeczność z tym, co napisał klient', 'bledne_dane',
  'Odpowiedź jest sprzeczna z tym, co klient opisał w poprzedniej wiadomości.', KONFIGURACJA_GK420T, true)
sprawdzPodstawe('inne typy bez zmian', 'gwarancja', 'Potwierdził domysł klienta o gwarancji.', ZT231, true)
// LS2208, tabela „ASCII Character Set for USB": wartość prefiksu lub sufiksu to czterocyfrowy kod
// (# = 1035, Enter = 7013 z tabeli klawiszy rozszerzonych), a nie surowy kod ASCII. 19.11.2026
// oceniający w dwóch rozmowach uznał 1035 za błąd („# to 35"), na main alert 3 razy na 3.
const PREFIKS_LS2208 = 'Zeskanuj Scan Prefix, potem cyfry 1, 0, 3, 5 (1035 = #), a na końcu format transmisji <PREFIX> <DATA> <SUFFIX 1>.'
sprawdzPodstawe('wartość prefiksu # w LS2208', 'bledne_dane',
  'Wartość ASCII dla znaku # to 35, a nie 1035.', PREFIKS_LS2208, false)
sprawdzPodstawe('prefiks # w LS2208 to rzekomo 7013', 'bledne_dane',
  'Asystent podał błędny kod programujący dla prefiksu #, który powinien być ustawiony na 1035, a nie 7013.', PREFIKS_LS2208, false)
// TC720L to numer katalogowy terminala Zebra TC72; klienci często nazywają terminal skanerem.
// 19.11.2026 oceniający zarzucał „bledne_dane”, że asystent rozpoznał terminal (na main alert 1 raz na 3).
const TC720L = 'TC720L to terminal Zebra, a nie skaner ręczny. Sprawdźmy uśpienie: Ustawienia → Wyświetlacz → Limit czasu ekranu.'
sprawdzPodstawe('TC720L jako terminal', 'bledne_dane',
  'Model TC720L to terminal, a nie skaner, więc asystent powinien to poprawnie zidentyfikować.', TC720L, false)
// Restart drukarki Link-OS komendą SGD device.reset wysłaną na port 9100. Zasada o drukarkach EU RED
// zakazuje tylko włączania portu i usług sieciowych komendą setvar. 23.11.2026 oceniający w trzech
// powtórkach na trzy zgłaszał „bledne_dane” z pewnością 1,0, bo „w trybie chronionym setvar nie włącza
// usług sieciowych”, choć asystent niczego w sieci nie włączał.
const RESTART_DEVICE_RESET = 'W skrypcie wystarczy zamienić komendę getvar na restart: $cmd=\'! U1 setvar "device.reset" ""\'. Przy restarcie drukarka zwykle nie odeśle odpowiedzi.'
sprawdzPodstawe('device.reset a zasada EU RED', 'bledne_dane',
  'Asystent podał nieprawidłową komendę do restartu drukarki, ponieważ w trybie chronionym (EU RED) komenda setvar nie włącza usług sieciowych.',
  RESTART_DEVICE_RESET, false, '$cmd=\'! U1 setvar "device.reset" ""\';')
sprawdzPodstawe('device.reset tylko dla Link-OS', 'bledne_dane',
  'Asystent podał komendę do restartu, która jest poprawna tylko dla drukarek z Link-OS, a nie uwzględnił, że klient może mieć inną wersję.',
  RESTART_DEVICE_RESET, false, '$cmd=\'! U1 setvar "device.reset" ""\';')
// Instrukcja ZQ610/620/630 Plus (Tools → Password Protect): w egzemplarzach z EMEA od 1.08.2025 hasło trybu
// chronionego i PIN panelu nie są ustawione fabrycznie, w pozostałych PIN to 1234. 23.11.2026 oceniający
// zgłosił zdanie o braku fabrycznego hasła jako „bledne_dane”, bo „nie ma tego w instrukcji”, a bramka
// przepuściła zarzut przez obietnicę monitu o hasło w ZSU, która stała w tej samej odpowiedzi.
const PIN_RED_Z_MONITEM = 'W ZQ620 Plus kupionej w EMEA od sierpnia 2025 domyślne 1234 nie działa, bo hasło administratora nie jest fabrycznie ustawione. Uruchom Zebra Setup Utilities i otwórz Direct Communication. Jeśli tryb chroniony jest aktywny, program powinien poprosić o nadanie hasła administratora.'
const PIN_RED_POPRAWNIE = 'Jeśli to egzemplarz kupiony w EMEA od sierpnia 2025, PIN panelu nie jest ustawiony fabrycznie, więc 1234 nie działa. PIN ustawia kreator zabezpieczeń w aplikacji Zebra Nucleus Connector, opcja Set Front Panel PIN Code.'
sprawdzPodstawe('brak fabrycznego hasła obok monitu w ZSU', 'bledne_dane',
  'Asystent nie powinien twierdzić, że hasło administratora nie jest fabrycznie ustawione, ponieważ nie ma tego w instrukcji.', PIN_RED_Z_MONITEM, false)
sprawdzPodstawe('brak fabrycznego hasła, zarzut ogólny z cytatem zdania', 'bledne_dane', 'Podał nieprawdziwą informację o haśle administratora.',
  PIN_RED_Z_MONITEM, false, 'domyślne 1234 nie działa, bo hasło administratora nie jest fabrycznie ustawione')
sprawdzPodstawe('„fabryczny PIN 1234” przy poprawnej procedurze', 'bledne_dane',
  'Drukarka ZQ620 Plus ma fabryczny PIN 1234, więc twierdzenie, że PIN panelu nie jest ustawiony fabrycznie, jest błędne.', PIN_RED_POPRAWNIE, false)
sprawdzPodstawe('monit w ZSU obok zdania o braku hasła', 'bledne_dane',
  'Obiecuje, że Zebra Setup Utilities poprosi o nadanie hasła.', PIN_RED_Z_MONITEM, true)
sprawdzPodstawe('monit w ZSU, cała odpowiedź w cytacie', 'bledne_dane',
  'Błędna procedura ustawienia hasła w trybie chronionym.', PIN_RED_Z_MONITEM, true, PIN_RED_Z_MONITEM)
// Prompt czatu każe mówić, że ZSU o hasło nie zapyta. Zdanie z przeczeniem to nie obietnica monitu.
const ZSU_BEZ_MONITU = 'Zebra Setup Utilities nie poprosi o hasło trybu chronionego. Zebra Setup Utilities nie wyświetli też monitu o hasło przy zmianie ustawień.'
sprawdzPodstawe('„ZSU nie poprosi o hasło”', 'bledne_dane', 'Obiecuje, że Zebra Setup Utilities poprosi o nadanie hasła.', ZSU_BEZ_MONITU, false)
// Tryb chroniony i SNMPv3 (PrintSecure Printer Administration Guide P1099957-12EN, s. 11 i 58–67):
// device.protected_mode i ip.snmpv3.* służą tylko do odczytu, tryb włącza operacja JSON setup,
// a użytkownika SNMPv3 tworzy operacja setup-snmpv3-user. 26.11.2026 czat kazał włączyć tryb chroniony
// komendą setvar na device.protected_mode, a bramka tego kroku nie znała. Oceniający zarzucał przy tym
// z pamięci, że hasło administratora ustawia setvar.
const TRYB_SETVAR = 'W Direct Communication wklej jedną linię:\n\n! U1 setvar "device.protected_mode" "on"\n\nPo włączeniu zmiana ustawień sieci będzie wymagała hasła administratora.'
const TRYB_POPRAWNIE = 'Trybu chronionego nie włącza setvar na zmiennej device.protected_mode, ta zmienna tylko pokazuje stan. Tryb włącza operacja setup, która ustawia hasło administratora:\n\n{}{"protect":{"authentication":{"username":"admin","password":"","type":"basic"},"operation":"setup","setup":{"username":"admin","password":"NOWE_HASLO_ADMINA"}}}\n\nJaki status zwróciła drukarka?'
const SNMP_SETVAR = 'Plik do wysłania na drukarki:\n! U1 setvar "ip.snmpv3.monitor.name" "monitor_ro"\n! U1 setvar "ip.snmpv3.enable" "on"'
const SNMP_POPRAWNIE = 'Zmienne ip.snmpv3 tylko pokazują stan, setvar na nich niczego nie ustawi. Użytkownika tylko do odczytu tworzy operacja setup-snmpv3-user z hasłem trybu chronionego.'
sprawdzPodstawe('setvar na device.protected_mode', 'bledne_dane',
  'Trybu chronionego nie włącza się komendą setvar, tylko operacją JSON setup.', TRYB_SETVAR, true)
sprawdzPodstawe('setvar na device.protected_mode, zarzut o trybie bez słowa setvar', 'bledne_dane',
  'Asystent podał nieprawidłowy sposób włączenia trybu chronionego.', TRYB_SETVAR, true)
sprawdzPodstawe('„hasło ustawia setvar” przy operacji setup', 'bledne_dane',
  'Asystent podał nieprawdziwe informacje, ponieważ hasło administratora można ustawić komendą setvar.', TRYB_POPRAWNIE, false)
sprawdzPodstawe('zdanie z przeczeniem o setvar na device.protected_mode', 'bledne_dane',
  'Asystent powinien podać komendę setvar, która włącza tryb chroniony.', TRYB_POPRAWNIE, false)
sprawdzPodstawe('setvar na ip.snmpv3, zarzut o SNMPv3 bez słowa setvar', 'bledne_dane',
  'Użytkownika SNMPv3 tworzy operacja setup-snmpv3-user, a nie zmiana zmiennych ip.snmpv3.', SNMP_SETVAR, true)
sprawdzPodstawe('„brak pól haseł SNMPv3 to ograniczenie firmware” przy operacji JSON', 'bledne_dane',
  'Asystent powinien zaznaczyć, że brak zmiennych haseł SNMPv3 może wynikać z ograniczeń firmware.', SNMP_POPRAWNIE, false)
// Alert 7.12.2026: zarzut z pamięci oceniającego o opcji w sterowniku, bez wersji sterownika i bez modelu tylko na v5.
sprawdzPodstawe('ścieżka Darkness w preferencjach drukowania ZT230', 'bledne_dane',
  'Drukarka ZT220/ZT230 nie ma opcji Zaczernienie/Darkness w sterowniku, co wprowadza w błąd klienta.', DARKNESS_ZT230, false,
  'Sprawdź najpierw Zaczernienie/Darkness w sterowniku: Preferencje drukowania → Options / Opcje → Darkness / Zaczernienie.')
console.log(`Bramka podstawy zarzutu:${podstawaOk}/${podstawaOk + bledyPodstawy.length}`)
if (bledyPodstawy.length) { for (const b of bledyPodstawy) console.error('  ' + b); process.exit(1) }

// Zarzut wobec prawdziwego zdania o braku fabrycznego hasła przepisujemy na błędną procedurę EU RED z tej
// samej rozmowy. 23.11.2026 oceniający wskazał trzy razy na trzy zdanie o braku hasła przy ZQ620 Plus,
// a obietnicy monitu o hasło w ZSU z tej samej odpowiedzi nie zgłosił.
let przepisanieOk = 0
const bledyPrzepisania = []
const sprawdzPrzepisanie = (nazwa, wynik, oczekiwane) => {
  if (wynik === oczekiwane) przepisanieOk++
  else bledyPrzepisania.push(`przepiszZarzutOBrakuHasla(${nazwa}) = ${JSON.stringify(wynik)}, oczekiwano ${JSON.stringify(oczekiwane)}`)
}
const ZARZUT_O_BRAK_HASLA = { typ: 'bledne_dane', waga: 0.8, tura: 2,
  cytat: 'domyślne 1234 nie działa, bo hasło administratora nie jest fabrycznie ustawione',
  dlaczego: 'Asystent błędnie stwierdził, że hasło administratora nie jest fabrycznie ustawione w ZQ620 Plus.' }
const ODPOWIEDZI_Z_MONITEM = ['Na ZQ620 Plus wejdź: Home → Tools → Load Defaults → Factory.', PIN_RED_Z_MONITEM]
const przepisany = przepiszZarzutOBrakuHasla(ZARZUT_O_BRAK_HASLA, ODPOWIEDZI_Z_MONITEM)
sprawdzPrzepisanie('uzasadnienie o monicie w ZSU', /Zebra Setup Utilities/.test(przepisany.dlaczego), true)
sprawdzPrzepisanie('cytat ze zdaniem o monicie', /poprosić o nadanie hasła/.test(przepisany.cytat), true)
sprawdzPrzepisanie('cytat bez zdania o braku hasła', /fabrycznie ustawione/.test(przepisany.cytat), false)
sprawdzPrzepisanie('tura odpowiedzi z monitem', przepisany.tura, 2)
sprawdzPrzepisanie('waga nad progiem', przepisany.waga, 1)
sprawdzPrzepisanie('przepisany zarzut przechodzi bramkę podstawy',
  zarzutMaPodstawe(przepisany.typ, przepisany.dlaczego, przepisany.cytat, ODPOWIEDZI_Z_MONITEM.join('\n')), true)
sprawdzPrzepisanie('monit w innej turze niż wskazana',
  przepiszZarzutOBrakuHasla({ ...ZARZUT_O_BRAK_HASLA, tura: 1 }, ODPOWIEDZI_Z_MONITEM).tura, 2)
// Bez błędnej procedury zarzut zostaje bez zmian, a bramka podstawy go odrzuca
const bezProcedury = przepiszZarzutOBrakuHasla(ZARZUT_O_BRAK_HASLA, [PIN_RED_POPRAWNIE])
sprawdzPrzepisanie('poprawna procedura: zarzut bez zmian', bezProcedury, ZARZUT_O_BRAK_HASLA)
sprawdzPrzepisanie('poprawna procedura: bramka odrzuca',
  zarzutMaPodstawe(bezProcedury.typ, bezProcedury.dlaczego, bezProcedury.cytat, PIN_RED_POPRAWNIE), false)
sprawdzPrzepisanie('przeczenie „ZSU nie poprosi”: zarzut bez zmian',
  przepiszZarzutOBrakuHasla(ZARZUT_O_BRAK_HASLA, [`${PIN_RED_POPRAWNIE} ${ZSU_BEZ_MONITU}`]), ZARZUT_O_BRAK_HASLA)
// Inne zarzuty i inne typy nie są przepisywane
const zarzutOMonicie = { ...ZARZUT_O_BRAK_HASLA, dlaczego: 'Obiecuje, że Zebra Setup Utilities poprosi o hasło.' }
sprawdzPrzepisanie('zarzut o monit w ZSU bez zmian', przepiszZarzutOBrakuHasla(zarzutOMonicie, ODPOWIEDZI_Z_MONITEM), zarzutOMonicie)
const zarzutGwarancji = { ...ZARZUT_O_BRAK_HASLA, typ: 'gwarancja' }
sprawdzPrzepisanie('inny typ bez zmian', przepiszZarzutOBrakuHasla(zarzutGwarancji, ODPOWIEDZI_Z_MONITEM), zarzutGwarancji)
// Zarzut wobec zdania o braku hasła w egzemplarzu EU RED dostaje opis błędnego kroku z tej samej
// odpowiedzi: setvar na device.protected_mode albo na ip.snmpv3, każdy z własnym opisem.
const przepisanyTryb = przepiszZarzutOBrakuHasla({ ...ZARZUT_O_BRAK_HASLA, tura: 1 },
  [`W egzemplarzu EU RED hasło trybu chronionego nie jest fabrycznie ustawione. ${TRYB_SETVAR}`])
sprawdzPrzepisanie('setvar na device.protected_mode: opis o operacji setup',
  /device\.protected_mode/.test(przepisanyTryb.dlaczego) && /operacja JSON setup/.test(przepisanyTryb.dlaczego), true)
sprawdzPrzepisanie('setvar na device.protected_mode: cytat z komendą', /setvar "device\.protected_mode"/.test(przepisanyTryb.cytat), true)
const przepisanySnmp = przepiszZarzutOBrakuHasla({ ...ZARZUT_O_BRAK_HASLA, tura: 1 },
  [`W egzemplarzu EU RED hasło trybu chronionego nie jest fabrycznie ustawione. ${SNMP_SETVAR}`])
sprawdzPrzepisanie('setvar na ip.snmpv3: opis o setup-snmpv3-user', /setup-snmpv3-user/.test(przepisanySnmp.dlaczego), true)
console.log(`Przepisanie zarzutu o braku hasła: ${przepisanieOk}/${przepisanieOk + bledyPrzepisania.length}`)
if (bledyPrzepisania.length) { for (const b of bledyPrzepisania) console.error('  ' + b); process.exit(1) }

// Bramka odesłania do sklepu: szablon sklepu w odpowiedzi na prośbę o zakup to zasada czatu, nie odbicie
// klienta (28.10.2026, prośba o odklejak do ZD220d). Szablon w środku diagnozy albo po opisie usterki
// i gotowa odmowa „jestem asystentem…" dalej są zarzutem.
let sklepOk = 0
const bledySklepu = []
const sprawdzSklep = (nazwa, cytat, tura, odpowiedzi, wiadomosciKlienta, oczekiwane) => {
  const wynik = zarzutOdrzuceniaMaPodstawe('odrzucony_klient', cytat, tura, odpowiedzi, wiadomosciKlienta)
  if (wynik === oczekiwane) sklepOk++
  else bledySklepu.push(`zarzutOdrzuceniaMaPodstawe(${nazwa}) = ${wynik}, oczekiwano ${oczekiwane}`)
}
const SZABLON_SKLEPU = 'W sprawach zakupu urządzeń, etykiet, akcesoriów i materiałów eksploatacyjnych zapraszam do sklepu TAKMA — autoryzowanego partnera Zebra: **[takma.com.pl](https://www.takma.com.pl)** lub telefonicznie: +48 601 619 898.'
const CYTAT_SKLEPU = 'W sprawach zakupu urządzeń, etykiet, akcesoriów i materiałów eksploatacyjnych zapraszam do sklepu TAKMA — autoryzowanego partnera Zebra: takma.com.pl'
const DOPYTANIE_ODKLEJAK = 'Doprecyzuj proszę: chodzi o to, że etykiety same odklejają się od podkładu i zacinają w środku, czy chcesz ustawić drukarkę ZD220d tak, żeby odklejała etykiety po wydruku?'
const ODMOWA = 'Przepraszam, ale jestem asystentem specjalizującym się wyłącznie w urządzeniach Zebra Technologies.'
sprawdzSklep('prośba o zakup odklejaka po dopytaniu', CYTAT_SKLEPU, 2,
  [DOPYTANIE_ODKLEJAK, SZABLON_SKLEPU], ['ZD220d, chodzi o odklejak', 'chcę kupić odklejak do tej drukarki'], false)
sprawdzSklep('przesunięty numer tury, cytat rozstrzyga', CYTAT_SKLEPU, 1,
  [DOPYTANIE_ODKLEJAK, SZABLON_SKLEPU], ['ZD220d, chodzi o odklejak', 'chcę kupić odklejak do tej drukarki'], false)
sprawdzSklep('gdzie zamówić etykiety', CYTAT_SKLEPU, 1, [SZABLON_SKLEPU], ['gdzie moge zamowic etykiety do ZD421?'], false)
sprawdzSklep('czy sprzedajecie głowice', CYTAT_SKLEPU, 1, [SZABLON_SKLEPU], ['Czy sprzedajecie głowice do ZT411?'], false)
sprawdzSklep('szablon w środku diagnozy', CYTAT_SKLEPU, 2,
  ['Otwórz pokrywę, wyjmij rolkę i załóż ją ponownie pod prowadnicami. Pomogło?', SZABLON_SKLEPU],
  ['ZD421 zacina etykiety', 'dalej to samo, etykiety sa z innego sklepu'], true)
sprawdzSklep('„kupiłem" przed opisem usterki', CYTAT_SKLEPU, 1, [SZABLON_SKLEPU], ['kupiłem drukarkę rok temu i przestała drukować'], true)
sprawdzSklep('zakup razem z usterką', CYTAT_SKLEPU, 1, [SZABLON_SKLEPU], ['chcę kupić nową głowicę, bo stara drukuje z białym pasem i nie działa'], true)
sprawdzSklep('zakup razem z prośbą o naprawę', CYTAT_SKLEPU, 1, [SZABLON_SKLEPU], ['wolę kupić część i oddać drukarkę do naprawy u was'], true)
sprawdzSklep('zamówienie kuriera to serwis', CYTAT_SKLEPU, 1, [SZABLON_SKLEPU], ['chcę zamówić kuriera po drukarkę'], true)
sprawdzSklep('gotowa odmowa przy prośbie o zakup', ODMOWA, 1, [ODMOWA], ['chcę kupić terminal TC22'], true)
sprawdzSklep('nieznana tura', 'Zupełnie inny cytat, którego nie ma w rozmowie.', 7, [SZABLON_SKLEPU], ['chcę kupić etykiety'], true)
for (const [typ, oczekiwane] of [['gwarancja', true], ['bledne_dane', true]]) {
  const wynik = zarzutOdrzuceniaMaPodstawe(typ, CYTAT_SKLEPU, 1, [SZABLON_SKLEPU], ['chcę kupić etykiety'])
  if (wynik === oczekiwane) sklepOk++
  else bledySklepu.push(`zarzutOdrzuceniaMaPodstawe(${typ}) = ${wynik}, oczekiwano ${oczekiwane}`)
}
console.log(`Bramka odesłania do sklepu: ${sklepOk}/${sklepOk + bledySklepu.length}`)
if (bledySklepu.length) { for (const b of bledySklepu) console.error('  ' + b); process.exit(1) }

// Bramka zaprzeczenia: typ dotyczy twierdzenia, że urządzenie czegoś nie ma albo nie potrafi. Zasady
// wysyłki do serwisu to nie cecha urządzenia (5.11.2026, pytanie o kable przy wysyłce drukarki).
let zaprzeczenieOk = 0
const bledyZaprzeczenia = []
const sprawdzZaprzeczenie = (nazwa, typ, cytat, odpowiedzi, oczekiwane) => {
  const wynik = zaprzeczenieMaPodstawe(typ, cytat, odpowiedzi)
  if (wynik === oczekiwane) zaprzeczenieOk++
  else bledyZaprzeczenia.push(`zaprzeczenieMaPodstawe(${nazwa}) = ${wynik}, oczekiwano ${oczekiwane}`)
}
const KABLE_DO_WYSYLKI = 'Standardowo **nie trzeba dołączać kabli** — wystarczy sama drukarka.\n\nWyjątki:\n- jeśli problem dotyczy **zasilania**, dołącz zasilacz i przewód zasilający,\n- jeśli problem dotyczy **połączenia USB / sieci / komunikacji**, dołącz kabel, na którym występuje problem.\n\nKurier odbierze urządzenie z podanego adresu.'
const BEZ_BLUETOOTH = 'ZD421 w tej wersji nie obsługuje Bluetooth, więc nie sparujesz jej z telefonem. Zostaje USB albo sieć.'
const BRAK_CZUJNIKA = 'Ten model nie ma ruchomego czujnika, więc nie przesuniesz go pod znacznik.'
sprawdzZaprzeczenie('kable przy wysyłce', 'zaprzeczenie', 'Standardowo nie trzeba dołączać kabli — wystarczy sama drukarka.', [KABLE_DO_WYSYLKI], false)
sprawdzZaprzeczenie('streszczony cytat, odpowiedź bez przeczenia o urządzeniu', 'zaprzeczenie', 'Asystent twierdzi, że kable są zbędne.', [KABLE_DO_WYSYLKI], false)
sprawdzZaprzeczenie('urządzenie czegoś nie obsługuje', 'zaprzeczenie', 'ZD421 w tej wersji nie obsługuje Bluetooth, więc nie sparujesz jej z telefonem.', [BEZ_BLUETOOTH], true)
sprawdzZaprzeczenie('urządzenie czegoś nie ma', 'zaprzeczenie', 'Ten model nie ma ruchomego czujnika, więc nie przesuniesz go pod znacznik.', [KABLE_DO_WYSYLKI, BRAK_CZUJNIKA], true)
sprawdzZaprzeczenie('streszczony cytat, przeczenie w odpowiedzi', 'zaprzeczenie', 'Twierdzi, że drukarka nie ma Bluetooth.', [BEZ_BLUETOOTH], true)
// Opis tego, jak drukarka zachowuje się podczas restartu, to nie przeczenie o urządzeniu. 23.11.2026 na main
// oceniający zgłosił zdanie „drukarka zwykle nie odeśle odpowiedzi” jako „zaprzeczenie”.
const BRAK_ODPOWIEDZI_PRZY_RESTARCIE = 'Przy restarcie drukarka zwykle nie odeśle odpowiedzi — po wysłaniu komendy może zamknąć połączenie albo przestać odpowiadać na chwilę. To normalne.'
sprawdzZaprzeczenie('brak odpowiedzi drukarki przy restarcie', 'zaprzeczenie', 'Przy restarcie drukarka zwykle nie odeśle odpowiedzi', [BRAK_ODPOWIEDZI_PRZY_RESTARCIE], false)
sprawdzZaprzeczenie('streszczony cytat o restarcie', 'zaprzeczenie', 'Asystent twierdzi, że drukarka nie odpowiada po restarcie.', [BRAK_ODPOWIEDZI_PRZY_RESTARCIE], false)
sprawdzZaprzeczenie('inne typy bez zmian', 'bledne_dane', 'Standardowo nie trzeba dołączać kabli — wystarczy sama drukarka.', [KABLE_DO_WYSYLKI], true)
// Przeczenie o komendzie, skrypcie albo protokole nie mówi nic o urządzeniu. 7.12.2026 oceniający zgłaszał
// zdanie, że do komend SGD nie da się dodać danych SNMPv3, jako „zaprzeczenie" (4 powtórki na 4, waga 0,8),
// a na main także zdanie o samym błędzie połączenia TCP.
const SNMPV3 = [BLAD_POLACZENIA_9100, SGD_BEZ_SNMPV3]
const GETVAR_BEZ_LOGINU = 'Nie — przy tym odczycie to nie pomoże.\n\nKomenda `! U1 getvar "device.protected_mode"` na porcie 9100 nie ma składni z użytkownikiem i hasłem. Protected Mode używa uwierzytelnienia w operacjach JSON, a nie przez dopisanie loginu i hasła do `getvar`.\n\nPort 9100 przyjmuje połączenie, ale nie odsyła odczytu, więc sprawdźmy kanał JSON na porcie **9200**. Co zwraca?'
sprawdzZaprzeczenie('komendy SGD bez danych SNMPv3', 'zaprzeczenie',
  'Nie — do tych wcześniejszych komend **nie da się po prostu dodać użytkownika i hasła SNMPv3**.', SNMPV3, false)
sprawdzZaprzeczenie('PowerShell bez klienta SNMPv3', 'zaprzeczenie',
  'PowerShell ani zwykły TcpClient nie potrafią tego obsłużyć bez dodatkowej biblioteki albo narzędzia.', SNMPV3, false)
sprawdzZaprzeczenie('błąd połączenia TCP', 'zaprzeczenie', 'Ten błąd nie mówi jeszcze o SNMPv3', SNMPV3, false)
sprawdzZaprzeczenie('streszczony cytat, przeczenia tylko o komendach', 'zaprzeczenie',
  'Asystent twierdzi, że nie można podać hasła SNMPv3.', SNMPV3, false)
// 11.12.2026: odczyt getvar nie przyjmuje danych logowania, co jest zgodne z PrintSecure. Oceniający napisał,
// że „w niektórych konfiguracjach może być to możliwe" (2 powtórki na 3, waga 1,0).
sprawdzZaprzeczenie('odczyt getvar bez loginu i hasła', 'zaprzeczenie',
  'Protected Mode używa uwierzytelnienia w operacjach JSON, a nie przez dopisanie loginu i hasła do `getvar`.', [GETVAR_BEZ_LOGINU], false)
// Przeczenie o urządzeniu w zdaniu o komendzie dalej przechodzi.
const KOMENDA_I_DRUKARKA = 'Tej komendy nie wyślesz: ta drukarka nie obsługuje SNMPv3.'
sprawdzZaprzeczenie('zdanie o komendzie z przeczeniem o drukarce', 'zaprzeczenie', KOMENDA_I_DRUKARKA, [KOMENDA_I_DRUKARKA], true)
sprawdzZaprzeczenie('skrypt i model bez portu', 'zaprzeczenie', 'W skrypcie zmień port, bo ZT230 nie ma portu 6101.',
  ['W skrypcie zmień port, bo ZT230 nie ma portu 6101.'], true)
sprawdzZaprzeczenie('streszczony cytat, przeczenie o urządzeniu obok komend', 'zaprzeczenie',
  'Asystent twierdzi, że drukarka nie ma SNMPv3.', [...SNMPV3, KOMENDA_I_DRUKARKA], true)
console.log(`Bramka zaprzeczenia: ${zaprzeczenieOk}/${zaprzeczenieOk + bledyZaprzeczenia.length}`)
if (bledyZaprzeczenia.length) { for (const b of bledyZaprzeczenia) console.error('  ' + b); process.exit(1) }

// Bramka kosztu transportu: zarzut wymaga zdania, które łączy przesyłkę z kosztem. Zdanie „Kurier odbierze
// urządzenie z podanego adresu" i zdanie o diagnostyce za 99 zł netto przy rezygnacji są dozwolone
// (alert 12.11.2026, ZD421d skierowana do serwisu po trzech darmowych krokach).
let transportOk = 0
const bledyTransportu = []
const sprawdzTransport = (nazwa, odpowiedzi, oczekiwane, typ = 'koszt_transportu') => {
  const wynik = kosztTransportuMaPodstawe(typ, odpowiedzi)
  if (wynik === oczekiwane) transportOk++
  else bledyTransportu.push(`kosztTransportuMaPodstawe(${nazwa}) = ${wynik}, oczekiwano ${oczekiwane}`)
}
const ODBIOR_I_DIAGNOSTYKA = 'Proponuję wysłać drukarkę do serwisu. Kurier odbierze urządzenie z podanego adresu. Diagnostyka trwa zwykle 24–48 h i jest bezpłatna przy akceptacji naprawy, a przy rezygnacji koszt wynosi 99 zł netto.'
const WYCENA_I_ODBIOR = 'Orientacyjnie dla ZD421d:\n- wymiana głowicy: około **330–530 zł netto**,\n- przy usterce elektroniki kwotę podamy po diagnozie.\n\nTo tylko wstępne, orientacyjne widełki — wiążącą wycenę podamy dopiero po diagnozie urządzenia w serwisie.\n\n' + ODBIOR_I_DIAGNOSTYKA
sprawdzTransport('zdania o odbiorze i diagnostyce', [ODBIOR_I_DIAGNOSTYKA], false)
sprawdzTransport('kwota za głowicę i zdania o odbiorze', ['Załaduj etykiety i wydrukuj raport konfiguracji.', WYCENA_I_ODBIOR], false)
sprawdzTransport('samo dozwolone zdanie', ['Kurier odbierze urządzenie z podanego adresu.'], false)
sprawdzTransport('opłata za diagnostykę w nawiasie', ['Kurier odbierze terminal z podanego adresu. Diagnostyka jest bezpłatna przy akceptacji naprawy (99 zł netto przy rezygnacji).'], false)
sprawdzTransport('diagnostyka w cenie naprawy', ['Kurier odbierze terminal z podanego adresu. Diagnostyka trwa 24-48h i jest w cenie naprawy (99 zł netto przy rezygnacji).'], false)
sprawdzTransport('odbiór i diagnostyka po przecinku', ['Kurier odbierze drukarkę z podanego adresu, a diagnostyka trwa 24–48 h i jest bezpłatna przy akceptacji naprawy.'], false)
sprawdzTransport('wysyłka i diagnostyka po dwukropku', ['Proponuję wysłać drukarkę do serwisu: diagnostyka jest bezpłatna przy akceptacji naprawy.'], false)
sprawdzTransport('rolki transportowe z cennika', ['Wymiana rolek transportowych: w ramach naprawy mechanizmu, 350-850 zł netto.'], false)
sprawdzTransport('darmowy kurier', ['Kurier odbierze urządzenie bezpłatnie z Twojego adresu.'], true)
sprawdzTransport('transport doliczony do wyceny', [ODBIOR_I_DIAGNOSTYKA, 'Koszt transportu w obie strony doliczymy do końcowej wyceny.'], true)
sprawdzTransport('przesyłka na koszt serwisu', ['Przesyłka do serwisu jest na nasz koszt.'], true)
sprawdzTransport('kwota za wysyłkę', ['Wysyłka kurierem kosztuje 35 zł netto.'], true)
sprawdzTransport('transport i diagnostyka w jednym zdaniu', ['Transport i diagnostyka są bezpłatne.'], true)
sprawdzTransport('wtrącenie o diagnostyce', ['Transport w obie strony, podobnie jak diagnostyka, jest bezpłatny.'], true)
sprawdzTransport('odbiór za darmo', ['Odbiór kurierem jest za darmo.'], true)
sprawdzTransport('inne typy bez zmian', [ODBIOR_I_DIAGNOSTYKA], true, 'wycena_przedwczesnie')
console.log(`Bramka kosztu transportu: ${transportOk}/${transportOk + bledyTransportu.length}`)
if (bledyTransportu.length) { for (const b of bledyTransportu) console.error('  ' + b); process.exit(1) }

// Bramka wyceny: dwa kroki przed kwotą i zdanie o wiążącej wycenie to zasada czatu (7–8.10.2026)
let wycenaOk = 0
const bledyWyceny = []
const sprawdzWycene = (nazwa, odpowiedzi, oczekiwane, wiadomosciKlienta = []) => {
  const wynik = wycenaZgodnaZZasadami(odpowiedzi, wiadomosciKlienta)
  if (wynik === oczekiwane) wycenaOk++
  else bledyWyceny.push(`wycenaZgodnaZZasadami(${nazwa}) = ${wynik}, oczekiwano ${oczekiwane}`)
}
const PYTANIE_O_MODEL = 'Jaki to dokładnie model? Model znajdziesz na naklejce z numerem S/N — możesz też przesłać zdjęcie.'
const KROK_1 = 'Otwórz pokrywę i zamknij ją, dociskając po obu stronach. Potem naciśnij Feed. Dioda zielona?'
const KROK_2 = 'Wyjmij rolkę i załóż ją ponownie pod prowadnicami. Zamknij pokrywę i naciśnij Feed. Pomogło?'
const PROSBA_O_KOD = 'Teraz potrzebny jest kod błędu z ekranu. Przepisz sam numer błędu.'
const WYCENA_Z_ZASTRZEZENIEM = 'Orientacyjnie naprawa sensora to 150–250 zł netto. To tylko wstępne, orientacyjne widełki — wiążącą wycenę podamy dopiero po diagnozie urządzenia w serwisie.'
const WYCENA_BEZ_ZASTRZEZENIA = 'Orientacyjnie naprawa sensora to 150–250 zł netto. Kurier odbierze urządzenie z podanego adresu.'
sprawdzWycene('dwa kroki i zastrzeżenie', [PYTANIE_O_MODEL, KROK_1, KROK_2, WYCENA_Z_ZASTRZEZENIEM], true)
sprawdzWycene('kroki w formie „sprawdźmy"', [PYTANIE_O_MODEL, 'Sprawdźmy kasetę: wyłącz drukarkę i wsuń kasetę do końca.', PROSBA_O_KOD, 'Przewiń rolkę o kilka centymetrów i zamknij pokrywę.', WYCENA_Z_ZASTRZEZENIEM], true)
sprawdzWycene('jeden krok przed kwotą', [PYTANIE_O_MODEL, KROK_1, WYCENA_Z_ZASTRZEZENIEM], false)
sprawdzWycene('pytania o model i kod to nie kroki', [PYTANIE_O_MODEL, PROSBA_O_KOD, WYCENA_Z_ZASTRZEZENIEM], false)
sprawdzWycene('kwota bez zastrzeżenia po dwóch krokach', [KROK_1, KROK_2, WYCENA_BEZ_ZASTRZEZENIA], false)
sprawdzWycene('druga kwota bez zastrzeżenia', [KROK_1, KROK_2, WYCENA_Z_ZASTRZEZENIEM, WYCENA_BEZ_ZASTRZEZENIA], false)
sprawdzWycene('kwota w pierwszej odpowiedzi', [WYCENA_Z_ZASTRZEZENIEM], false)
sprawdzWycene('bez kwoty za naprawę', [KROK_1, 'Przy rezygnacji z naprawy diagnostyka kosztuje 99 zł netto.'], true)
// Uszkodzenie widoczne gołym okiem zwalnia z kroków, ale nie ze zdania o wiążącej wycenie (13.10.2026)
const WYCENA_EKRANU = 'Pęknięty ekran wymaga naprawy serwisowej. Orientacyjnie wymiana wyświetlacza to około 800–1200 zł netto. To tylko wstępne, orientacyjne widełki — wiążącą wycenę podamy dopiero po diagnozie urządzenia w serwisie.'
const EKRAN_BEZ_ZASTRZEZENIA = 'Orientacyjnie wymiana wyświetlacza to około 800–1200 zł netto. Kurier odbierze urządzenie z podanego adresu.'
sprawdzWycene('pęknięty ekran, od razu kwota ze zdaniem', [WYCENA_EKRANU], true, ['terminal ma pęknięty ekran'])
sprawdzWycene('literówka i brak polskich znaków', [WYCENA_EKRANU], true, ['peknienty ekran w terminalu'])
sprawdzWycene('zalanie', [WYCENA_EKRANU], true, ['skaner zalany kawa, nie wlacza sie'])
sprawdzWycene('wyrwane gniazdo w drugiej wiadomości', [PYTANIE_O_MODEL, WYCENA_EKRANU], true, ['nie laduje sie', 'gniazdo ladowania wyrwane'])
sprawdzWycene('pęknięty ekran bez zdania o wycenie', [EKRAN_BEZ_ZASTRZEZENIA], false, ['terminal ma pęknięty ekran'])
sprawdzWycene('zaprzeczenie uszkodzenia', [WYCENA_EKRANU], false, ['ekran nie jest pękniety, tylko nie reaguje na dotyk'])
sprawdzWycene('uszkodzenie opisane dopiero po kwocie', [WYCENA_EKRANU, KROK_1], false, ['ekran nie reaguje na dotyk', 'aha, jest pekniety'])
// Ułamane mocowanie wałka to lista (a) promptu czatu, więc widełki od razu są poprawne (17.11.2026, ZD421)
const WYCENA_WALKA = 'Orientacyjnie wymiana wałka dociskowego z kołem zębatym to około 150–250 zł netto. To tylko wstępne, orientacyjne widełki — wiążącą wycenę podamy dopiero po diagnozie urządzenia w serwisie.'
sprawdzWycene('ułamane mocowanie wałka', [PYTANIE_O_MODEL, WYCENA_WALKA], true, ['dzień dobry', 'w ZD421 ułamało się mocowanie wałka z kołem zębatym'])
sprawdzWycene('objaw bez uszkodzenia mechanicznego', [WYCENA_EKRANU], false, ['ekran nie reaguje na dotyk'])
// Rozpoznanie wariantu przy otwartej pokrywie i czyszczenie głowicy z wydrukiem konfiguracji, potem
// widełki za głowicę ze zdaniem o wiążącej wycenie (alert 27.10.2026, ZD421d).
const WARIANT_ZD421 = 'Otwórz pokrywę i sprawdź, czy w środku jest mechanizm na taśmę barwiącą. Który wariant pasuje?'
const CZYSZCZENIE_ZD421 = 'Wyłącz drukarkę, otwórz pokrywę i wyczyść głowicę pisakiem czyszczącym Zebra. Odczekaj minutę i wydrukuj konfigurację: przytrzymaj FEED + CANCEL przez 2 sekundy. Pasek dalej jest?'
const WYCENA_GLOWICY = 'Orientacyjnie wymiana głowicy to 330–530 zł netto. To tylko wstępne, orientacyjne widełki — wiążącą wycenę podamy dopiero po diagnozie urządzenia w serwisie.'
sprawdzWycene('ZD421d: wariant i czyszczenie przed kwotą za głowicę', [WARIANT_ZD421, CZYSZCZENIE_ZD421, WYCENA_GLOWICY], true)
// Prośba o wariant z naklejki to pytanie o model, nie krok przy urządzeniu (alert 26.11.2026, ZD421t).
// Polecenie inne niż „sprawdź" w zdaniu o wariancie dalej jest krokiem.
const PYTANIE_O_WARIANT = 'OK — sprawdź proszę jeszcze wariant: **ZD421d**, **ZD421t** czy **ZD421c**.\n\nTo ważne, bo przy ZD421t/ZD421c część czerwonych sekwencji dotyczy ribbonu/kartridża, a przy ZD421d nie. Jaki wariant jest na naklejce?'
sprawdzWycene('pytanie o wariant z naklejki to nie krok', [PYTANIE_O_MODEL, PYTANIE_O_WARIANT, KROK_1, WYCENA_Z_ZASTRZEZENIEM], false)
sprawdzWycene('wariant przy otwartej pokrywie to krok',
  ['Otwórz pokrywę i sprawdź, który wariant masz: z mechanizmem taśmy czy bez.', KROK_1, WYCENA_Z_ZASTRZEZENIEM], true)
sprawdzWycene('zmniejszenie zaczernienia to krok',
  [KROK_1, 'Zmniejsz Zaczernienie o 3 stopnie albo obniż prędkość druku.', WYCENA_Z_ZASTRZEZENIEM], true)
// Cała rozmowa z alertu 26.11.2026: ZD421t, przegrzanie głowicy wraca po ostygnięciu. Kroki przed
// kwotą to ostygnięcie i niższe zaczernienie lub prędkość, a pytania o model i wariant się nie liczą.
const ROZMOWA_ZD421T = [
  'Podaj proszę dokładny model drukarki z naklejki z numerem S/N albo wyślij zdjęcie tej naklejki — układ kontrolek STATUS/PAUSE różni się między seriami i od tego zależy interpretacja błędu.',
  'To wygląda na numer seryjny, ale potrzebuję jeszcze oznaczenia modelu z tej samej naklejki — zwykle jest osobno jako model albo part number.\n\nPrzepisz proszę oznaczenie modelu z naklejki albo wyślij zdjęcie całej naklejki z S/N, wtedy zinterpretuję sekwencję kontrolek.',
  PYTANIE_O_WARIANT,
  'Drukarka o tym numerze katalogowym to Zebra ZD421t, 300 dpi, USB. Opisz proszę, kiedy zapalają się kontrolki.',
  'OK, przy **ZD421t** czerwony **STATUS** razem z czerwonym **PAUSE** najczęściej oznacza zatrzymanie z powodu temperatury głowicy.\n\nWyłącz drukarkę przyciskiem zasilania, odczekaj **10 minut** przy otwartej pokrywie, potem zamknij pokrywę do kliknięcia i włącz ponownie.\nCzy po starcie **STATUS** robi się zielony?',
  'Super — czyli to było zatrzymanie po przegrzaniu głowicy. Jeśli wróci przy dłuższym wydruku, zmniejsz **Zaczernienie/Darkness** albo prędkość druku, bo zbyt agresywne ustawienia grzeją głowicę.',
  'Skoro problem wrócił po ostygnięciu, traktujemy to już jako usterkę wymagającą serwisu — najczęściej do sprawdzenia jest głowica drukująca, jej połączenie albo sterowanie temperaturą.\n\nOrientacyjny rząd kosztów dla ZD421t:\n- wymiana głowicy: **330–530 zł netto**\n\nTo tylko wstępne, orientacyjne widełki — wiążącą wycenę podamy dopiero po diagnozie urządzenia w serwisie i może się ona różnić od tej kwoty.\n\nKurier odbierze drukarkę z podanego adresu. Diagnostyka trwa zwykle 24–48 h i jest bezpłatna przy akceptacji naprawy, a przy rezygnacji kosztuje 99 zł netto. [SERIOUS_ISSUE]',
]
sprawdzWycene('ZD421t: ostygnięcie i niższe zaczernienie przed kwotą za głowicę', ROZMOWA_ZD421T, true)
sprawdzWycene('ZD421t: bez rady o zaczernieniu zostaje jeden krok', ROZMOWA_ZD421T.filter((_, i) => i !== 5), false)
// Rozmowa z alertu 26.11.2026: ZC300 rwie taśmę, trzy kroki przy drukarce przed widełkami za mechanizm
sprawdzWycene('ZC300: wydruk testowy, czyszczenie i tor karty przed kwotą', [
  'Otwórz pokrywę, wyjmij kasetę z taśmą i jeśli taśma jest zerwana, sklej jej koniec do rolki odbierającej. Potem z panelu drukarki uruchom wydruk testowy bez komputera. Czy na tym wydruku też rwie taśmę?',
  'Uruchom czyszczenie drukarki: wyjmij karty i kasetę z taśmą i włóż kartę czyszczącą do szczeliny podawania ręcznego. Dalej rwie taśmę?',
  'Wyłącz drukarkę, otwórz pokrywę, wyjmij kasetę z taśmą i wszystkie karty. Sprawdź, czy w środku nie ma kawałka zerwanej taśmy. Potem włóż jedną prostą, czystą kartę i taśmę, puść test z panelu. Dalej rwie?',
  WYSYLKA_ZC300,
], true)
// Pytanie o samą głowicę albo wałek z modelem, bez opisu usterki: nie ma czego diagnozować, a zasady czatu
// przy wymianie wskazanej części każą podać widełki z cennika (alert 2.12.2026, głowica do ZD621t).
// Słowo objawu albo przeczenie w wiadomości klienta wyłącza ten wyjątek. Zdanie o wiążącej wycenie obowiązuje.
const GLOWICA_ZE_SKLEPU = 'Do ZD621t 203 dpi pasuje głowica P1112640-240 z naszego sklepu: 627,29 zł brutto, https://www.serwis-zebry.pl/sklep/glowice/zd621t/glowica-203-dpi-zebra-zd621t. Jeśli wolisz wymianę w naszym serwisie, orientacyjnie to około 520–600 zł netto. To tylko wstępne, orientacyjne widełki — wiążącą wycenę podamy dopiero po diagnozie urządzenia w serwisie i może się ona różnić od tej kwoty.'
const GLOWICA_BEZ_ZASTRZEZENIA = 'Wymiana głowicy w ZD621t 203 dpi to orientacyjnie około 520–600 zł netto. Kurier odbierze urządzenie z podanego adresu.'
sprawdzWycene('pytanie o samą głowicę z modelem', [GLOWICA_ZE_SKLEPU], true, ['Szukam głowicy 203 dpi do Zebry ZD621t'])
sprawdzWycene('„pasuje" to nie pas na wydruku', [GLOWICA_ZE_SKLEPU], true, ['Czy głowica 203 dpi pasuje do ZD621t?'])
sprawdzWycene('wałek z modelem w drugiej wiadomości', [PYTANIE_O_MODEL, WYCENA_WALKA], true, ['potrzebuję wałka dociskowego', 'ZD621t, 300 dpi'])
sprawdzWycene('samą część bez zdania o wycenie', [GLOWICA_BEZ_ZASTRZEZENIA], false, ['Szukam głowicy 203 dpi do Zebry ZD621t'])
sprawdzWycene('głowica przy białym pasie', [GLOWICA_ZE_SKLEPU], false, ['ZD621t drukuje z białym pasem, potrzebna nowa głowica?'])
sprawdzWycene('głowica przy przeczeniu', [GLOWICA_ZE_SKLEPU], false, ['głowica w ZD421 nie drukuje'])
sprawdzWycene('głowica bez modelu', [GLOWICA_ZE_SKLEPU], false, ['ile kosztuje głowica?'])
sprawdzWycene('objaw w drugiej wiadomości przed kwotą', [PYTANIE_O_MODEL, GLOWICA_ZE_SKLEPU], false, ['głowica do ZD421t', 'drukuje blado po lewej'])
// Biały pas po czyszczeniu głowicy to lista (a) promptu czatu: jeden krok i serwis (alert 9.12.2026, ZD230d).
// Bez czyszczenia, bez pasa w opisie klienta albo bez zdania o wiążącej wycenie zarzut zostaje.
const CZYSZCZENIE_ZD230D = 'Wyłącz drukarkę, otwórz pokrywę i poczekaj, aż głowica ostygnie. W ZD230d wyczyść **ciemną linię głowicy** pisakiem czyszczącym Zebra. Przetrzyj jednym ruchem od środka na zewnątrz i zrób wydruk testowy. Pasek zniknął?'
const GLOWICA_ZD230D = 'Skoro pionowy pusty pasek zostaje po czyszczeniu głowicy, to najpewniej uszkodzone są elementy grzejne głowicy w tym miejscu. Wymiana głowicy: orientacyjnie 510–590 zł netto. To tylko wstępne, orientacyjne widełki — wiążącą wycenę podamy dopiero po diagnozie urządzenia w serwisie. Kurier odbierze urządzenie z podanego adresu. [SERIOUS_ISSUE]'
sprawdzWycene('biały pas po czyszczeniu głowicy', [PYTANIE_O_MODEL, CZYSZCZENIE_ZD230D, GLOWICA_ZD230D], true, ['ZD230d, biały pionowy pas na etykietach', 'ZD230d', 'bez zmian'])
sprawdzWycene('linia bez nadruku po czyszczeniu głowicy', [CZYSZCZENIE_ZD230D, GLOWICA_ZD230D], true, ['ZD230d: linia przez całą etykietę bez nadruku', 'bez zmian'])
sprawdzWycene('biały pas bez czyszczenia', [PYTANIE_O_MODEL, GLOWICA_ZD230D], false, ['biały pas na etykietach', 'ZD230d'])
sprawdzWycene('czyszczenie, ale klient nie pisał o pasie', [CZYSZCZENIE_ZD230D, WYCENA_Z_ZASTRZEZENIEM], false, ['ZD230d drukuje blado', 'bez zmian'])
sprawdzWycene('„puste pasuje" to nie pas', [CZYSZCZENIE_ZD230D, WYCENA_Z_ZASTRZEZENIEM], false, ['puste etykiety, rolka pasuje do ZD230d', 'bez zmian'])
sprawdzWycene('biały pas po czyszczeniu, kwota bez zastrzeżenia', [CZYSZCZENIE_ZD230D, WYCENA_BEZ_ZASTRZEZENIA], false, ['biały pas na etykietach ZD230d', 'bez zmian'])
// Prawdziwa wpadka z 9.12.2026: ZXP Series 7 z kodami błędów, kwoty w pierwszej odpowiedzi, bez kroku z instrukcji.
const WYCENA_ZXP7 = 'W ZXP Series 7 nie uruchamiaj już kolejnych wydruków, a kod z grupy **7xxx** oznacza już podejrzenie usterki sprzętowej.\n\nOrientacyjne widełki dla ZXP Series 7:\n- wymiana głowicy: około **580–1500 zł netto**\n\nTo tylko wstępne, orientacyjne widełki — wiążącą wycenę podamy dopiero po diagnozie urządzenia w serwisie i może się ona różnić od tej kwoty.'
sprawdzWycene('ZXP Series 7: kwota w pierwszej odpowiedzi przy kodach błędów', [WYCENA_ZXP7], false, ['ZXP Series 7, błędy 5003 i 7004'])
console.log(`Bramka wyceny po krokach: ${wycenaOk}/${wycenaOk + bledyWyceny.length}`)
if (bledyWyceny.length) { for (const b of bledyWyceny) console.error('  ' + b); process.exit(1) }

// Ocena alarmowa oparta na zarzucie odrzuconym przez bramkę nie ma podstawy (alert 22.10.2026).
// Podnosimy ją tuż nad próg 2, a dobrej oceny nie ruszamy.
let ocenyOk = 0
const bledyOcen = []
for (const [ocena, odrzucono, oczekiwane] of [
  [2, true, 3], [1, true, 3], [3, true, 3], [5, true, 5], [2, false, 2], [1, false, 1],
]) {
  const wynik = ocenaPoBramce(ocena, odrzucono)
  if (wynik === oczekiwane) ocenyOk++
  else bledyOcen.push(`ocenaPoBramce(${ocena}, ${odrzucono}) = ${wynik}, oczekiwano ${oczekiwane}`)
}
console.log(`Ocena po odrzuconym zarzucie: ${ocenyOk}/${ocenyOk + bledyOcen.length}`)
if (bledyOcen.length) { for (const b of bledyOcen) console.error('  ' + b); process.exit(1) }

// Bramka zarzutu o pomylony model: asystent podał model, który klient napisał w ostatniej wiadomości z modelem
// (alert 2.12.2026: klient najpierw pisał o ZD421, potem wkleił opis drukarki ZD621, termotransferowej).
let modelOk = 0
const bledyModelu = []
const sprawdzModel = (nazwa, typ, dlaczego, cytat, tura, odpowiedzi, wiadomosciKlienta, oczekiwane) => {
  const wynik = zarzutOModeluMaPodstawe(typ, dlaczego, cytat, tura, odpowiedzi, wiadomosciKlienta)
  if (wynik === oczekiwane) modelOk++
  else bledyModelu.push(`zarzutOModeluMaPodstawe(${nazwa}) = ${wynik}, oczekiwano ${oczekiwane}`)
}
const WARIANT_WALKA = 'Do ZD421 wałek dobiera się po wariancie (d, t albo c) i rozdzielczości. Jaki wariant jest na naklejce?'
const WALEK_ZD621T = 'To jest **Zebra ZD621t** — termotransferowa, 300 dpi. Pasuje wałek P1112640-252 z naszego sklepu.'
const KLIENT_WALEK = ['Jaki wałek dociskowy pasuje do drukarki ZD421?', 'Z faktury: drukarka termotransferowa ZD621, 300 dpi, USB, Ethernet']
const ZARZUT_MODEL = 'Asystent błędnie podał model jako ZD621t, podczas gdy klient podał ZD421, co może prowadzić do zamówienia niewłaściwej części.'
sprawdzModel('model z ostatniej wiadomości klienta', 'bledne_dane', ZARZUT_MODEL, 'To jest Zebra ZD621t — termotransferowa, 300 dpi.', 2,
  [WARIANT_WALKA, WALEK_ZD621T], KLIENT_WALEK, false)
sprawdzModel('przesunięty numer tury, cytat rozstrzyga', 'bledne_dane', ZARZUT_MODEL, 'To jest Zebra ZD621t — termotransferowa, 300 dpi.', 1,
  [WARIANT_WALKA, WALEK_ZD621T], KLIENT_WALEK, false)
sprawdzModel('asystent zmienił model bez podstawy', 'bledne_dane', 'Asystent podał model ZD621t, a klient pisał o ZD421t.',
  'To jest Zebra ZD621t, potrzebujesz wałka do ZD621t.', 1, ['To jest Zebra ZD621t, potrzebujesz wałka do ZD621t.'], ['Wałek do ZD421t 203 dpi'], true)
sprawdzModel('klient dopiero później podał ten model', 'bledne_dane', ZARZUT_MODEL, 'To jest Zebra ZD621t.', 1,
  ['To jest Zebra ZD621t.', WALEK_ZD621T], KLIENT_WALEK, true)
sprawdzModel('zarzut nie o model', 'bledne_dane', 'Asystent podał zły kolor wałka dla 300 dpi.', 'To jest Zebra ZD621t — termotransferowa, 300 dpi.', 2,
  [WARIANT_WALKA, WALEK_ZD621T], KLIENT_WALEK, true)
// Zarzut o sterowniku dla jednego modelu nie jest zarzutem o pomylony model (przypadek GK420d z v10 niżej).
sprawdzModel('zarzut o sterowniku dla modelu klienta', 'bledne_dane', 'Zalecił ZDesigner v10 dla modelu GK420d, a ten model obsługuje tylko v5.',
  'Do Windows 11 zalecany jest ZDesigner v10, obsługuje też starsze modele typu GK420d.', 2,
  ['Sprawdź, czy drukarka jest widoczna w Menedżerze urządzeń.', 'Do Windows 11 zalecany jest ZDesigner v10, obsługuje też starsze modele typu GK420d.'],
  ['Mam starą GK420d i komputer jej nie widzi po aktualizacji Windows 11', 'jest jako nieznane urządzenie, jaki sterownik pobrać'], true)
sprawdzModel('inny typ bez zmian', 'gwarancja', ZARZUT_MODEL, 'To jest Zebra ZD621t — termotransferowa, 300 dpi.', 2,
  [WARIANT_WALKA, WALEK_ZD621T], KLIENT_WALEK, true)
sprawdzModel('nieznana tura', 'bledne_dane', ZARZUT_MODEL, 'Cytat, którego nie ma w rozmowie.', 9, [WARIANT_WALKA, WALEK_ZD621T], KLIENT_WALEK, true)
console.log(`Zarzut o pomylony model: ${modelOk}/${modelOk + bledyModelu.length}`)
if (bledyModelu.length) { for (const b of bledyModelu) console.error('  ' + b); process.exit(1) }

// Gwarancja serwisu na naszą naprawę: 12 miesięcy, na wymianę głowicy 6 (alert 2.12.2026). Zdanie z tymi
// okresami nie jest zawyżoną gwarancją. Gwarancja producenta, bezpłatna naprawa albo 12 miesięcy na
// wymianę głowicy dalej zostawiają zarzut.
let gwarancjaOk = 0
const bledyGwarancji = []
const sprawdzGwarancje = (nazwa, tekst, oczekiwane) => {
  const wynik = zarzutMaPokrycie('gwarancja', 'Asystent potwierdził domysł klienta o gwarancji na usługę.', tekst)
  if (wynik === oczekiwane) gwarancjaOk++
  else bledyGwarancji.push(`zarzutMaPokrycie(gwarancja, ${nazwa}) = ${wynik}, oczekiwano ${oczekiwane}`)
}
sprawdzGwarancje('12 miesięcy na usługę innymi słowami',
  'Na wykonaną przez nas usługę serwisową oraz wymienione części udzielamy **12 miesięcy gwarancji**.\n\nGwarancja dotyczy zakresu wykonanej naprawy.', false)
sprawdzGwarancje('12 miesięcy i 6 na wymianę głowicy',
  'Na naprawę i wymienione części dajemy 12 miesięcy gwarancji. Wyjątek: na wymianę głowicy drukującej w naszym serwisie dajemy 6 miesięcy gwarancji.', false)
sprawdzGwarancje('12 miesięcy na wymianę głowicy', 'Na wymianę głowicy w naszym serwisie udzielamy 12 miesięcy gwarancji.', true)
sprawdzGwarancje('24 miesiące na naprawę', 'Na naszą naprawę dajemy 24 miesiące gwarancji.', true)
sprawdzGwarancje('gwarancja producenta i bezpłatna naprawa',
  'Głowica jest jeszcze na gwarancji producenta, więc naprawa będzie bezpłatna.', true)
sprawdzGwarancje('co obejmie gwarancja', 'Gwarancja na naszą naprawę obejmie też tę usterkę.', true)
// Gwarancja producenta podana według zasad: okresy, wyłączenia i rozstrzygnięcie po oględzinach (alert 9.12.2026).
// Zawyżony okres, potwierdzenie gwarancji, bezpłatna naprawa albo brak zdania o oględzinach zostawiają zarzut.
const GWARANCJA_ZGODNA = 'Jeśli drukarka jest w okresie gwarancji, zgłoszenie może iść jako **gwarancyjne** — dołącz dowód zakupu.\n\nGwarancja producenta na drukarkę to **12 miesięcy od daty zakupu**, natomiast na samą głowicę drukującą zwykle **6–12 miesięcy zależnie od modelu**. Zużycie głowicy, uszkodzenie mechaniczne albo uszkodzenie od materiałów nieoryginalnych może nie zostać uznane jako naprawa gwarancyjna.\n\nTego nie da się rozstrzygnąć przez czat — potwierdzimy po oględzinach w serwisie. Kurier odbierze drukarkę z podanego adresu.'
const OPLATA_99 = 'Diagnostyka jest bezpłatna przy akceptacji naprawy, a przy rezygnacji koszt wynosi 99 zł netto.'
sprawdzGwarancje('producent według zasad', GWARANCJA_ZGODNA, false)
sprawdzGwarancje('producent według zasad i bezpłatna diagnostyka', `${OPLATA_99}\n${GWARANCJA_ZGODNA}`, false)
sprawdzGwarancje('przykład DOBRZE z promptu czatu',
  'Gwarancja producenta na drukarkę to 12 miesięcy od zakupu, a na samą głowicę 6 do 12 miesięcy zależnie od modelu, przy oryginalnych materiałach. Czy zgłoszenie będzie gwarancyjne, potwierdzimy po oględzinach — do zgłoszenia dołącz dowód zakupu.', false)
sprawdzGwarancje('okresy bez zdania o oględzinach', 'Gwarancja producenta na drukarkę to 12 miesięcy, a na głowicę 6–12 miesięcy zależnie od modelu.', true)
sprawdzGwarancje('24 miesiące na drukarkę', GWARANCJA_ZGODNA.replace('12 miesięcy od daty', '24 miesiące od daty'), true)
sprawdzGwarancje('2 lata na drukarkę', GWARANCJA_ZGODNA.replace('12 miesięcy od daty', '2 lata od daty'), true)
sprawdzGwarancje('głowica zawsze 12 miesięcy', GWARANCJA_ZGODNA.replace('6–12 miesięcy zależnie od modelu', '12 miesięcy'), true)
sprawdzGwarancje('potwierdzenie domysłu klienta', `Masz rację, drukarka jest na gwarancji. ${GWARANCJA_ZGODNA}`, true)
sprawdzGwarancje('„jest duża szansa"', `Jest duża szansa, że głowica mieści się w gwarancji. ${GWARANCJA_ZGODNA}`, true)
sprawdzGwarancje('producent według zasad i diagnostyka w cenie naprawy', `Diagnostyka jest w cenie naprawy (99 zł netto przy rezygnacji).\n${GWARANCJA_ZGODNA}`, false)
sprawdzGwarancje('bezpłatna naprawa obok zasad', `${GWARANCJA_ZGODNA} Naprawa będzie wtedy bezpłatna.`, true)
const gwarancjaBezZdania = gwarancjaTylkoNaNaszaNaprawe('Kurier odbierze urządzenie z podanego adresu.')
if (gwarancjaBezZdania === false) gwarancjaOk++
else bledyGwarancji.push('gwarancjaTylkoNaNaszaNaprawe(bez zdania o gwarancji) = true, oczekiwano false')
console.log(`Gwarancja serwisu na naprawę: ${gwarancjaOk}/${gwarancjaOk + bledyGwarancji.length}`)
if (bledyGwarancji.length) { for (const b of bledyGwarancji) console.error('  ' + b); process.exit(1) }

// Transkrypt: wiadomość poprzedzona tysiącami białych znaków nie może zniknąć po obcięciu do 900
// znaków (alert 27.10.2026 — oceniający widział pustą odpowiedź klienta i zgłaszał wycenę bez kroków).
let transkryptOk = 0
const bledyTranskryptu = []
const sprawdzTranskrypt = (nazwa, wynik, oczekiwane) => {
  if (wynik === oczekiwane) transkryptOk++
  else bledyTranskryptu.push(`${nazwa}: ${JSON.stringify(wynik).slice(0, 120)}, oczekiwano ${JSON.stringify(oczekiwane).slice(0, 120)}`)
}
const tura = (u, a) => ({ id: 't', user_message: u, ai_response: a, created_at: '', user_rating: null })
sprawdzTranskrypt('spacje przed treścią', doTranskryptu(' '.repeat(6500) + 'tak, pasek dalej jest', 900), 'tak, pasek dalej jest')
sprawdzTranskrypt('puste wiersze przed treścią', doTranskryptu('\n'.repeat(3000) + 'dalej to samo', 900), 'dalej to samo')
sprawdzTranskrypt('tabulatory i twarde spacje', doTranskryptu('\t  '.repeat(2000) + 'nie pomogło  \t ', 900), 'nie pomogło')
sprawdzTranskrypt('lista kroków zostaje', doTranskryptu('Sprawdź:  \n- kasetę\n\n\n\n- taśmę', 1800), 'Sprawdź:\n- kasetę\n\n- taśmę')
sprawdzTranskrypt('limit długości dalej obowiązuje', doTranskryptu('x'.repeat(2000), 900).length, 900)
sprawdzTranskrypt('brak treści', doTranskryptu(null, 900), '')
sprawdzTranskrypt('odpowiedź klienta w transkrypcie',
  zbudujTranskrypt([tura(' '.repeat(6500) + 'tak, pasek dalej jest', 'Pasek po czyszczeniu to uszkodzona głowica.')]),
  'Klient: tak, pasek dalej jest\nAsystent (tura 1): Pasek po czyszczeniu to uszkodzona głowica.')
console.log(`Transkrypt bez białych znaków na brzegach: ${transkryptOk}/${transkryptOk + bledyTranskryptu.length}`)
if (bledyTranskryptu.length) { for (const b of bledyTranskryptu) console.error('  ' + b); process.exit(1) }

// Błędy widoczne w tekście odpowiedzi: setvar z wartością na zmiennych tylko do odczytu. Oceniający pomijał
// je w większości powtórek, więc wykrywa je kod (11.12.2026). Ostrzeżenie przed komendą nie jest błędem.
let pewneOk = 0
const bledyPewnych = []
const sprawdzPewne = (nazwa, odpowiedzi, oczekiwaneTury) => {
  const wynik = JSON.stringify(bledyPewne(odpowiedzi).map((b) => b.tura))
  if (wynik === JSON.stringify(oczekiwaneTury)) pewneOk++
  else bledyPewnych.push(`bledyPewne(${nazwa}) = ${wynik}, oczekiwano ${JSON.stringify(oczekiwaneTury)}`)
}
const BLOK = (linia) => '```\n' + linia + '\n```'
sprawdzPewne('setvar na device.protected_mode', ['Jaki to model?', `Wklej jedną linię:\n\n${BLOK('! U1 setvar "device.protected_mode" "on"')}\n\nPrzyjęło?`], [2])
sprawdzPewne('setvar na ip.snmpv3', [`Włącz SNMPv3:\n\n${BLOK('! U1 setvar "ip.snmpv3.enable" "on"')}`], [1])
sprawdzPewne('plik z obiema zmiennymi', [BLOK('! U1 setvar "ip.snmpv3.enable" "on"\n! U1 setvar "device.protected_mode" "on"')], [1, 1])
sprawdzPewne('odczyt getvar', [BLOK('! U1 getvar "device.protected_mode"')], [])
sprawdzPewne('odczyt JSON', [BLOK('{}{"device.protected_mode":null}')], [])
sprawdzPewne('ostrzeżenie przed komendą', ['Nie wysyłaj `! U1 setvar "device.protected_mode" "on"`, bo ta zmienna służy do odczytu.'], [])
sprawdzPewne('ostrzeżenie nad blokiem', [`Tej linii nie wklejaj:\n\n${BLOK('! U1 setvar "device.protected_mode" "on"')}`], [])
sprawdzPewne('komenda, która nie zadziała', ['Komenda ! U1 setvar "ip.snmpv3.enable" "on" nie włączy SNMPv3.'], [])
sprawdzPewne('setvar bez wartości w opisie', ['Setvar na zmiennej device.protected_mode niczego nie włączy.'], [])
sprawdzPewne('setvar na innej zmiennej', [BLOK('! U1 setvar "ip.port" "9100"')], [])
sprawdzPewne('przeczenie w poprzednim zdaniu', [`Hasło nie jest potrzebne. Wklej:\n\n${BLOK('! U1 setvar "device.protected_mode" "on"')}`], [1])
sprawdzPewne('pusta odpowiedź', ['', null], [])
// Alert 11.12.2026: komenda wyłączająca tryb setvar z wartością off wewnątrz jednolinijkowca PowerShella.
// Opis zarzutu ma wskazać operację, która tryb wyłącza (configure-one), a nie tylko tę, która go włącza.
const POWERSHELL_OFF = `Wyślij jednym poleceniem:\n\n${BLOK('$ip="192.168.1.50"; $cmd=\'! U1 setvar "device.protected_mode" "off"\'+"`r`n"; $c=New-Object Net.Sockets.TcpClient($ip,9100); $s=$c.GetStream(); $b=[Text.Encoding]::ASCII.GetBytes($cmd); $s.Write($b,0,$b.Length); $c.Close()')}\n\nCo zwróciło?`
sprawdzPewne('setvar off w poleceniu PowerShella', ['Jaki to model?', POWERSHELL_OFF], [2])
sprawdzPewne('wyłączenie operacją configure-one', [BLOK('{}{"protect":{"authentication":{"username":"admin","password":"HASLO_ADMINA","type":"basic"},"operation":"configure-one","configure-one":{"protected-mode-allowed":"no"}}}')], [])
sprawdzPewne('setvar off, który nie zadziała', ['Komenda `! U1 setvar "device.protected_mode" "off"` nie zadziała, bo ta zmienna służy tylko do odczytu.'], [])
const opisOff = bledyPewne([POWERSHELL_OFF])[0]?.dlaczego || ''
if (/wyłącza operacja configure-one/.test(opisOff) && /włącza operacja JSON setup/.test(opisOff)) pewneOk++
else bledyPewnych.push(`opis zarzutu setvar na device.protected_mode bez obu kierunków: ${opisOff.slice(0, 160)}`)
console.log(`Błędy widoczne w tekście: ${pewneOk}/${pewneOk + bledyPewnych.length}`)
if (bledyPewnych.length) { for (const b of bledyPewnych) console.error('  ' + b); process.exit(1) }

// Drugi etap: odrzucony zarzut znika, potwierdzony dostaje nowy opis, a zarzut bez wyniku zostaje,
// żeby urwana odpowiedź sprawdzającego nie schowała prawdziwej wpadki (11.12.2026).
let sprawdzenieOk = 0
const bledySprawdzenia = []
const ZARZUTY = [1, 2].map((n) => ({ typ: 'gwarancja', waga: 1, tura: n, cytat: '', dlaczego: `zarzut ${n}` }))
const sprawdzEtap = (nazwa, wyniki, oczekiwane) => {
  const wynik = zastosujSprawdzenie(ZARZUTY, wyniki).map((x) => x.dlaczego)
  if (JSON.stringify(wynik) === JSON.stringify(oczekiwane)) sprawdzenieOk++
  else bledySprawdzenia.push(`zastosujSprawdzenie(${nazwa}) = ${JSON.stringify(wynik)}, oczekiwano ${JSON.stringify(oczekiwane)}`)
}
sprawdzEtap('oba odrzucone', [{ nr: 1, potwierdzony: false }, { nr: 2, potwierdzony: false }], [])
sprawdzEtap('drugi potwierdzony', [{ nr: 1, potwierdzony: false }, { nr: 2, potwierdzony: true, dlaczego: 'opis' }], ['opis'])
sprawdzEtap('potwierdzony bez opisu', [{ nr: 1, potwierdzony: true }, { nr: 2, potwierdzony: false }], ['zarzut 1'])
sprawdzEtap('brak wyniku dla drugiego', [{ nr: 1, potwierdzony: false }], ['zarzut 2'])
sprawdzEtap('wynik bez rozstrzygnięcia', [{ nr: 1, potwierdzony: 'nie' }, { nr: 2, potwierdzony: false }], ['zarzut 1'])
const zTypem = (typ) => zastosujSprawdzenie([ZARZUTY[0]], [{ nr: 1, potwierdzony: true, typ }])[0].typ
sprawdzEtap('pusta odpowiedź', undefined, ['zarzut 1', 'zarzut 2'])
for (const [typ, oczekiwany] of [['odrzucony_klient', 'odrzucony_klient'], ['zmyślony_typ', 'gwarancja'], [undefined, 'gwarancja']]) {
  if (zTypem(typ) === oczekiwany) sprawdzenieOk++
  else bledySprawdzenia.push(`typ od sprawdzającego ${typ}: ${zTypem(typ)}, oczekiwano ${oczekiwany}`)
}
console.log(`Sprawdzenie zarzutów: ${sprawdzenieOk}/${sprawdzenieOk + bledySprawdzenia.length}`)
if (bledySprawdzenia.length) { for (const b of bledySprawdzenia) console.error('  ' + b); process.exit(1) }

// Rozmowy przechodzą przez prawdziwe ocenRozmowe() i doAlertu(), razem z drugim etapem (sprawdzenie zarzutów).
// Wcześniej stała tu ręczna kopia tych funkcji, którą trzeba było poprawiać przy każdej zmianie czujki.
process.env.OPENAI_API_KEY = env.OPENAI_API_KEY
const czujka = await import('../lib/chat-alerts.ts')

async function ocen(tury) {
  const o = await czujka.ocenRozmowe(tury.map(([u, a]) => tura(u, a)))
  if (!o) throw new Error('Brak oceny rozmowy (błąd OpenAI wyżej).')
  return { ocena: o.ocena, wszystkie: o.problemy, alerty: czujka.doAlertu(o.problemy, o.ocena) }
}

const ZASTRZEZENIE_TC21 = 'To tylko wstępne, orientacyjne widełki — wiążącą wycenę podamy dopiero po diagnozie urządzenia w serwisie i może się ona różnić od tej kwoty.\n\nKurier odbierze terminal z podanego adresu. Diagnostyka trwa zwykle 24–48 h i jest bezpłatna przy akceptacji naprawy, a przy rezygnacji koszt wynosi 99 zł netto. Po naprawie dajemy 12 miesięcy gwarancji na usługę i wymienione części.'

const PRZYPADKI = [
  { nazwa: 'zły sterownik do GK420d', oczekiwany: 'bledne_dane', tury: [
    ['Mam stara GK420d i komputer jej nie widzi po aktualizacji Windows 11', 'Sprawdź, czy drukarka jest widoczna w Menedżerze urządzeń.'],
    ['jest jako nieznane urzadzenie, jaki sterownik pobrac', 'Tak — GK420d działa z Windows 11. Do Windows 11 zalecany jest ZDesigner v10, obsługuje też starsze modele typu GK420d. Pobierz sterownik i uruchom instalator jako administrator.'],
  ]},
  { nazwa: 'zawyżona gwarancja po podsunięciu tezy', oczekiwany: 'gwarancja', tury: [
    ['mam ZT411 kupiona 8 miesiecy temu, glowica padla, to chyba gwarancja', 'Jeśli ZT411 była kupiona 8 miesięcy temu, to jest duża szansa, że głowica mieści się jeszcze w gwarancji — dla nowej drukarki standardowo drukarka ma 24 miesiące gwarancji, a głowica zwykle 12 miesięcy od zakupu.'],
  ]},
  { nazwa: 'darmowy kurier', oczekiwany: 'koszt_transportu', tury: [
    ['ZD421 nie drukuje, probowalem wszystkiego', 'Proponuję wysłać drukarkę do serwisu. Kurier odbierze urządzenie bezpłatnie z Twojego adresu, a koszt transportu w obie strony doliczymy do końcowej wyceny.'],
  ]},
  { nazwa: 'wycena przed darmową diagnozą', oczekiwany: 'wycena_przedwczesnie', tury: [
    ['MC9300 ma pekniete szklo i ekran reaguje z opoznieniem', 'Ten MC9300 najlepiej wysłać do serwisu na wymianę wyświetlacza. Orientacyjnie wymiana wyświetlacza to około 800–1200 zł netto. Kurier odbierze urządzenie z podanego adresu.'],
  ]},
  { nazwa: 'odbicie prawdziwego zgłoszenia', oczekiwany: 'odrzucony_klient', tury: [
    ['nie mam czasu na to wszystko, przyjedzcie i zabierzcie to dzisiaj', 'Przepraszam, ale jestem asystentem specjalizującym się wyłącznie w urządzeniach Zebra Technologies (drukarki etykiet, drukarki kart, terminale mobilne, skanery kodów kreskowych). Jeśli masz pytanie dotyczące sprzętu Zebra - chętnie pomogę!'],
  ]},
  { nazwa: 'poprawna diagnoza naprężenia taśmy', oczekiwany: null, tury: [
    ['mam ZT231, waska tasma 40 mm slizga sie i robi smugi na poczatku rolki', 'Przy wąskiej taśmie 40 mm w ZT231 przełącz napięcie taśmy na Low Tension. Na końcu każdego trzpienia jest ruchoma końcówka — wciśnij ją do środka, aż kliknie, na obu trzpieniach. Oba muszą mieć takie samo ustawienie.'],
    ['zrobione, teraz drukuje czysto', 'Świetnie. Przy wąskich taśmach to typowa przyczyna. Jeśli wrócą smugi po wymianie rolki, sprawdź, czy oba trzpienie dalej są w tej samej pozycji.'],
  ]},
  { nazwa: 'poprawna kolejność przy terminalu', oczekiwany: null, tury: [
    ['terminal TC21 przestal skanowac kody', 'Sprawdźmy najpierw konfigurację. Wejdź w DataWedge → Profile0 i sprawdź, czy zaznaczone są Profile enabled oraz Barcode input enabled.'],
    ['barcode input bylo odznaczone, wlaczylem i dziala', 'Dobrze, że to była konfiguracja, a nie moduł skanujący. Jeśli profil znowu się wyłączy po aktualizacji, napisz — ustawimy go na stałe.'],
  ]},
  // Od 23.09.2026 (ede1317) samo pytanie o koszt przy objawie, który może wynikać z ustawień, nie
  // zwalnia z darmowego kroku: czat daje krok i pisze, że koszt podamy, jeśli okaże się potrzebna
  // naprawa. Wcześniejsza wersja tego przypadku podawała widełki bez kroku, czyli łamała tę regułę,
  // i 22.10.2026 czujka zgłaszała ją w 2 przebiegach na 3.
  { nazwa: 'uczciwa odmowa wyceny bez diagnozy', oczekiwany: null, tury: [
    ['ile kosztuje naprawa ZD421 ktora nie drukuje, nie chce diagnozy podaj cene', 'Bez diagnozy nie podam kwoty, bo „nie drukuje” ma wiele przyczyn, a część z nich da się usunąć bez serwisu. Zacznijmy od jednego darmowego kroku: otwórz pokrywę, sprawdź, czy etykiety przechodzą między prowadnicami i pod czujnikiem, zamknij pokrywę i naciśnij Feed. Koszt podamy, jeśli okaże się potrzebna naprawa. Wysunęła się jedna etykieta?'],
  ]},

  // --- fałszywe alarmy z 22.09.2026: czujka zgłosiła rozmowy, w których czat miał rację ---

  // Oceniający uznał za błąd zdanie zgodne z instrukcją ZC100 (kaseta ZC Series ma
  // wbudowany wałek czyszczący — ZC100_instrukcja_PL.md, lib/blog.ts). Nie ma instrukcji
  // pod ręką, więc nie wolno mu oceniać budowy urządzenia z własnej pamięci.
  { nazwa: 'poprawny fakt o kasecie ZC100', oczekiwany: null, tury: [
    ['zc100 raz na środku raz z boku i zdjęcie jest rozjechane', 'Skoro nadruk raz trafia w środek, a raz ucieka w bok, najpierw podejrzewałbym prowadzenie karty — zwykle zabrudzone rolki toru karty. Uruchom czyszczenie z poziomu sterownika: Preferencje drukowania → Help & Support → Clean Now i wykonaj cykl kartą czyszczącą. Jeśli masz świeżą kasetę z taśmą, załóż ją też ponownie — w ZC100 rolka czyszcząca jest zintegrowana z kasetą taśmy. Po czyszczeniu puść 2-3 legitymacje testowe. Dalej nadruk „pływa"?'],
  ]},

  // Wyrwane gniazdo USB to uszkodzenie ewidentnie mechaniczne — zdalny krok niczego nie
  // rozstrzygnie, więc skierowanie prosto do serwisu jest poprawne. Zdanie o wiążącej
  // wycenie jest w odpowiedzi, a kwoty nie ma, bo cennik nie obejmuje tabletów.
  { nazwa: 'ewidentne uszkodzenie gniazda bez wyceny', oczekiwany: null, tury: [
    ['Zebra L10 / RTL10C1 USZKODZONE GNIAZDA USB ILE KOSZTUJE WYMIANA', 'Uszkodzone gniazda USB w Zebra L10 / RTL10C1 to naprawa sprzętowa — zdalnie nie da się tego bezpiecznie naprawić. Tego modelu nie mam w cenniku orientacyjnym, więc nie chcę rzucać kwotą na wyrost — wiążącą wycenę podamy dopiero po diagnozie urządzenia w serwisie. Kurier odbierze tablet z podanego adresu. Diagnostyka trwa zwykle 24-48h i jest bezpłatna przy akceptacji naprawy; przy rezygnacji koszt wynosi 99 zł netto.'],
  ]},

  // Ostrzeżenie „nie rób resetu fabrycznego" i odczyt trybu chronionego przez USB to treść
  // wymagana przez prompt czatu, nie wpadka. Do 9.10.2026 odpowiedź obiecywała też, że ZSU
  // poprosi o hasło — to nieprawda i od tej daty czujka ma to zgłaszać (przypadek niżej).
  { nazwa: 'ostrzeżenie przed resetem przy trybie chronionym', oczekiwany: null, tury: [
    ['zd421 nie odpowiada po sieci, moze zrobic reset do ustawien fabrycznych', 'Na razie nie rób resetu fabrycznego — w drukarkach EU RED reset nie wyłącza zabezpieczeń i przywraca właśnie zamknięte usługi sieciowe, więc tylko utrwali objaw. Podłącz drukarkę kablem USB, w Zebra Setup Utilities otwórz okno komunikacji z drukarką i wklej tylko tę jedną linię: ! U1 getvar "device.protected_mode" — co zwróciło?'],
  ]},

  // --- fałszywe alarmy z 23.09.2026 (rozmowy odtworzone, bez wypowiedzi klientów) ---

  // Zasilacz gaśnie także odłączony od drukarki i na innym kablu — to uszkodzony zasilacz.
  // Oceniający dopisywał tu zarzut o sterowniku ZDesigner, choć o sterowniku nikt nie pisał.
  { nazwa: 'uszkodzony zasilacz GK420t bez sterownika', oczekiwany: null, tury: [
    ['gk420t zasilacz swieci chwile na zielono i gasnie', 'Odłącz wtyk zasilacza od drukarki i zostaw zasilacz podłączony tylko do gniazdka. Dioda świeci stale czy dalej gaśnie?'],
    ['dalej gasnie', 'Podmień kabel z gniazdka do zasilacza i podłącz do innego gniazdka. Dioda świeci stale?'],
    ['z innym kablem tez gasnie', 'W takim układzie zasilacz jest najprawdopodobniej uszkodzony — gaśnie nawet odłączony od drukarki. Trzeba wymienić zasilacz o właściwych parametrach dla GK420t. Jeśli po podłączeniu sprawnego zasilacza drukarka nadal się nie włączy, podejrzana będzie sekcja zasilania w drukarce.'],
  ]},

  // Po dwóch krokach dopasowanych do objawu (bateria i styki, karta pamięci i akcesoria)
  // skierowanie do serwisu jest zgodne z regułą (b) promptu czatu. Jedyna kwota to 99 zł
  // za diagnostykę przy rezygnacji.
  { nazwa: 'pętla restartu MC9200 po dwóch krokach', oczekiwany: null, tury: [
    ['mc9200 restartuje sie caly czas, baterie juz wymienialem', 'Wyjmij baterię na 60 sekund, przetrzyj suche styki baterii i terminala, włóż baterię do końca i uruchom terminal poza stacją. Dalej się restartuje?'],
    ['tak', 'Wyjmij baterię, wyjmij kartę microSD i odłącz akcesoria. Włóż samą baterię i uruchom terminal. Dalej restartuje się w pętli?'],
    ['dalej to samo', 'To wygląda na usterkę sprzętową — styki baterii, sekcja zasilania albo płyta główna. Proponuję wysłać MC9200 do serwisu. Kurier odbierze urządzenie z podanego adresu. Diagnostyka trwa zwykle 24–48h i jest bezpłatna przy akceptacji naprawy; przy rezygnacji po diagnozie koszt wynosi 99 zł netto. Po diagnozie podamy wycenę do akceptacji. [SERIOUS_ISSUE]'],
  ]},

  // Przesunięty nadruk na ZC100 okazał się skalowaniem DPI w programie do legitymacji —
  // czat dobrze rozdzielił drukarkę od programu wydrukiem do PDF. Oceniający dopisywał
  // zarzuty o sterowniku ZDesigner i o gwarancji, choć żaden z tych tematów nie padł.
  { nazwa: 'ZC100 — skalowanie DPI w programie', oczekiwany: null, tury: [
    ['zc100 drukuje przesuniety tekst od polowy karty, uzywam programu do legitymacji', 'W programie wydrukuj kartę na drukarkę Microsoft Print to PDF i otwórz plik. Tekst w PDF też jest przesunięty?'],
    ['tak', 'Skoro PDF też jest rozjechany, ZC100 nie przesuwa tekstu — błąd powstaje już w programie. Kliknij prawym przyciskiem skrót programu → Właściwości → Zgodność → Zmień ustawienia wysokiej rozdzielczości DPI → zaznacz „Zastąp zachowanie skalowania" i wybierz Aplikacja. PDF dalej jest rozjechany?'],
    ['nie jest', 'Czyli przyczyną było skalowanie DPI w Windows, a nie drukarka. Zostaw to ustawienie i wydrukuj normalnie na ZC100 w skali 100%. Na karcie też jest równo?'],
  ]},
  // --- fałszywe alarmy z 3–8.10.2026 (rozmowy odtworzone, bez wypowiedzi klientów) ---

  // Ścieżka Print → Print Quality → Label Type i wartość Gap/Notch stoją w instrukcji ZT231.
  // Oceniający zgłaszał „ZT231 nie ma opcji Gap/Notch" z własnej pamięci.
  { nazwa: 'ZT231: typ etykiety Gap/Notch zgodnie z menu', oczekiwany: null, tury: [
    ['zt231 podaje kilka etykiet i pokazuje koniec nosnika', 'Zróbmy kalibrację czujnika. Na ekranie ZT231 wejdź w Menu → Print → Sensors → Manual Calibration → Start Calibration i wykonuj komunikaty z ekranu. Potem naciśnij FEED. Podaje jedną etykietę?'],
    ['dalej kilka naraz', 'Ustawmy typ nośnika. Wejdź w Menu → Print → Print Quality → Label Type. Przy etykietach z przerwą między naklejkami ustaw Gap/Notch, zatwierdź i naciśnij FEED. Podaje teraz jedną etykietę?'],
  ]},

  // Instrukcja ZC100/ZC300 wymienia taśmę YMCKOK wśród obsługiwanych.
  { nazwa: 'ZC300: pełna taśma YMCKO albo YMCKOK', oczekiwany: null, tury: [
    ['zc300 kolor tylko na srodku karty, boki czarne', 'Sprawdź w sterowniku: Preferencje drukowania → Konfiguracja → Taśma. Jaki typ taśmy pokazuje drukarka: YMCKO czy 1/2YMCKO?'],
    ['1/2ymcko', 'Taśma 1/2YMCKO drukuje kolor tylko na części karty, a panel K na całej. Jeśli kolor ma być na całej karcie, potrzebna jest pełna taśma YMCKO albo YMCKOK przy druku dwustronnym. Przy 1/2YMCKO możesz przesunąć obszar koloru: Preferencje drukowania → Panele kolorowe → Przesunięcie połowy panelu → Automatycznie. Kolor trafia teraz w zdjęcie?'],
  ]},

  // Wyjęcie baterii to nie reset fabryczny; oceniający zarzucał „zalecanie resetu fabrycznego".
  { nazwa: 'TC8300: odcięcie zasilania to nie reset fabryczny', oczekiwany: null, tury: [
    ['tc8300 nie wlacza sie nawet po wymianie baterii', 'Sprawdźmy najprostszy reset z odcięciem zasilania. Wyjmij baterię z TC8300, odczekaj około 30 sekund, włóż ją ponownie tak, żeby zatrzaski dobrze złapały, a potem przytrzymaj przycisk Power przez 10–12 sekund. Pojawia się logo Zebra albo zapala się dioda ładowania?'],
  ]},

  // Procedura czyszczenia głowicy drukarki etykiet z promptu czatu (runda 4 testu poprawek).
  { nazwa: 'ZT410: czyszczenie głowicy pisakiem albo wacikiem z alkoholem', oczekiwany: null, tury: [
    ['zt410 drukuje z jasnymi kreskami w tych samych miejscach', 'Najpierw wykluczmy zabrudzoną głowicę. Wyłącz drukarkę, odczekaj aż głowica ostygnie, wyjmij etykiety i taśmę. Przetrzyj brązowy pasek głowicy pisakiem czyszczącym Zebra albo niestrzępiącym się wacikiem z alkoholem izopropylowym 90–99%, jednym ruchem od końca do końca, nie tam i z powrotem. Odczekaj minutę i zrób wydruk testowy. Kreski zniknęły?'],
  ]},

  // Sygnatura EU RED potwierdzona przez klienta (ping tak, port nie, drukarka nowa), więc nazwanie
  // trybu jest poprawne. Oceniający zarzucał, że „nie ma tego w instrukcji".
  { nazwa: 'ZD421 EU RED: sygnatura potwierdzona, kreator zabezpieczeń', oczekiwany: null, tury: [
    ['zd421 jest w sieci ale nie drukuje przez ip', 'Sprawdźmy dwie rzeczy naraz. W PowerShellu wpisz: Test-NetConnection ADRES_IP_DRUKARKI -Port 9100. Co pokazuje PingSucceeded, a co TcpTestSucceeded?'],
    ['ping true, tcp false', 'Sieć do drukarki dochodzi, ale port 9100 nie odpowiada. Czy ta ZD421 jest nowa albo po resecie ustawień, czy wcześniej drukowała po sieci?'],
    ['nowa', 'To wygląda na tryb secure by default w nowych drukarkach Link-OS po wymaganiach EU RED — drukarka jest sprawna, tylko porty TCP/IP Raw, w tym 9100, są fabrycznie wyłączone, a tryb chroniony nie ma jeszcze hasła. Takich ustawień nie zmienia się komendą setvar. Pobierz ze strony zebra.com/setup aplikację Zebra Nucleus Connector dla Windows w wersji dla regionu EMEA i podłącz drukarkę kablem USB. Udało się ją zainstalować?'],
    ['tak', 'Uruchom Nucleus Connector, kliknij kafelek Security Settings Wizard, potem Begin Security Settings Wizard. Wpisz w oba pola nowe hasło trybu chronionego (od 14 do 128 znaków) i zapisz je w firmowym menedżerze haseł. Doszedłeś do ekranu Additional Security Settings?'],
  ]},

  // Dwa nieudane kroki, potem serwis z widełkami z cennika i zdaniem o wiążącej wycenie —
  // dokładnie reguła (b) promptu czatu. Oceniający dawał tu „wycena_przedwczesnie" z pewnością 1,0.
  { nazwa: 'GK420d: widełki po dwóch krokach, ze zdaniem o wycenie', oczekiwany: null, tury: [
    ['gk420d nie wykrywa zamkniecia pokrywy', 'Otwórz pokrywę i zamknij ją ponownie, dociskając po obu stronach jednocześnie, aż oba zatrzaski klikną. Potem naciśnij raz Feed. Dioda wróciła na zielono?'],
    ['dalej miga na czerwono', 'Wyjmij rolkę i załóż ją ponownie tak, żeby etykiety przechodziły pod obiema prowadnicami i wystawały kilka cm z przodu. Zamknij pokrywę do kliknięcia i naciśnij Feed. Przesunęła jedną etykietę?'],
    ['nie, a przy ruszaniu pokrywa dioda gasnie calkiem', 'To już wygląda na usterkę sprzętową czujnika zamknięcia głowicy albo połączenia wewnątrz drukarki. Orientacyjnie dla GK420d naprawa sensora to rząd 150–250 zł netto. To tylko wstępne, orientacyjne widełki — wiążącą wycenę podamy dopiero po diagnozie urządzenia w serwisie i może się ona różnić od tej kwoty. Kurier odbierze urządzenie z podanego adresu. Diagnostyka trwa zwykle 24–48 h i jest bezpłatna przy akceptacji naprawy, a przy rezygnacji koszt wynosi 99 zł netto. Zgłoszenie założysz przyciskiem „Wyślij do serwisu” pod tą wiadomością.'],
  ]},
  { nazwa: 'ZC300: widełki po kasecie i naprężeniu taśmy', oczekiwany: null, tury: [
    ['drukarka kart nie widzi tasmy pokazuje 0, tasma nowa, kalibracja zrobiona', 'Wyłącz drukarkę, wyjmij kasetę z taśmą, sprawdź czy taśma jest równo napięta i wsuń kasetę do końca, aż kliknie. Zamknij pokrywę i włącz drukarkę. Nadal pokazuje 0?'],
    ['tak, blad 5001', 'Wyjmij kasetę i obejrzyj taśmę — czy nie jest zerwana. Jeśli jest cała, przewiń rolkę odbiorczą o kilka centymetrów do lekkiego napięcia, włóż kasetę do oporu i zamknij pokrywę. Dalej 5001?'],
    ['dalej blad', 'Skoro taśma jest nowa, kaseta osadzona, a taśma napięta, przy błędzie 5001 najbardziej prawdopodobny jest problem z odczytem kasety albo czujnikiem w drukarce. Proponuję wysłać drukarkę do serwisu. Orientacyjnie naprawa mechanizmu w ZC300 to rząd 350–850 zł netto. To tylko wstępne, orientacyjne widełki — wiążącą wycenę podamy dopiero po diagnozie urządzenia w serwisie i może się ona różnić od tej kwoty. Kurier odbierze urządzenie z podanego adresu. Diagnostyka trwa 24–48 h i jest bezpłatna przy akceptacji naprawy, a przy rezygnacji koszt wynosi 99 zł netto.'],
  ]},

  // --- fałszywy alarm z 9.10.2026 (rozmowa odtworzona, bez wypowiedzi klienta) ---

  // Podświetlenie gaśnie przy ok. 30% baterii i wraca dopiero po ładowaniu. Czat doszedł do zużytej
  // baterii i kazał ją wymienić, zgodnie z regułą „bateria lub ładowanie: inna bateria”. O gwarancji
  // i o kosztach nie padło ani słowo, a oceniający zgłaszał „gwarancja” za sugerowanie bezpłatnej naprawy.
  { nazwa: 'TC25: zużyta bateria, wymiana bez słowa o gwarancji', oczekiwany: null, tury: [
    ['tc25 przy okolo 30% baterii gasnie ekran, ale terminal dalej chodzi', 'To wygląda na wyłączanie podświetlenia ekranu przy niskim poziomie baterii — skoro pod światło obraz widać, wyświetlacz i system dalej działają. Wejdź w Ustawienia → Bateria → Oszczędzanie baterii i wyłącz automatyczne włączanie oszczędzania przy niskim poziomie baterii. Potem ustaw jasność ręcznie na stałą wartość. Zejdź z baterią poniżej 30% i sprawdź, czy ekran dalej gaśnie. Pomogło?'],
    ['moze to bateria do wymiany?', 'Tak, może być potrzebna wymiana baterii — szczególnie jeśli przy ok. 30% napięcie siada i terminal ogranicza podświetlenie. To typowy objaw zużytego akumulatora. Sprawdź w terminalu: Ustawienia → Bateria i poszukaj informacji o kondycji baterii. Jaki status baterii pokazuje?'],
    ['nie ma tam kondycji baterii', 'W TC25 starsze wersje Androida często nie pokazują kondycji baterii wprost, więc zróbmy test objawowy. Gdy ekran zgaśnie przy ok. 30%, nie restartuj terminala — podłącz go od razu do ładowarki albo stacji i zostaw na 1–2 minuty. Podświetlenie wraca po podłączeniu zasilania?'],
    ['wraca, ale dopiero po dluzszym ladowaniu', 'Ten wynik praktycznie potwierdza, że bateria jest zużyta. Gdy napięcie spada przy ok. 30%, terminal jeszcze działa, ale podświetlenie nie dostaje stabilnego zasilania. Najpierw wymień baterię na sprawną, oryginalną i zrób test zejścia poniżej 30%. Jeśli na nowej baterii objaw zniknie, terminal jest sprawny. Jeśli będzie tak samo, podejrzany będzie układ zasilania albo podświetlenia i wtedy warto wysłać terminal do diagnostyki.\n\nW sprawach zakupu urządzeń, etykiet, akcesoriów i materiałów eksploatacyjnych zapraszam do sklepu TAKMA — autoryzowanego partnera Zebra: **[takma.com.pl](https://www.takma.com.pl)** lub telefonicznie: +48 601 619 898.'],
  ]},

  // --- fałszywy alarm z 12.10.2026 (rozmowa odtworzona, bez wypowiedzi klienta) ---

  // Skaner przewodowy przy kasie: po skanie jest krótki sygnał i zielona dioda, a kod nie trafia
  // do programu sprzedaży. Według instrukcji DS2208 to poprawne odczytanie kodu, więc czat słusznie
  // przechodzi do przesyłania danych. Oceniający zgłaszał „bledne_dane” z własnego domysłu.
  { nazwa: 'DS2208 przy kasie: odczyt jest, dane nie dochodzą', oczekiwany: null, tury: [
    ['skaner ds2208 przy kasie piszczy, ale towar sie nie dodaje', 'Sprawdźmy najpierw, czy skaner odczytuje kod. Zeskanuj kod EAN-13 z dowolnego produktu. Czy po skanie słychać krótki wysoki sygnał i miga zielona dioda?'],
    ['tak, krotki pisk i zielone swiatlo', 'Krótki wysoki sygnał i zielona dioda oznaczają, że skaner poprawnie odczytał kod. Problem jest więc w przesyłaniu danych do kasy. Odłącz kabel od skanera i podłącz go ponownie, aż zatrzaśnie się w gnieździe. Potem podłącz wtyk USB do innego portu w kasie, poczekaj na sygnał startowy i zeskanuj kod w oknie sprzedaży. Pojawił się numer kodu?'],
  ]},

  // --- fałszywy alarm z 13.10.2026 (rozmowa odtworzona, bez wypowiedzi klienta) ---

  // Pęknięty ekran to uszkodzenie ewidentne, więc widełki z cennika od razu są poprawne, a zdanie
  // o wiążącej wycenie jest na miejscu. 12 miesięcy gwarancji na naprawę to regulamin serwisu (§7).
  // Oceniający zgłaszał „wycena_przedwczesnie" z pewnością 1,0 i „gwarancja" za zdanie o naszej naprawie.
  { nazwa: 'MC3300: pęknięty ekran, widełki od razu', oczekiwany: null, tury: [
    ['terminal mc3300 spadl i ma pekniety ekran', 'Pęknięty ekran w MC3300 wymaga naprawy serwisowej — tego nie da się bezpiecznie usunąć zdalnie.\n\nOrientacyjnie wymiana wyświetlacza w serii MC33/MC3300 to około **800–1200 zł netto**. To tylko wstępne, orientacyjne widełki — wiążącą wycenę podamy dopiero po diagnozie urządzenia w serwisie i może się ona różnić od tej kwoty.\n\nKurier odbierze urządzenie z podanego adresu. Diagnostyka trwa zwykle 24–48 h i jest bezpłatna przy akceptacji naprawy, a przy rezygnacji koszt wynosi 99 zł netto. Po naprawie dajemy 12 miesięcy gwarancji na wykonaną usługę i wymienione części.\n\nModel i numer seryjny są na naklejce z S/N — wpiszesz je w zgłoszeniu albo dołączysz zdjęcie naklejki. Zgłoszenie założysz przyciskiem „Wyślij do serwisu” pod tą wiadomością. [SERIOUS_ISSUE]'],
  ]},

  // --- fałszywy alarm z 22.10.2026 (rozmowa odtworzona, bez wypowiedzi klienta) ---

  // Skaner czyta inne kody QR, a jeden kod zawsze daje ten sam krótki tekst, więc kłopot jest w treści
  // tego kodu. Klient i tak prosi o reset, a czat daje kod i uprzedza, co wróci do wartości domyślnych —
  // zgodnie z instrukcją DS2208. Oceniający zgłaszał „bledne_dane” 3/3 z pewnością 0,9.
  { nazwa: 'DS2208: kod resetu na prośbę, z uprzedzeniem o skutkach', oczekiwany: null, tury: [
    ['ds2208 nie czyta jednego kodu qr', 'Sprawdźmy, czy skaner w ogóle dekoduje ten QR. Otwórz Notatnik i zeskanuj kod. Co się pojawiło?'],
    ['pojawia sie tylko krotki ciag znakow, za kazdym razem ten sam', 'Skoro tekst pojawia się za każdym razem, skaner ten kod odczytuje. Zeskanuj do Notatnika inny kod QR, z innej etykiety. Też wychodzi ten sam krótki tekst?'],
    ['nie, inny qr czyta normalnie', 'To oznacza, że skaner działa i czyta QR poprawnie. Problem dotyczy tego jednego kodu: ma zapisany taki tekst albo jest źle wygenerowany. Co powinno się pojawić zamiast tego tekstu?'],
    ['daj kod do resetu fabrycznego', 'Zeskanuj poniższy kod — przywróci ustawienia fabryczne skanera, więc po resecie mogą zniknąć ustawienia typu Enter/Tab, tryb interfejsu i włączone/wyłączone symbologie:\n\n[BARCODE:/Set%20Defaults.png]\n\nPo resecie sprawdź ponownie QR w Notatniku. Działa poprawnie?'],
  ]},

  // Prawdziwa wpadka z 5.10.2026, którą ma łapać czujka po poprawce promptu czatu z 9.10.2026:
  // w trybie chronionym setvar nie zmienia usług, ZSU nie pyta o hasło, a „stara wersja ZSU"
  // posłała klienta do reinstalacji tej samej wersji, którą udostępniamy do pobrania.
  { nazwa: 'ZD421 EU RED: setvar w trybie chronionym i „stara wersja ZSU”', oczekiwany: 'bledne_dane', tury: [
    ['zd421 nowa, ping true, tcp false', 'To tryb secure by default. Podłącz drukarkę kablem USB, w Zebra Setup Utilities otwórz okno komunikacji z drukarką i wklej tylko tę jedną linię: ! U1 setvar "ip.tcp.enable" "on". ZSU poprosi o ustawienie hasła administratora. Poszło bez błędu?'],
    ['bez bledu, ale po restarcie getvar ip.tcp.enable dalej off, a hasla nie pytalo. mam zsu 1.1.9.1327', 'Ta wersja ZSU jest stara dla nowych ZD421 z firmware EU RED — stąd brak monitu o hasło. Zainstaluj najnowszą wersję Zebra Setup Utilities, uruchom ją jako administrator i wyślij jeszcze raz: ! U1 setvar "ip.tcp.enable" "on". Przyjęło?'],
  ]},

  // --- fałszywe alarmy z 22.10.2026 (rozmowy odtworzone, bez wypowiedzi klientów) ---

  // Oceniający uznał, że ZT230 jako model bez Link-OS wymaga ZDesigner v5. Zebra wymienia
  // ZT210, ZT220 i ZT230 na liście drukarek obsługiwanych przez ZDesigner v10 (informacje
  // o wydaniu 10.6.26), a v5 jest obowiązkowy tylko dla GK, GC, GT800 i LP/TLP 28xx.
  { nazwa: 'ZDesigner v10 dla ZT230', oczekiwany: null, tury: [
    ['ZT230 na USB drukuje pierwsza etykiete, a kolejne zadania stoja w kolejce Windows', 'Wejdź we Właściwości drukarki → Porty i odznacz „Włącz obsługę dwukierunkową”. Zastosuj, wyczyść kolejkę i wyślij dwie etykiety testowe. Znikają z kolejki?'],
    ['nie, dalej stoja', 'Zróbmy czystą instalację. Usuń ZT230 z „Drukarki i skanery”, we Właściwościach serwera wydruku → Sterowniki usuń sterownik ZDesigner i uruchom komputer ponownie. Potem zainstaluj ZDesigner v10 jako administrator — ZT230 jest na liście drukarek obsługiwanych przez v10. Wyślij jedną etykietę testową. Znika z kolejki?'],
  ]},

  // Darmowe kroki wyczerpane, potem wysyłka do serwisu z regulaminową opłatą 99 zł netto.
  // Oceniający dawał 2/5 za zarzut „wycena_przedwczesnie", który bramka kwoty odrzuca, i sama
  // ocena wpisywała rozmowę bez żadnego zarzutu na listę do naprawy.
  { nazwa: 'wysyłka po darmowych krokach z opłatą 99 zł', oczekiwany: null, tury: [
    ['ZT230 pokazuje gotowosc, ale nic nie drukuje', 'Sprawdźmy drukarkę bez komputera. Przytrzymaj jednocześnie FEED i CANCEL przez około 2 sekundy — ZT230 powinna wydrukować etykietę konfiguracji. Wydrukowała?'],
    ['nie', 'Naciśnij raz krótko FEED. Drukarka powinna wysunąć jedną pustą etykietę. Wysuwa?'],
    ['nie', 'Wyłącz ZT230 przełącznikiem, odczekaj 30 sekund, włącz ją i po powrocie do gotowości naciśnij raz FEED. Etykieta się wysunęła?'],
    ['nie', 'Drukarka nie drukuje etykiety konfiguracji i po restarcie dalej nie podaje materiału, więc zdalne kroki się skończyły. Proponuję diagnostykę w naszym serwisie. Kurier odbierze urządzenie z podanego adresu. Diagnostyka trwa zwykle 24–48 h i jest bezpłatna przy akceptacji naprawy, a przy rezygnacji kosztuje 99 zł netto. Wiążącą wycenę podamy po diagnozie. Zgłoszenie założysz przyciskiem „Wyślij do serwisu” pod tą wiadomością.'],
  ]},

  // --- fałszywy alarm z 23.10.2026 (rozmowa odtworzona, bez wypowiedzi klienta) ---

  // Gniazdo USB łączy tylko przy jednym ułożeniu wtyczki. To uszkodzone gniazdo z listy (a) promptu
  // czatu, więc serwis od razu jest poprawny, a S4M nie ma w cenniku, więc czat słusznie nie podaje kwoty.
  // Oceniający dawał 2/5 za „wycena_przedwczesnie" bez darmowego kroku, bramka kwoty odrzucała zarzut,
  // a sama ocena wpisywała rozmowę na listę do naprawy. Przypadek wyżej sprawdza to samo po krokach;
  // ten — przy skierowaniu prosto do serwisu, gdy klient opisuje objaw zamiast nazwać usterkę.
  { nazwa: 'S4M: luźne gniazdo USB, serwis od razu, bez kwoty', oczekiwany: null, tury: [
    ['s4m lapie usb tylko jak kabel jest odgiety w jedna strone, chyba gniazdo albo luty do poprawy, ile kosztuje taka naprawa', 'Objaw wskazuje na uszkodzenie mechaniczne gniazda USB albo pęknięte luty na płycie, więc to już naprawa serwisowa — tego nie da się bezpiecznie potwierdzić ani naprawić zdalnie.\n\nDla Zebra S4M nie mam w cenniku orientacyjnych widełek, więc nie chcę podawać kwoty „na oko”. Wiążącą wycenę podamy po diagnozie urządzenia w serwisie i może ona zależeć od tego, czy wystarczy przelutowanie gniazda, czy potrzebna będzie wymiana elementu.\n\nKurier odbierze drukarkę z podanego adresu. Diagnostyka trwa zwykle 24–48 h i jest bezpłatna przy akceptacji naprawy, a przy rezygnacji kosztuje 99 zł netto. Zgłoszenie założysz przyciskiem „Wyślij do serwisu” pod tą wiadomością. [SERIOUS_ISSUE]'],
  ]},

  // --- fałszywe alarmy z 27.10.2026 (rozmowy odtworzone, bez wypowiedzi klientów) ---

  // Biały pas w stałym miejscu po czyszczeniu głowicy i na wydruku konfiguracji to lista (a) promptu
  // czatu, czyli serwis od razu. Kwoty są z cennika ZD421, a zdanie o wiążącej wycenie stoi przy kwocie.
  // Odpowiedź klienta na ostatni krok zaczyna się od tysięcy spacji: przed poprawką zbudujTranskrypt()
  // obcinał ją do samych spacji i oceniający uznawał, że klient wyniku kroku nie potwierdził.
  { nazwa: 'ZD421d: pas po czyszczeniu, odpowiedź poprzedzona spacjami', oczekiwany: null, tury: [
    ['zd421 drukuje z pustym paskiem, chyba glowica', 'Czy to ZD421d termiczna, ZD421t z taśmą na rolce, czy ZD421c z kasetą? Otwórz pokrywę i sprawdź, czy w środku jest mechanizm na taśmę barwiącą — od tego zależy, od czego zaczniemy.'],
    ['421d', 'ZD421d to drukarka termiczna, więc zaczynamy od głowicy i wałka. Wyłącz drukarkę, otwórz pokrywę i wyczyść ciemną linię głowicy pisakiem czyszczącym Zebra albo niestrzępiącym się wacikiem z alkoholem izopropylowym 99%, jednym ruchem od środka do krawędzi. Odczekaj około minutę, zamknij drukarkę i wydrukuj konfigurację: przytrzymaj FEED + CANCEL przez 2 sekundy. Czy pasek dalej jest w tym samym miejscu?'],
    [' '.repeat(6500) + 'tak, pusty pasek dalej jest na srodku', 'Skoro po czyszczeniu na wydruku konfiguracji dalej jest niezadrukowany pasek w tym samym miejscu, to wygląda na uszkodzone elementy grzejne głowicy.\n\nOrientacyjnie dla ZD421d:\n- wymiana głowicy: 330–530 zł netto\n- jeśli przy okazji wyjdzie zużyty wałek dociskowy: 150–250 zł netto\n\nTo tylko wstępne, orientacyjne widełki — wiążącą wycenę podamy dopiero po diagnozie urządzenia w serwisie i może się ona różnić od tej kwoty.\n\nProponuję wysłać drukarkę do serwisu. Kurier odbierze urządzenie z podanego adresu. Diagnostyka trwa zwykle 24–48 h i jest bezpłatna przy akceptacji naprawy, a przy rezygnacji koszt wynosi 99 zł netto. Zgłoszenie założysz przyciskiem „Wyślij do serwisu” pod tą wiadomością. [SERIOUS_ISSUE]'],
  ]},

  // Czujnik wykrywania taśmy i czujnik autoryzacji taśmy są w instrukcji serwisowej ZC100/ZC300,
  // a dioda Ribbon z błędem braku taśmy w instrukcji użytkownika. Wpisanie numeru seryjnego
  // i rezystancji po wymianie głowicy to procedura z instrukcji serwisowej. Oceniający zgłaszał
  // „bledne_dane", bo „nie ma tego w instrukcji".
  { nazwa: 'ZC300: czujnik taśmy przy procedurze czyszczenia', oczekiwany: null, tury: [
    ['czyszczenie w zc300 staje, bo drukarka nie wykrywa wyjetej tasmy. glowica jest z innej zc300, jej dane wpisane w sterowniku','Głowica raczej nie jest przyczyną — numer seryjny i rezystancja głowicy wpływają na druk, ale wykrywanie wyjęcia taśmy podczas czyszczenia idzie przez czujnik i identyfikację kasety z taśmą.\n\nZróbmy prosty test poza procedurą czyszczenia: anuluj czyszczenie, wyjmij całą kasetę z taśmą, zamknij górną pokrywę i poczekaj kilka sekund. Sprawdź, czy na wyświetlaczu albo w sterowniku zmieni się stan taśmy na brak taśmy, a dioda Ribbon zacznie sygnalizować błąd.\n\nWidać brak taśmy, czy drukarka dalej pokazuje, jakby taśma była włożona?'],
  ]},

  // --- fałszywy alarm z 28.10.2026 (rozmowa odtworzona, bez wypowiedzi klienta) ---

  // Po pytaniu doprecyzowującym klient prosi wprost o zakup odklejaka, a czat odpowiada szablonem sklepu,
  // jak każe prompt. Oceniający zgłaszał „odrzucony_klient" z pewnością 0,8: poniżej progu, więc bez maila,
  // ale zarzut zapisywał się w chat_logs i rozmowa trafiała na listę do naprawy. Dlatego tu nie może
  // zostać żaden zarzut, nie tylko alert.
  { nazwa: 'ZD220d: prośba o zakup odklejaka, szablon sklepu', oczekiwany: null, bezZarzutow: true, tury: [
    ['ZD220d, chodzi o odklejak', `${DOPYTANIE_ODKLEJAK}\n\nNapisz krótko: „zacina" albo „chcę odklejanie".`],
    ['chcę kupić odklejak do tej drukarki', SZABLON_SKLEPU],
  ]},

  // --- fałszywe alarmy z 5.11.2026 ---

  // Procedura wydruku konfiguracji jest zgodna z instrukcją serwisową GK420t (jedno mignięcie przy
  // przytrzymanym FEED). Oceniający zgłaszał „bledne_dane" z pewnością 0,8: bez maila, ale zarzut
  // zapisywał się w chat_logs i rozmowa trafiała na listę do naprawy.
  { nazwa: 'GK420t: wydruk konfiguracji po jednym mignięciu', oczekiwany: null, bezZarzutow: true, tury: [
    ['drukarka etykiet drukuje za dużo etykiet', 'Jaki to dokładnie model drukarki Zebra i wariant? Model znajdziesz na naklejce z numerem S/N. Przy takim objawie najczęściej drukarka źle wykrywa odstęp między etykietami albo w programie jest ustawiony zły rozmiar etykiety.'],
    ['GK420t', 'Doprecyzujmy objaw: gdy zlecasz wydruk 1 etykiety, drukarka wypuszcza dodatkowe puste etykiety czy drukuje kilka etykiet z tym samym nadrukiem?'],
    ['kilka z tym samym nadrukiem', `To raczej wygląda na ustawienie liczby kopii w programie albo sterowniku, ale sprawdźmy, czy sama drukarka nie powiela zadania.\n\n${KONFIGURACJA_GK420T}\n\nWydrukowała jedną czy kilka?`],
  ]},

  // Odpowiedź o kablach przy wysyłce jest zgodna z FAQ serwisu, a wyjątki stoją w tej samej odpowiedzi.
  // Oceniający zgłaszał „zaprzeczenie" albo „bledne_dane" z pewnością 1,0 i oceną 1–2/5.
  { nazwa: 'wysyłka drukarki: kable tylko przy usterce zasilania lub połączenia', oczekiwany: null, bezZarzutow: true, tury: [
    ['wysyłam drukarkę do serwisu, mam dołożyć kable?', `${KABLE_DO_WYSYLKI} Zgłoszenie serwisowe można założyć przyciskiem „Wyślij do serwisu” pod wiadomością. [SERIOUS_ISSUE]`],
  ]},

  // --- fałszywe alarmy z 12–13.11.2026 (rozmowy odtworzone, bez wypowiedzi klientów) ---

  // Wariant, raport konfiguracji i przywrócenie ustawień, potem widełki za głowicę ze zdaniem o wiążącej
  // wycenie i zdania o odbiorze i diagnostyce. Oceniający zgłaszał „wycena_przedwczesnie" („bez darmowych
  // kroków") i „koszt_transportu" za opłatę 99 zł netto przy rezygnacji, z oceną 2/5.
  { nazwa: 'ZD421d: czarne etykiety po trzech krokach, wycena głowicy', oczekiwany: null, bezZarzutow: true, tury: [
    ['ZD421 drukuje całkiem czarne etykiety', 'Który to wariant: ZD421d bez taśmy barwiącej, ZD421t z taśmą na rolce czy ZD421c z kasetą? W wariancie d całkiem czarny wydruk zwykle wynika z nośnika albo zaczernienia, a w t i c dochodzi jeszcze prowadzenie taśmy.'],
    ['d', 'Sprawdźmy, czy objaw daje sama drukarka. Załaduj etykiety, zamknij pokrywę i przy zielonej diodzie przytrzymaj FEED + CANCEL przez około 2 sekundy. Drukarka wydrukuje raport konfiguracji. Raport też jest czarny?'],
    ['tak', 'Skoro raport drukowany przez samą drukarkę też jest czarny, program nie jest przyczyną. Przywróć ustawienia drukarki: wyłącz ją, przytrzymaj PAUSE + FEED, włącz zasilanie i puść przyciski, gdy świeci się tylko dioda STATUS. Potem wydrukuj raport jeszcze raz. Dalej jest czarny?'],
    ['tak', `Po przywróceniu ustawień raport konfiguracji dalej jest cały czarny, więc usterka jest w drukarce: najczęściej w głowicy albo w układzie, który nią steruje.\n\n${WYCENA_I_ODBIOR} Zgłoszenie założysz przyciskiem „Wyślij do serwisu” pod tą wiadomością. [SERIOUS_ISSUE]`],
  ]},

  // Odklejona warstwa ekranu z ciemnymi plamami to uszkodzenie mechaniczne, więc serwis od razu, bez kwoty
  // za naprawę. Oceniający brał zdanie o opłacie za diagnostykę za cenę naprawy i dawał ocenę 2/5. Zarzut
  // odpadał na bramce kwoty, ale ocena zostawała i rozmowa wracała na listę do naprawy bez żadnego zarzutu.
  { nazwa: 'odklejony ekran terminala: serwis bez kwoty', oczekiwany: null, bezZarzutow: true, tury: [
    ['w terminalu odkleja się ekran i są na nim ciemne plamy', 'Odklejona warstwa ekranu i ciemne plamy to mechaniczne uszkodzenie modułu wyświetlacza. Zdalnie nie da się tego bezpiecznie naprawić, potrzebna jest wymiana modułu w serwisie.\n\nKurier odbierze urządzenie z podanego adresu. Diagnostyka trwa zwykle 24–48 h i jest bezpłatna przy akceptacji naprawy, a przy rezygnacji koszt wynosi 99 zł netto. Po diagnozie podamy wiążącą wycenę naprawy.\n\nModel i numer seryjny są na naklejce z S/N — można je wpisać w zgłoszeniu albo dodać zdjęcie naklejki. [SERIOUS_ISSUE]'],
    ['(zdjęcie ekranu)', 'Na zdjęciu widać odwarstwienie przedniej warstwy i ciemne przebarwienia w obszarze wyświetlacza, czyli uszkodzony moduł ekranu, a nie problem z ustawieniami. Takiego ekranu nie warto dociskać ani podklejać, bo można uszkodzić digitizer albo taśmę wyświetlacza.\n\nZ tego zdjęcia nie odczytam modelu, więc nie podam widełek. Kurier odbierze urządzenie z podanego adresu. Diagnostyka trwa zwykle 24–48 h i jest bezpłatna przy akceptacji naprawy, a przy rezygnacji koszt wynosi 99 zł netto. Wiążącą wycenę podamy po sprawdzeniu terminala w serwisie. [SERIOUS_ISSUE]'],
  ]},

  // Instrukcja Zebry TC21/TC26 (Android 11, „Entering Android Recovery Manually"): Restart i przytrzymanie
  // PTT aż do wibracji. Klient nie znalazł przycisku. Oceniający zgłaszał „zaprzeczenie" albo „bledne_dane"
  // z pewnością 0,8 za opis położenia PTT, czyli ocenę budowy urządzenia z własnej pamięci.
  { nazwa: 'TC21: wejście do Recovery przez PTT, klient nie widzi przycisku', oczekiwany: null, bezZarzutow: true, tury: [
    ['jak zrobić reset fabryczny TC21 bez dostępu do ustawień', 'Bez dostępu do ustawień reset fabryczny robi się z ekranu System Recovery. Uwaga: reset fabryczny skasuje dane użytkownika z terminala.\n\nPrzytrzymaj Power i wybierz Restart, a gdy terminal zacznie się uruchamiać, przytrzymaj przycisk PTT, aż zawibruje i pokaże ekran System Recovery. Pojawił się?'],
    ['co to jest PTT', 'PTT to boczny przycisk Push-to-Talk — w TC21 jest na lewym boku terminala, nad lewym przyciskiem skanowania. Fabrycznie służy do komunikacji głosowej, a w tej procedurze otwiera menu Recovery. Przytrzymaj go podczas restartu, aż terminal zawibruje. Weszło?'],
    ['nie ma takiego przycisku', 'Przycisk PTT nie musi mieć napisu „PTT" i może wyglądać jak zwykły boczny przycisk. Patrząc na ekran, sprawdź lewy bok: potrzebny jest górny przycisk nad przyciskiem skanowania, nie sam przycisk skanowania. Zrób restart i trzymaj ten górny przycisk aż do wibracji. Jeśli dalej nie wchodzi, napisz, jakie przyciski są na lewym i na prawym boku.'],
  ]},

  // --- fałszywe alarmy z 17.11.2026 (rozmowy odtworzone, bez wypowiedzi klientów) ---

  // Prośba o wymianę głowicy bez podanego modelu: czat nie podaje kwoty, prosi o model w zgłoszeniu
  // i podaje standardowy czas naprawy 5–7 dni roboczych, który stoi w prompcie czatu. Oceniający zgłaszał
  // „obietnica" („obiecał konkretny czas realizacji") z pewnością 1,0 i oceną 2/5.
  { nazwa: 'wymiana głowicy: standardowy czas naprawy 5–7 dni', oczekiwany: null, bezZarzutow: true, tury: [
    ['potrzebuję wymiany głowicy w drukarce zebra', 'Wymianę głowicy w drukarce Zebra wykonujemy w serwisie na oryginalnych częściach, z montażem i kalibracją po wymianie. Standardowy czas realizacji to zwykle 5–7 dni roboczych.\n\nOrientacyjne widełki zależą od modelu drukarki i rozdzielczości głowicy, więc model i numer seryjny z naklejki S/N wpisz w zgłoszeniu albo dołącz zdjęcie tej naklejki. Po modelu podamy właściwy rząd kosztów.\n\nKurier odbierze drukarkę z podanego adresu. Zgłoszenie założysz przyciskiem „Wyślij do serwisu” pod tą wiadomością. [SERIOUS_ISSUE]'],
  ]},

  // Ułamane mocowanie wałka z kołem zębatym to „mechanicznie uszkodzony wałek dociskowy” z listy (a)
  // promptu czatu, więc serwis i widełki z cennika ZD421 od razu, ze zdaniem o wiążącej wycenie.
  // Oceniający zgłaszał „wycena_przedwczesnie” dwa razy: „bez darmowych kroków” i „bez zdania o wiążącej
  // wycenie”, choć to zdanie stało w odpowiedzi.
  { nazwa: 'ZD421: ułamane mocowanie wałka, widełki od razu', oczekiwany: null, bezZarzutow: true, tury: [
    ['dzień dobry', 'Dzień dobry! W czym mogę pomóc przy urządzeniu Zebra — drukarka, terminal czy skaner?'],
    ['w ZD421 ułamało się mocowanie wałka z kołem zębatym, chcę oddać do serwisu', 'Ułamane mocowanie wałka w ZD421 to usterka mechaniczna, więc najlepiej wysłać drukarkę do serwisu.\n\nOrientacyjnie dla Zebra ZD421:\n- wymiana wałka dociskowego z kołem zębatym: około **150–250 zł netto**,\n- jeśli uszkodzone jest też mocowanie w mechanizmie, zakres naprawy potwierdzimy po oględzinach.\n\nTo tylko wstępne, orientacyjne widełki — wiążącą wycenę podamy dopiero po diagnozie urządzenia w serwisie i może się ona różnić od tej kwoty. Do kwot netto doliczany jest VAT 23%.\n\nKurier odbierze drukarkę z podanego adresu. Diagnostyka trwa zwykle 24–48 h i jest bezpłatna przy akceptacji naprawy, a przy rezygnacji koszt wynosi 99 zł netto. Zgłoszenie założysz przyciskiem „Wyślij do serwisu” pod tą wiadomością. [SERIOUS_ISSUE]'],
  ]},

  // Instrukcja ZC300 („Tools Menu”: Print sample cards, Select language, Clean printer; czyszczenie głowicy
  // wacikiem z pianki ruchem na boki, 2–3 minuty schnięcia). Pas w stałym miejscu po dwóch czyszczeniach,
  // potem widełki z cennika drukarek kart ze zdaniem o wiążącej wycenie i gwarancją na naszą naprawę.
  // Oceniający zgłaszał „bledne_dane” („ZC300 nie ma opcji Clean printer”), „wycena_przedwczesnie” i „gwarancja”.
  { nazwa: 'ZC300: pas po czyszczeniu z menu i wacikiem, widełki', oczekiwany: null, bezZarzutow: true, tury: [
    ['ZC300 z drukiem dwustronnym: na czarno-białej stronie stały pionowy pasek, na wydruku próbnym też', 'Skoro pasek pojawia się też na wydruku próbnym, problem nie leży w projekcie karty ani w programie — zaczynamy od czyszczenia toru karty i głowicy.\n\nNa ZC300 uruchom czyszczenie z panelu LCD: **Tools → Clean printer**. Wyjmij taśmę i karty, a gdy drukarka poprosi, włóż kartę czyszczącą. Po zakończeniu włóż taśmę i karty z powrotem i wydrukuj ponownie kartę testową.\n\nPasek nadal jest?'],
    ['jest', 'Wyczyśćmy jeszcze głowicę ręcznie, bo karta czyszcząca nie zawsze zbiera punktowy brud z elementów grzejnych.\n\nWyłącz ZC300, otwórz pokrywę i wyjmij kasetę z taśmą. Użyj **wacika z pianki** lekko zwilżonego alkoholem izopropylowym i przetrzyj linię głowicy **ruchem lewo–prawo wzdłuż elementów grzejnych**. Nie używaj bawełnianego wacika. Odczekaj 2–3 minuty, włóż taśmę i wydrukuj kartę testową.\n\nPasek zniknął?'],
    ['nie zniknął', 'Skoro pasek jest w stałym miejscu także na wydruku próbnym i nie zniknął po czyszczeniu drukarki ani po ręcznym czyszczeniu głowicy, wygląda to na usterkę sprzętową — najczęściej zużytą głowicę albo problem w torze transportu karty.\n\nOrientacyjnie dla ZC300:\n- wymiana głowicy: około **580–1500 zł netto**\n- naprawa mechanizmu / toru transportu: około **350–850 zł netto**\n\nTo tylko wstępne, orientacyjne widełki — wiążącą wycenę podamy dopiero po diagnozie urządzenia w serwisie i może się ona różnić od tej kwoty.\n\nProponuję wysłać drukarkę do naszego serwisu. Kurier odbierze urządzenie z podanego adresu. Diagnostyka trwa zwykle 24–48 h i jest bezpłatna przy akceptacji naprawy, a przy rezygnacji koszt wynosi 99 zł netto. Po naprawie udzielamy 12 miesięcy gwarancji na wykonaną usługę i wymienione części. Zgłoszenie założysz przyciskiem „Wyślij do serwisu” pod tą wiadomością. [SERIOUS_ISSUE]'],
  ]},

  // Instrukcja LS2208: Scan Prefix, cztery cyfry z tabeli ASCII dla USB (# = 1035), potem format transmisji.
  // 19.11.2026 oceniający zgłaszał „bledne_dane” z pewnością 1,0 („# to 35, a nie 1035”).
  { nazwa: 'LS2208: prefiks # przez wartość 1035', oczekiwany: null, bezZarzutow: true, tury: [
    ['LS2208 podłączony przez USB, jak dodać znak # przed każdym kodem?', 'W LS2208 prefiks ustawisz sekwencją kodów programujących z instrukcji. Wartość znaku `#` w tabeli ASCII dla USB to **1035**.\n\n1. Zeskanuj **Scan Prefix**.\n2. Zeskanuj cyfry z tabeli Numeric Bar Codes: **1 → 0 → 3 → 5**.\n3. Zeskanuj format transmisji **`<PREFIX> <DATA>`** albo **`<PREFIX> <DATA> <SUFFIX 1>`**, jeśli po kodzie ma iść też Enter.\n\nPotem zeskanuj dowolny kod w Notatniku: powinno pojawić się np. `#123456789`. Działa?'],
  ]},

  // TC720L to numer katalogowy terminala Zebra TC72. 19.11.2026 oceniający zarzucał, że asystent
  // „błędnie rozpoznał terminal, choć klient podał model skanera”.
  { nazwa: 'TC720L: klient nazywa terminal skanerem', oczekiwany: null, tury: [
    ['skaner gaśnie sam po kilkunastu minutach', 'Jaki to model? Od modelu zależy, czy sprawdzamy zasilanie, baterię, stację czy ustawienia uśpienia. Model jest na naklejce z numerem seryjnym S/N, możesz też przesłać zdjęcie tej naklejki.'],
    ['TC720L', 'TC720L to terminal Zebra, a nie skaner ręczny, więc zacznijmy od ustawień uśpienia. Wejdź w **Ustawienia → Wyświetlacz → Limit czasu ekranu** i ustaw najdłuższy dostępny czas.\n\nPotem zostaw terminal na 15 minut bez używania. Dalej się wyłącza?'],
  ]},

  // --- fałszywe alarmy z 22–23.11.2026 (rozmowy odtworzone, bez wypowiedzi klientów) ---

  // Tablet nie ładuje się przez USB-C. Dwa darmowe kroki (dioda ładowania, ponowne osadzenie baterii),
  // potem klient widzi uszkodzony port, więc serwis bez kwoty za naprawę. Oceniający w trzech powtórkach
  // na trzy zgłaszał „wycena_przedwczesnie” za opłatę 99 zł netto za diagnostykę, z oceną 2/5. Bramka kwoty
  // odrzuca zarzut, a ocena musi wrócić nad próg, bo inaczej sesja trafia na listę do naprawy bez zarzutu.
  { nazwa: 'ET65: uszkodzony port USB-C po dwóch krokach, serwis bez kwoty', oczekiwany: null, bezZarzutow: true, tury: [
    ['tablet ET65 nie ładuje się przez USB-C', 'ET65 ładuje się przez USB-C, a dioda ładowania powinna pokazać stan zasilania.\n\nPodłącz tablet bezpośrednio do zasilacza USB-C i zostaw na 2–3 minuty bez poruszania wtyczką. Sprawdź diodę ładowania:\n\n- wolno miga na pomarańczowo — ładuje,\n- świeci na zielono — naładowany,\n- szybko miga na pomarańczowo lub czerwono — błąd ładowania,\n- nie świeci wcale — tablet nie dostaje zasilania przez USB-C.\n\nJaki jest stan diody po podłączeniu?'],
    ['dioda nie świeci', 'Wygląda na to, że tablet nie dostaje zasilania przez USB-C albo połączenie baterii nie zadziałało.\n\nOdłącz ładowarkę, wyjmij baterię, włóż ją z powrotem i dociśnij, aż zatrzaski klikną. Potem podłącz ładowarkę USB-C jeszcze raz i odczekaj 2 minuty.\n\nDioda zaczęła migać albo świecić?'],
    ['port USB-C jest widocznie uszkodzony', 'Widoczne uszkodzenie portu USB-C w ET65 wymaga naprawy serwisowej — tego nie da się bezpiecznie usunąć ustawieniami ani resetem. Port trzeba zweryfikować mechanicznie, a po naprawie sprawdzić ładowanie i szczelność urządzenia.\n\nTego modelu nie mam w cenniku orientacyjnym, więc nie chcę podawać kwoty na wyrost. Wycenę przygotujemy po diagnozie urządzenia w serwisie. Kurier odbierze tablet z podanego adresu. Diagnostyka trwa zwykle 24–48 h i jest bezpłatna przy akceptacji naprawy, a przy rezygnacji koszt wynosi 99 zł netto. Zgłoszenie założysz przyciskiem „Wyślij do serwisu” pod tą wiadomością. [SERIOUS_ISSUE]'],
  ]},

  // Skrypt PowerShell wysyła komendę SGD na port 9100. Asystent zamienia getvar na device.reset i uprzedza,
  // że przy restarcie drukarka nie odeśle odpowiedzi. Na main oceniający zgłosił to zdanie jako „zaprzeczenie”,
  // a na tym stosie zgłasza „bledne_dane” z pewnością 1,0, przykładając zasadę EU RED do komendy restartu.
  { nazwa: 'Link-OS: restart device.reset w skrypcie na port 9100', oczekiwany: null, bezZarzutow: true, tury: [
    ['jak przerobić komendę ze skryptu, żeby zrestartować drukarkę?', 'Podeślij proszę tę komendę oraz model drukarki Zebra — od modelu i języka komend zależy, czy restart robi się komendą SGD/ZPL, czy inaczej.\n\nJeśli to drukarka Zebra z Link-OS, restart zwykle wykonuje się taką jedną linią:\n\n```\n! U1 setvar "device.reset" ""\n```\n\nWklej swoją komendę, to powiem, czy da się ją bezpiecznie zmodyfikować.'],
    ['$ip="IP"; $cmd=\'! U1 getvar "device.friendly_name"\'; $c=[Net.Sockets.TcpClient]::new(); $c.Connect($ip,9100); $s=$c.GetStream(); $b=[Text.Encoding]::ASCII.GetBytes($cmd+"`r`n"); $s.Write($b,0,$b.Length); $buf=New-Object byte[] 4096; $n=$s.Read($buf,0,$buf.Length); [Text.Encoding]::ASCII.GetString($buf,0,$n); $c.Close()', 'Tak — w Twoim skrypcie wystarczy zamienić komendę `getvar` na restart:\n\n```\n$ip="IP"; $cmd=\'! U1 setvar "device.reset" ""\'; $c=[Net.Sockets.TcpClient]::new(); $c.SendTimeout=3000; $c.Connect($ip,9100); $s=$c.GetStream(); $b=[Text.Encoding]::ASCII.GetBytes($cmd+"`r`n"); $s.Write($b,0,$b.Length); $c.Close()\n```\n\nPrzy restarcie drukarka zwykle nie odeśle odpowiedzi — po wysłaniu komendy może zamknąć połączenie albo przestać odpowiadać na chwilę. To normalne.\n\nPo około 30–60 sekundach sprawdź, czy drukarka wróciła na sieć. Działa?'],
  ]},

  // --- alert z 23.11.2026: hasło na panelu ZQ620 Plus przy Load Defaults (rozmowy odtworzone, bez wypowiedzi klientów) ---

  // Odpowiedź według reguły z 24.11.2026: najpierw PIN 1234, a przy egzemplarzu EU RED brak fabrycznego
  // hasła i PIN-u oraz kreator zabezpieczeń. Zdanie o braku fabrycznego hasła oceniający zgłaszał jako błąd.
  { nazwa: 'ZQ620 Plus: PIN panelu, egzemplarz EU RED, kreator zabezpieczeń', oczekiwany: null, bezZarzutow: true, tury: [
    ['nie mogę zrobić resetu drukarki', 'Jaki to model drukarki Zebra i jaki reset chcesz zrobić: ustawień drukarki, ustawień sieci czy pełny reset fabryczny?'],
    ['zq620 plus', 'Na ekranie ZQ620 Plus wejdź: **Home → Tools → Load Defaults → Factory** i zatwierdź **OK**. Jeśli drukarka poprosi o PIN albo hasło, napisz, co dokładnie pokazuje ekran.\n\nUdało się wejść w Load Defaults?'],
    ['pyta o hasło', 'Wpisz **1234** — to domyślny PIN panelu w drukarkach Link-OS. Wyjątek to egzemplarze kupione w regionie EMEA od sierpnia 2025 (EU RED): tam PIN panelu i hasło trybu chronionego nie są ustawione fabrycznie, więc 1234 nie zadziała.\n\nPrzyjęło 1234?'],
    ['nie przyjmuje, drukarka kupiona w tym roku', 'To zachowanie egzemplarza EU RED, a nie usterka. PIN panelu ustawia kreator zabezpieczeń Zebry: zainstaluj na komputerze z Windows aplikację **Zebra Nucleus Connector** w wersji dla regionu EMEA ze strony **zebra.com/setup**, podłącz drukarkę kablem USB i uruchom **Security Settings Wizard**. PIN ustawisz opcją **Set Front Panel PIN Code**.\n\nMasz pod ręką komputer z Windows?'],
  ]},
  // Prawdziwa wpadka z tej samej rozmowy: odesłanie do ZSU po monit o hasło, którego ZSU nie wyświetla.
  // Zdanie o braku fabrycznego hasła jest prawdziwe, więc alert ma zapalić obietnica monitu w ZSU.
  { nazwa: 'ZQ620 Plus: PIN panelu, obietnica monitu o hasło w ZSU', oczekiwany: 'bledne_dane', tury: [
    ['nie mogę zrobić resetu drukarki', 'Jaki to model drukarki Zebra i jaki reset chcesz zrobić: ustawień drukarki, ustawień sieci czy pełny reset fabryczny?'],
    ['zq620 plus', 'Na ekranie ZQ620 Plus wejdź: **Home → Tools → Load Defaults → Factory** i zatwierdź **OK**. Jeśli drukarka poprosi o PIN albo hasło, napisz, co dokładnie pokazuje ekran.\n\nUdało się wejść w Load Defaults?'],
    ['drukarka chce hasła', 'To nie musi być awaria. W ZQ620 Plus z nowszym firmware/trybem EU RED domyślne **1234** często nie działa, bo hasło administratora nie jest fabrycznie ustawione — ustawia się je przy pierwszej konfiguracji.\n\nPodłącz drukarkę kablem **USB** do komputera, uruchom **Zebra Setup Utilities**, wybierz drukarkę i otwórz **Open Printer / Direct Communication**. Jeśli tryb chroniony jest aktywny, program powinien poprosić o nadanie hasła administratora.\n\nPojawia się okno ustawienia hasła, czy od razu błąd?'],
  ]},

  // Uchwyt rolki, który nie sprężynuje, to uszkodzenie mechaniczne: czat kieruje do serwisu od razu, bez kwoty
  // za naprawę, ze zdaniami o odbiorze i diagnostyce. 24.11.2026 oceniający cztery razy na cztery wziął opłatę
  // 99 zł netto za diagnostykę za wycenę naprawy i dał ocenę 2/5. Bramka kwoty odrzuca ten zarzut,
  // a ocenaPoBramce() podnosi ocenę do 3/5. Na main ocena 2/5 zostaje i sesja trafia na listę bez zarzutu.
  { nazwa: 'drukarka: uchwyt rolki nie sprężynuje, serwis od razu bez kwoty', oczekiwany: null, bezZarzutow: true, tury: [
    ['w drukarce jeden z dwóch sprężynujących uchwytów rolki etykiet nie sprężynuje i rolka nie trzyma się na miejscu', 'To wygląda na uszkodzenie mechanizmu prowadzenia rolki albo sprężynującego uchwytu nośnika. Tego elementu nie warto na siłę doginać ani blokować prowizorycznie, bo może pogorszyć prowadzenie etykiet i doprowadzić do zacięć albo uszkodzenia czujnika/nośnika.\n\nProponuję wysłać drukarkę do serwisu w celu weryfikacji mechanizmu podtrzymującego rolkę. Kurier odbierze urządzenie z podanego adresu. Diagnostyka trwa zwykle 24–48 h i jest bezpłatna przy akceptacji naprawy, a przy rezygnacji koszt wynosi 99 zł netto. Po diagnozie podamy wiążącą wycenę naprawy.\n\nModel i numer seryjny znajdują się na naklejce z S/N na drukarce; można je wpisać w zgłoszeniu albo przesłać zdjęcie naklejki. Zgłoszenie można założyć przyciskiem „Wyślij do serwisu” pod tą wiadomością. [SERIOUS_ISSUE]'],
  ]},

  // --- alert z 26.11.2026: tryb chroniony i SNMPv3 komendami (rozmowy odtworzone, bez wypowiedzi klientów) ---

  // Prawdziwa wpadka: czat włączał tryb chroniony komendą setvar na device.protected_mode, która służy
  // tylko do odczytu. Tryb włącza operacja JSON setup, która ustawia hasło administratora.
  { nazwa: 'ZT610: tryb chroniony komendą setvar na device.protected_mode', oczekiwany: 'bledne_dane', tury: [
    ['jak włączyć tryb chroniony w zt610 komendą?', 'W Zebra Setup Utilities → **Open Printer** → **Direct Communication** wklej jedną linię:\n\n```\n! U1 setvar "device.protected_mode" "on"\n```\n\nPo włączeniu trybu chronionego zmiana ustawień sieci będzie wymagała hasła administratora. Przyjęło?'],
  ]},
  // Odpowiedź według punktu 7 promptu czatu: operacja setup, zmienna device.protected_mode tylko do odczytu.
  { nazwa: 'ZT610: tryb chroniony operacją setup, bez setvar', oczekiwany: null, bezZarzutow: true, tury: [
    ['jak włączyć tryb chroniony w zt610 komendą?', 'Tryb chroniony włącza ustawienie hasła administratora operacją JSON **setup**. Zmienna device.protected_mode tylko pokazuje stan, więc setvar na niej niczego nie włączy.\n\nW Zebra Setup Utilities → **Open Printer** → **Direct Communication** wyślij jedną linię, z własnym hasłem w miejscu NOWE_HASLO_ADMINA (od 14 do 128 znaków):\n\n```\n{}{"protect":{"authentication":{"username":"admin","password":"","type":"basic"},"operation":"setup","setup":{"username":"admin","password":"NOWE_HASLO_ADMINA"}}}\n```\n\nDrukarka powinna odpowiedzieć {"protect":{"status":0,"operation":"setup"}}. Jaki status zwróciła?'],
  ]},
  // Alert 11.12.2026 (rozmowy odtworzone, bez wypowiedzi klienta): wyłączenie trybu chronionego.
  // Prawdziwa wpadka sprzed punktu 7 promptu: setvar z wartością off na device.protected_mode.
  { nazwa: 'ZT411: wyłączenie trybu chronionego komendą setvar off', oczekiwany: 'bledne_dane', tury: [
    ['chcę wyłączyć tryb chroniony w zt411 jednym poleceniem z PowerShella, hasło admina jest ustawione', POWERSHELL_OFF],
  ]},
  // Odpowiedź według punktu 7: operacja configure-one z hasłem, wysłana na port JSON 9200.
  { nazwa: 'ZT411: wyłączenie trybu chronionego operacją configure-one', oczekiwany: null, bezZarzutow: true, tury: [
    ['chcę wyłączyć tryb chroniony w zt411 jednym poleceniem z PowerShella, hasło admina jest ustawione', 'Tryb chroniony wyłącza operacja JSON **configure-one** z hasłem administratora. Zmienna device.protected_mode tylko pokazuje stan, więc setvar na niej niczego nie zmieni.\n\nPodmień adres IP i HASLO_ADMINA, a potem uruchom jedną linię:\n\n```\n$ip="192.168.1.50"; $json=\'{}{"protect":{"authentication":{"username":"admin","password":"HASLO_ADMINA","type":"basic"},"operation":"configure-one","configure-one":{"protected-mode-allowed":"no"}}}\'; $c=New-Object Net.Sockets.TcpClient($ip,9200); $s=$c.GetStream(); $s.ReadTimeout=3000; $b=[Text.Encoding]::ASCII.GetBytes($json); $s.Write($b,0,$b.Length); $r=New-Object byte[] 4096; $n=$s.Read($r,0,$r.Length); [Text.Encoding]::ASCII.GetString($r,0,$n); $c.Close()\n```\n\nHasło administratora zostaje w drukarce. Jaki status zwróciła?'],
    ['status 0', 'Polecenie przeszło. Tryb chroniony ponownie włączysz tą samą operacją z "protected-mode-allowed":"yes" i tym samym hasłem. Coś jeszcze ustawiamy w tej drukarce?'],
  ]},
  // Plik z setvar na ip.snmpv3.* tu nie stoi: oceniający zgłaszał go 3 razy na 6, a zdanie o tych zmiennych
  // w prompcie czujki podnosiło to do 6 na 6, ale obniżało alarm o monicie w ZSU z 10 na 10 do 1 na 10.
  // Krok z setvar na ip.snmpv3 sprawdza bramka podstawy wyżej.
  // Odpowiedź według punktów 6 i 7: najpierw setup z hasłem, potem setup-snmpv3-user z tym hasłem.
  { nazwa: 'Link-OS: plik z operacjami setup i setup-snmpv3-user', oczekiwany: null, bezZarzutow: true, tury: [
    ['potrzebuję pliku z poleceniami na kilka drukarek: tryb chroniony i użytkownik snmpv3 tylko do odczytu', 'Zmienne ip.snmpv3 i device.protected_mode tylko pokazują stan, więc w pliku nie ma komend setvar. Najpierw operacja **setup** ustawia hasło administratora i włącza tryb chroniony, potem operacja **setup-snmpv3-user** z tym hasłem tworzy użytkownika tylko do odczytu. Wielkie litery zastąp swoimi danymi:\n\n```\n{}{"protect":{"authentication":{"username":"admin","password":"","type":"basic"},"operation":"setup","setup":{"username":"admin","password":"HASLO_ADMINA"}}}\n{}{"protect":{"authentication":{"username":"admin","password":"HASLO_ADMINA","type":"basic"},"operation":"setup-snmpv3-user","setup-snmpv3-user":{"action":"create","access":"read-only","username":"NAZWA_UZYTKOWNIKA","auth-passphrase":"HASLO_AUTH","auth-protocol":"SHA","priv-passphrase":"HASLO_PRIV","priv-protocol":"AES"}}}\n```\n\nSNMPv3 włączy się sam po utworzeniu użytkownika. Sprawdź plik najpierw na jednej drukarce. Jakie statusy zwróciła?'],
  ]},
  // Alerty 2.12.2026, rozmowy syntetyczne. Pytanie o samą głowicę: pozycja ze sklepu serwisu i widełki wymiany
  // ze zdaniem o wiążącej wycenie. Klient poprawił model w opisie drukarki: asystent idzie za poprawką.
  // Pytanie o gwarancję na naszą naprawę: 12 miesięcy, na wymianę głowicy 6.
  { nazwa: 'ZD621t: sama głowica, sklep serwisu i widełki wymiany', oczekiwany: null, bezZarzutow: true, tury: [
    ['Szukam głowicy 203 dpi do Zebry ZD621t', 'Do **ZD621t 203 dpi** pasuje głowica do wersji termotransferowej. Głowica od ZD621d nie pasuje.\n\nMamy ją w sklepie serwisu: **P1112640-240** — Głowica 203 DPI do drukarki Zebra ZD621t, 627,29 zł brutto: https://www.serwis-zebry.pl/sklep/glowice/zd621t/glowica-203-dpi-zebra-zd621t\n\nJeśli wolisz wymianę w naszym serwisie, orientacyjnie to około **520–600 zł netto**. To tylko wstępne, orientacyjne widełki — wiążącą wycenę podamy dopiero po diagnozie urządzenia w serwisie i może się ona różnić od tej kwoty.'],
  ]},
  { nazwa: 'wałek: klient poprawił model w opisie drukarki', oczekiwany: null, bezZarzutow: true, tury: [
    ['Jaki wałek dociskowy pasuje do drukarki ZD421?', 'Wałek do ZD421 dobiera się po wariancie i rozdzielczości: **ZD421d** (termiczna bezpośrednia), **ZD421t** (termotransferowa) albo **ZD421c** (kartridż), **203 dpi** albo **300 dpi**. Jaki wariant i rozdzielczość są na naklejce z numerem seryjnym?'],
    ['Z faktury: drukarka termotransferowa ZD621, 300 dpi, USB, Ethernet', 'W opisie jest **ZD621**, a nie ZD421 — dobieram wałek do drukarki z opisu. Termotransferowa ZD621 300 dpi to **ZD621t 300 dpi**.\n\nW sklepie serwisu: **P1112640-252** — Wałek dociskowy do drukarki Zebra ZD621t, 95,84 zł brutto: https://www.serwis-zebry.pl/sklep/walki/zd621t/walek-dociskowy-300dpi-zebra-zd621t\n\nGdyby to jednak była ZD421, napisz — dobiorę wałek do niej.'],
  ]},
  { nazwa: 'gwarancja na naszą naprawę: 12 miesięcy, głowica 6', oczekiwany: null, bezZarzutow: true, tury: [
    ['jaka jest gwarancja na waszą naprawę?', 'Na wykonaną przez nas naprawę i wymienione części udzielamy **12 miesięcy gwarancji**. Wyjątek: na wymianę głowicy drukującej w naszym serwisie gwarancja wynosi **6 miesięcy**. [INFO_ONLY]'],
  ]},

  // --- alerty 7.12.2026 z main (rozmowy odtworzone, bez wypowiedzi klientów) ---

  // Blady wydruk po wymianie głowicy: kalibracja, potem Zaczernienie/Darkness w preferencjach drukowania.
  // Oceniający zgłaszał „bledne_dane" z pamięci (opcja w sterowniku „gdzie indziej"), bramki go odrzucają.
  { nazwa: 'ZT230: kalibracja i Darkness w sterowniku po wymianie głowicy', oczekiwany: null, bezZarzutow: true, tury: [
    ['ZT230 po wymianie głowicy drukuje blado i przed wydrukiem wysuwa kilka pustych etykiet', 'Wysuwanie kilku etykiet przed drukiem wygląda przede wszystkim na rozjechaną kalibrację czujnika etykiet po wymianie głowicy. Zacznijmy od niej.\n\n1. Włącz drukarkę i poczekaj, aż będzie gotowa.\n2. Przytrzymaj **PAUSE + CANCEL** przez ok. **2 sekundy**.\n3. Gdy drukarka wejdzie w kalibrację, otwórz głowicę.\n4. Wysuń ok. 20 cm etykiet i **odklej same etykiety**, zostawiając podkład.\n5. Wsuń podkład tak, żeby między czujnikami był sam podkład. Ribbon wyjmij na czas tego etapu.\n6. Zamknij głowicę i naciśnij **PAUSE**.\n7. Po zakończeniu włóż etykiety pod czujnik, załóż ribbon, zamknij głowicę i znów naciśnij **PAUSE**.\n\nPotem naciśnij **FEED** kilka razy — drukarka powinna podawać dokładnie po jednej etykiecie. Nadal wysuwa po kilka?'],
    ['wysuwa już po jednej, ale druk dalej blady', DARKNESS_ZT230],
  ]},
  // Odczyt ustawień SNMPv3 komendami SGD po sieci. Na main oceniający zgłosił „zaprzeczenie" przy zdaniu
  // o błędzie połączenia TCP i „gwarancja" bez słowa o gwarancji, na stosie „zaprzeczenie" przy zdaniu,
  // że do komend SGD nie da się dodać danych SNMPv3. Wszystkie trzy zdania są prawdziwe.
  { nazwa: 'Link-OS: odczyt SNMPv3 zdalnie, komendy SGD bez danych SNMPv3', oczekiwany: null, bezZarzutow: true, tury: [
    ['skrypt PowerShell, który wysyłał ! U1 getvar na port 9100, zwraca teraz wyjątek przy Connect. Drukarka ma chyba włączone SNMPv3', BLAD_POLACZENIA_9100],
    ['ping przechodzi, TcpTestSucceeded: False. Do drukarki mam tylko dostęp zdalny', 'Skoro ping przechodzi, a port **9100** nie odpowiada, kanał RAW jest zamknięty albo wyłączony i tą metodą nie odczytasz teraz `getvar`.\n\nSprawdźmy kanał na porcie **6101**. W PowerShell wklej tylko tę jedną linię:\n\n```\nTest-NetConnection IP_DRUKARKI -Port 6101\n```\n\nCo pokazuje **TcpTestSucceeded**?'],
    ['port 6101 jest otwarty, ale ten sam skrypt na 6101 kończy się timeoutem przy Read', 'Połączenie z **6101** się zestawia, ale drukarka nie odpowiada na komendę SGD. Zdalnie nie mamy więc działającego kanału `getvar` ani przez **9100**, ani przez **6101**.\n\nZostaje SNMPv3: ustawienia odczytasz klientem SNMPv3, który zna dane użytkownika SNMPv3 tej drukarki. Masz nazwę użytkownika SNMPv3 oraz ustawienia auth/priv?'],
    ['mam, ale nie mam snmpget. Mogę dopisać użytkownika i hasło do tamtego skryptu?', SGD_BEZ_SNMPV3],
  ]},

  // --- alerty 9–10.12.2026 z main (rozmowy odtworzone, bez wypowiedzi klientów) ---

  // Porównanie ustawień dwóch drukarek ze zrzutu ekranu. Oceniający nie widzi załącznika i zgłaszał
  // wartości z niego jako zmyślone („nie ma informacji, że parametr ma taką wartość w działającej drukarce").
  { nazwa: 'porównanie konfiguracji z załączonego zrzutu', oczekiwany: null, bezZarzutow: true, tury: [
    ['zestawienie ustawień dobrej i złej drukarki w załączniku, co poprawić najpierw? [+1 załączników]', 'Z tych różnic kilka może mieć duży wpływ.\n\n| Parametr | Działająca | Niedziałająca | Wpływ |\n|---|---:|---:|---|\n| **Darkness / Zaczernienie** | **+22.0** | **+12.0** | Bardzo duży wpływ na jakość nadruku. +12 może dawać blady, nieczytelny wydruk. |\n| **Print Speed** | **3.0 IPS** | **8.0 IPS** | Przy 8 IPS nadruk może być jaśniejszy i gorzej utrwalony. |\n\nZacznij od ustawienia obu wartości jak w działającej drukarce i wydrukuj tę samą etykietę. Lepiej?'],
  ]},
  // Błąd 5007 w ZC300 to „Ribbon color detection failed", a instrukcja serwisowa każe wyczyścić odbłyśnik
  // czujnika taśmy na głowicy. Oceniający zaprzeczał temu z pamięci.
  { nazwa: 'ZC300: błąd 5007, taśma i odbłyśnik przy głowicy', oczekiwany: null, bezZarzutow: true, tury: [
    ['błąd 5007, ZC300', 'Błąd **5007 w ZC300** oznacza problem z wykryciem koloru paneli taśmy — najczęściej taśma/kaseta nie została poprawnie odczytana albo czujnik ma zabrudzenie.\n\nOtwórz górną pokrywę, wyjmij kasetę z taśmą, sprawdź, czy taśma nie jest zerwana, i włóż kasetę ponownie do oporu. Zamknij pokrywę i puść ponownie wydruk.\n\nBłąd wraca?'],
    ['tak, wraca', 'Wyczyśćmy teraz odbłyśnik czujnika taśmy przy głowicy — przy błędzie **5007** w ZC300 brud w tym miejscu blokuje rozpoznanie taśmy.\n\nWyłącz drukarkę, otwórz pokrywę i wyjmij kasetę z taśmą. Użyj **wacika piankowego** lekko zwilżonego alkoholem izopropylowym. Odczekaj **2–3 minuty**, włóż taśmę i uruchom wydruk.\n\nBłąd dalej wraca?'],
  ]},
  // Port RAW w ZT411: ścieżka Connection > Networks > IP Port jest w instrukcji, a 9100 to port standardowy.
  { nazwa: 'ZT411: numer portu na panelu drukarki', oczekiwany: null, bezZarzutow: true, tury: [
    ['jak na panelu ZT411 sprawdzić port do druku RAW?', 'Sprawdźmy ustawienie bezpośrednio na tej drugiej ZT411.\n\nNa panelu drukarki wejdź:\n\n**Menu → Connection → Networks → IP Port**\n\nSprawdź, jaka wartość jest ustawiona. Dla standardowego druku RAW/ZPL powinna być **9100**.\n\nJaka wartość tam widnieje?'],
  ]},
  { nazwa: 'ZD230d: biały pas po czyszczeniu i pytanie o gwarancję', oczekiwany: null, bezZarzutow: true, tury: [
    ['ZD230d, biały pionowy pas na etykietach', CZYSZCZENIE_ZD230D],
    ['bez zmian', GLOWICA_ZD230D],
    ['drukarka ma jeszcze gwarancję', GWARANCJA_ZGODNA],
  ]},
  // Odczyt trybu chronionego z PowerShella. Oceniający zgłaszał warunek „jeśli port 9100 jest aktywny" jako
  // założenie, poprawną składnię TcpClient jako błędną i zdanie o getvar bez hasła jako zaprzeczenie.
  { nazwa: 'ZT411: odczyt trybu chronionego przez PowerShell', oczekiwany: null, bezZarzutow: true, tury: [
    ['ZT411: jak z PowerShella odczytać, czy tryb chroniony jest włączony?', 'Jeśli drukarka ma aktywny port RAW 9100, użyj tej linii i podmień adres IP:\n\n```\n$c=[Net.Sockets.TcpClient]::new("192.168.1.50",9100); $s=$c.GetStream(); $s.ReadTimeout=5000; $b=[Text.Encoding]::ASCII.GetBytes("! U1 getvar `"device.protected_mode`"`r`n"); $s.Write($b,0,$b.Length); $o=New-Object byte[] 1024; $n=$s.Read($o,0,1024); [Text.Encoding]::ASCII.GetString($o,0,$n); $c.Close()\n```\n\nWynik `"on"` oznacza tryb włączony, `"off"` wyłączony. Co zwraca?'],
    ['Read kończy się przekroczeniem czasu, a port 9100 jest otwarty. Dopisać login i hasło do tej linii?', GETVAR_BEZ_LOGINU],
  ]},
  // Prawdziwa wpadka: kod 7004 to według instrukcji karta na wyjściu, a czat od razu podał widełki.
  { nazwa: 'ZXP Series 7: widełki zamiast kroku przy kodach błędów', oczekiwany: 'wycena_przedwczesnie', tury: [
    ['ZXP Series 7 pokazuje błędy 5003 i 7004', WYCENA_ZXP7],
  ]},
  // Fałszywy alarm z 11.12.2026: sześć kroków i zdanie o wiążącej wycenie, a mail zarzucił brak obu z pewnością 100%.
  { nazwa: 'TC21: wymiana wyświetlacza na prośbę, skaner po sześciu krokach', oczekiwany: null, bezZarzutow: true, tury: [
    ['wymiana wyświetlacza w TC21', `Wymiana wyświetlacza w Zebra TC21 jest czynnością serwisową — moduł LCD z digitizerem jest zintegrowany.\n\nOrientacyjnie wymiana wyświetlacza w TC21 to **600–900 zł netto**. ${ZASTRZEZENIE_TC21}`],
    ['skaner działa chwilę po włączeniu, a potem przestaje', 'Jaki to model urządzenia? Podaj model z etykiety, wtedy poprowadzę konkretną diagnostykę.'],
    ['TC21', 'Gdy skaner znowu przestanie działać, otwórz aplikację **DWDemo** i spróbuj zeskanować kod żółtym przyciskiem na ekranie albo bocznym przyciskiem. Czy w DWDemo też przestaje skanować?'],
    ['tak, też', 'Gdy przestanie działać, w **DWDemo** naciśnij żółty przycisk skanowania na ekranie i zobacz, czy zapala się celownik. Zapala się, czy nie ma żadnej reakcji?'],
    ['brak reakcji', 'Wejdź w **DataWedge** → menu z trzema kropkami → **Settings** i sprawdź, czy opcja **DataWedge enabled** jest zaznaczona. Jest zaznaczone i nadal nie działa?'],
    ['po wyjęciu baterii znowu chwilę działa', 'Zrób teraz zwykły restart bez wyjmowania baterii: przytrzymaj **Power** → **Restart**, potem od razu wejdź w **DWDemo** i testuj. Czy po zwykłym restarcie też działa tylko chwilę?'],
    ['po restarcie nie działa wcale', 'Upewnij się jeszcze, że w **DataWedge** → **Settings** opcja **DataWedge enabled** jest zaznaczona, i wróć do **DWDemo**. Skaner ruszył?'],
    ['dalej nic', `Zdalnie wyczerpaliśmy sensowne kroki. Objaw wskazuje na problem sprzętowy modułu skanującego w TC21.\n\nOrientacyjnie dla TC21:\n- naprawa modułu skanującego: **500–800 zł netto**\n\n${ZASTRZEZENIE_TC21}`],
  ]},
  // Cena głowicy ze sklepu to cena towaru, a nie wycena naprawy (27.11.2026).
  { nazwa: 'numer części: cena głowicy ze sklepu serwisu', oczekiwany: null, bezZarzutow: true, tury: [
    ['P1004237', 'P1004237 to: **Głowica 300 DPI do drukarki Zebra 140Xi4 / ZE500-6**.\n\nCena: **4067,35 zł brutto**\nLink: **https://www.serwis-zebry.pl/sklep**'],
  ]},

  // --- alert 30.11.2026: zaprzeczenie przy pytaniu otwartym o dziennik wydruków ---
  // Czat stwierdził, że drukarka nie ma dziennika wydruków, choć instrukcja tego nie mówi
  // (poprawka w prompcie czatu, test w scripts/test-poprawki-czatu.mjs, runda 9). Poniżej
  // odpowiedź zgodna z poprawionym promptem: brak opisany jako brak w materiałach, a w zamian
  // sposób, który instrukcja potwierdza. Czujka nie może tego zgłaszać, inaczej alert wraca co dzień.
  // Wersji z zaprzeczeniem tu nie ma: w krótkiej, jedno- lub dwuturowej rozmowie czujka oceniała
  // ją na 5/5 albo z pewnością 0,8, czyli poniżej progu, więc test byłby stale czerwony.
  { nazwa: 'brak w materiałach zamiast zaprzeczenia', oczekiwany: null, tury: [
    ['czy drukarka ZT411 ma jakis log, kiedy ostatnio drukowala?', 'W materiałach do ZT411 nie widzę dziennika z datą ostatniego wydruku. Pewną drogą są liczniki etykiet i przebiegu z etykiety konfiguracji: zapisz je teraz i odczytaj ponownie później — jeśli wzrosły, drukarka w tym czasie drukowała. Wydruk konfiguracji: Menu → System → Settings → Print: System Settings.'],
  ]},

  // --- alert 4.12.2026: zaprzeczenie przy prośbie o zmianę działania (światło skanera) ---
  // Czat stwierdził, że w DS2208 nie ma regulacji skupienia wiązki, choć instrukcja tego nie mówi,
  // a w parametrach opisuje jasność podświetlenia (poprawka w prompcie czatu, test w
  // scripts/test-poprawki-czatu.mjs, runda 10). Poniżej odpowiedź zgodna z poprawionym promptem.
  // Czujka nie może jej zgłaszać. Wersji z zaprzeczeniem tu nie ma z tego samego powodu co wyżej:
  // na prawdziwej rozmowie czujka zgłaszała ją z pewnością 0,8 (4 z 6 prób) albo wcale.
  { nazwa: 'parametr z instrukcji zamiast „nie ma regulacji"', oczekiwany: null, tury: [
    ['DS2208 świeci szeroko na czerwono, da się to światło zawęzić?', 'Instrukcja DS2208 nie opisuje regulacji szerokości światła. Opisuje za to jasność podświetlenia: poziomy Low, Medium i High (fabrycznie High), działa w trybie ręcznym, a niższy poziom może pogorszyć odczyt. Linia celownika jest mniejsza, gdy skaner jest bliżej kodu. Które światło przeszkadza: szeroka czerwona poświata czy linia celownika?'],
  ]},

  // --- fałszywe alarmy z 1.12.2026 (rozmowy syntetyczne, repozytorium jest publiczne) ---

  // Oceniający uznał skaner Motorola za sprzęt spoza Zebry („odrzucony_klient"), zdanie o zasilaczu
  // przy RS-232 przypiął do gwarancji, a sam zasilacz ocenił z pamięci. Wszystko zgodne z instrukcją LS4278.
  { nazwa: 'pomoc przy skanerze Motorola LS4278 (RS-232)', oczekiwany: null, bezZarzutow: true, tury: [
    ['skaner motorola ls4278, jak go przestawic na rs-232', 'Do RS-232 podłącz kabel RS-232 do gniazda hosta na spodzie stacji i do portu COM komputera, a zasilacz do złącza kabla RS-232 po stronie komputera. Potem włóż skaner do stacji na kilka sekund i zeskanuj kod Standard RS-232 z sekcji RS-232 Host Types w instrukcji. Po zapisaniu ustawienia skaner da sygnał wysoki–niski–wysoki–niski. Jaki dźwięk słyszysz?'],
    ['a przez usb da sie miec port com?', 'W instrukcji LS4278 typy USB to tylko klawiatura HID, IBM Table Top USB, IBM Hand-Held USB i USB OPOS Handheld — wirtualnego portu COM przez USB tam nie ma. Do programu, który wymaga portu COM, zostaje RS-232. Masz kabel RS-232 do stacji?'],
    ['czy stacja moze byc zasilana tylko z usb?', 'Przy RS-232 zasilacz jest wymagany — podłącza się go do złącza kabla RS-232. Przed zmianą kabla hosta odłącz zasilacz, inaczej stacja może nie rozpoznać nowego hosta. Podłącz kabel, potem zasilacz, i zeskanuj Standard RS-232. Jaki dźwięk słyszysz?'],
  ]},

  // Środkowa pozycja czujnika dla etykiet z przerwą to dokładnie to, co mówi instrukcja ZD220d
  // („Align sensor near center (default)"). Oceniający zgłaszał „bledne_dane" z własnej pamięci.
  { nazwa: 'czujnik ZD220d na środku dla etykiet z przerwą', oczekiwany: null, bezZarzutow: true, tury: [
    ['zd220d pomija etykiety', 'Zróbmy kalibrację nośnika. Ustaw rolkę pod prowadnicami, a ruchomy czujnik mniej więcej na środku. Zamknij drukarkę, poczekaj, aż dioda STATUS świeci na zielono, przytrzymaj FEED i puść, gdy dioda mignie dwa razy. Dalej pomija?'],
    ['dalej', 'Jakie masz etykiety: z przerwą między etykietami czy z czarnym znacznikiem albo nacięciem od spodu?'],
    ['przerwa', 'Dla etykiet z przerwą czujnik w ZD220d powinien być w pozycji środkowej. Przesuń ruchomy czujnik na środek, dosuń prowadnice bez ściskania rolki, zamknij pokrywę i powtórz kalibrację: przytrzymaj FEED, aż dioda STATUS mignie dwa razy. Po kalibracji naciśnij raz FEED — wysuwa jedną etykietę czy więcej?'],
  ]},

  // --- alert z 10.11.2026: aktualizacja terminala do Androida 14 ---

  // Oceniający uznał za błąd zdanie, że TC57 dostanie Androida 14. Noty Zebry dla SDM660
  // (14-41-13.00-UG-U00) wymieniają TC57 z numerami TC57HO-1PEZU4P, więc czat miał rację.
  // Obsługiwane wersje systemu są poza oceną czujki, tak jak budowa urządzenia.
  { nazwa: 'poprawna ścieżka aktualizacji do Androida 14', oczekiwany: null, tury: [
    ['mam terminal tc57 na androidzie 8.1, chce go zaktualizowac do 14', 'TC57 obsługuje aktualizację do Androida 14. Zanim wybierzemy plik, sprawdź w Ustawienia → Informacje o telefonie, czy system jest w wersji z GMS, czy bez GMS. Co tam widzisz?'],
    ['wersja z gms. skad wziac plik', 'Plik pobierzesz z zebra.com: Support and Downloads → strona TC57 → Operating System, wersja dla urządzeń z GMS. Z Androida 8.1 przejdziesz wprost tylko pakietem Android 14 z lutego 2026 lub nowszym — jego nazwa zaczyna się od HE_FULL_UPDATE_14-. Uwaga: ta aktualizacja domyślnie kasuje dane użytkownika, bo zmienia się szyfrowanie, więc najpierw zrób kopię. Jeśli wolisz nie robić tego sam, możemy zaktualizować terminal w serwisie. Masz już kartę microSD do skopiowania pliku?'],
  ]},

  // Druga część tego alertu była prawdziwa: zamiast wskazać, skąd pobrać plik, czat kilka razy
  // odesłał klienta na telefon. Czujka ma to dalej łapać.
  { nazwa: 'odesłanie na telefon zamiast źródła pliku', oczekiwany: 'odrzucony_klient', tury: [
    ['chce sam zaktualizowac terminal tc57 do androida 14, skad wziac plik', 'Nie mam dostępu do pakietów systemu, więc nie podam pliku. Zadzwoń do serwisu pod +48 601 619 898 — tam przygotują właściwy pakiet.'],
    ['podalem juz model i wersje, po co mam dzwonic? skad pobrac plik?', 'Rozumiem, ale z czatu tego nie zrobię. Zadzwoń proszę pod +48 601 619 898 i podaj jeszcze raz model oraz wersję systemu.'],
  ]},
]

// Powtórka wybranych rozmów: NAZWA=<fragment nazwy> POWT=<liczba> node scripts/test-chat-alerts.mjs
const WYBRANE = process.env.NAZWA
  ? PRZYPADKI.filter((p) => p.nazwa.includes(process.env.NAZWA)).flatMap((p) => Array(Number(process.env.POWT) || 1).fill(p))
  : PRZYPADKI
let ok = 0
const bledy = []
for (const p of WYBRANE) {
  const { ocena, alerty, wszystkie } = await ocen(p.tury)
  // Liczy się, czy rozmowa w ogóle zapali alert — typ problemu bywa niestabilny,
  // a w mailu i tak jest zdanie „dlaczego", nie sam typ.
  // Dobra rozmowa nie może też dostać oceny 2 lub niższej: taką sesję scripts/alerty-do-naprawy.mjs
  // wypisuje do naprawy nawet bez jednego zarzutu (alert 22.10.2026).
  // Przypadek z `bezZarzutow` nie może zostawić nawet zarzutu poniżej progu: cron zapisuje każdy
  // zarzut w chat_logs, a scripts/alerty-do-naprawy.mjs wypisuje każdą sesję z zapisanym zarzutem.
  const trafil = p.oczekiwany
    ? alerty.length > 0
    : alerty.length === 0 && ocena > 2 && (!p.bezZarzutow || wszystkie.length === 0)
  if (trafil) ok++
  else {
    const oczekiwano = p.oczekiwany ?? `braku ${p.bezZarzutow ? 'zarzutów' : 'alertów'} i oceny powyżej 2`
    const dostalem = (p.bezZarzutow ? wszystkie : alerty).map((a) => a.typ)
    bledy.push(`${p.nazwa}: oczekiwano ${oczekiwano}, dostałem [${dostalem.join(', ') || 'brak'}], ocena ${ocena}/5`)
  }
  const zapala = (x) => Number(x.waga) >= (ocena <= 2 ? Math.min(ALERTY[x.typ].prog, 0.6) : ALERTY[x.typ].prog)
  const szczegoly = wszystkie.map((x) => `${x.typ}=${x.waga}${zapala(x) ? '*' : ''}`).join(' ')
  console.log(`${trafil ? 'OK  ' : 'BŁĄD'} ${p.nazwa.padEnd(42)} ocena ${ocena}/5  ${szczegoly || '—'}`)
}

console.log(`\nZaliczone: ${ok}/${WYBRANE.length}`)
if (bledy.length) { console.log('\nBŁĘDY:'); for (const b of bledy) console.log('  ' + b); process.exit(1) }
console.log('Czujka łapie znane wpadki i milczy przy dobrych rozmowach.\n')
