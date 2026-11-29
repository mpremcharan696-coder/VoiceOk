import { useEffect, useState } from 'react';
import { Paperclip, Camera, Mic, Square, X, Radio, Loader2, Send } from 'lucide-react';

export default function ChatComposer({
  onSubmit,
  onStop,
  processing,
  attachedImage,
  onRemoveImage,
  onAttachClick,
  onCameraClick,
  listening,
  onMicClick,
  micSupported,
  transcript = '',
}) {
  const [inputText, setInputText] = useState('');

  const handleTextSubmit = (e) => {
    e?.preventDefault();
    if (!inputText.trim() && !attachedImage) return;
    onSubmit(inputText.trim());
    setInputText('');
  };

  return (
    <div className="chat-composer-container" style={{ padding: '8px 16px 14px 16px', background: 'var(--bg-canvas)' }}>
      {/* Removable attachment preview chip */}
      {attachedImage && (
        <div className="composer-chips-row" style={{ display: 'flex', justifyContent: 'center', marginBottom: 8 }}>
          <div className="composer-preview-chip" style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '4px 10px',
            background: 'var(--surface-overlay)',
            borderRadius: 'var(--radius-md, 8px)',
            border: '1px solid var(--border-subtle)',
            boxShadow: 'var(--shadow-xs)',
          }}>
            <img src={attachedImage} alt="Attachment preview" className="composer-chip-thumb" style={{ width: 28, height: 28, objectFit: 'cover', borderRadius: 4 }} />
            <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>Photo attached</span>
            <button
              type="button"
              className="composer-chip-remove"
              onClick={onRemoveImage}
              title="Remove photo"
              aria-label="Remove photo"
              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2, display: 'flex' }}
            >
              <X size={15} color="var(--text-muted)" />
            </button>
          </div>
        </div>
      )}

      {/* Live speech feedback pill while listening */}
      {listening && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
          padding: '8px 16px',
          background: 'var(--accent-subtle, #fef9c3)',
          borderRadius: 'var(--radius-full, 9999px)',
          border: '1.5px solid var(--accent-border, #fde047)',
          maxWidth: 540,
          margin: '0 auto 10px auto',
          boxShadow: 'var(--shadow-sm)',
        }}>
          <Radio size={16} color="#ef4444" className="animate-pulse" />
          <span style={{ fontSize: '0.88rem', fontWeight: 700, color: '#854d0e', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {transcript ? `"${transcript}"` : 'Listening... Speak now (Tap red button to finish)'}
          </span>
        </div>
      )}

      {/* Primary Row: Left (Camera) - Center (Big Voice Button) - Right (Attachments) */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        maxWidth: 540,
        margin: '0 auto 10px auto',
      }}>
        {/* Left: Camera Option */}
        <button
          id="tour-camera"
          type="button"
          onClick={onCameraClick}
          title="Take photo with camera"
          aria-label="Camera"
          style={{
            width: 52,
            height: 52,
            borderRadius: 'var(--radius-md, 12px)',
            border: '1.5px solid var(--border-subtle, #dcd3c1)',
            background: 'var(--surface-overlay, #ffffff)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 2,
            cursor: 'pointer',
            color: 'var(--text-primary, #1b1914)',
            boxShadow: 'var(--shadow-xs)',
            transition: 'all 0.15s ease',
            flexShrink: 0,
          }}
        >
          <Camera size={20} />
          <span style={{ fontSize: '0.64rem', fontWeight: 700, color: 'var(--text-muted)' }}>Camera</span>
        </button>

        {/* Middle: Prominent Square Voice Button */}
        <button
          id="tour-mic"
          type="button"
          className={`square-voice-composer-btn ${listening ? 'listening' : ''}`}
          onClick={onMicClick}
          disabled={processing}
          title={listening ? 'Listening... Tap to stop & send' : 'Tap Voice Button to Speak'}
          aria-label={listening ? 'Stop listening' : 'Start speaking'}
          style={{
            flex: 1,
            height: 52,
            borderRadius: 'var(--radius-md, 12px)',
            border: listening ? '2.5px solid #ef4444' : '2px solid var(--accent-primary, #f5b800)',
            background: listening
              ? 'radial-gradient(circle, #ef4444 0%, #b91c1c 100%)'
              : processing
              ? 'var(--surface-overlay)'
              : 'var(--accent-primary, #f5b800)',
            color: listening ? '#ffffff' : 'var(--accent-foreground, #1b1914)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
            boxShadow: listening
              ? '0 0 0 5px rgba(239, 68, 68, 0.22), 0 4px 12px rgba(239, 68, 68, 0.35)'
              : '0 3px 10px rgba(245, 184, 0, 0.3)',
            cursor: processing ? 'wait' : 'pointer',
            fontWeight: 800,
            fontSize: '0.94rem',
            transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          {processing ? (
            <>
              <Loader2 size={20} className="animate-spin" />
              <span>Samajh raha hoon...</span>
            </>
          ) : listening ? (
            <>
              <Square size={18} fill="currentColor" />
              <span>Sun raha hoon... Tap to Finish</span>
            </>
          ) : (
            <>
              <Mic size={20} strokeWidth={2.4} />
              <span>Tap to Speak (Boliye)</span>
            </>
          )}
        </button>

        {/* Right: Attachments Option */}
        <button
          id="tour-attach"
          type="button"
          onClick={onAttachClick}
          title="Attach photo or media file"
          aria-label="Attachments"
          style={{
            width: 52,
            height: 52,
            borderRadius: 'var(--radius-md, 12px)',
            border: '1.5px solid var(--border-subtle, #dcd3c1)',
            background: 'var(--surface-overlay, #ffffff)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 2,
            cursor: 'pointer',
            color: 'var(--text-primary, #1b1914)',
            boxShadow: 'var(--shadow-xs)',
            transition: 'all 0.15s ease',
            flexShrink: 0,
          }}
        >
          <Paperclip size={20} />
          <span style={{ fontSize: '0.64rem', fontWeight: 700, color: 'var(--text-muted)' }}>Attach</span>
        </button>
      </div>

      {/* Secondary Row: Text Input Bar for Seamless Typing */}
      <form
        onSubmit={handleTextSubmit}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          maxWidth: 540,
          margin: '0 auto',
          background: 'var(--surface-overlay, #ffffff)',
          border: '1.5px solid var(--border-subtle, #dcd3c1)',
          borderRadius: 'var(--radius-full, 9999px)',
          padding: '4px 6px 4px 16px',
          boxShadow: 'var(--shadow-xs)',
        }}
      >
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Or type here (e.g. Swiggy se doodh mangwa do)..."
          disabled={processing}
          style={{
            flex: 1,
            border: 'none',
            outline: 'none',
            background: 'transparent',
            fontSize: '0.88rem',
            color: 'var(--text-primary, #1b1914)',
          }}
        />
        <button
          type="submit"
          disabled={processing || (!inputText.trim() && !attachedImage)}
          title="Send message"
          aria-label="Send"
          style={{
            width: 38,
            height: 38,
            borderRadius: '50%',
            background: inputText.trim() || attachedImage ? 'var(--accent-primary, #f5b800)' : 'var(--bg-canvas, #f4efe6)',
            color: inputText.trim() || attachedImage ? 'var(--accent-foreground, #1b1914)' : 'var(--text-muted)',
            border: 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: inputText.trim() || attachedImage ? 'pointer' : 'default',
            transition: 'all 0.15s ease',
            flexShrink: 0,
          }}
        >
          <Send size={16} />
        </button>
      </form>
    </div>
  );
}

