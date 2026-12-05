import fs from 'node:fs'
import assert from 'node:assert/strict'
const read = p => JSON.parse(fs.readFileSync(p))
const terminals = read('lib/terminals.json')
const accessories = read('lib/terminal-accessories.json')
const models = read('lib/terminal-accessory-models.json')
const urls = read('lib/terminal-accessory-urls.json')
assert.equal(new Set(accessories.map(a=>a.sku)).size, accessories.length, 'Powielony SKU')
for (const terminal of terminals) {
  const expected = terminal.model === 'TC22' ? 7 : 13
  assert.equal(terminal.variants.length, expected)
  assert.equal(new Set(terminal.variants.map(v=>v.pn)).size, expected)
  for (const image of terminal.images) assert(fs.existsSync('public'+image), image)
  for (const variant of terminal.variants) for (const field of ['Łączność','Skaner','Pamięć','Bateria','Opcje']) assert(variant.cechy[field], variant.pn+' '+field)
  const skus=models[terminal.model];assert.equal(skus.length,terminal.model==='TC22'?91:95)
  assert.equal(new Set(skus).size,skus.length)
  for(const sku of skus){const a=accessories.find(a=>a.sku===sku);assert(a,sku);assert(fs.existsSync('public'+a.image),a.image);assert(a.description&&a.facts.length,sku);if(!a.existing)assert.equal(urls[a.slug],a.url)}
}
const tc22 = terminals.find(t=>t.model==='TC22')
assert(tc22.variants.every(v=>v.cechy['Łączność']==='Wi-Fi 6/6E'))
assert(tc22.variants.every(v=>!v.cechy.Opcje.includes('Hot swap')))
const tc201Only = models.TC201.filter(s=>!models.TC22.includes(s))
assert(tc201Only.includes('SG-TCVT-BOOT-01'))
assert(!models.TC22.includes('CRD-TCVTB-1D'))
console.log('OK: 2 modele, 20 wariantów, 95 akcesoriów TC201, 91 akcesoriów TC22; unikalne SKU, zgodne zdjęcia i adresy')
