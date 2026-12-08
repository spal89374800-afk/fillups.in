<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/ca8dee86-9bfd-483a-ac82-45598913e37b

## Folder Structure

All application source lives in two folders:

- `backend/` — Express API, Socket.IO, OTP/email delivery, and `server.ts`.
- `frontend/` — React app, components, styles, Vite config, and its own env files.

Each folder has its own env files, and they are never committed:

| Folder | Local secrets | Template |
| --- | --- | --- |
| `backend/` | `backend/.env.local` | `backend/.env.example` |
| `frontend/` | `frontend/.env.local` | `frontend/.env.example` |

The root `server.ts` is only a small compatibility shim for the Render start command (`npx tsx server.ts`); all server code is inside `backend/`.

## Run Locally

**Prerequisites:**  Node.js

Do not open `index.html` directly as a `file://` URL. This app uses React/TypeScript modules and must be served by the development server.

1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [backend/.env.local](backend/.env.local) to your Gemini API key.
3. To enable real Gmail OTP delivery, configure either Gmail SMTP (`SMTP_USER` + `SMTP_PASS`, a Google App Password) or an HTTPS email API (`BREVO_API_KEY`, `RESEND_API_KEY`, or `SENDGRID_API_KEY`) in `backend/.env.local`; see [backend/.env.example](backend/.env.example). **Render free web services block outbound SMTP ports 25/465/587**, so a free Render deployment must use an HTTPS email API (Brevo is recommended). Test OTP is not supported: the code never returns an OTP in the API response. Do not commit or share provider credentials.
   The frontend reads its own `VITE_API_URL` from [frontend/.env.local](frontend/.env.local) (see [frontend/.env.example](frontend/.env.example)); it is the backend URL used when the site is opened from a separate frontend URL.
4. Run the app:
   `npm run dev`
5. Open `http://localhost:3000` in your browser.

## Government Updates

The homepage shows six cards — Vacancy, Sarkari Result, Admit Card, Exam, Admission, and Scholarship — one latest active notice per category. The full lists live at `/jobs`; each category, state, and category+state combination gets its own URL automatically (for example `/jobs/vacancy`, `/jobs/rajasthan`, `/jobs/vacancy/rajasthan`). Each notice gets a keyword-rich detail URL such as `/jobs/vacancy/uttar-pradesh/khaki-hospital-nurse-recruitment-2026-a1b2c3`. Old `/updates` links redirect to `/jobs`.

Samvida/contractual posts are a cross-category tag, so they do not add a seventh home card. They are listed at `/jobs/samvida`, with a page per state at `/jobs/samvida/<state>` (for example `/jobs/samvida/uttar-pradesh`). A notice is tagged when its official title or description mentions samvida, contractual, contract basis, outsourcing, guest faculty, part-time, deputation, walk-in, engagement, or the Hindi equivalents संविदा/अनुबंध/करार/वॉक-इन. The same notice still appears in its normal Vacancy/Result card.

`scripts/generate-notices.mjs` (called by `scripts/generate-seo.mjs`) rebuilds these pages from the live public notices API before every build and on the scheduled `SEO catalog sync` GitHub Action. A page is created only while its notice is active, so nothing is created or removed by hand. When a known application deadline passes, the notice is no longer returned by the API, its page is deleted on the next run, and it drops out of the sitemap. Search engines decide when to recrawl; removal from search results is not immediate or guaranteed. Notices imported from the built-in National Testing Agency (NTA) and Staff Selection Commission (SSC) notice boards are grouped into job, result, admit-card, exam, admission, or scholarship from the words in the official notice itself. The same grouping works for Devanagari titles from state boards. Verified state adapters cover the Bihar Staff Selection Commission (BSSC), UP Police Recruitment & Promotion Board (UPPBPB), State Health Society Bihar, and National Health Mission Madhya Pradesh.

Where the official link is a PDF, the backend and the static generator read the document text and fill only the fields it clearly states — total vacancies, qualification, age limit, application fee, application start, and last date. Anything the document does not state continues to read "Not mentioned in the official notice"; scanned PDFs, vague prose, and unrelated fees are rejected rather than guessed. Extracted values are cached in `scripts/notice-facts-cache.json` (keyed by official PDF URL and parser version) so each document is downloaded once, and the scheduled workflow processes a small batch per run. The parser lives in `shared/noticeFacts.mjs` and is covered by `backend/test/noticeFacts.test.ts`.

This is not a universal all-India government jobs API: built-in coverage currently includes the NTA and SSC nationwide notice boards plus the verified Bihar, Uttar Pradesh, and Madhya Pradesh state boards listed above — not every central/state department or scholarship provider. Some state portals still use legacy TLS renegotiation or serve an incomplete certificate chain; `backend/certs/state-roots.pem` contains their public intermediate and root certificates so those sources can be read without disabling certificate verification. No source endpoints are assumed or fabricated; additional state, department, job, and scholarship coverage depends on official feeds configured by an administrator. State-wise samvida pages are generated automatically as soon as a verified official state source publishes matching notices; the project does not scrape arbitrary websites, infer syllabus/eligibility, or invent missing dates. The importer uses dedicated adapters only for these verified boards. Notices with no parseable deadline stay active with a prompt to verify the official notice. A connected MongoDB database is required; the service reports unavailable when persistence is not configured rather than presenting a successful empty result.

To configure additional sources, set `ADMIN_TOKEN` on the backend, open the existing localhost-only **Platform Admin • Security Console**, enter the token, and add each official feed with its category and state/All India label. The source must be HTTPS on a `.gov.in`, `.nic.in`, `.gov`, or `.ac.in` domain. Sources sync on server startup and every six hours; expired notices are swept hourly. The admin panel also provides manual sync and source error status.

The canonical site uses a Cloudflare Worker for `/updates` pages and the sitemap. The `Deploy Cloudflare Worker` GitHub Actions workflow publishes Worker changes after pushes to `main`; repository Actions secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` must be configured for deployment.

## Tool Reviews

Free tools show real public reviews and ratings under each tool page. A review is stored in MongoDB Atlas, so it is visible to every visitor and nothing is kept in the reviewer's browser storage. The API confirms the review is saved before reporting success, and review reads are never cached, so a new review appears immediately. Spam protection uses a hashed IP (never the raw address), an exact-duplicate check, a generous shared-network hourly limit, and a soft timing check based on elapsed form time so a wrong phone clock cannot block a genuine review.

API endpoints:

- `GET /api/tool-reviews/summaries` — rating summary for every tool.
- `GET /api/tool-reviews/:slug` — public reviews for one tool (`limit`, `offset`).
- `POST /api/tool-reviews/:slug` — submit a review (`rating`, `comment`, optional `name`, `language`, `elapsedMs`).
- `GET /api/public/notices` — list currently active notices; optional `state`, `category`, `samvida=1`, `q`, and `limit` filters.
- `GET /api/public/notices/:slug` — notice details; returns `410 Gone` after a known deadline.
- `GET /api/admin/government-updates/sources` — list configured sources (`x-admin-token` required).
- `POST /api/admin/government-updates/sources` — add a source (`name`, `feedUrl`, `category`, `state`; `x-admin-token` required).
- `DELETE /api/admin/government-updates/sources/:id` — stop monitoring a source without deleting its already published notices (`x-admin-token` required).
- `POST /api/admin/government-updates/sync` — manually sync configured sources (`x-admin-token` required).

## Live Chat and Client Camera

Live order chat is delivered over Socket.IO and remains stored on the order for reconnects. When an operator requests a live photo, an online client receives the request in the app; the camera is opened only after the client taps **Allow Camera & Start Live Preview** and grants browser permission. WebRTC streams the client camera preview to the operator, and the client separately captures and submits the requested photo. Camera access requires HTTPS outside localhost. If the client is offline, the operator can share the secure WhatsApp request link.

`WEBRTC_ICE_SERVERS` accepts a JSON array of WebRTC ICE server entries. The default STUN server may work on some networks, but a TURN service is needed for reliable peer-to-peer media across carrier NATs and restrictive firewalls. Configure the TURN server URL and credentials in `.env.local`; use short-lived provider-issued credentials when possible because ICE settings are delivered to participating browsers. Socket.IO runs on the same host and port as the app.

## Operator UPI Profile (Prototype)

Jan Seva Kendra and Form Filler dashboards include an OTP-verified operator UPI ID profile. Only the UPI ID is collected; no bank account number, bank name, or IFSC is requested. The registered mobile number is used to bind the profile and for OTP verification. The OTP is delivered to the registered Gmail address through SMTP or an HTTPS email API; SMS and WhatsApp OTP are not enabled. UPI profiles are currently held in server memory and cleared on restart.

Checkout uses three separate single-recipient `upi://pay` intents after the citizen approves the proof, because plain UPI P2P cannot route one payment to multiple VPAs:

1. **Government Fee** — full government fee to the assigned operator's UPI ID, confirmed by the operator.
2. **Admin Fee** — `ADMIN_COMMISSION_PERCENT` (default 17%) of the service fee to `ADMIN_UPI_ID`, confirmed by an admin using `ADMIN_TOKEN` (sent as the `x-admin-token` header or `adminToken` body to `POST /api/payments/confirm-split`).
3. **Operator Share** — the remaining 83% of the service fee to the operator's UPI ID, confirmed by the operator.

The citizen total is `govtFee + serviceFee`; the admin fee is carved out of the service fee, not added on top. When all three legs are confirmed the order is marked paid in-app (`isPaymentDoneInApp`) and WhatsApp dispatch unlocks. A submitted UTR alone does not confirm payment. The app does not implement payment-provider webhooks; per-leg confirmation is manual. Per-operator pricing and all orders/chats are stored server-side and filtered by account (client, Jan Seva operator, or form filler).
# fillupo.in
