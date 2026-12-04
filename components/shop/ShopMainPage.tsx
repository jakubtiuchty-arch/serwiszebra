'use client'

import { applyLiveOffer, parseLiveOffer, type LiveOffer } from '@/lib/shop-live-offer'

import { useState, useEffect, useMemo } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useCartStore } from '@/lib/cart-store'
import {
  Package,
  Loader2,
  ArrowUpDown,
  ShoppingCart,
  Phone,
  ChevronDown,
  X,
  SlidersHorizontal
} from 'lucide-react'
import { getEnabledCategories, getProductUrl } from '@/lib/shop-categories'
import { KLASY_DRUKAREK } from '@/lib/printer-classes'
import { getProductFallbackImage } from '@/lib/product-images'
import SearchAutocomplete from '@/components/shop/SearchAutocomplete'

interface Product {
  id: string
  name: string
  slug: string
  category: string
  product_type: string
  device_model: string
  resolution_dpi: number | null
  price: number
  price_brutto: number
  description: string
  stock: number
  sku: string
  compatible_models: string[]
  image_url?: string
  attributes?: {
    stock_pl?: number
    stock_de?: number
    in_delivery?: number
  } | null
}

interface FilterState {
  productType: string
  printerCategory: string
  printerModel: string
  resolution: string
  capacity: string
  search: string
}

function getProductImage(product: Product): string | null {
  if (product.image_url) return product.image_url
  return getProductFallbackImage(product.product_type, product.device_model, product.resolution_dpi, product.sku)
}

export default function ShopMainPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [sortBy, setSortBy] = useState('name')
  const [filters, setFilters] = useState<FilterState>({
    productType: 'glowica',
    printerCategory: '',
    printerModel: '',
    resolution: '',
    capacity: '',
    search: ''
  })
  const [expandedCategories, setExpandedCategories] = useState<string[]>(['desktop'])
  const [expandedProductTypes, setExpandedProductTypes] = useState<string[]>(['glowica'])
  const [showMobileFilters, setShowMobileFilters] = useState(false)

  const [liveStockMap, setLiveStockMap] = useState<Record<string, LiveOffer>>({})
  const addToCart = useCartStore((state) => state.addItem)

  // Pobierz live stock z Ingram API dla załadowanych produktów
  useEffect(() => {
    const skus = products.map(p => p.sku).filter(Boolean)
    if (skus.length === 0) return

    const controller = new AbortController()
    Promise.all(
      skus.map(sku =>
        fetch(`/api/shop/product-stock?sku=${encodeURIComponent(sku)}`, { signal: controller.signal })
          .then(r => r.json())
          .then(data => data.found ? { sku, ...parseLiveOffer(data) } : null)
          .catch(() => null)
      )
    ).then(results => {
      const map: Record<string, LiveOffer> = {}
      for (const r of results) {
        if (r) map[r.sku] = r
      }
      if (!controller.signal.aborted) setLiveStockMap(map)
    })

    return () => controller.abort()
  }, [products])

  useEffect(() => {
    fetchProducts()
  }, [filters, sortBy])

  async function fetchProducts() {
    setLoading(true)
    setLoadError(false)
    try {
      if (filters.search) {
        const params = new URLSearchParams()
        params.append('q', filters.search)
        params.append('mode', 'full')
        params.append('limit', '50')

        const res = await fetch(`/api/search?${params.toString()}`)
        if (!res.ok) throw new Error(`Catalog HTTP ${res.status}`)
        const data = await res.json()
        setProducts(data.products || [])

        if (data.parsed?.sortIntent && data.parsed.sortIntent !== sortBy) {
          setSortBy(data.parsed.sortIntent)
        }
      } else {
        const params = new URLSearchParams()
        if (filters.productType) params.append('productType', filters.productType)
        if (filters.printerModel) params.append('deviceModel', filters.printerModel)
        if (filters.resolution) params.append('resolution', filters.resolution)
        if (sortBy) params.append('sortBy', sortBy)

        const res = await fetch(`/api/products?${params.toString()}`)
        if (!res.ok) throw new Error(`Catalog HTTP ${res.status}`)
        const data = await res.json()
        setProducts(data.products || [])
      }
    } catch (error) {
      setLoadError(true)
      console.error('Error fetching products:', error)
    } finally {
      setLoading(false)
    }
  }

  const displayProducts = useMemo(() => {
    const offers = products.map(product => applyLiveOffer(product, liveStockMap))
    if (sortBy === 'price_asc') offers.sort((a, b) => a.price - b.price)
    if (sortBy === 'price_desc') offers.sort((a, b) => b.price - a.price)
    return offers
  }, [products, liveStockMap, sortBy])

  const handleAddToCart = (e: React.MouseEvent, product: Product) => {
    e.preventDefault()
    addToCart({
      id: product.id,
      name: product.name,
      slug: product.slug || '',
      price: product.price,
      price_brutto: product.price_brutto,
      product_type: product.product_type,
      image: product.image_url || `/placeholder-${product.product_type}.png`,
      sku: product.sku,
      stock: product.stock,
      device_model: product.device_model || '',
      resolution_dpi: product.resolution_dpi || 0
    })
  }

  const toggleCategory = (categoryId: string) => {
    setExpandedCategories(prev =>
      prev.includes(categoryId)
        ? prev.filter(id => id !== categoryId)
        : [...prev, categoryId]
    )
  }

  const toggleProductType = (productTypeId: string) => {
    setExpandedProductTypes(prev =>
      prev.includes(productTypeId) ? [] : [productTypeId]
    )
  }

  const activeFiltersCount = [
    filters.printerCategory,
    filters.printerModel,
    filters.resolution,
    filters.search
  ].filter(Boolean).length

  const SidebarContent = () => (
    <>
      <div className="space-y-1">
        {/* Urządzenia nad częściami — rozwijane do czterech klas drukarek */}
        <div>
          <div className="w-full text-sm font-medium text-gray-800 flex items-center justify-between gap-2 py-2 px-2 rounded-lg hover:bg-gray-50 active:bg-gray-100">
            <Link
              href="/sklep/drukarki-etykiet"
              className="hover:text-blue-600 flex-1"
              onClick={() => setShowMobileFilters(false)}
            >
              Drukarki etykiet
            </Link>
            <button
              onClick={(e) => {
                e.preventDefault()
                toggleProductType('drukarka')
              }}
              className="p-2 -m-1 hover:bg-gray-200 rounded"
            >
              <ChevronDown
                className={`w-5 h-5 text-gray-500 transition-transform ${
                  expandedProductTypes.includes('drukarka') ? 'rotate-180' : ''
                }`}
              />
            </button>
          </div>

          {expandedProductTypes.includes('drukarka') && (
            <div className="space-y-1 ml-3 mt-1 border-l-2 border-gray-100 pl-3">
              {KLASY_DRUKAREK.map((k) => (
                <Link
                  key={k.slug}
                  href={`/sklep/drukarki-etykiet/${k.slug}`}
                  className="block px-2 py-1.5 text-sm rounded-lg text-gray-600 hover:bg-gray-50 hover:text-blue-600"
                  onClick={() => setShowMobileFilters(false)}
                >
                  {k.nazwa}
                </Link>
              ))}
            </div>
          )}
        </div>

        <div>
            <div className="flex items-center justify-between gap-2 rounded-lg px-2 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50">
              <Link href="/sklep/drukarki-kart-zebra" onClick={() => setShowMobileFilters(false)} className="flex-1 hover:text-blue-600">Drukarki kart</Link>
              <button type="button" aria-label="Rozwiń drukarki kart" aria-expanded={expandedProductTypes.includes('drukarka-kart')} onClick={() => toggleProductType('drukarka-kart')} className="rounded p-2 hover:bg-gray-200">
                <ChevronDown className={`h-5 w-5 text-gray-500 transition-transform ${expandedProductTypes.includes('drukarka-kart') ? 'rotate-180' : ''}`} />
              </button>
            </div>
            {expandedProductTypes.includes('drukarka-kart') && <div className="ml-3 mt-1 space-y-1 border-l-2 border-gray-100 pl-3">
              {['ZC100', 'ZC300', 'ZC350'].map(model => <Link key={model} href={`/sklep/drukarki-kart-zebra/zebra-${model.toLowerCase()}`} onClick={() => setShowMobileFilters(false)} className="block rounded-lg px-2 py-1.5 text-sm text-gray-600 hover:bg-gray-50 hover:text-blue-600">Zebra {model}</Link>)}
              <Link href="/sklep/materialy-do-drukarek-kart" onClick={() => setShowMobileFilters(false)} className="block rounded-lg px-2 py-1.5 text-sm text-gray-600 hover:bg-gray-50 hover:text-blue-600">Taśmy i karty PVC</Link>
            </div>}
          </div>

          <Link href="/sklep/terminale-mobilne" onClick={() => setShowMobileFilters(false)} className="block rounded-lg px-2 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50 hover:text-blue-600">Terminale mobilne</Link>

          {getEnabledCategories().map((productType) => {
          const isProductTypeExpanded = expandedProductTypes.includes(productType.id)

          return (
            <div key={productType.id}>
              <div className="w-full text-sm font-medium text-gray-800 flex items-center justify-between gap-2 py-2 px-2 rounded-lg hover:bg-gray-50 active:bg-gray-100">
                <Link
                  href={`/sklep/${productType.slug}`}
                  scroll={false}
                  className="hover:text-blue-600 flex-1"
                  onClick={() => setShowMobileFilters(false)}
                >
                  {productType.namePlural}
                </Link>
                <button
                  onClick={(e) => {
                    e.preventDefault()
                    toggleProductType(productType.id)
                  }}
                  className="p-2 -m-1 hover:bg-gray-200 rounded"
                >
                  <ChevronDown className={`w-5 h-5 text-gray-500 transition-transform ${isProductTypeExpanded ? 'rotate-180' : ''}`} />
                </button>
              </div>

              {isProductTypeExpanded && productType.printerCategories.length > 0 && (
                <div className="space-y-1 ml-3 mt-1 border-l-2 border-gray-100 pl-3">
                  {productType.printerCategories.map((printerCat) => {
                    const isExpanded = expandedCategories.includes(`${productType.id}-${printerCat.id}`)

                    return (
                      <div key={printerCat.id}>
                        <div className="w-full flex items-center justify-between px-2 py-1.5 text-sm rounded-lg text-gray-600 hover:bg-gray-50">
                          <Link
                            href={`/sklep/${productType.slug}/${printerCat.slug}`}
                            scroll={false}
                            className="hover:text-blue-600 flex-1"
                            onClick={() => setShowMobileFilters(false)}
                          >
                            {printerCat.name}
                          </Link>
                          <button
                            onClick={(e) => {
                              e.preventDefault()
                              toggleCategory(`${productType.id}-${printerCat.id}`)
                            }}
                            className="p-2 -m-1 hover:bg-gray-200 rounded"
                          >
                            <ChevronDown className={`w-4 h-4 text-gray-500 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                          </button>
                        </div>

                        {isExpanded && (
                          <div className="ml-3 mt-1 space-y-0.5 border-l-2 border-gray-100 pl-3">
                            {printerCat.models.map((model) => (
                              <Link
                                key={model.id}
                                href={`/sklep/${productType.slug}/${printerCat.slug}/${model.slug}`}
                                scroll={false}
                                onClick={() => setShowMobileFilters(false)}
                                className="block px-2 py-1.5 text-xs rounded text-gray-500 hover:text-blue-600 hover:bg-gray-50 active:bg-gray-100"
                              >
                                {model.name}
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </>
  )

  return (
    <>
      <section className="py-4 sm:py-6">
        <div className="max-w-6xl mx-auto px-4">

          {/* Mobile: Search + Filter Button */}
          <div className="lg:hidden mb-4">
            <div className="flex gap-2">
              <SearchAutocomplete
                onSearch={(query, sortIntent) => {
                  setFilters(prev => ({ ...prev, search: query }))
                  if (sortIntent) setSortBy(sortIntent)
                }}
                placeholder="Szukaj..."
                className="flex-1"
              />
              <button
                onClick={() => setShowMobileFilters(true)}
                className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 rounded-lg text-sm font-medium text-gray-700 flex-shrink-0"
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span className="hidden sm:inline">Filtry</span>
                {activeFiltersCount > 0 && (
                  <span className="bg-blue-600 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center">
                    {activeFiltersCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Layout */}
          <div className="flex flex-col lg:flex-row gap-6">

            {/* Desktop Sidebar */}
            <aside className="hidden lg:block w-64 flex-shrink-0">
              <div className="bg-white rounded-xl border border-gray-200 p-3 mb-4">
                <SearchAutocomplete
                  onSearch={(query, sortIntent) => {
                    setFilters(prev => ({ ...prev, search: query }))
                    if (sortIntent) setSortBy(sortIntent)
                  }}
                  placeholder="Szukaj: model, PN..."
                />
              </div>

              <div className="bg-white rounded-xl border border-gray-200 p-4">
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Kategorie</h3>
                <SidebarContent />
              </div>
            </aside>

            {/* Products */}
            <div className="flex-1">
              {/* Toolbar */}
              <div className="bg-white rounded-xl border border-gray-200 px-3 sm:px-4 py-2.5 mb-4 flex items-center justify-between">
                <div className="text-xs sm:text-sm text-gray-600">
                  {loading ? (
                    <span>Ładowanie...</span>
                  ) : (
                    <span>
                      <strong className="text-gray-900">{products.length}</strong>{' '}
                      <span className="hidden sm:inline">
                        {products.length === 1 ? 'produkt' : products.length < 5 ? 'produkty' : 'produktów'}
                      </span>
                      <span className="sm:hidden">szt.</span>
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <ArrowUpDown className="w-3.5 h-3.5 text-gray-400" />
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="text-xs sm:text-sm bg-transparent border-none focus:outline-none focus:ring-0 text-gray-700 cursor-pointer pr-6"
                  >
                    <option value="name">Nazwa</option>
                    <option value="price_asc">Cena ↑</option>
                    <option value="price_desc">Cena ↓</option>
                  </select>
                </div>
              </div>

              {/* Products Grid */}
              {loading ? (
                <div className="flex items-center justify-center py-16">
                  <Loader2 className="w-8 h-8 text-gray-400 animate-spin" />
                </div>
              ) : loadError || products.length === 0 ? (
                <div className="bg-white rounded-xl border border-gray-200 p-8 sm:p-12 text-center">
                  <Package className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                  <p className="text-sm font-semibold text-gray-900 mb-1">
                    {loadError ? 'Nie udało się pobrać katalogu' : 'Nie znaleziono produktów'}
                  </p>
                  <p className="text-xs text-gray-500 mb-4">
                    {loadError ? 'Odśwież stronę lub skontaktuj się z nami.' : 'Zmień filtry lub wyszukiwanie'}
                  </p>
                  <a
                    href="tel:+48601619898"
                    className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm"
                  >
                    <Phone className="w-4 h-4" />
                    Zadzwoń
                  </a>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3">
                  {displayProducts.map((product) => {
                    const imageUrl = getProductImage(product)

                    return (
                      <Link
                        key={product.id}
                        href={getProductUrl(product)}
                        className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:border-blue-300 hover:shadow-md active:bg-gray-50 transition-all group"
                      >
                        <div className="relative h-36 sm:h-44 bg-white flex items-center justify-center p-4">
                          {imageUrl ? (
                            <Image
                              src={imageUrl}
                              alt={product.name}
                              width={140}
                              height={140}
                              className="object-contain max-h-full"
                            />
                          ) : (
                            <Image
                              src={getProductFallbackImage(product.product_type, product.device_model, product.resolution_dpi, product.sku) || '/sklep_photo/glowica-203dpi-do-drukarki-zebra-zd421t.png'}
                              alt={product.name}
                              width={140}
                              height={140}
                              className="object-contain max-h-full opacity-60"
                            />
                          )}
                        </div>

                        <div className="p-3 sm:p-4 border-t border-gray-100">
                          <h3 className="text-xs sm:text-sm font-semibold text-gray-900 group-hover:text-blue-600 mb-2 line-clamp-2 leading-tight">
                            {product.name}
                          </h3>

                          {(() => {
                            const hasLiveData = product.sku in liveStockMap
                            const isAvailable = hasLiveData
                              ? liveStockMap[product.sku].total > 0
                              : (product.stock > 0 || (product.attributes?.stock_pl ?? 0) > 0 || (product.attributes?.stock_de ?? 0) > 0)
                            return (
                              <>
                                <div className="mb-2">
                                  {isAvailable ? (
                                    <span className="text-[10px] sm:text-xs text-green-600 font-medium">
                                      ✓ Dostępny
                                    </span>
                                  ) : (
                                    <span className="text-[10px] sm:text-xs text-red-500 font-medium">
                                      Chwilowo niedostępny
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-end justify-between">
                                  <div>
                                    <div className="text-base sm:text-lg font-bold text-gray-900">
                                      {product.price > 0 ? `${product.price.toFixed(2).replace('.', ',')} zł` : 'Wycena na zapytanie'}
                                    </div>
                                    {product.price > 0 && <div className="text-[10px] sm:text-xs text-gray-500">netto</div>}
                                  </div>

                                  {product.price > 0 && <button
                                    onClick={(e) => handleAddToCart(e, product)}
                                    className={`p-2 sm:p-2.5 rounded-lg text-white transition-colors ${
                                      isAvailable
                                        ? 'bg-[#A8F000] hover:bg-[#96D800] text-gray-900'
                                        : 'bg-red-500 hover:bg-red-600'
                                    }`}
                                  >
                                    <ShoppingCart className="w-4 h-4" />
                                  </button>}
                                </div>
                              </>
                            )
                          })()}
                        </div>
                      </Link>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Mobile Filters Modal */}
      {showMobileFilters && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setShowMobileFilters(false)}
          />
          <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-2xl max-h-[80vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
              <h2 className="font-semibold text-gray-900">Kategorie i filtry</h2>
              <button
                onClick={() => setShowMobileFilters(false)}
                className="p-2 -m-2 hover:bg-gray-100 rounded-full"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            <div className="p-4">
              <SidebarContent />
            </div>
            <div className="sticky bottom-0 bg-white border-t border-gray-200 p-4">
              <button
                onClick={() => setShowMobileFilters(false)}
                className="w-full py-3 bg-blue-600 text-white font-medium rounded-xl"
              >
                Pokaż wyniki ({products.length})
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
