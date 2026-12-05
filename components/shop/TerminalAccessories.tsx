'use client'

import { useState } from 'react'
import KafelekAkcesorium from './KafelekAkcesorium'

export interface TerminalAccessoryItem {
  id: string
  sku: string
  slug: string
  name: string
  group: string
  product_type: string
  url: string
  image: string
  netto: number
  brutto: number
  stockPL: number
  stockEU: number
}

export default function TerminalAccessories({
  items,
  model = 'TC201',
}: {
  items: TerminalAccessoryItem[]
  model?: string
}) {
  const [group, setGroup] = useState('Wszystkie')
  const [query, setQuery] = useState('')
  const [all, setAll] = useState(false)
  const groups = ['Wszystkie', ...Array.from(new Set(items.map((item) => item.group)))]
  const matching = items.filter(
    (item) =>
      (group === 'Wszystkie' || item.group === group) &&
      `${item.name} ${item.sku}`.toLocaleLowerCase('pl').includes(query.toLocaleLowerCase('pl'))
  )
  const visibleCount = all || query ? matching.length : Math.min(matching.length, 12)

  return (
    <section
      id="akcesoria"
      aria-labelledby="akcesoria-heading"
      className="mb-6 scroll-mt-24 rounded-xl border border-gray-200 bg-white p-5 sm:p-7"
    >
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="akcesoria-heading" className="text-xl font-bold text-gray-900">
          Akcesoria do Zebra {model}
        </h2>
        <span className="text-sm text-gray-500">{items.length} produktów</span>
      </div>
      <p className="mb-5 max-w-3xl text-sm leading-relaxed text-gray-600">
        Dobierz ładowanie, baterie, ochronę lub elementy stanowiska. Zasilacz i przewód do
        ładowania terminala są sprzedawane osobno. Przy stacjach sprawdź wersję do osłony oraz
        zawartość zestawu; części montażowe i audio mogą wymagać dodatkowych elementów.
      </p>
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Rodzaj akcesorium">
        {groups.map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={group === name}
            onClick={() => {
              setGroup(name)
              setAll(false)
            }}
            className={`rounded-lg border px-3 py-2 text-xs font-medium ${
              group === name
                ? 'border-gray-900 bg-gray-900 text-white'
                : 'border-gray-200 text-gray-700 hover:bg-gray-50'
            }`}
          >
            {name}
          </button>
        ))}
      </div>
      <label className="mb-5 block max-w-md text-xs font-medium text-gray-600">
        Szukaj akcesorium lub numeru katalogowego
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={`Np. stacja, bateria, ${model === 'TC22' || model === 'TC27' ? 'CRD-TC2L-BS1CO-01' : 'CRD-TCVTB-1D'}`}
          className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm font-normal text-gray-900"
        />
      </label>
      <p aria-live="polite" className="mb-3 text-xs text-gray-500">
        Wyświetlono {visibleCount} z {matching.length} pasujących produktów
      </p>
      {/* Wszystkie pasujące akcesoria renderują się w SSR HTML (ukrycie powyżej 12 pozycji tylko przez CSS),
          dzięki czemu Googlebot i crawlery AI widzą pełne 95 linków i numerów PN bez klikania JS. */}
      <ul className="grid list-none gap-3 p-0 md:grid-cols-2">
        {matching.map((item, index) => (
          <KafelekAkcesorium
            key={item.sku}
            href={item.url}
            nazwa={item.name}
            etykieta={item.group}
            pn={item.sku}
            obraz={item.image}
            netto={item.netto > 0 ? item.netto : null}
            brutto={item.brutto > 0 ? item.brutto : null}
            cenaNaZapytanie={item.netto <= 0}
            brakNaMagazynie={item.stockPL + item.stockEU === 0}
            ukryty={!all && !query && index >= 12}
            doKoszyka={
              item.netto > 0 && item.stockPL + item.stockEU > 0
                ? {
                    id: item.id,
                    productId: item.id,
                    name: item.name,
                    sku: item.sku,
                    slug: item.slug,
                    product_type: item.product_type,
                    image: item.image,
                    price: item.netto,
                    price_brutto: item.brutto,
                    stock: item.stockPL + item.stockEU,
                  }
                : null
            }
          />
        ))}
      </ul>
      {matching.length === 0 && (
        <p className="py-6 text-sm text-gray-600">
          Brak akcesoriów pasujących do tego wyszukiwania. Zmień rodzaj lub wpisany numer.
        </p>
      )}
      {!all && !query && matching.length > 12 && (
        <button
          type="button"
          onClick={() => setAll(true)}
          className="mt-5 w-full rounded-lg border border-gray-300 px-4 py-3 text-sm font-semibold text-gray-800 hover:bg-gray-50"
        >
          Pokaż pozostałe ({matching.length - 12})
        </button>
      )}
    </section>
  )
}
