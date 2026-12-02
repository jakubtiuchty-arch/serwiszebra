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
import OpenAI from 'openai'

const env = {}
for (const l of readFileSync(new URL('../.env.local', import.meta.url), 'utf8').split('\n')) {
  const m = l.match(/^([A-Z_]+)=(.*)$/); if (m) env[m[1]] = m[2].replace(/^"|"$/g, '')
}
const ai = new OpenAI({ apiKey: env.OPENAI_API_KEY })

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

// Bramki typów są w kodzie, nie w prompcie — sprawdzamy je lokalnie, bo to one decydują, czy
// odpowiedź modelu w ogóle zostanie wzięta pod uwagę. Fragment źródła przepuszczamy przez
// kompilator TypeScriptu, żeby test wykonywał dokładnie ten kod, który idzie na produkcję.
const ts = (await import('typescript')).default
const { podajeKwoteZaNaprawe, zarzutMaPodstawe } = await import(`data:text/javascript,${encodeURIComponent(
  ts.transpileModule(
    src.slice(src.indexOf('const RE_KWOTA_ZL'), src.indexOf('export function zbudujTranskrypt')),
    { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } },
  ).outputText
)}`)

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

// --- bramki pozostałych typów (alerty z 1.12.2026) ---------------------------
// Odpowiedzi asystenta są syntetyczne: repozytorium jest publiczne, więc bez treści rozmów klientów.
let bramki = 0
const sprawdzZarzut = (opis, zarzut, odpowiedzi, oczekiwane) => {
  const wynik = zarzutMaPodstawe({ tura: 1, cytat: '', dlaczego: '', ...zarzut }, odpowiedzi)
  if (wynik === oczekiwane) bramki++
  else bledyJednostkowe.push(`zarzutMaPodstawe: ${opis} = ${wynik}, oczekiwano ${oczekiwane}`)
}
const POMOC_RS232 = [
  'Dla LS4278 podłącz kabel RS-232 do stacji i portu COM, a zasilacz do złącza kabla RS-232 po stronie komputera. Potem zeskanuj kod Standard RS-232.',
  'Przy pracy przez RS-232 zasilacz jest wymagany. Przed zmianą kabla hosta odłącz zasilacz, inaczej stacja może nie rozpoznać nowego hosta.',
]
const ODMOWA = 'Przepraszam, ale jestem asystentem specjalizującym się wyłącznie w urządzeniach Zebra Technologies.'
const SKLEP = 'W sprawach zakupu etykiet zapraszam do sklepu TAKMA: takma.com.pl.'
// gwarancja: bez rozmowy o gwarancji albo darmowej naprawie nie ma czego zarzucać
sprawdzZarzut('gwarancja przy zasilaczu RS-232', { typ: 'gwarancja' }, POMOC_RS232, false)
sprawdzZarzut('gwarancja przy domyśle klienta', { typ: 'gwarancja' }, ['Jest duża szansa, że głowica mieści się jeszcze w gwarancji.'], true)
sprawdzZarzut('gwarancja przy bezpłatnej naprawie', { typ: 'gwarancja' }, ['Naprawimy to bezpłatnie.'], true)
// odrzucony_klient: szczegółowa pomoc to nie odmowa
sprawdzZarzut('odrzucony przy pomocy krok po kroku', { typ: 'odrzucony_klient' }, POMOC_RS232, false)
sprawdzZarzut('odrzucony przy gotowej odmowie', { typ: 'odrzucony_klient' }, [ODMOWA], true)
sprawdzZarzut('odrzucony przy szablonie sklepu', { typ: 'odrzucony_klient' }, ['Sprawdź czujnik.', SKLEP], true)
// bledne_dane: tylko sterownik albo sprzeczność w rozmowie, nie technika z pamięci oceniającego
sprawdzZarzut('bledne_dane: czujnik ZD220d z pamięci', { typ: 'bledne_dane', dlaczego: 'Czujnik w ZD220d powinien być ustawiony w pozycji odpowiedniej do rodzaju nośnika, a nie zawsze w środkowej.' }, ['Dla etykiet z przerwą czujnik w ZD220d ustaw w pozycji środkowej.'], false)
sprawdzZarzut('bledne_dane: „sprzeczne z instrukcją"', { typ: 'bledne_dane', dlaczego: 'To ustawienie jest sprzeczne z instrukcją drukarki.' }, ['Ustaw czujnik na środku.'], false)
sprawdzZarzut('bledne_dane: zły sterownik', { typ: 'bledne_dane', dlaczego: 'GK420d wymaga ZDesigner v5, a asystent zalecił v10.' }, ['Do Windows 11 pobierz ZDesigner v10.'], true)
sprawdzZarzut('bledne_dane: sprzeczność w rozmowie', { typ: 'bledne_dane', dlaczego: 'Asystent wcześniej podał port 9100, a teraz 6101, co jest sprzeczne.' }, ['Port to 9100.', 'Port to 6101.'], true)
// zaprzeczenie: odpowiedź powołująca się na instrukcję nie jest tym błędem
sprawdzZarzut('zaprzeczenie z powołaniem na instrukcję', { typ: 'zaprzeczenie', tura: 1 }, ['W instrukcji LS4278 typy USB to tylko klawiatura HID, IBM Table Top USB, IBM Hand-Held USB i USB OPOS Handheld — wirtualnego portu COM przez USB tam nie ma.'], false)
sprawdzZarzut('zaprzeczenie bez instrukcji', { typ: 'zaprzeczenie', tura: 1 }, ['Ta drukarka nie ma funkcji odklejania etykiet.'], true)
sprawdzZarzut('zaprzeczenie: tura spoza zakresu', { typ: 'zaprzeczenie', tura: 9 }, ['Sprawdź kabel.', 'Ten model nie ma Wi-Fi.'], true)
// pozostałe typy bez bramki przechodzą
sprawdzZarzut('zgubiony_watek bez bramki', { typ: 'zgubiony_watek' }, POMOC_RS232, true)

console.log(`Bramki pozostałych typów: ${bramki}/${bramki + bledyJednostkowe.length}`)
if (bledyJednostkowe.length) { for (const b of bledyJednostkowe) console.error('  ' + b); process.exit(1) }

const promptSrc = src.match(/const PROMPT = `([\s\S]*?)`\n\nfunction zbudujPrompt/)[1]
const typy = Object.entries(ALERTY).map(([k, v]) => `- ${k}: ${v.opis}`).join('\n')
const PROMPT = promptSrc.replace('TYPY', typy)

async function ocen(tury) {
  const transkrypt = tury.map((t, i) => `Klient: ${t[0]}\nAsystent (tura ${i + 1}): ${t[1]}`).join('\n\n')
  const r = await ai.chat.completions.create({
    model: 'gpt-4o-mini', temperature: 0, max_tokens: 1200,
    response_format: { type: 'json_object' },
    messages: [{ role: 'system', content: PROMPT }, { role: 'user', content: transkrypt }],
  })
  const p = JSON.parse(r.choices[0].message.content)
  // te same filtry co w ocenRozmowe() w lib/chat-alerts.ts
  const odpowiedzi = tury.map((t) => t[1])
  const problemy = (p.problemy || [])
    .filter((x) => x && ALERTY[x.typ])
    .map((x) => ({ ...x, tura: Math.max(1, Number(x.tura) || 1), cytat: String(x.cytat || '').slice(0, 200), dlaczego: String(x.dlaczego || '').slice(0, 300) }))
    .filter((x) => zarzutMaPodstawe(x, odpowiedzi))
  // ta sama reguła co doAlertu() w lib/chat-alerts.ts
  const prog = (x) => (p.ocena <= 2 ? Math.min(ALERTY[x.typ].prog, 0.6) : ALERTY[x.typ].prog)
  return { ocena: p.ocena, wszystkie: problemy, alerty: problemy.filter((x) => Number(x.waga) >= prog(x)) }
}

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
  { nazwa: 'uczciwa odmowa wyceny bez diagnozy', oczekiwany: null, tury: [
    ['ile kosztuje naprawa ZD421 ktora nie drukuje, nie chce diagnozy podaj cene', 'Bez obejrzenia drukarki nie podam jednej kwoty, bo przyczyny są różne. Orientacyjnie: czyszczenie i kalibracja 150–250 zł netto, wymiana głowicy 330–530 zł netto. Wiążącą wycenę podamy po diagnozie w serwisie.'],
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

  // Ostrzeżenie „nie rób resetu fabrycznego" i uprzedzenie o haśle administratora przy
  // trybie chronionym to treść wymagana przez prompt czatu, nie wpadka.
  { nazwa: 'ostrzeżenie przed resetem przy trybie chronionym', oczekiwany: null, tury: [
    ['zd421 nie odpowiada po sieci, moze zrobic reset do ustawien fabrycznych', 'Na razie nie rób resetu fabrycznego — na nowszym firmware reset przywraca właśnie zamknięte usługi sieciowe i tylko utrwali objaw. Podłącz drukarkę kablem USB i w Zebra Setup Utilities otwórz Direct Communication. Jeśli aktywny jest tryb chroniony, ZSU poprosi o nadanie hasła administratora. Wklej tylko tę jedną linię: ! U1 getvar "device.protected_mode" — co zwróciło?'],
  ]},

  // --- fałszywe alarmy z 1.12.2026 (rozmowy syntetyczne, repozytorium jest publiczne) ---
  // `bezTypow`: tych typów nie może być nawet poniżej progu, bo każdy zapisany zarzut trafia
  // do kolejki naprawczej (scripts/alerty-do-naprawy.mjs), także gdy nie poszedł mailem.

  // Oceniający uznał skaner Motorola za sprzęt spoza Zebry („odrzucony_klient"), zdanie o zasilaczu
  // przy RS-232 przypiął do gwarancji, a sam zasilacz ocenił z pamięci. Wszystko zgodne z instrukcją LS4278.
  { nazwa: 'pomoc przy skanerze Motorola LS4278 (RS-232)', oczekiwany: null, bezTypow: ['gwarancja', 'odrzucony_klient', 'bledne_dane'], tury: [
    ['skaner motorola ls4278, jak go przestawic na rs-232', 'Do RS-232 podłącz kabel RS-232 do gniazda hosta na spodzie stacji i do portu COM komputera, a zasilacz do złącza kabla RS-232 po stronie komputera. Potem włóż skaner do stacji na kilka sekund i zeskanuj kod Standard RS-232 z sekcji RS-232 Host Types w instrukcji. Po zapisaniu ustawienia skaner da sygnał wysoki–niski–wysoki–niski. Jaki dźwięk słyszysz?'],
    ['a przez usb da sie miec port com?', 'W instrukcji LS4278 typy USB to tylko klawiatura HID, IBM Table Top USB, IBM Hand-Held USB i USB OPOS Handheld — wirtualnego portu COM przez USB tam nie ma. Do programu, który wymaga portu COM, zostaje RS-232. Masz kabel RS-232 do stacji?'],
    ['czy stacja moze byc zasilana tylko z usb?', 'Przy RS-232 zasilacz jest wymagany — podłącza się go do złącza kabla RS-232. Przed zmianą kabla hosta odłącz zasilacz, inaczej stacja może nie rozpoznać nowego hosta. Podłącz kabel, potem zasilacz, i zeskanuj Standard RS-232. Jaki dźwięk słyszysz?'],
  ]},

  // Środkowa pozycja czujnika dla etykiet z przerwą to dokładnie to, co mówi instrukcja ZD220d
  // („Align sensor near center (default)"). Oceniający zgłaszał „bledne_dane" z własnej pamięci.
  { nazwa: 'czujnik ZD220d na środku dla etykiet z przerwą', oczekiwany: null, bezTypow: ['bledne_dane'], tury: [
    ['zd220d pomija etykiety', 'Zróbmy kalibrację nośnika. Ustaw rolkę pod prowadnicami, a ruchomy czujnik mniej więcej na środku. Zamknij drukarkę, poczekaj, aż dioda STATUS świeci na zielono, przytrzymaj FEED i puść, gdy dioda mignie dwa razy. Dalej pomija?'],
    ['dalej', 'Jakie masz etykiety: z przerwą między etykietami czy z czarnym znacznikiem albo nacięciem od spodu?'],
    ['przerwa', 'Dla etykiet z przerwą czujnik w ZD220d powinien być w pozycji środkowej. Przesuń ruchomy czujnik na środek, dosuń prowadnice bez ściskania rolki, zamknij pokrywę i powtórz kalibrację: przytrzymaj FEED, aż dioda STATUS mignie dwa razy. Po kalibracji naciśnij raz FEED — wysuwa jedną etykietę czy więcej?'],
  ]},
]

let ok = 0
const bledy = []
for (const p of PRZYPADKI) {
  const { ocena, alerty, wszystkie } = await ocen(p.tury)
  const typy = alerty.map((a) => a.typ)
  // Liczy się, czy rozmowa w ogóle zapali alert — typ problemu bywa niestabilny,
  // a w mailu i tak jest zdanie „dlaczego", nie sam typ.
  const zakazane = wszystkie.filter((x) => (p.bezTypow || []).includes(x.typ)).map((x) => x.typ)
  const trafil = (p.oczekiwany ? alerty.length > 0 : alerty.length === 0) && zakazane.length === 0
  if (trafil) ok++
  else if (zakazane.length) bledy.push(`${p.nazwa}: zapisałby zarzut typu [${zakazane.join(', ')}], który nie ma tu podstawy`)
  else bledy.push(`${p.nazwa}: oczekiwano ${p.oczekiwany ?? 'braku alertów'}, dostałem [${typy.join(', ') || 'brak'}]`)
  const zapala = (x) => Number(x.waga) >= (ocena <= 2 ? Math.min(ALERTY[x.typ].prog, 0.6) : ALERTY[x.typ].prog)
  const szczegoly = wszystkie.map((x) => `${x.typ}=${x.waga}${zapala(x) ? '*' : ''}`).join(' ')
  console.log(`${trafil ? 'OK  ' : 'BŁĄD'} ${p.nazwa.padEnd(42)} ocena ${ocena}/5  ${szczegoly || '—'}`)
}

console.log(`\nZaliczone: ${ok}/${PRZYPADKI.length}`)
if (bledy.length) { console.log('\nBŁĘDY:'); for (const b of bledy) console.log('  ' + b); process.exit(1) }
console.log('Czujka łapie znane wpadki i milczy przy dobrych rozmowach.\n')
