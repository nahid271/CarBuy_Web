import { build } from 'esbuild'
import { mkdir, copyFile } from 'node:fs/promises'
await mkdir('dist/server',{recursive:true})
await mkdir('dist/.openai',{recursive:true})
await build({entryPoints:['src/entry.mjs'],bundle:true,platform:'browser',format:'esm',target:'es2022',outfile:'dist/server/index.js',loader:{'.html':'text','.txt':'text'},external:['node:crypto','node:util'],minify:false})
await copyFile('.openai/hosting.json','dist/.openai/hosting.json')
