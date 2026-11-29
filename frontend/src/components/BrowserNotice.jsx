import { useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';

export default function BrowserNotice() {
  const [dismissed, setDismissed] = useState(false);
  const isChrome = typeof navigator !== 'undefined' && /Chrome/.test(navigator.userAgent) && !/Edg|OPR/.test(navigator.userAgent);

  if (isChrome || dismissed) return null;

  return (
    <div className="banner banner-warn" role="alert" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
      <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <AlertTriangle size={18} color="var(--warn-text)" style={{ flexShrink: 0 }} />
        Behtar anubhav ke liye Chrome use karein (Web Speech API Chrome mein best chalta hai).
      </span>
      <button
        type="button"
        className="toolbar-icon-btn"
        style={{ width: 24, height: 24 }}
        onClick={() => setDismissed(true)}
        title="Dismiss"
      >
        <X size={14} />
      </button>
    </div>
  );
}
