import { test } from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {runInNewContext} from 'node:vm'
const require=createRequire(import.meta.url)
const ts=require('typescript')
const {NextResponse}=require('next/server')
const root=new URL('../../',import.meta.url)
function load(path,stubs={}) {
 const source=readFileSync(new URL(path,root),'utf8')
 const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
 const exports={}
 runInNewContext(js,{exports,require:name=>{
  if(name in stubs)return stubs[name]
  if(name==='next/server')return {NextResponse}
  if(name==='@/lib/manual-ingestion/chunks')return load('lib/manual-ingestion/chunks.ts')
  if(name==='@supabase/supabase-js'||name==='@/lib/supabase/server')return {createClient:()=>{throw Error('Database access before authorization')}}
  if(name==='openai')return class {constructor(){throw Error('Model access before authorization')}}
  throw Error(`Unexpected dependency ${name}`)
 },process:{env:{}},console:{log(){},error(){}},Buffer,TextDecoder,Request,Response},{timeout:2000})
 return exports
}
const routes=[
 ['app/api/upload-manual/route.ts','POST'],['app/api/upload-manual-text/route.ts','POST'],
 ['app/api/admin/manuals/sync/route.ts','POST'],['app/api/admin/manuals/sync/route.ts','GET'],
 ['app/api/test-db/route.ts','GET'],['app/api/test-rag/route.ts','POST'],
 ['app/api/test-embedding/route.ts','GET'],['app/api/test-supabase/route.ts','GET'],
]
for(const [path,method] of routes) for(const status of [401,403]) test(`${path} ${method}: ${status} before any body, database or model access`,async()=>{
 let checks=0
 const denied=NextResponse.json({error:'Denied'},{status})
 const route=load(path,{'@/lib/admin-auth':{requireAdmin:async()=>{checks++;return denied}}})
 const request=new Proxy({}, {get(){throw Error('Body or headers read before authorization')}})
 assert.equal(await route[method](request),denied)
 assert.equal(checks,1)
})
for(const path of ['app/api/clear-manuals/route.ts','app/api/setup-admin/route.ts']) test(`${path} is retired without loading privileged dependencies`,async()=>{
 assert.equal((await load(path).GET()).status,410)
})
for(const scenario of [{user:null,role:null,want:401},{user:{id:'test'},role:'user',want:403},{user:{id:'test'},role:'admin',want:null}]) test(`admin gate validates identity and role (${scenario.want??'allowed'})`,async()=>{
 const client={auth:{getUser:async()=>({data:{user:scenario.user},error:null})},from:table=>{
  assert.equal(table,'profiles')
  return {select:()=>({eq:(key,id)=>{assert.equal(id,'test');return {single:async()=>({data:{role:scenario.role}})}}})}
 }}
 const auth=load('lib/admin-auth.ts',{'@/lib/supabase/server':{createClient:async()=>client}})
 assert.equal((await auth.requireAdmin())?.status??null,scenario.want)
})
test('PDF chunking terminates and preserves source content at boundaries',()=>{
 const {splitIntoChunks}=load('lib/manual-ingestion/chunks.ts')
 for(const length of [0,1,199,200,201,999,1000,1001,2500,200000]) {
  const text=Array.from({length},(_,i)=>String.fromCharCode(65+i%26)).join('')
  const chunks=splitIntoChunks(text)
  assert.ok(chunks.length<=Math.ceil(length/800))
  const reconstructed=chunks.map((chunk,i)=>i?chunk.slice(200):chunk).join('')
  assert.equal(reconstructed,text)
 }
 assert.throws(()=>splitIntoChunks('abc',100,100),/Invalid/)
})
test('dry-run partial cleanup cannot delete any record, and --only scopes cleanup',async()=>{
 const source=readFileSync(new URL('scripts/ingest-manuals.mjs',root),'utf8')
 const block=source.slice(source.indexOf('  const selectedFiles'),source.indexOf('  // Treści już zapisane'))
 for(const dry of [true,false]) {
  const deleted=[]
  const run=new Function('files','ONLY_PREFIX','partialFiles','DRY_RUN','supabase','console',`return (async()=>{${block}})()`)
  await run([{name:'ZD421.pdf'},{name:'ZT411.pdf'}],'ZD',new Set(['ZD421.pdf','ZT411.pdf','orphan.pdf']),dry,{from:()=>({delete:()=>({eq:async(_,v)=>deleted.push(v)})})},{log(){}})
  assert.deepEqual(deleted,dry?[]:['ZD421.pdf'])
 }
})
