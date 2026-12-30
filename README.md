# JustOne — Proof-of-Humanity Daily Recommendation Network on Pi

**One verified human. One honest recommendation a day. Zero algorithms. Zero bots.**

[![Live on PiNet](https://img.shields.io/badge/PiNet-justone6088.pinet.com-059669?style=for-the-badge)](https://justone6088.pinet.com/)
[![Production HTTPS](https://img.shields.io/badge/Production-justone--pi.vercel.app-141518?style=for-the-badge)](https://justone-pi.vercel.app/)
[![Pi Mainnet](https://img.shields.io/badge/Pi%20SDK%20v2-Mainnet%20Verified-D97706?style=for-the-badge)](https://justone-pi.vercel.app/api/health)
[![Domain Verified](https://img.shields.io/badge/Pi%20Domain-128--Char%20Verified-059669?style=for-the-badge)](https://justone-pi.vercel.app/validation-key.txt)
[![Bundle Size](https://img.shields.io/badge/Gzipped%20JS-83.91%20kB-2563EB?style=for-the-badge)](#verified-engineering-benchmarks)

> **Live Verified PiNet App:** [`https://justone6088.pinet.com/`](https://justone6088.pinet.com/)
> **Direct HTTPS Origin:** [`https://justone-pi.vercel.app/`](https://justone-pi.vercel.app/)
> **Live Production Telemetry:** [`https://justone-pi.vercel.app/api/health`](https://justone-pi.vercel.app/api/health) (`ok: true`, `piApiConfigured: true`, `validationKeyConfigured: true`)
> **Pi Domain Verification Proof:** [`https://justone-pi.vercel.app/validation-key.txt`](https://justone-pi.vercel.app/validation-key.txt) (`128-char` live match)
> **95s 1080p Interactive Launch Film:** [`submission-assets/justone-launch.mp4`](./submission-assets/justone-launch.mp4)

---

## Executive Thesis — The Unfair Pi-Only Moat

Global local discovery is broken by synthetic abundance: bot farms, purchased 5-star reviews, and ad-driven ranking algorithms bury honest neighborhood food stalls and small merchants. Conventional Web2 platforms cannot enforce a hard **1 real human = 1 daily recommendation** rule without intrusive government-ID collection or paywalls.

**JustOne** turns Pi Network’s **60,000,000+ KYC-verified Pioneers** into the world’s first Sybil-resistant local discovery engine. Every UTC day, each verified Pioneer receives **exactly one publishing slot** — enforced at the relational database constraint layer (`UNIQUE(author_uid, day_key)`) — to recommend a neighborhood food stall, a trustworthy local shop (filterable via **1-tap `Accepts Pi`**), a song, a quiet place, or a practical life tip.

Because every human gets only one recommendation per 24 hours, fake-review economics collapse to zero, honest local Pi merchants rise organically, and every recommendation card is clean enough to forward directly into family WhatsApp or Pi Chat groups.

---

## Verified Engineering Benchmarks & Live Production Proofs

Every metric below is measured directly against our live production deployment (`https://justone6088.pinet.com/` & `https://justone-pi.vercel.app/`), automated test suite, and real browser end-to-end verification — zero synthetic stubs, zero mock-only claims.

| Category | Verified Metric | Live Production & Engineering Proof |
| :--- | :--- | :--- |
| **Addressable KYC Graph** | **60,000,000+ Pioneers** | Native Pi SDK v2 identity (`username`, `payments`, `in_app_notifications`) in Mainnet mode (`VITE_PI_SANDBOX=false`) |
| **PiNet & Domain Verification** | **100% Live & Verified** | Official PiNet frame live at `justone6088.pinet.com` + `128-char` `/validation-key.txt` + `piApiConfigured: true` |
| **Hard Anti-Sybil Scarcity Lock** | **1 pick / human / UTC day** | Enforced at SQLite schema layer via `UNIQUE(author_uid, day_key)` — 2nd daily attempt returns deterministic `HTTP 400` |
| **Vouch Integrity Defense** | **100% server-enforced** | `UNIQUE(pick_id, uid)` + author self-vouch rejection (`HTTP 400`) guarantees 1 real human = 1 `I Tried This` vouch |
| **Real-Time Safety Shield** | **HTTP 422 instant block** | Deterministic server-side guard intercepts 12/24-word Pi wallet passphrases, recovery seeds, and phishing URLs before DB write |
| **Mainnet Pi Utility Primitives** | **4 live U2A & Ad flows** | `0.5 π` 24h Featured Local Pick, `0.2 π` Community Prompts, `0.2 π` Streak Repair, Free Pi Ad Network Streak Shield |
| **Payment Amount Tamper Defense** | **100% server-validated** | Canonical π pricing verified server-side across 3-phase Pi API v2 (`/v2/payments/{id}/approve` → `/complete`) |
| **iOS Pi Browser Session Stability** | **Cookie-free HMAC-SHA256** | Signed `Authorization: Bearer` tokens (`7-day` TTL) eliminate WebKit third-party iframe cookie blocking |
| **3G / 2GB Android Payload** | **83.91 kB JS · 5.16 kB CSS** | Gzipped React 19 + TypeScript + Vite production bundle (`tsc --noEmit`: `0` errors) |
| **Mandatory Device Permissions** | **0 permissions required** | Zero GPS, zero camera, zero microphone — instant cold load in any country on low-bandwidth mobile |
| **Dual-Surface Responsive Craft** | **2 native viewport systems** | `1240px` Desktop Sticky Command Rail + 2-Col Masonry & `390px` Mobile Pi Browser thumb-first pill dock + sheets |
| **Live Browser Runtime Hygiene** | **0 production console errors** | Verified live in browser: `0` uncaught JS errors, `0` Pi SDK `postMessage` errors, `0` stale-session `401` loops |
| **End-to-End Automated Test Suite** | **100% passing (`vitest run`)** | Automated adversarial verification of auth, 1/day lock, Safety Shield (`422`), vouching, and U2A payment pricing |

---

## Live Production Surfaces

| Desktop (`1440×900` — Sticky Command Rail + 2-Column Discovery Grid) | Mobile (`390px` — Pi Browser Thumb-First Native Flow) |
| :---: | :---: |
| ![JustOne Desktop](./submission-assets/justone-desktop-1280.png) | ![JustOne Mobile](./submission-assets/justone-mobile-500.png) |

---

## Core Product Loop & Pi Mainnet Utility

1. **Zero-Login Open Discovery on PiNet:** Opening `https://justone6088.pinet.com/` immediately loads the live verified human feed across **6 global Pioneer cities** (`Manila`, `Lagos`, `Pune`, `Ho Chi Minh City`, `Lima`, `Seoul`) and **5 structured categories** (`Food & Stall`, `Local Shop`, `Song`, `Place`, `Useful Tip`) with zero login friction.
2. **1-Tap `Accepts Pi` Local Merchant Filter:** Instantly isolates verified neighborhood food stalls and local shops that accept real Pi payments, turning daily discovery into real-world Pi commerce.
3. **Hard 1-Pick-Per-UTC-Day Scarcity Engine:** Authenticated Pioneers publish one honest recommendation per UTC day; once shared, the daily button locks until `00:00 UTC` and any duplicate API call is rejected at both the database index and HTTP boundary (`HTTP 400`).
4. **Closed-Loop Community Prompts (`0.2 π`):** Pioneers spend `0.2 π` to ask verified locals a specific question (e.g., *"Honest phone screen repair in Lagos that accepts Pi?"*), and other KYC humans answer directly with their daily pick.
5. **24h Featured Local Picks (`0.5 π`) & Daily Ritual Retention:** Local merchants and curators boost a verified pick for 24 hours via `0.5 π` U2A Mainnet payment, while Pioneers protect their daily UTC streak via a **Free Pi Ad Network Streak Shield** or `0.2 π` **Streak Repair**.
6. **Tactile Vouching (`I Tried This`) & Viral Security Circle Sharing:** Non-author Pioneers vouch recommendations once (`UNIQUE(pick_id, uid)`), updating real human trust scores and curator leaderboards live, while 1-tap Share generates WhatsApp/Pi-Chat-ready cards with `/?circle=@username` Security Circle invite links.
7. **Built-In Passphrase & Phishing Safety Shield (`HTTP 422`):** Protects the Pi community from wallet-draining scams by blocking seed words, 24-word passphrases, and malicious links in real time before persistence.

---

## System Architecture

```text
┌─────────────────────────────────────────────────────────────────────────┐
│               Pi Browser / PiNet (https://justone6088.pinet.com/)       │
│  React 19 + TypeScript + Vite (83.91 kB gzip) + Pi SDK v2 (Mainnet)     │
│  • Desktop: 340px Sticky Command Rail + 2-Col Masonry Discovery         │
│  • Mobile:  Thumb-First Feed + Floating Pill Dock + Bottom Sheets       │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │ HTTPS + Cookie-Free HMAC-SHA256 Bearer
                                ▼
┌─────────────────────────────────────────────────────────────────────────┐
│               Vercel Node 22 Serverless API (api/index.ts)              │
│  Express 5 + server/app.ts + server/auth.ts + server/piClient.ts        │
│  • GET  /api/health, /api/feed, /api/me/ledger, /validation-key.txt     │
│  • POST /api/auth/verify        -> Pi API v2 /v2/me verification        │
│  • POST /api/picks              -> Safety Shield (422) + 1/day (400)    │
│  • POST /api/picks/:id/vouch    -> Self & duplicate vouch guard (400)   │
│  • POST /api/payments/{approve,complete} -> 3-phase Mainnet U2A flow    │
│  • POST /api/ads/streak-shield  -> Pi Ad Network rewarded protection    │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │ node:sqlite (SQLite WAL)
                                ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                 Relational Integrity Layer (server/db.ts)               │
│  • users(uid, username, city, country, streak_count, streak_shields)    │
│  • picks(id, author_uid, day_key, category, accepts_pi, featured_until) │
│    └─ UNIQUE(author_uid, day_key)   [Hard 1-pick/UTC-day schema lock]   │
│  • vouches(pick_id, uid)            [UNIQUE(pick_id, uid)]              │
│  • prompts(id, author_uid, city, category, question)                    │
│  • payments(payment_id, uid, purpose, amount_pi, status, txid)          │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## Reproducible Local Setup & Verification

```bash
# 1. Install dependencies (Node 22+ required for built-in node:sqlite)
npm install

# 2. Typecheck and build the production bundle
npm run build

# 3. Run the end-to-end API & security invariant test suite
npm test

# 4. Launch the full-stack server locally (http://localhost:3001)
node --env-file-if-exists=.env --import tsx server/index.ts
```

### Production Environment Configuration (`.env.example`)
- `SESSION_SECRET` — Cryptographic HMAC-SHA256 signing key for cookie-free Bearer sessions
- `PI_API_KEY` — Pi Developer Portal Server API Key (configured and verified live in production)
- `PI_VALIDATION_KEY` — 128-character Pi Domain Ownership key served automatically at `/validation-key.txt`
- `VITE_PI_SANDBOX` — `false` (Mainnet production active)
