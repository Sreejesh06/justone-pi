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

export interface JustOnePickItem {
  id: string;
  day_key: string;
  author_uid: string;
  author_username: string;
  city: string;
  country: string;
  category: PickCategory;
  title: string;
  note: string;
  accepts_pi: boolean;
  photo_data: string | null;
  prompt_id: string | null;
  featured_until: string | null;
  is_featured: boolean;
  vouch_count: number;
  vouched_by_me: boolean;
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

export interface JustOneStats {
  total_picks: number;
  total_pioneers: number;
  live_pi_volume: number;
}

export interface AuthSession {
  user: JustOneUser;
  sessionToken: string;
  mode: 'pi_live' | 'sandbox_preview';
}

export interface FeedPayload {
  picks: JustOnePickItem[];
  cities: string[];
  prompts: CommunityPrompt[];
  postedToday: boolean;
  user: JustOneUser | null;
  circle: JustOneUser[];
  stats: JustOneStats;
}
