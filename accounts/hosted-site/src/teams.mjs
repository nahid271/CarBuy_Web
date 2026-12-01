import {bounded,digest,fail,mobile,now,sql,token} from './security.mjs'

export async function teamOverview(env,u) {
 const staff=await sql(env,'SELECT m.id,m.display_name AS name,t.role FROM team_members t JOIN members m ON m.id=t.member WHERE t.owner=? AND m.deleted IS NULL',u.id).all()
 const positions=await sql(env,`SELECT t.owner,t.role,s.details FROM team_members t JOIN showrooms s ON s.member=t.owner
 JOIN members m ON m.id=t.owner WHERE t.member=? AND s.status='verified' AND m.deleted IS NULL`,u.id).all()
 return {staff:staff.results,workspaces:positions.results.map(p=>{const data=JSON.parse(p.details);return {owner:p.owner,role:p.role,name:data.name,hours:data.hours,about:data.about}})}
}
export async function teamAction(env,u,path,b) {
 if(!u.phone)fail(403,'verify_mobile')
 if(path==='team-accept') {
  const invite=bounded(b.invite,43,true)
  const key=digest(invite)
  // A trigger consumes the invitation inside the same SQLite statement that grants the role.
  const result=await sql(env,`INSERT INTO claimed_invites(digest,owner,member,role)
   SELECT i.digest,i.owner,?,i.role FROM team_invites i JOIN showrooms s ON s.member=i.owner JOIN members m ON m.id=i.owner
   WHERE i.digest=? AND i.expires>? AND i.phone=? AND i.owner<>? AND s.status='verified' AND m.deleted IS NULL`,
   u.id,key,now(),u.phone,u.id).run()
  if(!result.meta.changes)fail(400,'invalid_invite')
  return {ok:true}
 }
 if(path==='team-hours') {
  const result=await sql(env,`UPDATE showrooms SET details=json_set(details,'$.hours',?),revised=revised+1 WHERE member=? AND status='verified'
   AND EXISTS(SELECT 1 FROM team_members WHERE owner=showrooms.member AND member=? AND role='manager') AND EXISTS(SELECT 1 FROM members WHERE id=showrooms.member AND deleted IS NULL)`,
   bounded(b.hours,120,true),bounded(b.owner,40,true),u.id).run()
  if(!result.meta.changes)fail(403,'role_denied')
  return {ok:true}
 }
 const business=await sql(env,"SELECT member FROM showrooms WHERE member=? AND status='verified'",u.id).first()
 if(!business)fail(403,'role_denied')
 if(path==='team-remove') {
  const member=bounded(b.member,40,true)
  await env.DB.batch([sql(env,'DELETE FROM team_invites WHERE owner=? AND phone=(SELECT phone FROM members WHERE id=?)',u.id,member),sql(env,'DELETE FROM team_members WHERE owner=? AND member=?',u.id,member)])
  return {ok:true}
 }
 if(!['manager','sales'].includes(b.role))fail(400,'invalid_fields')
 const phone=mobile(b.phone)
 if(phone===u.phone)fail(400,'invalid_fields')
 const invite=token()
 await env.DB.batch([sql(env,'DELETE FROM team_invites WHERE owner=? AND phone=?',u.id,phone),
  sql(env,'INSERT INTO team_invites VALUES(?,?,?,?,?)',digest(invite),u.id,phone,b.role,now()+86400)])
 return {invite}
}
export async function publicProfile(env,id) {
 const row=await sql(env,`SELECT m.id,m.display_name,m.district,m.created,m.phone IS NOT NULL AS phone_verified,s.status,s.details,s.category
 FROM members m LEFT JOIN showrooms s ON s.member=m.id WHERE m.id=? AND m.public_profile=1 AND m.deleted IS NULL`,id).first()
 if (!row) fail(404,'profile_unavailable')
 const business=row.status==='verified'?JSON.parse(row.details):null
 return {name:row.display_name,district:row.district,created:row.created,phoneVerified:!!row.phone_verified,
  showroom:business?{name:business.name,category:row.category,about:business.about,hours:business.hours,brands:business.brands,address:business.address}:null}
}
