import type { Metadata } from 'next'
import Image from 'next/image'
import { notFound, permanentRedirect } from 'next/navigation'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import ShopSubheader from '@/components/shop/ShopSubheader'
import ProductPurchasePanel from '@/components/shop/ProductPurchasePanel'
import ZapytajOProdukt from '@/components/shop/ZapytajOProdukt'
import { terminalAccessory } from '@/lib/terminal-accessory-shop'

const SITE = 'https://www.serwis-zebry.pl'
export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const product = await terminalAccessory(params.slug)
  if (!product) notFound()
  const suffix = ` — ${product.sku} | TAKMA`
  const label = product.name
  const title = label.length + suffix.length <= 70 ? label + suffix : label.slice(0, 69 - suffix.length).trimEnd() + '…' + suffix
  return { title: { absolute: title }, description: product.description, alternates: { canonical: SITE + product.url }, openGraph: { title, description: product.description, url: SITE + product.url, images: [{ url: SITE + product.image, alt: product.image_alt }], locale: 'pl_PL' } }
}

export default async function AccessoryPage({ params }: { params: { slug: string } }) {
  const product = await terminalAccessory(params.slug)
  if (!product) notFound()
  if (product.existing) permanentRedirect(product.url)
  const model = product.models[0] || 'TC201'
  const terminalUrl = '/sklep/terminale-mobilne/zebra-' + model.toLowerCase()
  const url = SITE + product.url
  const available = product.stockPL + product.stockEU
  const schema = { '@context': 'https://schema.org', '@graph': [
    ...(product.brutto > 0 ? [{ '@type': 'Product', '@id': url + '#produkt', name: product.name, description: product.description, sku: product.sku, mpn: product.sku, brand: { '@type': 'Brand', name: product.brand }, image: SITE + product.image, url,
      additionalProperty: [{ '@type': 'PropertyValue', name: 'Kompatybilność i zastosowanie', value: product.compatibility }],
      isRelatedTo: product.models.map(m => ({ '@type': 'Thing', '@id': SITE + '/sklep/terminale-mobilne/zebra-' + m.toLowerCase() + '#produkt', name: 'Zebra ' + m, url: SITE + '/sklep/terminale-mobilne/zebra-' + m.toLowerCase() })),
      offers: {
        '@type': 'Offer',
        price: product.brutto.toFixed(2),
        priceCurrency: 'PLN',
        url,
        itemCondition: 'https://schema.org/NewCondition',
        availability: available > 0 ? 'https://schema.org/InStock' : product.inDelivery > 0 ? 'https://schema.org/BackOrder' : 'https://schema.org/OutOfStock',
        seller: { '@type': 'Organization', name: 'TAKMA', url: SITE },
        shippingDetails: {
          '@type': 'OfferShippingDetails',
          shippingRate: { '@type': 'MonetaryAmount', value: '25.00', currency: 'PLN' },
          shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'PL' },
          deliveryTime: {
            '@type': 'ShippingDeliveryTime',
            handlingTime: { '@type': 'QuantitativeValue', minValue: 0, maxValue: 1, unitCode: 'DAY' },
            transitTime: { '@type': 'QuantitativeValue', minValue: product.stockPL > 0 ? 1 : 2, maxValue: product.stockPL > 0 ? 2 : 3, unitCode: 'DAY' },
          },
        },
        hasMerchantReturnPolicy: {
          '@type': 'MerchantReturnPolicy',
          applicableCountry: 'PL',
          returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
          merchantReturnDays: 14,
          returnMethod: 'https://schema.org/ReturnByMail',
          returnFees: 'https://schema.org/ReturnShippingFees',
          returnShippingFeesAmount: { '@type': 'MonetaryAmount', value: '25.00', currency: 'PLN' },
        },
      },
    }] : [{ '@type': 'WebPage', '@id': url, name: product.name, description: product.description, url, primaryImageOfPage: { '@type': 'ImageObject', url: SITE + product.image } }]),
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Sklep', item: SITE + '/sklep' }, { '@type': 'ListItem', position: 2, name: 'Terminale mobilne Zebra', item: SITE + '/sklep/terminale-mobilne' }, { '@type': 'ListItem', position: 3, name: 'Zebra ' + model, item: SITE + terminalUrl }, { '@type': 'ListItem', position: 4, name: product.name, item: url }] },
  ] }
  return <><Header currentPage="other" /><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
    <ShopSubheader breadcrumbs={[{ label: 'Sklep', href: '/sklep' }, { label: 'Terminale mobilne Zebra', href: '/sklep/terminale-mobilne' }, { label: 'Zebra ' + model, href: terminalUrl }, { label: product.name, href: product.url }]} />
    <main id="main-content" className="min-h-screen bg-gray-50"><article className="mx-auto max-w-6xl px-4 py-8">
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <figure className="rounded-xl border border-gray-200 bg-white p-5"><div className="relative aspect-square"><Image src={product.image} alt={product.image_alt} fill priority sizes="(max-width: 1023px) 90vw, 520px" className="object-contain" /></div>{product.image_alt.includes('poglądowe') && <figcaption className="mt-3 text-center text-xs text-gray-500">Zdjęcie poglądowe rodziny produktu. Wersję identyfikuje numer {product.sku}.</figcaption>}</figure>
        <section className="min-w-0 rounded-xl border border-gray-200 bg-white p-5 sm:p-7" aria-label="Zakup akcesorium"><p className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-500">{product.group}</p><h1 className="text-2xl font-bold text-gray-900">{product.name}</h1><p className="my-4 break-words font-mono text-sm text-gray-600">PN: {product.sku}</p>
          {product.netto > 0 ? <ProductPurchasePanel product={{ id: product.id, name: product.name, slug: product.slug, sku: product.sku, price: product.netto, price_brutto: product.brutto, product_type: product.product_type, image: product.image, stock: available }} fallbackStockPL={product.stockPL} fallbackStockDE={product.stockEU} fallbackInDelivery={product.inDelivery} /> : <div className="mb-5 rounded-lg bg-gray-50 p-4"><p className="font-semibold text-gray-900">Cena na zapytanie</p><p className="mt-2 text-sm leading-relaxed text-gray-600">Potwierdzimy cenę i dostępność tego numeru katalogowego przed zamówieniem.</p></div>}
          <ZapytajOProdukt productName={product.name} pn={product.sku} priceNetto={product.netto} miejsce="akcesorium-terminala" />
          <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2 text-sm font-medium text-blue-700">{product.models.map(m => <a key={m} href={'/sklep/terminale-mobilne/zebra-' + m.toLowerCase()} className="underline hover:text-blue-900">Zebra {m} — konfiguracje i ceny</a>)}{product.models.map(m => <a key={m + '-acc'} href={'/sklep/terminale-mobilne/zebra-' + m.toLowerCase() + '#akcesoria'} className="underline hover:text-blue-900">Wszystkie akcesoria Zebra {m}</a>)}</div>
        </section>
      </div>
      <section className="mt-6 rounded-xl border border-gray-200 bg-white p-5 sm:p-7"><h2 className="mb-4 text-xl font-bold text-gray-900">Opis i dobór</h2><p className="max-w-3xl text-sm leading-relaxed text-gray-700">{product.description}</p><h3 className="mb-3 mt-6 text-base font-semibold text-gray-900">Parametry i wyposażenie — {product.sku}</h3><ul className="max-w-3xl list-disc space-y-2 pl-5 text-sm leading-relaxed text-gray-700">{product.facts.map(fact => <li key={fact}>{fact}.</li>)}</ul><dl className="mt-6 grid gap-2 rounded-lg bg-gray-50 p-4 text-sm sm:grid-cols-[180px_1fr]"><dt className="font-medium text-gray-600">Kompatybilność</dt><dd className="text-gray-900">{product.compatibility}</dd><dt className="font-medium text-gray-600">Numer katalogowy</dt><dd className="break-words font-mono text-gray-900">{product.sku}</dd></dl><p className="mt-4 text-xs text-gray-500">Dane zweryfikowano {'verified_label' in product ? String(product.verified_label) : '6 grudnia 2026'} przez TAKMA — Autoryzowany Serwis Zebra. <a className="underline hover:text-gray-700" href={terminalUrl}>Porównaj wersje i akcesoria Zebra {model}</a>.</p></section>
    </article></main><Footer /></>
}
