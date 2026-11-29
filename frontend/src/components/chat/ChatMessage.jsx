import { useState } from 'react';
import { Copy, Check, ExternalLink, MessageSquare, Share2, Image as ImageIcon, Download, Sparkles } from 'lucide-react';
import ReasoningDrawer from './ReasoningDrawer';
import UpiLink from '../UpiLink';
import ShoppingCard from './ShoppingCard';
import GroceryCard from './GroceryCard';
import MovieCard from './MovieCard';
import TaskCopilot from '../TaskCopilot';

export default function ChatMessage({ message, wakeWord = 'voiceOK' }) {
  const [copied, setCopied] = useState(false);
  const [photoCopied, setPhotoCopied] = useState(false);
  const [sharingDirect, setSharingDirect] = useState(false);
  const isUser = message.role === 'user';
  const authorName = isUser
    ? 'You'
    : (wakeWord && wakeWord.toLowerCase() !== 'dost'
        ? (wakeWord.toLowerCase() === 'voiceok' ? 'voiceOK' : wakeWord)
        : 'voiceOK');

  const handleCopy = () => {
    if (!message.text) return;
    navigator.clipboard.writeText(message.text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const getPhotoBlob = async () => {
    const src = message.image || message.mediaUrl;
    if (!src) return null;
    const res = await fetch(src);
    return await res.blob();
  };

  // Direct Photo Sharing via Web Share API (sends pure photo, no link!)
  const handleSendPhotoDirect = async () => {
    setSharingDirect(true);
    try {
      const blob = await getPhotoBlob();
      if (!blob) throw new Error('No image');
      const file = new File([blob], 'voiceok-photo.jpg', { type: blob.type || 'image/jpeg' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'VoiceOK Photo',
        });
        setSharingDirect(false);
        return;
      }
    } catch (err) {
      console.warn('Direct share unavailable or cancelled, falling back to copy:', err);
    }
    // Fallback: Copy raw photo to clipboard & open WhatsApp
    await handleCopyPhotoToClipboard();
    setSharingDirect(false);
  };

  // 1-Click Copy Photo to Clipboard (user pastes raw photo into WhatsApp with Ctrl+V)
  const handleCopyPhotoToClipboard = async () => {
    try {
      const blob = await getPhotoBlob();
      if (!blob) return;

      let pngBlob = blob;
      if (blob.type !== 'image/png') {
        const img = new Image();
        const canvas = document.createElement('canvas');
        await new Promise((res, rej) => {
          img.onload = res;
          img.onerror = rej;
          img.src = URL.createObjectURL(blob);
        });
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        pngBlob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      }

      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': pngBlob })
      ]);
      setPhotoCopied(true);
      setTimeout(() => setPhotoCopied(false), 4000);

      // Open WhatsApp web or wa.me for the contact
      const waUrl = message.whatsappMediaUrl || 'https://web.whatsapp.com';
      window.open(waUrl, '_blank');
    } catch (err) {
      console.warn('Clipboard write failed:', err);
      if (message.whatsappMediaUrl) {
        window.open(message.whatsappMediaUrl, '_blank');
      }
    }
  };

  const handleDownloadPhoto = async () => {
    try {
      const src = message.image || message.mediaUrl;
      if (!src) return;
      const a = document.createElement('a');
      a.href = src;
      a.download = `voiceok-${Date.now()}.jpg`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch {}
  };

  return (
    <div className={`chat-bubble ${isUser ? 'user' : 'assistant'}`}>
      <div className="chat-bubble-author" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span>{authorName}</span>
        {!isUser && (
          <button
            type="button"
            className="toolbar-icon-btn"
            style={{ width: 22, height: 22, padding: 2 }}
            onClick={handleCopy}
            title={copied ? 'Copied!' : 'Copy response'}
            aria-label="Copy response"
          >
            {copied ? <Check size={12} color="var(--confirm)" /> : <Copy size={12} />}
          </button>
        )}
      </div>

      {/* Optional Reasoning Drawer if present in extra metadata */}
      {!isUser && message.reasoning && (
        <ReasoningDrawer reasoning={message.reasoning} />
      )}

      {/* Message Text */}
      <div style={{ whiteSpace: 'pre-wrap' }}>
        {message.text}
      </div>

      {/* Image attachment */}
      {message.image && (
        <img src={message.image} alt="Uploaded attachment" className="chat-photo" />
      )}

      {/* UPI interactive card */}
      {message.upi && (
        <UpiLink contact={message.upi.contact} amount={message.upi.amount} />
      )}

      {/* Shopping price comparison card */}
      {message.shopping && (
        <ShoppingCard data={message.shopping} />
      )}

      {/* Swiggy Instamart grocery card */}
      {message.grocery && (
        <GroceryCard data={message.grocery} />
      )}

      {/* Movie showtimes ticket card */}
      {message.movie && (
        <MovieCard data={message.movie} />
      )}

      {/* Step-by-Step Task Copilot & Background Guide */}
      {message.copilot && (
        <TaskCopilot
          taskType={message.copilot.taskType}
          targetUrl={message.copilot.targetUrl}
          targetLabel={message.copilot.targetLabel}
          wakeWord={wakeWord}
          onComplete={message.copilot.onComplete}
        />
      )}

      {/* Direct Photo & WhatsApp Media Sharing Card */}
      {(message.whatsappMediaUrl || message.mediaUrl) && (
        <div style={{
          marginTop: 14,
          padding: '14px',
          background: 'var(--surface-overlay, #ffffff)',
          border: '1.5px solid #25D366',
          borderRadius: 'var(--radius-lg, 12px)',
          boxShadow: 'var(--shadow-sm)',
        }}>
          {/* Explicit Guidance Banner */}
          <div style={{
            fontSize: '0.82rem',
            fontWeight: 600,
            color: '#065f46',
            background: '#ecfdf5',
            border: '1px solid #a7f3d0',
            padding: '7px 12px',
            borderRadius: 'var(--radius-sm, 6px)',
            marginBottom: 12,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}>
            <span style={{ fontSize: '1rem' }}>👉</span>
            <span>Click on this — you will go to <strong>WhatsApp</strong>, then I will guide you!</span>
          </div>

          {photoCopied && (
            <div style={{
              fontSize: '0.82rem',
              fontWeight: 700,
              color: '#15803d',
              background: '#dcfce7',
              border: '1px solid #86efac',
              padding: '8px 12px',
              borderRadius: 'var(--radius-sm, 6px)',
              marginBottom: 12,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}>
              <Check size={16} />
              <span>Photo copied to clipboard! Just press <strong>Ctrl+V</strong> in WhatsApp to send the image directly.</span>
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {/* Primary Option: Send Photo Directly (Web Share API) */}
            <button
              type="button"
              onClick={handleSendPhotoDirect}
              disabled={sharingDirect}
              className="btn-primary"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                fontSize: '0.88rem',
                backgroundColor: '#25D366',
                color: '#ffffff',
                border: 'none',
                padding: '9px 16px',
                borderRadius: 'var(--radius-md, 8px)',
                cursor: 'pointer',
                fontWeight: 700,
              }}
            >
              <Share2 size={16} />
              <span>Send Photo Directly (WhatsApp / Device)</span>
            </button>

            {/* Secondary Option: Copy Photo for Ctrl+V */}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={handleCopyPhotoToClipboard}
                style={{
                  flex: 1,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  padding: '7px 12px',
                  borderRadius: 'var(--radius-md, 8px)',
                  background: 'var(--bg-surface, #fbf9f4)',
                  border: '1px solid var(--border-subtle, #dcd3c1)',
                  color: 'var(--text-primary, #1b1914)',
                  cursor: 'pointer',
                }}
                title="Copies actual photo image to clipboard so you can paste directly into WhatsApp"
              >
                <ImageIcon size={14} />
                <span>Copy Photo (Ctrl+V)</span>
              </button>

              {message.whatsappMediaUrl && (
                <a
                  href={message.whatsappMediaUrl}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    flex: 1,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    padding: '7px 12px',
                    borderRadius: 'var(--radius-md, 8px)',
                    background: 'var(--bg-surface, #fbf9f4)',
                    border: '1px solid var(--border-subtle, #dcd3c1)',
                    color: 'var(--text-primary, #1b1914)',
                    textDecoration: 'none',
                  }}
                  title="Share Cloudinary photo preview link"
                >
                  <ExternalLink size={14} />
                  <span>Cloudinary Link</span>
                </a>
              )}

              <button
                type="button"
                onClick={handleDownloadPhoto}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '7px 10px',
                  borderRadius: 'var(--radius-md, 8px)',
                  background: 'var(--bg-surface, #fbf9f4)',
                  border: '1px solid var(--border-subtle, #dcd3c1)',
                  color: 'var(--text-primary, #1b1914)',
                  cursor: 'pointer',
                }}
                title="Download photo to your device"
              >
                <Download size={14} />
              </button>
            </div>
          </div>

          <div style={{ marginTop: 8, fontSize: '0.74rem', color: 'var(--text-muted, #8a8273)' }}>
            💡 <strong>Photo Only:</strong> "Send Photo Directly" or "Copy Photo" attaches the actual image file without sending a text link.
          </div>
        </div>
      )}

      {/* Generic Action Link with Step-by-Step Guidance Banner */}
      {message.link && !message.copilot && (
        <div style={{
          marginTop: 12,
          padding: '12px 14px',
          background: 'var(--surface-overlay, #ffffff)',
          border: '1.5px solid var(--accent-primary, #f5b800)',
          borderRadius: 'var(--radius-lg, 12px)',
          boxShadow: 'var(--shadow-sm)',
        }}>
          <div style={{
            fontSize: '0.82rem',
            fontWeight: 600,
            color: '#854d0e',
            background: '#fef9c3',
            border: '1px solid #fef08a',
            padding: '6px 10px',
            borderRadius: 'var(--radius-sm, 6px)',
            marginBottom: 8,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}>
            <span>👉</span>
            <span>Click on this — you will go to <strong>{message.link.destination || message.link.label}</strong>, then I will guide you!</span>
          </div>
          <a
            href={message.link.url}
            target="_blank"
            rel="noreferrer"
            className="btn-primary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.9rem', width: '100%', justifyContent: 'center' }}
          >
            <span>{message.link.label}</span>
            <ExternalLink size={14} />
          </a>
        </div>
      )}
    </div>
  );
}
