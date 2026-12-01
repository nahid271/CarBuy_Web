// Operated through the deployment owner's D1 credentials. No public admin endpoint.
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { fileURLToPath } from 'node:url'
const [scope,id,revision,decision,method]=process.argv.slice(2)
if (!['--local','--remote'].includes(scope) || !/^[a-f0-9-]{36}$/.test(id||'') ||
 !/^[1-9][0-9]{0,8}$/.test(revision||'') || !['verified','rejected'].includes(decision) ||
 !['visit','video_call'].includes(method)) throw Error('Usage: npm run review -- --local|--remote MEMBER_UUID REVISION verified|rejected visit|video_call')
const root=fileURLToPath(new URL('.',import.meta.url))
const query=`INSERT INTO dealer_reviews(id,member,revision,decision,method,reviewed)
 SELECT '${randomUUID()}',member,revised,'${decision}','${method}',unixepoch() FROM showrooms
 WHERE member='${id}' AND revised=${revision} AND status='pending' AND EXISTS(SELECT 1 FROM members WHERE id='${id}' AND deleted IS NULL AND phone IS NOT NULL)
 RETURNING decision,method,revision`
execFileSync(root+'node_modules/.bin/wrangler',['d1','execute','carbuy-accounts',scope,'--command',query],{cwd:root,stdio:'inherit'})
