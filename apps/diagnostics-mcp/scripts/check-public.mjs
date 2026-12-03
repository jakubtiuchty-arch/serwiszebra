/** Public release checks; synthetic requests only, no cookies or credentials. */
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import {PUBLIC_ORIGIN,LEGACY_PUBLIC_HOST,VERSION} from '../src/config.mjs'
import cases from '../data/review-cases.json' with {type:'json'}
const checks=[]
async function check(name,callback){await callback();checks.push({name,passed:true});console.log(`PASS ${name}`)}
const headPaths=['/','/privacy','/terms','/support','/review','/assets/site.css','/assets/icon.png','/review/results.json','/review/demo.mp4']
await Promise.all(headPaths.map(path=>check(`public ${path}`,async()=>{
 const response=await fetch(PUBLIC_ORIGIN+path,{method:'HEAD'})
 assert.equal(response.status,200)
 assert.equal(response.headers.get('x-content-type-options'),'nosniff')
 assert.ok(response.headers.get('content-security-policy').includes("frame-ancestors 'none'"))
 if(path.endsWith('.mp4'))assert.match(response.headers.get('content-type'),/video\/mp4/)
})))
await check('health status and method bounds',async()=>{
 assert.deepEqual(await (await fetch(PUBLIC_ORIGIN+'/healthz')).json(),{status:'ok',version:VERSION})
 assert.equal((await fetch(PUBLIC_ORIGIN+'/healthz',{method:'POST'})).status,405)
})
await check('video range requests',async()=>{
 const response=await fetch(PUBLIC_ORIGIN+'/review/demo.mp4',{headers:{Range:'bytes=0-1023'}})
 assert.equal(response.status,206)
 assert.equal((await response.arrayBuffer()).byteLength,1024)
})
const headers={'Content-Type':'application/json',Accept:'application/json, text/event-stream'}
await check('MCP rejects GET, foreign origin, bad media, oversized body and unknown fields',async()=>{
 const url=PUBLIC_ORIGIN+'/mcp'
 assert.equal((await fetch(url)).status,405)
 assert.equal((await fetch(url,{method:'POST',headers:{...headers,Origin:'https://attacker.example'},body:'{}'})).status,403)
 assert.equal((await fetch(url,{method:'POST',headers:{'Content-Type':'text/plain'},body:'{}'})).status,415)
 assert.equal((await fetch(url,{method:'POST',headers,body:'x'.repeat(16*1024+1)})).status,413)
 assert.equal((await fetch(url,{method:'POST',headers,body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'diagnose_printer',arguments:{symptoms:'kalibracja',sql:'SELECT * FROM repair_requests'}}})})).status,400)
})
await check('no portal/database/import/secret routes and no invented domain challenge',async()=>{
 for(const path of ['/api/test-db','/api/upload-manual','/.env','/api/admin/manuals/sync','/.well-known/openai-apps-challenge'])
  assert.equal((await fetch(PUBLIC_ORIGIN+path,{method:'HEAD'})).status,404,path)
})
for(const endpoint of [PUBLIC_ORIGIN+'/mcp',`https://${LEGACY_PUBLIC_HOST}/mcp`]){
 await check(`SDK handshake and 8 cases ${endpoint}`,async()=>{
  const client=new Client({name:'takma-public-verification',version:VERSION})
  try{
   await client.connect(new StreamableHTTPClientTransport(new URL(endpoint)))
   const tools=(await client.listTools()).tools
   assert.equal(tools.length,2)
   for(const tool of tools){
    assert.deepEqual(tool.annotations,{readOnlyHint:true,destructiveHint:false,openWorldHint:false,idempotentHint:true})
    assert.deepEqual(tool._meta?.securitySchemes,[{type:'noauth'}])
   }
   for(const c of cases){
    const raw=await client.callTool({name:c.tools_triggered,arguments:c.arguments})
    assert.ok(!raw.isError,c.id)
    const result=raw.structuredContent
    if(c.expectedStatus)assert.equal(result.status,c.expectedStatus,c.id)
    if(c.contains)assert.ok(JSON.stringify(result).includes(c.contains),c.id)
    if(c.minimumVideos)assert.ok(result.videos.length>=c.minimumVideos,c.id)
    if(c.videoId)assert.ok(result.videos.some(v=>v.videoId===c.videoId),c.id)
    if(c.emptyGuidance){assert.deepEqual(result.guidance,[]);assert.deepEqual(result.sources,[]);assert.deepEqual(result.videos,[])}
   }
  }finally{await client.close()}
 })
}
const output=new URL('../../../output/releases/zebra-diagnostics-1.0.0/public-verification.json',import.meta.url)
await mkdir(new URL('./',output),{recursive:true})
await writeFile(output,JSON.stringify({version:VERSION,checkedAt:new Date().toISOString(),origin:PUBLIC_ORIGIN,checks},null,2)+'\n')
