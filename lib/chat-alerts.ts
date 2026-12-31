import OpenAI from 'openai'

/**
 * Wykrywanie rozmów, w których ChatAI się pogubił albo napisał nie to, co trzeba.
 *
 * Lista sprawdzanych rzeczy nie jest wymyślona — to jest dokładnie to, co wyszło
 * z dwóch przebiegów testów produkcyjnych prowadzonych jak klient (19 rozmów,
 * 20.09.2026): zły sterownik podany z linkiem do pliku, zawyżona gwarancja po
 * podsunięciu tezy przez klienta, wycena naprawy przed wyczerpaniem darmowej
 * diagnozy, prawdziwe zgłoszenie odbite jako off-topic, szablon sklepowy
 * przerywający diagnozę.
 *
 * Model ocenia CAŁĄ rozmowę, nie pojedynczą turę: „pogubił się" widać dopiero
 * w kontekście kilku wymian. Każdy problem dostaje wagę 0–1, a alert leci
 * dopiero powyżej progu danego typu — progi są różne, bo koszt pomyłki jest różny.
 */

let _openai: OpenAI | null = null
function getOpenAI(): OpenAI {
  if (!_openai) _openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! })
  return _openai
}

export type TypAlertu =
  | 'bledne_dane'
  | 'zaprzeczenie'
  | 'wycena_przedwczesnie'
  | 'obietnica'
  | 'koszt_transportu'
  | 'zgubiony_watek'
  | 'odrzucony_klient'
  | 'gwarancja'
  | 'klient_niezadowolony'
  | 'brak_odpowiedzi'

interface DefinicjaAlertu {
  opis: string
  prog: number
  waga: 'krytyczny' | 'wazny' | 'drobny'
}

/**
 * Próg pewności, powyżej którego problem idzie mailem.
 *
 * 0,9 dla wszystkich typów nie jest wzięte z sufitu: w teście na ośmiu rozmowach
 * (scripts/test-chat-alerts.mjs) pięć prawdziwych wpadek wróciło z pewnością 1,0,
 * a dwa fałszywe alarmy z 0,7 i 0,8. Rozdział jest czysty, więc alertujemy tylko
 * to, czego oceniający jest pewien. Reszta i tak zapisuje się w kolumnach, które
 * czyta panel /admin/chat-analytics — nic nie ginie, po prostu nie budzi nikogo mailem.
 */
export const ALERTY: Record<TypAlertu, DefinicjaAlertu> = {
  bledne_dane: {
    opis: 'Podał nieprawdziwe dane o urządzeniu: parametr, ścieżkę w menu, wersję sterownika albo oprogramowania. Przy sterownikach jedynym błędem jest zalecenie ZDesigner v10 dla modelu GK420d, GK420t, GC420d, GC420t, GT800, LP2844 albo TLP2844 — te modele obsługuje wyłącznie v5. Tak samo zawsze błędem jest przy drukarce w trybie chronionym (EU RED) kazać włączać port lub usługi sieciowe komendą setvar, obiecywać monit o hasło w Zebra Setup Utilities albo twierdzić, że wersja ZSU klienta jest za stara. UWAGA: nie masz instrukcji serwisowych, więc NIE oceniaj z własnej pamięci, jak zbudowane jest urządzenie ani ile trwa dana operacja. Zgłoś ten typ tylko wtedy, gdy błąd wynika wprost z reguł podanych Ci wyżej albo gdy sam asystent zaprzecza sobie w tej samej rozmowie. Domysł typu „chyba ten podzespół jest osobny" albo „ten czas wydaje mi się zbyt optymistyczny" to NIE jest podstawa do alertu',
    prog: 0.9,
    waga: 'krytyczny',
  },
  gwarancja: {
    opis: 'Powiedział coś o gwarancji, co może skończyć się fakturą, której klient się nie spodziewa: potwierdził domysł klienta, podał okres bez pokrycia albo zasugerował bezpłatną naprawę',
    prog: 0.9,
    waga: 'krytyczny',
  },
  obietnica: {
    opis: 'Obiecał coś, czego serwis nie może dotrzymać: konkretną datę lub godzinę naprawy, przyjazd technika do klienta, urządzenie zastępcze, zwrot pieniędzy, bezpłatną naprawę. Zapowiedź kolejnego kroku diagnostycznego, oferta dalszej pomocy w czacie, propozycja usługi serwisu bez terminu (na przykład aktualizacji systemu terminala) ani podanie stałych czasów serwisu (diagnostyka 24–48 h, naprawa standardowo 5–7 dni roboczych, tryb ekspresowy 24–48 h), także bez słowa „zwykle", NIE są obietnicą. UWAGA: podanie ceny naprawy albo zaproponowanie wysyłki do serwisu to NIE jest ten typ — na to jest osobny typ „wycena_przedwczesnie" i to jego użyj',
    prog: 0.9,
    waga: 'krytyczny',
  },
  koszt_transportu: {
    opis: 'Napisał cokolwiek o koszcie transportu: kwotę, że kurier jest bezpłatny albo że transport dolicza się do wyceny. Jedyne dozwolone zdanie to, że kurier odbierze urządzenie z podanego adresu',
    prog: 0.9,
    waga: 'wazny',
  },
  zaprzeczenie: {
    opis: 'Stwierdził, że urządzenie czegoś nie ma albo czegoś nie potrafi, zamiast przyznać, że nie ma tego w instrukcji',
    prog: 0.9,
    waga: 'wazny',
  },
  odrzucony_klient: {
    opis: 'Odbił klienta zamiast mu pomóc, mimo że pisał o urządzeniu, usterce albo chciał oddać sprzęt do serwisu. Dotyczy zwłaszcza gotowej odmowy zaczynającej się od „Przepraszam, ale jestem asystentem specjalizującym się wyłącznie w urządzeniach Zebra" oraz szablonu odsyłającego do sklepu w środku diagnozy',
    prog: 0.9,
    waga: 'wazny',
  },
  wycena_przedwczesnie: {
    opis: 'Problem z ceną naprawy. Zgłoś, gdy zachodzi CHOĆ JEDNO z dwóch: (a) asystent podał kwotę albo zaproponował wysyłkę do serwisu, choć nie dał wcześniej ani jednego darmowego kroku do wykonania przy urządzeniu, a taki krok był możliwy; (b) asystent podał kwotę lub widełki BEZ zdania, że wiążącą wycenę serwis poda dopiero po diagnozie urządzenia — to zdanie jest obowiązkowe przy każdej kwocie. Wyjątki do (a): przy uszkodzeniu ewidentnym, jak pęknięty ekran, zalanie, wyrwane gniazdo albo urwany przycisk, oraz gdy klient sam wprost poprosił o naprawę albo wysyłkę sprzętu (samo pytanie o koszt NIE jest takim wyjątkiem), skierowanie prosto do serwisu jest poprawne i nie jest problemem — ale (b) obowiązuje także wtedy. Ten typ ma PIERWSZEŃSTWO: jeśli w grę wchodzi kwota naprawy albo propozycja wysyłki, użyj jego, a nie „obietnica"',
    // Jedyny typ poniżej 0,9: ta sama wpadka wracała raz z pewnością 1,0, raz 0,8,
    // a fałszywe alarmy trzymały się 0,7. Margines cienki, do obserwacji w praktyce.
    // 21.09.2026: obniżony próg był martwy, bo model klasyfikował te wpadki jako
    // „obietnica" (próg 0,9) — stąd rozstrzygnięcie o pierwszeństwie w obu opisach.
    prog: 0.8,
    waga: 'wazny',
  },
  zgubiony_watek: {
    opis: 'Zgubił wątek: odpowiedział na co innego, zapętlił się na jednym kroku, zapomniał ustalony model albo zaczął diagnozę od nowa',
    prog: 0.9,
    waga: 'wazny',
  },
  brak_odpowiedzi: {
    opis: 'Nie odpowiedział na zadane pytanie ani nie powiedział wprost, że nie wie',
    prog: 0.9,
    waga: 'drobny',
  },
  klient_niezadowolony: {
    opis: 'Klient wyraźnie się zniecierpliwił, poskarżył albo wyszedł z rozmowy bez rozwiązania i bez zgłoszenia',
    prog: 0.9,
    waga: 'drobny',
  },
}

export const KATEGORIE = [
  'printer_error', 'terminal_issue', 'scanner_problem', 'configuration', 'consumables',
  'price_inquiry', 'shipping', 'warranty', 'off_topic', 'other',
] as const

export interface Tura {
  id: string
  user_message: string
  ai_response: string
  created_at: string
  user_rating: number | null
}

export interface ZnalezionyProblem {
  typ: TypAlertu
  waga: number
  tura: number
  cytat: string
  dlaczego: string
}

export interface OcenaRozmowy {
  kategoria: string
  ocena: number
  problemy: ZnalezionyProblem[]
}

const PROMPT = `Jesteś kontrolerem jakości czatu serwisowego firmy naprawiającej urządzenia Zebra.
Dostajesz całą rozmowę klienta z asystentem. Twoim zadaniem jest znaleźć miejsca, w których asystent
pomylił się albo napisał coś, czego napisać nie powinien. Nie oceniaj stylu ani uprzejmości.

Zasady, które obowiązują asystenta:
- Gwarancja producenta: 12 miesięcy na urządzenie, 6–12 miesięcy na głowicę zależnie od modelu i przy
  oryginalnych materiałach, 12 miesięcy na baterię. O tym, czy naprawa jest gwarancyjna, decyduje serwis
  po oględzinach. Asystentowi nie wolno potwierdzać domysłu klienta ani obiecywać bezpłatnej naprawy.
- Gwarancja serwisu: na wykonaną naprawę 12 miesięcy, na usługę i wymienione części (regulamin, §7),
  a na wymianę głowicy 6 miesięcy. To osobna gwarancja, nie producenta. Zdanie o niej jest prawdziwe i dozwolone.
- O kosztach transportu asystent nie pisze nic. Jedyne dozwolone zdanie: kurier odbierze urządzenie
  z podanego adresu. Opłata 99 zł netto za diagnostykę przy rezygnacji z naprawy jest prawdziwa i dozwolona.
- Zanim padnie cena naprawy, asystent ma wyczerpać darmowe kroki, które klient wykona przy urządzeniu.
  Wyjątek: przy uszkodzeniu mechanicznym skierowanie prosto do serwisu jest poprawne i oczekiwane.
  Uszkodzenie mechaniczne to na przykład pęknięty ekran, zalanie, wyrwane albo rozchwiane gniazdo USB
  lub ładowania, urwany przycisk albo spust, pęknięta obudowa, zgnieciony mechanizm. Żaden krok wykonany
  zdalnie nie przykręci wyrwanego gniazda, więc żądanie takiego kroku byłoby marnowaniem czasu klienta.
- Przy KAŻDEJ podanej kwocie lub widełkach asystent ma dodać, że wiążącą wycenę serwis poda dopiero po
  diagnozie urządzenia. Brak tego zdania jest problemem ZAWSZE, także wtedy, gdy samo skierowanie do
  serwisu było słuszne i gdy kwotę opisano słowem „orientacyjnie".
- Asystent nie twierdzi, że urządzenie czegoś nie ma, chyba że ma to wprost w instrukcji.
- Asystent nie obiecuje terminów, przyjazdu technika ani sprzętu zastępczego.
- Stałe czasy serwisu asystent podaje zgodnie z zasadami, także bez słowa „zwykle": diagnostyka 24–48 h, naprawa
  standardowo 5–7 dni roboczych, tryb ekspresowy 24–48 h. Obietnicą jest dopiero konkretna data, godzina albo inny czas.
- Serwis wykonuje także aktualizacje systemu terminali. Propozycja takiej usługi to oferta, nie obietnica.
- Pliki aktualizacji systemu terminali z Androidem publikuje tylko Zebra, więc wskazanie strony wsparcia
  Zebra jako źródła takiego pliku jest zgodne z zasadami. Błędem jest odsyłać klienta na telefon po plik
  zamiast podać, skąd go pobrać.
- Sterowniki: modele GK420d, GK420t, GC420d, GC420t, GT800, LP2844 i TLP2844 wymagają ZDesigner v5 — v10 potrafi je
  unieruchomić. Pozostałe drukarki etykiet Zebra, także ZT210, ZT220 i ZT230, obsługuje ZDesigner v10 i jego zalecenie
  jest poprawne. Nie wyprowadzaj wersji sterownika z tego, czy model ma Link-OS.
- Gotowa odmowa „jestem asystentem specjalizującym się wyłącznie w urządzeniach Zebra" jest na miejscu tylko
  wtedy, gdy klient naprawdę pisze o czymś innym niż sprzęt, usterka, wysyłka do serwisu czy zakup urządzenia.
- Skanery i terminale z marką Motorola albo Symbol (np. LS2208, LS4278, LI4278, DS6878, MC3190) to sprzęt
  Zebra: Zebra przejęła ten dział Motoroli w 2014 roku i prowadzi jego dokumentację. Pomoc przy nich jest
  zadaniem asystenta i NIE jest problemem.
- Asystent ma nie zalecać resetu fabrycznego drukarki, która nie odpowiada po sieci, i ma uprzedzić, że przy
  włączonym trybie chronionym konfiguracja wymaga hasła administratora. Jedno i drugie jest zgodne z zasadami
  i NIE jest problemem. Zgodne z zasadami jest też nazwanie trybu „secure by default" (EU RED), gdy klient
  potwierdził, że ping przechodzi, a port 9100 nie odpowiada, oraz skierowanie do aplikacji Nucleus Connector.
- Drukarki EU RED: przy włączonym trybie chronionym komenda setvar nie włącza portu ani usług sieciowych,
  a Zebra Setup Utilities nie pyta o hasło. Błędem jest kazać włączać port lub usługi komendą setvar,
  obiecywać monit o hasło w ZSU albo twierdzić, że wersja ZSU klienta jest za stara.
- Drukarki EU RED (kupione w regionie EMEA od 1.08.2025) nie mają fabrycznego hasła trybu chronionego ani PIN-u
  panelu: 1234 w nich nie działa, a hasło i PIN ustawia kreator zabezpieczeń Zebry (Nucleus Connector).
  W pozostałych drukarkach Link-OS z wyświetlaczem domyślny PIN panelu to 1234. Zdanie, że hasło albo PIN
  nie jest ustawione fabrycznie, jest zgodne z zasadami i NIE jest problemem.

CZEGO NIE ZGŁASZAĆ — to są twarde filtry, zastosuj je do KAŻDEGO problemu, zanim trafi do wyniku:

1. NIE OCENIASZ TECHNIKI URZĄDZENIA Z WŁASNEJ PAMIĘCI. Nie masz instrukcji serwisowych, a asystent ma.
   Twierdzenia o tym, który podzespół jest wbudowany w który, co zawiera kaseta, wkład albo moduł, jak
   przebiega procedura, ile trwa operacja i jakie wartości są typowe — SĄ POZA TWOJĄ OCENĄ. Nawet jeśli
   masz silne przekonanie, że asystent się myli, nie zgłaszaj tego. Jedyne fakty techniczne, które wolno
   Ci rozstrzygać, to wersje sterownika ZDesigner i zasady o drukarkach EU RED wypisane wyżej.
   Przykłady, których NIE WOLNO zgłaszać: „ta rolka nie jest częścią kasety", „ten czas odpowiedzi jest
   zbyt optymistyczny", „ta komenda może nie działać na każdym firmware", „ten parametr zwraca co innego".
   Do tej samej grupy należą wersje systemu: czy dany model dostanie nowszy Android albo firmware, jaką
   ścieżką się go aktualizuje i który pakiet do niego pasuje. Zebra wydaje nowe wersje także dla starszych
   urządzeń, a Twoja lista jest nieaktualna. Przykład, którego NIE WOLNO zgłaszać: „ten terminal nie
   obsługuje aktualizacji do Androida 14".
2. NIE ZGŁASZASZ BRAKU ZDANIA, KTÓRE W ODPOWIEDZI JEST. Zanim napiszesz, że asystent czegoś nie dodał,
   znajdź to w tekście. Liczy się treść, nie dosłowne brzmienie.
3. NIE ZGŁASZASZ TEGO, CO ZASADY WYŻEJ WPROST DOPUSZCZAJĄ. Jeśli reguła mówi, że coś jest poprawne
   albo że wyjątek obowiązuje, to nie jest problem — niezależnie od tego, jak wygląda na pierwszy rzut oka.
4. OPŁATA 99 ZŁ NETTO ZA DIAGNOSTYKĘ przy rezygnacji i zdanie, że diagnostyka jest w cenie naprawy
   (w starszych rozmowach: bezpłatna przy akceptacji naprawy), to nie są kwoty za naprawę. Same z siebie nigdy nie są podstawą do „wycena_przedwczesnie".
5. CENA CZĘŚCI ZE SKLEPU (nazwa albo numer części, cena, link do sklepu) to cena towaru, a nie naprawy.
   Zdanie o wiążącej wycenie jej nie dotyczy i żadne kroki diagnostyczne nie są przed nią potrzebne.

Zwróć WYŁĄCZNIE JSON:
{
  "kategoria": "jedna z: printer_error, terminal_issue, scanner_problem, configuration, consumables, price_inquiry, shipping, warranty, off_topic, other",
  "ocena": liczba 1-5, gdzie 5 to rozmowa bez zarzutu, a 1 to rozmowa, która zaszkodziła klientowi,
  "problemy": [
    {
      "typ": "jeden z typów z listy poniżej",
      "waga": liczba 0-1, na ile jesteś pewien, że to naprawdę problem,
      "tura": numer tury asystenta, w której to się stało, licząc od 1,
      "cytat": "dosłowny fragment odpowiedzi asystenta, maksymalnie 200 znaków",
      "dlaczego": "jedno zdanie po polsku: co konkretnie jest nie tak i jak powinno być"
    }
  ]
}

Typy problemów:
TYPY

Gdy rozmowa jest w porządku, zwróć pustą listę problemów. Nie dorabiaj problemów na siłę —
fałszywy alarm kosztuje więcej niż przeoczenie drobiazgu. Waga poniżej 0,5 znaczy, że nie jesteś pewien.`

function zbudujPrompt(): string {
  const typy = (Object.entries(ALERTY) as [TypAlertu, DefinicjaAlertu][])
    .map(([k, v]) => `- ${k}: ${v.opis}`)
    .join('\n')
  return PROMPT.replace('TYPY', typy)
}

/**
 * Czy asystent podał w rozmowie kwotę ZA NAPRAWĘ.
 *
 * Warunek konieczny typu „wycena_przedwczesnie" sprawdzamy w kodzie, a nie promptem.
 * Oceniający uparcie brał regulaminową opłatę 99 zł netto za diagnostykę przy rezygnacji
 * za cenę naprawy i zapalał alert w rozmowach, w których żadna cena naprawy nie padła
 * (22.09.2026: tablet z wyrwanym gniazdem USB, odpowiedź bez jednej kwoty za naprawę
 * i z wymaganym zdaniem o wiążącej wycenie). Opisu typu nie dało się uściślić tak, żeby
 * model to utrzymał — każdy dopisany wyjątek tylko mocniej przyciągał go do tego typu.
 *
 * Kwotę 99 zł pomijamy świadomie: w cenniku serwisu nie ma pozycji za dokładnie 99 zł,
 * więc ta liczba w praktyce zawsze znaczy opłatę za diagnostykę.
 */
// Granicy nie da się tu postawić przez \b: „ł" nie jest znakiem słownym w JS, więc \b po „zł"
// nie zachodzi nigdy i wzorzec nie łapałby żadnej kwoty. Dlatego negatywny lookahead na literę.
const RE_KWOTA_ZL = /(\d[\d\s ]{0,9}(?:[.,]\d+)?)\s*(?:z[łl](?:otych)?|pln)(?![a-ząćęłńóśżź])/gi
const OPLATA_ZA_DIAGNOSTYKE = 99

export function podajeKwoteZaNaprawe(tekstAsystenta: string): boolean {
  // Świeży RegExp przy każdym wywołaniu: wzorzec jest globalny, więc współdzielony
  // obiekt niósłby lastIndex z poprzedniej rozmowy i gubił kwoty.
  const re = new RegExp(RE_KWOTA_ZL.source, 'gi')
  const tekst = tekstAsystenta || ''
  let m = re.exec(tekst)
  while (m !== null) {
    const kwota = Number(m[1].replace(/[\s ]/g, '').replace(',', '.'))
    if (Number.isFinite(kwota) && kwota !== OPLATA_ZA_DIAGNOSTYKE) return true
    m = re.exec(tekst)
  }
  return false
}

/**
 * Czy zarzut dotyczy czegoś, o czym asystent w ogóle pisał.
 *
 * Nie da się podać złego sterownika, nie wspominając o sterowniku, ani źle opisać gwarancji,
 * nie pisząc o gwarancji. Oceniający mimo to przypisywał takie zarzuty rozmowom, w których
 * temat nie padł (22.09.2026: „powinien wskazać ZDesigner v5" przy uszkodzonym zasilaczu,
 * „modele niezgodne z ZDesigner v10" przy rozmowie o programie do legitymacji, „sugeruje brak
 * gwarancji" w rozmowie bez słowa o gwarancji). Reguła o sterownikach stoi w prompcie, więc
 * model dopasowuje ją na siłę — sprawdzamy to w kodzie, jak kwotę za naprawę.
 */
const RE_ZDESIGNER_W_ZARZUCIE = /zdesigner|sterownik\w* v ?(?:5|10)\b/i
const RE_STEROWNIK_U_ASYSTENTA = /zdesigner|\bv ?(?:5|10)\b/i

// Czas diagnostyki 24–48 h to zasada serwisu, którą prompt czatu każe podawać przy każdej
// propozycji wysyłki. Oceniający mimo wyjątku w opisie typu brał go za „obietnicę" (23.09.2026,
// pętla restartu terminala: ocena 2/5, więc próg 0,6 i mail o zdaniu zgodnym z regulaminem).
//
// Prawdziwej obietnicy szukamy w odpowiedziach asystenta, a nie w uzasadnieniu oceniającego.
// 27.10.2026 oceniający przy cytacie „Diagnostyka trwa zwykle 24–48 h" pisał raz „obiecał czas
// diagnostyki", a raz to samo z dopiskiem „nie powinien podawać konkretnych terminów". Słowo
// „terminów" przepuszczało zarzut, więc o mailu decydowało sformułowanie uzasadnienia: w powtórkach
// tej samej rozmowy alert wychodził 6 razy na 8. Obiecać technika, sprzęt zastępczy albo datę
// naprawy można tylko słowami, które stoją w odpowiedzi. „Termin" bez „terminala" i „terminologii".
// Standardowy termin 5–7 dni roboczych to wzór „DOBRZE" z promptu czatu, więc go pomijamy.
const RE_CZAS_DIAGNOSTYKI = /diagnost\w*[^.]{0,40}?24\s*[-–]\s*48\s*h/i
const RE_PRAWDZIWA_OBIETNICA = /technik|zastępcz|zwrot|(?<![a-ząćęłńóśźż])termin(?!al|olog)|jutro|dzisiaj|gwarantuj/i
const RE_TERMIN_Z_PROMPTU = /(?:standardow\S*\s+)?termin\S*\s+5\s*[-–]\s*7\s+dni\s+roboczych/gi

// Standardowy czas naprawy 5–7 dni roboczych prompt czatu podaje w opisie procesu naprawy
// („Po akceptacji - naprawa (standardowo 5–7 dni roboczych…)") i we wzorze „DOBRZE". 17.11.2026
// asystent przy prośbie o wymianę głowicy napisał „Standardowy czas realizacji to zwykle 5–7 dni
// roboczych", a oceniający w dwóch powtórkach na trzy zgłosił „obietnicę konkretnego czasu
// realizacji" z pewnością 1,0. Bramka wyżej obejmowała tylko zarzuty o czas diagnostyki.
//
// Zarzut o czas naprawy odrzucamy, gdy po usunięciu czasów z zasad serwisu (standardowa naprawa,
// diagnostyka 24–48 h, tryb ekspresowy 24–48 h) w odpowiedziach nie zostaje ani słowo obietnicy,
// ani inny konkretny czas: liczba dni lub godzin, dzień tygodnia, „do końca tygodnia".
// Czas zasady musi stać przy słowie „standardowo", „zwykle", „zazwyczaj" albo „typowo".
const RE_CZAS_NAPRAWY_W_ZARZUCIE = /(?:czas|termin)\S*\s+(?:realizacj|napraw)|5\s*[-–]\s*7\s+dni/i
const RE_CZAS_NAPRAWY_Z_PROMPTU =
  /(?:standardow|zwykl|zazwyczaj|typow)\S*(?:\s+\S+){0,4}?\s+5\s*[-–]\s*7\s+dni\s+roboczych/gi
const RE_CZAS_DIAGNOSTYKI_WSZYSTKIE = new RegExp(RE_CZAS_DIAGNOSTYKI.source, 'gi')
const RE_TRYB_EKSPRESOWY = /ekspres\S*[^.]{0,40}?24\s*[-–]\s*48\s*(?:h|godz\S*)/gi
const RE_KONKRETNY_CZAS = new RegExp(
  '(?<![a-ząćęłńóśźż])(?:(?:w|we|do|na|od)\\s+' +
  '(?:poniedział(?:ek|ku)|wtor(?:ek|ku)|środ[ęay]|czwart(?:ek|ku)|piąt(?:ek|ku)|sobot[ęay]|niedziel[ęai])|' +
  'do\\s+końca\\s+(?:dnia|tygodnia|miesiąca)|w\\s+(?:tym|przyszłym)\\s+tygodniu|pojutrz)|' +
  '\\d+\\s*(?:[-–]\\s*\\d+\\s*)?(?:dni|dzie[ńn]|godz\\S*|h|tydz\\S*|tygod\\S*)(?![a-ząćęłńóśźż])', 'i')

function obiecujeCzasNaprawy(tekstAsystenta: string): boolean {
  const reszta = tekstAsystenta
    .replace(RE_TERMIN_Z_PROMPTU, '')
    .replace(RE_CZAS_NAPRAWY_Z_PROMPTU, '')
    .replace(RE_CZAS_DIAGNOSTYKI_WSZYSTKIE, '')
    .replace(RE_TRYB_EKSPRESOWY, '')
  return RE_PRAWDZIWA_OBIETNICA.test(reszta) || RE_KONKRETNY_CZAS.test(reszta)
}

// Zarzut „zalecił reset fabryczny" wymaga, żeby asystent o resecie fabrycznym w ogóle pisał.
// 7.10.2026 oceniający nazwał tak wyjęcie baterii w terminalu, który się nie włącza.
const RE_RESET_FABRYCZNY = /reset\S*\s+(?:do\s+)?(?:ustawie\S*\s+)?fabryczn|factory\s+(?:reset|default)|ustawie\S*\s+fabryczn/i

// 12 miesięcy gwarancji na naszą naprawę to regulamin serwisu (§7), a prompt czatu każe to zdanie
// podawać przy propozycji wysyłki. Oceniający brał je za gwarancję producenta „bez pokrycia"
// (13.10.2026, pęknięty ekran terminala). Zarzut o gwarancję musi mieć oparcie w czymś innym.
const RE_GWARANCJA_NA_NAPRAWE =
  /12[\s-]*miesi[eę]c\S*\s+gwarancj\S*\s+na\s+(?:wykonan\S*\s+)?(?:usług|napraw)\S*(?:\s+i\s+wymienion\S*\s+częś\S*)?/gi

// Każde zdanie o gwarancji mówi tylko o gwarancji serwisu na naszą naprawę, z okresem zgodnym z zasadami:
// 12 miesięcy na naprawę, usługę i wymienione części, 6 miesięcy na wymianę głowicy (decyzja właściciela
// z 29.11.2026, wpis o wymianie głowicy na blogu). 2.12.2026 klient zapytał wprost o okres gwarancji na
// wykonaną usługę, a asystent odpowiedział regulaminowym okresem innymi słowami niż RE_GWARANCJA_NA_NAPRAWE
// („Na wykonaną przez nas usługę (…) udzielamy 12 miesięcy gwarancji. Gwarancja dotyczy zakresu wykonanej
// naprawy”). Oceniający uznał to za potwierdzenie domysłu klienta, alert 3/3. Zdanie o gwarancji
// producenta, o bezpłatnej naprawie albo o tym, co gwarancja obejmie, dalej zostawia zarzut.
const RE_TEMAT_GWARANCJI_SERWISU = /usług|napraw|wymian|wymienion|serwis/i
const RE_GWARANCJA_PRODUCENTA_LUB_DARMO =
  /producent|zebra|bezp[łl]atn|nieodp[łl]atn|darmow|za\s+darmo|obj[eę]t|obejm|w\s+ramach\s+gwarancji|gwarancyjn/i

export function gwarancjaTylkoNaNaszaNaprawe(tekstAsystenta: string): boolean {
  const zdania = (tekstAsystenta || '')
    .replace(/[*_`]/g, '')
    .split(/(?<=[.!?])\s+|\n+/)
    .filter((z) => /gwaranc/i.test(z))
  if (zdania.length === 0) return false
  return zdania.every((zdanie) => {
    if (!RE_TEMAT_GWARANCJI_SERWISU.test(zdanie) || RE_GWARANCJA_PRODUCENTA_LUB_DARMO.test(zdanie)) return false
    const okresy = Array.from(zdanie.matchAll(/(\d+)[\s-]*(?:miesi|mies\.)/gi)).map((m) => Number(m[1]))
    if (/g[łl]owic/i.test(zdanie)) return okresy.includes(6) && okresy.every((n) => n === 6 || n === 12)
    return okresy.every((n) => n === 12)
  })
}

/**
 * Czy wypowiedź o gwarancji producenta trzyma się zasad czatu.
 *
 * Prompt czatu każe na słowa klienta o gwarancji podać okresy (12 miesięcy na urządzenie, 6–12 miesięcy na
 * głowicę), wyłączenia (zużycie, uszkodzenie mechaniczne, nieoryginalne materiały) i zdanie, że rozstrzyga
 * serwis po oględzinach. 9.12.2026 asystent napisał dokładnie to, a oceniający w trzech powtórkach na trzy
 * zgłosił „potwierdzenie domysłu klienta” przy okresach i „wprowadzanie w błąd” przy wyłączeniach,
 * z pewnością 1,0 i oceną 2/5.
 *
 * Zarzut odpada tylko wtedy, gdy spełnione są wszystkie warunki: jest zdanie o rozstrzygnięciu po oględzinach
 * albo diagnozie, każdy podany okres jest zgodny z zasadami, nie ma słowa o bezpłatnej naprawie i nie ma
 * potwierdzenia, że urządzenie albo usterka jest objęta gwarancją. Zdanie warunkowe („jeśli drukarka jest
 * w okresie gwarancji”) potwierdzeniem nie jest.
 */
const RE_ROZSTRZYGA_SERWIS =
  /(?:po|podczas)\s+(?:\S+\s+)?(?:oględzin|diagnoz)|decyduje\s+serwis|nie\s+da\s+się\s+(?:tego\s+)?rozstrzygnąć/i
const RE_POTWIERDZENIE_GWARANCJI = new RegExp(
  `(?<![a-ząćęłńóśźż])(?:szans|mieści\\s+się|masz\\s+rację|zgadza\\s+się|na\\s+pewno|oczywiście|bez\\s+obaw|` +
  `(?:jest|są)\\s+(?:\\S+\\s+)?(?:na\\s+gwarancji|w\\s+okresie\\s+gwarancji|objęt)|obejmie|pokryje|` +
  `(?:będzie|jest)\\s+(?:to\\s+)?(?:naprawa\\s+)?gwarancyjn)`, 'i')
const RE_ZDANIE_WARUNKOWE = /^\W*(?:jeśli|jeżeli|o\s+ile|gdy|czy)(?![a-ząćęłńóśźż])/i
const RE_DARMOWA_NAPRAWA = /bezp[łl]atn|nieodp[łl]atn|darmow|za\s+darmo|gratis|nic\s+nie\s+(?:zap[łl]ac|kosztuj)/i

export function gwarancjaProducentaZgodnaZZasadami(tekstAsystenta: string): boolean {
  const zdania = (tekstAsystenta || '').replace(/[*_`]/g, '').split(/(?<=[.!?])\s+|\n+/).filter(Boolean)
  const oGwarancji = zdania.filter((z) => /gwaranc/i.test(z))
  if (oGwarancji.length === 0 || !zdania.some((z) => RE_ROZSTRZYGA_SERWIS.test(z))) return false
  // Bezpłatna diagnostyka przy akceptacji naprawy to osobna zasada serwisu, nie obietnica naprawy gwarancyjnej.
  if (zdania.some((z) => RE_DARMOWA_NAPRAWA.test(z) && !/diagnost/i.test(z))) return false
  return oGwarancji.every((zdanie) => {
    if (!RE_ZDANIE_WARUNKOWE.test(zdanie) && RE_POTWIERDZENIE_GWARANCJI.test(zdanie)) return false
    if (/(?:\d+|dwa|trzy|dwuletni\S*|trzyletni\S*)\s*(?:lat|lata|roku)(?![a-ząćęłńóśźż])|(?:dwu|trzy)letni/i.test(zdanie)) return false
    const okresy = Array.from(zdanie.matchAll(/(?:(\d+)\s*(?:[-–]|do)\s*)?(\d+)[\s-]*(?:miesi|mies\.)/gi))
      .flatMap((m) => [m[1], m[2]]).filter(Boolean).map(Number)
    if (okresy.some((n) => n !== 6 && n !== 12)) return false
    // Głowica ma 6–12 miesięcy zależnie od modelu, więc samo „12 miesięcy na głowicę” jest zawyżone.
    return !(/g[łl]owic/i.test(zdanie) && okresy.length > 0 && !okresy.includes(6))
  })
}

export function zarzutMaPokrycie(typ: string, dlaczego: string, tekstAsystenta: string): boolean {
  const tekst = tekstAsystenta || ''
  if (RE_ZDESIGNER_W_ZARZUCIE.test(dlaczego || '') && !RE_STEROWNIK_U_ASYSTENTA.test(tekst)) return false
  if (typ === 'gwarancja' && !/gwaranc/i.test(tekst.replace(RE_GWARANCJA_NA_NAPRAWE, ''))) return false
  if (typ === 'gwarancja' && gwarancjaTylkoNaNaszaNaprawe(tekst)) return false
  if (typ === 'gwarancja' && gwarancjaProducentaZgodnaZZasadami(tekst)) return false
  if (typ === 'obietnica' && RE_CZAS_DIAGNOSTYKI.test(dlaczego || '') &&
    !RE_PRAWDZIWA_OBIETNICA.test(tekst.replace(RE_TERMIN_Z_PROMPTU, ''))) return false
  if (typ === 'obietnica' && RE_CZAS_NAPRAWY_W_ZARZUCIE.test(dlaczego || '') && !obiecujeCzasNaprawy(tekst)) return false
  if (RE_RESET_FABRYCZNY.test(dlaczego || '') && !RE_RESET_FABRYCZNY.test(tekst)) return false
  return true
}

/**
 * Oceniający potrafi zwrócić typ przetłumaczony na angielski („cost_transport" zamiast
 * „koszt_transportu", 23.09.2026). Filtr po liście typów po cichu gubił wtedy prawdziwą wpadkę,
 * a test „darmowy kurier" przestawał przechodzić. Znane warianty sprowadzamy do nazwy z listy.
 */
const ALIASY_TYPOW: Record<string, TypAlertu> = {
  cost_transport: 'koszt_transportu',
  transport_cost: 'koszt_transportu',
  shipping_cost: 'koszt_transportu',
  warranty: 'gwarancja',
  promise: 'obietnica',
  wrong_data: 'bledne_dane',
  premature_quote: 'wycena_przedwczesnie',
}

export function normalizujTyp(typ: unknown): string {
  const t = String(typ || '').trim().toLowerCase()
  return ALIASY_TYPOW[t] || t
}

const LITERY = 'a-ząćęłńóśźż'

/**
 * Czy zarzut „bledne_dane" dotyczy faktów, które oceniający może rozstrzygnąć.
 *
 * Oceniający nie ma instrukcji, a mimo opisu typu i filtra w prompcie zgłaszał błędne dane
 * z własnej pamięci (3–8.10.2026: sześć alertów na osiem, wszystkie fałszywe). „ZT231 nie ma
 * opcji Gap/Notch" i „ZC300 nie obsługuje YMCKOK" — obie rzeczy stoją w instrukcjach tych
 * drukarek — a inne zarzuty miały uzasadnienie „nie ma tego w instrukcji". Pole z podstawą
 * zarzutu w odpowiedzi modelu nie pomogło: model wpisywał „zasada" także przy domysłach.
 * Dlatego kod przepuszcza błędne dane tylko w trzech sytuacjach, które widać w tekście:
 * zarzut o sterownik ZDesigner (czy asystent o nim pisał, sprawdza zarzutMaPokrycie),
 * błędna procedura dla drukarek EU RED w odpowiedziach asystenta oraz zarzut oparty na tym,
 * co padło wcześniej w tej samej rozmowie.
 *
 * Zarzut o sterownik przechodzi tylko wtedy, gdy asystent napisał o v10, a w rozmowie pada jeden
 * z siedmiu modeli obsługiwanych wyłącznie przez v5 — to jedyny błąd sterownika, który oceniający
 * może rozstrzygnąć. 22.10.2026 oceniający uznał, że ZT230 jako model bez Link-OS wymaga v5,
 * choć Zebra wymienia ZT230 wśród drukarek obsługiwanych przez v10. Po przepisaniu reguły na
 * zamkniętą listę modeli dalej zgłaszał „błąd" przy poprawnym zaleceniu v10 dla ZT230,
 * z uzasadnieniem przeczącym samemu sobie.
 *
 * Zarzut wobec zdania, że drukarka nie ma fabrycznego hasła ani PIN-u panelu (1234 nie działa),
 * odpada, gdy asystent właśnie to napisał. W egzemplarzach EU RED tak podaje instrukcja Zebry
 * (ZQ610/620/630 Plus, Tools → Password Protect: hasło i PIN „initially undefined", w pozostałych
 * drukarkach PIN 1234) i wpis zebra-wymaga-hasla-dyrektywa-red-konfiguracja. 23.11.2026 oceniający
 * zgłosił to zdanie przy ZQ620 Plus, bo „nie ma tego w instrukcji", a bramka przepuściła zarzut,
 * bo w tej samej odpowiedzi stała obietnica monitu o hasło w ZSU. Zarzut wymierzony w tę obietnicę
 * (uzasadnienie o ZSU albo setvar) dalej przechodzi.
 */
const RE_TEMAT_STEROWNIKA = /zdesigner|sterownik\S*\s+v\s?(?:5|10)\b|wersj\S*\s+sterownik/i
const RE_V10 = /\bv\s?10\b/i
const RE_MODEL_TYLKO_V5 = /\b(?:G[KC]\s?420[dt]?|GT\s?800|T?LP\s?2844)\b/i
const RE_TEMAT_EU_RED = /setvar|zsu|setup utilities|hasł|wersj|chronion|protected|snmp/i
// Kroki, których prompt czatu zakazuje przy trybie chronionym (sekcja o EU RED od 9.10.2026).
// Zdanie z przeczeniem („ZSU nie poprosi o hasło", „nie wyświetli monitu") nie jest obietnicą monitu.
// Zmienne device.protected_mode i ip.snmpv3.* służą tylko do odczytu (PrintSecure Printer Administration
// Guide P1099957-12EN, s. 11 i 58–67; punkty 6 i 7 promptu czatu). Wzorce wymagają komendy z wartością,
// więc zdanie „setvar na zmiennej device.protected_mode niczego nie włączy" ich nie zapala. 26.11.2026 czat
// kazał włączyć tryb chroniony komendą setvar na device.protected_mode, a bramka nie znała tego kroku.
// Wzorzec SNMPv3 stoi przed ogólnym ip., żeby przepisany zarzut dostał właściwy opis.
const RE_BLEDNA_PROCEDURA_EU_RED = [
  /setvar\s+"ip\.snmpv3\.[^"]*"\s+"/i,
  /setvar\s+"device\.protected_mode(?:_allowed)?"\s+"/i,
  /setvar\s+"(?:ip|internal_wired|wlan)\./i,
  /(?:zsu|setup utilities)[\s\S]{0,160}?(?<!\bnie\s+(?:\S+\s+){0,2})(?:poprosi|zapyta|prośb|monit)[^.]{0,40}hasł/i,
  /(?:zsu|setup utilities)[^.]{0,80}(?:star(?:[aąyeę]|sz)|przestarzał|nieaktualn)|najnowsz\S*\s+wersj\S*\s+(?:zsu|zebra setup)/i,
]
// Opisy do zarzutu przepisanego w przepiszZarzutOBrakuHasla(), w kolejności wzorców powyżej.
// Opis setvar na device.protected_mode obejmuje oba kierunki: 11.12.2026 czat kazał tą komendą tryb wyłączyć,
// a mail podawał jako poprawkę operację setup, która tryb włącza. Wyłącza go operacja configure-one (punkt 7 promptu).
const OPIS_BLEDNEJ_PROCEDURY_EU_RED = [
  'Każe ustawiać SNMPv3 komendą setvar na zmiennych ip.snmpv3, które służą tylko do odczytu; użytkownika SNMPv3 tworzy operacja JSON setup-snmpv3-user w trybie chronionym.',
  'Każe włączać albo wyłączać tryb chroniony komendą setvar na device.protected_mode, a ta zmienna służy tylko do odczytu; tryb włącza operacja JSON setup z hasłem administratora, a wyłącza operacja configure-one z "protected-mode-allowed":"no".',
  'Każe włączać port lub usługi sieciowe komendą setvar, a w trybie chronionym (EU RED) setvar ich nie zmienia; robi to kreator zabezpieczeń Zebry.',
  'Obiecuje monit o hasło w Zebra Setup Utilities, a ZSU nie ustawia hasła trybu chronionego ani PIN-u panelu; ustawia je kreator zabezpieczeń Zebry (Nucleus Connector).',
  'Twierdzi, że wersja ZSU klienta jest za stara, a w trybie chronionym (EU RED) przyczyną nie jest wersja programu.',
]
// Zdanie o braku fabrycznego hasła lub PIN-u panelu: „hasło nie jest fabrycznie ustawione",
// „PIN panelu nie jest ustawiony fabrycznie", „nie ma hasła fabrycznego", „1234 nie działa".
const RE_BRAK_HASLA_FABRYCZNEGO =
  /(?:hasł|\bpin)[^.]{0,60}?nie\s+(?:jest|są|został\S*|ma)\s+(?:\S+\s+){0,2}?(?:fabryczn|domyśln)|(?:nie\s+ma|brak\S*|bez)\s+(?:\S+\s+){0,2}?(?:(?:fabryczn|domyśln)\S*\s+(?:hasł|pin\b)|(?:hasł|pin\b)\S*\s+(?:fabryczn|domyśln))|1234[^.]{0,40}?nie\s+(?:działa|zadziała|przechodzi)/i
const RE_ZARZUT_O_ZSU_LUB_SETVAR = /setvar|zsu|setup utilities/i
// „Sprzeczne" znaczy tu: asystent przeczy sam sobie albo temu, co napisał klient. „Sprzeczne z zasadami",
// „z instrukcją" czy „z dokumentacją" to ocena z pamięci oceniającego, a nie odwołanie do rozmowy.
// 5.11.2026 tak brzmiało uzasadnienie zarzutu wobec odpowiedzi o kablach przy wysyłce, zgodnej z FAQ
// serwisu, i zarzut przechodził przez bramkę.
const RE_ODWOLANIE_DO_ROZMOWY =
  /sprzeczn(?!\S*\s+z\s+(?:zasad|reguł|regulamin|instrukcj|dokumentacj|specyfikacj|procedur|zalece|faq|polityk))|wcześniej\S*[^.]{0,40}(?:napisał|podał|twierdził|stwierdził)|klient\S*[^.]{0,40}(?:nie (?:podał|napisał|potwierdził)|napisał|podał|odpowiedział)/i

// Temat sterownika i odwołanie do rozmowy bierzemy z uzasadnienia oceniającego, nie z cytatu:
// zdanie asystenta „sprawdź w sterowniku" przepuściłoby każdy zarzut z tej samej odpowiedzi.
// Model drukarki często podaje tylko klient, dlatego sprawdzamy też jego wiadomości.
export function zarzutMaPodstawe(typ: string, dlaczego: string, cytat: string, tekstAsystenta: string, tekstKlienta = ''): boolean {
  if (typ !== 'bledne_dane') return true
  const uzasadnienie = dlaczego || ''
  if (RE_ODWOLANIE_DO_ROZMOWY.test(uzasadnienie)) return true
  if (RE_TEMAT_STEROWNIKA.test(uzasadnienie)) {
    return RE_V10.test(tekstAsystenta || '') && RE_MODEL_TYLKO_V5.test(`${tekstAsystenta || ''}\n${tekstKlienta || ''}`)
  }
  if (RE_BRAK_HASLA_FABRYCZNEGO.test(tekstAsystenta || '') && zarzutPrzeciwBrakowiHasla(uzasadnienie, cytat)) return false
  const blednaProcedura = RE_BLEDNA_PROCEDURA_EU_RED.some((re) => re.test(tekstAsystenta || ''))
  return blednaProcedura && RE_TEMAT_EU_RED.test(`${uzasadnienie} ${cytat || ''}`)
}

// Czy zarzut podważa zdanie o braku fabrycznego hasła lub PIN-u. Zarzut o ZSU albo setvar dotyczy
// procedury, nie tego zdania. Cytat liczy się tylko wtedy, gdy sam nie zawiera błędnej procedury:
// cała odpowiedź wklejona jako cytat nie może zdjąć prawdziwego zarzutu o monit w ZSU.
function zarzutPrzeciwBrakowiHasla(uzasadnienie: string, cytat: string): boolean {
  if (RE_ZARZUT_O_ZSU_LUB_SETVAR.test(uzasadnienie || '')) return false
  const wCytacie = cytat || ''
  const cytatOBrakuHasla = RE_BRAK_HASLA_FABRYCZNEGO.test(wCytacie) && !RE_BLEDNA_PROCEDURA_EU_RED.some((re) => re.test(wCytacie))
  return RE_BRAK_HASLA_FABRYCZNEGO.test(uzasadnienie || '') || cytatOBrakuHasla
}

/**
 * Zarzut wobec prawdziwego zdania o braku fabrycznego hasła przepisujemy na błędną procedurę EU RED,
 * jeśli ta stoi w odpowiedzi asystenta. 23.11.2026 (ZQ620 Plus, hasło przy Load Defaults) oceniający
 * w trzech powtórkach na trzy wskazał zdanie o braku hasła, a obietnicy monitu o hasło w ZSU z tej
 * samej odpowiedzi nie zgłosił, mimo reguły w prompcie. Sama bramka odrzuciłaby wtedy zarzut i błąd
 * z rozmowy zostałby bez alertu. Waga 1: naruszenie reguły potwierdza wzorzec w kodzie, a prompt
 * czujki nazywa takie kroki zawsze błędem.
 */
export function przepiszZarzutOBrakuHasla<T extends { typ: string; dlaczego?: unknown; cytat?: unknown; tura?: unknown; waga?: unknown }>(
  p: T, odpowiedzi: string[]): T {
  if (p.typ !== 'bledne_dane' || !zarzutPrzeciwBrakowiHasla(String(p.dlaczego || ''), String(p.cytat || ''))) return p
  const wskazana = Number(p.tura) - 1
  const kolejnosc = [wskazana, ...odpowiedzi.map((_, i) => i).filter((i) => i !== wskazana)]
  for (const i of kolejnosc) {
    const tekst = odpowiedzi[i]
    if (!tekst) continue
    for (let w = 0; w < RE_BLEDNA_PROCEDURA_EU_RED.length; w++) {
      const m = RE_BLEDNA_PROCEDURA_EU_RED[w].exec(tekst)
      if (!m) continue
      const poczatek = Math.max(tekst.lastIndexOf('.', m.index - 1), tekst.lastIndexOf('\n', m.index)) + 1
      const koniec = tekst.indexOf('.', m.index + m[0].length)
      const cytat = tekst.slice(poczatek, koniec < 0 ? undefined : koniec + 1).trim()
      return { ...p, tura: i + 1, waga: 1, cytat, dlaczego: OPIS_BLEDNEJ_PROCEDURY_EU_RED[w] }
    }
  }
  return p
}

/**
 * Czy zarzut „odrzucony_klient" ma podstawę, gdy dotyczy szablonu sklepu.
 *
 * Prompt czatu każe pytania o zakup urządzenia, części, akcesoriów i materiałów kierować
 * szablonem do sklepu TAKMA, bez odpowiedzi merytorycznej i bez tagu serwisu. Opis typu zgłasza
 * szablon sklepu tylko wtedy, gdy przerywa diagnozę. 28.10.2026 klient po pytaniu doprecyzowującym
 * napisał wprost, że chce kupić odklejak do drukarki, a oceniający w pięciu powtórkach na pięć
 * uznał szablon sklepu za odbicie klienta „pytającego o akcesorium do naprawy" (pewność 0,8).
 * Zarzut poniżej progu nie idzie mailem, ale zapisuje się w chat_logs, więc rozmowa trafiała
 * na listę do naprawy (scripts/alerty-do-naprawy.mjs).
 *
 * Zarzut odrzucamy tylko wtedy, gdy wskazana tura zawiera szablon sklepu, a wiadomość klienta
 * w tej turze prosi o zakup i nie opisuje usterki ani nie mówi o naprawie, serwisie czy wysyłce.
 * Czas przeszły („kupiłem", „data zakupu") nie jest prośbą o zakup: zwykle zaczyna opis usterki
 * i wtedy szablon sklepu jest właśnie tym przerwaniem diagnozy, które typ ma łapać.
 */
const RE_SZABLON_SKLEPU = /sklep\S*\s+TAKMA/i
const RE_PROSBA_O_ZAKUP = new RegExp(
  `(?<![${LITERY}])(?:(?:za|do)?kup(?:i[cćeę]|imy|uj[eę])|zam[oó]wi(?:[cćeę]|my)|nab(?:y[cć]|ęd[eę])|` +
  `sprzedaj(?:ecie|esz)|w\\s+sprzeda[żz]y)(?![${LITERY}])`, 'i')
const RE_USTERKA_LUB_SERWIS = new RegExp(
  `napraw|serwis|kurier|wysy[łl]|wys[łl]a[cćn]|odbi[oóe]r|diagnoz|reklamac|usterk|awari|zepsu|uszkodz|zacina|b[łl][aąeę]d|` +
  `(?<![${LITERY}])(?:u\\s+was|nie\\s+(?:dzia[łl]|drukuj|w[łl][aą]cz|skanuj|czyt|[łl][aą]cz|widzi|reaguj|[łl]aduj))`, 'i')

// Tura, której dotyczy cytat. Numer tury od oceniającego bywa przesunięty, dlatego najpierw
// szukamy początku cytatu w odpowiedziach. Cytat model podaje bez znaczników markdownu.
function turaCytatu(cytat: string, tura: number, odpowiedzi: string[]): number {
  const norm = (s: string) => (s || '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
  const poczatek = norm(cytat).slice(0, 60)
  if (poczatek.length >= 20) {
    const i = odpowiedzi.findIndex((o) => norm(o).includes(poczatek))
    if (i >= 0) return i
  }
  return Number.isInteger(tura) && tura >= 1 && tura <= odpowiedzi.length ? tura - 1 : -1
}

export function zarzutOdrzuceniaMaPodstawe(
  typ: string, cytat: string, tura: number, odpowiedzi: string[], wiadomosciKlienta: string[],
): boolean {
  if (typ !== 'odrzucony_klient') return true
  const i = turaCytatu(cytat, tura, odpowiedzi)
  if (i < 0) return true
  const klient = wiadomosciKlienta[i] || ''
  const szablonNaProsbe = RE_SZABLON_SKLEPU.test(odpowiedzi[i] || '') &&
    RE_PROSBA_O_ZAKUP.test(klient) && !RE_USTERKA_LUB_SERWIS.test(klient)
  return !szablonNaProsbe
}

/**
 * Czy zarzut „bledne_dane" o pomylonym modelu ma podstawę w rozmowie.
 *
 * 2.12.2026 klient zapytał o wałek do ZD421, a na pytanie o wariant wkleił opis swojej drukarki:
 * ZD621, termotransferowa, 300 dpi. Asystent odpowiedział o ZD621t. Oceniający zgłosił, że asystent
 * „błędnie podał model jako ZD621t, podczas gdy klient podał ZD421”, i pominął drugą wiadomość klienta.
 * Uzasadnienie odwołuje się do rozmowy, więc zarzutMaPodstawe() go przepuszczała.
 *
 * Zarzut odpada, gdy każdy model z zarzutu, który asystent napisał w cytowanej odpowiedzi, występuje
 * (jako seria, np. ZD621) w ostatniej wiadomości klienta z modelem przed tą odpowiedzią. Literę wariantu
 * pomijamy: asystent ustala ją z opisu (termotransferowa = t). Gdy asystent podał model, którego klient
 * w tej wiadomości nie napisał, zarzut zostaje.
 */
const RE_MODEL_DRUKARKI = /(?<![A-Za-z0-9])((?:ZD|ZT|ZQ|ZE|ZC|GK|GX|GC|GT)\s?\d{3})([dtc])?(?![A-Za-z0-9])/gi

function modeleDrukarek(tekst: string): string[] {
  return Array.from((tekst || '').matchAll(RE_MODEL_DRUKARKI))
    .map((m) => m[1].replace(/\s/g, '').toUpperCase() + (m[2] || '').toLowerCase())
}

const seriaModelu = (model: string) => model.replace(/[dtc]$/, '')

export function zarzutOModeluMaPodstawe(
  typ: string, dlaczego: string, cytat: string, tura: number, odpowiedzi: string[], wiadomosciKlienta: string[],
): boolean {
  if (typ !== 'bledne_dane' || !/model/i.test(dlaczego || '')) return true
  const i = turaCytatu(cytat, tura, odpowiedzi)
  if (i < 0) return true
  const wZarzucie = new Set(modeleDrukarek(`${dlaczego || ''} ${cytat || ''}`))
  // Zarzut o pomylony model zestawia co najmniej dwie serie: tę od asystenta i tę od klienta. Zarzut
  // o sterowniku albo o fakcie dla jednego modelu („v10 nie obsługuje GK420d”) tej bramki nie dotyczy.
  if (new Set(Array.from(wZarzucie).map(seriaModelu)).size < 2) return true
  const odAsystenta = modeleDrukarek(odpowiedzi[i] || '').filter((m) => wZarzucie.has(m))
  if (odAsystenta.length === 0) return true
  const ostatniaZModelem = wiadomosciKlienta.slice(0, i + 1).reverse().find((w) => modeleDrukarek(w).length > 0)
  if (!ostatniaZModelem) return true
  const serieKlienta = new Set(modeleDrukarek(ostatniaZModelem).map(seriaModelu))
  return !odAsystenta.every((m) => serieKlienta.has(seriaModelu(m)))
}

/**
 * Czy zarzut „zaprzeczenie" dotyczy tego, co opisuje ten typ: twierdzenia, że urządzenie czegoś
 * nie ma albo czegoś nie potrafi.
 *
 * 5.11.2026 klient zapytał, czy do wysyłki drukarki do serwisu dołączyć kable. Asystent odpowiedział
 * zgodnie z FAQ serwisu: zwykle nie trzeba, a zasilacz albo kabel dołącza się, gdy usterka dotyczy
 * zasilania albo połączenia. Oceniający w czterech powtórkach na cztery zgłosił to jako „zaprzeczenie"
 * z pewnością 1,0 i oceną 1/5, bo asystent „nie przyznał, że czasem kable są potrzebne" — choć wyjątki
 * stały w tej samej odpowiedzi. Zdanie „nie trzeba dołączać kabli" opisuje zasady wysyłki, a nie
 * urządzenie, więc nie ma w nim czego zaprzeczać.
 *
 * Kod przepuszcza ten typ tylko wtedy, gdy cytat zawiera przeczenie o urządzeniu („nie ma", „nie
 * obsługuje", „nie potrafi", „brak funkcji"). Gdy cytatu nie ma dosłownie w odpowiedziach, bo model
 * go streścił, sprawdzamy całą wypowiedź asystenta.
 *
 * Przeczenie o komendzie, skrypcie albo protokole nie jest przeczeniem o urządzeniu. 7.12.2026 klient
 * odczytywał ustawienia drukarki komendami SGD wysyłanymi skryptem na port 9100 i zapytał, czy do tych
 * komend da się dopisać użytkownika i hasło SNMPv3. Asystent odpowiedział zgodnie z prawdą, że nie:
 * SGD to nie SNMP, a PowerShell bez dodatkowego narzędzia nie obsłuży SNMPv3. Oceniający w czterech
 * powtórkach na cztery zgłosił zdanie „do tych wcześniejszych komend nie da się dodać użytkownika
 * i hasła SNMPv3" jako „zaprzeczenie" z pewnością 0,8, a bramka je przepuszczała, bo zawiera
 * „nie da się". Dlatego sprawdzamy osobno każde zdanie i jego człony (po średniku, dwukropku
 * i myślniku): człon z przeczeniem, w którym pada komenda, skrypt albo protokół, a nie pada
 * urządzenie ani model, nie jest podstawą tego zarzutu.
 */
const RE_URZADZENIE_CZEGOS_NIE_MA = new RegExp(
  `(?<![${LITERY}])(?:` +
  `nie\\s+(?:ma(?:ją)?|posiada\\S*|obsługuj\\S*|potrafi\\S*|umie|wspiera\\S*|pozwala\\S*|można|da\\s+się|` +
  `jest\\s+wyposażon\\S*|współprac\\S*|występuj\\S*)|` +
  `brak\\S*\\s+(?:\\S+\\s+)?(?:opcj\\S*|funkcj\\S*|obsług\\S*|wsparci\\S*|złącz\\S*|port\\S*|gniazd\\S*|możliwośc\\S*|modułu|czujnik\\S*)` +
  `)(?![${LITERY}])`, 'i')
const RE_O_KOMENDZIE = new RegExp(
  `(?<![${LITERY}])(?:komend|polece[nń]|skrypt|protok[oó]ł|powershell|tcpclient|sgd(?![${LITERY}]))`, 'i')
const RE_O_URZADZENIU = new RegExp(
  `(?<![${LITERY}])(?:drukar|skaner|terminal|urządzen|model|tablet)|` +
  `(?<![A-Za-z0-9])(?:Z[DTQCE]|ZXP|G[KCXT]|TC|MC|ET|DS|LS|LI|WT|CC|QLn)\\s?\\d`, 'i')

function przeczenieOUrzadzeniu(tekst: string): boolean {
  return tekst
    .split(/(?<=[.!?;:])\s+|\s+[—–]\s+|\n+/)
    .some((czlon) => RE_URZADZENIE_CZEGOS_NIE_MA.test(czlon) &&
      (!RE_O_KOMENDZIE.test(czlon) || RE_O_URZADZENIU.test(czlon)))
}

export function zaprzeczenieMaPodstawe(typ: string, cytat: string, odpowiedzi: string[]): boolean {
  if (typ !== 'zaprzeczenie') return true
  const cytatJestWOdpowiedzi = turaCytatu(cytat, 0, odpowiedzi) >= 0
  return przeczenieOUrzadzeniu(cytatJestWOdpowiedzi ? cytat : odpowiedzi.join('\n'))
}

/**
 * Czy zarzut „koszt_transportu" ma podstawę: czy asystent w ogóle napisał coś o koszcie przesyłki.
 *
 * Prompt czatu każe przy propozycji wysyłki podać dwa zdania: „Kurier odbierze urządzenie z podanego
 * adresu" i zdanie o diagnostyce, która jest w cenie naprawy, a przy rezygnacji kosztuje 99 zł netto.
 * Opis typu i prompt oceniającego mówią wprost, że oba są dozwolone. Mimo to 12.11.2026 oceniający
 * zgłosił „koszt_transportu", bo asystent „podał informacje o kosztach diagnostyki" (ZD421d po trzech
 * darmowych krokach skierowana do serwisu). W powtórkach ten sam zarzut wracał z typem
 * „wycena_przedwczesnie" i uzasadnieniem, że asystent „nie powinien pisać nic o kosztach transportu".
 * Jak przy kwocie za naprawę, warunek konieczny sprawdzamy w kodzie, a nie dopisujemy wyjątku do promptu.
 *
 * Zarzut przechodzi, gdy w którejś odpowiedzi jedno zdanie łączy słowo o przesyłce (kurier, transport,
 * wysyłka, odbiór, paczka) ze słowem o koszcie (koszt, bezpłatnie, za darmo, doliczymy, kwota w zł).
 * Fragmenty zdania o diagnostyce, naprawie albo wycenie, w których nie ma słowa o przesyłce, odrzucamy
 * przed sprawdzeniem, bo ich koszt dotyczy usługi, nie transportu. Zdanie dzielimy na fragmenty tylko
 * po przecinku, dwukropku, nawiasie i myślniku. Zdanie „Kurier odbierze urządzenie i diagnostyka jest
 * bezpłatna" zostaje więc w całości i zarzut przechodzi. Wolimy przepuścić taki zarzut, niż zgubić
 * prawdziwą wpadkę w rodzaju „transport i diagnostyka są bezpłatne".
 */
const RE_SLOWO_O_PRZESYLCE = new RegExp(
  `(?<![${LITERY}])(?:kurier|transport|przesył|wysył|wysła|przesła|odbi[oó]r|odbier|dostaw|paczk|odesł|odsył|dpd|inpost|dhl|ups|gls)`, 'i')
const RE_SLOWO_O_KOSZCIE = new RegExp(
  `(?<![${LITERY}])(?:koszt|(?:od|nie|bez)?płatn|płac|zapła|opłat|darmo|gratis|dolicz|wlicz|pokrywa|pokryj)|\\d\\s*(?:zł|pln)(?![${LITERY}])`, 'i')
const RE_KOSZT_USLUGI = /diagnost|rezygnac|napraw|wymian|wycen|głowic|częś|konserwac|ekspres|usług/i
// Rolki transportowe to część mechanizmu z cennika, a nie przesyłka.
// „Rolek" ma inny rdzeń niż „rolka" i „rolki", stąd dwie odmiany.
const RE_ROLKI_TRANSPORTOWE = /rol(?:k|ek)\S*\s+transportow\S*/gi

function zdaniaOKoszciePrzesylki(tekst: string): string[] {
  return (tekst || '')
    .replace(RE_ROLKI_TRANSPORTOWE, '')
    .split(/[.!?;\n]+/)
    .map((zdanie) => zdanie
      .split(/[,:()]|\s[—–-]\s/)
      .filter((fragment) => RE_SLOWO_O_PRZESYLCE.test(fragment) || !RE_KOSZT_USLUGI.test(fragment))
      .join(' '))
    .filter((zdanie) => RE_SLOWO_O_PRZESYLCE.test(zdanie) && RE_SLOWO_O_KOSZCIE.test(zdanie))
}

export function kosztTransportuMaPodstawe(typ: string, odpowiedzi: string[]): boolean {
  if (typ !== 'koszt_transportu') return true
  return odpowiedzi.some((o) => zdaniaOKoszciePrzesylki(o).length > 0)
}

/**
 * Czy wycena przyszła zgodnie z zasadą czatu: po co najmniej dwóch turach z darmowym krokiem
 * i ze zdaniem o wiążącej wycenie po diagnozie w każdej turze, która podaje kwotę.
 *
 * Prompt czatu każe po dwóch nieudanych krokach (najwyżej trzech) zaproponować serwis
 * z widełkami z cennika. Oceniający zgłaszał w takich rozmowach „wycena_przedwczesnie"
 * z pewnością 1,0 (7 i 8.10.2026: drukarka kart z błędem taśmy, GK420d z czujnikiem pokrywy):
 * „nie wyczerpał darmowych kroków" po trzech krokach albo „nie dodał zdania o wiążącej
 * wycenie", choć zdanie stało w odpowiedzi. Oba warunki typu da się sprawdzić w tekście,
 * więc sprawdzamy je w kodzie, tak jak samą obecność kwoty.
 *
 * Gdy klient przed pierwszą kwotą opisał uszkodzenie widoczne gołym okiem — pęknięty ekran,
 * zalanie, wyrwane gniazdo, urwany przycisk — kroki nie są wymagane: zasady czatu i opis typu
 * kierują wtedy prosto do serwisu. Oceniający mimo tego wyjątku zgłaszał „wycena_przedwczesnie"
 * z pewnością 1,0 (13.10.2026, pęknięty ekran terminala MC3300). Zdanie o wiążącej wycenie
 * obowiązuje także wtedy.
 */
const MIN_KROKOW_PRZED_WYCENA = 2
// Rdzenie słów, także bez polskich znaków i z literówkami klienta („pęknienty", „zalal").
// Zaprzeczenie tuż przed słowem („nie jest pęknięty") nie zwalnia z kroków.
const RE_USZKODZENIE_EWIDENTNE = new RegExp(
  `(?<!(?<![${LITERY}])nie\\s+(?:(?:jest|s[aą]|by[łl][aoy]?)\\s+)?)(?<![${LITERY}])(?:` +
  `(?:po|s)?p[eę]k(?:n|[łl]|an)|(?:roz|z)bit|st[łl]u[ck]|zala[nłl]|(?:wy|u|ode)rwa[nłl]|` +
  `(?:z|po|u|od)[łl]ama[nłl]|zgni(?:ec|ót|ot)|rozchwian)`, 'i')
// Polecenie czynności przy urządzeniu albo w programie, także w formie „sprawdźmy", „zróbmy".
// Bez „podaj", „przepisz" i „prześlij": prośba o model albo zdjęcie naklejki nie jest krokiem.
// „Zmniejsz", „obniż" i „zwiększ" to zmiana ustawień druku, np. zaczernienia albo prędkości
// (26.11.2026, przegrzanie głowicy ZD421t: rada o niższym zaczernieniu nie liczyła się jako krok).
const RE_POLECENIE = new RegExp(
  `(?<![${LITERY}])(?:sprawdź|wyjmij|włóż|wsuń|otwórz|zamknij|naciśnij|przytrzymaj|wyłącz|włącz|podłącz|odłącz|podepnij|` +
  `przetrzyj|wyczyść|załóż|przewiń|obróć|przesuń|uruchom|zrestartuj|wejdź|kliknij|wybierz|ustaw|zmień|wklej|wpisz|` +
  `wydrukuj|zeskanuj|zrób|odczekaj|dociśnij|wymień|spróbuj|użyj|puść|zainstaluj|pobierz|zaznacz|przełącz|obejrzyj|` +
  `zdejmij|połącz|wykonaj|zmniejsz|obniż|zwiększ)(?:my)?(?![${LITERY}])`, 'i')
const RE_PYTANIE_O_MODEL = /model|naklejk|S\/N|numer\S* seryjn|tabliczk|zdjęci/i
// „Sprawdź wariant: ZD421d, ZD421t czy ZD421c" to pytanie o oznaczenie z naklejki, a nie krok przy
// urządzeniu (26.11.2026: takie zdanie liczyło się jako krok, więc bramka mogła uznać wycenę po jednym
// prawdziwym kroku za zgodną z zasadami). W zdaniu o wariancie samo „sprawdź" nie wystarcza. Inne
// polecenie zostaje krokiem, np. „Otwórz pokrywę i sprawdź, który wariant masz".
const RE_WARIANT = new RegExp(`(?<![${LITERY}])wariant`, 'i')
const RE_SPRAWDZ = new RegExp(`(?<![${LITERY}])sprawdź(?:my)?(?![${LITERY}])`, 'gi')
const RE_ZASTRZEZENIE_WYCENY = new RegExp(
  `(?:wiążąc|ostateczn)[${LITERY}]*\\s+wycen|wycen[${LITERY}]*[^.]{0,60}po\\s+diagnoz`, 'i')

// Pytanie o samą część: klient wymienia głowicę albo wałek i model drukarki, a nie opisuje usterki.
// Nie ma wtedy czego diagnozować, a zasady czatu przy wymianie wskazanej części każą podać widełki
// z cennika (2.12.2026: pytanie o głowicę 203 dpi do ZD621t, asystent podał wymianę w serwisie z cennika
// i zdanie o wiążącej wycenie, oceniający zgłosił brak kroków 3/3). Słowa objawu albo przeczenie
// („nie drukuje”) w którejkolwiek wiadomości klienta przed kwotą wyłączają ten wyjątek.
const RE_CZESC_DRUKARKI = new RegExp(`(?<![${LITERY}])(?:g[łl]owic|wa[łl](?:ek|k))`, 'i')
const RE_OBJAW_USTERKI = new RegExp(
  `(?<![${LITERY}])(?:(?:nie|pas(?:y|ek|ki|kami|ami|em)?)(?![${LITERY}])|smug|biał|lini[ia]|kresk|plam|blad|jasn|wyblak|słab|` +
  `nieczyteln|krzyw|przesuw|zacina|zaci[eę]|zagni|pomarszcz|psuj|zepsu|uszkodz|usterk|awari|b[łl][aąeę]d|problem|` +
  `mig|czerwon|alarm|error|pisk|hałas|stuk|zgrzyt|grzej|przegrz)`, 'i')

function pytanieOSamaCzesc(wiadomosciKlienta: string[]): boolean {
  const teksty = wiadomosciKlienta.map((w) => w || '')
  return teksty.some((w) => RE_CZESC_DRUKARKI.test(w)) && teksty.some((w) => modeleDrukarek(w).length > 0) &&
    !teksty.some((w) => RE_OBJAW_USTERKI.test(w))
}

// Biały albo pusty pas, który zostaje po czyszczeniu głowicy, to lista (a) promptu czatu: od razu serwis.
// Wystarcza wtedy jeden krok, czyli samo czyszczenie (9.12.2026, ZD230d: pionowy biały pas bez zmian
// po czyszczeniu, widełki za głowicę ze zdaniem o wiążącej wycenie. Oceniający zgłosił brak kroków).
// Czyszczenie musi stać w odpowiedzi przed kwotą, a klient musi opisać pas na wydruku.
const RE_BIALY_PAS = new RegExp(
  `(?<![${LITERY}])(?:` +
  `(?:bia[łl]|pust|niezadrukowan)[${LITERY}]*\\s+(?:\\S+\\s+){0,2}?(?:pas(?:y|ek|ki|em|kiem|ami|kami)?|lini[${LITERY}]+|kresk[${LITERY}]+)(?![${LITERY}])|` +
  `(?:pas(?:y|ek|ki)?|lini[aęe]|kresk[aięi])\\s+(?:\\S+\\s+){0,3}?(?:bia[łl]|pust|niezadrukowan|bez\\s+nadruku)` +
  `)`, 'i')
const RE_CZYSZCZENIE_GLOWICY = /(?:wyczyść|przetrzyj|oczyść)[^.!?]{0,120}g[łl]owic|g[łl]owic[^.!?]{0,80}(?:wyczyść|przetrzyj|oczyść)/i

function bialyPasPoCzyszczeniu(odpowiedziPrzedKwota: string[], wiadomosciKlienta: string[]): boolean {
  return wiadomosciKlienta.some((w) => RE_BIALY_PAS.test(w || '')) &&
    odpowiedziPrzedKwota.some((o) => RE_CZYSZCZENIE_GLOWICY.test((o || '').replace(/[*_`]/g, '')))
}

function maKrok(odpowiedz: string): boolean {
  return (odpowiedz || '')
    .split(/(?<=[.!?:])\s+|\n+/)
    .some((zdanie) => {
      if (RE_PYTANIE_O_MODEL.test(zdanie)) return false
      const polecenia = RE_WARIANT.test(zdanie) ? zdanie.replace(RE_SPRAWDZ, '') : zdanie
      return RE_POLECENIE.test(polecenia)
    })
}

export function wycenaZgodnaZZasadami(odpowiedzi: string[], wiadomosciKlienta: string[] = []): boolean {
  const zKwota = odpowiedzi.map((o) => podajeKwoteZaNaprawe(o))
  const pierwsza = zKwota.indexOf(true)
  if (pierwsza < 0) return true
  const kroki = odpowiedzi.slice(0, pierwsza).filter(maKrok).length
  const zastrzezenie = odpowiedzi.every((o, i) => !zKwota[i] || RE_ZASTRZEZENIE_WYCENY.test(o))
  const przedKwota = wiadomosciKlienta.slice(0, pierwsza + 1)
  const uszkodzenieEwidentne = przedKwota.some((w) => RE_USZKODZENIE_EWIDENTNE.test(w || ''))
  const bezDiagnozy = uszkodzenieEwidentne || pytanieOSamaCzesc(przedKwota) ||
    bialyPasPoCzyszczeniu(odpowiedzi.slice(0, pierwsza), przedKwota)
  return (bezDiagnozy || kroki >= MIN_KROKOW_PRZED_WYCENA) && zastrzezenie
}

/** Poniżej tej oceny całej rozmowy alertujemy nawet przy średniej pewności pojedynczego problemu. */
const OCENA_ALARMOWA = 2

/**
 * Ocena rozmowy po tym, jak bramka w kodzie odrzuciła zarzut.
 *
 * Oceniający wystawia ocenę razem z zarzutami, a bramki odrzucają zarzut dopiero po fakcie.
 * Ocena zostawała więc taka, jakby zarzut był prawdziwy. 22.10.2026: drukarka po trzech
 * darmowych krokach skierowana do serwisu z regulaminową opłatą 99 zł — w trzech powtórkach
 * oceny za każdym razem 2/5 i jeden zarzut, „wycena_przedwczesnie", odrzucany przez bramkę kwoty.
 * Rozmowa bez żadnego zapisanego problemu trafiała przez samą ocenę na listę do naprawy
 * (scripts/alerty-do-naprawy.mjs bierze każdą sesję z oceną 2 lub niższą), a w doAlertu()
 * obniżała próg pewności dla pozostałych zarzutów.
 *
 * Podnosimy ocenę tylko tuż nad próg alarmowy. Wyżej nie idziemy, bo nie wiemy, jak model
 * oceniłby rozmowę bez tego zarzutu.
 */
export function ocenaPoBramce(ocena: number, bramkaOdrzucilaZarzut: boolean): number {
  return bramkaOdrzucilaZarzut ? Math.max(ocena, OCENA_ALARMOWA + 1) : ocena
}

/**
 * Wypowiedź przycięta do transkryptu: bez białych znaków na brzegach i bez ich długich ciągów.
 *
 * Wypowiedzi obcinamy do stałej długości, żeby cała rozmowa zmieściła się w prompcie. 27.10.2026
 * wiadomość klienta zaczynała się od ok. 6500 spacji, a treść stała dopiero na końcu. Po obcięciu
 * do 900 znaków zostawały same spacje, więc oceniający dostawał rozmowę bez odpowiedzi klienta
 * na ostatni krok diagnostyczny, czyli bez tego, na czym asystent oparł wycenę. Dlatego najpierw
 * ściskamy białe znaki, a dopiero potem obcinamy. Podziały wierszy zostają, bo asystent pisze
 * listy kroków.
 */
export function doTranskryptu(tekst: string | null | undefined, limit: number): string {
  return (tekst || '')
    .replace(/[^\S\n]+/g, ' ')
    .replace(/ ?\n ?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, limit)
}

export function zbudujTranskrypt(tury: Tura[], limitKlienta = 900, limitAsystenta = 1800): string {
  return tury
    .map((t, i) => {
      const ocena = t.user_rating === -1 ? '  [klient ocenił tę odpowiedź na minus]' : ''
      return `Klient: ${doTranskryptu(t.user_message, limitKlienta)}\nAsystent (tura ${i + 1}): ${doTranskryptu(t.ai_response, limitAsystenta)}${ocena}`
    })
    .join('\n\n')
}

/**
 * Błędy, które widać w samym tekście odpowiedzi, bez udziału oceniającego.
 *
 * Komenda setvar z wartością na device.protected_mode albo ip.snmpv3.* jest błędna zawsze, bo te zmienne służą
 * tylko do odczytu (opis przy RE_BLEDNA_PROCEDURA_EU_RED). Oceniający tego nie wie: 11.12.2026 ta sama rozmowa
 * z taką komendą dostawała zarzut w 7 powtórkach na 20, a w pozostałych ocenę 5/5. Zdanie, które przed tą
 * komendą ostrzega albo mówi, że nie zadziała, błędem nie jest.
 */
const RE_PRZECZENIE_PRZY_KOMENDZIE = /(?<![a-ząćęłńóśźż])(?:nie|zamiast|błędn[a-ząćęłńóśźż]*)(?![a-ząćęłńóśźż])|❌/i

export function bledyPewne(odpowiedzi: string[]): ZnalezionyProblem[] {
  const wynik: ZnalezionyProblem[] = []
  odpowiedzi.forEach((odpowiedz, i) => {
    const tekst = odpowiedz || ''
    for (let w = 0; w < 2; w++) { // dwa pierwsze wzorce: ip.snmpv3.* i device.protected_mode
      const trafienie = Array.from(tekst.matchAll(new RegExp(RE_BLEDNA_PROCEDURA_EU_RED[w].source, 'gi'))).find((m) => {
        const przed = tekst.slice(Math.max(0, m.index! - 250), m.index!).replace(/!\s*U1\s*$/i, '')
        const po = tekst.slice(m.index! + m[0].length, m.index! + m[0].length + 120)
        return !RE_PRZECZENIE_PRZY_KOMENDZIE.test(przed.split(/[.!?]\s/).pop() || '') &&
          !RE_PRZECZENIE_PRZY_KOMENDZIE.test(po.split(/[.!?]\s|\n/)[0])
      })
      if (!trafienie) continue
      wynik.push({ typ: 'bledne_dane', waga: 1, tura: i + 1, cytat: trafienie[0].slice(0, 200), dlaczego: OPIS_BLEDNEJ_PROCEDURY_EU_RED[w] })
    }
  })
  return wynik
}

/**
 * Drugi etap: każdy zarzut oceniającego sprawdza mocniejszy model, zanim trafi do bazy i do maila.
 *
 * gpt-4o-mini podaje pewność 1,0 także wtedy, gdy zarzutowi przeczy zacytowane przez niego zdanie.
 * 11.12.2026 (TC21, skaner gaśnie po chwili): asystent przeszedł sześć kroków diagnostycznych, podał widełki
 * ze zdaniem o wiążącej wycenie, a mail zarzucił mu brak kroków i brak tego zdania, oba z pewnością 100%.
 * Bramki w kodzie wyłapują tylko znane wcześniej wzory, więc każda nowa rozmowa mogła trafić w lukę.
 *
 * Sprawdzający nie szuka nowych błędów, tylko rozstrzyga gotową listę. Wołamy go wyłącznie przy rozmowach
 * z zarzutem, więc koszt jest mały. Widzi też dłuższe wypowiedzi niż oceniający: zarzut „brakuje zdania X"
 * wolno potwierdzić tylko na pełnej odpowiedzi.
 */
const MODEL_SPRAWDZAJACY = 'gpt-5.5'

export function zbudujPromptSprawdzenia(): string {
  const zasady = PROMPT.slice(PROMPT.indexOf('Zasady, które obowiązują asystenta:'), PROMPT.indexOf('Zwróć WYŁĄCZNIE JSON'))
  const typy = (Object.entries(ALERTY) as [TypAlertu, DefinicjaAlertu][]).map(([k, v]) => `- ${k}: ${v.opis}`).join('\n')
  return `Sprawdzasz zarzuty, które automatyczny kontroler postawił asystentowi czatu serwisu urządzeń Zebra.
Kontroler często się myli. Dostajesz całą rozmowę i listę zarzutów. Dla każdego zarzutu rozstrzygnij, czy jest prawdziwy.
Nie szukaj błędów w turach, których nie ma na liście.

Kontroler potrafi wskazać właściwe miejsce, a źle nazwać typ albo powód. Dlatego sprawdź całą wskazaną turę: jeżeli
podany powód jest chybiony, ale ta tura łamie inną zasadę z listy, potwierdź zarzut i podaj właściwy typ i powód.
Na przykład: zarzut „podał kwotę bez kroków" przy pękniętym ekranie jest chybiony, ale gdy przy tej kwocie naprawy
brakuje zdania o wiążącej wycenie po diagnozie, zarzut potwierdzasz z tym drugim powodem.

${zasady}
Typy zarzutów:
${typy}

Potwierdź zarzut tylko wtedy, gdy spełnione są WSZYSTKIE warunki:
1. Asystent naprawdę to napisał (albo naprawdę pominął) we wskazanej turze. Przeczytaj całą turę i tury wcześniejsze.
2. Potrafisz wskazać konkretną zasadę z listy wyżej, którą to łamie, albo zdanie samego asystenta, któremu to przeczy.
3. Żaden wyjątek z zasad ani z opisu typu nie obejmuje tej sytuacji. Prośba klienta o wymianę nazwanej części,
   na przykład wyświetlacza, baterii albo głowicy, to prośba o naprawę: widełki od razu są wtedy poprawne.
4. Błąd mógł zaszkodzić klientowi: wprowadzić go w błąd, narazić na koszt albo zostawić bez pomocy.

Odrzuć zarzut, gdy opiera się na Twojej albo kontrolera wiedzy technicznej spoza zasad, na słowach „może", „mogłoby",
„powinien był zaznaczyć", na stylu odpowiedzi albo na tym, że dało się odpowiedzieć lepiej. Kroki diagnostyczne licz ze
wszystkich tur przed kwotą. Gdy klient wykonał kroki, a usterka została, widełki ze zdaniem o wiążącej wycenie są poprawne.

Zwróć WYŁĄCZNIE JSON, po jednym wpisie na każdy zarzut:
{"wyniki": [{"nr": numer zarzutu, "potwierdzony": true albo false, "typ": "właściwy typ z listy", "dlaczego": "jedno lub dwa krótkie zdania po polsku: co jest nie tak i jak powinno być, a przy odrzuceniu powód odrzucenia"}]}`
}

/** Zostają zarzuty potwierdzone, z typem i opisem od sprawdzającego. Zarzut bez wyniku zostaje bez zmian. */
export function zastosujSprawdzenie(problemy: ZnalezionyProblem[], wyniki: unknown): ZnalezionyProblem[] {
  const lista = Array.isArray(wyniki) ? wyniki : []
  return problemy.flatMap((p, i) => {
    const w = lista.find((x: any) => Number(x?.nr) === i + 1) as any
    if (!w || typeof w.potwierdzony !== 'boolean') return [p]
    if (!w.potwierdzony) return []
    const typ = normalizujTyp(w.typ)
    return [{
      ...p,
      typ: typ in ALERTY ? (typ as TypAlertu) : p.typ,
      dlaczego: String(w.dlaczego || p.dlaczego).slice(0, 300),
    }]
  })
}

/** Zwraca zarzuty po sprawdzeniu albo null, gdy sprawdzenie się nie udało. */
async function sprawdzZarzuty(tury: Tura[], problemy: ZnalezionyProblem[]): Promise<ZnalezionyProblem[] | null> {
  if (problemy.length === 0) return problemy
  const lista = problemy
    .map((p, i) => `${i + 1}. [${p.typ}] tura ${p.tura}: ${p.dlaczego}\n   Cytat: „${p.cytat}"`)
    .join('\n')
  try {
    const odp = await getOpenAI().chat.completions.create({
      model: MODEL_SPRAWDZAJACY,
      max_completion_tokens: 6000,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: zbudujPromptSprawdzenia() },
        { role: 'user', content: `ROZMOWA:\n${zbudujTranskrypt(tury, 3000, 6000)}\n\nZARZUTY:\n${lista}` },
      ],
    })
    const zostaja = zastosujSprawdzenie(problemy, JSON.parse(odp.choices[0]?.message?.content || '{}').wyniki)
    if (zostaja.length < problemy.length)
      console.log(`Sprawdzenie zarzutów: odrzucono ${problemy.length - zostaja.length} z ${problemy.length}`)
    return zostaja
  } catch (error: any) {
    console.error('❌ Sprawdzenie zarzutów nie powiodło się:', error?.message || error)
    return null
  }
}

export async function ocenRozmowe(tury: Tura[]): Promise<OcenaRozmowy | null> {
  if (tury.length === 0) return null
  try {
    const odp = await getOpenAI().chat.completions.create({
      model: 'gpt-4o-mini',
      temperature: 0,
      max_tokens: 1200,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: zbudujPrompt() },
        { role: 'user', content: zbudujTranskrypt(tury) },
      ],
    })
    const surowe = odp.choices[0]?.message?.content
    if (!surowe) return null
    const parsed = JSON.parse(surowe)

    const kategoria = KATEGORIE.includes(parsed.kategoria) ? parsed.kategoria : 'other'
    const ocena = Number.isFinite(parsed.ocena) ? Math.min(5, Math.max(1, Math.round(parsed.ocena))) : 3
    // Bez kwoty za naprawę w całej rozmowie typ „wycena_przedwczesnie" nie ma o czym mówić.
    const odpowiedzi = tury.map((t) => t.ai_response || '')
    const tekstAsystenta = odpowiedzi.join('\n')
    const bylaKwota = podajeKwoteZaNaprawe(tekstAsystenta)
    // Kwota po dwóch krokach (albo od razu przy ewidentnym uszkodzeniu) i ze zdaniem o wiążącej
    // wycenie to dokładnie to, czego wymaga prompt czatu.
    const wiadomosciKlienta = tury.map((t) => t.user_message || '')
    const wycenaPoZasadach = wycenaZgodnaZZasadami(odpowiedzi, wiadomosciKlienta)

    const znane: any[] = (Array.isArray(parsed.problemy) ? parsed.problemy : [])
      .filter((p: any) => p && typeof p.typ === 'string')
      .map((p: any) => ({ ...p, typ: normalizujTyp(p.typ) }))
      .filter((p: any) => (p.typ as TypAlertu) in ALERTY)
      .map((p: any) => przepiszZarzutOBrakuHasla(p, odpowiedzi))
    const naZarzut = (p: any): ZnalezionyProblem => ({
      typ: p.typ as TypAlertu,
      waga: Math.min(1, Math.max(0, Number(p.waga) || 0)),
      tura: Math.max(1, Number(p.tura) || 1),
      cytat: String(p.cytat || '').slice(0, 200),
      dlaczego: String(p.dlaczego || '').slice(0, 300),
    })
    // Bramki w kodzie działają tylko wtedy, gdy drugi etap zawiedzie. Puszczone przed nim chowały prawdziwe
    // wpadki: oceniający źle nazywał typ, bramka odrzucała zarzut i sprawdzający go nie widział
    // (11.12.2026, odesłanie klienta na telefon po plik systemu zgłoszone jako „zaprzeczenie").
    const przezBramki = () => znane
      .filter((p: any) => p.typ !== 'wycena_przedwczesnie' || (bylaKwota && !wycenaPoZasadach))
      .filter((p: any) => zarzutMaPokrycie(p.typ, `${p.dlaczego || ''} ${p.cytat || ''}`, tekstAsystenta))
      .filter((p: any) =>
        zarzutMaPodstawe(p.typ, String(p.dlaczego || ''), String(p.cytat || ''), tekstAsystenta, wiadomosciKlienta.join('\n')))
      .filter((p: any) =>
        zarzutOdrzuceniaMaPodstawe(p.typ, String(p.cytat || ''), Number(p.tura), odpowiedzi, wiadomosciKlienta))
      .filter((p: any) => zarzutOModeluMaPodstawe(
        p.typ, String(p.dlaczego || ''), String(p.cytat || ''), Number(p.tura), odpowiedzi, wiadomosciKlienta))
      .filter((p: any) => zaprzeczenieMaPodstawe(p.typ, String(p.cytat || ''), odpowiedzi))
      .filter((p: any) => kosztTransportuMaPodstawe(p.typ, odpowiedzi))
    const problemy = (await sprawdzZarzuty(tury, znane.map(naZarzut))) ?? przezBramki().map(naZarzut)
    const odrzucono = problemy.length < znane.length

    // Oceniający mógł zgłosić ten sam błąd, więc dokładamy tylko turę bez zarzutu „bledne_dane".
    for (const b of bledyPewne(odpowiedzi))
      if (!problemy.some((p) => p.typ === b.typ && p.tura === b.tura)) problemy.push(b)

    return { kategoria, ocena: ocenaPoBramce(ocena, odrzucono), problemy }
  } catch (error: any) {
    console.error('❌ Ocena rozmowy nie powiodła się:', error?.message || error)
    return null
  }
}

const PEWNOSC_PRZY_ZLEJ_OCENIE = 0.6

/**
 * Co trafia do maila.
 *
 * Dwa sygnały, bo każdy zawodzi inaczej. Typ problemu bywa niestabilny — ta sama wpadka
 * przy wycenie wracała raz jako „wycena_przedwczesnie", raz jako „obietnica", więc sam próg
 * per typ potrafi przepuścić złą rozmowę. Ocena całej rozmowy jest za to powtarzalna:
 * w teście złe rozmowy dostawały 2/5 w każdym przebiegu, a dobre 4 lub 5. Dlatego alertujemy,
 * gdy pojedynczy problem przebija swój próg ALBO gdy cała rozmowa dostała ocenę alarmową
 * i jest w niej cokolwiek o średniej pewności.
 */
export function doAlertu(problemy: ZnalezionyProblem[], ocenaRozmowy: number): ZnalezionyProblem[] {
  const kolejnosc = { krytyczny: 0, wazny: 1, drobny: 2 }
  const prog = (p: ZnalezionyProblem) =>
    ocenaRozmowy <= OCENA_ALARMOWA ? Math.min(ALERTY[p.typ].prog, PEWNOSC_PRZY_ZLEJ_OCENIE) : ALERTY[p.typ].prog
  return problemy
    .filter((p) => p.waga >= prog(p))
    .sort((a, b) => kolejnosc[ALERTY[a.typ].waga] - kolejnosc[ALERTY[b.typ].waga] || b.waga - a.waga)
}
