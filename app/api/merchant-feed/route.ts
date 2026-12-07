import { NextResponse } from 'next/server'
import { getProductUrl } from '@/lib/shop-categories'
import { getProductFallbackImage } from '@/lib/product-images'
import { pobierzStany, stanDlaPN } from '@/lib/stock-server'
import { trescKarty } from '@/lib/device-content'
import { MODELE_SKLEPU, type KlasaSlug } from '@/lib/modele-sklepu'
import type { DeviceVariant } from '@/components/shop/DevicePurchasePanel'
import { gtinyDlaPN } from '@/lib/gtin-drukarek'
import { deviceUrl, isTerminalSlug } from '@/lib/device-url'
import { terminalAccessories } from '@/lib/terminal-accessory-shop'
import { terminalContent } from '@/lib/terminal-content'
import terminalsCatalog from '@/lib/terminals.json'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

const SITE_URL = 'https://www.serwis-zebry.pl'

// Kategorie sklepu publikowane w Google Merchant Center
const FEED_PRODUCT_TYPES = [
  'glowica',
  'walek',
  'akumulator',
  'gilotyna',
  'dyspenser',
  'modul',
] as const

const PRODUCT_TYPE_LABELS: Record<string, string> = {
  glowica: 'Części do drukarek Zebra > Głowice drukujące',
  walek: 'Części do drukarek Zebra > Wałki dociskowe',
  akumulator: 'Akcesoria Zebra > Akumulatory',
  gilotyna: 'Akcesoria Zebra > Gilotyny',
  dyspenser: 'Akcesoria Zebra > Dyspensery',
  modul: 'Akcesoria Zebra > Moduły łączności',
}

// Google product taxonomy (pełne ścieżki tekstowe)
const AKCESORIA_DRUKAREK =
  'Electronics > Print, Copy, Scan & Fax > Printer, Copier & Fax Machine Accessories'

const GOOGLE_CATEGORIES: Record<string, string> = {
  glowica: AKCESORIA_DRUKAREK,
  walek: AKCESORIA_DRUKAREK,
  akumulator: 'Electronics > Electronics Accessories > Power > Batteries',
  gilotyna: AKCESORIA_DRUKAREK,
  dyspenser: AKCESORIA_DRUKAREK,
  modul: AKCESORIA_DRUKAREK,
}

interface DbProduct {
  name: string
  slug: string
  price_brutto: number | null
  price: number | null
  vat_rate: number | null
  description: string | null
  image_url: string | null
  stock: number | null
  is_active: boolean
  sku: string
  product_type: string
  device_model: string | null
  resolution_dpi: number | null
  manufacturer: string | null
  ean: string | null
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function stripHtml(text: string): string {
  return text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
}

function truncate(text: string, max: number): string {
  if (text.length <= max) return text
  const cut = text.lastIndexOf(' ', max)
  return (cut > 0 ? text.slice(0, cut) : text.slice(0, max)) + '...'
}

function isValidGtin(ean: string | null): ean is string {
  return !!ean && /^\d{8}$|^\d{12,14}$/.test(ean)
}

/**
 * Drukarki etykiet — jedna oferta na numer katalogowy, link `?pn=` otwiera kartę z ceną
 * dokładnie tej wersji (cena w feedzie = cena na stronie = cena w schemacie karty).
 *
 * Dodane 4.10.2026: na frazy „zebra zd230” itp. pozycję 2 zajmuje blok Google Shopping,
 * a feed miał tylko części, więc karty drukarek nie mogły się tam pokazać.
 * Dostępność jak w `dostepnoscSchema` karty: stan PL/UE → in_stock, brak stanu →
 * out_of_stock; wersje tylko „w dostawie” (na karcie BackOrder) pomijamy, bo
 * `backorder` w Merchant Center wymaga daty dostępności, której nie znamy.
 */
const KLASA_ETYKIETA: Record<KlasaSlug, string> = {
  biurkowe: 'Drukarki etykiet Zebra > Drukarki biurkowe',
  mobilne: 'Drukarki etykiet Zebra > Drukarki mobilne',
  polprzemyslowe: 'Drukarki etykiet Zebra > Drukarki półprzemysłowe',
  przemyslowe: 'Drukarki etykiet Zebra > Drukarki przemysłowe',
}

/** 952 = Artykuły biurowe > Sprzęt biurowy > Drukarki do etykiet (ta sama kategoria co w feedzie takmy) */
const KATEGORIA_DRUKAREK = '952'
/** 500106 = Elektronika > Drukowanie, kopiowanie, skanowanie i faksowanie > Drukarki, kopiarki i faksy.
    Drukarki kart nie są drukarkami etykiet, a taksonomia Google nie ma dla nich węższej kategorii */
const KATEGORIA_DRUKAREK_KART = '500106'
/** 254 = Elektronika > Komputery > Urządzenia przenośne (Handheld Devices) */
const KATEGORIA_TERMINALI = '254'

interface DbDrukarka {
  name: string
  slug: string
  description: string | null
  device_model: string | null
  image_urls: string[] | null
  attributes: { variants?: DeviceVariant[] } | null
}

async function ofertyDrukarek(supabaseUrl: string, supabaseKey: string) {
  const res = await fetch(
    `${supabaseUrl}/rest/v1/products?is_active=eq.true&product_type=in.(drukarka,terminal)` +
      `&select=name,slug,description,device_model,image_urls,attributes&order=name.asc`,
    { headers: { apikey: supabaseKey }, cache: 'no-store' }
  )
  if (!res.ok) throw new Error(`Supabase ${res.status} (drukarki)`)
  const drukarki: DbDrukarka[] = await res.json()

  const wszystkiePn = drukarki.flatMap((d) => (d.attributes?.variants || []).map((v) => v.pn))
  const stany = await pobierzStany(wszystkiePn)
  const klasy = new Map(MODELE_SKLEPU.map((m) => [m.slug, m.klasa]))

  const items: string[] = []
  let pominiete = 0

  for (const d of drukarki) {
    // Zdjęcie przypisane do wersji (zestaw startowy: drukarka, taśma, karty) nie trafia do
    // ofert samej drukarki — pokazywałoby rzeczy, których w jej pudełku nie ma
    const zdjeciaWersji = new Set((d.attributes?.variants || []).map((v) => v.zdjecie).filter(Boolean))
    const terminalModel = terminalsCatalog.find((t) => t.slug === d.slug)
    const zdjecia = [
      ...(terminalModel?.images || []),
      trescKarty(d.slug)?.zdjecieGlowne,
      ...(d.image_urls || []),
    ]
      .filter((s): s is string => !!s)
      .filter((s, i, a) => a.indexOf(s) === i)
      .filter((s) => !zdjeciaWersji.has(s))
    if (zdjecia.length === 0) {
      pominiete += d.attributes?.variants?.length || 0
      continue
    }
    const klasa = klasy.get(d.slug)
    const kartowa = deviceUrl(d.slug).startsWith('/sklep/drukarki-kart-zebra/')
    const terminalowa = isTerminalSlug(d.slug)
    const opisModelu = terminalowa
      ? terminalContent(d.slug).short_description
      : stripHtml(d.description || d.name)

    for (const v of d.attributes?.variants || []) {
      const stan = stanDlaPN(stany, v.pn)
      const naStanie = !!stan && (stan.stockPL > 0 || stan.stockEU > 0)
      const tylkoWDostawie = !!stan && !naStanie && stan.inDelivery > 0
      if (!stan || !(stan.brutto > 0) || tylkoWDostawie) {
        pominiete++
        continue
      }

      // „Drukarka etykiet Zebra ZD230t, 203 dpi, USB, z odklejakiem (ZD23042-31EG00EZ)”
      const dpi = v.cechy?.['Rozdzielczość']
      const czesci = [d.name, dpi && !v.label.includes('dpi') ? dpi : null, v.label].filter(Boolean)
      const tytul = `${czesci.join(', ')} (${v.pn})`
      const opis = truncate(`${opisModelu} Wersja: ${v.label} (${v.pn}).`, 4900)
      // deviceUrl: drukarki kart mają własną ścieżkę /sklep/drukarki-kart-zebra/ — pod
      // /sklep/drukarki-etykiet/ trafiały na przekierowanie (wcześniej na duplikat strony)
      const link = `${SITE_URL}${deviceUrl(d.slug)}?pn=${encodeURIComponent(v.pn)}`
      // Oferta zestawu startowego otwiera się zdjęciem całego pudełka — Google zaleca, by
      // tytuł, opis i zdjęcie opisywały cały zestaw. `is_bundle` celowo pominięte: QuikCard
      // to zestaw producenta z własnym PN i GTIN, a Google każe go wtedy nie podawać.
      const zdjeciaOferty = v.zdjecie ? [v.zdjecie, ...zdjecia] : zdjecia

      const lines = [
        '    <item>',
        `      <g:id>${escapeXml(v.pn)}</g:id>`,
        `      <title>${escapeXml(truncate(tytul, 150))}</title>`,
        `      <description>${escapeXml(opis)}</description>`,
        `      <link>${escapeXml(link)}</link>`,
        `      <g:image_link>${escapeXml(SITE_URL + zdjeciaOferty[0])}</g:image_link>`,
        ...zdjeciaOferty.slice(1, 11).map((z) => `      <g:additional_image_link>${escapeXml(SITE_URL + z)}</g:additional_image_link>`),
        `      <g:price>${stan.brutto.toFixed(2)} PLN</g:price>`,
        `      <g:availability>${naStanie ? 'in_stock' : 'out_of_stock'}</g:availability>`,
        `      <g:brand>Zebra</g:brand>`,
        `      <g:mpn>${escapeXml(v.pn)}</g:mpn>`,
        // Wszystkie kody modelu (do 10) — Google łączy ofertę z produktem po dowolnym z nich
        ...gtinyDlaPN(v.pn).filter(isValidGtin).map((g) => `      <g:gtin>${g}</g:gtin>`),
        `      <g:condition>new</g:condition>`,
        `      <g:item_group_id>${escapeXml(d.device_model || d.slug)}</g:item_group_id>`,
        `      <g:google_product_category>${terminalowa ? KATEGORIA_TERMINALI : kartowa ? KATEGORIA_DRUKAREK_KART : KATEGORIA_DRUKAREK}</g:google_product_category>`,
      ]
      if (klasa) lines.push(`      <g:product_type>${escapeXml(KLASA_ETYKIETA[klasa])}</g:product_type>`)
      else if (kartowa) lines.push(`      <g:product_type>Drukarki kart Zebra</g:product_type>`)
      else if (terminalowa) lines.push(`      <g:product_type>Terminale mobilne Zebra</g:product_type>`)
      lines.push('    </item>')
      items.push(lines.join('\n'))
    }
  }
  return { items, pominiete }
}

export async function GET() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!supabaseUrl || !supabaseKey) {
    return NextResponse.json({ error: 'Brak konfiguracji Supabase' }, { status: 500 })
  }

  const typeFilter = FEED_PRODUCT_TYPES.join(',')
  const res = await fetch(
    `${supabaseUrl}/rest/v1/products?is_active=eq.true&product_type=in.(${typeFilter})` +
      `&select=name,slug,price_brutto,price,vat_rate,description,image_url,stock,is_active,sku,product_type,device_model,resolution_dpi,manufacturer,ean` +
      `&order=product_type.asc,name.asc`,
    {
      headers: { apikey: supabaseKey },
      cache: 'no-store',
    }
  )
  if (!res.ok) {
    return NextResponse.json({ error: `Supabase ${res.status}` }, { status: 502 })
  }
  const products: DbProduct[] = await res.json()

  let drukarki: Awaited<ReturnType<typeof ofertyDrukarek>>
  try {
    drukarki = await ofertyDrukarek(supabaseUrl, supabaseKey)
  } catch (e) {
    // Bez drukarek nie publikujemy częściowego feedu — Merchant Center usunąłby ich oferty
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Błąd drukarek' }, { status: 502 })
  }

  const items: string[] = [...drukarki.items]
  let skipped = drukarki.pominiete

  for (const p of products) {
    const brutto = p.price_brutto ?? (p.price != null ? p.price * (1 + (p.vat_rate ?? 23) / 100) : null)
    if (!p.sku || !brutto || brutto <= 0) {
      skipped++
      continue
    }

    const imagePath =
      p.image_url ||
      getProductFallbackImage(p.product_type, p.device_model, p.resolution_dpi, p.sku)
    if (!imagePath) {
      skipped++
      continue
    }

    const link = `${SITE_URL}${getProductUrl({ slug: p.slug, product_type: p.product_type, device_model: p.device_model ?? '' })}`
    const description = truncate(stripHtml(p.description || p.name), 4900)
    const availability = (p.stock ?? 0) > 0 ? 'in_stock' : 'out_of_stock'

    const lines = [
      '    <item>',
      `      <g:id>${escapeXml(p.sku)}</g:id>`,
      `      <title>${escapeXml(truncate(p.name, 150))}</title>`,
      `      <description>${escapeXml(description)}</description>`,
      `      <link>${escapeXml(link)}</link>`,
      `      <g:image_link>${escapeXml(SITE_URL + imagePath)}</g:image_link>`,
      `      <g:price>${brutto.toFixed(2)} PLN</g:price>`,
      `      <g:availability>${availability}</g:availability>`,
      `      <g:brand>${escapeXml(p.manufacturer || 'Zebra')}</g:brand>`,
      `      <g:mpn>${escapeXml(p.sku)}</g:mpn>`,
      `      <g:condition>new</g:condition>`,
    ]
    if (isValidGtin(p.ean)) lines.push(`      <g:gtin>${escapeXml(p.ean)}</g:gtin>`)
    const productTypeLabel = PRODUCT_TYPE_LABELS[p.product_type]
    if (productTypeLabel) lines.push(`      <g:product_type>${escapeXml(productTypeLabel)}</g:product_type>`)
    const googleCategory = GOOGLE_CATEGORIES[p.product_type]
    if (googleCategory) lines.push(`      <g:google_product_category>${escapeXml(googleCategory)}</g:google_product_category>`)
    lines.push('    </item>')
    items.push(lines.join('\n'))
  }

  // Akcesoria TC201 mają własne karty. Nie publikujemy niepotwierdzonych cen
  // ani ofert tylko w dostawie bez znanej daty wysyłki.
  for (const accessory of await terminalAccessories()) {
    if (!(accessory.brutto > 0) || (accessory.stockPL + accessory.stockEU === 0 && accessory.inDelivery > 0)) continue
    if (items.some(item => item.includes(`<g:id>${escapeXml(accessory.sku)}</g:id>`))) continue
    items.push([
      '    <item>', `<g:id>${escapeXml(accessory.sku)}</g:id>`, `<title>${escapeXml(truncate(accessory.name, 150))}</title>`,
      `<description>${escapeXml(truncate([accessory.description, ...accessory.facts].join(' '), 4900))}</description>`,
      `<link>${escapeXml(SITE_URL + accessory.url)}</link>`, `<g:image_link>${escapeXml(SITE_URL + accessory.image)}</g:image_link>`,
      `<g:price>${accessory.brutto.toFixed(2)} PLN</g:price>`, `<g:availability>${accessory.stockPL + accessory.stockEU > 0 ? 'in_stock' : 'out_of_stock'}</g:availability>`,
      `<g:brand>${escapeXml(accessory.brand)}</g:brand>`, `<g:mpn>${escapeXml(accessory.sku)}</g:mpn>`, '<g:condition>new</g:condition>',
      `<g:product_type>Akcesoria do terminali mobilnych &gt; ${escapeXml(accessory.group)}</g:product_type>`, '    </item>',
    ].join('\n'))
  }

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">',
    '  <channel>',
    '    <title>serwis-zebry.pl — terminale mobilne, drukarki etykiet i części Zebra</title>',
    `    <link>${SITE_URL}/sklep</link>`,
    '    <description>Terminale mobilne, drukarki etykiet i kart Zebra oraz oryginalne części zamienne i akcesoria</description>',
    items.join('\n'),
    '  </channel>',
    '</rss>',
  ].join('\n')

  return new NextResponse(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'X-Items': String(items.length),
      'X-Skipped': String(skipped),
    },
  })
}
