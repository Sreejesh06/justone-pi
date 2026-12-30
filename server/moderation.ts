export interface ModerationResult {
  allowed: boolean;
  reason?: 'wallet_solicitation' | 'external_link' | 'off_platform' | 'harassment' | 'too_long';
  safeNotice?: string;
}

const RULES: Array<[RegExp, ModerationResult['reason'], string]> = [
  [
    /\b(seed\s*phrase|pass[-\s]?phrase|24\s*words|twenty[-\s]?four\s*words|recovery\s*(phrase|words)|wallet\s*(backup|phrase)|private\s*key|mnemonic)\b/i,
    'wallet_solicitation',
    'Blocked by Safety Shield: never ask for or share wallet passphrases or recovery words.',
  ],
  [
    /\b(sign|verify|validate|sync|restore|unlock)\b.{0,22}\b(wallet|passphrase|pi\s*account)\b/i,
    'wallet_solicitation',
    'Blocked by Safety Shield: wallet verification requests are prohibited in Arena chat.',
  ],
  [
    /(https?:\/\/|www\.|bit\.ly|tinyurl\.com|t\.me\/|wa\.me\/|\b[a-z0-9-]+\.(com|net|org|io|xyz|app)\/\S*)/i,
    'external_link',
    'Blocked by Safety Shield: external links are disabled in Live Arena chat.',
  ],
  [
    /\b(telegram|whatsapp|instagram|snapchat)\b.{0,18}\b(@|dm|message\s*me|add\s*me|send\s*me)\b/i,
    'off_platform',
    'Blocked by Safety Shield: keep Arena chat inside TellTale.',
  ],
  [
    /\b(kill\s*yourself|kys|f\*ck|fuck\s*you|bitch|slut|retard|nigger|faggot)\b/i,
    'harassment',
    'Blocked by Safety Shield: keep Live Arena respectful.',
  ],
];

export function checkArenaMessage(rawText: string): ModerationResult {
  const text = rawText.trim();
  if (!text) return { allowed: false, reason: 'harassment', safeNotice: 'Message cannot be empty.' };
  if (text.length > 220) {
    return { allowed: false, reason: 'too_long', safeNotice: 'Keep Arena replies under 220 characters.' };
  }
  for (const [pattern, reason, safeNotice] of RULES) {
    if (pattern.test(text)) {
      return { allowed: false, reason, safeNotice };
    }
  }
  return { allowed: true };
}
