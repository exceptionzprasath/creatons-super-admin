# Creatons HR Capital

A React admin portal backed by Express and SQLite. The initial workspace opens with sample data so you can test an approval or registration without working on real accounts.

## Run the application

Use Node.js 24 or later. In this directory run

```sh
npm ci
npm run build
npm start
```

Open http://localhost:3000. Set `HOST=127.0.0.1` when you only want local access. A new demo database starts with 1,250 companies and 50 partners. Changes persist in `data/demo.sqlite`. A fresh demo browser session has administrator access. Keep this mode private and use fictitious data only.

For development run `npm run api` and `npm run dev` in separate terminals. Vite forwards API calls to port 3030. The server and Vite preview should never be exposed as an unauthenticated demo on the public internet.

## Try a workflow

1. Open **Companies → Add company**. Choose manual onboarding or a registration link. A pending company can receive a secure link for completing its information.
2. Open **Payments** to review a submission. For a sandbox exercise, use sample evidence and a unique fictitious reference. The app requires a bank-record confirmation before crediting a payment. Duplicate references are rejected.
3. Open **White-Label Partners** to compare earnings or set a hold. **Partner Wallets** tracks refundable deposits separately from earnings and records manually completed settlements.
4. Open **Settings** to review receiving-account details, renewal rules, referral limits, message templates and agreement terms. Basic uses configurable employee slabs. The demo defaults to monthly billing and a configurable ₹5,000 onboarding fee for 50 or more employees. Confirm the intended amounts before operating live.
5. Press Ctrl/Cmd + K to search. Ask SWIFT for “Show unpaid companies in Erode” or “Compare the top five white-label partners”. SWIFT reads permitted records using local query rules. Chat history lasts for the page session.

## Verification

```sh
npm test
npm run test:e2e
```

Use `npm run check` for both. Browser tests use Chromium at `/usr/bin/chromium`, the executable selected by `CHROMIUM`, or a Playwright installation. Use `npx playwright install chromium` if required. Playwright starts a disposable in-memory demo server on port 3145 by default. Supplying `TEST_URL` redirects writes to that server, so only use it with a disposable demo database.

Coverage includes session and tenant boundaries, two-factor enrollment, file permissions, registration drafts, PIN filters, desktop and mobile interactions, pricing, QR checkout, verification, referrals, reminders, partner holds, comparisons, exports, wallet entries, sub-admin permissions and audit history.

## Deployment boundaries

- The Cloud preview is private to the workspace. External recipients need their own reachable HTTPS deployment before you share customer links. Do not put customer records, real bank details or actual evidence in the demo.
- For a separate empty database set `CREATONS_MODE=production` and provide `ADMIN_EMAIL` and `ADMIN_PASSWORD` through a secrets manager for first startup. Use a unique password of at least 12 characters. Optional values include `ADMIN_NAME`, `CREATONS_DB`, `PORT` and `HOST`. The live default is `data/live.sqlite`. Never use a demo database in production. Enable two-factor authentication under Profile & security.
- Before going live, use a trusted HTTPS reverse proxy that preserves the Host header, secure database storage and tested backups. Review local statutory, pricing, agreement and tax rules with the business. Verify branding, data retention, access and load for your deployment. This build has not undergone independent security or regulatory certification.
- Manual UPI and external bank transfers require human verification. There is no connected bank, automatic debit or gateway. Moderate and Premium remain disabled. Sending email or WhatsApp opens a message for review in the chosen client. There is no delivery service, delivery tracking or SMS integration. In-app reminder schedules are checked during portal activity. Custom domain fields do not configure DNS.
- The admin portal covers company setup and business administration. It does not provide a separate employee self-service product. Browser PDF export uses the print dialog. The database stores uploaded files privately and the server checks file access. The app is designed for a single server instance.

## Assets

The vector mark follows the supplied Creatons references. The SWIFT robot is an original SVG. The demo account uses a sample [portrait from Unsplash](https://images.unsplash.com/photo-1506794778202-cad84cf45f1d). Inter is bundled through Fontsource and the outline icons use Lucide.
