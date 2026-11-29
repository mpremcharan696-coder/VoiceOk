import { Mic, Square, Loader2 } from 'lucide-react';

export default function MicButton({ state = 'idle', disabled = false, onClick, subtitle }) {
  const isListening = state === 'listening';
  const isProcessing = state === 'processing';

  return (
    <div className="mic-wrap" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <button
        type="button"
        className={`mic-btn mic-${state} ${isListening ? 'active-listening-ring' : ''}`}
        disabled={isProcessing || disabled}
        onClick={onClick}
        aria-label={isListening ? 'Stop listening' : 'Start speaking'}
        title={isListening ? 'Tap to finish speaking' : 'Tap Big Voice Button to Speak'}
        style={{
          width: 130,
          height: 130,
          borderRadius: '50%',
          border: isListening ? '4px solid #ef4444' : '4px solid var(--accent-primary, #f5b800)',
          background: isListening
            ? 'radial-gradient(circle, #ef4444 0%, #b91c1c 100%)'
            : isProcessing
            ? 'var(--surface-overlay)'
            : 'radial-gradient(circle, #f5b800 0%, #d97706 100%)',
          color: isListening ? '#ffffff' : '#1b1914',
          boxShadow: isListening
            ? '0 0 0 14px rgba(239, 68, 68, 0.25), 0 10px 28px rgba(239, 68, 68, 0.45)'
            : '0 0 0 10px rgba(245, 184, 0, 0.2), 0 10px 25px rgba(217, 119, 6, 0.35)',
          cursor: isProcessing ? 'wait' : 'pointer',
          transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <span className="mic-icon" aria-hidden="true" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {isProcessing ? (
            <Loader2 size={54} className="animate-spin" color="var(--accent-primary)" />
          ) : isListening ? (
            <Square size={46} fill="currentColor" color="#ffffff" />
          ) : (
            <Mic size={54} strokeWidth={2.4} color="#1b1914" />
          )}
        </span>
      </button>

      <div style={{ marginTop: 16, textAlign: 'center' }}>
        <p style={{
          fontSize: '1.08rem',
          fontWeight: 800,
          margin: 0,
          color: isListening ? '#dc2626' : 'var(--text-primary)',
          letterSpacing: '-0.01em',
        }}>
          {isProcessing
            ? 'Samajh raha hoon (Processing)...'
            : isListening
            ? '🔴 Sun raha hoon... Boliye! (Tap to stop)'
            : '🎙️ Tap Voice Button to Speak'}
        </p>
        <p style={{
          fontSize: '0.84rem',
          color: 'var(--text-muted)',
          margin: '5px 0 0 0',
          fontWeight: 600,
        }}>
          {subtitle || (isListening ? 'Speak freely — no keyword needed' : 'Bina kisi keyword ke kuch bhi bolein')}
        </p>
      </div>
    </div>
  );
}

