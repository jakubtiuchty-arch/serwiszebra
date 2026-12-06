'use client'

import { deviceUrl, isTerminalSlug } from '@/lib/device-url'
import { useEffect, useMemo, useState } from 'react'
import { ShoppingCart, Check } from 'lucide-react'
import PowiadomODostepnosci from './PowiadomODostepnosci'
import DeviceEnquiryModal from './DeviceEnquiryModal'
import { useCartStore } from '@/lib/cart-store'
import type { DeviceVariant } from './DevicePurchasePanel'
import type { StanWariantu } from './DevicePurchasePanel'
import { Podpowiedz, zawezWyjasnienie, type Wyjasnienie } from './Podpowiedz'


interface Props {
  productId: string
  name: string
  slug: string
  variants: DeviceVariant[]
  fallbackNetto: number
  fallbackBrutto: number
  /** Zdjęcie główne urządzenia — trafia do koszyka razem z wariantem */
  zdjecie?: string
  /** Wspólny snapshot cen i stanów z DeviceBuyBlock — ten sam co w panelu */
  stany?: Record<string, StanWariantu>
  /** Czy wspólny fetch już wrócił */
  zaladowane?: boolean
  /** Aktualnie wybrany numer katalogowy */
  wybranyPn?: string
  /** Wariant, który kupuje większość — etykieta ogranicza paraliż wyboru przy
   *  sześciu porównywalnych opcjach różniących się o kilkaset złotych */
  najczesciejWybierany?: string
  /** Przewiń do wybranego po wejściu — tylko gdy przyszedł z adresu, nie po kliknięciu */
  przewinDoWybranego?: boolean
  onWybierz?: (pn: string) => void
}

const zl = (v: number) =>
  v.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/**
 * Znacznik wybranego wariantu — atrybut, nie `id`: wyróżniony wariant istnieje w obu
 * układach naraz (karta na telefonie, wiersz na desktopie), a jeden z nich jest ukryty
 * przez CSS. Po nim przewijają do wybranej wersji tabela i baner zestawu startowego.
 */
export const ZNACZNIK_WYBRANEGO = 'data-wariant-wybrany'

/**
 * Podpowiedzi do cech — po NAZWIE cechy, nie po sztywnym polu. Cecha bez
 * wpisu po prostu nie dostaje dymka, więc dodanie nowej osi (np. „Pamięć"
 * przy terminalach) nie wymaga zmian w kodzie.
 */
const OPISY_CECH: Record<string, Wyjasnienie> = {
  'Rodzaj druku': {
    wstep: 'Skąd na etykiecie bierze się obraz:',
    pozycje: [
      ['Termiczny', 'ciepło głowicy ciemni papier — bez taśmy, ale wydruk blaknie'],
      ['Termotransferowy', 'obraz przenosi taśma barwiąca — wydruk trwały latami'],
    ],
  },
  Rozdzielczość: {
    wstep: 'Gęstość druku w punktach na cal:',
    pozycje: [
      ['203 dpi', 'etykiety z tekstem i kodem kreskowym w typowym rozmiarze'],
      ['300 dpi', 'drobny tekst, małe kody 2D i QR, kosztem prędkości'],
    ],
  },
  Łączność: {
    wstep: 'Sposób połączenia urządzenia:',
    pozycje: [
      ['USB', 'kabel do jednego stanowiska'],
      ['Ethernet', 'kabel sieciowy, drukarka widoczna dla wielu komputerów'],
      ['Bluetooth', 'łączy się z telefonem albo terminalem w zasięgu kilku metrów'],
      ['Wi-Fi 5', 'sieć bezprzewodowa; standard spotykany najczęściej'],
      ['Wi-Fi 6', 'nowsza sieć — lepsza tam, gdzie naraz pracuje wiele urządzeń'],
      ['Wi-Fi 6/6E', 'sieć bezprzewodowa w budynku; pasmo 6 GHz wymaga odpowiednich punktów dostępowych i konfiguracji'],
      ['5G + Wi-Fi 6/6E', 'łączność komórkowa 5G/LTE w terenie (nano-SIM / eSIM) oraz Wi-Fi 6/6E w budynku'],
      ['Wi-Fi 7', 'praca w firmowej sieci; korzyści standardu zależą od punktów dostępowych'],
      ['5G + Wi-Fi 6/6E', 'sieć komórkowa 5G/LTE i Wi-Fi; transmisja komórkowa wymaga aktywnej usługi operatora i zasięgu'],
      ['5G + Wi-Fi 7', 'także sieć komórkowa poza zasięgiem firmowego Wi-Fi'],
    ],
  },
  Panel: {
    wstep: 'Jak drukarka pokazuje swój stan:',
    pozycje: [
      ['Diody', 'kontrolki i trzy przyciski; kolor i rytm migania mówią, co się dzieje'],
      ['Ekran dotykowy', 'kolorowy wyświetlacz 4,3 cala, konfiguracja bez komputera'],
    ],
  },
  Nośnik: {
    wstep: 'Co drukarka przyjmuje na rolce:',
    pozycje: [
      ['Z podkładem', 'zwykłe etykiety naklejone na papierowej wstędze'],
      ['Linerless', 'etykiety bez podkładu — odrywa się gotową, nie zostaje śmieć'],
      ['Paragony', 'rolka ciągła; etykiet samoprzylepnych ta wersja nie odmierzy'],
      ['Etykiety i paragony', 'dodatkowy czujnik odstępu, więc drukuje też etykiety'],
    ],
  },
  Akumulator: {
    wstep: 'Czy bateria jest w zestawie:',
    pozycje: [
      ['W zestawie', 'drukarka gotowa do pracy zaraz po rozpakowaniu'],
      ['Bez akumulatora', 'sam korpus — dla firm, które mają już baterie i ładowarki'],
    ],
  },
  Wyposażenie: {
    wstep: 'Co drukarka robi z wydrukiem:',
    pozycje: [
      ['Standard', 'etykiety wychodzą na podłożu w całości'],
      ['Odklejak', 'oddziela etykietę od podłoża, szybsze naklejanie'],
      ['Odklejak z nawijakiem', 'dodatkowo zwija zużyty podkład na szpulę'],
      // ZT411 rozdziela to, co ZT231 ma w jednej wersji — stąd dwa osobne wpisy
      ['Nawijak podkładu', 'odklejak, który zwija zużyty podkład na szpulę'],
      ['Nawijak etykiet', 'odklejak, który nawija zadrukowane etykiety z powrotem na pełną rolkę'],
      ['Gilotyna', 'odcina wydruk; do przywieszek i etykiet o zmiennej długości'],
    ],
  },
  Skaner: {
    wstep: 'Moduł odczytu kodów w wybranym numerze katalogowym:',
    pozycje: [['SR560', 'skaner 1D/2D standardowego zasięgu z laserowym celownikiem'], ['SE4720', 'skaner 1D/2D standardowego zasięgu'], ['SE4770', 'skaner 1D/2D standardowego zasięgu'], ['SE58', 'Extended Range z IntelliFocus do szerszego zakresu odległości; zasięg zależy od symbolu'], ['SE4710', 'standardowy zasięg do skanowania z ręki'], ['SE55', 'Advanced Range z IntelliFocus; odległość odczytu zależy od wielkości i jakości kodu'], ['SR500', 'standardowy zasięg do skanowania z ręki'], ['AC670', 'większa odległość odczytu, zależna od etykiety i warunków'], ['Brak', 'konfiguracja bez dedykowanego modułu skanującego']],
  },
  Pamięć: {
    wstep: 'Pamięć operacyjna RAM / miejsce na aplikacje i dane:',
    pozycje: [['4/64 GB', '4 GB RAM i 64 GB Flash'], ['6/128 GB', '6 GB RAM i 128 GB Flash'], ['8/64 GB', '8 GB RAM i 64 GB Flash'], ['12/256 GB', '12 GB RAM i 256 GB Flash'], ['6/64 GB', '6 GB RAM i 64 GB pamięci Flash'], ['8/128 GB', '8 GB RAM i 128 GB pamięci Flash']],
  },
  Bateria: {
    wstep: 'Pojemność akumulatora dołączonego do tej konfiguracji:',
    pozycje: [['4680 mAh', 'bateria standardowa platformy TC53e/TC58e; tryb Warm Swap'], ['5000 mAh', 'bateria standardowa TC501/TC701'], ['7000 mAh', 'pojemność baterii; sposób wymiany i zgodność określa model terminala'], ['7240 mAh', 'akumulator rozszerzony TC501/TC701'], ['3800 mAh', 'akumulator standardowy'], ['5200 mAh', 'akumulator rozszerzony; hot swap to osobna opcja']],
  },
  Opcje: {
    wstep: 'Opcje zależą od wybranego numeru katalogowego. Znak „—” oznacza brak poniższych dodatków:',
    pozycje: [
      ['Kamera ultrawide', 'dodatkowy aparat szerokokątny 13 MP; wymaga aplikacji obsługującej tę funkcję'],
      ['Czujnik ToF', 'czujnik głębi; zastosowanie pomiarowe wymaga zgodnego oprogramowania i ewentualnej licencji'],
      ['UHF RFID', 'wbudowany czytnik tagów UHF krótkiego zasięgu; nie jest to samo co NFC'],
      ['Kamery 13+5 MP', 'aparat tylny 13 MP i przedni 5 MP w tej konfiguracji'],
      ['Hot swap', 'wymiana akumulatora bez wyłączania terminala; dostępna tylko w wersjach z tą opcją'],
      ['RFID-ready', 'przygotowanie do współpracy z zewnętrznym czytnikiem UHF RFID i odpowiednim adapterem; sam terminal nie odczytuje tagów UHF'],
      ['Lokalizator BLE', 'bateria z nadajnikiem Bluetooth Low Energy; lokalizacja przez Device Tracker wymaga właściwej konfiguracji i licencji'],
      ['Secure Element', 'dedykowany układ sprzętowy do ochrony kluczy kryptograficznych'],
    ],
  },
  Obudowa: { wstep: 'Konstrukcja terminala:', pozycje: [['Prosta', 'Straight Shooter — obudowa bez uchwytu pistoletowego'], ['Pistoletowa', 'Gun — zintegrowany uchwyt i spust skanera; inne gabaryty i masa']] },
  Klawiatura: { wstep: 'Fizyczny układ klawiszy:', pozycje: [['29 klawiszy', 'klawiatura numeryczna do ilości i numerów'], ['38 klawiszy', 'klawiatura funkcyjno-numeryczna'], ['47 klawiszy', 'klawiatura alfanumeryczna do liter i cyfr']] },
  // Drukarki kart — zestaw startowy QuikCard według Zebry: ta sama drukarka plus materiały i program
  Zestaw: {
    wstep: 'Co jest w pudełku:',
    pozycje: [
      ['Sama drukarka', 'bez taśmy i kart; materiały i program do projektowania kupuje się osobno'],
      ['Zestaw startowy', 'drukarka, kolorowa taśma na 200 wydruków, 200 kart PVC i licencja CardStudio 2.0 Standard'],
    ],
  },
}
/**
 * Kolejność kolumn z cechami. Baza trzyma cechy w JSON-ie, a ten nie
 * gwarantuje kolejności kluczy — bez tej listy „Rozdzielczość" potrafiła
 * wylądować za „Łącznością". Cechy spoza listy trafiają na koniec,
 * alfabetycznie, więc nowa oś (np. „Pamięć") od razu ma stabilne miejsce.
 */
const KOLEJNOSC_CECH = [
  'Rodzaj druku',
  'Rozdzielczość',
  'Łączność',
  'Nośnik',
  'Akumulator',
  'Pamięć',
  'System',
  'Skaner',
  'Klawiatura',
  'Wyposażenie',
  'Kolor',
]

/**
 * Cztery stany magazynowe. Świadomie lista, nie akapit: jednym ciągiem robiła
 * się z tego ściana tekstu, w której klient szukał wzrokiem swojego przypadku.
 */
const WYJASNIENIE_DOSTEPNOSC: Wyjasnienie = {
  wstep: 'Liczba sztuk gotowych do wysyłki:',
  pozycje: [
    ['PL', 'magazyn w Polsce, wysyłka w 24 h'],
    ['EU', 'magazyn europejski dystrybutora, zwykle 2–3 dni robocze'],
    ['W dostawie', 'magazyny puste, towar jedzie do dystrybutora; termin potwierdzamy'],
    ['Na zamówienie', 'nie ma go w żadnym magazynie, sprowadzamy pod zamówienie'],
  ],
}

/**
 * Wybór numeru katalogowego — DWA układy, nie jeden zwężony.
 *
 * Na desktopie tabela: kupiec techniczny porównuje sześć PN-ów w pionie i to
 * jest właściwe narzędzie. Na telefonie ta sama tabela ma ~929 px przy ekranie
 * 390 px, więc rozdzielczość, łączność, cena i stan nigdy nie są widoczne
 * naraz — tam każdy wariant dostaje własną kartę z kompletem danych i pełnym
 * przyciskiem. Benchmark Baymarda: odsetek kart ocenionych jako przeciętne lub
 * gorsze rośnie z 52% na desktopie do 62% na mobile, więc responsywne
 * „zmieszczenie" tabeli to za mało.
 *
 * Ceny i stany przychodzą serwerowo (`stanyPoczatkowe`), więc są w pierwszym
 * HTML-u; zapytanie z przeglądarki tylko je odświeża.
 */
export default function DeviceVariantsTable({
  productId,
  name,
  slug,
  variants,
  fallbackNetto,
  fallbackBrutto,
  zdjecie,
  stany = {},
  zaladowane = false,
  wybranyPn,
  najczesciejWybierany,
  przewinDoWybranego,
  onWybierz,
}: Props) {
  const addItem = useCartStore((s) => s.addItem)
  const loading = !zaladowane && Object.keys(stany).length === 0
  const [dodane, setDodane] = useState<string | null>(null)
  // Znacznik zamiast refa — opis przy ZNACZNIK_WYBRANEGO
  const ZNACZNIK = ZNACZNIK_WYBRANEGO

  // Kolumny powstają z CECH wariantów, nie ze sztywnej listy pól. Pokazujemy
  // tylko te, które realnie różnicują: cecha o jednej wartości we wszystkich
  // wariantach nic nie wnosi, a zabiera szerokość cenie i dostępności.
  // Dzięki temu ta sama tabela obsłuży drukarkę o dwóch osiach i terminal
  // o sześciu, bez żadnej zmiany w kodzie.
  const nazwyCech: string[] = []
  for (const v of variants) {
    for (const nazwa of Object.keys(v.cechy || {})) {
      if (!nazwyCech.includes(nazwa)) nazwyCech.push(nazwa)
    }
  }
  /** Wartości danej cechy obecne w TYM urządzeniu — do zawężenia dymka */
  const wartosciCechy = (nazwa: string) =>
    variants.flatMap((v) => nazwa === 'Opcje'
      ? (v.cechy?.[nazwa] ?? '').split(',').map(opcja => opcja.trim())
      : [v.cechy?.[nazwa] ?? '']).filter(Boolean)

  const kolumnyCech = nazwyCech
    .filter((nazwa) => new Set(variants.map((v) => v.cechy?.[nazwa] ?? '')).size > 1)
    .sort((a, b) => {
      const ia = KOLEJNOSC_CECH.indexOf(a)
      const ib = KOLEJNOSC_CECH.indexOf(b)
      if (ia !== -1 && ib !== -1) return ia - ib
      if (ia !== -1) return -1
      if (ib !== -1) return 1
      return a.localeCompare(b, 'pl')
    })

  /** Szerokości kolumn liczone z wag — zestaw kolumn bywa różny per model */
  const wagi: Record<string, number> = {
    pn: 26,
    cena: 15,
    dostepnosc: 14,
    akcja: 20,
    ...Object.fromEntries(kolumnyCech.map((n) => [`cecha:${n}`, 14])),
  }
  const sumaWag = Object.values(wagi).reduce((a, b) => a + b, 0)
  const szer = (klucz: string) => `${((wagi[klucz] / sumaWag) * 100).toFixed(1)}%`

  // WSZYSTKIE warianty są widoczne — także te bez stanu magazynowego.
  // Wcześniej wersje bez stanu chowaliśmy pod rozwijaczem „pokaż wersje na
  // zamówienie" i wychodziło z tego najgorsze możliwe zachowanie: u nas bez
  // stanu są akurat WSZYSTKIE wersje Wi-Fi, więc klient szukający Wi-Fi nie
  // widział jej na liście. Baymard: przy niedostępnym wariancie bez widocznej
  // alternatywy 30% użytkowników porzuca sklep — niedostępne pokazuje się
  // wyszarzone, nigdy nie ukrywa, bo ukrycie nie pozwala odróżnić „nie ma
  // w ofercie" od „nie znalazłem".
  // …ale kolejność już nie jest obojętna: wersje bez stanu wypadają na koniec
  // tabeli, żeby wzrok trafiał najpierw na to, co wyjedzie dziś. W obrębie obu
  // grup zostaje kolejność z bazy, bo ta niesie logikę modelu (rosnąca
  // rozdzielczość, potem wyposażenie), a sortowanie po cenie by ją rozbiło.
  /** Czy wersja leży na półce u dystrybutora — jedyne kryterium „wysyłamy dziś".
   *  Świadomie NIE `total`: ten obejmuje też towar w drodze, przez co karta
   *  potrafiła pokazać „Na zamówienie" obok przycisku „Koszyk". */
  const naStanie = (s?: StanWariantu) => !!s && (s.stockPL > 0 || s.stockEU > 0)

  const doPokazania = useMemo(() => {
    // Trzy poziomy, nie dwa: `total` obejmuje także towar w drodze, więc sam
    // w sobie nie odróżnia wersji leżącej w magazynie od takiej, która dopiero
    // jedzie do dystrybutora. Kolejno: jest na półce (PL albo EU) → jest
    // w dostawie → nie ma nigdzie.
    const ranga = (pn: string) => {
      const s = stany[pn]
      if (!s) return 0
      if (naStanie(s)) return 2
      return (s.wDostawie ?? 0) > 0 ? 1 : 0
    }
    return [...variants].sort((a, b) => ranga(b.pn) - ranga(a.pn))
  }, [variants, stany])

  // Wejście z adresu wariantu ma od razu pokazać, o który numer chodzi.
  // Po kliknięciu nie przewijamy — klient sam wie, gdzie kliknął.
  useEffect(() => {
    if (!wybranyPn || !przewinDoWybranego) return
    const kandydaci = document.querySelectorAll(`[${ZNACZNIK}]`)
    const widoczny = Array.from(kandydaci).find((e) => (e as HTMLElement).offsetParent !== null)
    widoczny?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const dodaj = (v: DeviceVariant) => {
    const s = stany[v.pn]
    if (isTerminalSlug(slug) && (!s || s.netto <= 0 || !naStanie(s))) return
    addItem({
      id: `${productId}:${v.pn}`,
      productId,
      name: `${name} — ${v.label}`,
      slug,
      sku: v.pn,
      price: s?.netto ?? fallbackNetto,
      price_brutto: s?.brutto ?? fallbackBrutto,
      product_type: isTerminalSlug(slug) ? 'terminal' : 'drukarka',
      stock: s?.total ?? 1,
      variant_pn: v.pn,
      // Zestaw startowy trafia do koszyka ze zdjęciem pudełka, nie samej drukarki
      image: v.zdjecie || zdjecie,
    })
    setDodane(v.pn)
    setTimeout(() => setDodane(null), 2000)
  }

  if (variants.length === 0) return null
  const terminal = isTerminalSlug(slug)

  const Magazyn = ({ s }: { s?: StanWariantu }) => {
    if (!s) return <span className="text-gray-400">…</span>
    if (s.stockPL > 0)
      return (
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-green-500" />
          PL: {s.stockPL}
        </span>
      )
    if (s.stockEU > 0)
      return (
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-yellow-500" />
          EU: {s.stockEU}
        </span>
      )
    // Pusty magazyn, ale towar jedzie do dystrybutora — to inna sytuacja niż
    // „nie ma nigdzie" i klient ma prawo ją znać, bo czeka tygodnie, nie
    // miesiące. Liczba sztuk z pola `in_delivery` w danych dystrybutora.
    if ((s.wDostawie ?? 0) > 0)
      return (
        <span className="flex items-center gap-1.5 text-gray-600">
          <span className="h-2 w-2 rounded-full bg-blue-400" />
          W dostawie: {s.wDostawie}
        </span>
      )
    // Wariant istnieje w ofercie, tylko nie ma go teraz w magazynach
    // dystrybutorów — mówimy to wprost i różnicujemy od wersji dostępnych.
    // (Gdyby kiedyś doszła kombinacja NIEISTNIEJĄCA w danym modelu, jej miejsce
    // jest w osobnym komunikacie, nie tutaj.)
    return (
      <span className="flex items-center gap-1.5 text-gray-500">
        <span className="h-2 w-2 rounded-full border border-gray-400" />
        Na zamówienie
      </span>
    )
  }


  const Status = ({ s }: { s?: StanWariantu }) =>
    !s ? (
      <span className="text-gray-400">…</span>
    ) : naStanie(s) ? (
      <span className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700">
        Dostępny
      </span>
    ) : (s.wDostawie ?? 0) > 0 ? (
      <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">
        W dostawie
      </span>
    ) : (
      <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600">
        Na zamówienie
      </span>
    )

  /** Cel dotykowy 44 px — minimum WCAG to 24 px, ale to za mało na wygodę kciuka.
   *  Wariant bez stanu NIE dostaje wyłączonego koszyka (ślepy zaułek), tylko
   *  zapis na powiadomienie — to samo rozwiązanie co przy akcesoriach. */
  const przyciskWariantu = (v: DeviceVariant, pelny = false) => {
    const s = stany[v.pn]
    if (terminal && (!s || s.netto <= 0)) {
      return <div onClick={e => e.stopPropagation()}><DeviceEnquiryModal productName={name} variantPn={v.pn} priceNetto={0} label="Zapytaj" /></div>
    }
    if (s && !naStanie(s)) {
      return (
        <PowiadomODostepnosci
          sku={v.pn}
          nazwa={`${name} — ${v.label}`}
          url={`${deviceUrl(slug)}?pn=${encodeURIComponent(v.pn)}`}
        />
      )
    }
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          dodaj(v)
        }}
        disabled={!s}
        // Nazwa dostępna musi zawierać widoczny tekst przycisku (WCAG 2.5.3)
        aria-label={`${pelny ? 'Dodaj do koszyka' : 'Koszyk'}: ${name} ${v.pn}`}
        className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-[#A8F000] px-4 text-sm font-semibold text-gray-900 transition hover:bg-[#96D800] disabled:cursor-not-allowed disabled:opacity-40 ${
          pelny ? 'w-full' : ''
        }`}
      >
        {dodane === v.pn ? (
          <>
            <Check className="h-4 w-4" />
            Dodano
          </>
        ) : (
          <>
            <ShoppingCart className="h-4 w-4" />
            {pelny ? 'Dodaj do koszyka' : 'Koszyk'}
          </>
        )}
      </button>
    )
  }

  return (
    /* Bez nagłówka i opisu nad tabelą — kolumny mówią same za siebie,
       a nazwa sekcji zostaje dla czytników ekranu */
    <section
      id="warianty"
      aria-label="Numery katalogowe"
      className="mb-4 scroll-mt-24 overflow-hidden rounded-xl border border-gray-200 bg-white sm:mb-6"
    >

      <p aria-live="polite" className="sr-only">
        {dodane ? `Dodano ${dodane} do koszyka` : ''}
      </p>

      {/* MOBILE — karta na wariant, wszystko widoczne bez przewijania w bok */}
      <ul className={terminal ? 'grid list-none gap-3 p-4 md:grid-cols-2 xl:hidden' : 'list-none space-y-3 p-4 sm:hidden'}>
        {doPokazania.map((v) => {
          const s = stany[v.pn]
          const wyrozniony = v.pn === wybranyPn
          return (
            <li
              key={v.pn}
              {...(wyrozniony ? { [ZNACZNIK]: 'true' } : {})}
              onClick={() => onWybierz?.(v.pn)}
              className={`cursor-pointer rounded-xl border p-3 ${
                wyrozniony ? 'border-blue-300 bg-blue-50/70' : 'border-gray-200'
              } ${s && s.total === 0 ? 'bg-gray-50/70' : ''}`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="radio"
                  name="wariant-zd-mobile"
                  checked={wyrozniony}
                  onChange={() => onWybierz?.(v.pn)}
                  onClick={(e) => e.stopPropagation()}
                  aria-label={`Wybierz wersję ${v.pn}`}
                  className="h-4 w-4 cursor-pointer accent-blue-600"
                />
                <span className="font-mono text-sm font-semibold text-gray-900">{v.pn}</span>
                {wyrozniony && (
                  <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                    wybrana wersja
                  </span>
                )}
                {!wyrozniony && v.pn === najczesciejWybierany && (
                  <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                    najczęściej wybierana
                  </span>
                )}

              </div>

              {/* Te same cechy co w kolumnach tabeli — bez sensu pokazywać
                  „Ethernet: —" w modelu, który ma wyłącznie USB */}
              <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
                {kolumnyCech.map((nazwa) => (
                  <div key={nazwa} className="contents">
                    <dt className="flex items-center gap-1 text-gray-500">
                      {nazwa}
                      {OPISY_CECH[nazwa] && (
                        <Podpowiedz
                          label={`Co oznacza: ${nazwa}?`}
                          wyjasnienie={zawezWyjasnienie(OPISY_CECH[nazwa], wartosciCechy(nazwa))}
                        />
                      )}
                    </dt>
                    <dd className="text-right text-gray-900">{v.cechy?.[nazwa] || '—'}</dd>
                  </div>
                ))}
                <dt className="flex items-center gap-1 text-gray-500">
                  Magazyn
                  <Podpowiedz
                    label="Co oznaczają stany dostępności?"
                    wyjasnienie={WYJASNIENIE_DOSTEPNOSC}
                  />
                </dt>
                <dd className="flex justify-end text-gray-600">
                  <Magazyn s={s} />
                </dd>
              </dl>

              <div className="mt-3 flex items-baseline justify-between border-t border-gray-100 pt-3">
                <span className="text-lg font-bold text-gray-900">
                  {!s ? (
                    terminal ? 'Wycena indywidualna' : '…'
                  ) : s.netto > 0 ? (
                    <>
                      {zl(s.netto)} zł
                      <span className="ml-1 text-xs font-normal text-gray-500">netto</span>
                    </>
                  ) : (
                    <span className="text-sm font-normal text-gray-500">wycena indywidualna</span>
                  )}
                </span>
                <Status s={s} />
              </div>

              <div className="mt-3">
                {przyciskWariantu(v, true)}
              </div>
            </li>
          )
        })}
      </ul>

      {terminal && <div className="hidden xl:block">
        <table className="w-full table-fixed text-[13px]">
          <caption className="sr-only">Warianty Zebra {name.replace(/^.*Zebra /, '')} — konfiguracja, cena i dostępność</caption>
          <colgroup><col style={{ width: '22%' }} />{kolumnyCech.map(n => <col key={n} style={{ width: `${41 * (n === 'Obudowa' ? 1.3 : 1) / (kolumnyCech.length + (kolumnyCech.includes('Obudowa') ? 0.3 : 0))}%` }} />)}<col style={{ width: '11%' }} /><col style={{ width: '13%' }} /><col style={{ width: '13%' }} /></colgroup>
          <thead><tr className="border-b border-gray-200 bg-gray-100 text-left text-xs font-semibold text-gray-600">
            <th scope="col" className="whitespace-nowrap px-2.5 py-2.5">Part Number</th>
            {kolumnyCech.map(nazwa => <th key={nazwa} scope="col" className="px-2 py-2.5"><span className="inline-flex flex-wrap items-center gap-1">{nazwa}{OPISY_CECH[nazwa] && <Podpowiedz label={`Co oznacza: ${nazwa}?`} wyjasnienie={zawezWyjasnienie(OPISY_CECH[nazwa], wartosciCechy(nazwa))} />}</span></th>)}
            <th scope="col" className="px-2 py-2.5">Cena netto</th>
            <th scope="col" className="px-2 py-2.5"><span className="inline-flex flex-wrap items-center gap-1">Dostępność<Podpowiedz label="Co oznaczają stany dostępności?" wyjasnienie={WYJASNIENIE_DOSTEPNOSC} /></span></th>
            <th scope="col" className="px-2.5 py-2.5 text-center">Akcja</th>
          </tr></thead>
          <tbody>{doPokazania.map(v => {
            const s = stany[v.pn]
            const wyrozniony = v.pn === wybranyPn
            return <tr key={v.pn} {...(wyrozniony ? { [ZNACZNIK]: 'true' } : {})} onClick={() => onWybierz?.(v.pn)} className={`cursor-pointer border-b border-gray-100 last:border-0 hover:bg-gray-50 ${wyrozniony ? 'bg-blue-50/70' : ''}`}>
              <td className="px-2.5 py-3"><label className="flex cursor-pointer items-center gap-2 whitespace-nowrap">
                <input type="radio" name="wariant-terminal" checked={wyrozniony} onChange={() => onWybierz?.(v.pn)} onClick={e => e.stopPropagation()} aria-label={`Wybierz wersję ${v.pn}`} className="h-4 w-4 shrink-0 accent-blue-600" />
                <span className="font-mono text-xs font-semibold text-gray-900">{v.pn}</span>
              </label>{wyrozniony && <span className="ml-6 mt-1 inline-block rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-semibold text-white">wybrana wersja</span>}</td>
              {kolumnyCech.map(nazwa => <td key={nazwa} className="break-words px-2 py-3 text-gray-700">{v.cechy?.[nazwa] || <span className="text-gray-400">—</span>}</td>)}
              <td className="px-2 py-3 font-semibold text-gray-900">{!s ? 'Wycena indywidualna' : s.netto > 0 ? `${zl(s.netto)} zł` : 'Wycena indywidualna'}</td>
              <td className="px-2 py-3 text-gray-600"><Magazyn s={s} /></td>
              <td className="whitespace-nowrap px-2.5 py-3 text-center">{przyciskWariantu(v)}</td>
            </tr>
          })}</tbody>
        </table>
      </div>}

      {/* DESKTOP — tabela porównawcza drukarek */}
      {!terminal && <div className="hidden overflow-x-auto sm:block">
        <table className="w-full text-sm">
          {/* Stałe proporcje kolumn — bez nich przeglądarka oddaje cały luz
              najszerszej kolumnie i między Łącznością a ceną rośnie pusty pas,
              a Dostępność klei się do ceny */}
          <thead>
            <tr className="border-b border-gray-200 bg-gray-100">
              <th
                scope="col"
                style={{ width: szer('pn') }}
                className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600"
              >
                Part Number
              </th>
              {kolumnyCech.map((nazwa) => (
                <th
                  key={nazwa}
                  scope="col"
                  style={{ width: szer(`cecha:${nazwa}`) }}
                  className="px-2 py-2.5 text-left text-xs font-semibold text-gray-600"
                >
                  <span className="inline-flex items-center gap-1">
                    {nazwa}
                    {OPISY_CECH[nazwa] && (
                      <Podpowiedz
                          label={`Co oznacza: ${nazwa}?`}
                          wyjasnienie={zawezWyjasnienie(OPISY_CECH[nazwa], wartosciCechy(nazwa))}
                        />
                    )}
                  </span>
                </th>
              ))}
              <th
                scope="col"
                style={{ width: szer('cena') }}
                className="py-2.5 pl-6 pr-2 text-left text-xs font-semibold text-gray-600"
              >
                Cena netto
              </th>
              <th
                scope="col"
                style={{ width: szer('dostepnosc') }}
                className="py-2.5 pl-6 pr-2 text-left text-xs font-semibold text-gray-600"
              >
                <span className="inline-flex items-center gap-1">
                  Dostępność
                  <Podpowiedz
                    label="Co oznaczają stany dostępności?"
                    wyjasnienie={WYJASNIENIE_DOSTEPNOSC}
                  />
                </span>
              </th>
              <th
                scope="col"
                style={{ width: szer('akcja') }}
                className="px-3 py-2.5 text-center text-xs font-semibold text-gray-600"
              >
                Akcja
              </th>
            </tr>
          </thead>
          <tbody>
            {doPokazania.map((v) => {
              const s = stany[v.pn]
              const wyrozniony = v.pn === wybranyPn
              return (
                <tr
                  key={v.pn}
                  {...(wyrozniony ? { [ZNACZNIK]: 'true' } : {})}
                  onClick={() => onWybierz?.(v.pn)}
                  className={`cursor-pointer border-b border-gray-100 last:border-0 hover:bg-gray-50 ${
                    wyrozniony ? 'bg-blue-50/70' : ''
                  } ${s && s.total === 0 ? 'text-gray-500' : ''}`}
                >
                  <td className="px-3 py-3">
                    <span className="flex items-center whitespace-nowrap font-mono text-sm font-semibold text-gray-900">
                      <input
                        type="radio"
                        name="wariant-zd"
                        checked={wyrozniony}
                        onChange={() => onWybierz?.(v.pn)}
                        onClick={(e) => e.stopPropagation()}
                        aria-label={`Wybierz wersję ${v.pn}`}
                        className="mr-2.5 h-4 w-4 flex-shrink-0 cursor-pointer accent-blue-600"
                      />
                      {v.pn}
                    </span>
                    {/* Plakietka pod numerem, nie obok — w jednej linii rozpychała
                        pierwszą kolumnę do 319 px i cała tabela nie mieściła się
                        w kontenerze o szerokości 990 px */}
                    {wyrozniony ? (
                      <span className="ml-[26px] mt-1 inline-block rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                        wybrana wersja
                      </span>
                    ) : v.pn === najczesciejWybierany ? (
                      <span className="ml-[26px] mt-1 inline-block rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                        najczęściej wybierana
                      </span>
                    ) : null}
                  </td>
                  {kolumnyCech.map((nazwa) => (
                    <td key={nazwa} className="px-2 py-3 text-gray-700">
                      {v.cechy?.[nazwa] || <span className="text-gray-400">—</span>}
                    </td>
                  ))}
                  {/* Brak ceny ≠ cena zero: numer, którego nie zna żaden
                      dystrybutor, ma w cache price=null — „0,00 zł" wyglądało
                      jak darmowa drukarka */}
                  <td className="whitespace-nowrap py-3 pl-6 pr-2 font-semibold text-gray-900">
                    {!s ? (
                      <span className="text-gray-400">…</span>
                    ) : s.netto > 0 ? (
                      `${zl(s.netto)} zł`
                    ) : (
                      <span className="font-normal text-gray-500">wycena indywidualna</span>
                    )}
                  </td>
                  {/* Stan i status to była ta sama informacja w dwóch kolumnach */}
                  <td className="whitespace-nowrap py-3 pl-6 pr-2 text-gray-600">
                    <Magazyn s={s} />
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-center">
                    {przyciskWariantu(v)}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>}

    </section>
  )
}
