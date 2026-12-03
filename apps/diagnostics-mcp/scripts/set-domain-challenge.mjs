/** The challenge is public proof of domain ownership, not an API credential.
 * Run only with the exact token generated for this app in OpenAI's portal.
 * Does not replace another token or deploy anything automatically.
 */
import {mkdir,readFile,writeFile} from 'node:fs/promises'
const token=process.argv[2]
if(!token||Buffer.byteLength(token)>4096||/[\s\u0000-\u001f]/u.test(token))
 throw Error('Provide exactly one non-empty portal token without whitespace; never use an API key.')
if(/^(sk-|Bearer\s)/i.test(token)) throw Error('This is a public domain challenge; API keys are not accepted.')
const directory=new URL('../public/.well-known/',import.meta.url)
const target=new URL('openai-apps-challenge',directory)
let previous
try{previous=await readFile(target,'utf8')}catch(error){if(error.code!=='ENOENT')throw error}
if(previous!==undefined&&previous!==token) throw Error('A different domain challenge exists. Do not overwrite another app’s proof.')
await mkdir(directory,{recursive:true})
await writeFile(target,token,{mode:0o644})
console.log('Prepared exact plain-text challenge. Rebuild and deploy this isolated app, then use Verify Domain in OpenAI.')
