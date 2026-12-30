# JustOne

### One verified human. One honest recommendation a day. Zero algorithms. Zero bots.

[![Live on PiNet](https://img.shields.io/badge/Live%20on%20PiNet-justone6088.pinet.com-059669?style=for-the-badge)](https://justone6088.pinet.com/)
[![Production HTTPS](https://img.shields.io/badge/Production-justone--pi.vercel.app-141518?style=for-the-badge)](https://justone-pi.vercel.app/)
[![Pi Mainnet](https://img.shields.io/badge/Pi%20SDK%20v2-Mainnet%20Verified-D97706?style=for-the-badge)](https://justone-pi.vercel.app/api/health)
[![Bundle Size](https://img.shields.io/badge/Gzipped%20JS-83.91%20kB-2563EB?style=for-the-badge)](#verified-production-metrics)

- **Live PiNet App:** [`https://justone6088.pinet.com/`](https://justone6088.pinet.com/)
- **Direct HTTPS App:** [`https://justone-pi.vercel.app/`](https://justone-pi.vercel.app/)
- **95s Interactive Launch Film:** [`submission-assets/justone-launch.mp4`](./submission-assets/justone-launch.mp4)
- **Live Health Check:** [`https://justone-pi.vercel.app/api/health`](https://justone-pi.vercel.app/api/health) · **Domain Proof:** [`/validation-key.txt`](https://justone-pi.vercel.app/validation-key.txt)

---

## The Problem Everyone Feels

Think about the last time you looked for a good place to eat, an honest phone repair shop, or a quiet spot in your neighborhood.

You opened a review app. You saw 4.9 stars and 800 glowing reviews. You walked twenty minutes to get there — and the experience was terrible. Why? Because on the open internet, anyone can spin up a thousand fake accounts, buy five-star ratings, and game the ranking algorithm. Honest neighborhood stalls and trustworthy local shops get buried under paid noise.

No ordinary Web2 app can fix this. Without a real, global proof-of-humanity layer, limiting people to one honest voice is impossible without demanding passports or locking everyone behind a paywall.

---

## The Solution: JustOne

**JustOne** asks a simple question:

> *What if every recommendation on the internet came from one real, verified human being — and that person only got **ONE** recommendation per day?*

Built natively on Pi Network’s **60,000,000+ KYC-verified Pioneers**, JustOne turns human scarcity into instant trust. Because every Pioneer gets only one publishing slot every 24 hours, nobody wastes it on spam. People share what they genuinely stand behind — the ₱35 lumpia stall that never misses, the repair shop in Lagos that fixes screens honestly and accepts Pi, the song that gets them through a rainy commute, or the quiet morning bench nobody else knows about.

---

## How It Works — From First Tap to Daily Habit

### 1. Open and Discover Instantly (Zero Login Wall)
Anyone opening [`https://justone6088.pinet.com/`](https://justone6088.pinet.com/) can immediately browse real recommendations across **Global**, **My City**, **My Circle**, **Saved**, and **5 everyday categories** (`Food & Stall`, `Local Shop`, `Song`, `Place`, `Useful Tip`). One tap on the **`Accepts Pi`** filter narrows the entire feed to verified local merchants and stalls that accept Pi payments right now.

### 2. One Verified Human = One Honest Pick Per UTC Day
Sign in with Pi (no passwords, no forms). Share your single recommendation for the day in any language, in one honest sentence. The moment you publish, your card goes live, your daily UTC streak updates, and your publishing button locks automatically until `00:00 UTC`. This rule is enforced directly at the database schema level (`UNIQUE(author_uid, day_key)`), returning `HTTP 400` if any client attempts a second post on the same day.

### 3. Real Human Trust & Automatic Scam Protection
- **Safety Shield (`HTTP 422`):** If anyone tries to post a 12/24-word Pi wallet passphrase scam, seed phrase, or phishing link, JustOne intercepts and blocks it on the spot before it ever touches the database.
- **Vouching (`I Tried This`):** Neighbors who actually visit a stall or try a recommendation tap **`I Tried This`** once (`UNIQUE(pick_id, uid)` — no duplicate or self-vouching). Real human trust scores and the **Most-Vouched Human Curators** leaderboard update immediately.
- **Family-Safe Sharing:** Every card has a one-tap **Share** button that formats a clean recommendation ready for WhatsApp or Pi Chat, complete with a `/?circle=@username` Security Circle invite link.

### 4. Practical Everyday Pi Mainnet Utility
JustOne integrates **4 native, Mainnet-verified Pi utility flows** — all server-validated through Pi API v2 (`/v2/payments/{id}/approve` and `/complete`):
- **Featured Local Pick (`0.5 π`):** Local merchants or curators highlight a verified recommendation for 24 hours.
- **Community Prompts (`0.2 π`):** Ask verified locals a real question (e.g., *"One honest neighborhood meal under $2 you actually eat every week?"*) and receive answers straight from Pioneers' daily picks.
- **Streak Repair (`0.2 π`):** Restore a missed UTC day to keep your daily curation streak intact.
- **Free Streak Shield (Pi Ad Network):** Earn free daily streak protection through rewarded Pi Ads so every Pioneer can participate regardless of balance.

---

## Live Product Surfaces

| Desktop (`1440×900` — Sticky Command Rail + 2-Column Discovery) | Mobile (`390px` — Pi Browser Thumb-First Native Flow) |
| :---: | :---: |
| ![JustOne Desktop](./submission-assets/justone-desktop-1280.png) | ![JustOne Mobile](./submission-assets/justone-mobile-500.png) |

---

## Why Only Pi Network Can Power JustOne

| Requirement | Traditional Web2 Review Apps | JustOne on Pi Network |
| :--- | :--- | :--- |
| **Bot & Fake-Review Resistance** | Endless CAPTCHAs, burner emails, bought 5★ farms | **60,000,000+ KYC-verified humans** with a hard `1/day` DB lock |
| **Local Merchant Payments** | Disconnected from discovery | **1-tap `Accepts Pi` filter** + `0.5 π` 24h local featuring |
| **Emerging-Market Accessibility** | Heavy JS apps requiring GPS & high-speed data | **`83.91 kB` gzipped JS**, **0 GPS/camera/mic permissions**, 3G-ready |
| **Wallet Safety** | Unmoderated comment spam | **Real-time `HTTP 422` Passphrase & Phishing Safety Shield** |

---

## Verified Production Metrics

Every number below is measured directly against our live production deployment (`https://justone6088.pinet.com/` and `https://justone-pi.vercel.app/`), real browser end-to-end verification, and automated test suite:

| Metric | Verified Result | Proof |
| :--- | :--- | :--- |
| **Addressable KYC Human Graph** | **60,000,000+ Pioneers** | Native Pi SDK v2 (`username`, `payments`, `in_app_notifications`) in Mainnet mode |
| **PiNet & Domain Verification** | **100% Live & Verified** | Live at `justone6088.pinet.com` · `128-char` `/validation-key.txt` · `piApiConfigured: true` |
| **Daily Anti-Spam Cap** | **1 pick / human / UTC day** | Relational constraint `UNIQUE(author_uid, day_key)` → `HTTP 400` on duplicate |
| **Vouch Integrity** | **1 vouch / human / pick** | `UNIQUE(pick_id, uid)` + author self-vouch rejection (`HTTP 400`) |
| **Passphrase & Phishing Defense** | **HTTP 422 real-time block** | Deterministic server guard rejects seed phrases, passphrases, and scam links |
| **Mainnet Pi Utility Loops** | **4 live flows** | `0.5 π` Featured Pick · `0.2 π` Prompts · `0.2 π` Streak Repair · Free Pi Ad Shield |
| **Production Payload (3G Ready)** | **83.91 kB JS · 5.16 kB CSS** | Gzipped React 19 + TypeScript + Vite build (`tsc --noEmit`: `0` errors) |
| **Mandatory Device Permissions** | **0 permissions** | No GPS, no camera, no microphone required |
| **iOS Pi Browser Auth Reliability** | **Cookie-free HMAC-SHA256** | Signed `Authorization: Bearer` tokens (`7-day` TTL) immune to iframe cookie blocks |
| **Live Browser Console Hygiene** | **0 runtime errors** | `0` uncaught JS errors · `0` Pi SDK `postMessage` errors · `0` auth `401` loops |
| **Automated Test Suite** | **100% passing (`vitest run`)** | End-to-end verification of auth, 1/day lock, Safety Shield, vouching, and U2A pricing |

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
│  • POST /api/auth/verify        → Pi API v2 /v2/me verification         │
│  • POST /api/picks              → Safety Shield (422) + 1/day (400)     │
│  • POST /api/picks/:id/vouch    → Self & duplicate vouch guard (400)    │
│  • POST /api/payments/{approve,complete} → 3-phase Mainnet U2A flow     │
│  • POST /api/ads/streak-shield  → Pi Ad Network rewarded protection     │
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

## Run Locally

```bash
# 1. Install dependencies (Node 22+ required for built-in node:sqlite)
npm install

# 2. Typecheck and build the production bundle
npm run build

# 3. Run the automated API & security test suite
npm test

# 4. Start the full-stack server locally (http://localhost:3001)
node --env-file-if-exists=.env --import tsx server/index.ts
```

### Environment Variables (`.env.example`)
- `SESSION_SECRET` — Cryptographic HMAC-SHA256 signing key for Bearer sessions
- `PI_API_KEY` — Pi Developer Portal Server API Key (active in production)
- `PI_VALIDATION_KEY` — 128-character Pi Domain Ownership key served at `/validation-key.txt`
- `VITE_PI_SANDBOX` — `false` (Mainnet production active)
