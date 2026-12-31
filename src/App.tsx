import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Bookmark,
  Check,
  CheckCircle2,
  Compass,
  Flame,
  Lightbulb,
  LogOut,
  MapPin,
  MessageSquarePlus,
  Music,
  Plus,
  RotateCcw,
  Share2,
  Shield,
  ShieldCheck,
  Sparkles,
  Store,
  Tv,
  Users,
  Utensils,
  Wrench,
} from 'lucide-react';
import type { AuthSession, CommunityPrompt, FeedPayload, JustOnePayment, JustOnePickItem, JustOneUser, PickCategory } from './types';
import { api } from './services/api';
import {
  executeU2aPayment,
  getCircleRefFromUrl,
  initPiSdk,
  runRewardedAdForShield,
  type PiEnvironmentStatus,
} from './services/piSdk';
import { AuthModal } from './components/AuthModal';
import { PostPickModal } from './components/PostPickModal';
import { PostPromptModal } from './components/PostPromptModal';

type TabKey = 'feed' | 'prompts' | 'circle' | 'me';
const CATEGORIES: Array<'All' | PickCategory> = ['All', 'Food & Stall', 'Local Shop', 'Song', 'Place', 'Useful Tip'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function getUtcCountdown(): string {
  const now = new Date();
  const nextMidnight = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0);
  const diff = Math.max(0, nextMidnight - now.getTime());
  const h = Math.floor(diff / 3600_000);
  const m = Math.floor((diff % 3600_000) / 60_000);
  return `${h}h ${m}m left`;
}

function getCategoryBand(category: PickCategory): { bg: string; ink: string } {
  if (category === 'Food & Stall') return { bg: 'var(--pastel-amber)', ink: 'var(--ink-amber)' };
  if (category === 'Local Shop') return { bg: 'var(--pastel-mint)', ink: 'var(--accent-warm)' };
  if (category === 'Song') return { bg: 'var(--pastel-lavender)', ink: 'var(--ink-lavender)' };
  if (category === 'Place') return { bg: 'var(--pastel-sky)', ink: 'var(--ink-sky)' };
  return { bg: 'var(--pastel-peach)', ink: 'var(--ink-peach)' };
}

function CategoryIcon({ category }: { category: PickCategory }) {
  if (category === 'Food & Stall') return <Utensils size={16} />;
  if (category === 'Local Shop') return <Store size={16} />;
  if (category === 'Song') return <Music size={16} />;
  if (category === 'Place') return <MapPin size={16} />;
  return <Lightbulb size={16} />;
}

export function App() {
  const [tab, setTab] = useState<TabKey>('feed');
  const [scope, setScope] = useState<'global' | 'city' | 'circle'>('global');
  const [selectedCity, setSelectedCity] = useState('Manila');
  const [selectedCategory, setSelectedCategory] = useState<'All' | PickCategory>('All');
  const [data, setData] = useState<FeedPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [pioneers, setPioneers] = useState<JustOneUser[]>([]);
  const [payments, setPayments] = useState<JustOnePayment[]>([]);
  const [countdown, setCountdown] = useState(getUtcCountdown);
  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [justVouchedId, setJustVouchedId] = useState<string | null>(null);
  const [copiedPickId, setCopiedPickId] = useState<string | null>(null);
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [showPiOnly, setShowPiOnly] = useState(false);
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('justone_saved_v1');
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [session, setSession] = useState<AuthSession | null>(() => {
    try {
      const raw = localStorage.getItem('justone_session_v1');
      return raw ? (JSON.parse(raw) as AuthSession) : null;
    } catch {
      return null;
    }
  });

  const [piEnv, setPiEnv] = useState<PiEnvironmentStatus>({
    sdkScriptLoaded: false,
    initialized: false,
    inPiBrowser: false,
    sandboxFlag: true,
    adNetworkSupported: false,
  });
  const [serverHealth, setServerHealth] = useState({
    piApiConfigured: false,
    validationKeyConfigured: false,
  });

  const [showAuth, setShowAuth] = useState(false);
  const [showPostPick, setShowPostPick] = useState(false);
  const [replyPrompt, setReplyPrompt] = useState<CommunityPrompt | null>(null);
  const [showPostPrompt, setShowPostPrompt] = useState(false);
  const circleRef = useMemo(() => getCircleRefFromUrl(), []);
  const todayWeekday = useMemo(() => new Date().getUTCDay(), []);

  useEffect(() => {
    const id = setInterval(() => setCountdown(getUtcCountdown()), 30_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  function toggleSaved(pickId: string) {
    setSavedIds((prev) => {
      const next = prev.includes(pickId) ? prev.filter((id) => id !== pickId) : [...prev, pickId];
      try {
        localStorage.setItem('justone_saved_v1', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }

  async function refreshAll(
    activeSession = session,
    nextScope = scope,
    nextCity = selectedCity,
    nextCat = selectedCategory
  ) {
    try {
      const [feedRes, lbRes, healthRes] = await Promise.all([
        api.getFeed(
          { scope: nextScope, city: nextScope === 'city' ? nextCity : undefined, category: nextCat },
          activeSession?.sessionToken
        ),
        api.getLeaderboard(),
        api.getHealth(),
      ]);
      setData(feedRes);
      setPioneers(lbRes.pioneers);
      setServerHealth({
        piApiConfigured: healthRes.piApiConfigured,
        validationKeyConfigured: healthRes.validationKeyConfigured,
      });
      if (activeSession) {
        try {
          const ledger = await api.getMyLedger(activeSession.sessionToken);
          setPayments(ledger.payments);
          if (ledger.user) {
            setSession((prev) => (prev ? { ...prev, user: ledger.user! } : prev));
          }
        } catch {
          setSession(null);
          setPayments([]);
          try {
            localStorage.removeItem('justone_session_v1');
          } catch {
            // ignore
          }
        }
      }
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Unable to load JustOne feed');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void initPiSdk().then(setPiEnv);
  }, []);

  useEffect(() => {
    void refreshAll(session, scope, selectedCity, selectedCategory);
  }, [scope, selectedCity, selectedCategory]);

  function handleAuthenticated(next: AuthSession) {
    setSession(next);
    if (next.user.city && next.user.city !== 'Global') setSelectedCity(next.user.city);
    try {
      localStorage.setItem('justone_session_v1', JSON.stringify(next));
    } catch {
      // ignore
    }
    setToast(`Signed in as @${next.user.username}.`);
    void refreshAll(next, scope, next.user.city || selectedCity, selectedCategory);
  }

  function handleSignOut() {
    setSession(null);
    setPayments([]);
    try {
      localStorage.removeItem('justone_session_v1');
    } catch {
      // ignore
    }
    setToast('Signed out. Browsing in PiNet open mode.');
    void refreshAll(null, 'global', selectedCity, selectedCategory);
  }

  async function handleVouch(pickId: string) {
    if (!session) return setShowAuth(true);
    setBusy('Recording vouch...');
    try {
      const res = await api.vouchPick(pickId, session.sessionToken);
      setSession((prev) => (prev ? { ...prev, user: res.user } : prev));
      setJustVouchedId(pickId);
      setTimeout(() => setJustVouchedId(null), 500);
      setToast('Vouched! Real human trust updated.');
      await refreshAll(session, scope, selectedCity, selectedCategory);
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Unable to vouch');
    } finally {
      setBusy(null);
    }
  }

  async function handleFeaturePick(pick: JustOnePickItem) {
    if (!session) return setShowAuth(true);
    setBusy('Featuring your pick for 24h (0.5 π)...');
    try {
      const res = await executeU2aPayment({
        session,
        kind: 'feature_pick',
        amount: 0.5,
        memo: `JustOne Feature 24h: ${pick.title.slice(0, 36)}`,
        targetId: pick.id,
        onStepChange: setBusy,
      });
      if (res.user) setSession((prev) => (prev ? { ...prev, user: res.user! } : prev));
      setToast('Your pick is now Featured at the top of the feed for 24h.');
      await refreshAll(session, scope, selectedCity, selectedCategory);
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Feature payment cancelled');
    } finally {
      setBusy(null);
    }
  }

  async function handleStreakRepair() {
    if (!session) return setShowAuth(true);
    setBusy('Repairing streak (0.2 π)...');
    try {
      const res = await executeU2aPayment({
        session,
        kind: 'streak_repair',
        amount: 0.2,
        memo: 'JustOne Streak Repair',
        onStepChange: setBusy,
      });
      if (res.user) setSession((prev) => (prev ? { ...prev, user: res.user! } : prev));
      setToast(`Streak repaired to ${res.user?.streak_days ?? 2}d.`);
      await refreshAll(session, scope, selectedCity, selectedCategory);
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Streak repair cancelled');
    } finally {
      setBusy(null);
    }
  }

  async function handleEarnShield() {
    if (!session) return setShowAuth(true);
    setBusy('Verifying Pi Rewarded Ad...');
    try {
      const res = await runRewardedAdForShield(session);
      setSession((prev) => (prev ? { ...prev, user: res.user } : prev));
      setToast(`Streak Shield banked (${res.user.streak_shields} total).`);
      await refreshAll(session, scope, selectedCity, selectedCategory);
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Rewarded ad failed');
    } finally {
      setBusy(null);
    }
  }

  const inviteUrl =
    typeof window !== 'undefined' && session
      ? `${window.location.origin}/?circle=${encodeURIComponent(session.user.username)}`
      : typeof window !== 'undefined'
      ? window.location.origin
      : '/';

  async function copySharePick(pick: JustOnePickItem) {
    const text = [
      `JustOne | Verified Human Pick (${pick.city}, ${pick.country})`,
      `${pick.title}`,
      `"${pick.note}" — @${pick.author_username} (${pick.vouch_count} human vouches)`,
      `See more honest local picks: ${inviteUrl}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // ignore
    }
    setCopiedPickId(pick.id);
    setTimeout(() => setCopiedPickId((curr) => (curr === pick.id ? null : curr)), 1800);
    setToast('Family-ready pick copied for WhatsApp or Pi Chat.');
  }

  return (
    <div className="chime-shell">
      <header className="chime-header">
        <div className="chime-header-inner">
          <a className="brand-row" href="/" aria-label="JustOne home">
            <img src="/logo.svg" alt="" />
            <div>
              <div className="brand-title">JustOne</div>
              <div className="brand-sub">1 verified human pick a day</div>
            </div>
          </a>

          <nav className="desktop-tabs" aria-label="Primary navigation">
            <button type="button" className="tab-btn" aria-current={tab === 'feed' ? 'page' : undefined} onClick={() => setTab('feed')}>
              <Compass size={15} /> Discover
            </button>
            <button type="button" className="tab-btn" aria-current={tab === 'prompts' ? 'page' : undefined} onClick={() => setTab('prompts')}>
              <MessageSquarePlus size={15} /> Prompts
            </button>
            <button type="button" className="tab-btn" aria-current={tab === 'circle' ? 'page' : undefined} onClick={() => setTab('circle')}>
              <Users size={15} /> Circle
            </button>
            <button type="button" className="tab-btn" aria-current={tab === 'me' ? 'page' : undefined} onClick={() => setTab('me')}>
              <ShieldCheck size={15} /> Streak
            </button>
          </nav>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="countdown-pill">{countdown}</span>
            {session ? (
              <>
                <span className="badge badge-warm tabular">
                  <Flame size={13} /> {session.user.streak_days}d
                </span>
                <button type="button" className="btn btn-sm" onClick={handleSignOut} aria-label="Sign out">
                  <LogOut size={14} />
                </button>
              </>
            ) : (
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowAuth(true)}>
                Sign in with Pi
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="chime-main">
        {!session && circleRef && (
          <div className="card" style={{ padding: '12px 16px', marginBottom: 14, background: 'var(--pastel-mint)', borderColor: 'transparent' }}>
            <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--accent-warm)' }}>
              @{circleRef} invited you to their JustOne Circle
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)' }}>
              Honest local recommendations from verified humans — zero algorithms, zero bot reviews.
            </div>
          </div>
        )}

        {tab === 'feed' && (
          <div className="desktop-split">
            {/* LEFT STICKY RAIL ON DESKTOP / TOP STACK ON MOBILE */}
            <aside className="desktop-rail">
              <section className="gold-hero">
                <div className="gold-hero-top">
                  <span className="gold-status-pill">
                    {!data?.postedToday && <span className="live-dot" aria-hidden="true" />}
                    {data?.postedToday ? 'Today’s Pick Shared' : '1-Pick Slot Open'}
                  </span>
                  <span className="gold-reset-chip">{countdown}</span>
                </div>
                <div className="gold-hero-inner">
                  <h1 className="display-title" style={{ margin: '0 0 4px', fontSize: '1.28rem' }}>
                    {session ? `Hey @${session.user.username}, share your one pick` : 'One verified human pick a day'}
                  </h1>
                  <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>
                    One local stall, honest Pi shop, song, or tip worth a real human’s time today.
                  </p>

                  <div className="gold-hero-grid">
                    <div>
                      <div style={{ fontSize: '0.68rem', color: 'var(--ink-muted)' }}>Anti-bot rule</div>
                      <div style={{ fontSize: '0.8rem', fontWeight: 700 }}>1 KYC = 1/day</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.68rem', color: 'var(--ink-muted)' }}>Saved picks</div>
                      <div style={{ fontSize: '0.8rem', fontWeight: 700 }}>{savedIds.length} bookmarked</div>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ width: '100%' }}
                    disabled={Boolean(data?.postedToday)}
                    onClick={() => {
                      if (!session) return setShowAuth(true);
                      setReplyPrompt(null);
                      setShowPostPick(true);
                    }}
                  >
                    <Plus size={16} /> {data?.postedToday ? 'Shared today — resets 00:00 UTC' : 'Share my 1 pick today'}
                  </button>
                </div>
              </section>

              <section className="bento-trio" aria-label="Daily pulse">
                <div className="bento-mini">
                  <span className="icon-bubble" style={{ background: 'var(--pastel-sky)', color: 'var(--ink-sky)' }}>
                    <Compass size={17} />
                  </span>
                  <div className="bento-mini-val">{data?.stats.total_picks ?? 6}</div>
                  <div className="bento-mini-lbl">Picks</div>
                </div>
                <div className="bento-mini">
                  <span className="icon-bubble" style={{ background: 'var(--pastel-amber)', color: 'var(--ink-amber)' }}>
                    <Flame size={17} />
                  </span>
                  <div className="bento-mini-val">{session ? `${session.user.streak_days}d` : '0d'}</div>
                  <div className="bento-mini-lbl">Streak</div>
                </div>
                <div className="bento-mini">
                  <span className="icon-bubble" style={{ background: 'var(--pastel-mint)', color: 'var(--accent-warm)' }}>
                    <CheckCircle2 size={17} />
                  </span>
                  <div className="bento-mini-val">{session ? session.user.vouches_received : data?.cities.length ?? 6}</div>
                  <div className="bento-mini-lbl">{session ? 'Vouches' : 'Cities'}</div>
                </div>
              </section>

              {/* Desktop-Only 7-Day UTC Streak Widget in Left Rail */}
              <section className="card desktop-only" style={{ padding: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 700, fontSize: '0.88rem' }}>Weekly UTC Ritual</span>
                  <span className="badge badge-warm tabular">{session ? `${session.user.streak_days}d` : 'Day 1'}</span>
                </div>
                <div className="week-strip">
                  {WEEKDAYS.map((day, idx) => {
                    const isToday = idx === todayWeekday;
                    return (
                      <div key={day} className={`day-pill ${isToday ? 'day-pill-active' : ''}`}>
                        <span>{day}</span>
                        <span className="day-dot">{isToday ? <Check size={11} /> : idx + 1}</span>
                      </div>
                    );
                  })}
                </div>
              </section>
            </aside>

            {/* RIGHT MAIN PINTEREST DISCOVERY CANVAS */}
            <div className="desktop-canvas">
              <div className="filter-bar-card">
                <div className="pill-strip" role="group" aria-label="Filter by city or circle">
                  <button
                    type="button"
                    className="filter-pill"
                    aria-pressed={!showSavedOnly && scope === 'global'}
                    onClick={() => {
                      setShowSavedOnly(false);
                      setScope('global');
                    }}
                  >
                    All Cities
                  </button>
                  <button
                    type="button"
                    className="filter-pill"
                    aria-pressed={!showSavedOnly && scope === 'circle'}
                    onClick={() => {
                      if (!session) return setShowAuth(true);
                      setShowSavedOnly(false);
                      setScope('circle');
                    }}
                  >
                    My Circle
                  </button>
                  <button
                    type="button"
                    className="filter-pill"
                    aria-pressed={showSavedOnly}
                    onClick={() => setShowSavedOnly((v) => !v)}
                  >
                    Saved ({savedIds.length})
                  </button>
                  {(data?.cities ?? ['Manila', 'Lagos', 'Ho Chi Minh City', 'Pune', 'Lima', 'Seoul']).map((c) => (
                    <button
                      key={c}
                      type="button"
                      className="filter-pill"
                      aria-pressed={scope === 'city' && selectedCity === c}
                      onClick={() => {
                        setSelectedCity(c);
                        setScope('city');
                      }}
                    >
                      {c}
                    </button>
                  ))}
                </div>

                <div className="pill-strip" role="group" aria-label="Filter by category">
                  <button
                    type="button"
                    className="filter-pill"
                    aria-pressed={showPiOnly}
                    onClick={() => setShowPiOnly((prev) => !prev)}
                  >
                    Accepts Pi
                  </button>
                  {CATEGORIES.map((c) => (
                    <button
                      key={c}
                      type="button"
                      className="filter-pill"
                      aria-pressed={selectedCategory === c}
                      onClick={() => setSelectedCategory(c)}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              {loading && !data && (
                <section className="card">
                  <div className="skeleton-block" style={{ width: '40%', marginBottom: 12 }} />
                  <div className="skeleton-block" style={{ width: '88%', height: 22, marginBottom: 10 }} />
                  <div className="skeleton-block" style={{ width: '100%', height: 48 }} />
                </section>
              )}

              {(() => {
                const visiblePicks = (data?.picks || []).filter((p) => {
                  if (showSavedOnly && !savedIds.includes(p.id)) return false;
                  if (showPiOnly && !p.accepts_pi) return false;
                  return true;
                });
                if (!loading && visiblePicks.length === 0) {
                  return (
                    <section className="card" style={{ textAlign: 'center', padding: 32 }}>
                      <div className="display-title" style={{ fontSize: '1.1rem', marginBottom: 6 }}>
                        No picks match this filter yet
                      </div>
                      <p style={{ margin: '0 0 14px', fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
                        Be the first verified Pioneer to share an honest pick here, or reset your active filters.
                      </p>
                      <div style={{ display: 'flex', justifyContent: 'center', gap: 8, flexWrap: 'wrap' }}>
                        {(showSavedOnly || showPiOnly || selectedCategory !== 'All' || selectedCity) && (
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => {
                              setShowSavedOnly(false);
                              setShowPiOnly(false);
                              setSelectedCategory('All');
                              setSelectedCity('');
                              setScope('global');
                            }}
                          >
                            Reset filters
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => (session ? setShowPostPick(true) : setShowAuth(true))}
                        >
                          <Plus size={14} /> Share my 1 pick today
                        </button>
                      </div>
                    </section>
                  );
                }
                return null;
              })()}

              <div className="pinterest-grid">
                {(data?.picks || [])
                  .filter((p) => {
                    if (showSavedOnly && !savedIds.includes(p.id)) return false;
                    if (showPiOnly && !p.accepts_pi) return false;
                    return true;
                  })
                  .map((pick, idx) => {
                  const band = getCategoryBand(pick.category);
                  const isSaved = savedIds.includes(pick.id);
                  const isCopied = copiedPickId === pick.id;
                  const isSparking = justVouchedId === pick.id;
                  return (
                    <article
                      key={pick.id}
                      className="card pick-card"
                      style={{ animationDelay: `${Math.min(idx * 40, 240)}ms` }}
                      onMouseMove={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
                        e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
                      }}
                    >
                      <div className="pick-pastel-band" style={{ background: band.bg }}>
                        <div className="pick-author-row">
                          <span
                            className="icon-bubble"
                            style={{ width: 34, height: 34, borderRadius: 12, background: 'var(--bg-surface)', color: band.ink }}
                          >
                            <CategoryIcon category={pick.category} />
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 700, fontSize: '0.86rem', lineHeight: 1.15 }}>
                              @{pick.author_username}
                            </div>
                            <div className="pick-author-meta">
                              {pick.city}, {pick.country}
                            </div>
                          </div>
                        </div>
                        <span className="kyc-pill" title="1 KYC-Verified Human = 1 Pick Per UTC Day">
                          <ShieldCheck size={12} /> 1 KYC
                        </span>
                      </div>

                      <div className="pick-body">
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <span className="badge">{pick.category}</span>
                          {pick.is_featured && (
                            <span className="badge badge-warm">
                              <Sparkles size={11} /> Featured 24h
                            </span>
                          )}
                          {pick.accepts_pi && (
                            <span className="badge badge-pi">
                              <Store size={11} /> Accepts Pi
                            </span>
                          )}
                          {pick.origin !== 'pi_live' && (
                            <span className="origin-chip">{pick.origin === 'sample' ? 'SAMPLE' : 'SANDBOX'}</span>
                          )}
                        </div>

                        <h2 className="display-title" style={{ margin: 0, fontSize: '1.12rem' }}>
                          {pick.title}
                        </h2>

                        <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>
                          “{pick.note}”
                        </p>

                        {pick.photo_data && (
                          <img
                            src={pick.photo_data}
                            alt={pick.title}
                            style={{
                              width: '100%',
                              maxHeight: 240,
                              objectFit: 'cover',
                              borderRadius: 14,
                            }}
                          />
                        )}

                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', paddingTop: 2 }}>
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                            <span className="spark-anchor">
                              <button
                                type="button"
                                className={`btn btn-sm tabular ${pick.vouched_by_me ? 'btn-primary' : ''} ${isSparking ? 'pop-active' : ''}`}
                                disabled={pick.vouched_by_me || pick.author_uid === session?.user.uid || Boolean(busy)}
                                onClick={() => handleVouch(pick.id)}
                              >
                                <CheckCircle2 size={14} /> {pick.vouched_by_me ? 'Tried' : 'I Tried This'} ({pick.vouch_count})
                              </button>
                              {isSparking &&
                                [0, 60, 120, 180, 240, 300].map((ang, sIdx) => (
                                  <span
                                    key={ang}
                                    className="spark-dot"
                                    style={{
                                      ['--ang' as string]: `${ang}deg`,
                                      background: sIdx % 2 === 0 ? 'var(--gold-frame)' : 'var(--accent-warm)',
                                    }}
                                  />
                                ))}
                            </span>
                            <button
                              type="button"
                              className={`icon-action-btn ${isCopied ? 'icon-action-btn-copied' : ''}`}
                              aria-label={isCopied ? 'Copied to clipboard' : 'Share to family'}
                              title={isCopied ? 'Copied!' : 'Share to WhatsApp or Pi Chat'}
                              onClick={() => copySharePick(pick)}
                            >
                              {isCopied ? <Check size={15} /> : <Share2 size={15} />}
                            </button>
                            <button
                              type="button"
                              className="icon-action-btn"
                              aria-label={isSaved ? 'Remove bookmark' : 'Save pick'}
                              aria-pressed={isSaved}
                              title={isSaved ? 'Saved' : 'Save pick'}
                              onClick={() => toggleSaved(pick.id)}
                            >
                              <Bookmark size={15} fill={isSaved ? 'currentColor' : 'none'} />
                            </button>
                          </div>

                          {session && pick.author_uid === session.user.uid && !pick.is_featured && (
                            <button
                              type="button"
                              className="btn btn-warm btn-sm"
                              disabled={Boolean(busy)}
                              onClick={() => handleFeaturePick(pick)}
                            >
                              <Sparkles size={13} /> Feature (0.5 π)
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {tab === 'prompts' && (
          <div className="single-col-wrap">
            <section className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                <div>
                  <h2 className="display-title" style={{ margin: '0 0 4px', fontSize: '1.25rem' }}>
                    Ask Verified Humans
                  </h2>
                  <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--ink-secondary)' }}>
                    Need a real neighborhood recommendation without fake reviews? Post a prompt or answer one with your
                    daily pick.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => (session ? setShowPostPrompt(true) : setShowAuth(true))}
                >
                  <Plus size={14} /> Ask humans (0.2 π)
                </button>
              </div>
            </section>

            <section className="card">
              {data?.prompts.map((pr) => (
                <div key={pr.id} className="member-row" style={{ alignItems: 'flex-start' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>
                      @{pr.author_username} · {pr.city} · {pr.category}
                    </div>
                    <div style={{ fontWeight: 600, marginTop: 3 }}>{pr.question}</div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm"
                    disabled={Boolean(data?.postedToday)}
                    title={data?.postedToday ? 'Today’s 1 pick already used — resets at 00:00 UTC' : 'Answer with today’s 1 pick'}
                    onClick={() => {
                      if (!session) return setShowAuth(true);
                      setReplyPrompt(pr);
                      setShowPostPick(true);
                    }}
                  >
                    <Check size={13} /> Answer
                  </button>
                </div>
              ))}
            </section>
          </div>
        )}

        {tab === 'circle' && (
          <div className="single-col-wrap">
            <section className="card">
              <h2 className="display-title" style={{ margin: '0 0 6px', fontSize: '1.25rem' }}>
                Your Pi Security Circle
              </h2>
              <p style={{ margin: '0 0 14px', fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
                Forward honest neighborhood picks to family and friends. When they share their first pick, your Circle
                feed comes alive.
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={async () => {
                  if (!session) return setShowAuth(true);
                  try {
                    await navigator.clipboard.writeText(inviteUrl);
                  } catch {
                    // ignore
                  }
                  setToast('Circle invite link copied.');
                }}
              >
                <Share2 size={15} /> {session ? 'Copy Circle invite link' : 'Sign in to get invite link'}
              </button>
            </section>

            <section className="card">
              <div className="section-label">Trusted Circle curators</div>
              {!session ? (
                <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--ink-muted)' }}>
                  Sign in with Pi to see your connected Circle members.
                </p>
              ) : (data?.circle.length ?? 0) > 0 ? (
                data!.circle.map((m) => (
                  <div key={m.uid} className="member-row">
                    <div>
                      <strong>@{m.username}</strong>{' '}
                      <span style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                        · {m.city}, {m.country} · {m.streak_days}d streak
                      </span>
                    </div>
                    <span className="badge badge-pi tabular">{m.vouches_received} vouches</span>
                  </div>
                ))
              ) : (
                <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--ink-muted)' }}>
                  No Circle members connected yet. Copy your invite link above!
                </p>
              )}
            </section>
          </div>
        )}

        {tab === 'me' && (
          <div className="single-col-wrap">
            <section className="card" style={{ textAlign: 'center' }}>
              <span
                className="icon-bubble"
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 20,
                  background: 'var(--pastel-amber)',
                  color: 'var(--ink-amber)',
                  margin: '0 auto 10px',
                }}
              >
                <Flame size={28} />
              </span>
              <h2 className="display-title" style={{ margin: '0 0 2px', fontSize: '1.45rem' }}>
                {session ? `${session.user.streak_days} Days Streak` : 'Start Your Daily Streak'}
              </h2>
              <p style={{ margin: '0 0 12px', fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                {session ? `@${session.user.username} · Keep sharing 1 honest pick a day` : 'Sign in with Pi to track your UTC streak'}
              </p>

              <div className="week-strip">
                {WEEKDAYS.map((day, idx) => {
                  const isToday = idx === todayWeekday;
                  return (
                    <div key={day} className={`day-pill ${isToday ? 'day-pill-active' : ''}`}>
                      <span>{day}</span>
                      <span className="day-dot">{isToday ? <Check size={11} /> : idx + 1}</span>
                    </div>
                  );
                })}
              </div>

              {session ? (
                <>
                  <div className="metric-strip" style={{ margin: '16px 0 14px' }}>
                    <div className="metric-cell">
                      <div className="metric-num">{session.user.streak_days}d</div>
                      <div className="metric-cap">UTC streak</div>
                    </div>
                    <div className="metric-cell">
                      <div className="metric-num">{session.user.picks_count}</div>
                      <div className="metric-cap">picks</div>
                    </div>
                    <div className="metric-cell">
                      <div className="metric-num">{session.user.vouches_received}</div>
                      <div className="metric-cap">vouches</div>
                    </div>
                    <div className="metric-cell">
                      <div className="metric-num">{session.user.streak_shields}</div>
                      <div className="metric-cap">shields</div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 8 }}>
                    <button type="button" className="btn btn-warm btn-sm" disabled={Boolean(busy)} onClick={handleEarnShield}>
                      <Tv size={14} /> Free Streak Shield (Pi Ad)
                    </button>
                    <button type="button" className="btn btn-sm" disabled={Boolean(busy)} onClick={handleStreakRepair}>
                      <Wrench size={14} /> Repair streak (0.2 π)
                    </button>
                  </div>
                </>
              ) : (
                <button type="button" className="btn btn-primary" style={{ marginTop: 14 }} onClick={() => setShowAuth(true)}>
                  Sign in with Pi
                </button>
              )}
            </section>

            {session && payments.length > 0 && (
              <section className="card">
                <div className="section-label">Your Pi U2A payment receipts</div>
                {payments.map((p) => (
                  <div key={p.payment_id} className="member-row">
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.84rem' }}>{p.memo}</div>
                      <div className="tabular" style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                        {p.payment_id} · {p.mode === 'pi_live' ? 'LIVE PI' : 'SANDBOX'}
                      </div>
                    </div>
                    <span className="badge badge-pi tabular">{p.amount_pi.toFixed(1)} π</span>
                  </div>
                ))}
              </section>
            )}

            <section className="card">
              <div className="section-label">Most-vouched human curators</div>
              {pioneers.slice(0, 8).map((u, i) => (
                <div key={u.uid} className="member-row">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className="tabular" style={{ color: 'var(--ink-muted)', width: 22 }}>
                      #{i + 1}
                    </span>
                    <Award size={14} color={i < 3 ? 'var(--ink-amber)' : 'var(--ink-muted)'} />
                    <strong>@{u.username}</strong>
                    <span style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>{u.city}</span>
                    {u.origin !== 'pi_live' && (
                      <span className="origin-chip">{u.origin === 'sample' ? 'SAMPLE' : 'SANDBOX'}</span>
                    )}
                  </div>
                  <span className="badge badge-pi tabular">{u.vouches_received} vouches</span>
                </div>
              ))}
            </section>

            <section className="card">
              <h3 className="display-title" style={{ margin: '0 0 8px', fontSize: '1.1rem' }}>
                Safety Shield, Privacy Policy &amp; Pi SDK Diagnostics
              </h3>
              <p style={{ margin: '0 0 10px', fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
                JustOne uses Pi Authentication only (app-scoped UID, username, and optional in-app notifications). We
                never request GPS location, microphone, mandatory camera access, emails, phone numbers, passphrases, or
                third-party cookies. All submissions pass a server-side Passphrase &amp; Phishing Safety Shield.
              </p>
              <p style={{ margin: '0 0 12px', fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                JustOne is an independent application that works on the Pi Network. PI and PI NETWORK are trademarks of
                PI Community Company.
              </p>
              <div className="split-grid">
                <div className="split-tile">
                  Pi SDK v2: <strong>{piEnv.sdkScriptLoaded ? 'Loaded' : 'Fallback'}</strong>
                </div>
                <div className="split-tile">
                  Runtime: <strong>{piEnv.inPiBrowser ? 'Pi Browser' : 'PiNet Web'}</strong>
                </div>
                <div className="split-tile">
                  API Key: <strong>{serverHealth.piApiConfigured ? 'Live v2' : 'Sandbox'}</strong>
                </div>
                <div className="split-tile">
                  Domain route: <strong className="tabular">/validation-key.txt</strong>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-sm"
                style={{ marginTop: 12 }}
                onClick={async () => {
                  await api.resetDemo();
                  await refreshAll(session, scope, selectedCity, selectedCategory);
                  setToast('Demo data restored.');
                }}
              >
                <RotateCcw size={13} /> Reset demo data
              </button>
            </section>
          </div>
        )}
      </main>

      <nav className="bottom-tabs" aria-label="Mobile bottom navigation">
        <button type="button" className="bottom-tab" aria-current={tab === 'feed' ? 'page' : undefined} onClick={() => setTab('feed')}>
          <Compass size={18} />
          <span>Picks</span>
        </button>
        <button type="button" className="bottom-tab" aria-current={tab === 'prompts' ? 'page' : undefined} onClick={() => setTab('prompts')}>
          <MessageSquarePlus size={18} />
          <span>Prompts</span>
        </button>
        <button type="button" className="bottom-tab" aria-current={tab === 'circle' ? 'page' : undefined} onClick={() => setTab('circle')}>
          <Users size={18} />
          <span>Circle</span>
        </button>
        <button type="button" className="bottom-tab" aria-current={tab === 'me' ? 'page' : undefined} onClick={() => setTab('me')}>
          <Shield size={18} />
          <span>Streak</span>
        </button>
      </nav>

      {showAuth && (
        <AuthModal piEnv={piEnv} onClose={() => setShowAuth(false)} onAuthenticated={handleAuthenticated} />
      )}

      {showPostPick && session && (
        <PostPickModal
          session={session}
          replyToPrompt={replyPrompt}
          onClose={() => {
            setShowPostPick(false);
            setReplyPrompt(null);
          }}
          onCreated={(_pick, updatedUser) => {
            setSession((prev) => (prev ? { ...prev, user: updatedUser } : prev));
            setToast('Your One Thing is live! Come back tomorrow at 00:00 UTC.');
            void refreshAll(session, scope, selectedCity, selectedCategory);
          }}
        />
      )}

      {showPostPrompt && session && (
        <PostPromptModal
          session={session}
          onClose={() => setShowPostPrompt(false)}
          onCreated={(_pr, updatedUser) => {
            if (updatedUser) setSession((prev) => (prev ? { ...prev, user: updatedUser } : prev));
            setToast('Prompt published to verified Pioneers!');
            void refreshAll(session, scope, selectedCity, selectedCategory);
          }}
        />
      )}

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}
