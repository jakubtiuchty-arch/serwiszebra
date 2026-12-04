import fs from 'node:fs'
import dotenv from 'dotenv'
dotenv.config({ path: '.env.local', quiet: true })

const catalog = JSON.parse(fs.readFileSync('lib/terminals.json', 'utf8'))
const content = JSON.parse(fs.readFileSync('lib/terminal-content.json', 'utf8'))
const headers = { apikey: process.env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`, 'Content-Type': 'application/json', Prefer: 'return=representation' }
const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL + '/rest/v1/products'
const activate = process.argv.includes('--activate')

for (const model of catalog) {
  const query = baseUrl + '?slug=eq.' + encodeURIComponent(model.slug)
  const existingResponse = await fetch(query + '&select=id,is_active', { headers })
  if (!existingResponse.ok) throw new Error('Nie można sprawdzić istniejącego produktu')
  const existing = await existingResponse.json()
  if (activate) {
    if (existing.length !== 1) throw new Error('Brak pojedynczego przygotowanego produktu: ' + model.slug)
    const response = await fetch(query, { method: 'PATCH', headers, body: JSON.stringify({ is_active: true }) })
    if (!response.ok) throw new Error(await response.text())
    console.log(model.slug, 'aktywny')
    continue
  }
  if (existing.length) {
    console.log(model.slug, 'istnieje; bez nadpisania')
    continue
  }
  const stock = JSON.parse(fs.readFileSync('/tmp/tc201-stock.json', 'utf8'))
  if (!model.variants.every(variant => stock.some(offer => offer.pn === variant.pn && offer.found && offer.live_price > 0))) throw new Error('Nie wszystkie warianty mają potwierdzony PN i cenę')
  const available = stock.filter(offer => offer.stock_pl + offer.stock_de > 0)
  const cheapest = [...(available.length ? available : stock)].sort((a, b) => a.live_price - b.live_price)[0]
  const row = { name: model.name, slug: model.slug, sku: cheapest.pn, product_type: 'terminal', device_model: model.model, manufacturer: 'Zebra', price: cheapest.live_price, price_brutto: cheapest.live_price_brutto, vat_rate: 23, stock: (cheapest.stock_pl || 0) + (cheapest.stock_de || 0), is_active: false, image_url: model.images[0], image_urls: model.images, description: content.product.short_description, description_long: content.product.intro + '\n\n' + content.product.body, meta_title: content.product.title, meta_description: content.product.description, attributes: { klasa: 'terminale', variants: model.variants } }
  const response = await fetch(baseUrl, { method: 'POST', headers, body: JSON.stringify(row) })
  if (!response.ok) throw new Error(await response.text())
  const saved = await response.json()
  console.log(model.slug, saved[0].id, model.variants.length, 'wariantów; nieaktywny')
}
