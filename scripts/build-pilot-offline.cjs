/** Build-only network fixture. Never use to run or deploy the real portal. */
const originalFetch=globalThis.fetch
const stub=(url)=>String(typeof url==='string'?url:url?.url??url).startsWith('https://build-fixture.invalid/')
globalThis.fetch=async (input,init)=>{
 if(stub(input)) return new Response('[]',{status:200,headers:{'Content-Type':'application/json','content-range':'0-0/0'}})
 return originalFetch(input,init)
}
