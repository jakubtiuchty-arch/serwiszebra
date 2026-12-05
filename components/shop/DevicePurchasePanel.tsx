'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { Loader2, ShoppingCart, Phone } from 'lucide-react'
import { terminDostawy } from '@/lib/delivery-date'
import { trackPhoneClick } from '@/lib/analytics'
import DeviceEnquiryModal from './DeviceEnquiryModal'
import BanerSerwisu, { type RodzajSerwisu } from './BanerSerwisu'

const TELEFON = '+48601619898'

export interface DeviceVariant {
  pn: string
  label: string
  /** Rozdzielczość jako LICZBA — poza tabelą steruje doborem części
   *  eksploatacyjnych (głowica 300 dpi nie pasuje do drukarki 203 dpi) */
  dpi?: number
  /**
   * Cechy odróżniające ten numer katalogowy od pozostałych — dowolne pary
   * nazwa→wartość, np. `{ Rozdzielczość: '203 dpi', Łączność: 'USB',
   * Kolor: 'Biała obudowa' }`.
   *
   * Mapa, nie sztywne pola, bo każda rodzina sprzętu różnicuje się czym
   * innym: drukarki biurkowe rozdzielczością i łącznością, ZD230d dodatkowo
   * odklejakiem i kolorem, a terminale pamięcią, skanerem, systemem czy
   * klawiaturą. Tabela sama robi z tego kolumny i pokazuje wyłącznie te
   * cechy, które realnie różnicują warianty.
   */
  cechy?: Record<string, string>
  /**
   * Własne zdjęcie wersji, gdy pudełko różni się od samej drukarki — zestaw startowy
   * drukarki kart z taśmą i kartami. Musi być też w galerii karty (`image_urls`):
   * panel przełącza się na nie po wyborze wersji, a feed Merchant, schemat i koszyk
   * pokazują je przy tej wersji zamiast zdjęcia samej drukarki.
   */
  zdjecie?: string
}

/** Cena i stan jednego numeru katalogowego, policzone serwerowo */
export interface StanWariantu {
  netto: number
  brutto: number
  stockPL: number
  stockEU: number
  /** Sztuki w drodze do dystrybutora — towar zamówiony, jeszcze nie na półce */
  wDostawie?: number
  /** Suma stanów; UWAGA: obejmuje także `wDostawie`, więc sama nie mówi,
   *  czy paczka wyjedzie dziś. Do decyzji „wysyłamy czy nie" służą stockPL/stockEU. */
  total: number
  deliveryText?: string | null
}

interface DevicePurchasePanelProps {
  productId: string
  name: string
  slug: string
  images: string[]
  /** Cena z bazy — używana tylko dopóki nie wróci cena live */
  fallbackNetto: number
  fallbackBrutto: number
  variants: DeviceVariant[]
  /** Wspólny snapshot cen i stanów — pobiera go raz DeviceBuyBlock,
   *  ten sam trafia do tabeli wariantów, więc liczby nigdy się nie rozjadą */
  stany?: Record<string, StanWariantu>
  /** Czy wspólny fetch już wrócił */
  zaladowane?: boolean
  /** Aktualnie wybrany numer katalogowy */
  wybranyPn?: string
  /** Baner autoryzowanego serwisu zamiast dopisku pod ikonami — tylko drukarki
   *  (kart i etykiet); karta bez tego pola, np. terminala, dostaje sam dopisek */
  serwis?: RodzajSerwisu
  /** Model do zdania o naprawach w banerze, np. „ZC300” */
  model?: string | null
  gwarancja?: { okres: string; opis: string; wsparcie: string }
  pokazPn?: boolean
}

const zl = (v: number) =>
  v.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/**
 * Górna część karty urządzenia — zdjęcie i panel zakupu, w układzie i stylistyce
 * kart części (`/sklep/[...slug]`): zdjęcie w białej ramce po lewej, po prawej
 * nazwa, PN, cena netto z brutto pod spodem, stan magazynowy z kropką i limonkowy
 * przycisk „Do koszyka" ze stepperem ilości.
 *
 * Urządzenie ma kilka numerów katalogowych o różnych cenach, więc panel pokazuje
 * cenę najtańszej wersji i kieruje do tabeli wariantów, gdzie wszystkie stoją
 * obok siebie. Wcześniej był tu przełącznik wersji — ukrywał różnice cen,
 * bo widać było tylko jedną naraz.
 */
export default function DevicePurchasePanel({
  productId,
  name,
  slug,
  images,
  fallbackNetto,
  fallbackBrutto,
  variants,
  stany = {},
  zaladowane = false,
  wybranyPn,
  serwis,
  model,
  gwarancja,
  pokazPn = true,
}: DevicePurchasePanelProps) {
  const czyTC201 = model === 'TC201'
  // Wejście z adresu wariantu (`?pn=`) ma od razu pokazywać JEGO cenę i stan,
  // a nie najtańszą wersję, której klient wcale nie wybierał
  const wybrany = wybranyPn && variants.some((v) => v.pn === wybranyPn) ? wybranyPn : null

  /**
   * Bez wyboru wersji panel pokazuje NAJTAŃSZĄ DOSTĘPNĄ, nie najtańszą w ogóle.
   * Powód z ZQ511: najtańszy numer to korpus bez akumulatora, którego
   * dystrybutor nie ma na stanie — panel meldował więc „Niedostępny" przy
   * modelu, którego cztery inne wersje leżą w magazynie. Kolejność szukania:
   * półka, potem towar w drodze, na końcu pierwszy z brzegu.
   */
  const ceny = (pn: string) => stany[pn]?.netto || 0
  const naStanie = (pn: string) => {
    const s = stany[pn]
    return !!s && (s.stockPL > 0 || s.stockEU > 0)
  }
  const najtanszySpelniajacy = (warunek: (pn: string) => boolean) =>
    variants
      .map((v) => v.pn)
      .filter(warunek)
      .sort((a, b) => (ceny(a) || Infinity) - (ceny(b) || Infinity))[0]

  const pn =
    wybrany ||
    najtanszySpelniajacy(naStanie) ||
    najtanszySpelniajacy((p) => (stany[p]?.wDostawie ?? 0) > 0) ||
    variants[0]?.pn ||
    ''
  const wariant = variants.find((v) => v.pn === pn)
  /** Czy pokazana cena to naprawdę cena najtańszej wersji modelu */
  const najtanszaWogole = variants
    .map((v) => v.pn)
    .sort((a, b) => (ceny(a) || Infinity) - (ceny(b) || Infinity))[0]

  /** Indeks zdjęcia wybranej wersji w galerii; -1, gdy wersja nie ma własnego */
  const zdjecieWersji = (p: string | null) => {
    const z = p ? variants.find((v) => v.pn === p)?.zdjecie : undefined
    return z ? images.indexOf(z) : -1
  }
  // Wejście z `?pn=` zestawu otwiera galerię od razu na zdjęciu zestawu
  const [foto, setFoto] = useState(() => Math.max(zdjecieWersji(wybrany), 0))
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  // Wybór wersji z własnym zdjęciem (zestaw startowy) pokazuje jej pudełko; powrót do
  // samej drukarki zdejmuje zdjęcie zestawu, ale nie rusza zdjęcia wybranego ręcznie
  useEffect(() => {
    const i = zdjecieWersji(wybrany)
    if (i >= 0) setFoto(i)
    else setFoto((f) => (variants.some((v) => v.zdjecie && v.zdjecie === images[f]) ? 0 : f))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wybrany])

  const s = stany[pn]
  const stockPL = s?.stockPL ?? 0
  const stockEU = s?.stockEU ?? 0
  const wDostawie = s?.wDostawie ?? 0
  const maDane = !!s
  const loading = !maDane && !zaladowane

  const termin = maDane ? terminDostawy(stockPL, stockEU) : null
  const netto = s?.netto && s.netto > 0 ? s.netto : fallbackNetto
  const brutto = s?.brutto && s.brutto > 0 ? s.brutto : fallbackBrutto

  return (
    <div className="flex flex-col md:flex-row gap-4 sm:gap-6 mb-4 sm:mb-6 md:items-start">
      {/* Zdjęcie */}
      <figure className="bg-white rounded-xl border border-gray-200 overflow-hidden md:w-80 lg:w-96 flex-shrink-0 m-0">
        <div className="relative aspect-square bg-white">
          {images[foto] && (
            <Image
              src={images[foto]}
              alt={`${name} ${pn}`}
              fill
              className="object-contain p-3 sm:p-4"
              priority
              sizes="(max-width: 768px) 100vw, 320px"
            />
          )}
        </div>
        {images.length > 1 && (
          <div className="flex gap-2 border-t border-gray-100 p-2">
            {images.map((src, i) => (
              <button
                key={src}
                type="button"
                onClick={() => setFoto(i)}
                aria-label={`Zdjęcie ${i + 1}`}
                className={`relative h-14 w-14 overflow-hidden rounded-lg border bg-white transition ${
                  i === foto ? 'border-gray-900' : 'border-gray-200 hover:border-gray-400'
                }`}
              >
                <Image src={src} alt="" fill sizes="56px" className="object-contain p-1" />
              </button>
            ))}
          </div>
        )}
      </figure>

      {/* Szczegóły i zakup */}
      <div className="flex-1">
        <div className="rounded-xl border border-gray-200 bg-white p-4 sm:p-6">
        <h1 className={`text-lg sm:text-xl font-semibold text-gray-900 ${pokazPn || wybrany ? 'mb-1 sm:mb-1.5' : 'mb-4'}`}>{name}</h1>
        {pokazPn ? <p className="text-xs text-gray-500 mb-4">
          PN: <span className="font-mono font-medium text-gray-600">{pn}</span>
          {wybrany && wariant?.label ? ` — wersja ${wariant.label}` : ''}
        </p> : wybrany && wariant?.label ? <p className="text-xs text-gray-500 mb-4">PN: <span className="font-mono font-medium text-gray-600">{pn}</span> — {wariant.label}</p> : null}

        {/* Cena */}
        <div className="mb-1">
          {loading ? (
            <div className="flex items-center gap-2 py-1 text-sm text-gray-500">
              <Loader2 className="h-4 w-4 animate-spin" />
              Sprawdzam cenę…
            </div>
          ) : (
            <>
              <div className="flex items-baseline gap-2">
                {!wybrany && <span className="text-sm text-gray-500">od</span>}
                <span className={`font-bold text-gray-900 ${czyTC201 ? 'text-[1.8rem] leading-10 sm:text-[2.4rem] sm:leading-none' : 'text-2xl sm:text-3xl'}`}>{zl(netto)} zł</span>
                <span className="text-sm text-gray-500">netto</span>
              </div>
              {/* pl-[3px] — wyrównanie optyczne: cyfry w text-3xl mają większe
                  światło z lewej niż w text-sm, bez korekty brutto wystaje.
                  Niewidzialny „od" trzyma brutto równo pod KWOTĄ netto, nie pod
                  przedrostkiem — dokładnie taka sama szerokość i odstęp jak wyżej */}
              <p className="flex items-baseline gap-2 pl-[3px] text-sm text-gray-500">
                {!wybrany && (
                  <span aria-hidden className="invisible">
                    od
                  </span>
                )}
                <span>
                  {zl(brutto)} zł brutto
                  {!wybrany &&
                    (pn === najtanszaWogole
                      ? ' — cena najtańszej wersji'
                      : ' — cena najtańszej dostępnej wersji')}
                </span>
              </p>
            </>
          )}
        </div>

        {/* Dostępność — ta sama konwencja co na kartach części */}
        <div className="my-3 space-y-1.5">
          {!maDane ? null : stockPL > 0 ? (
            <div className="flex items-center gap-2 text-sm">
              <div className="h-2 w-2 flex-shrink-0 rounded-full bg-green-500" />
              <span className="text-gray-600">
                Magazyn PL: <strong className="text-gray-900">{stockPL} szt.</strong>
                <span className="ml-1 text-gray-500">— wysyłka 24h</span>
              </span>
            </div>
          ) : stockEU > 0 ? (
            <div className="flex items-center gap-2 text-sm">
              <div className="h-2 w-2 flex-shrink-0 rounded-full bg-yellow-500" />
              <span className="text-gray-600">
                Magazyn EU: <strong className="text-gray-900">{stockEU} szt.</strong>
                <span className="ml-1 text-gray-500">— wysyłka 2-3 dni</span>
              </span>
            </div>
          ) : wDostawie > 0 ? (
            /* Magazyn pusty, ale towar jedzie do dystrybutora — klient czeka
               tygodnie, nie miesiące, i ma prawo to wiedzieć przed pytaniem
               o termin. Sztuki z pola `in_delivery` danych dystrybutora. */
            <div className="flex items-center gap-2 text-sm">
              <div className="h-2 w-2 flex-shrink-0 rounded-full bg-blue-400" />
              <span className="text-gray-600">
                W dostawie: <strong className="text-gray-900">{wDostawie} szt.</strong>
                <span className="ml-1 text-gray-500">— napisz, potwierdzimy termin</span>
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <div className="h-2 w-2 flex-shrink-0 rounded-full bg-gray-300" />
              Niedostępny — napisz, sprawdzimy termin
            </div>
          )}
        </div>

        {/* Termin dostawy jako DATA, nie „czas wysyłki" — 41% sklepów podaje
            szybkość zamiast daty, a klient i tak musi ją sobie przeliczyć */}
        {mounted && maDane && termin && (
          <p className="mb-3 flex items-start gap-2 text-sm text-gray-700">
            <Image
              src="/icons/line/dostawa.png"
              alt=""
              width={20}
              height={20}
              className="mt-0.5 h-5 w-5 flex-shrink-0"
            />
            <span>
              Zamawiasz dziś — u Ciebie do <strong className="text-gray-900">{termin}</strong>
            </span>
          </p>
        )}

        {/* Dwie główne ścieżki decyzji razem: primary (60%) + secondary kontrastowe grafitowe (40%).
            Na mobile jedno pod drugim; telefon tylko na mobile jako trzecia szybka droga. */}
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-5">
          <a
            href="#warianty"
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-[#A8F000] px-4 text-sm font-semibold text-gray-950 transition hover:bg-[#96D800] sm:col-span-3"
          >
            <ShoppingCart className="h-4 w-4" />
            <span>{wybrany ? 'Przejdź do zakupu' : 'Wybierz wersję'}</span>
          </a>

          <div className="sm:col-span-2">
            <DeviceEnquiryModal
              productName={name}
              variantPn={pn}
              priceNetto={netto}
              variant="dark"
            />
          </div>

          <a
            href={`tel:${TELEFON}`}
            onClick={() => trackPhoneClick('karta_urzadzenia')}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-900 transition hover:bg-gray-50 sm:hidden"
          >
            <Phone className="h-4 w-4 text-gray-500" />
            Zadzwoń: 601 619 898
          </a>
        </div>
        </div>

        {/* Osobna sekcja logistyki, gwarancji i pochodzenia sprzętu — oddzielona od karty CTA,
            dzięki czemu oba bloki optycznie wyrównują się z wysokością zdjęcia produktu po lewej. */}
        <div className="mt-3 overflow-hidden rounded-xl border border-gray-200 bg-white">
          <ul className="grid grid-cols-3 divide-x divide-gray-100">
            <li className="flex flex-col items-center gap-1.5 px-2.5 py-3.5 text-center sm:flex-row sm:items-center sm:gap-3 sm:px-4 sm:py-4 sm:text-left">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gray-50">
                <Image
                  src="/icons/line/dostawa.png"
                  alt=""
                  width={24}
                  height={24}
                  className="h-6 w-6"
                />
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-semibold leading-tight text-gray-900">Dostawa 25 zł</span>
                <span className="mt-0.5 block text-[11px] leading-tight text-gray-500">kurierem</span>
              </span>
            </li>
            <li className="flex flex-col items-center gap-1.5 px-2.5 py-3.5 text-center sm:flex-row sm:items-center sm:gap-3 sm:px-4 sm:py-4 sm:text-left">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gray-50">
                <Image
                  src="/icons/line/zwrot.png"
                  alt=""
                  width={24}
                  height={24}
                  className="h-6 w-6"
                />
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-semibold leading-tight text-gray-900">Zwrot 14 dni</span>
                <a
                  href="/regulamin#odstapienie"
                  className="mt-0.5 block text-[11px] leading-tight text-gray-500 underline hover:text-gray-700"
                >
                  zasady zwrotu
                </a>
              </span>
            </li>
            <li className="flex flex-col items-center gap-1.5 px-2.5 py-3.5 text-center sm:flex-row sm:items-center sm:gap-3 sm:px-4 sm:py-4 sm:text-left">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gray-50">
                <Image
                  src="/icons/line/gwarancja.png"
                  alt=""
                  width={24}
                  height={24}
                  className="h-6 w-6"
                />
              </span>
              <span className="min-w-0">
                {/* Drukarki kart Zebra (PN serii ZC: ZC100, ZC300, ZC350) mają 3 lata gwarancji producenta
                    na drukarkę i głowicę; drukarki etykiet 24 miesiące */}
                <span className="block text-xs font-semibold leading-tight text-gray-900">
                  Gwarancja {gwarancja?.okres || (variants.length > 0 && variants.every(v => /^ZC\d{2}-/.test(v.pn)) ? '3 lata' : '24 mies.')}
                </span>
                <span className="mt-0.5 block text-[11px] leading-tight text-gray-500">
                  {gwarancja?.opis || 'naprawy w naszym serwisie'}
                </span>
              </span>
            </li>
          </ul>

          {/* Uzasadnienie ceny — oficjalna dystrybucja Zebry w osobnym stonowanym pasku lub baner serwisu */}
          {serwis ? (
            <div className="border-t border-gray-100 p-3">
              <BanerSerwisu rodzaj={serwis} model={model} className="mt-0" />
            </div>
          ) : (
            <p className="flex items-center justify-center gap-2 border-t border-gray-100 bg-gray-50/80 px-4 py-2.5 text-center text-xs text-gray-600">
              <Image
                src="/icons/line/zebra-head.png"
                alt=""
                width={20}
                height={21}
                className="h-5 w-auto shrink-0 mix-blend-multiply opacity-85"
              />
              <span>
                {gwarancja?.wsparcie || 'Sprzęt pochodzi z oficjalnej dystrybucji Zebry. Gwarancję i późniejsze naprawy prowadzimy w naszym serwisie, na oryginalnych częściach.'}
              </span>
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
