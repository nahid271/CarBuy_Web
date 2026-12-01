# CarBuy PRD evidence register — accounts and memberships

Updated 1 December 2026. This is an incremental entry for this work, against the supplied PRD.html. The earlier full audit is a dated baseline. Do not sum its counts and these counts. A local browser flow, a provider-fixture test and a live production check are different evidence.

| PRD ID | Evidence in this release | Remaining for the PRD / release |
| --- | --- | --- |
| ACC-01 | Password signup/sign-in now runs on the public HTTPS account host with persistent D1 sessions. Live registration, sign-in, profile and showroom persistence were checked there. Google OpenID Connect with PKCE and Bangladesh-only SMS sign-in/linking are implemented and fixture-tested. | Owner-provisioned Google web client, real Google login, SMS sender activation and delivery on a real Bangladesh network. |
| ACC-02 | Verified mobile is enforced by the real showroom submission endpoint. Existing listing, chat and contact demos have their own gates. | Connect real member sessions to every listing submission, conversation start and contact reveal before handling live traffic. |
| ACC-03 | A unique database constraint on the canonical +880 number applies across customer, private seller and all dealer categories. Verified SMS sign-in resolves the existing member. Tested with provider fixture. | Check production number verification and collision handling on the activated SMS route. |
| ACC-04 | Email is optional. A verified Google email can be stored. A matching email alone cannot attach a second login method. | Independent email enrolment, confirmation and delivery for receipts and alerts. |
| ACC-05 | A single persistent identity can browse, shortlist, select private seller or a dealer business type and retain its saved cars and business draft. | Use that identity throughout the production posting and buying journeys. |
| ACC-06 | A verified showroom owner issues a 24-hour single-use invitation bound to the staff mobile. Managers can update hours, Sales can view operational details, and the owner can revoke access. Team roles and revocation are tested. | Connect the existing stock, leads and credit tools to these authenticated staff assignments. |
| ACC-07 | Members can publish or hide a shareable profile with name, district, member-since date and earned badges. Approved showroom details are filtered separately. Anonymous reads do not expose mobile or legal records. | Surface these profiles on production listings and integrate the full live stock feed. |
| ACC-08 | EN/বাংলা account forms and membership cards, persistent account preference, device toggle and preference restore on login. | Validate across supported browsers and the future Android client before release. |
| ACC-09 | Stored update preference, linked-number changes after a fresh sign-in and OTP, immediate soft deletion and daily purge after 30 days. Deletion and cascading purge tested. | Run and monitor the production cleanup schedule, delivery preference integration and backup retention. |
| ACC-10 | Public accounts cannot assign admin permissions or grant dealer badges. The review tool uses deployment-owner credentials. | CarBuy admin login with mandatory second factor. |
| ACC-11 | A recently authenticated member can download a JSON export including profile, shortlist, private showroom identifiers and membership-request history. | Connect future live listings, leads and billing exports as those datasets adopt the member ID. |
| ACC-12 | No NID badge is granted by saving a number or selecting a paid tier. | Authorised NID verification provider; PRD marks this for launch. |
| DLR-01 | All three dealer categories can be chosen during public signup and save private drafts on the live account host. Fields include showroom, TIN, owner NID, licence, address, mobiles, logo, brands, hours, speciality and optional BARVIDA. Legal identifiers use authenticated encryption. Verified mobile is required to submit. Operator decisions are versioned, audited, and limited to visit/video. | Production reviewer access, evidence-handling procedure and field verification with actual showrooms. |
| DLR-02 | Showroom contact, map, about, logo and hours are persisted privately. | Opt-in public profiles show approved showroom information. Full public stock, map/logo presentation and gated contact reveal still need integration. |
| DLR-05 / PAY-01–05 | Free membership activates immediately. Role-eligible paid requests record a server-owned price. Existing pay-as-you-go credits remain separate. | Gateway settlement, tax, invoicing and entitlement redemption for membership products. |
| SAV-01 | Account-backed shortlist with private notes, add/remove, persistent sessions and vehicle detail entry point. | Link the existing demo saved-car workflow and native synchronisation to the same member account. |

### How to count this release

All **12** ACC IDs were reviewed. **Ten** have an implementation or integration increment in this release (01–09, 11). **Two** received no new end-to-end capability (10, 12). Of those ten, some have only partial PRD coverage. **Zero** are newly certified as production-complete by this entry. DLR, SAV and PAY cross-references above overlap those outcomes. No other MVP subsection was re-audited.

The proposed membership bundles, username/password login, recovery key and private shortlist notes are product additions. They do not create new PRD IDs. For the final reconciliation, review the IDs against the production acceptance checks listed above.

### Reproducible evidence

- [Live account page](https://carbuy-member-accounts.sure-tuna-4930.chatgpt.site/account), [hosted source](../accounts/hosted-site/), [account API](../accounts/src/worker.mjs), [provider integrations](../accounts/src/providers.mjs), [persistence and membership rules](../accounts/src/profiles.mjs), [migrations](../accounts/migrations/).
- [Account integration tests](../accounts/test/accounts.test.mjs), [server deployment and verification guide](../accounts/README.md), [membership research and prices](./bangladesh-membership-research.md).
- [Storefront account screen](../marketplace/src/components/account-center.tsx), [shared membership catalogue](../shared/membership.ts), [previous MVP audit](../MVP-AUDIT.md).

Browser verification on 1 December 2026 created a local member, saved a used-car showroom, requested Starter, signed out and signed back in. The showroom name and requested tier survived a reload and a new login. A separate disposable account on the public HTTPS host registered, saved a profile and showroom draft, fetched the saved data and was then deleted. The public Bengali plan comparison was also verified. All six account tests and the 16 existing platform tests passed. The [Workers runtime regression](../accounts/test/worker-runtime.test.mjs) exercises encryption and decryption against a real local D1 binding. Google and SMS provider activation is still pending.
