/** Run actual MCP SDK calls; only synthetic review prompts are written to disk. */
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import {createServer} from 'node:http'
import {writeFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {createHandler} from '../src/http.mjs'
import cases from '../data/review-cases.json' with {type:'json'}
let server
let endpoint=process.argv[2]
if(!endpoint){
 let handler
 server=createServer((req,res)=>handler(req,res))
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 const host=`127.0.0.1:${server.address().port}`
 handler=createHandler({allowedHosts:[host]})
 endpoint=`http://${host}/mcp`
}
const client=new Client({name:'takma-public-release-check',version:'1.0.0'})
try{
 await client.connect(new StreamableHTTPClientTransport(new URL(endpoint)))
 const tools=(await client.listTools()).tools
 assert.deepEqual(tools.map(t=>t.name).sort(),['diagnose_printer','find_video_tutorials'])
 const results=[]
 for(const item of cases){
  const raw=await client.callTool({name:item.tools_triggered,arguments:item.arguments})
  assert.ok(!raw.isError,`${item.id}: tool returned error`)
  const result=raw.structuredContent
  if(item.expectedStatus) assert.equal(result.status,item.expectedStatus,item.id)
  if(item.contains) assert.ok(JSON.stringify(result).includes(item.contains),`${item.id}: missing evidence`)
  if(item.minimumVideos) assert.ok(result.videos.length>=item.minimumVideos,`${item.id}: missing videos`)
  if(item.videoId) assert.ok(result.videos.some(v=>v.videoId===item.videoId),`${item.id}: wrong video`)
  if(item.emptyGuidance){assert.deepEqual(result.guidance,[]);assert.deepEqual(result.videos,[]);assert.deepEqual(result.sources,[])}
  results.push({...item,result,passed:true})
  console.log(`${item.id}: PASS ${item.tools_triggered} ${result.status??`${result.videos.length} videos`}`)
 }
 const report={version:'1.0.0',checkedAt:new Date().toISOString(),endpoint:process.argv[2]??'local isolated server',method:'Actual MCP SDK handshake and calls; synthetic review prompts. This records tool responses, not ChatGPT wording or physical printer outcomes.',tools:tools.map(t=>({name:t.name,annotations:t.annotations,inputSchema:t.inputSchema})),cases:results}
 const path=new URL('../public/review/results.json',import.meta.url)
 await mkdir(new URL('../public/review/',import.meta.url),{recursive:true})
 await writeFile(path,JSON.stringify(report,null,2)+'\n')
}finally{await client.close();if(server)await new Promise(resolve=>server.close(resolve))}
