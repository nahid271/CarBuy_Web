import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync, readdirSync } from 'node:fs'
import { randomBytes, createHash } from 'node:crypto'
import { generateKeyPair, exportJWK, SignJWT } from 'jose'
import worker,{purge} from '../src/worker.mjs'

function runtime(extra={}) {
 const db=new DatabaseSync(':memory:')
 for(const file of readdirSync(new URL('../migrations/',import.meta.url)).sort())db.exec(readFileSync(new URL('../migrations/'+file,import.meta.url),'utf8'))
 const DB={prepare(query){const stmt=db.prepare(query);return {bind(...params){return {
  first:()=>stmt.get(...params),all:()=>({results:stmt.all(...params)}),run:()=>({meta:stmt.run(...params)})
 }}}},batch(statements){db.exec('BEGIN');try{const r=statements.map(s=>s.run());db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}}}
 const env={DB,DATA_KEY:randomBytes(32).toString('base64'),...extra}, origin='https://carbuy.example'
 function client(){
  const jar=new Map()
  return {jar, async call(path,body,headers={}) {
   const req=new Request(origin+'/api/account/'+path,{method:body?'POST':'GET',headers:{Origin:origin,'Content-Type':'application/json',
    Cookie:[...jar].map(([k,v])=>k+'='+v).join('; '),...headers},body:body?JSON.stringify(body):undefined})
   const r=await worker.fetch(req,env)
   for(const cookie of r.headers.getSetCookie()){const [k,v]=cookie.split(';')[0].split('=');jar.set(k,v)}
   const value=r.headers.get('content-type')?.includes('json')?await r.json():null
   return {status:r.status,value,headers:r.headers}
  }}
 }
 return {db,env,client}
}
const creds={handle:'testshowroom',name:'Test Showroom',password:'Sample password for tests only'}
const settings={name:'Test dealer',district:'Dhaka',role:'used',lang:'bn',alerts:true}
test('signup, durable ownership, showroom encryption, upgrade selection and isolated shortlists',async()=>{
 const {client,db}=runtime(), a=client(),b=client()
 const signup=await a.call('register',creds);assert.equal(signup.status,201);assert.match(signup.headers.get('Set-Cookie'),/HttpOnly/);assert.match(signup.headers.get('Set-Cookie'),/Secure/)
 assert.equal((await b.call('profile',settings)).status,401)
 assert.equal((await a.call('profile',settings,{Origin:'https://other.example'})).status,403)
 assert.equal((await a.call('profile',settings)).status,200)
 assert.equal((await a.call('business',{revision:0,name:'Dhaka showroom',nid:'1234567890',tin:'123456789012',licence:'sample'})).status,200)
 const stored=db.prepare('SELECT legal_cipher FROM showrooms').get().legal_cipher
 assert.ok(!stored.includes('1234567890'))
 assert.equal((await a.call('business',{revision:0,name:'Old tab'})).status,409)
 assert.equal((await a.call('business',{revision:1,name:'Dhaka showroom',submit:true})).status,403)
 assert.equal((await a.call('membership',{plan:'growth',price:1})).status,200)
 assert.equal(db.prepare('SELECT fee FROM membership_requests').get().fee,4000)
 assert.equal((await a.call('membership',{plan:'owner'})).status,400)
 assert.equal((await a.call('saved',{listing:'cb-10421',note:'Compare mileage'})).status,200)
 const profile=(await a.call('me')).value.user
 assert.equal(profile.saved.length,1);assert.equal(profile.membership,'free');assert.equal(profile.requestedPlan,'growth')
 assert.equal(profile.business.nid,undefined);assert.equal(profile.lang,'bn')
 assert.equal((await a.call('export',{})).value.legal.nid,'1234567890')
 const cookie=a.jar.get('cb_session');await a.call('logout',{});a.jar.set('cb_session',cookie)
 assert.equal((await a.call('me')).value.user,null)
 assert.equal((await b.call('login',creds)).status,200);assert.equal((await b.call('me')).value.user.saved[0].note,'Compare mileage')
})
test('single-use recovery rotates credentials, revokes old sessions and deletion purges linked rows after 30 days',async()=>{
 const {client,db,env}=runtime(),a=client(),b=client()
 const recovery=(await a.call('register',creds)).value.recovery
 const reset={handle:creds.handle,password:'Another long test password',recovery}
 assert.equal((await b.call('recover',reset)).status,200)
 assert.equal((await a.call('me')).value.user,null);assert.equal((await a.call('recover',reset)).status,401)
 assert.equal((await a.call('login',creds)).status,401)
 await b.call('saved',{listing:'cb-10421',note:'test'})
 assert.equal((await b.call('delete',{confirm:true})).status,200)
 assert.equal((await b.call('me')).value.user,null)
 await purge(env);assert.equal(db.prepare('SELECT count(*) n FROM members').get().n,1)
 db.exec('UPDATE members SET deleted=1');await purge(env)
 assert.equal(db.prepare('SELECT count(*) n FROM members').get().n,0);assert.equal(db.prepare('SELECT count(*) n FROM shortlist').get().n,0)
})
test('local signed Google fixture checks state, nonce, PKCE, subject and a second-device sign-in',async(t)=>{
 const {client,db}=runtime({GOOGLE_CLIENT_ID:'demo-client',GOOGLE_CLIENT_SECRET:'fixture-secret'})
 const {privateKey,publicKey}=await generateKeyPair('RS256');const jwk=await exportJWK(publicKey)
 let flow, claims
 t.mock.method(globalThis,'fetch',async(input,init)=>{
  const url=String(input)
  if(url.includes('certs'))return Response.json({keys:[{...jwk,alg:'RS256',kid:'test',use:'sig'}]})
  assert.equal(url,'https://oauth2.googleapis.com/token')
  assert.equal(createHash('sha256').update(init.body.get('code_verifier')).digest('base64url'),flow.get('code_challenge'))
  const id_token=await new SignJWT({...claims}).setProtectedHeader({kid:'test',alg:'RS256'}).setIssuedAt().setExpirationTime('5m').setIssuer('https://accounts.google.com').setSubject('stable-fixture-id').setAudience('demo-client').sign(privateKey)
  return Response.json({id_token})
 })
 async function start(a,options={}){flow=new URL((await a.call('google',options)).value.url).searchParams;assert.equal(flow.get('prompt'),'select_account');assert.equal(flow.has('login_hint'),false);claims={nonce:flow.get('nonce'),email:'fixture@example.test',email_verified:true}}
 const a=client();await start(a)
 const bad=await a.call('google/callback?code=test&state=invalid');assert.match(bad.headers.get('location'),/failed/)
 await start(a);claims.nonce='wrong';assert.match((await a.call('google/callback?code=test&state='+flow.get('state'))).headers.get('location'),/failed/)
 await start(a,{intent:'signup',role:'reconditioned',lang:'bn',save:'cb-10421'})
 const callback=await a.call('google/callback?code=test&state='+flow.get('state'))
 assert.equal(callback.status,303)
 assert.equal(new URL(callback.headers.get('location')).searchParams.get('save'),'cb-10421')
 assert.equal((await a.call('me')).value.user.role,'reconditioned')
 assert.equal((await a.call('me')).value.user.lang,'bn')
 assert.equal((await a.call('google',{intent:'signin'})).status,409)
 const third=client();await third.call('register',creds)
 assert.equal((await third.call('google',{intent:'link'},{'X-CarBuy-Member':(await a.call('me')).value.user.id})).status,409)
 await start(third,{intent:'link'})
 const collision=await third.call('google/callback?code=test&state='+flow.get('state'))
 assert.match(collision.headers.get('location'),/identity_in_use/)
 assert.equal((await third.call('me')).value.user.google,false)
 assert.equal((await a.call('me')).value.user.google,true)
 const b=client();await start(b);await b.call('google/callback?code=test&state='+flow.get('state'))
 assert.equal((await b.call('me')).value.user.email,'fixture@example.test');assert.equal(db.prepare('SELECT count(*) n FROM members WHERE google_sub IS NOT NULL').get().n,1)
})
test('SMS provider fixture binds one verified +880 number to one account and gates showroom review',async(t)=>{
 const {client,db}=runtime({TWILIO_ACCOUNT_SID:'ACtest',TWILIO_AUTH_TOKEN:'fixture',TWILIO_VERIFY_SERVICE_SID:'VAtest'})
 t.mock.method(globalThis,'fetch',async(url,init)=>String(url).endsWith('VerificationCheck')?
  Response.json({status:init.body.get('Code')==='123456'?'approved':'pending',to:'+8801711111111'}):Response.json({sid:'VEtest'}))
 const a=client();await a.call('register',creds)
 assert.equal((await a.call('sms',{phone:'+10001111111'})).status,400)
 assert.equal((await a.call('sms',{phone:'০১৭১১১১১১১১'})).status,200)
 assert.equal((await a.call('sms-check',{code:'654321'})).status,400)
 assert.equal((await a.call('sms-check',{code:'123456'})).status,200)
 assert.equal((await a.call('sms-check',{code:'123456'})).status,400)
 assert.equal((await a.call('me')).value.user.phone,'+8801711111111')
 await a.call('profile',settings)
 const app={name:'Dhaka Cars',address:'Sample road',district:'Dhaka',phone:'01711111111',hours:'10–6',logo:'https://example.test/logo.jpg',nid:'1234567890',licence:'fixture',tin:'123456789012',revision:0,submit:true}
 assert.equal((await a.call('business',app)).status,200);assert.equal((await a.call('me')).value.user.business.status,'pending')
 db.exec("INSERT INTO dealer_reviews SELECT 'r',member,revised,'verified','visit',unixepoch() FROM showrooms")
 assert.equal((await a.call('me')).value.user.business.status,'verified')
 const b=client();db.exec('DELETE FROM limits');await b.call('sms',{phone:app.phone});await b.call('sms-check',{code:'123456'})
 assert.equal((await b.call('me')).value.user.handle,creds.handle)
})

test('private-by-default profiles and phone-bound staff roles keep legal records under owner control',async()=>{
 const {client,db}=runtime(),owner=client(),staff=client(),stranger=client()
 await owner.call('register',creds)
 const id=(await owner.call('me')).value.user.id
 assert.equal((await stranger.call('public/'+id)).status,404)
 await owner.call('profile',{...settings,published:true})
 await staff.call('register',{...creds,handle:'salesmember'})
 const staffId=(await staff.call('me')).value.user.id
 db.prepare('UPDATE members SET phone=? WHERE id=?').run('+8801711111111',id)
 db.prepare('UPDATE members SET phone=? WHERE id=?').run('+8801811111111',staffId)
 await owner.call('business',{revision:0,name:'Verified dealer',district:'Dhaka',address:'Example',phone:'01711111111',hours:'9–5',logo:'https://example.test/logo',licence:'fixture',tin:'123456789012',nid:'1234567890',submit:true})
 db.exec("INSERT INTO dealer_reviews SELECT 'testreview',member,revised,'verified','visit',unixepoch() FROM showrooms")
 const publicData=(await stranger.call('public/'+id)).value
 assert.equal(publicData.showroom.name,'Verified dealer');assert.equal(publicData.phone,undefined);assert.equal(publicData.showroom.licence,undefined)
 for(const role of ['sales','manager']){
  const {value}=await owner.call('team-invite',{role,phone:'+8801811111111'})
  assert.equal((await staff.call('team-accept',{invite:value.invite})).status,200)
  assert.equal((await staff.call('team-accept',{invite:value.invite})).status,400)
  assert.equal((await staff.call('team-hours',{owner:id,hours:'10–6'})).status,role==='manager'?200:403)
 }
 assert.equal((await staff.call('me')).value.user.workspaces[0].role,'manager')
 assert.equal((await staff.call('export',{})).value.legal,null)
 await owner.call('team-remove',{member:staffId})
 assert.equal((await staff.call('me')).value.user.workspaces.length,0)
})
