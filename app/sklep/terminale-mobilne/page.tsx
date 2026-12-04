import type { Metadata } from 'next'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import ShopSidebar from '@/components/shop/ShopSidebar'
import KafelekProduktu from '@/components/shop/KafelekProduktu'
import ShopMarkdown from '@/components/shop/ShopMarkdown'
import content from '@/lib/terminal-content.json'
import { terminalProducts } from '@/lib/terminal-shop'
import { pobierzStany, stanDlaPN } from '@/lib/stock-server'

const SITE = 'https://www.serwis-zebry.pl'
const URL = SITE + content.category.path
export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: content.category.title,
  description: content.category.description,
  alternates: { canonical: URL },
  openGraph: { title: content.category.title, description: content.category.description, url: URL, type: 'website', locale: 'pl_PL', images: ['/sklep_photo/urzadzenia/tc201_1.webp'] },
  twitter: { card: 'summary_large_image', title: content.category.title, description: content.category.description, images: ['/sklep_photo/urzadzenia/tc201_1.webp'] },
}

export default async function TerminalCategory() {
  const products = await terminalProducts()
  const stock = await pobierzStany(products.flatMap(product => product.variants.map(variant => variant.pn)))
  const schema = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'CollectionPage', '@id': URL, name: content.category.h1, url: URL, mainEntity: { '@id': URL + '#modele' } },
    { '@type': 'ItemList', '@id': URL + '#modele', itemListElement: products.map((product, index) => ({ '@type': 'ListItem', position: index + 1, name: product.name, url: URL + '/' + product.slug })) },
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Sklep', item: SITE + '/sklep' }, { '@type': 'ListItem', position: 2, name: content.category.h1, item: URL }] },
  ] }
  return <><Header currentPage="other" />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
    <main id="main-content" className="min-h-screen bg-gray-50">
      <section className="bg-gradient-to-br from-gray-800 to-gray-900 text-white"><div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <nav aria-label="Okruszki" className="mb-4 text-xs text-gray-300"><a href="/sklep">Sklep</a><span className="mx-2">/</span><span>Terminale mobilne</span></nav>
        <h1 className="text-2xl font-bold sm:text-3xl">{content.category.h1}</h1>
      </div><div className="h-1 bg-[#A8F000]" /></section>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6"><div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <div className="hidden lg:block lg:w-64 lg:shrink-0"><ShopSidebar currentProductType="terminal" /></div>
        <div className="min-w-0 flex-1">
          <details className="mb-5 rounded-xl border border-gray-200 bg-white lg:hidden"><summary className="cursor-pointer px-4 py-3 text-sm font-semibold">Kategorie sklepu</summary><div className="border-t p-3"><ShopSidebar currentProductType="terminal" /></div></details>
          <section aria-label="Dobór terminala" className="mb-6 rounded-xl border border-gray-200 bg-white p-5 sm:p-6"><ShopMarkdown text={content.category.intro} /></section>
          <p className="mb-4 text-xs text-gray-500">{products.length} {products.length === 1 ? 'model' : 'modele'} · {products.reduce((sum, product) => sum + product.variants.length, 0)} konfiguracji</p>
          <section id="modele" aria-label="Modele terminali Zebra" className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{products.map(product => {
            const offers = product.variants.map(variant => stanDlaPN(stock, variant.pn)).filter((offer): offer is NonNullable<typeof offer> => !!offer && offer.netto > 0)
            const available = offers.filter(offer => offer.stockPL + offer.stockEU > 0)
            const cheapest = [...(available.length ? available : offers)].sort((a, b) => a.netto - b.netto)[0]
            return <KafelekProduktu key={product.slug} p={{ slug: product.slug, nazwa: 'Zebra ' + product.model, zdjecie: product.images[0], cechy: ['Android · ekran 6″', 'Wi-Fi / 5G', 'SR500 / AC670'], netto: cheapest?.netto || Number(product.price), brutto: cheapest?.brutto || Number(product.price_brutto), liczbaWersji: product.variants.length, dostepny: !!cheapest && cheapest.stockPL + cheapest.stockEU > 0, magazynPL: !!cheapest && cheapest.stockPL > 0, href: content.category.path + '/' + product.slug, priorytet: true }} />
          })}</section>
          <section className="rounded-xl border border-gray-200 bg-white p-5 sm:p-6"><ShopMarkdown text={content.category.body} /></section>
        </div>
      </div></div>
    </main><Footer /></>
}
