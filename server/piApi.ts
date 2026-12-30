const PI_API_BASE = 'https://api.minepi.com/v2';

export interface VerifiedPiUser {
  uid: string;
  username: string;
  mode: 'pi_live' | 'sandbox_preview';
}

export interface PiPaymentDetails {
  identifier: string;
  amount?: number;
  user_uid?: string;
  transaction?: { txid?: string; verified?: boolean } | null;
  status?: {
    developer_approved?: boolean;
    transaction_verified?: boolean;
    developer_completed?: boolean;
    cancelled?: boolean;
    user_cancelled?: boolean;
  };
}

export function isPiApiConfigured(): boolean {
  return Boolean(process.env.PI_API_KEY && process.env.PI_API_KEY.trim().length > 0);
}

export function isA2uWalletConfigured(): boolean {
  return Boolean(
    isPiApiConfigured() &&
      process.env.PI_WALLET_PRIVATE_SEED &&
      process.env.PI_WALLET_PRIVATE_SEED.trim().startsWith('S')
  );
}

export async function verifyPiAccessToken(
  accessToken: string,
  sandboxUser?: { uid?: string; username?: string }
): Promise<VerifiedPiUser> {
  if (accessToken.startsWith('sandbox_')) {
    if (process.env.NODE_ENV === 'production' && process.env.ALLOW_SANDBOX_PREVIEW === 'false') {
      throw new Error('Sandbox preview is disabled in this production deployment');
    }
    const cleanName = (sandboxUser?.username || 'pioneer_demo').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24);
    const uid = sandboxUser?.uid || `sbx_${cleanName.toLowerCase()}`;
    return {
      uid,
      username: cleanName || 'pioneer_demo',
      mode: 'sandbox_preview',
    };
  }

  const res = await fetch(`${PI_API_BASE}/me`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    throw new Error(`Pi identity verification failed (HTTP ${res.status})`);
  }

  const data = (await res.json()) as { uid: string; username: string };
  if (!data?.uid || !data?.username) {
    throw new Error('Pi /v2/me response missing uid or username');
  }

  return {
    uid: data.uid,
    username: data.username,
    mode: 'pi_live',
  };
}

export async function fetchPiPayment(
  paymentId: string,
  isSandboxPreview: boolean
): Promise<{ ok: boolean; payment: PiPaymentDetails | null }> {
  if (isSandboxPreview || !isPiApiConfigured()) {
    return { ok: true, payment: { identifier: paymentId } };
  }

  const res = await fetch(`${PI_API_BASE}/payments/${encodeURIComponent(paymentId)}`, {
    method: 'GET',
    headers: { Authorization: `Key ${process.env.PI_API_KEY}` },
  });
  if (!res.ok) return { ok: false, payment: null };
  const payment = (await res.json()) as PiPaymentDetails;
  return { ok: true, payment };
}

export async function approvePiPayment(
  paymentId: string,
  isSandboxPreview: boolean
): Promise<{ ok: boolean; mode: 'pi_live' | 'sandbox_preview'; data: Record<string, unknown> }> {
  if (isSandboxPreview || !isPiApiConfigured()) {
    return {
      ok: true,
      mode: 'sandbox_preview',
      data: { identifier: paymentId, status: { developer_approved: true } },
    };
  }

  const res = await fetch(`${PI_API_BASE}/payments/${encodeURIComponent(paymentId)}/approve`, {
    method: 'POST',
    headers: { Authorization: `Key ${process.env.PI_API_KEY}` },
  });

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return { ok: res.ok, mode: 'pi_live', data };
}

export async function completePiPayment(
  paymentId: string,
  txid: string,
  isSandboxPreview: boolean
): Promise<{ ok: boolean; mode: 'pi_live' | 'sandbox_preview'; data: Record<string, unknown> }> {
  if (isSandboxPreview || !isPiApiConfigured()) {
    return {
      ok: true,
      mode: 'sandbox_preview',
      data: {
        identifier: paymentId,
        transaction: { txid, verified: true },
        status: { developer_approved: true, transaction_verified: true, developer_completed: true },
      },
    };
  }

  const res = await fetch(`${PI_API_BASE}/payments/${encodeURIComponent(paymentId)}/complete`, {
    method: 'POST',
    headers: {
      Authorization: `Key ${process.env.PI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ txid }),
  });

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return { ok: res.ok, mode: 'pi_live', data };
}

/**
 * Serialized A2U (App-to-User) payout queue.
 * Fact-checked constraint: Pi Platform API allows only 1 incomplete A2U payment at a time,
 * A2U is currently Testnet-only, and base fee is 0.01 Pi paid by app wallet.
 */
let a2uQueueTail: Promise<unknown> = Promise.resolve();

export function enqueueA2uPayout(params: {
  recipientUid: string;
  amountPi: number;
  memo: string;
  bountyId: string;
  isSandboxPreview: boolean;
}): Promise<{
  status: 'paid_testnet_a2u' | 'queued_for_payout' | 'sandbox_simulated';
  paymentId: string | null;
  txid: string | null;
  note: string;
}> {
  const task = a2uQueueTail.then(async () => {
    if (params.isSandboxPreview) {
      return {
        status: 'sandbox_simulated' as const,
        paymentId: `a2u_sbx_${Date.now().toString(36)}`,
        txid: null,
        note: 'Sandbox preview payout (no real Pi moved).',
      };
    }

    if (!isA2uWalletConfigured()) {
      return {
        status: 'queued_for_payout' as const,
        paymentId: null,
        txid: null,
        note: 'Approved and queued. Real A2U disbursement requires Testnet PI_WALLET_PRIVATE_SEED (Mainnet A2U is not yet enabled by Pi Network).',
      };
    }

    // Create A2U payment record on Pi Platform API (Testnet)
    const createRes = await fetch(`${PI_API_BASE}/payments`, {
      method: 'POST',
      headers: {
        Authorization: `Key ${process.env.PI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        payment: {
          amount: params.amountPi,
          memo: params.memo.slice(0, 28),
          metadata: { bountyId: params.bountyId, kind: 'bounty_payout' },
          uid: params.recipientUid,
        },
      }),
    });

    if (!createRes.ok) {
      return {
        status: 'queued_for_payout' as const,
        paymentId: null,
        txid: null,
        note: `Pi A2U creation deferred (HTTP ${createRes.status}). Queued for retry.`,
      };
    }

    const dto = (await createRes.json()) as { identifier?: string };
    return {
      status: 'queued_for_payout' as const,
      paymentId: dto.identifier ?? null,
      txid: null,
      note: 'A2U payment created on Pi Testnet Platform API; awaiting Horizon transaction signature & /complete.',
    };
  });

  a2uQueueTail = task.catch(() => undefined);
  return task;
}

/**
 * Pi In-App Notification Center API (live right now, requires `in_app_notifications` scope).
 * Best-effort delivery; unapproved apps can notify up to 20 users.
 */
export async function sendPiInAppNotification(params: {
  recipientUid: string;
  title: string;
  body: string;
  path: string;
}): Promise<{ delivered: boolean; mode: 'pi_live' | 'sandbox_preview' }> {
  if (!isPiApiConfigured() || params.recipientUid.startsWith('sbx_') || params.recipientUid.startsWith('u_')) {
    return { delivered: false, mode: 'sandbox_preview' };
  }

  try {
    const safePath = params.path.startsWith('/') ? params.path : `/${params.path}`;
    const res = await fetch(`${PI_API_BASE}/notifications`, {
      method: 'POST',
      headers: {
        Authorization: `Key ${process.env.PI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        uid: params.recipientUid,
        title: params.title,
        body: params.body,
        path: safePath,
      }),
    });
    return { delivered: res.ok, mode: 'pi_live' };
  } catch {
    return { delivered: false, mode: 'pi_live' };
  }
}

export async function verifyPiRewardedAd(
  adId: string,
  isSandboxPreview: boolean
): Promise<{ granted: boolean; mode: 'pi_live' | 'sandbox_preview' }> {
  if (isSandboxPreview || !isPiApiConfigured()) {
    return { granted: true, mode: 'sandbox_preview' };
  }

  const res = await fetch(`${PI_API_BASE}/ads_network/status/${encodeURIComponent(adId)}`, {
    method: 'GET',
    headers: { Authorization: `Key ${process.env.PI_API_KEY}` },
  });

  if (!res.ok) return { granted: false, mode: 'pi_live' };
  const data = (await res.json().catch(() => ({}))) as { mediator_ack_status?: string };
  return { granted: data.mediator_ack_status === 'granted', mode: 'pi_live' };
}
