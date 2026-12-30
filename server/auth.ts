import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

export interface SessionClaims {
  uid: string;
  username: string;
  mode: 'pi_live' | 'sandbox_preview';
  iat: number;
  exp: number;
}

export interface AuthedRequest extends Request {
  session?: SessionClaims;
}

const SESSION_SECRET =
  process.env.SESSION_SECRET?.trim() ||
  process.env.PI_API_KEY?.trim() ||
  crypto
    .createHash('sha256')
    .update(`justone:${process.env.VERCEL_PROJECT_ID || process.env.VERCEL_URL || 'local-dev-secret-v1'}`)
    .digest('hex');

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64').toString('utf8');
}

export function signSessionToken(payload: Omit<SessionClaims, 'iat' | 'exp'>): string {
  const now = Date.now();
  const claims: SessionClaims = {
    ...payload,
    iat: now,
    exp: now + SESSION_TTL_MS,
  };
  const encoded = base64UrlEncode(JSON.stringify(claims));
  const sig = base64UrlEncode(crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest());
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string): SessionClaims | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = base64UrlEncode(crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest());
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const claims = JSON.parse(base64UrlDecode(encoded)) as SessionClaims;
    if (!claims.uid || !claims.username || Date.now() > claims.exp) return null;
    return claims;
  } catch {
    return null;
  }
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    res.status(401).json({ error: 'Authentication required. Sign in with Pi first.' });
    return;
  }
  const claims = verifySessionToken(match[1].trim());
  if (!claims) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in with Pi again.' });
    return;
  }
  req.session = claims;
  next();
}
