import service from './worker.mjs'
import page from './ui.html'
import client from './browser.txt'
import { memberRoles, memberships } from '../shared/membership.ts'
import { districts } from '../shared/districts.ts'

const browser = client.replace('/* DISTRICTS */', () => JSON.stringify(districts))
 .replace('/* CATALOG */', () => JSON.stringify({memberRoles,memberships}))
const app = page.replace('/* CLIENT_SCRIPT */', () => browser)
export default {
 async fetch(req, env, ctx) {
  const path = new URL(req.url).pathname
  if (path === '/' || path === '/account' || path === '/account/') return new Response(app, {headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'; img-src https: data:"}})
  if (path.startsWith('/api/account/')) return service.fetch(req,env,ctx)
  return new Response('Not found',{status:404})
 },
 scheduled(event,env,ctx) {return service.scheduled(event,env,ctx)}
}
