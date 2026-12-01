import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const derive = promisify(scrypt)
export const now = () => Math.floor(Date.now() / 1000)
export const token = () => randomBytes(32).toString('base64url')
export const digest = value => createHash('sha256').update(value).digest('base64url')
export function fail(status, code) { throw Object.assign(new Error(code), { status, code }) }
export function bounded(value, max, required = false) {
 if (typeof value !== 'string' || value.length > max || (required && !value.trim())) fail(400, 'invalid_fields')
 return value.trim()
}
export function mobile(input) {
 const raw = bounded(input, 32, true).replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d)).replace(/[ ()-]/g,'')
 const number = raw.startsWith('01') ? '+88' + raw : raw
 if (!/^\+8801[3-9]\d{8}$/.test(number)) fail(400, 'invalid_phone')
 return number
}
export function handle(input) {
 const value = bounded(input, 32, true).toLowerCase()
 if (!/^[a-z][a-z0-9_.-]{3,31}$/.test(value)) fail(400,'invalid_handle')
 return value
}
const hashOptions = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }
export async function passwordHash(password) {
 if (typeof password !== 'string' || password.length < 12 || password.length > 128) fail(400,'invalid_password')
 const salt = randomBytes(16).toString('base64url')
 const key = await derive(password, salt, 32, hashOptions)
 return 's1:' + salt + ':' + key.toString('base64url')
}
export async function passwordMatches(password, stored) {
 if (typeof password !== 'string' || password.length > 128) return false
 const [,salt,hash] = (stored || 's1:unregistered-member:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA').split(':')
 const key = await derive(password, salt, 32, hashOptions)
 return timingSafeEqual(key, Buffer.from(hash, 'base64url')) && !!stored
}
async function vaultKey(env) {
 const bytes=Buffer.from(env.DATA_KEY || '', 'base64')
 if(bytes.length!==32)fail(503,'vault_unavailable')
 return crypto.subtle.importKey('raw',bytes,'AES-GCM',false,['encrypt','decrypt'])
}
export async function seal(env,data,owner) {
 const iv=crypto.getRandomValues(new Uint8Array(12))
 const bytes=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:Buffer.from(owner)},await vaultKey(env),Buffer.from(JSON.stringify(data))))
 // Preserve the original vault format: IV, 16-byte authentication tag, ciphertext.
 return Buffer.concat([iv,bytes.subarray(-16),bytes.subarray(0,-16)]).toString('base64')
}
export async function unseal(env,text,owner) {
 const bytes=Buffer.from(text,'base64')
 const plaintext=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.subarray(0,12),additionalData:Buffer.from(owner)},await vaultKey(env),Buffer.concat([bytes.subarray(28),bytes.subarray(12,28)]))
 return JSON.parse(new TextDecoder().decode(plaintext))
}
export const sql = (env, query, ...params) => env.DB.prepare(query).bind(...params)
export async function limit(env, key, max, interval) {
 const t = now(), id = digest(key) + ':' + Math.floor(t/interval)
 const row = await sql(env,'INSERT INTO limits(key,count,expires) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count',id,t+interval).first()
 if (row.count > max) fail(429,'try_later')
}
export const cookie = (req, name, val, age) => name+'='+val+'; Path=/api/account/; HttpOnly; SameSite=Lax; Max-Age='+age+(new URL(req.url).protocol==='https:' ? '; Secure' : '')
export function cookieValue(req, name) {
 return req.headers.get('Cookie')?.split(';').map(x=>x.trim()).find(x=>x.startsWith(name+'='))?.slice(name.length+1) || ''
}
export async function member(req, env, required = true) {
 const raw = cookieValue(req,'cb_session')
 const user = raw && await sql(env,'SELECT m.*,s.created AS signed_in FROM members m JOIN sessions s ON s.member=m.id WHERE s.digest=? AND s.expires>? AND m.deleted IS NULL',digest(raw),now()).first()
 if (!user && required) fail(401,'sign_in')
 return user || null
}
export async function session(req,env,id) {
 const raw = token(), t=now()
 await env.DB.batch([
  sql(env,'DELETE FROM sessions WHERE digest=?',digest(cookieValue(req,'cb_session'))),
  sql(env,'INSERT INTO sessions(digest,member,created,expires) VALUES(?,?,?,?)',digest(raw),id,t,t+7*86400)
 ])
 return cookie(req,'cb_session',raw,7*86400)
}
export async function challenge(req,env,kind,data) {
 const raw=token()
 await sql(env,'INSERT INTO challenges VALUES(?,?,?,?)',digest(raw),kind,JSON.stringify(data),now()+600).run()
 return {raw, cookie:cookie(req,'cb_flow',raw,600)}
}
export async function consume(req,env,kind) {
 const row=await sql(env,'DELETE FROM challenges WHERE digest=? AND kind=? AND expires>? RETURNING payload',digest(cookieValue(req,'cb_flow')),kind,now()).first()
 if (!row) fail(400,'expired_code')
 return JSON.parse(row.payload)
}
