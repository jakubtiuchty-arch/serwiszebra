import fs from 'node:fs'
import dotenv from 'dotenv'
dotenv.config({ path: '.env.local', quiet: true })
const model = JSON.parse(fs.readFileSync('lib/terminals.json')).find(item => item.model === 'TC22')
const content = JSON.parse(fs.readFileSync('lib/terminal-tc22-content.json'))
const skus = JSON.parse(fs.readFileSync('lib/terminal-accessory-models.json')).TC22
const accessories = JSON.parse(fs.readFileSync('lib/terminal-accessories.json')).filter(item => skus.includes(item.sku))
const stock = JSON.parse(fs.readFileSync('/tmp/tc22-stock.json'))
const base = process.env.NEXT_PUBLIC_SUPABASE_URL + '/rest/v1/products'
const headers = { apikey: process.env.SUPABASE_SERVICE_ROLE_KEY, Authorization: 'Bearer ' + process.env.SUPABASE_SERVICE_ROLE_KEY, 'Content-Type': 'application/json', Prefer: 'return=representation' }
fs.mkdirSync('output/tc22-2026-12-05', { recursive: true })
const manifestPath = 'output/tc22-2026-12-05/publication.json'
const request = async (query, init) => { const r = await fetch(base + query, { ...init, headers }); if (!r.ok) throw new Error('Błąd bazy produktów: ' + r.status); return r.json() }
if (process.argv.includes('--activate')) {
  const manifest = JSON.parse(fs.readFileSync(manifestPath))
  for (const sku of manifest.createdSkus) await request('?sku=eq.' + encodeURIComponent(sku), { method: 'PATCH', body: JSON.stringify({ is_active: true }) })
  console.log('Opublikowano', manifest.createdSkus.length, 'nowych produktów TC22; istniejące karty zachowane')
} else {
  if (!model.variants.every(v => stock.some(s => s.pn === v.pn && s.found && s.live_price > 0))) throw new Error('Wymagane potwierdzone ceny wszystkich PN terminala')
  const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath)) : { createdSkus: [], existingSkus: [], model: 'TC22', variants: 7, accessories: 91 }
  const save = () => fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2))
  const insertIfMissing = async row => {
    const existing = await request('?sku=eq.' + encodeURIComponent(row.sku) + '&select=id,sku,slug,is_active')
    if (existing.length > 1) throw new Error('Powielony SKU ' + row.sku)
    if (existing.length) { if (!manifest.createdSkus.includes(row.sku) && !manifest.existingSkus.includes(row.sku)) manifest.existingSkus.push(row.sku); return }
    await request('', { method: 'POST', body: JSON.stringify(row) }); manifest.createdSkus.push(row.sku); save()
  }
  const offers = stock.filter(s => model.variants.some(v => v.pn === s.pn));const available=offers.filter(s => (s.stock_pl||0)+(s.stock_de||0)>0)
  const cheapest=[...(available.length ? available : offers)].sort((a,b)=>a.live_price-b.live_price)[0]
  await insertIfMissing({name:model.name,slug:model.slug,sku:cheapest.pn,product_type:'terminal',device_model:'TC22',manufacturer:'Zebra',price:cheapest.live_price,price_brutto:cheapest.live_price_brutto,vat_rate:23,stock:(cheapest.stock_pl||0)+(cheapest.stock_de||0),is_active:false,image_url:model.images[0],image_urls:model.images,description:content.short_description,description_long:content.intro+'\n\n'+content.body,meta_title:content.title,meta_description:content.description,attributes:{klasa:'terminale',variants:model.variants}})
  const escape = s => s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
  for (const a of accessories) {
    const offer=stock.find(s=>s.pn===a.sku);if(!offer)throw new Error('Brak sprawdzenia PN '+a.sku)
    const descriptionLong='<p>'+escape(a.description)+'</p><ul>'+a.facts.map(f=>'<li>'+escape(f)+'</li>').join('')+'</ul><p>Kompatybilność: '+escape(a.compatibility)+'</p><p><a href="'+content.path+'#akcesoria">Wszystkie akcesoria do Zebra TC22</a></p>'
    await insertIfMissing({sku:a.sku,slug:a.slug,name:a.name,product_type:a.product_type,device_model:'TC22/TC27',manufacturer:a.brand,price:offer.live_price>0?offer.live_price:0,price_brutto:offer.live_price_brutto>0?offer.live_price_brutto:0,vat_rate:23,stock:(offer.stock_pl||0)+(offer.stock_de||0),is_active:false,image_url:a.image,image_urls:[a.image],description:a.description,description_long:descriptionLong,compatible_models:['TC22','TC27'],meta_title:a.name+' — '+a.sku+' | TAKMA',meta_description:a.description,attributes:{terminal_accessory:true,grupa:a.group}})
  }
  save();console.log({prepared:manifest.createdSkus.length,reused:manifest.existingSkus.length,active:false})
}
