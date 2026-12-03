import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {createHandler} from './http.mjs'
import health from '../api/healthz.mjs'
const port=Number(process.env.PORT??3004)
const handler=createHandler({allowedHosts:[`127.0.0.1:${port}`,`localhost:${port}`]})
const server=createServer(async(req,res)=>{
 if(req.url?.split('?')[0]==='/mcp') return handler(req,res)
 if(req.url?.split('?')[0]==='/healthz') return health(req,res)
 const path=req.url?.split('?')[0]
 const pages={'/':'index.html','/privacy':'privacy.html','/terms':'terms.html','/support':'support.html','/review':'review/index.html','/.well-known/openai-apps-challenge':'.well-known/openai-apps-challenge'}
 const name=pages[path]??(/^\/(assets|review)\/[a-zA-Z0-9_-]+\.(css|png|mp4|json)$/.test(path??'')?path.slice(1):null)
 if(['GET','HEAD'].includes(req.method) && name) {
  try {
   const data=await readFile(new URL(`../public/${name}`,import.meta.url))
   const mime={html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',png:'image/png',mp4:'video/mp4',json:'application/json; charset=utf-8'}
   res.writeHead(200,{'Content-Type':mime[name.split('.').pop()]??'text/plain; charset=utf-8','X-Content-Type-Options':'nosniff','Content-Length':data.length})
   return res.end(req.method==='HEAD'?undefined:data)
  }catch{}
 }
 res.writeHead(404);res.end('Not found')
})
server.listen(port,'127.0.0.1',()=>console.log(`Diagnostics: http://127.0.0.1:${port}/mcp`))
for(const signal of ['SIGINT','SIGTERM']) process.on(signal,()=>server.close(()=>process.exit(0)))
