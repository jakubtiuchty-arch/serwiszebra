import fs from 'node:fs'
import assert from 'node:assert/strict'
const read = p => JSON.parse(fs.readFileSync(p))
const terminals = read('lib/terminals.json')
const accessories = read('lib/terminal-accessories.json')
const models = read('lib/terminal-accessory-models.json')
const urls = read('lib/terminal-accessory-urls.json')
assert.equal(new Set(accessories.map(a=>a.sku)).size, accessories.length, 'Powielony SKU')
for (const terminal of terminals) {
  const expected = terminal.model === 'TC201' ? 13 : 7
  assert.equal(terminal.variants.length, expected)
  assert.equal(new Set(terminal.variants.map(v=>v.pn)).size, expected)
  for (const image of terminal.images) assert(fs.existsSync('public'+image), image)
  for (const variant of terminal.variants) for (const field of ['Łączność','Skaner','Pamięć','Bateria','Opcje']) assert(variant.cechy[field], variant.pn+' '+field)
  const skus=models[terminal.model];assert.equal(skus.length,terminal.model==='TC201'?95:91)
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
console.log('OK: 3 modele, 27 wariantów; 95 akcesoriów TC201, po 91 dla TC22 i TC27; zgodne SKU, zdjęcia i adresy')
