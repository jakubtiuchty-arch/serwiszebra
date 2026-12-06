import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import ShopSubheader from '@/components/shop/ShopSubheader'
import DeviceBuyBlock from '@/components/shop/DeviceBuyBlock'
import TerminalSections, {
  TerminalDocumentation,
  TerminalFaq,
} from '@/components/shop/TerminalSections'
import TerminalAccessories from '@/components/shop/TerminalAccessories'
import PoradnikiKaruzela from '@/components/shop/PoradnikiKaruzela'
import { getPostBySlug } from '@/lib/blog'
import { terminalAccessories } from '@/lib/terminal-accessory-shop'
import accessoryCatalog from '@/lib/terminal-accessories.json'
import content from '@/lib/terminal-content.json'
import { terminalContent } from '@/lib/terminal-content'
import accessoryModels from '@/lib/terminal-accessory-models.json'
import catalog from '@/lib/terminals.json'
import { getTerminal } from '@/lib/terminal-shop'
import { pobierzStany, stanDlaPN, type StanSerwerowy } from '@/lib/stock-server'

const SITE = 'https://www.serwis-zebry.pl'

/**
 * ISR co 5 min zamiast `force-dynamic`: ogranicza TTFB i ryzyko timeoutów dla
 * crawlerów AI (ChatGPT Search, Perplexity, Googlebot). Odczyt z Supabase idzie
 * przez natywny `fetch(..., { next: { revalidate: 300 } })`, bez `no-store`.
 */
export const revalidate = 300

const kluczPn = (s: string) => s.toUpperCase().replace(/^ZB/, '').replace(/-/g, '')
const WAZNOSC_STANY_MS = 24 * 60 * 60 * 1000
const zl = (v: number) =>
  v.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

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

interface AccessoryRow {
  id: string
  sku: string
  slug: string
  price: number | string | null
  price_brutto: number | string | null
  stock: number | null
  is_active: boolean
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

async function fetchStockISR(pns: string[]): Promise<Map<string, StanSerwerowy>> {
  const result = new Map<string, StanSerwerowy>()
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!supabaseUrl || !serviceKey || pns.length === 0) return result

  const headers = { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` }
  const uniquePns = Array.from(new Set(pns.flatMap((pn) => [pn, pn.replace(/^ZB/i, '')])))

  // Dzielimy większe listy PN na porcje po 60, żeby nie przekroczyć limitu długości URL
  const chunks: string[][] = []
  for (let i = 0; i < uniquePns.length; i += 60) {
    chunks.push(uniquePns.slice(i, i + 60))
  }

  await Promise.all(
    chunks.map(async (chunk) => {
      try {
        const res = await fetch(
          `${supabaseUrl}/rest/v1/stock_cache?select=part_number,price,price_brutto,stock_pl,stock_eu,in_delivery,total_stock,availability,delivery_text,last_sync&part_number=in.(${chunk.map(encodeURIComponent).join(',')})`,
          { headers, next: { revalidate: 300 } }
        )
        if (!res.ok) return
        const rows: StockRow[] = await res.json()
        for (const row of rows) {
          if (Date.now() - Date.parse(row.last_sync) > WAZNOSC_STANY_MS) continue
          result.set(kluczPn(row.part_number), {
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
        console.error('[terminal-page] Błąd odczytu stock_cache:', err)
      }
    })
  )

  return result
}

async function fetchTerminalISR(slug: string) {
  const model = catalog.find((item) => item.slug === slug)
  if (!model) return null
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!supabaseUrl || !serviceKey) return null

  try {
    const res = await fetch(
      `${supabaseUrl}/rest/v1/products?select=id,name,slug,sku,price,price_brutto,description,meta_title,meta_description,image_urls,attributes&slug=eq.${encodeURIComponent(slug)}&is_active=eq.true`,
      {
        headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
        next: { revalidate: 300 },
      }
    )
    if (!res.ok) return null
    const rows: ProductRow[] = await res.json()
    const row = rows[0]
    if (!row) return null
    return { ...model, ...row, images: model.images, variants: model.variants }
  } catch (err) {
    console.error('[terminal-page] Błąd odczytu produktu:', err)
    return null
  }
}

async function fetchAccessoriesISR(model: string) {
  const modelSkus = (accessoryModels as Record<string, string[]>)[model] || []
  const modelCatalog = modelSkus.flatMap(sku => accessoryCatalog.find(item => item.sku === sku) || [])
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!supabaseUrl || !serviceKey) return []

  const headers = { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` }
  const skus = modelCatalog.map((item) => item.sku)

  const chunks: string[][] = []
  for (let i = 0; i < skus.length; i += 50) {
    chunks.push(skus.slice(i, i + 50))
  }

  const [rowChunks, stock] = await Promise.all([
    Promise.all(
      chunks.map(async (chunk) => {
        try {
          const res = await fetch(
            `${supabaseUrl}/rest/v1/products?select=id,sku,slug,price,price_brutto,stock,is_active&sku=in.(${chunk.map(encodeURIComponent).join(',')})&is_active=eq.true`,
            { headers, next: { revalidate: 300 } }
          )
          if (!res.ok) return [] as AccessoryRow[]
          return (await res.json()) as AccessoryRow[]
        } catch {
          return [] as AccessoryRow[]
        }
      })
    ),
    fetchStockISR(skus),
  ])

  const rows = rowChunks.flat()
  return modelCatalog.flatMap((item) => {
    const row = rows.find((p) => p.sku === item.sku)
    if (!row) return []
    const current = stanDlaPN(stock, item.sku)
    return [
      {
        ...item,
        id: row.id,
        netto: current?.netto || 0,
        brutto: current?.brutto || 0,
        stockPL: current?.stockPL || 0,
        stockEU: current?.stockEU || 0,
        inDelivery: current?.inDelivery || 0,
      },
    ]
  })
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const productContent = terminalContent(slug)
  const product =
    process.env.TERMINAL_PREVIEW === '1'
      ? await getTerminal(slug)
      : await fetchTerminalISR(slug)
  if (!product) notFound()

  const url = SITE + content.category.path + '/' + product.slug
  const image = SITE + product.images[0]
  const title = productContent.title || product.meta_title
  const description = productContent.description || product.meta_description

  return {
    title: { absolute: title },
    description,
    keywords: [
      `zebra ${product.model.toLowerCase()}`,
      `terminal mobilny zebra ${product.model.toLowerCase()}`,
      `zebra ${product.model.toLowerCase()} cena`,
      `zebra ${product.model.toLowerCase()} specyfikacja`,
      'terminal mobilny zebra',
      'kolektor danych zebra',
      'terminal android zebra',
      ...Array.from(
        new Set(
          product.variants
            .map((variant) => variant.cechy.Skaner?.toLowerCase())
            .filter((skaner): skaner is string => !!skaner && skaner !== 'brak')
            .map((skaner) => 'skaner ' + skaner)
        )
      ),
    ],
    alternates: { canonical: url, languages: { pl: url, 'x-default': url } },
    openGraph: {
      title,
      description,
      url,
      type: 'website',
      siteName: 'TAKMA — Autoryzowany Serwis Zebra',
      locale: 'pl_PL',
      images: [{ url: image, width: 900, height: 900, alt: product.name }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [image],
    },
  }
}

export default async function TerminalPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ pn?: string }>
}) {
  const { slug } = await params
  const productContent = terminalContent(slug)
  const isPreview = process.env.TERMINAL_PREVIEW === '1'
  const product = isPreview ? await getTerminal(slug) : await fetchTerminalISR(slug)
  if (!product) notFound()

  const requestedPn = (await searchParams).pn
  const selectedPn = product.variants.some((variant) => variant.pn === requestedPn)
    ? requestedPn
    : undefined

  const variantPns = product.variants.map((variant) => variant.pn)
  const [stock, accessories] = await Promise.all([
    isPreview ? pobierzStany(variantPns) : fetchStockISR(variantPns),
    isPreview ? terminalAccessories(product.model) : fetchAccessoriesISR(product.model),
  ])

  const initialStock = Object.fromEntries(
    product.variants.flatMap((variant) => {
      const offer = stanDlaPN(stock, variant.pn)
      return offer
        ? [
            [
              variant.pn,
              {
                netto: offer.netto,
                brutto: offer.brutto,
                stockPL: offer.stockPL,
                stockEU: offer.stockEU,
                wDostawie: offer.inDelivery,
                total: offer.totalStock,
                deliveryText: offer.deliveryText,
              },
            ],
          ]
        : []
    })
  )

  // Wyliczenie najniższej ceny na żywo do odpowiedzi FAQ (wspólnej dla HTML i JSON-LD)
  const validOffers = product.variants
    .map((variant) => stanDlaPN(stock, variant.pn))
    .filter((offer): offer is NonNullable<typeof offer> => !!offer && offer.netto > 0)
  const availableOffers = validOffers.filter((offer) => offer.stockPL + offer.stockEU > 0)
  const cheapestOffer = [...(availableOffers.length ? availableOffers : validOffers)].sort(
    (a, b) => a.netto - b.netto
  )[0]
  const startNetto = cheapestOffer?.netto || Number(product.price || 0)
  const startBrutto = cheapestOffer?.brutto || Number(product.price_brutto || 0)
  const priceSnippet =
    startNetto > 0 && startBrutto > 0
      ? ` — w sklepie TAKMA aktualnie od ${zl(startNetto)} zł netto (${zl(startBrutto)} zł brutto)`
      : ''

  const faqItems = productContent.faq.map((item) => ({
    question: item.question,
    answer: item.answer.replace('{PRICE_SNIPPET}', priceSnippet),
  }))

  const poradniki = productContent.guides
    .map(getPostBySlug)
    .filter((post): post is NonNullable<typeof post> => !!post)

  const url = SITE + content.category.path + '/' + product.slug
  const images = product.images.map((image) => SITE + image)
  const sellerRef = {
    '@type': 'Organization',
    '@id': SITE + '/#organization',
    name: 'TAKMA — Autoryzowany Serwis Zebra',
    url: SITE,
  }

  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': url,
        url,
        name: productContent.h1 || product.name,
        description: productContent.description || product.meta_description,
        inLanguage: 'pl',
        dateModified: productContent.verified,
        isPartOf: {
          '@type': 'WebSite',
          name: 'TAKMA — Autoryzowany Serwis Zebra',
          url: SITE,
        },
        publisher: sellerRef,
        primaryImageOfPage: {
          '@type': 'ImageObject',
          url: images[0],
          contentUrl: images[0],
        },
      },
      {
        '@type': 'ProductGroup',
        '@id': url + '#produkt',
        productGroupID: product.model,
        name: productContent.h1 || product.name,
        description: productContent.short_description || product.description,
        category: 'Terminale mobilne Zebra',
        brand: { '@type': 'Brand', name: 'Zebra' },
        image: images,
        url,
        // Pełna specyfikacja techniczna jako maszynowe pary PropertyValue
        additionalProperty: productContent.specs.map((spec) => ({
          '@type': 'PropertyValue',
          name: spec.name,
          value: spec.value,
        })),
        hasVariant: product.variants.map((variant) => {
          const offer = stanDlaPN(stock, variant.pn)
          const variantUrl = url + '?pn=' + encodeURIComponent(variant.pn)
          return {
            '@type': 'Product',
            name: product.name + ' — ' + variant.label,
            sku: variant.pn,
            mpn: variant.pn,
            brand: { '@type': 'Brand', name: 'Zebra' },
            category: 'Terminale mobilne Zebra',
            isVariantOf: { '@id': url + '#produkt' },
            image: images,
            description:
              (product.description || productContent.short_description) +
              ' Wersja: ' +
              variant.label +
              ' (' +
              variant.pn +
              ').',
            url: variantUrl,
            additionalProperty: Object.entries(variant.cechy).map(([name, value]) => ({
              '@type': 'PropertyValue',
              name,
              value,
            })),
            ...(offer && offer.brutto > 0
              ? {
                  offers: {
                    '@type': 'Offer',
                    priceCurrency: 'PLN',
                    price: offer.brutto.toFixed(2),
                    priceSpecification: {
                      '@type': 'UnitPriceSpecification',
                      price: offer.netto.toFixed(2),
                      priceCurrency: 'PLN',
                      valueAddedTaxIncluded: false,
                    },
                    availability:
                      offer.stockPL + offer.stockEU > 0
                        ? 'https://schema.org/InStock'
                        : offer.inDelivery > 0
                          ? 'https://schema.org/BackOrder'
                          : 'https://schema.org/OutOfStock',
                    itemCondition: 'https://schema.org/NewCondition',
                    url: variantUrl,
                    seller: sellerRef,
                    shippingDetails: {
                      '@type': 'OfferShippingDetails',
                      shippingRate: {
                        '@type': 'MonetaryAmount',
                        value: '25.00',
                        currency: 'PLN',
                      },
                      shippingDestination: {
                        '@type': 'DefinedRegion',
                        addressCountry: 'PL',
                      },
                      deliveryTime: {
                        '@type': 'ShippingDeliveryTime',
                        handlingTime: {
                          '@type': 'QuantitativeValue',
                          minValue: 0,
                          maxValue: 1,
                          unitCode: 'DAY',
                        },
                        transitTime: {
                          '@type': 'QuantitativeValue',
                          minValue: offer.stockPL > 0 ? 1 : 2,
                          maxValue: offer.stockPL > 0 ? 2 : 3,
                          unitCode: 'DAY',
                        },
                      },
                    },
                    hasMerchantReturnPolicy: {
                      '@type': 'MerchantReturnPolicy',
                      applicableCountry: 'PL',
                      returnPolicyCategory:
                        'https://schema.org/MerchantReturnFiniteReturnWindow',
                      merchantReturnDays: 14,
                      returnMethod: 'https://schema.org/ReturnByMail',
                      returnFees: 'https://schema.org/ReturnShippingFees',
                      returnShippingFeesAmount: {
                        '@type': 'MonetaryAmount',
                        value: '25.00',
                        currency: 'PLN',
                      },
                    },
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
          {
            '@type': 'ListItem',
            position: 2,
            name: content.category.h1,
            item: SITE + content.category.path,
          },
          { '@type': 'ListItem', position: 3, name: `Zebra ${product.model}`, item: url },
        ],
      },
      {
        '@type': 'FAQPage',
        '@id': url + '#faq',
        mainEntity: faqItems.map((item) => ({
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
      <ShopSubheader
        breadcrumbs={[
          { label: 'Sklep', href: '/sklep' },
          { label: content.category.h1, href: content.category.path },
          { label: `Zebra ${product.model}`, href: content.category.path + '/' + product.slug },
        ]}
      />
      <nav aria-label="Sekcje strony" className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center gap-1 overflow-x-auto px-4 py-2 sm:justify-center">
          {[
            ['#warianty', 'Wersje i ceny'],
            ['#opis', 'Opis i dobór'],
            ['#specyfikacja', 'Specyfikacja'],
            ['#akcesoria', 'Akcesoria'],
            ['#dokumentacja', 'Dokumentacja'],
            ['#faq', 'FAQ'],
            ...(poradniki.length > 0 ? [['#poradniki', 'Poradniki']] : []),
          ].map(([href, label]) => (
            <a
              key={href}
              href={href}
              className="whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium text-gray-600 transition hover:bg-gray-100 hover:text-gray-900"
            >
              {label}
            </a>
          ))}
        </div>
      </nav>
      <main id="main-content" className="min-h-screen bg-gray-50">
        <article className="mx-auto max-w-5xl px-4 py-4 sm:py-6">
          <DeviceBuyBlock
            productId={product.id}
            name={productContent.h1 || product.name}
            slug={product.slug}
            images={product.images}
            fallbackNetto={Number(product.price || 0)}
            fallbackBrutto={Number(product.price_brutto || 0)}
            variants={product.variants}
            stanyPoczatkowe={initialStock}
            wybranyPnStart={selectedPn}
            rekomendowanyPn={productContent.recommended_pn}
            serwis="terminale"
            model={product.model}
            gwarancja={{
              okres: '12 mies.',
              opis: 'gwarancja producenta',
              wsparcie: 'Sprzęt pochodzi z oficjalnej dystrybucji Zebra.',
            }}
          />
          <TerminalSections model={product.model} product={productContent} features={'features' in productContent ? productContent.features : undefined} />
          <TerminalAccessories
            model={product.model}
            items={accessories.map(
              ({
                id,
                sku,
                slug: itemSlug,
                name,
                group,
                product_type,
                url: itemUrl,
                image,
                netto,
                brutto,
                stockPL,
                stockEU,
              }) => ({
                id,
                sku,
                slug: itemSlug,
                name,
                group,
                product_type,
                url: itemUrl,
                image,
                netto,
                brutto,
                stockPL,
                stockEU,
              })
            )}
          />
          <TerminalDocumentation model={product.model} manufacturerUrl={'manufacturer_url' in productContent ? productContent.manufacturer_url : undefined} />
          <TerminalFaq model={product.model} items={faqItems} />
          {poradniki.length > 0 && (
            <section
              id="poradniki"
              aria-labelledby="poradniki-heading"
              className="mb-6 scroll-mt-24 rounded-xl border border-gray-200 bg-white p-5 sm:p-7"
            >
              <h2 id="poradniki-heading" className="text-xl font-bold text-gray-900">
                Poradniki o Zebra {product.model} i terminalach mobilnych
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
        </article>
      </main>
      <Footer />
    </>
  )
}
