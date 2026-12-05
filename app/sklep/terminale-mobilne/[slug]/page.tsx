import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import ShopSubheader from '@/components/shop/ShopSubheader'
import DeviceBuyBlock from '@/components/shop/DeviceBuyBlock'
import TerminalSections, { TerminalFaq } from '@/components/shop/TerminalSections'
import TerminalAccessories from '@/components/shop/TerminalAccessories'
import { terminalAccessories } from '@/lib/terminal-accessory-shop'
import content from '@/lib/terminal-content.json'
import { getTerminal } from '@/lib/terminal-shop'
import { pobierzStany, stanDlaPN } from '@/lib/stock-server'

const SITE = 'https://www.serwis-zebry.pl'
export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const product = await getTerminal((await params).slug)
  if (!product) notFound()
  const url = SITE + content.category.path + '/' + product.slug
  const image = SITE + product.images[0]
  return {
    title: product.meta_title || content.product.title,
    description: product.meta_description || content.product.description,
    keywords: [
      `zebra ${product.model.toLowerCase()}`,
      `terminal mobilny zebra ${product.model.toLowerCase()}`,
      'terminal mobilny zebra',
      'kolektor danych zebra',
      'terminal android zebra',
      'skaner sr500 ac670',
    ],
    alternates: { canonical: url, languages: { pl: url, 'x-default': url } },
    openGraph: {
      title: content.product.title,
      description: content.product.description,
      url,
      type: 'website',
      siteName: 'TAKMA — Autoryzowany Serwis Zebra',
      locale: 'pl_PL',
      images: [{ url: image, alt: product.name }],
    },
    twitter: { card: 'summary_large_image', title: content.product.title, description: content.product.description, images: [image] },
  }
}

export default async function TerminalPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ pn?: string }> }) {
  const product = await getTerminal((await params).slug)
  if (!product) notFound()
  const requestedPn = (await searchParams).pn
  const selectedPn = product.variants.some(variant => variant.pn === requestedPn) ? requestedPn : undefined
  const [stock, accessories] = await Promise.all([pobierzStany(product.variants.map(variant => variant.pn)), terminalAccessories()])
  const initialStock = Object.fromEntries(product.variants.flatMap(variant => {
    const offer = stanDlaPN(stock, variant.pn)
    return offer ? [[variant.pn, { netto: offer.netto, brutto: offer.brutto, stockPL: offer.stockPL, stockEU: offer.stockEU, wDostawie: offer.inDelivery, total: offer.totalStock, deliveryText: offer.deliveryText }]] : []
  }))
  const url = SITE + content.category.path + '/' + product.slug
  const images = product.images.map(image => SITE + image)
  const schema = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebPage', '@id': url, url, name: product.name, dateModified: content.product.verified, primaryImageOfPage: { '@type': 'ImageObject', url: images[0], contentUrl: images[0] } },
    { '@type': 'ProductGroup', '@id': url + '#produkt', productGroupID: product.model, name: product.name, description: product.description, brand: { '@type': 'Brand', name: 'Zebra' }, image: images, url,
      hasVariant: product.variants.map(variant => {
        const offer = stanDlaPN(stock, variant.pn)
        return { '@type': 'Product', name: product.name + ' — ' + variant.label, sku: variant.pn, mpn: variant.pn, brand: { '@type': 'Brand', name: 'Zebra' }, isVariantOf: { '@id': url + '#produkt' }, image: images,
          description: product.description + ' Wersja: ' + variant.label, url: url + '?pn=' + encodeURIComponent(variant.pn),
          additionalProperty: Object.entries(variant.cechy).map(([name, value]) => ({ '@type': 'PropertyValue', name, value })),
          ...(offer && offer.brutto > 0 ? { offers: { '@type': 'Offer', priceCurrency: 'PLN', price: offer.brutto.toFixed(2), availability: offer.stockPL + offer.stockEU > 0 ? 'https://schema.org/InStock' : offer.inDelivery > 0 ? 'https://schema.org/BackOrder' : 'https://schema.org/OutOfStock', itemCondition: 'https://schema.org/NewCondition', url: url + '?pn=' + encodeURIComponent(variant.pn), seller: { '@type': 'Organization', name: 'TAKMA', url: SITE } } } : {}),
        }
      }) },
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Sklep', item: SITE + '/sklep' }, { '@type': 'ListItem', position: 2, name: content.category.h1, item: SITE + content.category.path }, { '@type': 'ListItem', position: 3, name: product.name, item: url }] },
  ] }
  return <><Header currentPage="other" />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
    <ShopSubheader breadcrumbs={[{ label: 'Sklep', href: '/sklep' }, { label: content.category.h1, href: content.category.path }, { label: product.name, href: content.product.path }]} />
    <nav aria-label="Sekcje strony" className="border-b bg-white"><div className="mx-auto flex max-w-6xl flex-wrap justify-center gap-1 px-4 py-3 text-xs sm:gap-3">{[['#warianty', 'Wersje i ceny'], ['#opis', 'Opis'], ['#specyfikacja', 'Specyfikacja'], ['#akcesoria', 'AKCESORIA'], ['#faq', 'FAQ']].map(([href, label]) => <a key={href} href={href} className="rounded-lg px-3 py-2 font-medium text-gray-700 hover:bg-gray-100">{label}</a>)}</div></nav>
    <main id="main-content" className="min-h-screen bg-gray-50"><article className="mx-auto max-w-7xl px-4 py-5 sm:py-7">
      <DeviceBuyBlock productId={product.id} name={product.name} slug={product.slug} images={product.images} fallbackNetto={Number(product.price)} fallbackBrutto={Number(product.price_brutto)} variants={product.variants} stanyPoczatkowe={initialStock} wybranyPnStart={selectedPn} model={product.model} pokazPn={false} gwarancja={{ okres: '12 mies.', opis: 'gwarancja producenta', wsparcie: 'Sprzęt pochodzi z oficjalnej dystrybucji Zebra.' }} />
      <TerminalSections />
      <TerminalAccessories items={accessories.map(({ id, sku, slug, name, group, product_type, url, image, netto, brutto, stockPL, stockEU }) => ({ id, sku, slug, name, group, product_type, url, image, netto, brutto, stockPL, stockEU }))} />
      <TerminalFaq />
    </article></main><Footer /></>
}
