import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {createHandler} from './http.mjs'
const port=Number(process.env.PORT??3004)
const handler=createHandler({allowedHosts:[`127.0.0.1:${port}`,`localhost:${port}`]})
const server=createServer(async(req,res)=>{
 if(req.url?.split('?')[0]==='/mcp') return handler(req,res)
 if(req.method==='GET' && (req.url==='/'||req.url==='/privacy')) {
  const name=req.url==='/privacy'?'privacy.html':'index.html'
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','X-Content-Type-Options':'nosniff'})
  return res.end(await readFile(new URL(`../public/${name}`,import.meta.url)))
 }
 res.writeHead(404);res.end('Not found')
})
server.listen(port,'127.0.0.1',()=>console.log(`Pilot: http://127.0.0.1:${port}/mcp`))
for(const signal of ['SIGINT','SIGTERM']) process.on(signal,()=>server.close(()=>process.exit(0)))
