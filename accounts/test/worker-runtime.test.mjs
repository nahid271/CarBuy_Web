import test from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { createServer } from 'node:net'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync,spawn } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'

test('a local Workers runtime saves and decrypts a private showroom with a real D1 binding',async(t)=>{
 const root=fileURLToPath(new URL('../',import.meta.url)),cli=root+'node_modules/wrangler/bin/wrangler.js'
 const temp=await mkdtemp(join(tmpdir(),'carbuy-accounts-'))
 t.after(()=>rm(temp,{recursive:true,force:true}))
 const cfg=join(temp,'wrangler.json'),state=join(temp,'state')
 await writeFile(cfg,JSON.stringify({name:'carbuy-runtime-test',main:root+'src/worker.mjs',compatibility_date:'2026-11-01',
  vars:{DATA_KEY:randomBytes(32).toString('base64')},d1_databases:[{binding:'DB',database_name:'carbuy-test',migrations_dir:root+'migrations'}]}))
 const settings={cwd:temp,env:{...process.env,WRANGLER_SEND_METRICS:'false'}}
 execFileSync(process.execPath,[cli,'d1','migrations','apply','carbuy-test','--local','--persist-to',state,'--config',cfg],{...settings,stdio:'pipe'})
 const listener=createServer();await new Promise(resolve=>listener.listen(0,'127.0.0.1',resolve))
 const port=listener.address().port;await new Promise(resolve=>listener.close(resolve))
 const proc=spawn(process.execPath,[cli,'dev','--ip','127.0.0.1','--port',String(port),'--persist-to',state,'--config',cfg],{...settings,stdio:'ignore'})
 t.after(()=>proc.kill())
 const origin='http://127.0.0.1:'+port,api=origin+'/api/account/'
 let ready=false
 for(let n=0;n<100;n++){
  if(proc.exitCode!==null)break
  try{ready=(await fetch(api+'me')).ok}catch{/* server is starting */}
  if(ready)break
  await delay(100)
 }
 assert.ok(ready,'isolated Workers runtime started')
 const headers={origin,'Content-Type':'application/json'}
 async function post(path,body){
  const response=await fetch(api+path,{method:'POST',headers,body:JSON.stringify(body)})
  assert.ok(response.ok,path+' returned '+response.status)
  const cookie=response.headers.get('set-cookie');if(cookie)headers.Cookie=cookie.split(';')[0]
  return response.json()
 }
 await post('register',{handle:'runtimecheck',password:'isolated-integration-test-only',name:'QA'})
 await post('profile',{name:'QA',role:'new',district:'Dhaka',lang:'en',alerts:false})
 await post('business',{name:'Sample showroom',revision:0,nid:'1234567890'})
 await post('business',{name:'Updated sample',revision:1})
 const data=await post('export',{})
 assert.equal(data.business.name,'Updated sample')
 assert.equal(data.legal.nid,'1234567890')
})
