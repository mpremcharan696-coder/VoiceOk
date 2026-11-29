import { Sparkles } from 'lucide-react';

export default function IntentPanel({ intent }) {
  return (
    <section className="side-card">
      <h3 style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <Sparkles size={16} color="var(--accent-primary)" />
        Detected Intent
      </h3>
      {!intent ? (
        <p className="muted" style={{ margin: 0, fontSize: '0.86rem' }}>Waiting for speech or message...</p>
      ) : (
        <dl className="intent-dl">
          <dt>Intent</dt>
          <dd style={{ textTransform: 'capitalize' }}>{intent.intent}</dd>
          <dt>Contact</dt>
          <dd>{intent.contact || '—'}</dd>
          <dt>Amount</dt>
          <dd>{intent.amount != null ? `₹${intent.amount}` : '—'}</dd>
          <dt>Confidence</dt>
          <dd>
            <span style={{
              background: (intent.confidence || 0) > 0.7 ? 'var(--confirm-bg)' : 'var(--warn-bg)',
              color: (intent.confidence || 0) > 0.7 ? 'var(--confirm-text)' : 'var(--warn-text)',
              padding: '2px 6px',
              borderRadius: 4,
              fontSize: '0.8rem',
            }}>
              {Math.round((intent.confidence || 0) * 100)}%
            </span>
          </dd>
        </dl>
      )}
    </section>
  );
}
