import type { AuthSession, CommunityPrompt, JustOnePickItem, JustOneUser, PickCategory } from '../types';
import { api } from './api';

interface PiPaymentDTO {
  identifier: string;
  transaction?: { txid?: string } | null;
}

interface PiWindowSDK {
  init: (config: { version: string; sandbox?: boolean }) => void;
  nativeFeaturesList?: () => Promise<string[]>;
  authenticate: (
    scopes: string[],
    onIncompletePaymentFound: (payment: PiPaymentDTO) => void
  ) => Promise<{
    accessToken: string;
    user: { uid: string; username: string };
  }>;
  createPayment: (
    paymentData: { amount: number; memo: string; metadata: Record<string, unknown> },
    callbacks: {
      onReadyForServerApproval: (paymentId: string) => void;
      onReadyForServerCompletion: (paymentId: string, txid: string) => void;
      onCancel: (paymentId: string) => void;
      onError: (error: Error, payment?: PiPaymentDTO) => void;
    }
  ) => void;
  Ads?: {
    showAd: (type: 'interstitial' | 'rewarded') => Promise<{ result: string; adId?: string }>;
  };
}

declare global {
  interface Window {
    Pi?: PiWindowSDK;
  }
}

export interface PiEnvironmentStatus {
  sdkScriptLoaded: boolean;
  initialized: boolean;
  inPiBrowser: boolean;
  sandboxFlag: boolean;
  adNetworkSupported: boolean;
}

let initialized = false;

function randomHex(len: number): string {
  const chars = '0123456789abcdef';
  let out = '';
  for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

export function getCircleRefFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('circle') || params.get('ref');
  const clean = raw?.replace(/^@/, '').trim();
  return clean && clean.length >= 2 ? clean : null;
}

export async function initPiSdk(): Promise<PiEnvironmentStatus> {
  const sandboxFlag = import.meta.env.VITE_PI_SANDBOX !== 'false';
  const sdkScriptLoaded = typeof window !== 'undefined' && Boolean(window.Pi);
  const isPiHostContext =
    typeof window !== 'undefined' &&
    (window.self !== window.top || (typeof navigator !== 'undefined' && /PiBrowser/i.test(navigator.userAgent)));

  let features: string[] = [];
  let inPiBrowser = false;

  if (sdkScriptLoaded && window.Pi && isPiHostContext) {
    if (!initialized) {
      try {
        window.Pi.init({ version: '2.0', sandbox: sandboxFlag });
        initialized = true;
      } catch {
        initialized = false;
      }
    }
    if (typeof window.Pi.nativeFeaturesList === 'function') {
      try {
        features = await Promise.race([
          window.Pi.nativeFeaturesList(),
          new Promise<string[]>((resolve) => setTimeout(() => resolve([]), 900)),
        ]);
        inPiBrowser = Array.isArray(features) && features.length > 0;
      } catch {
        features = [];
      }
    }
    if (!inPiBrowser && typeof navigator !== 'undefined' && /PiBrowser/i.test(navigator.userAgent)) {
      inPiBrowser = true;
    }
  }

  return {
    sdkScriptLoaded,
    initialized,
    inPiBrowser,
    sandboxFlag,
    adNetworkSupported: features.includes('ad_network'),
  };
}

export async function authenticateWithPiBrowser(): Promise<AuthSession> {
  if (!window.Pi) throw new Error('Pi SDK is not available in this browser');
  const circleRef = getCircleRefFromUrl();
  const auth = await window.Pi.authenticate(
    ['username', 'payments', 'in_app_notifications'],
    (incomplete: PiPaymentDTO) => {
      void api.recoverIncompletePayment(incomplete.identifier, incomplete.transaction?.txid, false);
    }
  );
  const verified = await api.verifyAuth(auth.accessToken, undefined, circleRef);
  return { user: verified.user, sessionToken: verified.sessionToken, mode: verified.mode };
}

export async function authenticateSandboxPreview(
  usernameInput: string,
  city: string,
  country: string
): Promise<AuthSession> {
  const cleanName = usernameInput.trim().replace(/[^a-zA-Z0-9_-]/g, '') || 'pioneer_demo';
  const token = `sandbox_${randomHex(24)}`;
  const circleRef = getCircleRefFromUrl();
  const verified = await api.verifyAuth(
    token,
    { uid: `sbx_${cleanName.toLowerCase()}`, username: cleanName },
    circleRef,
    city || 'Pune',
    country || 'India'
  );
  return { user: verified.user, sessionToken: verified.sessionToken, mode: verified.mode };
}

export async function executeU2aPayment(params: {
  session: AuthSession;
  kind: 'feature_pick' | 'post_prompt' | 'streak_repair';
  amount: number;
  memo: string;
  targetId?: string;
  promptDraft?: { question: string; city?: string; category?: PickCategory };
  onStepChange?: (step: string) => void;
}): Promise<{
  paymentId: string;
  txid: string;
  user: JustOneUser | null;
  pick: JustOnePickItem | null;
  prompt: CommunityPrompt | null;
}> {
  const { session, kind, amount, memo, targetId, promptDraft, onStepChange } = params;

  if (session.mode === 'pi_live' && window.Pi) {
    return new Promise((resolve, reject) => {
      onStepChange?.('Opening Pi Wallet...');
      window.Pi!.createPayment(
        { amount, memo, metadata: { kind, targetId } },
        {
          onReadyForServerApproval: async (paymentId: string) => {
            try {
              onStepChange?.('Verifying approval on server...');
              await api.approvePayment({ paymentId, kind, amount, memo, targetId }, session.sessionToken);
              onStepChange?.('Confirm in Pi Wallet...');
            } catch (err) {
              reject(err instanceof Error ? err : new Error('Payment approval failed'));
            }
          },
          onReadyForServerCompletion: async (paymentId: string, txid: string) => {
            try {
              onStepChange?.('Finalizing on Pi blockchain...');
              const res = await api.completePayment(
                { paymentId, txid, kind, amount, memo, targetId, promptDraft },
                session.sessionToken
              );
              resolve({ paymentId, txid, user: res.user, pick: res.pick, prompt: res.prompt });
            } catch (err) {
              reject(err instanceof Error ? err : new Error('Payment completion failed'));
            }
          },
          onCancel: () => reject(new Error('Payment cancelled in Pi Wallet')),
          onError: (err: Error) => reject(err || new Error('Pi payment error')),
        }
      );
    });
  }

  const paymentId = `pay_sbx_${randomHex(12)}`;
  const txid = `sbx_tx_${randomHex(24)}`;
  onStepChange?.('Phase 1/3: Approving payment on server...');
  await api.approvePayment({ paymentId, kind, amount, memo, targetId }, session.sessionToken);
  onStepChange?.('Phase 2/3: Simulating Testnet wallet confirmation...');
  await new Promise((r) => setTimeout(r, 240));
  onStepChange?.('Phase 3/3: Completing on server...');
  const res = await api.completePayment(
    { paymentId, txid, kind, amount, memo, targetId, promptDraft },
    session.sessionToken
  );
  return { paymentId, txid, user: res.user, pick: res.pick, prompt: res.prompt };
}

export async function runRewardedAdForShield(session: AuthSession) {
  if (session.mode === 'pi_live' && window.Pi?.Ads) {
    const adRes = await window.Pi.Ads.showAd('rewarded');
    if (adRes.result !== 'AD_REWARDED' || !adRes.adId) {
      throw new Error(`Rewarded ad did not complete (${adRes.result})`);
    }
    return api.verifyRewardedAd(adRes.adId, session.sessionToken);
  }
  await new Promise((r) => setTimeout(r, 220));
  return api.verifyRewardedAd(`ad_sbx_${randomHex(10)}`, session.sessionToken);
}
