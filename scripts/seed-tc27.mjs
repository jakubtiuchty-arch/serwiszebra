import fs from 'node:fs'
import dotenv from 'dotenv'
dotenv.config({ path: '.env.local', quiet: true })
const model = JSON.parse(fs.readFileSync('lib/terminals.json')).find(item => item.model === 'TC27')
const content = JSON.parse(fs.readFileSync('lib/terminal-tc27-content.json'))
const skus = JSON.parse(fs.readFileSync('lib/terminal-accessory-models.json')).TC27
const stock = JSON.parse(fs.readFileSync('/tmp/tc27-stock.json'))
const base = process.env.NEXT_PUBLIC_SUPABASE_URL + '/rest/v1/products'
const headers = { apikey: process.env.SUPABASE_SERVICE_ROLE_KEY, Authorization: 'Bearer ' + process.env.SUPABASE_SERVICE_ROLE_KEY, 'Content-Type': 'application/json', Prefer: 'return=representation' }
fs.mkdirSync('output/tc27-2026-12-05', { recursive: true })
const manifestPath = 'output/tc27-2026-12-05/publication.json'
const request = async (query, init) => { const r = await fetch(base + query, { ...init, headers }); if (!r.ok) throw new Error('Błąd bazy produktów: ' + r.status); return r.json() }
if (process.argv.includes('--activate')) {
  const manifest = JSON.parse(fs.readFileSync(manifestPath))
  const rows = await request('?id=eq.' + manifest.id + '&sku=eq.' + encodeURIComponent(manifest.sku), { method: 'PATCH', body: JSON.stringify({ is_active: true }) })
  if (rows.length !== 1) throw new Error('Nie opublikowano pojedynczego TC27')
  console.log('Opublikowano TC27; wszystkie 91 istniejących kart akcesoriów zachowano')
} else {
  if (!model.variants.every(v => stock.some(s => s.pn === v.pn && s.found && s.live_price > 0))) throw new Error('Wymagane potwierdzone ceny wszystkich PN terminala')
  const accessoryRows = []
  for (let i=0; i<skus.length; i+=35) accessoryRows.push(...await request('?select=id,sku,is_active&sku=in.(' + skus.slice(i,i+35).map(encodeURIComponent).join(',') + ')'))
  if (!skus.every(sku => accessoryRows.filter(row => row.sku === sku && row.is_active).length === 1)) throw new Error('Niekompletne albo powielone istniejące karty akcesoriów')
  const offers = stock.filter(s => model.variants.some(v => v.pn === s.pn)); const available=offers.filter(s => (s.stock_pl||0)+(s.stock_de||0)>0)
  const cheapest=[...(available.length ? available : offers)].sort((a,b)=>a.live_price-b.live_price)[0]
  const existing = await request('?select=id,sku,slug,meta_title,is_active&or=(slug.eq.zebra-tc27,sku.eq.'+encodeURIComponent(cheapest.pn)+')')
  let saved
  if (existing.length) {
    if (existing.length !== 1 || existing[0].slug !== model.slug || existing[0].meta_title !== content.title) throw new Error('Istniejąca karta TC27 wymaga sprawdzenia przed zmianą')
    saved=existing[0]
  } else {
    const rows = await request('', {method:'POST',body:JSON.stringify({name:model.name,slug:model.slug,sku:cheapest.pn,product_type:'terminal',device_model:'TC27',manufacturer:'Zebra',price:cheapest.live_price,price_brutto:cheapest.live_price_brutto,vat_rate:23,stock:(cheapest.stock_pl||0)+(cheapest.stock_de||0),is_active:false,image_url:model.images[0],image_urls:model.images,description:content.short_description,description_long:content.intro+'\n\n'+content.body,meta_title:content.title,meta_description:content.description,attributes:{klasa:'terminale',variants:model.variants}})})
    saved=rows[0]
  }
  fs.writeFileSync(manifestPath,JSON.stringify({id:saved.id,sku:saved.sku,model:'TC27',variants:7,accessories:91,accessoryIds:accessoryRows.map(({id,sku})=>({id,sku})),active:saved.is_active},null,2))
  console.log({model:'TC27',variants:7,reusedAccessories:accessoryRows.length,active:saved.is_active})
}
