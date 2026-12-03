import { readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { runInNewContext } from 'node:vm'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import { normalize, detectTopic } from '../../../lib/diagnostics/core.mjs'
const require = createRequire(new URL('../../../package.json', import.meta.url))
const ts = require('typescript')
const root = new URL('../../../', import.meta.url)
const manualText = await readFile(new URL('lib/polish-manuals.ts', root), 'utf8')
const videoText = await readFile(new URL('app/poradniki-wideo/page.tsx', root), 'utf8')
const reviewText = await readFile(new URL('../data/calibration-review.json', import.meta.url), 'utf8')
const review = JSON.parse(reviewText)
const transpiled = ts.transpileModule(manualText, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
const sandbox = { exports: {} }
runInNewContext(transpiled, sandbox, { timeout: 5000 })
const manuals = sandbox.exports.polishManuals
const source = ts.createSourceFile('videos.tsx', videoText, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
let array
for (const statement of source.statements) if (ts.isVariableStatement(statement)) {
  for (const declaration of statement.declarationList.declarations) if (declaration.name.getText(source) === 'videos') array = declaration.initializer.getText(source)
}
if (!array) throw Error('Portal video catalog not found')
const videos = runInNewContext(`(${array})`, {}, { timeout: 1000 })
const topicsFor = t => {
  const n = normalize(t)
  const out=[]
  if (/kalibr|calibr/.test(n)) out.push('calibration')
  if (/tasm|ribbon|kalk/.test(n)) out.push('ribbon')
  if (/czysz|clean|konserw|jakosc wydruku/.test(n)) out.push('cleaning')
  if (/diod|led|swiatel/.test(n)) out.push('lights')
  if (/ladowanie (nosnik|etykiet)|zakladanie etykiet|nosniki/.test(n)) out.push('media')
  return out
}
const supported = ['zd421d','zd421t','zd220d','zd220t','zd230d','zd230t','zt411']
const models = supported.map(key => {
  const manual = manuals[key]
  if (!manual) throw Error(`Missing guide ${key}`)
  const sections=[]
  for (const section of manual.sections) {
    // User maintenance only: no reset, firmware, disassembly, electronics or parts replacement.
    if (!/kalibr|ladowanie|nosniki|tasm|konserwacja|czyszczenie/i.test(normalize(section.title))) continue
    for (const [index, raw] of section.content.split(/(?=^### )/m).entries()) {
      if (!raw.trim().startsWith('### ')) continue
      const lines=raw.trim().split('\n'); const title=lines[0].replace(/^#+\s*/, '')
      if (/reset|fabrycz|firmware|aktualiza|wymiana|demont|hasl|obcin|gilotyn|docisku/i.test(normalize(title))) continue
      const content=raw.trim().replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/^>.*📘.*$/gm,'').trim()
      const topics=topicsFor(section.title)
      if (!topics.length || content.length<100 || content.length>2400) continue
      if (/lutowan|plyt.{0,10}glown|rozbierz|zasilacz.{0,12}otw/i.test(normalize(content))) continue
      sections.push({id:`guide:${key}:${createHash('sha256').update(section.title+':'+index).digest('hex').slice(0,12)}`,title:`${manual.model} — ${title}`,topics,content})
    }
  }
  const checked = review.procedures.find(p => p.models.includes(key.toUpperCase()))
  if (!checked || checked.content.length > 2400 || !/^https:\/\/(docs|support)\.zebra\.com\//.test(checked.url)) throw Error(`Missing or invalid calibration review: ${key}`)
  const calibration = {id:`manufacturer:${key}:calibration`, title:`${manual.model} — ${checked.title}`,topics:['calibration'],content:checked.content,
    source:{type:'manufacturer_guide',publicUrl:checked.url,document:checked.document,reviewedAt:review.reviewedAt}}
  return {model:key.toUpperCase(),family:key.replace(/[dt]$/,'').toUpperCase(),url:`https://www.serwis-zebry.pl/instrukcje/zebra-${key}`,sourceDocument:manual.sourceDocument,sections,calibration}
})
const catalog=videos.map(v=>({videoId:v.youtubeId,title:v.title,
 models:[...new Set((`${v.title} ${v.tags.join(' ')}`.match(/\b(?:ZD|ZT|ZC|ZQ|GK|GX|GC)\d{3,4}(?:[dDtT])?\b/gi)??[]).map(x=>x.toUpperCase()))],
 topics:topicsFor(`${v.title} ${v.tags.join(' ')}`),primaryTopics:topicsFor(v.title),
})).filter(v=>v.models.some(m=>models.some(s=>s.model===m||s.family===m)))
if(catalog.some(v=>!/^[-\w]{11}$/.test(v.videoId))) throw Error('Invalid video ID')
const corpus={version:2,provenance:{repository:'jakubtiuchty-arch/serwiszebra',manualPath:'lib/polish-manuals.ts',videoPath:'app/poradniki-wideo/page.tsx',calibrationReviewPath:'apps/diagnostics-mcp/data/calibration-review.json',sourceSha256:createHash('sha256').update(manualText+videoText+reviewText).digest('hex'),reviewStatus:'pilot_technician_review_required'},models,videos:catalog}
const target=new URL('../data/knowledge.json',import.meta.url)
const data=JSON.stringify(corpus,null,2)+'\n'
if(process.argv.includes('--check')) {
 if(await readFile(target,'utf8')!==data) throw Error('Knowledge snapshot is stale: run npm run prepare:knowledge')
} else await writeFile(target,data)
console.log(JSON.stringify({models:models.length,sections:models.reduce((s,m)=>s+m.sections.length,0),videos:catalog.length,output:fileURLToPath(target)}))
