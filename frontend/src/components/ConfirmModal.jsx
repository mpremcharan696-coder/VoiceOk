import { useEffect } from 'react';
import { AlertCircle, Check, X } from 'lucide-react';

export default function ConfirmModal({ contactName, amount, warning, onConfirm, onCancel }) {
  useEffect(() => {
    const timer = setTimeout(() => onCancel(), 10000);
    return () => clearTimeout(timer);
  }, [onCancel]);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card">
        <h2 style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <AlertCircle size={22} color="var(--accent-primary)" /> Confirm Payment
        </h2>
        <p className="confirm-text" style={{ margin: '14px 0', fontSize: '1.15rem' }}>
          <strong>{contactName}</strong> ko <strong>₹{amount}</strong> bhejna hai.
        </p>
        {warning && <p className="banner banner-warn">{warning}</p>}
        <p className="modal-sub">Boliye "Haan" ya "Nahi" (10s mein auto-cancel)</p>
        <div className="modal-actions" style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
          <button type="button" className="btn-confirm" style={{ flex: 1 }} onClick={onConfirm}>
            <Check size={16} /> Haan, Bhejo
          </button>
          <button type="button" className="btn-cancel" style={{ flex: 1 }} onClick={onCancel}>
            <X size={16} /> Nahi / Ruko
          </button>
        </div>
      </div>
    </div>
  );
}
