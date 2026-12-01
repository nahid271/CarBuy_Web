# CarBuy accounts

The [public account host](https://carbuy-member-accounts.sure-tuna-4930.chatgpt.site/account) serves the sign-in screen and same-origin `/api/account` endpoints. Its D1 database persists users, private business records, sessions, saved cars and plan requests. The GitHub Pages marketplace links to this account host. Password registration, sign-in and saved business drafts were checked against the public deployment on 1 December 2026. The source and Sites build live in [hosted-site](./hosted-site/). The original Workers package in this directory remains the reference implementation and test harness.

Google sign-in is active on the hosted preview using the dedicated preview OAuth web client in the CarBuy Bangladesh Google Cloud project. Visitors select their Google account when signing in or signing up. The preview also accepts usernames (4–32 characters, starting with an English letter) and passwords (12–128 characters). SMS remains disabled until its provider is configured. Paid memberships record interest only; no payment or listing entitlement is granted.

## Local development

Use Node 24 or later. Build the preview app, install this package, initialise the private data key, migrate D1 and start the worker.

```sh
(cd ../preview-app && npm ci && npm run build)
npm ci
node --input-type=module -e "import {writeFileSync} from 'node:fs'; import {randomBytes} from 'node:crypto'; writeFileSync('.dev.vars','DATA_KEY='+randomBytes(32).toString('base64')+'\\n',{mode:0o600,flag:'wx'})"
npm run prepare:assets
npm run db:local
npm run dev
```

Open http://127.0.0.1:8787/CarBuy_Web/preview/account/. The key initialisation creates a new local installation. An existing installation needs its original key to read encrypted dealer data. The .dev.vars and .wrangler directory are private and excluded from Git. Run npm test for isolated account and cryptographic provider-fixture tests.

## Provider activation on the hosted account site

Build `hosted-site` with `npm ci && npm run build`. The `.openai/hosting.json` file names the existing Sites project and its D1 binding. The dedicated preview client is configured through the Sites environment variables `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. Its exact authorized redirect URI is `https://carbuy-member-accounts.sure-tuna-4930.chatgpt.site/api/account/google/callback`. Redeploy the saved version and check a real Google account on the public `/account` page. Keep the client secret in the Sites environment, never in Git. `DATA_KEY` is already set there; changing it without a data migration would make saved legal identifiers unreadable.

To enable SMS, configure a verified Bangladesh-capable Twilio Verify service and set `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and `TWILIO_VERIFY_SERVICE_SID` on the same Sites project. Check real delivery and completion on a +880 number. Provider setup may incur charges.

## Alternative Cloudflare Workers deployment

Use an owner-controlled Cloudflare account. Sign in to Wrangler, create a D1 database named carbuy-accounts and bind its returned database_id in wrangler.jsonc. Use a stable HTTPS Workers domain. Migrate and deploy the app assets from the same origin as the API. Set the persistent DATA_KEY secret to a unique base64-encoded 32-byte key, backed up in the owner's secret manager. Plan and test a vault re-encryption migration before replacing that key. An operator handling real applicants needs an approved retention policy for business records, D1 backups and identity evidence.

```sh
npx wrangler login
npx wrangler d1 create carbuy-accounts
npx wrangler secret put DATA_KEY
npx wrangler d1 migrations apply carbuy-accounts --remote
npm run deploy
```

For Google, create a Web application client in the CarBuy-owned Google Cloud project. Configure the consent screen and the exact redirect URI https://YOUR-ACCOUNT-HOST/api/account/google/callback. Register the loopback URI separately for development. Configure GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET as Worker secrets, publish the consent app when appropriate and complete an actual Google sign-in. The callback checks Google signatures, issuer, audience, expiry, nonce, state and PKCE, and identifies people by the stable subject. Linking an existing member requires a recent authenticated session. [Google OpenID Connect](https://developers.google.com/identity/openid-connect/openid-connect)

For Bangladesh SMS, enable the approved Bangladesh route in Twilio Verify, create a verification service, and configure TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN and TWILIO_VERIFY_SERVICE_SID as secrets. Test delivery and return codes on a real +880 mobile before opening enrolment. DAILY_SMS_LIMIT defaults to 50 verification starts per UTC day. No test code signs a user into the deployed service. SMS incurs provider charges. [Twilio Verify](https://www.twilio.com/docs/verify/api/verification-check)

Set NEXT_PUBLIC_ACCOUNT_URL to the full HTTPS account page URL when rebuilding preview-app for GitHub Pages. The static page forwards the language, listing or role selection when linking across. The standalone Worker serves both UI and API without this variable. If serving the separate Next server, set CARBUY_ACCOUNTS_API_ORIGIN to the Worker origin for the Next build, set SITE_ORIGIN to the browser-facing origin, and set ACCOUNT_PATH to /account. Serve every production endpoint over HTTPS.

## Operations

Use a verified visit or video call to check a pending showroom. Reviewers work with their individual deployment credentials, outside the public application. Find pending record IDs and revision numbers with an authorised D1 read of the showrooms table. Record the reviewed version with npm run review -- --remote MEMBER_UUID REVISION verified visit (or rejected video_call). A database trigger applies that decision and increments the revision atomically. Check the returned decision/revision row. No matching row means the application changed or is no longer pending.

Passwords use salted scrypt. Sessions have opaque random tokens, a seven-day lifetime and HTTP-only, SameSite cookies with Secure on HTTPS. Only the token hashes are kept in D1. Credential changes invalidate older sessions. A single-use recovery key allows an owner to recover a username without buying SMS. Scrypt is CPU-intensive. Benchmark sign-in against the chosen Worker's CPU limit before production and budget for an appropriate Workers plan if necessary. Configure provider budgets before enabling live SMS.

Free membership is active upon registration. Paid selections are stored as requests with the quoted BDT fee. Payment settlement, tax and inventory entitlements must be connected before charging for them. Existing demo personas, vehicle posting and chat remain isolated from real identity data.
