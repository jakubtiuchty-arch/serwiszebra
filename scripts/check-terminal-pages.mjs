import fs from 'node:fs'
import assert from 'node:assert/strict'
const base=process.env.CHECK_BASE||'http://localhost:3003'
const read=p=>JSON.parse(fs.readFileSync(p))
const terminals=read('lib/terminals.json'),catalog=read('lib/terminal-accessories.json'),models=read('lib/terminal-accessory-models.json')
const names=['TC501','TC701','TC53e','TC58e','MC3400','MC3450']
const stock=read(process.env.TERMINAL_STOCK_FILE||'/tmp/six-stock.json')
const report={base,models:[],accessories:[],instructions:[]}
for(const terminal of terminals){
 const {model,variants}=terminal,path='/sklep/terminale-mobilne/'+terminal.slug
 const r=await fetch(base+path,{signal:AbortSignal.timeout(60000)}),html=await r.text();assert.equal(r.status,200,path)
 const graphs=[...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].flatMap(m=>{const j=JSON.parse(m[1]);return j['@graph']||[j]})
 const group=graphs.find(x=>x['@type']==='ProductGroup');assert(group);assert.equal(group.productGroupID,model);assert.equal(group.hasVariant.length,variants.length)
 for(const v of variants){
  const schema=group.hasVariant.find(x=>x.sku===v.pn);assert(schema,v.pn)
  const verified=stock.find(s=>s.pn===v.pn)
  if(!names.includes(model))assert(Number(schema.offers?.price)>0,'Brak ceny starszego modelu '+v.pn)
  if(verified?.live_price>0)assert(Number(schema.offers?.price)>0,'Brak ceny w SSR '+v.pn)
  if(verified && !verified.live_price)assert(!schema.offers,'Zastępcza cena '+v.pn)
  if(schema.offers)assert(Number(schema.offers.price)>0)
 }
 assert.equal(graphs.find(x=>x['@type']==='FAQPage').mainEntity.length,10)
 for(const sku of models[model]){const a=catalog.find(a=>a.sku===sku);assert(html.includes(a.url),model+' '+sku)}
 assert(html.includes('https://www.serwis-zebry.pl'+path),'Canonical '+model)
 assert(!html.includes('{PRICE_SNIPPET}'))
 report.models.push({model,status:r.status,variants:variants.length,accessories:models[model].length,priced:group.hasVariant.filter(v=>v.offers).length})
}
const skus=[...new Set(names.flatMap(m=>models[m]))];let i=0
await Promise.all(Array.from({length:4},async()=>{while(i<skus.length){const sku=skus[i++],a=catalog.find(a=>a.sku===sku);try{const r=await fetch(base+a.url,{signal:AbortSignal.timeout(60000)}),html=await r.text(),canonical=html.match(/<link[^>]*rel="canonical"[^>]*href="([^"]+)"/)?.[1];const valid=r.status===200&&canonical==='https://www.serwis-zebry.pl'+a.url&&html.includes(sku);report.accessories.push({sku,status:r.status,canonical,valid});}catch(e){report.accessories.push({sku,valid:false,error:String(e)})}}}))
for(const m of names){const path='/instrukcje/zebra-'+m.toLowerCase(),r=await fetch(base+path,{signal:AbortSignal.timeout(60000)});report.instructions.push({model:m,status:r.status});assert.equal(r.status,200,path)}
const r=await fetch(base+'/sklep/terminale-mobilne'),html=await r.text();assert.equal(r.status,200)
for(const t of terminals)assert(html.includes('/sklep/terminale-mobilne/'+t.slug),t.slug)
const categoryGraphs=[...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].flatMap(m=>{const j=JSON.parse(m[1]);return j['@graph']||[j]})
assert.equal(categoryGraphs.find(x=>x['@type']==='ItemList').itemListElement.length,Number(process.env.EXPECT_CATEGORY_MODELS || terminals.length),'Niepełna lista kart kategorii')
assert(!/od 0[,.]00/.test(html),'Zerowa cena na kategorii')
fs.writeFileSync('output/terminals-six-2026-12-06/http-'+(base.includes('localhost')?'local':'production')+'.json',JSON.stringify(report,null,2))
const failed=report.accessories.filter(x=>!x.valid);console.log(JSON.stringify({models:report.models,accessories:report.accessories.length,failed,instructions:report.instructions},null,2));assert.equal(failed.length,0)
