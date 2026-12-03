import {build} from 'esbuild'
import {mkdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
const base=new URL('../',import.meta.url)
await mkdir(new URL('dist/',base),{recursive:true})
for(const name of ['http','local']) await build({
 entryPoints:[fileURLToPath(new URL(`src/${name}.mjs`,base))],outfile:fileURLToPath(new URL(`dist/${name}.mjs`,base)),
 bundle:true,platform:'node',format:'esm',target:'node22',packages:'external',
})
console.log('Built isolated MCP service (no database or model API credentials).')
// A deployable artifact includes no portal code, environment files or source repair data.
const {cp,writeFile,readFile}=await import('node:fs/promises')
const release=new URL('release/',base)
await mkdir(release,{recursive:true})
for(const name of ['api','dist','public']) await cp(new URL(`${name}/`,base),new URL(`${name}/`,release),{recursive:true})
const pkg=JSON.parse(await readFile(new URL('package.json',base),'utf8'))
await writeFile(new URL('package.json',release),JSON.stringify({name:pkg.name,version:pkg.version,private:true,type:'module',engines:pkg.engines,scripts:{build:'node --check dist/http.mjs'},dependencies:pkg.dependencies},null,2)+'\n')
const config=JSON.parse(await readFile(new URL('vercel.json',base),'utf8'))
config.buildCommand='npm run build'
await writeFile(new URL('vercel.json',release),JSON.stringify(config,null,2)+'\n')
await writeFile(new URL('.vercelignore',release),'node_modules\n.vercel\n')
console.log('Prepared release/ for a separate, credential-free Vercel project.')
