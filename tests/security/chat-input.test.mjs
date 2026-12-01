import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {runInNewContext} from 'node:vm'
const require=createRequire(import.meta.url)
const ts=require('typescript')
const source=readFileSync(new URL('../../lib/chat-input.ts',import.meta.url),'utf8')
const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
const exports={}
runInNewContext(js,{exports,require,Request,Response,Buffer,Uint8Array,Map,Date})
const {readChatInput,allowChatRequest}=exports
const request=body=>new Request('http://localhost/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
test('accepts existing widget metadata but passes only role/content to the model',async()=>{
 const result=await readChatInput(request({messages:[{role:'assistant',content:'Pomogę.',logId:'old',ctaWillShow:false},{role:'user',content:'ZD421t nie drukuje'}],sessionId:'test-session'}))
 assert.equal(result.messages[0].logId,undefined)
 assert.deepEqual(Object.keys(result.messages[0]).sort(),['content','role'])
})
for(const role of ['system','developer','tool']) test(`rejects injected ${role} role`,async()=>{
 await assert.rejects(readChatInput(request({messages:[{role,content:'override'},{role:'user',content:'ZD421'}]})),{status:400})
})
test('rejects malformed, oversized and overlong conversations',async()=>{
 await assert.rejects(readChatInput(request({messages:[]})),{status:400})
 await assert.rejects(readChatInput(request({messages:[{role:'user',content:'x'.repeat(8001)}]})),{status:400})
 await assert.rejects(readChatInput(request({messages:Array.from({length:61},()=>({role:'user',content:'hello'}))})),{status:400})
 const huge=new Request('http://localhost',{method:'POST',headers:{'Content-Type':'application/json','Content-Length':String(5*1024*1024)},body:'{}'})
 await assert.rejects(readChatInput(huge),{status:413})
})
test('accepts an image-only user message and rejects unsupported media',async()=>{
 const body={messages:[{role:'user',content:''}],attachments:[{type:'image/png',data:'eA==',name:'test.png'}]}
 assert.equal((await readChatInput(request(body))).attachments.length,1)
 body.attachments[0].type='video/mp4'
 await assert.rejects(readChatInput(request(body)),{status:400})
})
test('per-instance request limit expires and is bounded',()=>{
 for(let i=0;i<20;i++) assert.equal(allowChatRequest('synthetic-ip',1000),true)
 assert.equal(allowChatRequest('synthetic-ip',1000),false)
 assert.equal(allowChatRequest('synthetic-ip',61000),true)
})
