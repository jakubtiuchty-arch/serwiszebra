import fs from 'node:fs'
import assert from 'node:assert/strict'
import dotenv from 'dotenv'
dotenv.config({ path: '.env.local', quiet: true })
const read = p => JSON.parse(fs.readFileSync(p))
const names = ['TC501','TC701','TC53e','TC58e','MC3400','MC3450']
const terminals = read('lib/terminals.json').filter(t => names.includes(t.model))
const models = read('lib/terminal-accessory-models.json')
const skus = [...new Set(names.flatMap(m => models[m]))]
const accessories = read('lib/terminal-accessories.json').filter(a => skus.includes(a.sku))
const directory = 'output/terminals-six-2026-12-06'
fs.mkdirSync(directory, { recursive: true })
const manifestPath = directory + '/publication.json'
const base = process.env.NEXT_PUBLIC_SUPABASE_URL + '/rest/v1/products'
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!key || !process.env.NEXT_PUBLIC_SUPABASE_URL) throw new Error('Brak konfiguracji bazy')
const headers = { apikey:key, Authorization:'Bearer '+key, 'Content-Type':'application/json', Prefer:'return=representation' }
const request = async (q, init) => {const r=await fetch(base+q,{...init,headers});if(!r.ok)throw new Error('Błąd bazy produktów: '+r.status);return r.json()}
if (process.argv.includes('--activate')) {
  const manifest=read(manifestPath)
  assert.equal(manifest.models.length,6)
  for(const row of manifest.created) {
    const result=await request('?id=eq.'+row.id+'&sku=eq.'+encodeURIComponent(row.sku),{method:'PATCH',body:JSON.stringify({is_active:true})})
    assert.equal(result.length,1)
  }
  manifest.activated=true
  fs.writeFileSync(manifestPath,JSON.stringify(manifest,null,2))
  console.log({published:manifest.created.length,models:manifest.models,reused:manifest.existing.length})
} else {
  const stock=read(process.env.TERMINAL_STOCK_FILE || '/tmp/six-stock.json')
  assert.equal(terminals.length,6)
  assert.equal(accessories.length,230)
  for(const pn of [...terminals.flatMap(t=>t.variants.map(v=>v.pn)),...skus]) {
    const s=stock.find(s=>s.pn===pn)
    if(!s || typeof s.found!=='boolean')throw new Error('Brak kompletnego sprawdzenia PN '+pn)
  }
  const manifest=fs.existsSync(manifestPath)?read(manifestPath):{models:names,created:[],existing:[],activated:false}
  const save=()=>fs.writeFileSync(manifestPath,JSON.stringify(manifest,null,2))
  const insert=async row=>{
    const existing=await request('?select=*&or=(sku.eq.'+encodeURIComponent(row.sku)+',slug.eq.'+encodeURIComponent(row.slug)+')')
    if(existing.length){
      assert.equal(existing.length,1,'Kolizja SKU lub slug '+row.sku)
      assert.equal(existing[0].slug,row.slug)
      const owned=manifest.created.find(x=>x.id===existing[0].id)
      if(owned && !manifest.activated){
        assert.equal(existing[0].is_active,false,'Przygotowana karta jest już aktywna')
        const result=await request('?id=eq.'+owned.id+'&is_active=eq.false',{method:'PATCH',body:JSON.stringify(row)})
        assert.equal(result.length,1);owned.sku=row.sku;save()
      } else assert.equal(existing[0].sku,row.sku)
      if(!manifest.created.some(x=>x.id===existing[0].id) && !manifest.existing.some(x=>x.id===existing[0].id)) {
        manifest.existing.push({id:existing[0].id,sku:existing[0].sku,slug:existing[0].slug,is_active:existing[0].is_active});save()
      }
      return
    }
    const [saved]=await request('',{method:'POST',body:JSON.stringify(row)})
    manifest.created.push({id:saved.id,sku:saved.sku,slug:saved.slug});save()
  }
  for(const t of terminals){
    const c=read('lib/terminal-'+t.model.toLowerCase()+'-content.json')
    const priced=stock.filter(s=>t.variants.some(v=>v.pn===s.pn)&&s.live_price>0)
    const available=priced.filter(s=>(s.stock_pl||0)+(s.stock_de||0)>0)
    const s=[...(available.length?available:priced)].sort((a,b)=>a.live_price-b.live_price)[0] || stock.find(s=>s.pn===t.variants[0].pn)
    await insert({name:t.name,slug:t.slug,sku:s.pn,product_type:'terminal',device_model:t.model,manufacturer:'Zebra',price:s.live_price||0,price_brutto:s.live_price_brutto||0,vat_rate:23,stock:(s.stock_pl||0)+(s.stock_de||0),is_active:false,image_url:t.images[0],image_urls:t.images,description:c.short_description,description_long:c.intro+'\n\n'+c.body,meta_title:c.title,meta_description:c.description,attributes:{klasa:'terminale',variants:t.variants}})
  }
  const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
  for(const a of accessories){
    const s=stock.find(s=>s.pn===a.sku)
    const compatible=Object.entries(models).filter(([,pns])=>pns.includes(a.sku)).map(([m])=>m)
    const descriptionLong='<p>'+esc(a.description)+'</p><ul>'+a.facts.map(f=>'<li>'+esc(f)+'</li>').join('')+'</ul><p>Kompatybilność: '+esc(a.compatibility)+'</p>'+compatible.map(m=>'<p><a href="/sklep/terminale-mobilne/zebra-'+m.toLowerCase()+'#akcesoria">Akcesoria do Zebra '+m+'</a></p>').join('')
    await insert({sku:a.sku,slug:a.slug,name:a.name,product_type:a.product_type,device_model:compatible.join('/'),manufacturer:a.brand,price:s.live_price||0,price_brutto:s.live_price_brutto||0,vat_rate:23,stock:(s.stock_pl||0)+(s.stock_de||0),is_active:false,image_url:a.image,image_urls:[a.image],description:a.description,description_long:descriptionLong,compatible_models:compatible,meta_title:a.name+' — '+a.sku+' | TAKMA',meta_description:a.description,attributes:{terminal_accessory:true,grupa:a.group}})
  }
  save();console.log({prepared:manifest.created.length,reused:manifest.existing.length,active:false,variants:terminals.reduce((n,t)=>n+t.variants.length,0)})
}
