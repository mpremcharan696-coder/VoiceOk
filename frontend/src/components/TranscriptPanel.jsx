import { History } from 'lucide-react';

export default function TranscriptPanel({ items }) {
  return (
    <section className="side-card">
      <h3 style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <History size={16} color="var(--accent-primary)" />
        Recent Transcripts
      </h3>
      {items.length === 0 ? (
        <p className="muted" style={{ margin: 0, fontSize: '0.86rem' }}>Abhi kuch nahi bola gaya.</p>
      ) : (
        <ul className="transcript-list">
          {items.map((item, idx) => (
            <li key={idx} style={{ wordBreak: 'break-word' }}>{item}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
