import fs from 'node:fs'
import assert from 'node:assert/strict'
const read = p => JSON.parse(fs.readFileSync(p))
const terminals = read('lib/terminals.json')
const accessories = read('lib/terminal-accessories.json')
const models = read('lib/terminal-accessory-models.json')
const urls = read('lib/terminal-accessory-urls.json')
assert.equal(new Set(accessories.map(a=>a.sku)).size, accessories.length, 'Powielony SKU')
for (const terminal of terminals) {
  const counts = { TC201:[13,95], TC22:[7,91], TC27:[7,91], TC501:[15,101], TC701:[12,70], TC53e:[6,88], TC58e:[8,91], MC3400:[28,48], MC3450:[22,48] }
  const [expected, expectedAccessories] = counts[terminal.model]
  assert.equal(terminal.variants.length, expected)
  assert.equal(new Set(terminal.variants.map(v=>v.pn)).size, expected)
  for (const image of terminal.images) assert(fs.existsSync('public'+image), image)
  for (const variant of terminal.variants) for (const field of ['Łączność','Skaner','Pamięć','Bateria','Opcje']) assert(variant.cechy[field], variant.pn+' '+field)
  const skus=models[terminal.model];assert.equal(skus.length,expectedAccessories)
  assert.equal(new Set(skus).size,skus.length)
  for(const sku of skus){const a=accessories.find(a=>a.sku===sku);assert(a,sku);assert(fs.existsSync('public'+a.image),a.image);assert(a.description&&a.facts.length,sku);if(!a.existing)assert.equal(urls[a.slug],a.url)}
}
const tc22 = terminals.find(t=>t.model==='TC22')
assert(tc22.variants.every(v=>v.cechy['Łączność']==='Wi-Fi 6/6E'))
assert(tc22.variants.every(v=>!v.cechy.Opcje.includes('Hot swap')))
const tc201Only = models.TC201.filter(s=>!models.TC22.includes(s))
assert(tc201Only.includes('SG-TCVT-BOOT-01'))
assert(!models.TC22.includes('CRD-TCVTB-1D'))
const tc27 = terminals.find(t=>t.model==='TC27')
assert(tc27.variants.every(v=>v.cechy['Łączność']==='5G + Wi-Fi 6/6E'))
assert.deepEqual(new Set(models.TC22),new Set(models.TC27),'Różne listy akcesoriów TC22 i TC27')
assert(tc27.variants.some(v=>v.pn==='WCMTB-T27B8ABE8-A6' && v.cechy.Bateria==='5200 mAh' && v.cechy.Pamięć==='8/128 GB'))
console.log('OK: '+terminals.length+' modeli, '+terminals.reduce((n,t)=>n+t.variants.length,0)+' wariantów; zgodne SKU, zdjęcia i adresy wszystkich akcesoriów')

for (const model of ['TC501','TC701','TC53e','TC58e','MC3400','MC3450']) {
  const t=terminals.find(t=>t.model===model)
  const c=read('lib/terminal-'+model.toLowerCase()+'-content.json')
  assert.equal(c.faq.length,10)
  assert.equal(c.features.length,6)
  assert(c.specs.length >= 15)
  for(const f of c.features) assert(fs.existsSync('public'+f.obraz),f.obraz)
  if(model.startsWith('MC')) assert(t.variants.every(v=>v.cechy.Obudowa && v.cechy.Klawiatura))
}
assert(terminals.find(t=>t.model==='TC53e').variants.every(v=>!v.pn.startsWith('TC530R')))
assert(terminals.find(t=>t.model==='MC3450').variants.every(v=>v.cechy['Łączność'].startsWith('5G')))
