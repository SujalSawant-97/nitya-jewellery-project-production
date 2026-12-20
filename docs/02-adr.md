# Architecture Decision Records (ADRs)

- **Project:** Nitya Jewellery — E-Commerce & Bridal Rental PWA
- **Architecture Theme:** _"₹0-Until-Growth Architecture"_
- **Purpose:** Documents the core technical trade-offs, rejected alternatives, and operational reasoning behind the production system. Every decision optimizes for a **20–50 daily visitor** local retail business, a **₹100–₹500/month** operating budget, budget Android 4G performance, and zero-dependency maintainability.

---

## Summary Matrix

| ADR         | Decision Area                 | Chosen Option                                                                    | Rejected Option(s)                               | Monthly Cost |
| ----------- | ----------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------ | ------------ |
| **ADR-001** | Hosting & Architecture        | Next.js Modular Monolith on Cloudflare Pages/Workers Free                        | Vercel Hobby Free, Microservices                 | ₹0           |
| **ADR-002** | Primary Database & ORM        | Neon PostgreSQL Free + Drizzle ORM + Hand-Written SQL Migrations                 | Supabase Free, Cloudflare D1                     | ₹0           |
| **ADR-003** | Media Storage & Delivery      | Hybrid: ImageKit Forever Free (Public) + Backblaze B2 Private Bucket (Proofs)    | Supabase Storage, Cloudflare R2, Single-Bucket B2 | ₹0           |
| **ADR-004** | Payments                      | Dynamic UPI QR Image + 12-Digit UTR Manual Verification                          | Razorpay / Cashfree PG, Clickable `upi://` Links | ₹0           |
| **ADR-005** | Customer Identity & Comms     | Phone-Keyed Guest Checkout + `/track/[token]` + WhatsApp `wa.me`                 | SMS OTP (TRAI DLT), Mandatory Signup             | ₹0           |
| **ADR-006** | Staff Auth & Authorization    | Custom `jose` HttpOnly Cookies + Web Crypto PBKDF2 (`SHOP_ADMIN` / `SUPERADMIN`) | Better-Auth, Clerk / Auth0                       | ₹0           |
| **ADR-007** | Geolocation & Shipping        | Browser GPS + Haversine Formula + Pune PIN Prefix Lookup                         | Google Maps Distance Matrix / Places API         | ₹0           |
| **ADR-008** | Local Delivery (Porter)       | Admin 1-Click "Copy Porter Dispatch" Helper + Tracking URL Field                 | Porter Enterprise API                            | ₹0           |
| **ADR-009** | UI Performance & Demo Sandbox | Tailwind + shadcn/ui + CSS Transitions + Separate Seeded Demo Env (`DEMO_ADMIN`) | Framer Motion, In-App `/demo` Mock Routes        | ₹0           |
| **ADR-010** | Uptime & Error Monitoring     | Better Stack Free (`/api/health`) + Sentry Developer Free                        | UptimeRobot Free                                 | ₹0           |

---

## ADR-001: Modular Monolith on Cloudflare Pages/Workers Free over Vercel Hobby

- **Status:** Accepted
- **Context:** The application serves 20–50 daily visitors (~1–5 peak requests/minute) for a real commercial jewelry business taking prepaid orders. We need Server Components for fast 4G rendering and Server Actions for mutations, at ₹0/month hosting cost.
- **Options Considered:**

1. **Vercel Hobby (Free):** Best-in-class Next.js support, _but_ Vercel's Hobby Fair Use policy explicitly prohibits commercial, revenue-generating storefronts. Upgrading to Vercel Pro ($20/month ≈ ₹1,700/month) exceeds the client's entire budget.
2. **Microservices / Separate Backend VPS:** Unnecessary operational overhead and monthly server bills for < 5 requests/minute.
3. **Cloudflare Pages/Workers Free (`@opennextjs/cloudflare`):** Explicitly permits commercial applications on the free tier, provides unlimited static asset bandwidth, and includes 100,000 Worker requests/day.

- **Decision:** Build a single **Next.js App Router Modular Monolith** deployed on **Cloudflare Pages/Workers Free**.
- **Trade-offs & Consequences:** Adapting Next.js App Router to the Cloudflare Workers runtime requires ~1 day of initial OpenNext configuration and respecting the 10 ms CPU-time cap per request, in exchange for permanent, Terms-of-Service-compliant ₹0/month commercial hosting.

---

## ADR-002: Neon PostgreSQL + Drizzle ORM over Supabase BaaS & Cloudflare D1

- **Status:** Accepted
- **Context:** We need a relational database supporting strict INR currency precision, ACID transactions, row-level locking (`FOR UPDATE`) to prevent double-selling single-piece jewelry, and genuine SQL/migration ownership without BaaS lock-in.
- **Options Considered:**

1. **Supabase Free:** Caps database size at 500 MB, pauses projects after 7 days of inactivity, and encourages tight coupling to a proprietary BaaS SDK.
2. **Cloudflare D1:** Generous 5 GB limit, _but_ uses SQLite, which lacks full PostgreSQL row-level `FOR UPDATE` locking and native Postgres concurrency primitives.
3. **Neon PostgreSQL Free + Drizzle ORM (`@neondatabase/serverless`):** Provides 1 GB storage and 100 CU-hours/month (400 active compute hours/month at 0.25 CU) with no credit card required and no 7-day deletion/pause trap.

- **Decision:** Use **Neon PostgreSQL Free** with **Drizzle ORM** for typed queries and **hand-written SQL migrations** for schema, constraints, and indexes.
- **Capacity Math:** Text rows for 5,000 products, 50,000 customers, and 100,000 orders consume < 180 MB (under 20% of 1 GB). At 20–50 visitors/day, compute usage stays around 15–30 CU-hours/month.
- **Trade-offs & Consequences:** Neon scales compute to zero after 5 minutes of inactivity, introducing a ~1–2 second cold-start delay on the first idle request, in exchange for true PostgreSQL transactional safety and zero BaaS lock-in.

---

## ADR-003: Hybrid Media Storage — ImageKit Forever Free (Public) + Backblaze B2 Private Bucket (Proofs)

- **Status:** Accepted
- **Context:** Jewelry buyers rely on visual inspection (sharp product photos plus a hero video showcase), while serverless platforms cap request bodies at 4.5 MB (blocking server-proxied media uploads). We also need to stay on strictly no-credit-card free tiers for V1 launch, keep customer UPI payment screenshots completely private, and avoid managing a custom CDN subdomain/public bucket CORS pipeline for catalog media.
- **Options Considered:**

1. **Supabase Storage:** 5 GB monthly egress cap would be exhausted quickly by image/video views.
2. **Cloudflare R2 Free:** Offers 10 GB storage and ₹0 egress, _but_ requires a payment card on file to activate.
3. **Backblaze B2 Alone (Public + Private Buckets):** 10 GB free with no credit card, _but_ lacks built-in image/video CDN transformation and adds public bucket CORS/domain setup for catalog media.
4. **Hybrid — ImageKit Forever Free (Public Media) + Backblaze B2 Private Bucket (Private Proofs):** Gives built-in image/video optimization & global CDN for public catalog media alongside an isolated, zero-card S3-compatible private bucket for sensitive UPI payment screenshots.

- **Decision:**

1. **Public Media → ImageKit Forever Free (`@imagekit/next` + `@imagekit/nodejs`):**
   - Stores product images, 1 active compressed hero video (with `preload="none"` and ImageKit's auto `ik-thumbnail.jpg` poster — no separate uploaded thumbnail), and public review photos (`$0/mo`, no credit card, **3 GB DAM storage**, **20 GB/mo bandwidth**, **500 video units/mo**, **25 MB max image / 100 MB max video upload**).
   - **Categories** have no separate image uploader (text filter chips or reuse a product image), and **homepage featured/mid-page sections** pull directly from `products` (`isFeatured = true`, `isActive = true`).
   - Uses **`@imagekit/next`** for server upload auth (`getUploadAuthParams` from `@imagekit/next/server`), client uploads (`upload()`), and `<Image>` / `<Video>` / `buildSrc` rendering.
   - Uses **`@imagekit/nodejs`** **strictly** for server-side deletion of orphaned files directly by `fileId` (no file-search lookup workaround).
   - Every ImageKit-backed table stores both a relative `filePath` (in existing `*_key` / `*_object_key` columns, keeping `IMAGEKIT_URL_ENDPOINT` swappable) and a nullable `*_file_id` column (`public_object_file_id`, `public_video_file_id`, `fallback_static_upi_qr_file_id`, `review_photo_file_id`) so deletes/replacements are a single direct SDK call.
   - Because Forever Free includes **0 custom domains**, public media uses the default `ik.imagekit.io/<id>` URL endpoint (`IMAGEKIT_URL_ENDPOINT`), not `media.nityajewellery.in`.
2. **Private Media → Backblaze B2 Private Bucket (`@aws-sdk/client-s3`):**
   - Stores customer UPI payment screenshots in an isolated private bucket (no credit card, **first 10 GB free**, free Class A/B/C API calls, **free egress up to 3× average monthly storage**).
   - Accessed only via short-lived S3-compatible presigned `PUT`/`GET` URLs using provider-agnostic `S3_*` env vars. Existing `*_key` DB columns store ImageKit file paths for public media and B2 object keys for private proofs.
3. **Scope Discipline & Orphan Cleanup:** Keep **1 active compressed hero video** alongside sharp WebP product images (5–6 per item) so monthly traffic stays well inside ImageKit's 20 GB/mo bandwidth and 500 video units/mo caps. Automatically delete orphaned ImageKit files by `fileId` on delete/replace (products, removed product images during edit, hero video, and later fallback QR / review photos).

- **Trade-offs & Consequences:** ImageKit Forever Free includes **0 custom domains** (public URLs serve from `ik.imagekit.io/<id>` rather than `media.nityajewellery.in`) and its **20 GB/mo bandwidth limit is a hard stop until the monthly reset**—acceptable for early V1 traffic (~20–50 daily visitors), with a clean upgrade or S3-compatible swap path via `*_key` columns if traffic scales.

---

## ADR-004: Dynamic UPI QR Image + Manual 12-Digit UTR Verification over Payment Gateways

- **Status:** Accepted
- **Context:** Nitya Jewellery enforces a strict **"No COD / No Returns"** policy (100% prepaid via UPI). Early monthly GMV is projected at ₹15,000–₹30,000/month.
- **Options Considered:**

1. **Razorpay / Cashfree / PhonePe PG:** Charges ~2% + 18% GST (2.36% effective fee = ₹350–₹700/month, exceeding the total hosting budget) and requires full RBI payment-aggregator business KYC.
2. **Clickable `upi://pay` Browser Deep Links:** In 2026, GPay and PhonePe frequently block unverified P2P `upi://pay` intents triggered from mobile Chrome/Safari with security warnings.
3. **Rendered Dynamic UPI QR Image + 12-Digit UTR Verification:** Renders a static QR image (`qrcode` package) encoding the shop's UPI ID, exact order total, and Order Number, followed by customer UTR/screenshot submission and manual admin confirmation.

- **Decision:** Generate a **non-clickable Dynamic UPI QR image** (plus copyable UPI ID) on the order screen, require the customer's **12-digit UTR** (and optional screenshot), and verify payment via an explicit admin state machine (`AWAITING_PAYMENT → UTR_SUBMITTED → VERIFIED_PAID`).
- **Trade-offs & Consequences:** The shop owner spends ~2–5 minutes daily matching UTRs against their bank/UPI app before packing, in exchange for ₹0 transaction fees, zero KYC friction, and reliable QR scanning across all UPI apps. _(Revisit Razorpay once monthly GMV exceeds ₹1–2 lakh.)_

---

## ADR-005: Phone-Keyed Guest Checkout + WhatsApp Click-to-Chat over SMS OTP

- **Status:** Accepted
- **Context:** Local Indian shoppers expect fast mobile checkout without mandatory account creation. Meanwhile, automated SMS OTPs in India require TRAI DLT registration (~₹5,900/year) plus per-SMS fees.
- **Options Considered:**

1. **SMS OTP (MSG91 / Twilio):** Disproportionate ₹5,900/year compliance cost and setup overhead.
2. **Mandatory Email/Password Signup:** High cart abandonment for local imitation jewelry shoppers.
3. **Phone-Keyed Guest Checkout + Private Tracking Link + WhatsApp `wa.me`:** Normalizes the buyer's 10-digit Indian phone number (validated via Zod), upserts a `customers` record, generates an unguessable `/track/[token]` URL, and pairs it with free `[https://wa.me/91](https://wa.me/91)...` click-to-chat links.

- **Decision:** Use **guest checkout keyed by normalized 10-digit phone number** with an in-app order timeline (`/track/[token]`) and **1-tap WhatsApp click-to-chat helpers** (for customers to send payment screenshots and for the owner to send status/tracking links).
- **Trade-offs & Consequences:** Phone ownership is verified operationally during the shop owner's payment/rental confirmation call or WhatsApp chat rather than via automated OTP, saving ₹5,900/year and removing signup friction.

---

## ADR-006: Custom `jose` Session Cookies + Web Crypto PBKDF2 over Better-Auth & Clerk

- **Status:** Accepted
- **Context:** Over 95% of traffic is unauthenticated guest browsing/checkout; only 2–3 staff accounts (`SHOP_ADMIN` and `SUPERADMIN`) require authentication. Cloudflare Workers Free enforces a strict **10 ms CPU-time cap** per request.
- **Options Considered:**

1. **Clerk / Auth0:** External SaaS dependency with MAU limits and unnecessary consumer auth complexity.
2. **Better-Auth:** Designed around email/OAuth user/session/account tables that clash with phone-keyed guest checkout and require database session lookups on every request.
3. **Custom `jose` Signed Cookies + Native Web Crypto (`crypto.subtle` PBKDF2):** ~130 lines of TypeScript using Web Standard APIs built into Cloudflare Workers.

- **Decision:** Implement custom stateless `HS256` JWT session cookies (`HttpOnly`, `Secure`, `SameSite=Lax`) using **`jose`** and password hashing via native **`crypto.subtle` PBKDF2** for `staff_users`, separating business settings (`/admin/settings` for `SHOP_ADMIN`) from system/geo/staff-reset controls (`/superadmin` for `SUPERADMIN`), backed by a `settings_audit_logs` table.
- **Trade-offs & Consequences:** No out-of-the-box OAuth or self-service email password reset (`SUPERADMIN` resets forgotten owner passwords), in exchange for < 1 ms CPU execution on Workers, zero per-request session DB queries, and complete security ownership.

---

## ADR-007: Browser Geolocation + Haversine Formula + Pune PIN Fallback over Google Maps API

- **Status:** Accepted
- **Context:** Bridal rentals are restricted to customers within **5 km** of Dehugaon, Pune, while shipping fees are flat **₹50 within Pune** and **₹150 outside Pune**.
- **Options Considered:**

1. **Google Maps Distance Matrix / Places API:** Requires a billing-enabled credit/debit card and incurs per-lookup charges.
2. **OpenStreetMap Nominatim:** Enforces a strict 1 request/second non-commercial usage policy.
3. **Browser Geolocation API + Haversine Math + Hardcoded Pune PIN Prefixes (`411`, `412`):** Zero external API calls.

- **Decision:** Determine Pune vs. outside-Pune shipping deterministically from the **6-digit delivery PIN prefix** at checkout, and gate bridal rental requests using **`navigator.geolocation` + the Haversine formula** against Dehugaon's coordinates (with a Pune PIN fallback if the user's browser denies location permission).
- **Trade-offs & Consequences:** Haversine calculates straight-line distance rather than road distance (compensated by making the km threshold configurable by `SHOP_ADMIN`), in exchange for ₹0 cost and zero third-party rate limits.

---

## ADR-008: Admin 1-Click Porter Copy Helper over Porter Enterprise API

- **Status:** Accepted
- **Context:** Local Pune orders are dispatched via Porter, while outside-Pune orders use standard courier.
- **Options Considered:**

1. **Porter Enterprise API:** Requires B2B enterprise onboarding, GST/business PAN verification, and prepaid API wallets—disproportionate for a single neighborhood store.
2. **Admin 1-Click "Copy Porter Dispatch" Formatter:** A button in `/admin/orders` that formats Pickup address, Customer name, Phone, Drop address, Google Maps pin link, and Order Number to clipboard, paired with a field to paste back the Porter tracking link.

- **Decision:** Build the **1-Click Copy Porter Dispatch helper** and tracking URL input inside `/admin/orders`.
- **Trade-offs & Consequences:** The shop owner spends ~15 seconds pasting the formatted block into the consumer Porter app per local order, avoiding enterprise KYC and prepaid wallet lock-up.

---

## ADR-009: Lean UI & Dual-Environment Sandbox (`DEMO_ADMIN`) over Framer Motion & In-App Mock Routes

- **Status:** Accepted
- **Context:** The storefront must load quickly on budget Android devices over 4G, and recruiters/interviewers need a safe way to test the Admin Dashboard without altering live shop orders.
- **Options Considered:**

1. **Framer Motion + In-App `/demo/*` Mock Routes:** Framer Motion adds ~35–45 KB gzipped JavaScript to mobile bundles, and building fake in-memory `/demo/*` routes duplicates routing and business logic.
2. **Tailwind CSS + shadcn/ui + CSS Transitions + Separate Demo Deployment:** Deploy the exact same codebase to a second Cloudflare Pages URL (`*.pages.dev`) connected to a separate free Neon database seeded via `seed.ts` with `DEMO_MODE=true`.

- **Decision:** Skip Framer Motion in favor of native CSS/Tailwind transitions. When `DEMO_MODE=true`, display a top sandbox banner with a **1-Click Demo Admin Login** that issues a `DEMO_ADMIN` session cookie, allowing full exploration of `/admin` while blocking edits to `upi_id`, passwords, and core seed records.
- **Trade-offs & Consequences:** Requires maintaining a second set of environment variables on Cloudflare Pages, in exchange for fast mobile performance, zero duplicate routes, and 100% isolation of the client's live store (`nityajewellery.in`).

---

## ADR-010: Better Stack + Sentry Free Tier over UptimeRobot

- **Status:** Accepted
- **Context:** Production reliability requires immediate alerts if the storefront or Neon database goes down, plus stack-trace capture for runtime bugs.
- **Options Considered:**

1. **UptimeRobot Free:** Updated its free-tier terms in late 2024 to personal use only, excluding commercial websites.
2. **Better Stack Free + Sentry Developer Free:** Better Stack provides 10 monitors with 3-minute check intervals and commercial usage permitted; Sentry Free captures up to 5,000 errors/month.

- **Decision:** Expose a lightweight `GET /api/health` endpoint (verifying database connectivity via `SELECT 1`) monitored every 3 minutes by **Better Stack Free**, paired with **Sentry Free** for frontend and Worker exception tracking.
- **Trade-offs & Consequences:** None—delivers commercial-compliant uptime monitoring and crash reporting at ₹0/month.

---
