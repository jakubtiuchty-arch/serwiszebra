import fs from 'node:fs'
import dotenv from 'dotenv'
dotenv.config({ path: '.env.local', quiet: true })

const catalog = JSON.parse(fs.readFileSync('lib/terminal-accessories.json', 'utf8'))
const stock = JSON.parse(fs.readFileSync('/tmp/tc201-accessory-stock.json', 'utf8'))
const base = process.env.NEXT_PUBLIC_SUPABASE_URL + '/rest/v1/products'
const headers = { apikey: process.env.SUPABASE_SERVICE_ROLE_KEY, Authorization: 'Bearer ' + process.env.SUPABASE_SERVICE_ROLE_KEY, 'Content-Type': 'application/json', Prefer: 'return=representation' }
const activate = process.argv.includes('--activate')
const escape = text => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const get = async sku => {
  const response = await fetch(base + '?sku=eq.' + encodeURIComponent(sku) + '&select=*', { headers })
  if (!response.ok) throw new Error('Odczyt produktu: ' + response.status)
  return response.json()
}
const originals = []
for (const item of catalog) {
  const existing = await get(item.sku)
  if (existing.length > 1) throw new Error('Powielony SKU: ' + item.sku)
  const current = stock.find(row => row.pn === item.sku)
  if (!current || current.error && current.found !== false) throw new Error('Brak sprawdzenia PN: ' + item.sku)
  const descriptionLong = `<p>${escape(item.description)}</p><h3>Parametry i wyposażenie — ${escape(item.sku)}</h3><ul>${item.facts.map(fact => `<li>${escape(fact)}.</li>`).join('')}</ul><p><strong>Kompatybilność:</strong> ${escape(item.compatibility)}</p><p><a href="/sklep/terminale-mobilne/zebra-tc201#akcesoria">Wszystkie akcesoria do Zebra TC201</a></p>`
  if (activate) {
    if (existing.length !== 1) throw new Error('Brak przygotowanego produktu: ' + item.sku)
    originals.push(existing[0])
    fs.writeFileSync('/tmp/tc201-accessories-before-activation.json', JSON.stringify(originals, null, 2))
    const update = item.existing ? { name: item.name, image_url: item.image, image_urls: [item.image], description: item.description, description_long: descriptionLong,
      ...(item.product_type === 'akumulator' ? { device_model: 'TC22/TC27/TC201', compatible_models: ['TC22', 'TC27', 'TC201'] } : {}) } : { is_active: true }
    const response = await fetch(base + '?sku=eq.' + encodeURIComponent(item.sku), { method: 'PATCH', headers, body: JSON.stringify(update) })
    if (!response.ok) throw new Error(item.sku + ': ' + response.status)
  } else if (!existing.length) {
    // PN pochodzi z istniejącej karty TAKMA. Brak ceny dystrybutora oznacza
    // wycenę indywidualną; nie przenosimy cudzej ceny jako własnej oferty.
    const row = { sku: item.sku, slug: item.slug, name: item.name, product_type: item.product_type, device_model: 'TC201', manufacturer: item.brand,
      price: current.live_price > 0 ? current.live_price : 0, price_brutto: current.live_price_brutto > 0 ? current.live_price_brutto : 0, vat_rate: 23,
      stock: (current.stock_pl || 0) + (current.stock_de || 0), is_active: false, image_url: item.image, image_urls: [item.image],
      description: item.description, description_long: descriptionLong, compatible_models: ['TC201'],
      meta_title: `${item.name} (${item.sku}) | TAKMA`, meta_description: item.description, attributes: { terminal_accessory: true, grupa: item.group } }
    const response = await fetch(base, { method: 'POST', headers, body: JSON.stringify(row) })
    if (!response.ok) throw new Error(item.sku + ': ' + await response.text())
  }
}
if (activate) {
  fs.writeFileSync('/tmp/tc201-accessories-before-activation.json', JSON.stringify(originals, null, 2))
  const content = JSON.parse(fs.readFileSync('lib/terminal-content.json', 'utf8')).product
  const descriptionLong = content.intro + '\n\n' + content.body + '\n\n## Specyfikacja\n\n' + content.specs.map(row => `${row.name}: ${row.value}`).join('\n') + '\n\n## FAQ\n\n' + content.faq.map(row => `### ${row.question}\n\n${row.answer}`).join('\n\n')
  const response = await fetch(base + '?slug=eq.zebra-tc201', { method: 'PATCH', headers, body: JSON.stringify({ description_long: descriptionLong }) })
  if (!response.ok) throw new Error('Nie można zaktualizować opisu TC201')
}
console.log(catalog.length + (activate ? ' akcesoriów opublikowanych (istniejące karty zachowane)' : ' akcesoriów przygotowanych; nowe pozostają nieaktywne'))
