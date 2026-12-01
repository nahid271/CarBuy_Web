import { createRemoteJWKSet, jwtVerify } from 'jose'
import { challenge, consume, cookie, cookieValue, digest, fail, limit, member, mobile, now, session, sql, token } from './security.mjs'

import { memberRoles } from '../../shared/membership.ts'

const googleKeys = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'))
export const googleEnabled = e => !!(e.GOOGLE_CLIENT_ID && e.GOOGLE_CLIENT_SECRET)
export const smsEnabled = e => !!(e.TWILIO_ACCOUNT_SID && e.TWILIO_AUTH_TOKEN && e.TWILIO_VERIFY_SERVICE_SID)
export async function googleStart(req,env,origin,input={}) {
 if (!googleEnabled(env)) fail(503,'google_unavailable')
 const current=await member(req,env,false)
 const intent = input.intent ?? 'signin'
 const role = input.role ?? 'buyer'
 const lang = input.lang ?? 'en'
 if (!['signup', 'signin', 'link'].includes(intent) || !Object.hasOwn(memberRoles,role) || !['en','bn'].includes(lang)) fail(400,'invalid_fields')
 if ((intent === 'link') !== Boolean(current)) fail(409,'session_changed')
 if (intent === 'link' && current.google_sub) fail(409,'already_linked')
 if (current && now()-current.signed_in>600) fail(403,'recent_login')
 const listing = typeof input.save === 'string' && /^[a-z0-9][a-z0-9-]{1,79}$/.test(input.save) ? input.save : null
 const verifier=token(), nonce=token(), state=token()
 const flow=await challenge(req,env,'google',{verifier,nonce,state,member:current?.id??null,origin,role,lang,listing,intent})
 const url=new URL('https://accounts.google.com/o/oauth2/v2/auth')
 url.search=new URLSearchParams({client_id:env.GOOGLE_CLIENT_ID,redirect_uri:origin+'/api/account/google/callback',
  response_type:'code',scope:'openid email profile',state,nonce,code_challenge:digest(verifier),code_challenge_method:'S256',prompt:'select_account'}).toString()
 return {url:url.toString(), cookie:flow.cookie}
}
export async function googleCallback(req,env) {
 const flow=await consume(req,env,'google'), url=new URL(req.url)
 const current=await member(req,env,false)
 if (url.searchParams.get('state')!==flow.state || (current?.id??null)!==flow.member) fail(400,'google_failed')
 if (url.searchParams.get('error') === 'access_denied') fail(400,'google_cancelled')
 if (!url.searchParams.get('code')) fail(400,'google_failed')
 const res=await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({
  code:url.searchParams.get('code'),client_id:env.GOOGLE_CLIENT_ID,client_secret:env.GOOGLE_CLIENT_SECRET,
  redirect_uri:flow.origin+'/api/account/google/callback',code_verifier:flow.verifier,grant_type:'authorization_code'})})
 if (!res.ok) fail(401,'google_failed')
 const {id_token}=await res.json()
 let payload
 try { ({payload}=await jwtVerify(id_token,googleKeys,{audience:env.GOOGLE_CLIENT_ID,issuer:['accounts.google.com','https://accounts.google.com'],algorithms:['RS256'],requiredClaims:['exp','iat','sub','nonce']})) }
 catch { fail(401,'google_failed') }
 if (payload.nonce!==flow.nonce || (payload.azp && payload.azp!==env.GOOGLE_CLIENT_ID)) fail(401,'google_failed')
 const email=payload.email_verified===true ? payload.email : null
 let account=await sql(env,'SELECT id,deleted FROM members WHERE google_sub=?',payload.sub).first()
 if (account?.deleted || (current && account && current.id!==account.id)) fail(409,'identity_in_use')
 if (current) {
  if (current.google_sub && current.google_sub!==payload.sub) fail(409,'identity_in_use')
  const linked=await sql(env,'UPDATE OR IGNORE members SET google_sub=?,email=? WHERE id=? AND google_sub IS NULL',payload.sub,email,current.id).run()
  if (!linked.meta.changes) fail(409,'identity_in_use')
  account=current
 } else if (!account) {
  await sql(env,'INSERT INTO members(id,google_sub,email,display_name,created,role,lang) VALUES(?,?,?,?,?,?,?) ON CONFLICT(google_sub) DO NOTHING',crypto.randomUUID(),payload.sub,email,String(payload.name||'').slice(0,80),now(),flow.role??'buyer',flow.lang??'en').run()
  account=await sql(env,'SELECT id,deleted FROM members WHERE google_sub=?',payload.sub).first()
 }
 if (account.deleted) fail(403,'unavailable')
 const query = new URLSearchParams({lang:flow.lang??'en'})
 if (flow.listing) query.set('save',flow.listing)
 return {cookie:await session(req,env,account.id),origin:flow.origin,query}
}
async function verifyRequest(env,endpoint,body) {
 const auth=btoa(env.TWILIO_ACCOUNT_SID+':'+env.TWILIO_AUTH_TOKEN)
 const result=await fetch('https://verify.twilio.com/v2/Services/'+encodeURIComponent(env.TWILIO_VERIFY_SERVICE_SID)+'/'+endpoint,{
  method:'POST',headers:{Authorization:'Basic '+auth},body:new URLSearchParams(body)})
 if (!result.ok) fail(result.status===429?429:400,result.status===429?'try_later':'sms_failed')
 return result.json()
}
export async function sendSms(req,env,input) {
 if (!smsEnabled(env)) fail(503,'sms_unavailable')
 const phone=mobile(input.phone), current=await member(req,env,false)
 if (current && now()-current.signed_in>600) fail(403,'recent_login')
 await limit(env,'sms-minute:'+phone,1,60); await limit(env,'sms-day:'+phone,5,86400)
 await limit(env,'sms-total',Number(env.DAILY_SMS_LIMIT)||50,86400)
 const result=await verifyRequest(env,'Verifications',{To:phone,Channel:'sms'})
 const flow=await challenge(req,env,'sms',{phone,sid:result.sid,member:current?.id??null})
 return flow.cookie
}
export async function checkSms(req,env,input) {
 if (!smsEnabled(env)) fail(503,'sms_unavailable')
 if (!/^\d{6}$/.test(input.code)) fail(400,'invalid_code')
 const key=digest(cookieValue(req,'cb_flow'))
 const row=await sql(env,"SELECT payload FROM challenges WHERE digest=? AND kind='sms' AND expires>?",key,now()).first()
 if (!row) fail(400,'expired_code')
 const flow=JSON.parse(row.payload), current=await member(req,env,false)
 if ((current?.id??null)!==flow.member) fail(409,'expired_code')
 await limit(env,'sms-check:'+key,5,600)
 const result=await verifyRequest(env,'VerificationCheck',{VerificationSid:flow.sid,Code:input.code})
 if (result.status!=='approved' || result.to!==flow.phone) fail(400,'invalid_code')
 await consume(req,env,'sms')
 let account=await sql(env,'SELECT id,deleted FROM members WHERE phone=?',flow.phone).first()
 if (account?.deleted || (current && account && current.id!==account.id)) fail(409,'identity_in_use')
 if (current) {
  await env.DB.batch([sql(env,'UPDATE members SET phone=? WHERE id=?',flow.phone,current.id),sql(env,'DELETE FROM sessions WHERE member=?',current.id)])
  account=current
 } else if (!account) {
  await sql(env,'INSERT INTO members(id,phone,created) VALUES(?,?,?) ON CONFLICT(phone) DO NOTHING',crypto.randomUUID(),flow.phone,now()).run()
  account=await sql(env,'SELECT id,deleted FROM members WHERE phone=?',flow.phone).first()
 }
 if (account.deleted) fail(403,'unavailable')
 return session(req,env,account.id)
}
