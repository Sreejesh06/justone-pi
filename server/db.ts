import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export type DataOrigin = 'pi_live' | 'sandbox_preview' | 'sample';
export type PickCategory = 'Food & Stall' | 'Local Shop' | 'Song' | 'Place' | 'Useful Tip';

export interface JustOneUser {
  uid: string;
  username: string;
  city: string;
  country: string;
  origin: DataOrigin;
  streak_days: number;
  best_streak: number;
  streak_broken_from: number;
  streak_shields: number;
  picks_count: number;
  vouches_received: number;
  circle_host_uid: string | null;
  circle_host_username: string | null;
  last_active_day: string | null;
  pi_spent: number;
  created_at: string;
}

export interface JustOnePick {
  id: string;
  day_key: string;
  author_uid: string;
  author_username: string;
  city: string;
  country: string;
  category: PickCategory;
  title: string;
  note: string;
  accepts_pi: number;
  photo_data: string | null;
  prompt_id: string | null;
  featured_until: string | null;
  vouch_count: number;
  origin: DataOrigin;
  created_at: string;
}

export interface CommunityPrompt {
  id: string;
  author_uid: string;
  author_username: string;
  city: string;
  question: string;
  category: PickCategory;
  origin: DataOrigin;
  created_at: string;
}

export interface JustOnePayment {
  payment_id: string;
  txid: string | null;
  uid: string;
  username: string;
  kind: 'feature_pick' | 'post_prompt' | 'streak_repair';
  amount_pi: number;
  memo: string;
  target_id: string | null;
  status: 'approved' | 'completed';
  mode: DataOrigin;
  created_at: string;
}

export function utcDay(offsetDays = 0): string {
  const d = new Date(Date.now() + offsetDays * 86_400_000);
  return d.toISOString().slice(0, 10);
}

function daysBetween(dayA: string, dayB: string): number {
  const a = Date.parse(`${dayA}T00:00:00Z`);
  const b = Date.parse(`${dayB}T00:00:00Z`);
  return Math.round((b - a) / 86_400_000);
}

export class JustOneDb {
  public db: DatabaseSync;

  constructor(dbPath = process.env.VERCEL ? '/tmp/justone.db' : path.resolve(process.cwd(), 'data/justone.db')) {
    if (dbPath !== ':memory:') {
      fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    }
    this.db = new DatabaseSync(dbPath);
    this.initSchema();
    this.seedIfEmpty();
  }

  private initSchema() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        uid TEXT PRIMARY KEY,
        username TEXT UNIQUE NOT NULL,
        city TEXT NOT NULL DEFAULT 'Global',
        country TEXT NOT NULL DEFAULT 'Global',
        origin TEXT NOT NULL DEFAULT 'pi_live',
        streak_days INTEGER NOT NULL DEFAULT 0,
        best_streak INTEGER NOT NULL DEFAULT 0,
        streak_broken_from INTEGER NOT NULL DEFAULT 0,
        streak_shields INTEGER NOT NULL DEFAULT 0,
        picks_count INTEGER NOT NULL DEFAULT 0,
        vouches_received INTEGER NOT NULL DEFAULT 0,
        circle_host_uid TEXT,
        circle_host_username TEXT,
        last_active_day TEXT,
        pi_spent REAL NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS picks (
        id TEXT PRIMARY KEY,
        day_key TEXT NOT NULL,
        author_uid TEXT NOT NULL,
        author_username TEXT NOT NULL,
        city TEXT NOT NULL,
        country TEXT NOT NULL,
        category TEXT NOT NULL,
        title TEXT NOT NULL,
        note TEXT NOT NULL,
        accepts_pi INTEGER NOT NULL DEFAULT 0,
        photo_data TEXT,
        prompt_id TEXT,
        featured_until TEXT,
        vouch_count INTEGER NOT NULL DEFAULT 0,
        origin TEXT NOT NULL DEFAULT 'pi_live',
        created_at TEXT NOT NULL,
        UNIQUE(author_uid, day_key)
      );

      CREATE TABLE IF NOT EXISTS vouches (
        id TEXT PRIMARY KEY,
        pick_id TEXT NOT NULL,
        uid TEXT NOT NULL,
        username TEXT NOT NULL,
        created_at TEXT NOT NULL,
        UNIQUE(pick_id, uid)
      );

      CREATE TABLE IF NOT EXISTS prompts (
        id TEXT PRIMARY KEY,
        author_uid TEXT NOT NULL,
        author_username TEXT NOT NULL,
        city TEXT NOT NULL,
        question TEXT NOT NULL,
        category TEXT NOT NULL,
        origin TEXT NOT NULL DEFAULT 'pi_live',
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS circle_links (
        owner_uid TEXT NOT NULL,
        member_uid TEXT NOT NULL,
        created_at TEXT NOT NULL,
        PRIMARY KEY (owner_uid, member_uid)
      );

      CREATE TABLE IF NOT EXISTS payments (
        payment_id TEXT PRIMARY KEY,
        txid TEXT,
        uid TEXT NOT NULL,
        username TEXT NOT NULL,
        kind TEXT NOT NULL,
        amount_pi REAL NOT NULL,
        memo TEXT NOT NULL,
        target_id TEXT,
        status TEXT NOT NULL,
        mode TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS ad_rewards (
        ad_id TEXT PRIMARY KEY,
        uid TEXT NOT NULL,
        username TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_picks_day ON picks(day_key);
      CREATE INDEX IF NOT EXISTS idx_picks_city ON picks(city);
    `);
  }

  public seedIfEmpty() {
    const row = this.db.prepare('SELECT COUNT(*) as count FROM picks').get() as { count: number };
    if (row.count > 0) return;

    const today = utcDay(0);
    const yesterday = utcDay(-1);
    const now = new Date().toISOString();

    const sampleUsers = [
      { uid: 'u_maria', username: 'maria_qc', city: 'Manila', country: 'Philippines', streak: 14, picks: 14, vouches: 48 },
      { uid: 'u_amara', username: 'amara_lagos', city: 'Lagos', country: 'Nigeria', streak: 11, picks: 11, vouches: 36 },
      { uid: 'u_priya', username: 'priya_pune', city: 'Pune', country: 'India', streak: 9, picks: 9, vouches: 29 },
      { uid: 'u_linh', username: 'linh_hcm', city: 'Ho Chi Minh City', country: 'Vietnam', streak: 12, picks: 12, vouches: 41 },
      { uid: 'u_mateo', username: 'mateo_lima', city: 'Lima', country: 'Peru', streak: 8, picks: 8, vouches: 24 },
      { uid: 'u_minji', username: 'minji_seoul', city: 'Seoul', country: 'South Korea', streak: 10, picks: 10, vouches: 33 },
    ];

    const insertUser = this.db.prepare(`
      INSERT OR IGNORE INTO users
      (uid, username, city, country, origin, streak_days, best_streak, streak_broken_from, streak_shields, picks_count, vouches_received, last_active_day, pi_spent, created_at)
      VALUES (?, ?, ?, ?, 'sample', ?, ?, 0, 1, ?, ?, ?, 0, ?)
    `);
    for (const u of sampleUsers) {
      insertUser.run(u.uid, u.username, u.city, u.country, u.streak, u.streak, u.picks, u.vouches, today, now);
    }

    const insertPick = this.db.prepare(`
      INSERT INTO picks
      (id, day_key, author_uid, author_username, city, country, category, title, note, accepts_pi, photo_data, prompt_id, featured_until, vouch_count, origin, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, NULL, ?, 'sample', ?)
    `);

    insertPick.run(
      'pk_101',
      today,
      'u_maria',
      'maria_qc',
      'Manila',
      'Philippines',
      'Food & Stall',
      'Aling Nena’s fresh lumpia stall beside Philcoa',
      'Ask for extra crushed peanut sauce before 9 AM while the wrappers are still warm. Honest ₱35 breakfast that never fails.',
      1,
      27,
      now
    );

    insertPick.run(
      'pk_102',
      today,
      'u_amara',
      'amara_lagos',
      'Lagos',
      'Nigeria',
      'Local Shop',
      'Tunde’s phone battery & screen repair in Computer Village',
      'Replaced my cracked screen in 25 minutes right in front of me with zero hidden charges. Accepts Pi for accessories too.',
      1,
      19,
      now
    );

    insertPick.run(
      'pk_103',
      today,
      'u_linh',
      'linh_hcm',
      'Ho Chi Minh City',
      'Vietnam',
      'Song',
      '“Di Ve Nha” — Den Vau (acoustic live version)',
      'Every time work feels heavy on a rainy commute, this 4-minute track resets my whole mood.',
      0,
      31,
      now
    );

    insertPick.run(
      'pk_104',
      today,
      'u_priya',
      'priya_pune',
      'Pune',
      'India',
      'Place',
      'Vetal Tekdi north bench right after 6:15 AM',
      'Zero crowd, cool wind over the quarry, and an uncle selling hot ginger chai at the trailhead.',
      0,
      16,
      now
    );

    insertPick.run(
      'pk_105',
      today,
      'u_mateo',
      'mateo_lima',
      'Lima',
      'Peru',
      'Useful Tip',
      'Boil orange peel + cinnamon for 10 mins after frying fish',
      'My grandmother’s trick — clears kitchen smell completely without buying expensive sprays.',
      0,
      22,
      now
    );

    insertPick.run(
      'pk_106',
      yesterday,
      'u_minji',
      'minji_seoul',
      'Seoul',
      'South Korea',
      'Food & Stall',
      'Mangwon Market ₩1,500 hotteok stand near Gate 2',
      'Crisp edge, cinnamon sugar never too sweet. Worth the 4-minute line on cold evenings.',
      0,
      29,
      now
    );

    const insertPrompt = this.db.prepare(`
      INSERT INTO prompts (id, author_uid, author_username, city, question, category, origin, created_at)
      VALUES (?, ?, ?, ?, ?, ?, 'sample', ?)
    `);
    insertPrompt.run(
      'pr_1',
      'u_maria',
      'maria_qc',
      'Manila',
      'What is one honest neighborhood meal under $2 you actually eat every week?',
      'Food & Stall',
      now
    );
    insertPrompt.run(
      'pr_2',
      'u_priya',
      'priya_pune',
      'Global',
      'Name one song that instantly lifts your mood on a long night shift.',
      'Song',
      now
    );
  }

  public upsertUser(
    uid: string,
    username: string,
    origin: DataOrigin,
    circleRefUsername?: string | null,
    city?: string,
    country?: string
  ): JustOneUser {
    const existing = this.db.prepare('SELECT * FROM users WHERE uid = ?').get(uid) as JustOneUser | undefined;
    if (existing) {
      if (existing.username !== username) {
        this.db.prepare('UPDATE users SET username = ? WHERE uid = ?').run(username, uid);
      }
      if (city && city.trim() && existing.city === 'Global') {
        this.db.prepare('UPDATE users SET city = ? WHERE uid = ?').run(city.trim(), uid);
      }
      if (country && country.trim() && existing.country === 'Global') {
        this.db.prepare('UPDATE users SET country = ? WHERE uid = ?').run(country.trim(), uid);
      }
      const today = utcDay(0);
      if (existing.last_active_day && existing.streak_days > 0) {
        const gap = daysBetween(existing.last_active_day, today);
        if (gap >= 2 && existing.streak_shields === 0) {
          this.db
            .prepare('UPDATE users SET streak_broken_from = ?, streak_days = 0 WHERE uid = ?')
            .run(existing.streak_days, uid);
        }
      }
      return this.db.prepare('SELECT * FROM users WHERE uid = ?').get(uid) as unknown as JustOneUser;
    }

    const now = new Date().toISOString();
    let hostUid: string | null = null;
    let hostUsername: string | null = null;

    if (circleRefUsername) {
      const cleanRef = circleRefUsername.replace(/^@/, '').trim();
      if (cleanRef && cleanRef.toLowerCase() !== username.toLowerCase()) {
        const host = this.db
          .prepare('SELECT uid, username FROM users WHERE LOWER(username) = LOWER(?)')
          .get(cleanRef) as { uid: string; username: string } | undefined;
        if (host) {
          hostUid = host.uid;
          hostUsername = host.username;
        }
      }
    }

    this.db
      .prepare(
        `INSERT INTO users
         (uid, username, city, country, origin, streak_days, best_streak, streak_broken_from, streak_shields, picks_count, vouches_received, circle_host_uid, circle_host_username, last_active_day, pi_spent, created_at)
         VALUES (?, ?, ?, ?, ?, 0, 0, 0, 0, 0, 0, ?, ?, NULL, 0, ?)`
      )
      .run(uid, username, city?.trim() || 'Pune', country?.trim() || 'India', origin, hostUid, hostUsername, now);

    if (hostUid) {
      this.db
        .prepare('INSERT OR IGNORE INTO circle_links (owner_uid, member_uid, created_at) VALUES (?, ?, ?)')
        .run(hostUid, uid, now);
      this.db
        .prepare('INSERT OR IGNORE INTO circle_links (owner_uid, member_uid, created_at) VALUES (?, ?, ?)')
        .run(uid, hostUid, now);
    }

    if (origin === 'sandbox_preview') {
      for (const sampleUid of ['u_maria', 'u_amara', 'u_priya']) {
        this.db
          .prepare('INSERT OR IGNORE INTO circle_links (owner_uid, member_uid, created_at) VALUES (?, ?, ?)')
          .run(uid, sampleUid, now);
      }
    }

    return this.db.prepare('SELECT * FROM users WHERE uid = ?').get(uid) as unknown as JustOneUser;
  }

  public getUser(uid: string): JustOneUser | null {
    const row = this.db.prepare('SELECT * FROM users WHERE uid = ?').get(uid) as JustOneUser | undefined;
    return row ?? null;
  }

  public touchStreak(uid: string) {
    const user = this.getUser(uid);
    if (!user) return;
    const today = utcDay(0);
    if (user.last_active_day === today) return;

    let nextStreak = 1;
    let nextShields = user.streak_shields;
    let brokenFrom = user.streak_broken_from;

    if (user.last_active_day) {
      const gap = daysBetween(user.last_active_day, today);
      if (gap === 1) {
        nextStreak = user.streak_days + 1;
        brokenFrom = 0;
      } else if (gap === 2 && user.streak_shields > 0) {
        nextStreak = user.streak_days + 1;
        nextShields = user.streak_shields - 1;
        brokenFrom = 0;
      } else {
        brokenFrom = user.streak_days > 0 ? user.streak_days : user.streak_broken_from;
        nextStreak = 1;
      }
    }

    const best = Math.max(user.best_streak, nextStreak);
    this.db
      .prepare(
        'UPDATE users SET streak_days = ?, best_streak = ?, streak_broken_from = ?, streak_shields = ?, last_active_day = ? WHERE uid = ?'
      )
      .run(nextStreak, best, brokenFrom, nextShields, today, uid);
  }

  public listPicks(filters: { scope?: string; city?: string; category?: string; viewerUid?: string | null }) {
    const now = new Date().toISOString();
    let sql = 'SELECT * FROM picks WHERE 1=1';
    const params: Array<string> = [];

    if (filters.scope === 'circle' && filters.viewerUid) {
      sql += ' AND (author_uid = ? OR author_uid IN (SELECT member_uid FROM circle_links WHERE owner_uid = ?))';
      params.push(filters.viewerUid, filters.viewerUid);
    } else if (filters.scope === 'city' && filters.city && filters.city !== 'All') {
      sql += ' AND LOWER(city) = LOWER(?)';
      params.push(filters.city);
    }

    if (filters.category && filters.category !== 'All') {
      sql += ' AND category = ?';
      params.push(filters.category);
    }

    sql += ' ORDER BY CASE WHEN featured_until IS NOT NULL AND featured_until > ? THEN 0 ELSE 1 END, day_key DESC, vouch_count DESC, created_at DESC LIMIT 40';
    params.push(now);

    const picks = this.db.prepare(sql).all(...params) as unknown as JustOnePick[];
    const vouchedSet = new Set<string>();
    if (filters.viewerUid) {
      const rows = this.db
        .prepare('SELECT pick_id FROM vouches WHERE uid = ?')
        .all(filters.viewerUid) as Array<{ pick_id: string }>;
      for (const r of rows) vouchedSet.add(r.pick_id);
    }

    return picks.map((p) => ({
      ...p,
      accepts_pi: Boolean(p.accepts_pi),
      is_featured: Boolean(p.featured_until && p.featured_until > now),
      vouched_by_me: vouchedSet.has(p.id),
    }));
  }

  public hasPostedToday(uid: string): boolean {
    const row = this.db
      .prepare('SELECT id FROM picks WHERE author_uid = ? AND day_key = ? LIMIT 1')
      .get(uid, utcDay(0));
    return Boolean(row);
  }

  public createDailyPick(input: {
    authorUid: string;
    authorUsername: string;
    city: string;
    country: string;
    category: PickCategory;
    title: string;
    note: string;
    acceptsPi: boolean;
    photoData?: string | null;
    promptId?: string | null;
    origin: DataOrigin;
  }): JustOnePick {
    const today = utcDay(0);
    if (this.hasPostedToday(input.authorUid)) {
      throw new Error('You already shared your One Thing today. Come back tomorrow at 00:00 UTC!');
    }

    const id = `pk_${crypto.randomBytes(4).toString('hex')}`;
    const now = new Date().toISOString();

    this.db
      .prepare(
        `INSERT INTO picks
         (id, day_key, author_uid, author_username, city, country, category, title, note, accepts_pi, photo_data, prompt_id, featured_until, vouch_count, origin, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, 0, ?, ?)`
      )
      .run(
        id,
        today,
        input.authorUid,
        input.authorUsername,
        input.city.trim() || 'Global',
        input.country.trim() || 'Global',
        input.category,
        input.title.trim(),
        input.note.trim(),
        input.acceptsPi ? 1 : 0,
        input.photoData || null,
        input.promptId || null,
        input.origin,
        now
      );

    this.db
      .prepare('UPDATE users SET picks_count = picks_count + 1, city = ?, country = ? WHERE uid = ?')
      .run(input.city.trim() || 'Global', input.country.trim() || 'Global', input.authorUid);

    this.touchStreak(input.authorUid);

    return this.db.prepare('SELECT * FROM picks WHERE id = ?').get(id) as unknown as JustOnePick;
  }

  public vouchPick(pickId: string, uid: string, username: string, origin: DataOrigin) {
    const pick = this.db.prepare('SELECT * FROM picks WHERE id = ?').get(pickId) as JustOnePick | undefined;
    if (!pick) throw new Error('Pick not found');
    if (pick.author_uid === uid) throw new Error('You cannot vouch your own pick.');

    const existing = this.db
      .prepare('SELECT id FROM vouches WHERE pick_id = ? AND uid = ?')
      .get(pickId, uid);
    if (existing) throw new Error('You already vouched that you tried this.');

    this.upsertUser(uid, username, origin);
    this.db
      .prepare('INSERT INTO vouches (id, pick_id, uid, username, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(`v_${crypto.randomBytes(5).toString('hex')}`, pickId, uid, username, new Date().toISOString());

    this.db.prepare('UPDATE picks SET vouch_count = vouch_count + 1 WHERE id = ?').run(pickId);
    this.db.prepare('UPDATE users SET vouches_received = vouches_received + 1 WHERE uid = ?').run(pick.author_uid);
    this.touchStreak(uid);

    return {
      pick: this.db.prepare('SELECT * FROM picks WHERE id = ?').get(pickId) as unknown as JustOnePick,
      user: this.getUser(uid)!,
    };
  }

  public featurePick(pickId: string, uid: string, amountPi: number) {
    const pick = this.db.prepare('SELECT * FROM picks WHERE id = ?').get(pickId) as JustOnePick | undefined;
    if (!pick) throw new Error('Pick not found');
    if (pick.author_uid !== uid) throw new Error('Only the author can feature their own pick.');

    const until = new Date(Date.now() + 24 * 3600_000).toISOString();
    this.db.prepare('UPDATE picks SET featured_until = ? WHERE id = ?').run(until, pickId);
    this.db.prepare('UPDATE users SET pi_spent = ROUND(pi_spent + ?, 4) WHERE uid = ?').run(amountPi, uid);
    return {
      pick: this.db.prepare('SELECT * FROM picks WHERE id = ?').get(pickId) as unknown as JustOnePick,
      user: this.getUser(uid)!,
    };
  }

  public listPrompts(): CommunityPrompt[] {
    return this.db
      .prepare('SELECT * FROM prompts ORDER BY created_at DESC LIMIT 20')
      .all() as unknown as CommunityPrompt[];
  }

  public createPrompt(input: {
    authorUid: string;
    authorUsername: string;
    city: string;
    question: string;
    category: PickCategory;
    origin: DataOrigin;
    amountPi: number;
  }): CommunityPrompt {
    const id = `pr_${crypto.randomBytes(4).toString('hex')}`;
    const now = new Date().toISOString();
    this.db
      .prepare(
        'INSERT INTO prompts (id, author_uid, author_username, city, question, category, origin, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
      )
      .run(id, input.authorUid, input.authorUsername, input.city.trim() || 'Global', input.question.trim(), input.category, input.origin, now);
    this.db.prepare('UPDATE users SET pi_spent = ROUND(pi_spent + ?, 4) WHERE uid = ?').run(input.amountPi, input.authorUid);
    return this.db.prepare('SELECT * FROM prompts WHERE id = ?').get(id) as unknown as CommunityPrompt;
  }

  public repairStreak(uid: string, amountPi: number): JustOneUser {
    const user = this.getUser(uid);
    if (!user) throw new Error('User not found');
    const restored = Math.max(user.streak_days + 1, user.streak_broken_from + 1, 2);
    const best = Math.max(user.best_streak, restored);
    this.db
      .prepare(
        'UPDATE users SET streak_days = ?, best_streak = ?, streak_broken_from = 0, last_active_day = ?, pi_spent = ROUND(pi_spent + ?, 4) WHERE uid = ?'
      )
      .run(restored, best, utcDay(0), amountPi, uid);
    return this.getUser(uid)!;
  }

  public grantStreakShield(adId: string, uid: string, username: string, origin: DataOrigin): JustOneUser {
    this.upsertUser(uid, username, origin);
    const existing = this.db.prepare('SELECT ad_id FROM ad_rewards WHERE ad_id = ?').get(adId);
    if (!existing) {
      this.db
        .prepare('INSERT INTO ad_rewards (ad_id, uid, username, created_at) VALUES (?, ?, ?, ?)')
        .run(adId, uid, username, new Date().toISOString());
      this.db.prepare('UPDATE users SET streak_shields = streak_shields + 1 WHERE uid = ?').run(uid);
    }
    return this.getUser(uid)!;
  }

  public recordPayment(payment: JustOnePayment) {
    this.db
      .prepare(
        `INSERT INTO payments (payment_id, txid, uid, username, kind, amount_pi, memo, target_id, status, mode, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(payment_id) DO UPDATE SET
           txid = COALESCE(excluded.txid, payments.txid),
           status = CASE WHEN payments.status = 'completed' THEN 'completed' ELSE excluded.status END`
      )
      .run(
        payment.payment_id,
        payment.txid,
        payment.uid,
        payment.username,
        payment.kind,
        payment.amount_pi,
        payment.memo,
        payment.target_id,
        payment.status,
        payment.mode,
        payment.created_at
      );
  }

  public getUserPayments(uid: string): JustOnePayment[] {
    return this.db
      .prepare('SELECT * FROM payments WHERE uid = ? ORDER BY created_at DESC LIMIT 30')
      .all(uid) as unknown as JustOnePayment[];
  }

  public getCircleMembers(uid: string): JustOneUser[] {
    return this.db
      .prepare(
        `SELECT u.* FROM circle_links cl
         JOIN users u ON u.uid = cl.member_uid
         WHERE cl.owner_uid = ?
         ORDER BY u.vouches_received DESC, u.streak_days DESC`
      )
      .all(uid) as unknown as JustOneUser[];
  }

  public getLeaderboard(): JustOneUser[] {
    return this.db
      .prepare('SELECT * FROM users ORDER BY vouches_received DESC, streak_days DESC LIMIT 20')
      .all() as unknown as JustOneUser[];
  }

  public getCities(): string[] {
    const rows = this.db
      .prepare('SELECT DISTINCT city FROM picks ORDER BY city ASC')
      .all() as Array<{ city: string }>;
    return rows.map((r) => r.city);
  }

  public getStats() {
    const totalPicks = this.db.prepare('SELECT COUNT(*) as count FROM picks').get() as { count: number };
    const totalUsers = this.db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
    const livePi = this.db
      .prepare("SELECT ROUND(COALESCE(SUM(amount_pi), 0), 2) as total FROM payments WHERE status = 'completed' AND mode = 'pi_live'")
      .get() as { total: number };
    return {
      total_picks: totalPicks.count,
      total_pioneers: totalUsers.count,
      live_pi_volume: livePi.total,
    };
  }

  public resetDemo() {
    this.db.exec(
      'DELETE FROM vouches; DELETE FROM prompts; DELETE FROM circle_links; DELETE FROM payments; DELETE FROM ad_rewards; DELETE FROM picks; DELETE FROM users;'
    );
    this.seedIfEmpty();
  }
}
