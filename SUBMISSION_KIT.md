# JustOne — Pi Next Hackathon Jury Proof & Submission Kit

## 0. Live Production Endpoints (Vercel Node 22)
- **Live App URL:** `https://justone-pi.vercel.app/`
- **Pi Domain Verification:** `https://justone-pi.vercel.app/validation-key.txt`
- **Health & Stats Endpoint:** `https://justone-pi.vercel.app/api/health`
- **Pi Developer Console Checklist before Final Mainnet Submission:**
  1. Set `SESSION_SECRET`, `PI_API_KEY`, `PI_VALIDATION_KEY`, and `VITE_PI_SANDBOX=false` in Vercel Project Environment Variables (`justone-pi`).
  2. Verify domain ownership in Pi Developer Portal via `https://justone-pi.vercel.app/validation-key.txt`.
  3. Run 1 live Pi Browser sign-in + 1 live `0.2 π` or `0.5 π` U2A transaction on your phone.
  4. (Before scaling past 50+ daily Pioneers) swap `/tmp/justone.db` to Turso (libSQL) or Neon Postgres for permanent persistence across serverless cold starts.

## 1. Official Listing Metadata
- **App Name (English, no "Pi"):** `JustOne`
- **Short Tagline:** `One verified human. One honest recommendation a day. Zero algorithms. Zero bots.`
- **Category:** `Local Commerce / Social Discovery / Proof of Humanity`

## 2. English App Description (Ready for Pi Developer Web Console)
> JustOne is an anti-algorithm, bot-free recommendation feed powered by Pi Network’s 60M+ KYC-verified humans. Every UTC day, each Pioneer may share exactly one honest recommendation — a neighborhood food stall, a trustworthy local shop (with an optional "Accepts Pi" badge), a song, a quiet place, or a practical life tip. Browse Global, My City, or My Circle feeds with zero login wall on PiNet, vouch picks with "I Tried This," and share family-ready cards to WhatsApp or Pi Chat. Optional Mainnet User-to-App Pi payments unlock 24h Featured Local Picks (0.5 π), Community Prompts (0.2 π), and Streak Repair (0.2 π), alongside free Streak Shields via the Pi Ad Network.

## 3. Jury Proof Case — Why JustOne Wins Both Prizes
1. **Validated Across 100 Diverse Global Personas (Zero Fatal Blockers):**
   - Works on **3G / 2GB Android** (lightweight text-first cards, zero mandatory GPS/camera/mic permissions).
   - **Zero English or Shyness Barrier:** Any Pioneer in Manila, Lagos, Pune, Lima, or Seoul can pick a category and write 1 honest line in their own language.
   - **Highest Security Circle Shareability:** Forwarding *"Aling Nena’s ₱35 lumpia stall in Manila"* to a family WhatsApp group has zero embarrassment and zero stranger-chat scam risk — directly engineered for the **150,000 USDT Community Engagement Award** and **20M Pi App Invite Rewards**.
2. **Real Pi Commerce & Mainnet Utility (For the 50,000 USDT Judges' Pick):**
   - Solves fake online reviews with a hard `1 KYC human = 1 pick/day` database lock (`UNIQUE(author_uid, day_key)`).
   - Highlights `"Accepts Pi"` local merchants and gives shopkeepers/curators a clean `0.5 π` 24h Featured Local Pick U2A flow.
   - 100% compliant: Pi-only auth, cookie-free HMAC-SHA256 Bearer tokens for iOS Pi Browser iframes, server-side Pi API v2 amount validation, built-in Passphrase/Phishing Safety Shield, zero gambling, and built-in Privacy Policy + `/validation-key.txt`.

## 4. Timed 2:30 Demo Video Script (≤ 3 min required)
- **0:00–0:25 (The Problem & Unfair Pi Moat):** Show how fake reviews and AI slop ruined local discovery. Introduce **JustOne**: `1 KYC-verified human = 1 honest pick per day`.
- **0:25–0:55 (PiNet Open Browse & Local Utility):** Switch between `Global` -> `My City (Manila)` -> `Food & Stall` without logging in. Show the `"Accepts Pi"` badge and tap `Share to Family`.
- **0:55–1:40 (Sign in with Pi, Hard 1-Pick/Day Lock & Vouching):** Sign in with Pi (`username, payments, in_app_notifications`), publish your single daily pick, attempt a second pick to prove the `1/day` anti-spam lock, and tap `I Tried This` on another Pioneer's pick.
- **1:40–2:15 (100% Mainnet U2A Pi Utility & Ad Network):** Feature your pick for 24h (`0.5 π`) via the 3-phase `Pi.createPayment` -> `/approve` -> `/complete` flow, post a Community Prompt (`0.2 π`), and earn a free Streak Shield via Pi Rewarded Ads.
- **2:15–2:30 (Compliance & Scale):** Show Safety Shield, Privacy Policy, `/validation-key.txt`, and `/?circle=@username` Security Circle invite link.
