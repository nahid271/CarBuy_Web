import { cp, mkdir, access } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
const base=new URL('.',import.meta.url)
const src=fileURLToPath(new URL('../preview-app/out/',base))
await access(src+'/account/index.html')
const dest=fileURLToPath(new URL('.assets/CarBuy_Web/preview/',base))
await mkdir(dest,{recursive:true}); await cp(src,dest,{recursive:true})
