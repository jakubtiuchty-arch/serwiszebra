import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js'
import { createServer } from './server.mjs'
import { createHash } from 'node:crypto'
import { PUBLIC_HOST, LEGACY_PUBLIC_HOST } from './config.mjs'

export const MAX_BODY_BYTES=16*1024
const MAX_WINDOWS=1024
function reply(res,status,message,headers={}) {
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers})
  res.end(JSON.stringify({jsonrpc:'2.0',error:{code:status===429?-32029:-32600,message},id:null}))
}
function limited(req,windows,limit,now=Date.now()) {
  // Per-instance backstop only, not a distributed/user quota. Proxy addresses may be shared.
  const key=createHash('sha256').update(req.socket.remoteAddress??'unknown').digest('hex')
  for(const [k,v] of windows) if(now-v.start>=60_000) windows.delete(k)
  const current=windows.get(key)??{start:now,count:0}
  current.count++;windows.set(key,current)
  if(windows.size>MAX_WINDOWS) windows.delete(windows.keys().next().value)
  return current.count>limit
}
async function bodyOf(req) {
  // Vercel may have parsed the body already; local HTTP supplies a stream.
  if(req.body!==undefined) {
    const serialized=typeof req.body==='string'?req.body:JSON.stringify(req.body)
    if(Buffer.byteLength(serialized)>MAX_BODY_BYTES) throw Object.assign(Error('Request too large'),{status:413})
    return typeof req.body==='string'?JSON.parse(serialized):req.body
  }
  const chunks=[];let size=0
  for await (const chunk of req) {
    size+=chunk.length
    if(size>MAX_BODY_BYTES) throw Object.assign(Error('Request too large'),{status:413})
    chunks.push(chunk)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}
export function createHandler({allowedHosts=[],requestLimit=300}={}) {
  const windows=new Map()
  return async function handler(req,res) {
    res.setHeader('Cache-Control','no-store')
    res.setHeader('X-Content-Type-Options','nosniff')
    const host=req.headers.host??''
    const configured=[...allowedHosts,...(process.env.VERCEL==='1'?[PUBLIC_HOST,LEGACY_PUBLIC_HOST]:[]),process.env.VERCEL_URL,process.env.VERCEL_PROJECT_PRODUCTION_URL].filter(Boolean)
    if(!configured.includes(host)) return reply(res,403,'Unrecognized host')
    const origin=req.headers.origin
    if(origin) {
      let parsed
      try{parsed=new URL(origin)}catch{return reply(res,403,'Invalid origin')}
      if(!configured.includes(parsed.host)||!['https:','http:'].includes(parsed.protocol)) return reply(res,403,'Origin not allowed')
    }
    if(req.method!=='POST') return reply(res,405,'Use POST for stateless MCP',{'Allow':'POST'})
    if(!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']??'')) return reply(res,415,'Expected application/json')
    const length=Number(req.headers['content-length'])
    if(Number.isFinite(length)&&length>MAX_BODY_BYTES) return reply(res,413,'Request too large')
    if(limited(req,windows,requestLimit)) return reply(res,429,'Request limit reached. Retry in one minute.',{'Retry-After':'60'})
    let body
    try{body=await bodyOf(req)}catch(error){if(!res.destroyed) reply(res,error.status??400,'Invalid or oversized JSON');return}
    if(!body||Array.isArray(body)||typeof body!=='object') return reply(res,400,'One JSON-RPC message is required')
    // Strict tool argument parsing occurs in the server too; do not silently strip extra fields.
    if(body.method==='tools/call') {
      const args=body.params?.arguments
      const keys=['model','symptoms','errorCode','language']
      if(!args||typeof args!=='object'||Array.isArray(args)||Object.keys(args).some(k=>!keys.includes(k))) return reply(res,400,'Unsupported tool arguments')
    }
    const server=createServer()
    const transport=new StreamableHTTPServerTransport({sessionIdGenerator:undefined,enableJsonResponse:true})
    let closed=false
    const close=()=>{if(closed)return;closed=true;void transport.close();void server.close()}
    res.once('close',close)
    try {
      await server.connect(transport)
      await transport.handleRequest(req,res,body)
    } catch {
      // Do not log request content, SDK error details, headers or client identifiers.
      console.error('MCP request failed')
      if(!res.headersSent) reply(res,500,'Unable to process this request')
      else if(!res.writableEnded) res.end()
    } finally { if(res.writableEnded) close() }
  }
}
