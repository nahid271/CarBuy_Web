import { teamOverview } from './teams.mjs'
import { districts } from '../../shared/districts.ts'
import { eligible, isDealer, memberRoles, memberships } from '../../shared/membership.ts'
import { bounded, fail, mobile, now, seal, sql, unseal } from './security.mjs'

export async function overview(env,u) {
 const business=await sql(env,'SELECT category,details,status,revised FROM showrooms WHERE member=?',u.id).first()
 const saved=await sql(env,'SELECT listing,note FROM shortlist WHERE member=? ORDER BY updated DESC,listing',u.id).all()
 return {...await teamOverview(env,u),id:u.id,published:!!u.public_profile,handle:u.handle,name:u.display_name,phone:u.phone,email:u.email,google:!!u.google_sub,district:u.district,
  role:u.role,lang:u.lang,alerts:!!u.alerts,created:u.created,membership:'free',requestedPlan:u.requested_plan,
  business:business?{...JSON.parse(business.details),category:business.category,status:business.status,revision:business.revised}:null,
  saved:saved.results}
}
export async function saveProfile(env,u,b) {
 if (!Object.hasOwn(memberRoles,b.role) || !['en','bn'].includes(b.lang) || !districts.includes(b.district) || typeof b.alerts!=='boolean') fail(400,'invalid_fields')
 const name=bounded(b.name,80,true)
 await sql(env,"UPDATE members SET display_name=?,district=?,role=?,lang=?,alerts=?,public_profile=?,requested_plan=CASE WHEN role=? THEN requested_plan ELSE 'free' END WHERE id=?",name,b.district,b.role,b.lang,Number(b.alerts),Number(b.published===true),b.role,u.id).run()
}
export async function choosePlan(env,u,b) {
 if (!eligible(u.role,b.plan)) fail(400,'ineligible_plan')
 if (u.requested_plan===b.plan) return
 await env.DB.batch([sql(env,'UPDATE members SET requested_plan=? WHERE id=?',b.plan,u.id),
  sql(env,'INSERT INTO membership_requests VALUES(?,?,?,?,?)',crypto.randomUUID(),u.id,b.plan,memberships[b.plan].fee,now())])
}
export async function saveBusiness(env,u,b) {
 if (!isDealer(u.role)) fail(403,'dealer_only')
 const old=await sql(env,'SELECT * FROM showrooms WHERE member=?',u.id).first()
 if ((old?.revised??0)!==b.revision) fail(409,'stale_draft')
 const details={}
 for (const [key,maximum] of Object.entries({name:120,address:240,area:80,phone:32,whatsapp:32,
  district:48,hours:120,about:1200,brands:240,specialty:240,barvida:64,logo:500,map:500})) details[key]=bounded(b[key]??'',maximum)
 if (!details.name || (details.district && !districts.includes(details.district))) fail(400,'invalid_fields')
 for (const key of ['phone','whatsapp']) if (details[key]) details[key]=mobile(details[key])
 for (const key of ['map','logo']) if (details[key]) {
  let url; try {url=new URL(details[key])} catch {fail(400,'invalid_fields')}
  if (url.protocol!=='https:' || url.username || url.password) fail(400,'invalid_fields')
 }
 const legal=old?await unseal(env,old.legal_cipher,u.id):{}
 for (const key of ['licence','tin','nid']) if (b[key]) legal[key]=bounded(b[key],64)
 if (legal.nid && !/^(?:\d{10}|\d{13}|\d{17})$/.test(legal.nid)) fail(400,'invalid_nid')
 if (legal.tin && !/^\d{12}$/.test(legal.tin)) fail(400,'invalid_tin')
 if (b.submit) {
  if (!u.phone) fail(403,'verify_mobile')
  if (!u.display_name || !details.address || !details.district || !details.phone || !details.logo || !details.hours || !legal.licence || !legal.tin || !legal.nid) fail(400,'missing_business')
 }
 const status=b.submit?'pending':'draft', cipher=await seal(env,legal,u.id)
 const result=await sql(env,`INSERT INTO showrooms(member,category,details,legal_cipher,status,revised) VALUES(?,?,?,?,?,1)
  ON CONFLICT(member) DO UPDATE SET category=excluded.category,details=excluded.details,legal_cipher=excluded.legal_cipher,
   status=excluded.status,revised=showrooms.revised+1,review_method=NULL,reviewed=NULL WHERE showrooms.revised=?`,
  u.id,u.role,JSON.stringify(details),cipher,status,b.revision).run()
 if (!result.meta.changes) fail(409,'stale_draft')
}
export async function saveListing(env,u,b) {
 if (typeof b.listing!=='string' || !/^[a-z0-9][a-z0-9-]{1,79}$/.test(b.listing)) fail(400,'invalid_listing')
 if (b.remove===true) {await sql(env,'DELETE FROM shortlist WHERE member=? AND listing=?',u.id,b.listing).run();return}
 const note=bounded(b.note??'',500)
 const result=await sql(env,`INSERT INTO shortlist(member,listing,note,updated)
 SELECT ?,?,?,? WHERE (SELECT count(*) FROM shortlist WHERE member=?)<100 OR EXISTS(SELECT 1 FROM shortlist WHERE member=? AND listing=?)
 ON CONFLICT(member,listing) DO UPDATE SET note=excluded.note, updated=excluded.updated`,u.id,b.listing,note,now(),u.id,u.id,b.listing).run()
 if (!result.meta.changes) fail(400,'shortlist_full')
}
