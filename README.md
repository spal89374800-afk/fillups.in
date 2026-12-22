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

## Jobs & Yojana Portal

The homepage shows six cards — Vacancy / Sarkari Naukri, Sarkari Result, Admit Card, Exam / Syllabus, Admission, and Scholarship. The home cards stay on the home screen; clicking a card opens the fillupo.in jobs & yojana portal (`/permanent-jobs`, `/results`, `/admit-card`, `/syllabus`, `/admission`, `/scholarships`).

Portal content is served by the backend (`/api/items`, `/api/urgent`, etc.) from the jobs portal catalog store (`backend/jobsPortal/data/synced-catalog.json`, or MongoDB when `MONGODB_URI` is configured). `scripts/generate-app-routes.mts` (during build) creates static route shells and adds those routes to `dist/sitemap.xml` so direct links/refresh work on a static host.

`scripts/generate-seo.mjs` generates crawlable service pages and the base sitemap. `.github/workflows/seo-sync.yml` runs every 30 minutes: it refreshes the catalog snapshot from the live API (when available), regenerates SEO files, and commits only when something changed. Legacy `/jobs` and `/updates` notice pages are not generated or sitemapped; those paths boot the new portal.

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
