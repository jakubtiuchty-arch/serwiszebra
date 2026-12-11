import type { Metadata } from 'next'
import Link from 'next/link'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import ShopSidebar from '@/components/shop/ShopSidebar'
import KafelekProduktu from '@/components/shop/KafelekProduktu'
import ShopMarkdown from '@/components/shop/ShopMarkdown'
import PoradnikiKaruzela from '@/components/shop/PoradnikiKaruzela'
import { getPostBySlug } from '@/lib/blog'
import content from '@/lib/terminal-content.json'
import { terminalContent } from '@/lib/terminal-content'
import catalog from '@/lib/terminals.json'
import { terminalProducts } from '@/lib/terminal-shop'
import { pobierzStany, stanDlaPN, type StanSerwerowy } from '@/lib/stock-server'

const SITE = 'https://www.serwis-zebry.pl'
const URL = SITE + content.category.path
const OG_IMAGE = SITE + '/sklep_photo/urzadzenia/zebra-tc201-front.webp'

/**
 * ISR co 5 min zamiast `force-dynamic`: ogranicza TTFB i ryzyko timeoutów dla
 * crawlerów AI (ChatGPT Search, Perplexity) oraz użytkowników.
 */
export const revalidate = 300

export const metadata: Metadata = {
  title: { absolute: content.category.title },
  description: content.category.description,
  // Nadpisuje keywords od głowic z app/sklep/layout.tsx
  keywords: [
    'terminale mobilne zebra',
    'kolektor danych zebra',
    'terminal magazynowy zebra',
    'zebra tc201',
    'zebra tc22',
    'zebra tc27',
    'zebra tc501',
    'zebra tc701',
    'zebra tc53e',
    'zebra tc58e',
    'zebra mc3400',
    'zebra mc3450',

    'terminal mobilny android zebra',
    'skaner magazynowy zebra',
    'akcesoria do terminali zebra',
  ],
  alternates: { canonical: URL, languages: { pl: URL, 'x-default': URL } },
  openGraph: {
    title: content.category.title,
    description: content.category.description,
    url: URL,
    type: 'website',
    siteName: 'TAKMA — Autoryzowany Serwis Zebra',
    locale: 'pl_PL',
    images: [{ url: OG_IMAGE, alt: 'Terminale mobilne Zebra — Zebra TC201' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: content.category.title,
    description: content.category.description,
    images: [OG_IMAGE],
  },
}

type Variant = { pn: string; label: string; cechy: Record<string, string> }

/** Chipy kafelka wyliczane dynamicznie z wariantów modelu, żeby działały dla kolejnych modeli (TC/MC). */
function chipyTerminala(variants: Variant[]): string[] {
  const unique = (vals: string[]) => Array.from(new Set(vals.filter(Boolean)))
  const lacznoscRaw = unique(variants.map((v) => v.cechy['Łączność'] || ''))
  const hasWifi7 = lacznoscRaw.some((s) => /wi-fi\s*7/i.test(s))
  const has5G = lacznoscRaw.some((s) => /5g/i.test(s))
  const lacznosc =
    hasWifi7 && has5G ? 'Wi-Fi 7 / 5G' : lacznoscRaw.join(' · ')

  const skanery = unique(
    variants
      .map((v) => v.cechy['Skaner'] || '')
      .filter((s) => s && !/^brak$/i.test(s))
  )

  return [
    lacznosc,
    skanery.length ? skanery.join(' / ') : '',
  ].filter(Boolean)
}

const kluczPn = (s: string) => s.toUpperCase().replace(/^ZB/, '').replace(/-/g, '')
const WAZNOSC_STANY_MS = 24 * 60 * 60 * 1000

interface ProductRow {
  id: string
  name: string
  slug: string
  sku: string | null
  price: number | string | null
  price_brutto: number | string | null
  description: string | null
  meta_title: string | null
  meta_description: string | null
  image_urls: string[] | null
  attributes: unknown
}

interface StockRow {
  part_number: string
  price: number | string | null
  price_brutto: number | string | null
  stock_pl: number | null
  stock_eu: number | null
  in_delivery: number | null
  total_stock: number | null
  availability: string | null
  delivery_text: string | null
  last_sync: string
}

/**
 * Odczyt z Supabase przez natywny `fetch(..., { next: { revalidate: 300 } })`.
 * `createPureServiceClient()` wymusza `cache: 'no-store'`, co w Next 14 podczas
 * prerenderowania strony ISR rzuca `Dynamic server usage` i przerywa build.
 */
async function fetchCategoryDataISR() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  const stock = new Map<string, StanSerwerowy>()
  if (!supabaseUrl || !serviceKey) {
    return { products: [] as Array<(typeof catalog)[number] & Partial<ProductRow>>, stock }
  }

  const headers = { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` }
  const slugs = catalog.map((m) => m.slug).join(',')

  let rows: ProductRow[] = []
  try {
    const res = await fetch(
      `${supabaseUrl}/rest/v1/products?select=id,name,slug,sku,price,price_brutto,description,meta_title,meta_description,image_urls,attributes&slug=in.(${slugs})&is_active=eq.true`,
      { headers, next: { revalidate: 300 } }
    )
    if (res.ok) rows = await res.json()
  } catch (err) {
    console.error('[terminale-mobilne] Błąd odczytu products:', err)
  }

  const products = catalog.flatMap((model) => {
    const row = rows.find((r) => r.slug === model.slug)
    return row ? [{ ...model, ...row, images: model.images, variants: model.variants }] : []
  })

  const allPns = Array.from(
    new Set(
      products
        .flatMap((p) => p.variants.map((v) => v.pn))
        .flatMap((pn) => [pn, pn.replace(/^ZB/i, '')])
    )
  )

  if (allPns.length > 0) {
    // Dzielimy listę PN na porcje po 60, żeby nie przekroczyć limitu długości URL przy 118+ wariantach
    const chunks: string[][] = []
    for (let i = 0; i < allPns.length; i += 60) {
      chunks.push(allPns.slice(i, i + 60))
    }
    await Promise.all(
      chunks.map(async (chunk) => {
        try {
          const stockRes = await fetch(
            `${supabaseUrl}/rest/v1/stock_cache?select=part_number,price,price_brutto,stock_pl,stock_eu,in_delivery,total_stock,availability,delivery_text,last_sync&part_number=in.(${chunk.map(encodeURIComponent).join(',')})`,
            { headers, next: { revalidate: 300 } }
          )
          if (!stockRes.ok) return
          const stockRows: StockRow[] = await stockRes.json()
          for (const row of stockRows) {
            if (Date.now() - Date.parse(row.last_sync) > WAZNOSC_STANY_MS) continue
            stock.set(kluczPn(row.part_number), {
              netto: Number(row.price ?? 0),
              brutto: Number(row.price_brutto ?? 0),
              stockPL: row.stock_pl ?? 0,
              stockEU: row.stock_eu ?? 0,
              inDelivery: row.in_delivery ?? 0,
              totalStock: row.total_stock ?? 0,
              availability: row.availability || 'unavailable',
              deliveryText: row.delivery_text,
              lastSync: row.last_sync,
            })
          }
        } catch (err) {
          console.error('[terminale-mobilne] Błąd odczytu stock_cache:', err)
        }
      })
    )
  }

  return { products, stock }
}

const odmianaModeli = (n: number) =>
  n === 1 ? 'model' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'modele' : 'modeli'

const odmianaKonfiguracji = (n: number) =>
  n === 1 ? 'konfiguracja' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'konfiguracje' : 'konfiguracji'

const RESOURCES = [
  ['/sklep/terminale-mobilne/zebra-tc501', 'Zebra TC501 — konfiguracje AI i ceny', '15 wersji: AMOLED 6″, Wi-Fi 7 / 5G, wbudowany UHF RFID, SR500/SR560/AC670'],
  ['/sklep/terminale-mobilne/zebra-tc701', 'Zebra TC701 — konfiguracje ultra-rugged', '12 wersji: IP65/IP68, Wi-Fi 7 / 5G, UHF RFID, hot swap, SR560/AC670'],
  ['/sklep/terminale-mobilne/zebra-tc53e', 'Zebra TC53e — konfiguracje Wi-Fi 6E', '6 wersji: ekran 6″, SE4720 / SE55, warm swap, 88 akcesoriów'],
  ['/sklep/terminale-mobilne/zebra-tc58e', 'Zebra TC58e — konfiguracje 5G / LTE', '8 wersji: 5G, GNSS, Wi-Fi 6E, SE4720 / SE4770 / SE55, 91 akcesoriów'],
  ['/sklep/terminale-mobilne/zebra-mc3400', 'Zebra MC3400 — terminal z klawiaturą', '28 wersji: obudowa prosta lub Gun, 29/38/47 klawiszy, Wi-Fi 6E, SE4770/55/58'],
  ['/sklep/terminale-mobilne/zebra-mc3450', 'Zebra MC3450 — klawiatura i 5G / GNSS', '22 wersje: 5G do danych, obudowa prosta lub Gun, SE4770 / SE58, 7000 mAh'],

  ['/sklep/terminale-mobilne/zebra-tc27', 'Zebra TC27 — konfiguracje 5G i ceny', '7 wersji: 5G/LTE, GNSS, SE4710 / SE55, RFID-ready i BLE'],
  ['/sklep/terminale-mobilne/zebra-tc27#akcesoria', 'Akcesoria do Zebra TC27', '91 pozycji zgodnych z TC22: stacje, baterie, osłony i przewody'],
  ['/sklep/terminale-mobilne/zebra-tc22', 'Zebra TC22 — konfiguracje i ceny', '7 wersji: Wi-Fi 6/6E, SE4710 / SE55, RFID-ready i BLE'],
  ['/sklep/terminale-mobilne/zebra-tc22#akcesoria', 'Akcesoria do Zebra TC22', '91 pozycji: ładowanie, osłony, baterie, uchwyty i części'],
  ['/sklep/terminale-mobilne/zebra-tc201', 'Zebra TC201 — konfiguracje i ceny', 'Porównaj 13 wersji PN: Wi-Fi 7 / 5G, SR500 / AC670, hot swap'],
  ['/sklep/terminale-mobilne/zebra-tc201#akcesoria', 'Akcesoria do Zebra TC201', 'Stacje dokujące, baterie 3800/5200 mAh, uchwyty pistoletowe, etui'],
  ['/instrukcje/zebra-tc201', 'Instrukcja obsługi Zebra TC201', 'Dokumentacja użytkownika i pierwsza konfiguracja'],
  ['/serwis-terminali-zebra', 'Serwis terminali mobilnych Zebra', 'Naprawy ekranów, skanerów i baterii serii TC oraz MC (kurier 24h)'],
  ['/sklep/drukarki-etykiet/mobilne', 'Mobilne drukarki etykiet Zebra', 'Drukarki do zestawienia z terminalem przy regale (seria ZQ)'],
  ['/kontakt', 'Pomoc w doborze zestawu', 'Potwierdzenie PN, zgodności z WMS/ERP i wycena floty'],
] as const

export default async function TerminalCategory() {
  let products: Awaited<ReturnType<typeof fetchCategoryDataISR>>['products']
  let stock: Map<string, StanSerwerowy>

  if (process.env.TERMINAL_PREVIEW === '1') {
    const previewProducts = await terminalProducts()
    products = previewProducts
    stock = await pobierzStany(
      previewProducts.flatMap((product) => product.variants.map((variant) => variant.pn))
    )
  } else {
    const data = await fetchCategoryDataISR()
    products = data.products
    stock = data.stock
  }

  const poradniki = content.category.guides
    .map(getPostBySlug)
    .filter((post): post is NonNullable<typeof post> => !!post)

  const productSummaries = products.map((product) => {
    const offers = product.variants
      .map((variant) => stanDlaPN(stock, variant.pn))
      .filter((offer): offer is NonNullable<typeof offer> => !!offer && offer.netto > 0)
    const available = offers.filter((offer) => offer.stockPL + offer.stockEU > 0)
    const inDelivery = offers.some((offer) => offer.inDelivery > 0)
    const pool = available.length ? available : offers
    const sortedByNetto = [...pool].sort((a, b) => a.netto - b.netto)
    const cheapest = sortedByNetto[0]
    const mostExpensive = [...offers].sort((a, b) => b.brutto - a.brutto)[0]
    const lowBrutto = sortedByNetto[0]?.brutto || Number(product.price_brutto || 0)
    const highBrutto = mostExpensive?.brutto || lowBrutto
    const lowNetto = cheapest?.netto || Number(product.price || 0)

    return {
      product,
      cheapest,
      availableCount: available.length,
      inDelivery,
      lowNetto,
      lowBrutto,
      highBrutto,
    }
  })

  const totalVariants = products.reduce((sum, product) => sum + product.variants.length, 0)

  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': URL,
        name: content.category.h1,
        description: content.category.description,
        url: URL,
        inLanguage: 'pl',
        dateModified: content.category.verified,
        isPartOf: {
          '@type': 'WebSite',
          name: 'TAKMA — Autoryzowany Serwis Zebra',
          url: SITE,
        },
        publisher: {
          '@type': 'Organization',
          name: 'TAKMA',
          url: SITE,
        },
        about: {
          '@type': 'Thing',
          name: 'Terminale mobilne Zebra',
        },
        mainEntity: { '@id': URL + '#modele' },
      },
      {
        '@type': 'ItemList',
        '@id': URL + '#modele',
        name: content.category.h1,
        numberOfItems: products.length,
        itemListElement: productSummaries.map((entry, index) => {
          const itemUrl = URL + '/' + entry.product.slug
          const availability =
            entry.availableCount > 0
              ? 'https://schema.org/InStock'
              : entry.inDelivery
                ? 'https://schema.org/BackOrder'
                : 'https://schema.org/OutOfStock'
          const seller = {
            '@type': 'Organization',
            name: 'TAKMA — Autoryzowany Serwis Zebra',
            url: SITE,
          }
          const offers =
            entry.lowBrutto > 0
              ? entry.product.variants.length > 1
                ? {
                    '@type': 'AggregateOffer',
                    url: itemUrl,
                    priceCurrency: 'PLN',
                    lowPrice: entry.lowBrutto.toFixed(2),
                    highPrice: entry.highBrutto.toFixed(2),
                    offerCount: entry.product.variants.length,
                    availability,
                    itemCondition: 'https://schema.org/NewCondition',
                    seller,
                  }
                : {
                    '@type': 'Offer',
                    url: itemUrl,
                    priceCurrency: 'PLN',
                    price: entry.lowBrutto.toFixed(2),
                    priceSpecification: {
                      '@type': 'UnitPriceSpecification',
                      price: entry.lowNetto.toFixed(2),
                      priceCurrency: 'PLN',
                      valueAddedTaxIncluded: false,
                    },
                    availability,
                    itemCondition: 'https://schema.org/NewCondition',
                    seller,
                  }
              : undefined

          return {
            '@type': 'ListItem',
            position: index + 1,
            name: entry.product.name,
            url: itemUrl,
            ...(offers
              ? {
                  item: {
                    '@type': 'Product',
                    name: entry.product.name,
                    url: itemUrl,
                    image: entry.product.images[0] ? SITE + entry.product.images[0] : undefined,
                    description: terminalContent(entry.product.slug).short_description || entry.product.description || content.product.short_description,
                    brand: { '@type': 'Brand', name: 'Zebra' },
                    category: 'Terminale mobilne Zebra',
                    offers,
                  },
                }
              : {}),
          }
        }),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Sklep', item: SITE + '/sklep' },
          { '@type': 'ListItem', position: 2, name: content.category.h1, item: URL },
        ],
      },
      {
        '@type': 'FAQPage',
        '@id': URL + '#faq',
        mainEntity: content.category.faq.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: { '@type': 'Answer', text: item.answer },
        })),
      },
    ],
  }

  return (
    <>
      <Header currentPage="other" />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }}
      />
      <main id="main-content" className="min-h-screen bg-gray-50">
        <section className="bg-gradient-to-br from-gray-800 via-gray-900 to-gray-900 text-white">
          <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
            <nav aria-label="Okruszki" className="mb-4 text-xs text-gray-400">
              <Link href="/sklep" className="hover:text-white">
                Sklep
              </Link>
              <span className="mx-1.5">/</span>
              <span className="text-gray-300">{content.category.h1}</span>
            </nav>
            <h1 className="text-2xl font-bold sm:text-3xl">{content.category.h1}</h1>
            <p className="mt-3 max-w-3xl text-base leading-relaxed text-gray-300">
              {content.category.subtitle}
            </p>
          </div>
          <div className="h-1 bg-[#A8F000]" />
        </section>

        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
            <div className="hidden lg:block lg:w-64 lg:shrink-0">
              <ShopSidebar currentProductType="terminal" />
            </div>
            <div className="min-w-0 flex-1">
              <details className="mb-5 rounded-xl border border-gray-200 bg-white lg:hidden">
                <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-gray-900">
                  Kategorie sklepu
                </summary>
                <div className="border-t border-gray-100 p-3">
                  <ShopSidebar currentProductType="terminal" />
                </div>
              </details>

              <section
                aria-label="Wprowadzenie do kategorii"
                className="mb-6 rounded-xl border border-gray-200 bg-white p-5 sm:p-6"
              >
                <ShopMarkdown text={content.category.intro} />
              </section>

              <p className="mb-4 text-xs text-gray-500">
                {products.length} {odmianaModeli(products.length)} · {totalVariants}{' '}
                {odmianaKonfiguracji(totalVariants)}
              </p>

              <section
                id="modele"
                aria-label="Modele terminali mobilnych Zebra"
                className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
              >
                {productSummaries.map(({ product, cheapest, lowNetto, lowBrutto }) => (
                  <KafelekProduktu
                    key={product.slug}
                    p={{
                      slug: product.slug,
                      nazwa: 'Zebra ' + product.model,
                      zdjecie: product.images[0],
                      cechy: chipyTerminala(product.variants),
                      netto: lowNetto,
                      brutto: lowBrutto,
                      liczbaWersji: product.variants.length,
                      dostepny: !!cheapest && cheapest.stockPL + cheapest.stockEU > 0,
                      magazynPL: !!cheapest && cheapest.stockPL > 0,
                      href: content.category.path + '/' + product.slug,
                      priorytet: true,
                    }}
                  />
                ))}
              </section>

              <section
                aria-labelledby="fakty-heading"
                className="mb-6 rounded-xl border border-gray-200 bg-white p-5 sm:p-6"
              >
                <h2 id="fakty-heading" className="text-lg font-semibold text-gray-900">
                  Terminale mobilne Zebra — najważniejsze fakty w skrócie
                </h2>
                <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-gray-700">
                  {content.category.facts.map((fact) => (
                    <li key={fact}>{fact}</li>
                  ))}
                </ul>
              </section>

              <section
                aria-label="Poradnik doboru terminala mobilnego"
                className="mb-6 rounded-xl border border-gray-200 bg-white p-5 sm:p-6"
              >
                <ShopMarkdown text={content.category.body} />
              </section>

              <section
                aria-labelledby="zasoby-heading"
                className="mb-6 rounded-xl border border-gray-200 bg-white p-5 sm:p-6"
              >
                <h2 id="zasoby-heading" className="text-lg font-semibold text-gray-900">
                  Zakup, akcesoria i serwis terminali Zebra
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-gray-700">
                  TAKMA dobiera konfiguracje numerów katalogowych, dostarcza oryginalne akcesoria i
                  prowadzi autoryzowany serwis urządzeń Zebra Technologies.
                </p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {RESOURCES.map(([href, title, description]) => (
                    <Link
                      key={href}
                      href={href}
                      className="group flex min-h-20 items-center justify-between gap-3 rounded-lg border border-gray-200 px-4 py-3 transition hover:border-gray-400 hover:bg-gray-50"
                    >
                      <span>
                        <span className="block text-sm font-semibold text-gray-900">{title}</span>
                        <span className="mt-1 block text-xs text-gray-600">{description}</span>
                      </span>
                      <span aria-hidden="true" className="text-gray-400 group-hover:text-gray-900">
                        →
                      </span>
                    </Link>
                  ))}
                </div>
              </section>

              <section
                id="pytania"
                aria-labelledby="pytania-heading"
                className="mb-6 rounded-xl border border-gray-200 bg-white p-5 sm:p-6"
              >
                <h2 id="pytania-heading" className="text-lg font-semibold text-gray-900">
                  Najczęstsze pytania o terminale mobilne Zebra
                </h2>
                <div className="mt-4 divide-y divide-gray-100">
                  {content.category.faq.map((item) => (
                    <div key={item.question} className="py-4 first:pt-0 last:pb-0">
                      <h3 className="text-sm font-semibold text-gray-900">{item.question}</h3>
                      <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-gray-700">
                        {item.answer}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              {poradniki.length > 0 && (
                <section
                  aria-labelledby="poradniki-heading"
                  className="mb-6 rounded-xl border border-gray-200 bg-white p-5 sm:p-6"
                >
                  <h2 id="poradniki-heading" className="text-lg font-semibold text-gray-900">
                    Poradniki o terminalach mobilnych Zebra
                  </h2>
                  <PoradnikiKaruzela
                    wpisy={poradniki.map((post) => ({
                      slug: post.slug,
                      tytul: post.title,
                      obraz: post.coverImage,
                      alt: post.coverImageAlt || post.title,
                      minuty: post.readingTime,
                    }))}
                  />
                </section>
              )}

              <p className="text-xs leading-relaxed text-gray-500">
                Dane kategorii i konfiguracji zweryfikowano {content.category.verified_label} na
                podstawie dokumentacji Zebra Technologies. Ceny i stany magazynowe pobierane są na
                żywo z magazynów dystrybucyjnych.
              </p>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  )
}
