import { useState } from 'react';
import { Lock, X } from 'lucide-react';
import type { AuthSession, CommunityPrompt, JustOneUser, PickCategory } from '../types';
import { executeU2aPayment } from '../services/piSdk';

const CATEGORIES: PickCategory[] = ['Food & Stall', 'Local Shop', 'Song', 'Place', 'Useful Tip'];

interface PostPromptModalProps {
  session: AuthSession;
  onClose: () => void;
  onCreated: (prompt: CommunityPrompt, user: JustOneUser | null) => void;
}

export function PostPromptModal({ session, onClose, onCreated }: PostPromptModalProps) {
  const [question, setQuestion] = useState('');
  const [city, setCity] = useState(session.user.city || 'Global');
  const [category, setCategory] = useState<PickCategory>('Food & Stall');
  const [step, setStep] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (question.trim().length < 10) {
      setError('Write a clear recommendation request (at least 10 characters).');
      return;
    }
    setError(null);
    setStep('Starting Pi payment...');
    try {
      const res = await executeU2aPayment({
        session,
        kind: 'post_prompt',
        amount: 0.2,
        memo: 'JustOne Community Prompt Request',
        promptDraft: { question: question.trim(), city: city.trim() || 'Global', category },
        onStepChange: setStep,
      });
      if (!res.prompt) throw new Error('Payment completed, but prompt was not returned.');
      onCreated(res.prompt, res.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to post prompt');
      setStep(null);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="prompt-modal-title">
      <div className="modal-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h2 id="prompt-modal-title" className="display-title" style={{ margin: 0, fontSize: '1.3rem' }}>
            Ask verified humans (0.2 π)
          </h2>
          <button type="button" className="btn btn-sm" onClick={onClose} aria-label="Close">
            <X size={15} />
          </button>
        </div>

        <form className="form-grid" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="pr-q" className="field-label">
              What do you need an honest human recommendation for?
            </label>
            <textarea
              id="pr-q"
              className="text-area"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g. Best quiet coffee shop with power outlets in Cebu?"
              maxLength={180}
              required
            />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <div>
              <label htmlFor="pr-city" className="field-label">
                City or Global
              </label>
              <input id="pr-city" className="text-input" value={city} onChange={(e) => setCity(e.target.value)} />
            </div>
            <div>
              <label htmlFor="pr-cat" className="field-label">
                Category
              </label>
              <select
                id="pr-cat"
                className="text-input"
                value={category}
                onChange={(e) => setCategory(e.target.value as PickCategory)}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="split-tile">
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
              <Lock size={14} color="var(--accent-primary)" />
              <span>Pi User-to-App payment (0.2 π)</span>
            </div>
            <div style={{ color: 'var(--ink-muted)', marginTop: 2 }}>
              Publishes your prompt so verified Pioneers can answer with their single daily pick.
            </div>
          </div>

          {step && <div style={{ fontSize: '0.8rem', color: 'var(--accent-primary)', fontWeight: 600 }}>{step}</div>}
          {error && <div role="alert" style={{ fontSize: '0.8rem', color: 'var(--accent-warm)' }}>{error}</div>}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="btn" onClick={onClose} disabled={Boolean(step)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={Boolean(step)}>
              {step ? 'Processing Pi...' : 'Pay 0.2 π & post prompt'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
