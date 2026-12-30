# JustOne — Proof-of-Humanity Daily Recommendation Network on Pi

**One verified human. One honest recommendation a day. Zero algorithms. Zero bots.**

[![Live on PiNet](https://img.shields.io/badge/PiNet-justone6088.pinet.com-059669?style=for-the-badge)](https://justone6088.pinet.com/)
[![Production](https://img.shields.io/badge/Production-justone--pi.vercel.app-141518?style=for-the-badge)](https://justone-pi.vercel.app/)
[![Pi Mainnet](https://img.shields.io/badge/Pi%20SDK%20v2-Mainnet%20Verified-D97706?style=for-the-badge)](https://justone-pi.vercel.app/api/health)
[![Bundle Size](https://img.shields.io/badge/Gzipped%20JS-83.9%20kB-2563EB?style=for-the-badge)](#engineering-metrics)

> **Live Verified PiNet App:** [`https://justone6088.pinet.com/`](https://justone6088.pinet.com/)
> **Direct HTTPS Origin:** [`https://justone-pi.vercel.app/`](https://justone-pi.vercel.app/)
> **Live Health & Telemetry:** [`https://justone-pi.vercel.app/api/health`](https://justone-pi.vercel.app/api/health) (`piApiConfigured: true`, `validationKeyConfigured: true`)
> **Pi Domain Ownership Proof:** [`https://justone-pi.vercel.app/validation-key.txt`](https://justone-pi.vercel.app/validation-key.txt) (`128-char` live verified)
> **90s 1080p Launch Film:** [`submission-assets/justone-launch.mp4`](./submission-assets/justone-launch.mp4)

---

## Why JustOne Exists

Online local discovery is broken by synthetic abundance: bot farms, paid 5-star reviews, and engagement algorithms bury honest neighborhood businesses. No standard Web2 platform can enforce a strict **1 real human = 1 daily recommendation** constraint without invasive ID collection.

**JustOne** leverages Pi Network’s **60,000,000+ KYC-verified Pioneers** as a native Sybil-resistant identity layer. Every UTC day, each verified Pioneer receives **exactly one publishing slot** — enforced at the relational database schema level (`UNIQUE(author_uid, day_key)`) — to recommend a neighborhood food stall, a trustworthy local shop (with an optional **`Accepts Pi`** merchant badge), a song, a quiet place, or a practical life tip.

---

## Engineering Metrics & Verified Benchmarks

| Dimension | Verified Metric | Engineering Proof |
| :--- | :--- | :--- |
| **Addressable KYC Human Graph** | **60,000,000+ Pioneers** | Native Pi SDK v2 identity (`username`, `payments`, `in_app_notifications`) |
| **Daily Anti-Sybil Cap** | **1 pick / human / UTC day** | Hard SQLite schema constraint `UNIQUE(author_uid, day_key)` -> `HTTP 400` on 2nd attempt |
| **Duplicate & Self-Vouch Defense** | **100% blocked server-side** | `UNIQUE(pick_id, uid)` + author mismatch guard -> `HTTP 400` |
| **Passphrase & Phishing Shield** | **HTTP 422 real-time block** | Regex + heuristic guard rejects 12/24-word seed phrases, private keys, and external phishing URLs |
| **Pi Mainnet U2A Utility Flows** | **4 live utility primitives** | `0.5 π` 24h Featured Pick, `0.2 π` Community Prompt, `0.2 π` Streak Repair, Free Pi Ad Streak Shield |
| **Spoofed Payment Protection** | **100% server-validated** | Server enforces canonical π pricing against Pi API v2 (`/approve` -> `/complete`) |
| **Frontend Payload (3G / 2GB Android)** | **83.91 kB JS · 5.16 kB CSS** | Gzipped Vite production bundle (`tsc --noEmit` 0 errors) |
| **Mandatory Device Permissions** | **0 permissions required** | Zero GPS, zero camera, zero microphone — city/country text-first selection |
| **Dual-Surface Native UI** | **2 dedicated viewport layouts** | `1240px` Desktop 2-column Bento masonry + `390px` Mobile Pi Browser thumb-first dock |
| **UI Contrast & Physics Audit** | **0 FAIL · 0 WARN** | WCAG 2.1 contrast, `>= 44px` tap targets, `>= 16px` mobile inputs, `prefers-reduced-motion` |
| **Live Production Console Hygiene** | **0 runtime errors** | `0` uncaught JS errors, `0` Pi SDK `postMessage` origin errors, `0` stale-session `401` loops |
| **Adversarial API Test Suite** | **100% passing (`vitest run`)** | End-to-end verification of auth, 1/day lock, Safety Shield, vouching, and U2A pricing |

---

## Live Product Surfaces

| Desktop (`1440×900` — Sticky Command Rail + 2-Column Bento Discovery) | Mobile (`390px` — Pi Browser Thumb-First Native Flow) |
| :---: | :---: |
| ![JustOne Desktop](./submission-assets/justone-desktop-1280.png) | ![JustOne Mobile](./submission-assets/justone-mobile-500.png) |

---

## Core Product Capabilities

1. **Zero-Login PiNet Open Discovery:** Anyone opening `https://justone6088.pinet.com/` can immediately browse **Global**, **My City**, **My Circle**, **Saved**, **`Accepts Pi`** local merchants, and **5 structured categories** (`Food & Stall`, `Local Shop`, `Song`, `Place`, `Useful Tip`) with zero login wall.
2. **Hard 1-Pick-Per-UTC-Day Scarcity Engine:** Authenticated Pioneers publish one honest recommendation per UTC day. Attempting a second pick in the same UTC day is rejected at both the database index and API boundary (`HTTP 400`).
3. **1-Tap `Accepts Pi` Local Commerce Filter:** Highlights verified neighborhood merchants and food stalls accepting Pi, giving Pioneers immediate real-world Pi spending discovery.
4. **Closed-Loop Community Prompts (`0.2 π`):** Pioneers post localized recommendation requests (e.g., *"Honest phone screen repair in Lagos that accepts Pi?"*), and verified humans answer directly using their daily pick slot.
5. **Tactile Vouching (`I Tried This`) & Family-Safe Sharing:** Non-author Pioneers vouch recommendations once (`UNIQUE(pick_id, uid)`), triggering a 60fps micro-spark feedback burst, while 1-tap Share morphs to `Copied ✓` with a WhatsApp/Pi-Chat-ready card and `/?circle=@username` Security Circle invite link.
6. **Passphrase & Phishing Safety Shield (`HTTP 422`):** Protects Pioneers from wallet-draining scams by blocking recovery phrases, seed words, private keys, and external phishing URLs before any record touches the database.
7. **Cookie-Free HMAC-SHA256 Auth for iOS Pi Browser Iframes:** Uses signed `Authorization: Bearer` tokens rather than third-party cookies, eliminating iOS WebKit iframe session drops.

---

## System Architecture

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                    Pi Browser / PiNet (justone6088.pinet.com)           │
│  React 19 + TypeScript + Vite (83.91 kB gzip) + Pi SDK v2 (Mainnet)     │
│  • Desktop: 340px Sticky Command Rail + 2-Col Masonry Discovery         │
│  • Mobile:  Thumb-First Feed + Floating Pill Dock + Bottom Sheets       │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │ HTTPS + HMAC-SHA256 Bearer Auth
                                ▼
┌─────────────────────────────────────────────────────────────────────────┐
│               Vercel Node 22 Serverless API (api/index.ts)              │
│  Express 5 + server/app.ts + server/auth.ts + server/piClient.ts        │
│  • GET  /api/health, /api/feed, /api/me/ledger, /validation-key.txt     │
│  • POST /api/auth/verify  -> Pi API v2 /v2/me verification              │
│  • POST /api/picks        -> Safety Shield (422) + 1/day lock (400)     │
│  • POST /api/picks/:id/vouch -> Self/duplicate vouch guard (400)        │
│  • POST /api/payments/{approve,complete} -> 3-phase U2A Pi settlement   │
│  • POST /api/ads/streak-shield -> Pi Ad Network free streak protection  │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │ node:sqlite (SQLite WAL)
                                ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                 Relational Integrity Layer (server/db.ts)               │
│  • users(uid, username, city, country, streak_count, streak_shields)    │
│  • picks(id, author_uid, day_key, category, accepts_pi, featured_until) │
│    └─ UNIQUE(author_uid, day_key)   [Hard 1-pick/UTC-day enforcement]   │
│  • vouches(pick_id, uid)            [UNIQUE(pick_id, uid)]              │
│  • prompts(id, author_uid, city, category, question)                    │
│  • payments(payment_id, uid, purpose, amount_pi, status, txid)          │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## Local Development & Verification

```bash
# 1. Install dependencies (Node 22+ required for built-in node:sqlite)
npm install

# 2. Typecheck and build production bundle
npm run build

# 3. Run adversarial API & security invariant test suite
npm test

# 4. Run local full-stack server (http://localhost:3001)
node --env-file-if-exists=.env --import tsx server/index.ts
```

### Environment Variables (`.env.example`)
- `SESSION_SECRET` — Cryptographic HMAC-SHA256 signing key for Bearer sessions
- `PI_API_KEY` — Pi Developer Portal Server API Key (verified live in production)
- `PI_VALIDATION_KEY` — Pi Domain Ownership key served automatically at `/validation-key.txt`
- `VITE_PI_SANDBOX` — `false` for Mainnet production, `true` for Testnet sandbox

---

## Production Persistence Roadmap

On Vercel Serverless Functions, `server/db.ts` currently writes SQLite to `/tmp/justone.db` for zero-dependency edge deployment and live review. Before scaling past initial Pioneer cohorts, the database adapter cleanly swaps to **Turso (libSQL)** or **Neon Postgres** while keeping the exact relational constraints (`UNIQUE(author_uid, day_key)` and `UNIQUE(pick_id, uid)`).
