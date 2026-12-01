import { bounded, cookie, cookieValue, digest, fail, handle, limit, member, now, passwordHash, passwordMatches, token, session, sql, unseal } from './security.mjs'
import { checkSms, googleCallback, googleEnabled, googleStart, sendSms, smsEnabled } from './providers.mjs'
import {teamAction, publicProfile} from './teams.mjs'
import { choosePlan, overview, saveBusiness, saveListing, saveProfile } from './profiles.mjs'
import { memberRoles } from '../../shared/membership.ts'

const accountPage='/CarBuy_Web/preview/account/'
const noCache={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}
function reply(data,status=200,headers={}) {return Response.json(data,{status,headers:{...noCache,...headers}})}
function redirect(url,cookies=[]) {
 const headers=new Headers({...noCache,Location:url})
 for (const value of cookies) headers.append('Set-Cookie',value)
 return new Response(null,{status:303,headers})
}
function origin(req,env) {return env.SITE_ORIGIN || new URL(req.url).origin}
async function body(req) {
 if (req.headers.get('Content-Type')?.split(';')[0]!=='application/json') fail(415,'invalid_request')
 const reader=req.body?.getReader(); if (!reader) fail(400,'invalid_request')
 const chunks=[]; let size=0
 while (true) {const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>16384){await reader.cancel();fail(413,'invalid_request')}chunks.push(value)}
 try {const value=JSON.parse(Buffer.concat(chunks).toString()); if (value && typeof value==='object' && !Array.isArray(value)) return value} catch { /* invalid body */ }
 fail(400,'invalid_request')
}
async function api(req,env,path) {
 const site=origin(req,env)
 if (req.method==='GET' && path==='google/callback') {
  try {
   const res=await googleCallback(req,env)
   return redirect(res.origin+(env.ACCOUNT_PATH||accountPage)+'?'+res.query,[res.cookie,cookie(req,'cb_flow','',0)])
  } catch (error) {
   const reason=['google_cancelled','expired_code','identity_in_use'].includes(error.code)?error.code:'google_failed'
   return redirect(site+(env.ACCOUNT_PATH||accountPage)+'?auth=failed&reason='+reason,[cookie(req,'cb_flow','',0)])
  }
 }
 if (req.method==='GET' && /^public\/[a-f0-9-]{36}$/.test(path)) return reply(await publicProfile(env,path.slice(7)))
 if (req.method==='GET' && path==='me') {
  const user=await member(req,env,false)
  return reply({user:user?await overview(env,user):null,google:googleEnabled(env),sms:smsEnabled(env)})
 }
 if (req.method!=='POST') fail(405,'invalid_request')
 if (req.headers.get('Origin')!==site) fail(403,'invalid_origin')
 const b=await body(req)
 const expectedMember=req.headers.get('X-CarBuy-Member')
 if (['google','sms','sms-check'].includes(path) && expectedMember && (await member(req,env,false))?.id!==expectedMember) fail(409,'session_changed')
 const ip=req.headers.get('CF-Connecting-IP') || 'local'
 if (['register','login','sms','sms-check','google','recover'].includes(path)) await limit(env,'auth-ip:'+ip,45,900)
 if (path==='register') {
  await limit(env,'register:'+ip,10,3600)
  const role=b.role??'buyer', lang=b.lang??'en'
  if (!['en','bn'].includes(lang)) fail(400,'invalid_fields')
  if (!Object.hasOwn(memberRoles,role)) fail(400,'invalid_role')
  const username=handle(b.handle), hash=await passwordHash(b.password), id=crypto.randomUUID()
  const recovery=token()
  const created=await sql(env,'INSERT INTO members(id,handle,password_hash,display_name,role,lang,created,recovery_digest) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(handle) DO NOTHING',id,username,hash,bounded(b.name,80,true),role,lang,now(),digest(recovery)).run()
  if (!created.meta.changes) fail(409,'handle_taken')
  return reply({ok:true,recovery,memberId:id},201,{'Set-Cookie':await session(req,env,id)})
 }
 if (path==='recover') {
  const username=handle(b.handle)
  await limit(env,'recover:'+username,6,900)
  if(typeof b.recovery!=='string' || b.recovery.length!==43)fail(401,'recovery_failed')
  const match=digest(b.recovery)
  const account=await sql(env,'SELECT id FROM members WHERE handle=? AND recovery_digest=? AND deleted IS NULL',username,match).first()
  if(!account)fail(401,'recovery_failed')
  const hash=await passwordHash(b.password), recovery=token()
  const updated=await sql(env,'UPDATE members SET password_hash=?,recovery_digest=? WHERE id=? AND recovery_digest=? AND deleted IS NULL RETURNING id',hash,digest(recovery),account.id,match).first()
  if(!updated)fail(401,'recovery_failed')
  await sql(env,'DELETE FROM sessions WHERE member=?',account.id).run()
  return reply({ok:true,recovery,memberId:account.id},200,{'Set-Cookie':await session(req,env,account.id)})
 }
 if (path==='login') {
  const username=handle(b.handle)
  await limit(env,'login:'+username,12,900)
  const row=await sql(env,'SELECT id,password_hash FROM members WHERE handle=? AND deleted IS NULL',username).first()
  if (!await passwordMatches(b.password,row?.password_hash)) fail(401,'login_failed')
  return reply({ok:true},200,{'Set-Cookie':await session(req,env,row.id)})
 }
 if (path==='google') {
  const flow=await googleStart(req,env,site,b)
  return reply({url:flow.url},200,{'Set-Cookie':flow.cookie})
 }
 if (path==='sms') return reply({ok:true},200,{'Set-Cookie':await sendSms(req,env,b)})
 if (path==='sms-check') return reply({ok:true},200,{'Set-Cookie':await checkSms(req,env,b)})
 const u=await member(req,env)
 if (expectedMember && expectedMember!==u.id) fail(409,'session_changed')
 if (path==='logout') {
  await sql(env,'DELETE FROM sessions WHERE digest=?',digest(cookieValue(req,'cb_session'))).run()
  return reply({ok:true},200,{'Set-Cookie':cookie(req,'cb_session','',0)})
 }
 if (['team-invite','team-accept','team-hours','team-remove'].includes(path)) return reply(await teamAction(env,u,path,b))
 if (path==='profile') await saveProfile(env,u,b)
 else if (path==='membership') await choosePlan(env,u,b)
 else if (path==='business') await saveBusiness(env,u,b)
 else if (path==='saved') await saveListing(env,u,b)
 else if (['export','delete','password','recovery'].includes(path)) {
  if (now()-u.signed_in>600) fail(403,'recent_login')
  if (path==='recovery') {
   if (!u.handle) fail(400,'invalid_handle')
   const recovery=token()
   await sql(env,'UPDATE members SET recovery_digest=? WHERE id=?',digest(recovery),u.id).run()
   return reply({ok:true,recovery,memberId:u.id})
  }
  if (path==='export') {
   const data=await overview(env,u), business=await sql(env,'SELECT legal_cipher FROM showrooms WHERE member=?',u.id).first()
   const requests=await sql(env,'SELECT plan,fee,created FROM membership_requests WHERE member=? ORDER BY created',u.id).all()
   return reply({...data,legal:business?await unseal(env,business.legal_cipher,u.id):null,planHistory:requests.results})
  }
  if (path==='delete') {
   if (b.confirm!==true) fail(400,'confirm_delete')
   await env.DB.batch([sql(env,'UPDATE members SET deleted=? WHERE id=?',now(),u.id),sql(env,'DELETE FROM sessions WHERE member=?',u.id)])
   return reply({ok:true},200,{'Set-Cookie':cookie(req,'cb_session','',0)})
  }
  const username=u.handle || handle(b.handle)
  const hash=await passwordHash(b.password)
  try {await env.DB.batch([sql(env,'UPDATE members SET password_hash=?,handle=? WHERE id=?',hash,username,u.id),sql(env,'DELETE FROM sessions WHERE member=?',u.id)])}
  catch(e){if(String(e.cause||e).includes('UNIQUE')) fail(409,'handle_taken');throw e}
  return reply({ok:true},200,{'Set-Cookie':await session(req,env,u.id)})
 } else fail(404,'invalid_request')
 return reply({ok:true})
}
export async function purge(env) {
 const t=now()
 await env.DB.batch([sql(env,'DELETE FROM members WHERE deleted IS NOT NULL AND deleted<=?',t-30*86400),
  ...['sessions','challenges','limits','team_invites'].map(table=>sql(env,'DELETE FROM '+table+' WHERE expires<=?',t))])
}
export default {
 async fetch(req,env) {
  const url=new URL(req.url)
  if (url.pathname==='/') return redirect(accountPage)
  if (!url.pathname.startsWith('/api/account/')) return env.ASSETS.fetch(req)
  try {return await api(req,env,url.pathname.slice('/api/account/'.length))}
  catch(e) {if (!e.status) console.error('Account service error', e.name);return reply({error:e.code && e.status?e.code:'service_error'},e.status||500)}
 },
 scheduled(_event,env,ctx){ctx.waitUntil(purge(env))}
}
