import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { JustOneDb, type PickCategory } from './db.js';
import { checkArenaMessage } from './moderation.js';
import { requireAuth, signSessionToken, verifySessionToken, type AuthedRequest } from './auth.js';
import {
  approvePiPayment,
  completePiPayment,
  fetchPiPayment,
  isPiApiConfigured,
  sendPiInAppNotification,
  verifyPiAccessToken,
  verifyPiRewardedAd,
} from './piApi.js';

const PRICES_PI: Record<'feature_pick' | 'post_prompt' | 'streak_repair', number> = {
  feature_pick: 0.5,
  post_prompt: 0.2,
  streak_repair: 0.2,
};

const VALID_CATEGORIES = new Set<PickCategory>(['Food & Stall', 'Local Shop', 'Song', 'Place', 'Useful Tip']);

function optionalSession(req: express.Request) {
  const header = req.headers.authorization || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;
  return verifySessionToken(match[1].trim());
}

export function createApp(dbPath?: string) {
  const app = express();
  const db = new JustOneDb(dbPath);

  app.use(express.json({ limit: '2mb' }));

  app.get('/validation-key.txt', (_req, res) => {
    const key = process.env.PI_VALIDATION_KEY?.trim() || 'justone-validation-key-not-configured';
    res.type('text/plain').send(key);
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'justone',
      piApiConfigured: isPiApiConfigured(),
      validationKeyConfigured: Boolean(process.env.PI_VALIDATION_KEY?.trim()),
      stats: db.getStats(),
    });
  });

  app.post('/api/auth/verify', async (req, res) => {
    try {
      const { accessToken, sandboxUser, circleRef, city, country } = req.body as {
        accessToken?: string;
        sandboxUser?: { uid?: string; username?: string };
        circleRef?: string | null;
        city?: string;
        country?: string;
      };
      if (!accessToken || typeof accessToken !== 'string') {
        res.status(400).json({ error: 'Missing Pi accessToken' });
        return;
      }

      const verified = await verifyPiAccessToken(accessToken, sandboxUser);
      const user = db.upsertUser(verified.uid, verified.username, verified.mode, circleRef, city, country);
      const sessionToken = signSessionToken({
        uid: user.uid,
        username: user.username,
        mode: verified.mode,
      });

      res.json({ user, mode: verified.mode, sessionToken });
    } catch (err) {
      res.status(401).json({ error: err instanceof Error ? err.message : 'Authentication failed' });
    }
  });

  // PiNet open feed — zero login wall on load, 3G-safe!
  app.get('/api/feed', (req, res) => {
    const session = optionalSession(req);
    const scope = typeof req.query.scope === 'string' ? req.query.scope : 'global';
    const city = typeof req.query.city === 'string' ? req.query.city : undefined;
    const category = typeof req.query.category === 'string' ? req.query.category : 'All';

    const picks = db.listPicks({
      scope,
      city,
      category,
      viewerUid: session?.uid ?? null,
    });

    res.json({
      picks,
      cities: db.getCities(),
      prompts: db.listPrompts(),
      postedToday: session ? db.hasPostedToday(session.uid) : false,
      user: session ? db.getUser(session.uid) : null,
      circle: session ? db.getCircleMembers(session.uid) : [],
      stats: db.getStats(),
    });
  });

  // Share Your One Thing Today (strictly 1 per KYC human per UTC day!)
  app.post('/api/picks', requireAuth, (req: AuthedRequest, res) => {
    try {
      const { title, note, category, city, country, acceptsPi, photoData, promptId } = req.body as {
        title?: string;
        note?: string;
        category?: PickCategory;
        city?: string;
        country?: string;
        acceptsPi?: boolean;
        photoData?: string | null;
        promptId?: string | null;
      };

      if (!title || title.trim().length < 3 || !note || note.trim().length < 6) {
        res.status(400).json({ error: 'Include a clear title and a short honest note.' });
        return;
      }

      const safeCat: PickCategory = category && VALID_CATEGORIES.has(category) ? category : 'Food & Stall';

      const modTitle = checkArenaMessage(title);
      const modNote = checkArenaMessage(note);
      if (!modTitle.allowed || !modNote.allowed) {
        res.status(422).json({
          blocked: true,
          error: modTitle.safeNotice || modNote.safeNotice || 'Blocked by Safety Shield.',
        });
        return;
      }

      if (photoData && (!photoData.startsWith('data:image/') || photoData.length > 1_800_000)) {
        res.status(400).json({ error: 'Optional photo must be a valid image under 1.3 MB.' });
        return;
      }

      const user = db.upsertUser(req.session!.uid, req.session!.username, req.session!.mode, null, city, country);
      const pick = db.createDailyPick({
        authorUid: user.uid,
        authorUsername: user.username,
        city: city?.trim() || user.city,
        country: country?.trim() || user.country,
        category: safeCat,
        title,
        note,
        acceptsPi: Boolean(acceptsPi),
        photoData: photoData || null,
        promptId: promptId || null,
        origin: req.session!.mode,
      });

      if (user.circle_host_uid) {
        void sendPiInAppNotification({
          recipientUid: user.circle_host_uid,
          title: `@${user.username} shared today’s One Thing`,
          body: `${pick.title} (${pick.city})`,
          path: '/',
        });
      }

      res.json({ pick, user: db.getUser(user.uid), stats: db.getStats() });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to share pick' });
    }
  });

  // 1-Tap "I Tried This" Human Vouch
  app.post('/api/picks/:id/vouch', requireAuth, (req: AuthedRequest, res) => {
    try {
      const result = db.vouchPick(
        String(req.params.id),
        req.session!.uid,
        req.session!.username,
        req.session!.mode
      );

      if (result.pick.author_uid && result.pick.origin === 'pi_live') {
        void sendPiInAppNotification({
          recipientUid: result.pick.author_uid,
          title: `@${req.session!.username} vouched your pick!`,
          body: `“${result.pick.title}” now has ${result.pick.vouch_count} verified human vouches.`,
          path: '/',
        });
      }

      res.json({ ...result, stats: db.getStats() });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to vouch pick' });
    }
  });

  app.get('/api/leaderboard', (_req, res) => {
    res.json({ pioneers: db.getLeaderboard(), stats: db.getStats() });
  });

  app.get('/api/me/ledger', requireAuth, (req: AuthedRequest, res) => {
    res.json({
      user: db.getUser(req.session!.uid),
      payments: db.getUserPayments(req.session!.uid),
      circle: db.getCircleMembers(req.session!.uid),
    });
  });

  // 100% Mainnet-Real U2A Pi Payments — Phase 1: Approve
  app.post('/api/payments/approve', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const { paymentId, kind, amount, memo, targetId } = req.body as {
        paymentId?: string;
        kind?: 'feature_pick' | 'post_prompt' | 'streak_repair';
        amount?: number;
        memo?: string;
        targetId?: string;
      };

      if (!paymentId || !kind || !(kind in PRICES_PI)) {
        res.status(400).json({ error: 'Invalid payment kind or paymentId' });
        return;
      }

      const expectedAmount = PRICES_PI[kind];
      if (typeof amount !== 'number' || Math.abs(amount - expectedAmount) > 0.0001) {
        res.status(400).json({ error: `${kind} requires exactly ${expectedAmount} Pi` });
        return;
      }

      const isSandbox = req.session!.mode === 'sandbox_preview';
      if (!isSandbox && isPiApiConfigured()) {
        const remote = await fetchPiPayment(paymentId, false);
        if (!remote.ok || (remote.payment?.amount !== undefined && Math.abs(remote.payment.amount - expectedAmount) > 0.0001)) {
          res.status(400).json({ error: 'Pi Platform API amount mismatch' });
          return;
        }
      }

      const approval = await approvePiPayment(paymentId, isSandbox);
      if (!approval.ok) {
        res.status(502).json({ error: 'Pi Platform API rejected payment approval', details: approval.data });
        return;
      }

      db.recordPayment({
        payment_id: paymentId,
        txid: null,
        uid: req.session!.uid,
        username: req.session!.username,
        kind,
        amount_pi: expectedAmount,
        memo: memo || `JustOne ${kind}`,
        target_id: targetId || null,
        status: 'approved',
        mode: approval.mode,
        created_at: new Date().toISOString(),
      });

      res.json({ ok: true, paymentId, mode: approval.mode });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Payment approval failed' });
    }
  });

  // 100% Mainnet-Real U2A Pi Payments — Phase 2: Complete
  app.post('/api/payments/complete', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const { paymentId, txid, kind, amount, memo, targetId, promptDraft } = req.body as {
        paymentId?: string;
        txid?: string;
        kind?: 'feature_pick' | 'post_prompt' | 'streak_repair';
        amount?: number;
        memo?: string;
        targetId?: string;
        promptDraft?: { question: string; city?: string; category?: PickCategory };
      };

      if (!paymentId || !txid || !kind || !(kind in PRICES_PI)) {
        res.status(400).json({ error: 'Invalid payment completion payload' });
        return;
      }

      const expectedAmount = PRICES_PI[kind];
      if (typeof amount !== 'number' || Math.abs(amount - expectedAmount) > 0.0001) {
        res.status(400).json({ error: `${kind} requires exactly ${expectedAmount} Pi` });
        return;
      }

      if (kind === 'post_prompt' && promptDraft) {
        const mod = checkArenaMessage(promptDraft.question);
        if (!mod.allowed) {
          res.status(422).json({ error: mod.safeNotice || 'Blocked by Safety Shield.' });
          return;
        }
      }

      const isSandbox = req.session!.mode === 'sandbox_preview';
      const completion = await completePiPayment(paymentId, txid, isSandbox);
      if (!completion.ok) {
        res.status(502).json({ error: 'Pi Platform API rejected payment completion', details: completion.data });
        return;
      }

      let updatedUser = db.getUser(req.session!.uid);
      let updatedPick = null;
      let createdPrompt = null;

      if (kind === 'streak_repair') {
        updatedUser = db.repairStreak(req.session!.uid, expectedAmount);
      } else if (kind === 'feature_pick' && targetId) {
        const resFeat = db.featurePick(targetId, req.session!.uid, expectedAmount);
        updatedPick = resFeat.pick;
        updatedUser = resFeat.user;
      } else if (kind === 'post_prompt' && promptDraft) {
        const safeCat: PickCategory =
          promptDraft.category && VALID_CATEGORIES.has(promptDraft.category) ? promptDraft.category : 'Food & Stall';
        createdPrompt = db.createPrompt({
          authorUid: req.session!.uid,
          authorUsername: req.session!.username,
          city: promptDraft.city || 'Global',
          question: promptDraft.question,
          category: safeCat,
          origin: completion.mode,
          amountPi: expectedAmount,
        });
        updatedUser = db.getUser(req.session!.uid);
      }

      db.recordPayment({
        payment_id: paymentId,
        txid,
        uid: req.session!.uid,
        username: req.session!.username,
        kind,
        amount_pi: expectedAmount,
        memo: memo || `JustOne ${kind}`,
        target_id: targetId || null,
        status: 'completed',
        mode: completion.mode,
        created_at: new Date().toISOString(),
      });

      res.json({
        ok: true,
        paymentId,
        txid,
        mode: completion.mode,
        user: updatedUser,
        pick: updatedPick,
        prompt: createdPrompt,
        stats: db.getStats(),
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Payment completion failed' });
    }
  });

  app.post('/api/payments/incomplete', async (req, res) => {
    const { paymentId, txid, sandboxPreview } = req.body as {
      paymentId?: string;
      txid?: string;
      sandboxPreview?: boolean;
    };
    if (!paymentId) {
      res.status(400).json({ error: 'Missing paymentId' });
      return;
    }
    if (txid) {
      const result = await completePiPayment(paymentId, txid, Boolean(sandboxPreview));
      res.json({ recovered: result.ok, paymentId, txid });
      return;
    }
    res.json({ recovered: true, paymentId });
  });

  app.post('/api/ads/verify', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const { adId } = req.body as { adId?: string };
      if (!adId) {
        res.status(400).json({ error: 'Missing adId' });
        return;
      }
      const isSandbox = req.session!.mode === 'sandbox_preview';
      const verification = await verifyPiRewardedAd(adId, isSandbox);
      if (!verification.granted) {
        res.status(400).json({ error: 'Rewarded ad was not verified by Pi Ad Network' });
        return;
      }
      const user = db.grantStreakShield(adId, req.session!.uid, req.session!.username, verification.mode);
      res.json({ ok: true, granted: true, user });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Ad verification failed' });
    }
  });

  app.post('/api/demo/reset', (_req, res) => {
    if (process.env.NODE_ENV === 'production' && process.env.ALLOW_DEMO_RESET === 'false') {
      res.status(403).json({ error: 'Demo reset is disabled in production' });
      return;
    }
    db.resetDemo();
    res.json({ ok: true, stats: db.getStats() });
  });

  const distDir = path.resolve(process.cwd(), 'dist');
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get(/^(?!\/api\/).*/, (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  return { app, db };
}
