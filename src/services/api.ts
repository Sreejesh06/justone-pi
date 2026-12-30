import type { CommunityPrompt, FeedPayload, JustOnePayment, JustOnePickItem, JustOneStats, JustOneUser, PickCategory } from '../types';

async function jsonFetch<T>(url: string, init?: RequestInit, token?: string): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((init?.headers as Record<string, string>) || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(url, { ...init, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  getHealth() {
    return jsonFetch<{
      ok: boolean;
      piApiConfigured: boolean;
      validationKeyConfigured: boolean;
      stats: JustOneStats;
    }>('/api/health');
  },

  verifyAuth(
    accessToken: string,
    sandboxUser?: { uid?: string; username?: string },
    circleRef?: string | null,
    city?: string,
    country?: string
  ) {
    return jsonFetch<{ user: JustOneUser; mode: 'pi_live' | 'sandbox_preview'; sessionToken: string }>(
      '/api/auth/verify',
      {
        method: 'POST',
        body: JSON.stringify({ accessToken, sandboxUser, circleRef, city, country }),
      }
    );
  },

  getFeed(params: { scope: string; city?: string; category?: string }, token?: string) {
    const qs = new URLSearchParams();
    qs.set('scope', params.scope);
    if (params.city) qs.set('city', params.city);
    if (params.category && params.category !== 'All') qs.set('category', params.category);
    return jsonFetch<FeedPayload>(`/api/feed?${qs.toString()}`, { method: 'GET' }, token);
  },

  createPick(
    payload: {
      title: string;
      note: string;
      category: PickCategory;
      city: string;
      country: string;
      acceptsPi: boolean;
      photoData?: string | null;
      promptId?: string | null;
    },
    token: string
  ) {
    return jsonFetch<{ pick: JustOnePickItem; user: JustOneUser; stats: JustOneStats }>(
      '/api/picks',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    );
  },

  vouchPick(pickId: string, token: string) {
    return jsonFetch<{ pick: JustOnePickItem; user: JustOneUser; stats: JustOneStats }>(
      `/api/picks/${encodeURIComponent(pickId)}/vouch`,
      { method: 'POST', body: '{}' },
      token
    );
  },

  approvePayment(
    payload: {
      paymentId: string;
      kind: 'feature_pick' | 'post_prompt' | 'streak_repair';
      amount: number;
      memo: string;
      targetId?: string;
    },
    token: string
  ) {
    return jsonFetch<{ ok: boolean; paymentId: string; mode: 'pi_live' | 'sandbox_preview' }>(
      '/api/payments/approve',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    );
  },

  completePayment(
    payload: {
      paymentId: string;
      txid: string;
      kind: 'feature_pick' | 'post_prompt' | 'streak_repair';
      amount: number;
      memo: string;
      targetId?: string;
      promptDraft?: { question: string; city?: string; category?: PickCategory };
    },
    token: string
  ) {
    return jsonFetch<{
      ok: boolean;
      paymentId: string;
      txid: string;
      mode: 'pi_live' | 'sandbox_preview';
      user: JustOneUser | null;
      pick: JustOnePickItem | null;
      prompt: CommunityPrompt | null;
      stats: JustOneStats;
    }>('/api/payments/complete', { method: 'POST', body: JSON.stringify(payload) }, token);
  },

  recoverIncompletePayment(paymentId: string, txid?: string, sandboxPreview?: boolean) {
    return jsonFetch<{ recovered: boolean }>('/api/payments/incomplete', {
      method: 'POST',
      body: JSON.stringify({ paymentId, txid, sandboxPreview }),
    });
  },

  verifyRewardedAd(adId: string, token: string) {
    return jsonFetch<{ ok: boolean; granted: boolean; user: JustOneUser }>(
      '/api/ads/verify',
      { method: 'POST', body: JSON.stringify({ adId }) },
      token
    );
  },

  getMyLedger(token: string) {
    return jsonFetch<{ user: JustOneUser | null; payments: JustOnePayment[]; circle: JustOneUser[] }>(
      '/api/me/ledger',
      { method: 'GET' },
      token
    );
  },

  getLeaderboard() {
    return jsonFetch<{ pioneers: JustOneUser[]; stats: JustOneStats }>('/api/leaderboard');
  },

  resetDemo() {
    return jsonFetch<{ ok: boolean }>('/api/demo/reset', { method: 'POST' });
  },
};
