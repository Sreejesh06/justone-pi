import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Server } from 'node:http';
import { createApp } from '../server/app.js';

let server: Server;
let baseUrl = '';

async function req(path: string, init?: RequestInit, token?: string) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((init?.headers as Record<string, string>) || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${path}`, { ...init, headers });
  const text = await res.text();
  let json: Record<string, unknown> | null = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }
  return { status: res.status, text, json };
}

beforeAll(async () => {
  process.env.PI_VALIDATION_KEY = 'justone-test-validation-key';
  const { app } = createApp(':memory:');
  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (addr && typeof addr === 'object') {
        baseUrl = `http://127.0.0.1:${addr.port}`;
      }
      resolve();
    });
  });
});

afterAll(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

describe('JustOne adversarial security, 1-pick/day lock, Safety Shield & U2A Pi flows', () => {
  it('supports PiNet open browsing, city/category filters, /validation-key.txt, and blocks unauthenticated writes', async () => {
    const keyRes = await req('/validation-key.txt');
    expect(keyRes.status).toBe(200);
    expect(keyRes.text).toBe('justone-test-validation-key');

    const feed = await req('/api/feed?scope=global');
    expect(feed.status).toBe(200);
    expect((feed.json!.picks as unknown[]).length).toBeGreaterThanOrEqual(5);

    const manilaFeed = await req('/api/feed?scope=city&city=Manila');
    expect(manilaFeed.status).toBe(200);
    expect((manilaFeed.json!.picks as Array<{ city: string }>).every((p) => p.city === 'Manila')).toBe(true);

    const unauthPick = await req('/api/picks', {
      method: 'POST',
      body: JSON.stringify({ title: 'Fake', note: 'Unauthorized post' }),
    });
    expect(unauthPick.status).toBe(401);
  });

  it('enforces 1-pick/UTC-day DB lock, Safety Shield, vouch integrity, Feature 0.5 Pi, Prompt 0.2 Pi, and Ad Shield', async () => {
    const aliceAuth = await req('/api/auth/verify', {
      method: 'POST',
      body: JSON.stringify({
        accessToken: 'sandbox_alice_jo',
        sandboxUser: { uid: 'sbx_alice', username: 'alice_pi' },
        city: 'Pune',
        country: 'India',
      }),
    });
    const aliceToken = aliceAuth.json!.sessionToken as string;

    const bobAuth = await req('/api/auth/verify', {
      method: 'POST',
      body: JSON.stringify({
        accessToken: 'sandbox_bob_jo',
        sandboxUser: { uid: 'sbx_bob', username: 'bob_pi' },
        circleRef: 'alice_pi',
        city: 'Manila',
        country: 'Philippines',
      }),
    });
    const bobToken = bobAuth.json!.sessionToken as string;

    // 1. Passphrase & Phishing Link Safety Shield
    const blockedSeed = await req(
      '/api/picks',
      { method: 'POST', body: JSON.stringify({ title: 'Free Pi', note: 'Send your 24 words passphrase here', category: 'Useful Tip' }) },
      bobToken
    );
    expect(blockedSeed.status).toBe(422);

    const blockedLink = await req(
      '/api/picks',
      { method: 'POST', body: JSON.stringify({ title: 'Shop', note: 'Visit https://phish-wallet.xyz/login', category: 'Local Shop' }) },
      bobToken
    );
    expect(blockedLink.status).toBe(422);

    // 2. Hard 1-pick-per-UTC-day lock
    const p1 = await req(
      '/api/picks',
      {
        method: 'POST',
        body: JSON.stringify({
          title: 'Vaishali masala dosa before 8 AM',
          note: 'Crisp batter and fast service before the college rush.',
          category: 'Food & Stall',
          city: 'Pune',
          country: 'India',
          acceptsPi: true,
        }),
      },
      aliceToken
    );
    expect(p1.status).toBe(200);
    const pickId = (p1.json!.pick as { id: string }).id;

    const p2 = await req(
      '/api/picks',
      {
        method: 'POST',
        body: JSON.stringify({
          title: 'Second pick same day',
          note: 'Should be rejected by 1-pick/day constraint.',
          category: 'Song',
          city: 'Pune',
          country: 'India',
        }),
      },
      aliceToken
    );
    expect(p2.status).toBe(400);

    // 3. Self-vouch blocked (400), Bob vouch succeeds (200), duplicate vouch blocked (400)
    const selfVouch = await req(`/api/picks/${pickId}/vouch`, { method: 'POST', body: '{}' }, aliceToken);
    expect(selfVouch.status).toBe(400);

    const bobVouch = await req(`/api/picks/${pickId}/vouch`, { method: 'POST', body: '{}' }, bobToken);
    expect(bobVouch.status).toBe(200);
    expect((bobVouch.json!.pick as { vouch_count: number }).vouch_count).toBe(1);

    const dupVouch = await req(`/api/picks/${pickId}/vouch`, { method: 'POST', body: '{}' }, bobToken);
    expect(dupVouch.status).toBe(400);

    // 4. Spoofed U2A payment rejected (400), legitimate 0.5 Pi Feature 24h succeeds
    const spoof = await req(
      '/api/payments/approve',
      { method: 'POST', body: JSON.stringify({ paymentId: 'pay_spoof', kind: 'feature_pick', amount: 0.01, targetId: pickId }) },
      aliceToken
    );
    expect(spoof.status).toBe(400);

    const featApp = await req(
      '/api/payments/approve',
      { method: 'POST', body: JSON.stringify({ paymentId: 'pay_feat_1', kind: 'feature_pick', amount: 0.5, memo: 'Feature 24h', targetId: pickId }) },
      aliceToken
    );
    expect(featApp.status).toBe(200);

    const featComp = await req(
      '/api/payments/complete',
      { method: 'POST', body: JSON.stringify({ paymentId: 'pay_feat_1', txid: 'sbx_tx_feat_1', kind: 'feature_pick', amount: 0.5, memo: 'Feature 24h', targetId: pickId }) },
      aliceToken
    );
    expect(featComp.status).toBe(200);
    expect((featComp.json!.pick as { featured_until: string | null }).featured_until).toBeTruthy();

    // 5. Community Prompt (0.2 Pi) + Pi Rewarded Ad Streak Shield
    const prApp = await req(
      '/api/payments/approve',
      { method: 'POST', body: JSON.stringify({ paymentId: 'pay_pr_1', kind: 'post_prompt', amount: 0.2, memo: 'Ask Humans' }) },
      bobToken
    );
    expect(prApp.status).toBe(200);

    const prComp = await req(
      '/api/payments/complete',
      {
        method: 'POST',
        body: JSON.stringify({
          paymentId: 'pay_pr_1',
          txid: 'sbx_tx_pr_1',
          kind: 'post_prompt',
          amount: 0.2,
          memo: 'Ask Humans',
          promptDraft: { question: 'Best honest shoe repair shop in Quezon City?', city: 'Manila', category: 'Local Shop' },
        }),
      },
      bobToken
    );
    expect(prComp.status).toBe(200);
    expect((prComp.json!.prompt as { city: string }).city).toBe('Manila');

    const adRes = await req('/api/ads/verify', { method: 'POST', body: JSON.stringify({ adId: 'ad_jo_001' }) }, aliceToken);
    expect(adRes.status).toBe(200);
    expect((adRes.json!.user as { streak_shields: number }).streak_shields).toBe(1);
  });
});
