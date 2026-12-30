import { useState } from 'react';
import { Lock, MapPinOff, Music, ShieldCheck, Store, Utensils, X } from 'lucide-react';
import type { AuthSession } from '../types';
import {
  authenticateSandboxPreview,
  authenticateWithPiBrowser,
  type PiEnvironmentStatus,
} from '../services/piSdk';

const QUICK_CITIES: Array<{ city: string; country: string }> = [
  { city: 'Manila', country: 'Philippines' },
  { city: 'Lagos', country: 'Nigeria' },
  { city: 'Pune', country: 'India' },
  { city: 'Seoul', country: 'South Korea' },
  { city: 'Lima', country: 'Peru' },
];

interface AuthModalProps {
  piEnv: PiEnvironmentStatus;
  onClose: () => void;
  onAuthenticated: (session: AuthSession) => void;
}

export function AuthModal({ piEnv, onClose, onAuthenticated }: AuthModalProps) {
  const [sandboxHandle, setSandboxHandle] = useState('sreejesh_pi');
  const [city, setCity] = useState('Pune');
  const [country, setCountry] = useState('India');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const allowSandboxPreview = import.meta.env.VITE_ENABLE_SANDBOX_PREVIEW !== 'false';

  async function handlePiLogin() {
    setBusy(true);
    setError(null);
    try {
      const session = await authenticateWithPiBrowser();
      onAuthenticated(session);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Open this URL inside Pi Browser for native sign-in, or use the 1-tap Sandbox Preview below.'
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleSandboxLogin(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const session = await authenticateSandboxPreview(sandboxHandle, city, country);
      onAuthenticated(session);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sandbox sign-in failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card auth-modal-card">
        <div className="auth-hero-band">
          <div className="sheet-handle" aria-hidden="true" />
          <button type="button" className="auth-close-btn" onClick={onClose} aria-label="Close sign in">
            <X size={16} />
          </button>

          <div className="auth-orbit-row" aria-hidden="true">
            <span
              className="auth-float-badge"
              style={{ ['--rot' as string]: '-8deg', color: 'var(--ink-amber)', animationDelay: '0s' }}
            >
              <Utensils size={17} />
            </span>
            <img src="/logo.svg" alt="" className="auth-logo-center" />
            <span
              className="auth-float-badge"
              style={{ ['--rot' as string]: '7deg', color: 'var(--accent-warm)', animationDelay: '0.6s' }}
            >
              <Store size={17} />
            </span>
            <span
              className="auth-float-badge"
              style={{ ['--rot' as string]: '-5deg', color: 'var(--ink-lavender)', animationDelay: '1.2s' }}
            >
              <Music size={17} />
            </span>
          </div>

          <h2 id="auth-title" className="display-title" style={{ margin: '0 0 4px', fontSize: '1.4rem' }}>
            Welcome to JustOne
          </h2>
          <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
            1 KYC-verified Pioneer = 1 honest recommendation a day.
          </p>
        </div>

        <div className="auth-body">
          <button
            type="button"
            className="btn btn-primary"
            style={{ width: '100%', minHeight: 48, fontSize: '0.92rem' }}
            disabled={busy}
            onClick={handlePiLogin}
          >
            <ShieldCheck size={17} /> {busy ? 'Connecting to Pi SDK...' : 'Continue with Pi Browser'}
          </button>

          <div className="auth-trust-row">
            <span className="badge">
              <Lock size={11} /> Zero passwords
            </span>
            <span className="badge">
              <MapPinOff size={11} /> Zero GPS tracking
            </span>
            <span className="badge badge-pi">
              {piEnv.inPiBrowser ? 'Pi Browser ready' : 'PiNet Web mode'}
            </span>
          </div>

          {allowSandboxPreview && (
            <>
              <div className="auth-divider">or preview on desktop</div>

              <form onSubmit={handleSandboxLogin} className="form-grid">
                <div>
                  <label htmlFor="sbx-user" className="field-label">
                    Pioneer handle
                  </label>
                  <input
                    id="sbx-user"
                    className="text-input"
                    value={sandboxHandle}
                    onChange={(e) => setSandboxHandle(e.target.value)}
                    placeholder="your_pi_handle"
                    required
                  />
                </div>

                <div>
                  <div className="field-label">Quick pick your city</div>
                  <div className="pill-strip">
                    {QUICK_CITIES.map((item) => (
                      <button
                        key={item.city}
                        type="button"
                        className="filter-pill"
                        aria-pressed={city === item.city}
                        onClick={() => {
                          setCity(item.city);
                          setCountry(item.country);
                        }}
                      >
                        {item.city}
                      </button>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <div>
                    <label htmlFor="sbx-city" className="field-label">
                      City
                    </label>
                    <input
                      id="sbx-city"
                      className="text-input"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                    />
                  </div>
                  <div>
                    <label htmlFor="sbx-country" className="field-label">
                      Country
                    </label>
                    <input
                      id="sbx-country"
                      className="text-input"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                    />
                  </div>
                </div>

                <button type="submit" className="btn" style={{ width: '100%' }} disabled={busy}>
                  Enter Sandbox Preview as @{sandboxHandle || 'pioneer'}
                </button>
              </form>
            </>
          )}

          {error && (
            <p role="alert" style={{ margin: 0, fontSize: '0.8rem', color: 'var(--ink-peach)', textAlign: 'center' }}>
              {error}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
