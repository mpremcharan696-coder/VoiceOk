import { useEffect } from 'react';
import { Users, X } from 'lucide-react';

export default function ContactPicker({ contacts, onSelect, onCancel }) {
  useEffect(() => {
    const timer = setTimeout(() => onCancel(), 10000);
    return () => clearTimeout(timer);
  }, [onCancel]);

  if (!contacts || contacts.length === 0) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card">
        <h2 style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <Users size={22} color="var(--accent-primary)" /> Kisko bhejna hai?
        </h2>
        <p className="modal-sub">Naam chunein ya bolein:</p>
        <div className="picker-list" style={{ margin: '14px 0' }}>
          {contacts.map((c) => (
            <button
              key={c.id}
              type="button"
              className="btn-primary"
              style={{ justifyContent: 'space-between', padding: '12px 16px' }}
              onClick={() => onSelect(c)}
            >
              <span>{c.name}</span>
              <span style={{ fontSize: '0.85rem', opacity: 0.85 }}>({c.upi})</span>
            </button>
          ))}
        </div>
        <button type="button" className="btn-secondary" style={{ width: '100%' }} onClick={onCancel}>
          <X size={16} /> Cancel
        </button>
      </div>
    </div>
  );
}
