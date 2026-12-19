# Jewellery 3D Platform — Master Plan

> Working name: **`<Brand>`** (replace everywhere once decided)
> Domain: **`yourdomain.com`** (replace with your company domain)
> Version: 1.0 · Date: 18 Dec 2026 · Status: Planning

---

## Table of contents

1. [Summary](#1-summary)
2. [Research: how RenderMyJewelry works](#2-research-how-rendermyjewelry-works)
3. [Who we serve and why they pay](#3-who-we-serve-and-why-they-pay)
4. [Features we offer](#4-features-we-offer)
5. [Plans for customers](#5-plans-for-customers)
6. [Technical architecture (100% free / open source)](#6-technical-architecture-100-free--open-source)
7. [Upload and file processing](#7-upload-and-file-processing)
8. [The 3D viewer (360°)](#8-the-3d-viewer-360)
9. [Security and protecting designs](#9-security-and-protecting-designs)
10. [Login: is Google Sign-In required?](#10-login-is-google-sign-in-required)
11. [Android app (Play Store)](#11-android-app-play-store)
12. [Outside services: required, optional, cost](#12-outside-services-required-optional-cost)
13. [Legal and compliance (India)](#13-legal-and-compliance-india)
14. [Database design](#14-database-design)
15. [API design](#15-api-design)
16. [Roadmap and timeline](#16-roadmap-and-timeline)
17. [Cost summary](#17-cost-summary)
18. [Risks and how we handle them](#18-risks-and-how-we-handle-them)
19. [Decisions still open](#19-decisions-still-open)
20. [Project folder structure](#20-project-folder-structure)

---

## 1. Summary

**What:** A platform where jewellers upload a 3D design (CAD file) and instantly get a realistic, spinning **360° 3D view** with sparkling diamonds and real-looking gold, which they share with buyers as a link, QR code, website embed or through our Android app.

**For whom:** Jewellery manufacturers, retail shops, online sellers and CAD designers, starting with India.

**How it's built:** Entirely with free, open-source software on our own server and domain. **No AI is needed.** The 3D rendering runs on the buyer's own phone or computer, so our server stays cheap.

**Why we can win:** Competitors (e.g. RenderMyJewelry) are generic. We focus on Indian jewellers: live gold-rate pricing, WhatsApp-first sharing, Hindi and Gujarati, UPI payments, showroom mode, and **stronger design protection**.

---

## 2. Research: how RenderMyJewelry works

Studied from the public preview page `app.rendermyjewelry.com/preview/<id>?ar=1`.

| Part | What they use |
|---|---|
| Website | Next.js / React |
| 3D engine | Three.js (r182) on WebGL, in the browser |
| Diamond look | Custom refraction shader (code based on WebGI, a paid jewellery renderer) |
| Model files | GLB/GLTF with Draco and KTX2 compression; Rhino `.3dm` via rhino3dm |
| Lighting | HDR/EXR environment maps; separate lighting for metal and for gems |
| Effects | SSR reflections, SSAO, bloom, AgX/ACES tone mapping |
| Backend | Supabase (database + serverless functions) |
| File storage | Google Drive, passed through their server |
| AR try-on | Google MediaPipe Hand Landmarker, in the browser |

**How a preview works:** the page calls `get-project-public?project_id=…`, which returns a JSON "recipe" (metal, gem, lighting, camera, colour options, AR fit) plus a model file URL. Three.js rebuilds the scene from that.

**Weaknesses we will do better on:**
- The public API returns **everything**: full editor settings, the model file link, the shop's phone number and the owner's paid status. Anyone can read it in minutes.
- The model file is reachable through a plain URL, so designs can be downloaded.
- Mesh names (e.g. `Diamond_Marquise`) are exposed.
- No India-specific features (gold rate, GST, local languages, UPI).

---

## 3. Who we serve and why they pay

| Customer | Their problem | What we give them |
|---|---|---|
| **Manufacturers** | Making samples costs money; designs get copied | Show designs before casting; protected 3D, so the production file never leaves our server |
| **Retail shops** | Can't stock every design or every metal colour | Show any design in any metal or stone on a tablet in the shop; QR codes on display cards |
| **Online sellers** | Flat photos don't sell expensive pieces | 360° view, Reels videos, product images for e-commerce |
| **CAD designers** | Clients can't picture a design from screenshots | A share link the client can spin and approve |

**What buyers (the jeweller's customers) need:** only a link. No app, no login.

---

## 4. Features we offer

### 4.1 Core (Phase 1)
- **Upload CAD:** `.glb`, `.gltf`, `.stl`, `.obj`, `.3dm` (see §7 for limits)
- **360° viewer:** auto-spin, drag to rotate, pinch to zoom, realistic metal and diamonds
- **Material assignment:** click a part and mark it as metal or stone
- **Colour options for buyers:** metal (yellow, rose and white gold, platinum, silver) and stone (diamond, ruby, emerald, sapphire, coloured diamonds)
- **Share link:** `v.yourdomain.com/k8Xq2mP9zL`
- **QR code:** download a PNG or a print-ready PDF for tags and display cards
- **WhatsApp / call enquiry button** on every viewer

### 4.2 Marketing tools (Phase 2)
- **Image export:** high-quality stills from any angle, white or coloured background
- **360° video export:** MP4 for Instagram Reels and WhatsApp Status (recorded in the browser; free)
- **Catalogue page:** all designs on one page with category filters, one shareable link
- **Branding:** the jeweller's logo, colours and name on the viewer; no `<Brand>` watermark on paid plans
- **Website embed:** copy-paste `<iframe>` code for their website, Shopify or WooCommerce

### 4.3 Features aimed at India (Phase 3)
- **Live price:** (gold rate × weight) + making charges + stone price + GST, shown under the viewer
- **Product details:** gold weight, purity (14K/18K/22K), diamond carat, colour and clarity, BIS hallmark
- **WhatsApp-first:** sharing, enquiries and catalogues through WhatsApp
- **Languages:** English, Hindi, Gujarati
- **Pricing in ₹** with UPI payment

### 4.4 Premium (Phase 4)
- **AR ring try-on:** the buyer sees the ring on their own hand through the phone camera (MediaPipe, free, runs on the phone)
- **Analytics:** views per design, most-chosen colours, enquiry clicks, top cities
- **Team accounts:** several staff in one business, with roles
- **Showroom mode:** fullscreen tablet mode for the shop, works offline
- **Password-protected and expiring links** for private client designs
- **Custom domain:** e.g. `3d.jewellername.com`

---

## 5. Plans for customers

Set the ₹ prices after checking competitors and talking to 10–20 local jewellers.

| | **Free** | **Pro** | **Business** |
|---|---|---|---|
| For | Trying it out | Small shops, designers | Brands, manufacturers |
| Designs | 3–5 | 50–100 | Unlimited |
| 360° viewer + share link | ✅ | ✅ | ✅ |
| Colour options | Metal only | ✅ | ✅ |
| QR codes | ✅ | ✅ | ✅ |
| WhatsApp button | ✅ | ✅ | ✅ |
| `<Brand>` watermark | Shown | Removed | Removed |
| Image + video export | — | ✅ | ✅ |
| Own logo | — | ✅ | ✅ |
| Catalogue page | — | ✅ | ✅ |
| Website embed | — | — | ✅ |
| Live gold price | — | ✅ | ✅ |
| Protection Level 2 / 3 (§9.2) | — | Level 2 | Level 2 + 3 |
| Analytics | — | Basic | Full |
| AR try-on | — | — | ✅ |
| Team accounts | — | — | ✅ |
| Custom domain | — | — | ✅ |

Optional extra income: **CAD-to-render service**, where our team prepares and styles designs for jewellers who don't have time.

---

## 6. Technical architecture (100% free / open source)

### 6.1 Overview

```
                 ┌───────────────────────────────────────────────┐
 Jeweller ──────►│ app.yourdomain.com   (Dashboard: Next.js)     │
 Android app ───►│ api.yourdomain.com   (API: Node.js)           │
                 │        │                                       │
                 │        ├── MongoDB (users, designs, plans)     │
                 │        ├── Redis + job queue (file processing) │
                 │        ├── Worker (convert, compress, encrypt) │
                 │        └── Encrypted file storage (disk)       │
 Buyer ─────────►│ v.yourdomain.com     (Viewer: Three.js)       │
                 └───────────────────────────────────────────────┘
                   Nginx + Let's Encrypt (HTTPS) · Cloudflare free (optional)
```

### 6.2 Stack

| Layer | Choice | Licence / cost |
|---|---|---|
| Server OS | Ubuntu 24.04 LTS | Free |
| Containers | Docker + Docker Compose | Free |
| Web server / HTTPS | Nginx + Let's Encrypt (Certbot) | Free |
| Dashboard website | Next.js + React + TypeScript | MIT |
| API | Node.js (Fastify or NestJS) + TypeScript | MIT |
| Database | MongoDB Community Server + Mongoose (ODM) | Free (SSPL server; Mongoose MIT) |
| Job queue | Redis + BullMQ | Free / MIT |
| 3D viewer | Three.js + React Three Fiber + drei | MIT |
| File conversion | gltf-transform, Draco, rhino3dm, Three.js loaders | MIT / Apache |
| Android app | React Native (Expo) | MIT |
| Hand tracking (AR) | MediaPipe Tasks Vision | Apache 2.0 |
| Lighting files | Poly Haven HDRIs | CC0 |
| Virus scan | ClamAV | GPL (runs as a separate service) |
| Monitoring | Uptime Kuma, Grafana/Prometheus (later) | Free |

### 6.3 Subdomains

| Subdomain | Purpose |
|---|---|
| `yourdomain.com` | Marketing website, pricing, sign-up |
| `app.yourdomain.com` | Jeweller dashboard |
| `api.yourdomain.com` | API |
| `v.yourdomain.com` | Public 3D viewer links (kept separate from the dashboard for security) |

### 6.4 Server size

Rendering runs on the buyer's device, so the server only stores and sends files and converts each upload once.

| Stage | Server |
|---|---|
| Start / MVP | 2 CPU · 4 GB RAM · 80 GB SSD (2 GB RAM works without Level 3 image rendering) |
| 100+ active jewellers | 4 CPU · 8 GB RAM · 200 GB SSD + Cloudflare free CDN |
| Growth | Separate MongoDB server (replica set for safety), object storage (e.g. MinIO, self-hosted, free) |

---

## 7. Upload and file processing

### 7.1 Formats

| Format | Support | Notes |
|---|---|---|
| `.glb` / `.gltf` | ✅ Best | Keeps parts and names. **Recommend this to jewellers.** |
| `.stl` | ✅ | Often one single mesh; we split it into separate parts automatically, then the jeweller marks metal vs stone |
| `.obj` | ✅ | Usually keeps parts |
| `.3dm` (Rhino, MatrixGold) | ⚠️ Partial | The free rhino3dm library **cannot turn NURBS surfaces into meshes**. It only works if the file was saved with render meshes. Otherwise ask the jeweller to export STL/GLB. (Full support would need Rhino.Compute, which requires a paid Rhino licence.) |
| JewelCAD `.jcd` | ❌ | Ask for STL export |

**Limits:** 100 MB per file (Pro/Business), 25 MB (Free).

### 7.2 Processing pipeline

```
Upload (HTTPS, chunked, resumable)
  → Check type + size + virus scan (ClamAV)
  → Save ORIGINAL encrypted (AES-256-GCM) in private storage  ← never sent to buyers
  → Worker job:
      1. Convert to GLB
      2. Fix scale/units (mm), centre the model, fix normals
      3. Split into parts; guess metal vs stone by name/shape
      4. Rename meshes to random IDs (hide "Diamond_Marquise" etc.)
      5. Make the VIEWER version: simplify mesh (Level 2), Draco compress
      6. Encrypt viewer version, split into chunks
      7. Generate thumbnail
  → Jeweller opens editor: confirm metal/stone parts, pick colours, camera, background
  → Publish → share link + QR code
```

---

## 8. The 3D viewer (360°)

### 8.1 Making jewellery look real
- **Metal:** Three.js `MeshPhysicalMaterial` with metal presets (colour, roughness) and a studio HDR for reflections.
- **Diamonds:** a refraction shader that bounces light inside the stone. Start with the open-source `MeshRefractionMaterial` (drei, MIT), with diamond IOR 2.42, dispersion for rainbow "fire", and 3–6 ray bounces. **This is the hardest part and needs the most tuning time.**
- **Separate lighting** for metal and gems (the same trick the competitor uses).
- **Effects:** tone mapping (AgX/ACES), light bloom on sparkles, contact shadow under the piece.
- **Quality modes:** "High" on desktop and new phones, "Fast" on older phones (fewer bounces, lower resolution). Chosen automatically by device speed.

### 8.2 Controls
Auto-spin, drag to rotate, pinch and scroll to zoom, double-tap to reset, fullscreen, colour buttons, WhatsApp button, optional price panel.

### 8.3 Speed targets
- First view in under **3 seconds** on 4G
- **60 fps** on desktop, **30+ fps** on mid-range Android
- Viewer model under **5 MB** after compression

---

## 9. Security and protecting designs

> **Honest rule:** anything shown live as 3D in a browser must reach the buyer's device, so it can never be 100% copy-proof. We make copying **very hard**, make copied files **useless for manufacturing**, and for top designs send **no 3D file at all**.

### 9.1 Keeping uploaded files safe (server)

| Protection | Detail |
|---|---|
| HTTPS everywhere | Let's Encrypt; HSTS enabled; TLS 1.2+ only |
| Encryption at rest | Every file AES-256-GCM, its own key per file; keys encrypted with a master key kept outside the file storage (env/secret file, later a KMS) |
| Private storage | Files outside the web root; served only through the API after permission checks |
| Random IDs | Non-guessable IDs (e.g. 10+ random characters / UUID) for designs and links |
| Login security | Argon2 password hashing, 2FA option, **2FA required for admins** |
| Upload checks | File type check by content (not just extension), size limits, ClamAV scan |
| Rate limiting + firewall | Nginx rate limits, UFW firewall, Fail2ban, Cloudflare free plan (DDoS + bot protection) |
| Server hardening | SSH keys only (no password login), no root login, automatic security updates |
| Encrypted backups | Daily database (`mongodump`) + file backups, encrypted, kept on a second location |
| Audit logs | Who uploaded, viewed, changed or deleted what, and when |

### 9.2 Protection levels for the 3D view (jeweller chooses per design)

| Level | How it works | Protection | Cost |
|---|---|---|---|
| **1. Protected 3D** (default) | Encrypted, chunked model; one-time links that expire in ~60 s; only works on our domain; decrypted only in memory | Hard to copy (stops almost everyone) | Free |
| **2. Preview-quality 3D** | Level 1 + buyers get a slightly simplified mesh; the exact production file never leaves the server | Even if copied, **not usable for casting** | Free |
| **3. Image-based 360°** | Server renders ~72 images of the spinning piece; buyer receives only pictures | **Practically uncopyable**: no 3D file is ever sent | Free (server CPU, a few minutes per design) |

**Level 1 details:**
- No direct file URL. The viewer asks for a **signed token** tied to the session and domain; it expires in about 60 seconds.
- Model encrypted with AES-GCM (WebCrypto) and decrypted inside a Web Worker. Never saved as a normal `.glb`.
- Random mesh names, Draco compression, data split into chunks.
- **Domain lock** (CORS + Referer/Origin checks + Content-Security-Policy `frame-ancestors`) so other sites can't load our viewer or models, except jewellers' approved embed domains.
- **Invisible watermark** in the geometry (tiny per-account changes), so a leaked copy can be traced to the account.
- Note: Level 1 makes copying much harder but cannot fully stop an expert, which is why Levels 2 and 3 exist.

### 9.3 Hiding what the API sends
- Public viewer API returns **only what the viewer needs**: no owner details, plan status, internal IDs or phone numbers (the WhatsApp button goes through our redirect link, e.g. `/e/<design>`).
- Viewer settings are compiled on the server into a small format, not the full editor JSON.
- **No secret keys** in website or app code; secrets only on the server.
- Viewer JavaScript minified and obfuscated (protects our diamond shader and logic).
- Bot detection: block clients that request many designs quickly.

### 9.4 Android app security
- R8/ProGuard shrinking and obfuscation (built into Android, free)
- **Play Integrity API** (free) to confirm requests come from our genuine app
- Login tokens in encrypted storage (Android Keystore / `expo-secure-store`)
- `FLAG_SECURE` to block screenshots on private designs (optional per design)

### 9.5 Protecting the business idea
- The idea (a 3D jewellery viewer) can't be owned, since competitors already exist.
- **Trademark** our name and logo in India.
- Source code is automatically our copyright: **private repository**, NDAs for developers and freelancers.
- Terms of service forbid scraping, copying and reverse engineering; jewellers keep full ownership of their designs.
- Our real moat: India features, speed, support, and being the best at protection.

**Selling line:** *"Your designs are encrypted on our servers, never shared as downloadable files, and you choose the protection level for each design. Your production CAD file never leaves our server."*

---

## 10. Login: is Google Sign-In required?

**No, Google Sign-In is not required.** It is free and makes sign-up easier, so we recommend offering it as one option.

| Method | Required? | Cost | Recommendation |
|---|---|---|---|
| **Email + password** | Yes (base method) | Free | ✅ Phase 1 |
| **Email OTP / magic link** | Optional | Free on email free tiers | ✅ Phase 1 (also used for "forgot password") |
| **Google Sign-In** | **Optional** | Free (Google Cloud OAuth client; on Android via Credential Manager) | ✅ Phase 1–2, most jewellers have Gmail |
| **Phone OTP (SMS)** | Optional | **Paid per SMS**; India requires DLT registration of the sender and templates | ⏳ Later, if jewellers ask |
| **WhatsApp OTP** | Optional | **Paid** per message through WhatsApp Business API | ⏳ Later |
| Apple Sign-In | Only for iOS, and only if we offer other social logins in the iOS app | Apple developer account (paid) | ⏳ When iOS app comes |

**Buyers never need to log in.** They only open links.

**To set up Google Sign-In:** create a Google Cloud project → OAuth consent screen (app name, logo, privacy policy URL, our domain) → OAuth client IDs for Web and Android (Android needs the app's SHA-1 fingerprint from Play App Signing).

Libraries: **Auth.js (NextAuth)** or **Lucia-style** custom auth on our API (free, self-hosted). No paid auth service needed.

---

## 11. Android app (Play Store)

### 11.1 What the app does (jeweller app)
- Log in, upload designs from the phone (files from WhatsApp, Drive, downloads)
- View and manage the catalogue; preview 3D
- Share 3D link + QR on WhatsApp in one tap
- **Showroom mode** for tablets, with offline catalogue
- Enquiry notifications (Firebase Cloud Messaging, free)
- AR try-on to show buyers in the shop (Phase 4)

### 11.2 How it's built
- **React Native (Expo)**, the same language (TypeScript) as the website.
- The 3D viewer runs inside a WebView using the **same Three.js viewer code** as the website: built once, used everywhere.
- iOS later from the same code.

### 11.3 Play Store requirements checklist

| Requirement | Notes |
|---|---|
| Play Console account | ✅ Already have |
| **Closed testing** | New **personal** developer accounts must run a closed test (currently 12+ testers for 14 continuous days) before production access. Organisation accounts are exempt. Check the console. |
| **Privacy policy URL** | Required; host at `yourdomain.com/privacy` |
| **Data safety form** | Declare what data we collect (email, name, files, device info) and that it's encrypted in transit |
| **Account deletion** | Required for apps with accounts: delete option **inside the app** *and* a **web link** for deletion requests |
| **Target API level** | Must target the API level Google currently requires (check Play Console each year) |
| App content | Content rating questionnaire, target audience (adults / business), ads declaration (no ads) |
| Permissions | Camera only for AR (ask at the time of use); storage via the system file picker (no broad storage permission) |
| Store listing | Icon 512×512, feature graphic 1024×500, phone + tablet screenshots, short and full description |
| Play App Signing | Turned on (default); keep the upload key safe |
| **Payments** | If plans are bought **inside** the app, Google Play Billing rules apply (in India there's also "user choice billing"). Simplest at first: sell plans on the website; the app just unlocks features for logged-in paid accounts. **Check the current Play payments policy before adding any purchase screens or links.** |

---

## 12. Outside services: required, optional, cost

| Service | Needed? | Phase | Cost | Free option |
|---|---|---|---|---|
| Domain | ✅ Required | 1 | Already have | — |
| Server (VPS) | ✅ Required | 1 | Already have | — |
| SSL certificate | ✅ Required | 1 | Free | Let's Encrypt |
| Email sending (OTP, receipts) | ✅ Required | 1 | Free tier | Brevo / Resend free tiers, or Amazon SES (very cheap). Avoid sending from our own server, as emails land in spam |
| MongoDB hosting | ✅ Required | 1 | Free to start | MongoDB Atlas free tier (M0, 512 MB) is used now; move to a paid Atlas tier or self-host MongoDB (`--profile self-hosted-db` in docker-compose) as data grows |
| Google Sign-In | Optional (recommended) | 1–2 | Free | — |
| Cloudflare | Optional (recommended) | 1 | Free plan | — |
| Google Play Console | ✅ For Android app | 2 | Already have | — |
| Firebase Cloud Messaging (push) | Optional | 2 | Free | — |
| Payment gateway (Razorpay / Cashfree / PhonePe PG) | ✅ When charging | 3 | **~2% per transaction** (no fixed fee) | No free option, but no cost until we earn |
| Live gold rate data | ✅ For live price | 3 | Free–paid | Start with jeweller-entered daily rate (free); add an API later |
| SMS / WhatsApp OTP | Optional | Later | Paid per message | Use email OTP instead |
| Error tracking | Optional | 2 | Free | Sentry free tier or self-hosted GlitchTip |
| Analytics | Optional | 2 | Free | Self-hosted Umami / Plausible, or our own tables |
| Apple developer account | Only for iOS | Later | Paid yearly | — |
| AI services | ❌ Not needed | — | — | — |

---

## 13. Legal and compliance (India)

| Item | What to do |
|---|---|
| **Privacy policy** | Required (website + Play Store). Lists data collected, purpose, storage, deletion |
| **Terms of service** | Ownership of designs stays with jewellers; no scraping or copying; acceptable use; refunds |
| **DPDP Act 2023 (+ DPDP Rules)** | India's personal data law: clear consent, collect only what's needed, allow deletion and correction, report breaches, name a contact person for data requests |
| **GST** | Register and charge GST on subscriptions once turnover crosses the threshold (or from the start for B2B invoicing) |
| **Invoices** | GST invoice for every payment |
| **Trademark** | File for the brand name + logo |
| **NDAs** | With every developer, designer and freelancer |
| **Data processing agreement** | Optional for big jewellers: states how we protect their designs |

---

## 14. Database design

Core collections (MongoDB, defined as Mongoose schemas). IDs shown to the public (designs, share links) are random strings, not MongoDB ObjectIds.

```
users            _id, email (unique), passwordHash, googleId, name, phone, role, createdAt, deletedAt
businesses       _id, ownerId, name, logoFileId, brandColor, whatsapp, customDomain, planId,
                 members: [{ userId, role (owner|admin|staff) }]        ← embedded
plans            _id, name, maxDesigns, maxUploadMb, features (object), priceInr
subscriptions    _id, businessId, planId, status, periodEnd, gatewayRef
designs          _id (random), businessId, title, category, status (processing|draft|published|failed),
                 protectionLevel (1|2|3), originalFileId, viewerFileId, thumbnailFileId,
                 settings (object), priceInfo (object), createdAt,
                 parts: [{ meshKey (random), label, partType (metal|stone), defaultMaterial }]  ← embedded
files            _id, ownerBusinessId, kind (original|viewer|image|thumb|logo), path,
                 size, sha256, encKeyWrapped, createdAt
shareLinks       _id (random), designId, passwordHash, expiresAt, allowedDomains, views
viewEvents       _id, designId, linkId, country, city, device, materialChoices, createdAt
enquiries        _id, designId, linkId, channel (whatsapp|call|form), createdAt
sessions         _id (hashed token), userId, expiresAt (TTL index), userAgent, ip
otpCodes         _id, email, purpose, codeHash, attempts, expiresAt (TTL index)
uploads          _id, businessId, filename, size, chunkSize, receivedChunks, expiresAt (TTL index)
auditLogs        _id, userId, action, target, ip, createdAt
```

Notes:
- **Embedded** design parts and business members: they are always read together with their parent.
- **TTL indexes** clean up expired sessions, OTP codes and unfinished uploads automatically.
- **Indexes:** `users.email` (unique), `designs.businessId`, `shareLinks.designId`, `viewEvents.designId + createdAt`.
- Run MongoDB with **authentication on**, bound to the private network only (never exposed to the internet).

---

## 15. API design

**Dashboard API (login required):**
```
POST   /auth/register | /auth/login | /auth/google | /auth/otp | /auth/logout
GET    /me
DELETE /me                          (account deletion, Play Store requirement)
POST   /uploads                     (start chunked upload)
PUT    /uploads/:id/chunk
POST   /uploads/:id/complete        → creates design + processing job
GET    /designs | /designs/:id
PATCH  /designs/:id                 (title, parts, materials, settings, protection level)
POST   /designs/:id/publish
POST   /designs/:id/share-links     (password, expiry, allowed domains)
GET    /designs/:id/qr
GET    /analytics/summary
```

**Public viewer API (no login, minimal data):**
```
GET  /v/:linkId/config      → only viewer settings (compiled, no owner info)
POST /v/:linkId/token       → short-lived signed token (~60 s), domain + session bound
GET  /v/:linkId/chunk/:n    → encrypted model chunk (token required)
GET  /e/:linkId             → redirect to WhatsApp enquiry (phone never in the API)
```

---

## 16. Roadmap and timeline

Estimates for **one experienced full-stack developer**. Two developers ≈ 40% faster.

| Phase | Weeks | Deliverables |
|---|---|---|
| **0. Setup** | 1 | Server hardening, Docker, Nginx, HTTPS, domains, repo, CI, backups |
| **1. MVP** | 4–5 | Email + Google login · upload GLB/STL/OBJ · processing pipeline · encrypted storage · 360° viewer with metal + diamond · metal/stone colour options · share link · QR · WhatsApp button · Protection Level 1 |
| **2. Product** | 4 | Dashboard polish · catalogue page · image + video export · branding · Android app v1 (closed testing) · analytics basics · error tracking |
| **3. Business** | 3–4 | Plans + payments (UPI) · GST invoices · live gold price · website embed · Protection Level 2 · Hindi/Gujarati · Android production release |
| **4. Premium** | 4–6 | AR ring try-on · Protection Level 3 (image 360°) · team accounts · showroom mode (offline) · password/expiring links · custom domains · `.3dm` improvements |

**Total to full platform:** about 16–20 weeks for one developer.

**First milestone to validate the idea:** after Phase 1 (~6 weeks), show it to 10–20 jewellers and collect feedback before building payments.

---

## 17. Cost summary

| Item | Monthly cost |
|---|---|
| Software, libraries, 3D engine, database | **₹0** (open source) |
| Domain + server | Already have |
| SSL, Cloudflare, Google Sign-In, push notifications | **₹0** |
| Email sending | ₹0 on free tier at the start |
| Payment gateway | ~2% of each payment, only when we earn |
| Optional later: SMS/WhatsApp OTP, bigger server, iOS account | Pay only when needed |

**Main real cost: developer time.**

---

## 18. Risks and how we handle them

| Risk | Plan |
|---|---|
| Diamonds don't look as good as competitors | Start shader work in week 1; compare side by side with real photos; quality modes per device |
| Jewellers only have `.3dm` / JewelCAD files | Clear export guide (STL/GLB from Rhino, MatrixGold, JewelCAD); offer a paid "we prepare it" service |
| Slow on cheap Android phones | Automatic "Fast" mode, smaller textures, fewer ray bounces |
| Designs get copied | Protection levels 1–3, watermarking, terms of service, domain lock |
| Server overload or attack | Cloudflare, rate limits, queue for heavy jobs, monitoring |
| Data breach | Encryption at rest, least-privilege access, 2FA for admins, audit logs, breach response plan (DPDP) |
| Play Store rejection | Follow the §11.3 checklist; privacy policy and account deletion ready before submitting |
| Competitor copies our features | Move fast, focus on Indian jewellers, strong support and relationships |

---

## 19. Decisions still open

- [ ] Brand name and logo
- [ ] Server OS and specs (confirm Ubuntu, RAM, CPU, disk)
- [ ] Personal or organisation Play Console account (affects closed testing rule)
- [ ] Plan prices in ₹
- [ ] Payment gateway (Razorpay / Cashfree / PhonePe)
- [ ] Email provider for OTP and receipts
- [ ] Gold rate source (manual first, or an API)
- [ ] Collect 5–10 real jewellery CAD files for testing
- [ ] Who builds it (in-house / freelancers) and NDAs signed

---

## 20. Project folder structure

```
jewellery-3d-platform/
├── MASTER_PLAN.md            ← this file
├── apps/
│   ├── web/                  Next.js: marketing site + dashboard
│   ├── viewer/               Three.js 360° viewer (also used inside the Android app)
│   ├── api/                  Node.js API
│   ├── worker/               File conversion, compression, encryption, image renders
│   └── mobile/               React Native (Expo) Android app
├── packages/
│   ├── materials/            Metal + gem presets, diamond shader
│   ├── shared/               Types, validation, constants
│   └── crypto/               Model encryption/decryption helpers
├── infra/
│   ├── docker-compose.yml
│   ├── nginx/
│   └── backups/
└── docs/
    ├── privacy-policy.md
    ├── terms.md
    └── jeweller-export-guide.md   How to export STL/GLB from Rhino, MatrixGold, JewelCAD
```

---

### Next step
Build the **Phase 1 prototype viewer**: upload a GLB → see it spinning in 360° with real-looking gold and diamonds and metal/stone colour switching.
