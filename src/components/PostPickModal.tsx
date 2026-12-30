import { useState } from 'react';
import { Camera, X } from 'lucide-react';
import type { AuthSession, CommunityPrompt, JustOnePickItem, JustOneUser, PickCategory } from '../types';
import { api } from '../services/api';

const CATEGORIES: PickCategory[] = ['Food & Stall', 'Local Shop', 'Song', 'Place', 'Useful Tip'];

interface PostPickModalProps {
  session: AuthSession;
  replyToPrompt?: CommunityPrompt | null;
  onClose: () => void;
  onCreated: (pick: JustOnePickItem, user: JustOneUser) => void;
}

export function PostPickModal({ session, replyToPrompt, onClose, onCreated }: PostPickModalProps) {
  const [category, setCategory] = useState<PickCategory>(replyToPrompt?.category || 'Food & Stall');
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [city, setCity] = useState(session.user.city || 'Pune');
  const [country, setCountry] = useState(session.user.country || 'India');
  const [acceptsPi, setAcceptsPi] = useState(false);
  const [photoData, setPhotoData] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_200_000) {
      setError('Keep optional photo under 1.2 MB for 3G-friendly loading.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setPhotoData(reader.result);
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await api.createPick(
        {
          title,
          note,
          category,
          city,
          country,
          acceptsPi,
          photoData,
          promptId: replyToPrompt?.id || null,
        },
        session.sessionToken
      );
      onCreated(res.pick, res.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to publish your pick');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="pick-modal-title">
      <div className="modal-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h2 id="pick-modal-title" className="display-title" style={{ margin: 0, fontSize: '1.3rem' }}>
            Share your One Thing today
          </h2>
          <button type="button" className="btn btn-sm" onClick={onClose} aria-label="Close">
            <X size={15} />
          </button>
        </div>

        {replyToPrompt && (
          <div className="split-tile" style={{ marginBottom: 12 }}>
            <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>Answering @{replyToPrompt.author_username}</div>
            <div style={{ fontWeight: 600 }}>{replyToPrompt.question}</div>
          </div>
        )}

        <form className="form-grid" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="pk-cat" className="field-label">
              Category
            </label>
            <select
              id="pk-cat"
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

          <div>
            <label htmlFor="pk-title" className="field-label">
              What are you recommending? (any language)
            </label>
            <input
              id="pk-title"
              className="text-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Aling Nena’s warm lumpia stall beside Philcoa"
              maxLength={110}
              required
            />
          </div>

          <div>
            <label htmlFor="pk-note" className="field-label">
              Why does it genuinely matter? (1 honest sentence)
            </label>
            <textarea
              id="pk-note"
              className="text-area"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="What makes it worth a real human’s time today?"
              maxLength={220}
              required
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <div>
              <label htmlFor="pk-city" className="field-label">
                City / Neighborhood
              </label>
              <input id="pk-city" className="text-input" value={city} onChange={(e) => setCity(e.target.value)} />
            </div>
            <div>
              <label htmlFor="pk-country" className="field-label">
                Country
              </label>
              <input id="pk-country" className="text-input" value={country} onChange={(e) => setCountry(e.target.value)} />
            </div>
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.84rem', cursor: 'pointer' }}>
            <input type="checkbox" checked={acceptsPi} onChange={(e) => setAcceptsPi(e.target.checked)} />
            <span>This local shop or creator accepts Pi payments</span>
          </label>

          <div>
            <label className="field-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
              <Camera size={14} /> Optional photo (zero camera permission required)
            </label>
            <input type="file" accept="image/*" onChange={handleFile} style={{ fontSize: '0.82rem' }} />
          </div>

          {error && <div role="alert" style={{ fontSize: '0.8rem', color: 'var(--accent-warm)' }}>{error}</div>}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="btn" onClick={onClose} disabled={busy}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? 'Publishing...' : 'Publish my 1 pick today'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
