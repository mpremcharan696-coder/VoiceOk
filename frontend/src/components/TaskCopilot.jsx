import { useState, useEffect } from 'react';
import { ExternalLink, CheckCircle2, Circle, ArrowRight, Volume2, Sparkles, X, Minimize2, Radio } from 'lucide-react';

export const TASK_GUIDES = {
  grocery: {
    title: 'Swiggy Instamart Order Guide',
    provider: 'Swiggy Instamart',
    steps: [
      { id: 1, title: 'Open Cart & Check Items', desc: 'Verify all items and quantities in your Swiggy Instamart cart.' },
      { id: 2, title: 'Confirm Delivery Address', desc: 'Select your Home or Work delivery location.' },
      { id: 3, title: 'Apply Coupons & Pay', desc: 'Select UPI or Card and complete payment. Delivery arrives in 10-15 mins!' },
    ],
    voiceIntro: 'Maine Swiggy Instamart cart khol diya hai. Pehle apne items check karein, phir delivery address confirm karein.',
  },
  shopping: {
    title: 'Deal Checkout Guide',
    provider: 'E-Commerce Deal',
    steps: [
      { id: 1, title: 'Verify Best Deal Price', desc: 'Check that the discounted deal price and seller rating match.' },
      { id: 2, title: 'Select Delivery Address', desc: 'Choose your preferred shipping address and delivery date.' },
      { id: 3, title: 'Place Order', desc: 'Click Buy Now and finish payment with UPI or COD.' },
    ],
    voiceIntro: 'Deal page khol diya hai. Price aur seller rating verify karke Buy Now par tap karein.',
  },
  movie: {
    title: 'Cinema Booking Guide',
    provider: 'BookMyShow & Cinema',
    steps: [
      { id: 1, title: 'Select Theater & Showtime', desc: 'Pick your preferred cinema hall and showtime slot.' },
      { id: 2, title: 'Choose Your Seats', desc: 'Select your seats (Recliner, Prime, or Classic).' },
      { id: 3, title: 'Confirm & Pay', desc: 'Enter mobile number for ticket SMS/WhatsApp and complete payment.' },
    ],
    voiceIntro: 'Showtimes khol diye hain. Theater aur time slot chunein, phir apni seats select karein.',
  },
  upi: {
    title: 'UPI Payment Guide',
    provider: 'UPI Payments',
    steps: [
      { id: 1, title: 'Open UPI App', desc: 'Google Pay, PhonePe, or Paytm opens automatically with payment details.' },
      { id: 2, title: 'Verify Payee & Amount', desc: 'Double check the recipient name and amount.' },
      { id: 3, title: 'Enter UPI PIN', desc: 'Enter your secret UPI PIN in your bank app to complete transfer.' },
    ],
    voiceIntro: 'UPI app khul gaya hai. Recipient name aur amount check karke apna UPI PIN enter karein.',
  },
  whatsapp: {
    title: 'WhatsApp Message & Media Guide',
    provider: 'WhatsApp',
    steps: [
      { id: 1, title: 'Open WhatsApp Chat', desc: 'Click to open the chat with your recipient.' },
      { id: 2, title: 'Attach or Paste Photo', desc: 'If photo was copied, press Ctrl+V (or tap Attach on phone).' },
      { id: 3, title: 'Send Message', desc: 'Review message/media and tap Send!' },
    ],
    voiceIntro: 'WhatsApp link taiyaar hai. Click karke kholiye, main aapko aage step-by-step guide karunga.',
  },
  youtube: {
    title: 'YouTube Playback Guide',
    provider: 'YouTube Music',
    steps: [
      { id: 1, title: 'Open Player', desc: 'Click to open YouTube / Music with your query loaded.' },
      { id: 2, title: 'Select Track', desc: 'Tap the top track or video to begin playback.' },
      { id: 3, title: 'Control Hands-Free', desc: 'Call "voiceOK" anytime to pause or play next song.' },
    ],
    voiceIntro: 'YouTube khol diya hai. Click kijiye aur top track play karein, main guide karunga.',
  },
};

export default function TaskCopilot({
  taskType = 'grocery',
  targetUrl = '',
  targetLabel = 'Open App',
  onComplete,
  onClose,
  speak,
  wakeWord = 'voiceOK',
  lang = 'hi-IN',
}) {
  const guide = TASK_GUIDES[taskType] || TASK_GUIDES.grocery;
  const [currentStep, setCurrentStep] = useState(1);
  const [pipActive, setPipActive] = useState(false);

  // Read voice intro aloud on mount
  useEffect(() => {
    if (guide.voiceIntro && speak) {
      speak(guide.voiceIntro, lang);
    }
  }, [guide, speak, lang]);

  const handleNextStep = () => {
    if (currentStep < guide.steps.length) {
      const next = currentStep + 1;
      setCurrentStep(next);
      const stepObj = guide.steps[next - 1];
      if (speak) {
        speak(`Step ${next}: ${stepObj.title}. ${stepObj.desc}`, lang);
      }
    } else {
      if (speak) {
        speak('Bohot badhiya! Aapka task successfully complete ho gaya.', lang);
      }
      onComplete?.();
    }
  };

  // Launch Chrome Document Picture-in-Picture if supported
  const openPictureInPicture = async () => {
    if ('documentPictureInPicture' in window) {
      try {
        const pipWindow = await window.documentPictureInPicture.requestWindow({
          width: 380,
          height: 480,
        });

        // Copy styles to PiP window
        document.querySelectorAll('link[rel="stylesheet"], style').forEach((node) => {
          pipWindow.document.head.appendChild(node.cloneNode(true));
        });

        const container = pipWindow.document.createElement('div');
        container.style.padding = '16px';
        container.style.fontFamily = 'Inter, sans-serif';
        container.style.background = '#fbf9f4';
        container.style.color = '#1b1914';
        container.style.minHeight = '100vh';

        container.innerHTML = `
          <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:12px;">
            <div style="font-weight:700; font-size:0.95rem; display:flex; align-items:center; gap:6px;">
              <span>🎙️ ${wakeWord} Copilot</span>
            </div>
            <span style="font-size:0.75rem; background:#ecfdf5; color:#065f46; padding:2px 8px; border-radius:12px; font-weight:600;">Live Guidance</span>
          </div>
          <div style="font-size:0.85rem; font-weight:600; color:#1b1914; margin-bottom:12px;">
            ${guide.title}
          </div>
          <div style="background:#fff; border:1px solid #dcd3c1; border-radius:12px; padding:12px; margin-bottom:14px;">
            <div style="font-weight:700; color:#15803d; font-size:0.85rem; margin-bottom:4px;">
              Step ${currentStep} of ${guide.steps.length}: ${guide.steps[currentStep - 1].title}
            </div>
            <div style="font-size:0.8rem; color:#686256;">
              ${guide.steps[currentStep - 1].desc}
            </div>
          </div>
          <div style="font-size:0.76rem; color:#8a8273; margin-bottom:16px;">
            Say <em>"${wakeWord}, next step"</em> or <em>"${wakeWord}, ho gaya"</em> anytime.
          </div>
          <button id="pip-next-btn" style="width:100%; padding:10px; background:#f5b800; border:none; border-radius:8px; font-weight:700; cursor:pointer;">
            ${currentStep < guide.steps.length ? 'Next Step →' : 'Task Complete ✓'}
          </button>
        `;

        pipWindow.document.body.appendChild(container);
        setPipActive(true);

        const btn = pipWindow.document.getElementById('pip-next-btn');
        if (btn) {
          btn.onclick = () => {
            handleNextStep();
            pipWindow.close();
          };
        }

        pipWindow.addEventListener('pagehide', () => {
          setPipActive(false);
        });
      } catch (err) {
        console.warn('PiP window failed:', err);
      }
    }
  };

  return (
    <div className="task-copilot-card" style={{
      marginTop: 14,
      background: 'var(--surface-overlay)',
      border: '2px solid var(--accent-primary)',
      borderRadius: 'var(--radius-lg)',
      padding: '18px',
      boxShadow: 'var(--shadow-md)',
      maxWidth: 520,
    }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <div style={{
            width: 32,
            height: 32,
            borderRadius: '50%',
            background: 'var(--accent-subtle)',
            border: '1px solid var(--accent-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <Sparkles size={16} color="var(--accent-primary)" />
          </div>
          <div>
            <span style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--text-primary)' }}>
              {wakeWord} Voice Copilot
            </span>
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block' }}>
              Step-by-Step Task Guidance
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {'documentPictureInPicture' in window && (
            <button
              type="button"
              onClick={openPictureInPicture}
              title="Pop out floating copilot (stays on top of Swiggy / other tabs)"
              style={{
                fontSize: '0.75rem',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '4px 9px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-primary)',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              <Minimize2 size={13} />
              <span>Float PiP</span>
            </button>
          )}
          <button
            type="button"
            className="toolbar-icon-btn"
            onClick={onClose}
            title="Dismiss guide"
          >
            <X size={15} />
          </button>
        </div>
      </div>

      {/* Target redirection button */}
      {targetUrl && (
        <div style={{ marginBottom: 16 }}>
          <div style={{
            fontSize: '0.82rem',
            fontWeight: 600,
            color: '#854d0e',
            background: '#fef9c3',
            border: '1px solid #fef08a',
            padding: '7px 12px',
            borderRadius: 'var(--radius-sm)',
            marginBottom: 10,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}>
            <span style={{ fontSize: '1rem' }}>👉</span>
            <span>Click on this — you will go to <strong>{guide.provider}</strong>, then I will guide you step by step!</span>
          </div>
          <a
            href={targetUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              padding: '10px 16px',
              fontWeight: 700,
              fontSize: '0.92rem',
              textDecoration: 'none',
              borderRadius: 'var(--radius-md)',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            <span>{targetLabel}</span>
            <ExternalLink size={16} />
          </a>
        </div>
      )}

      {/* Steps Checklist */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
        {guide.steps.map((st) => {
          const isDone = st.id < currentStep;
          const isCurrent = st.id === currentStep;
          return (
            <div
              key={st.id}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 12,
                padding: '10px 12px',
                borderRadius: 'var(--radius-md)',
                background: isCurrent ? 'var(--accent-subtle)' : isDone ? 'var(--confirm-bg)' : 'var(--bg-surface)',
                border: `1px solid ${isCurrent ? 'var(--accent-border)' : isDone ? 'var(--confirm-border)' : 'var(--border-subtle)'}`,
                transition: 'all 0.2s ease',
              }}
            >
              <div style={{ marginTop: 2, flexShrink: 0 }}>
                {isDone ? (
                  <CheckCircle2 size={18} color="var(--confirm)" />
                ) : isCurrent ? (
                  <div style={{ width: 18, height: 18, borderRadius: '50%', background: 'var(--accent-primary)', color: 'var(--accent-foreground)', fontSize: '0.72rem', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {st.id}
                  </div>
                ) : (
                  <Circle size={18} color="var(--text-muted)" />
                )}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: '0.86rem', color: isCurrent ? 'var(--accent-foreground)' : 'var(--text-primary)' }}>
                  {st.title}
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 2, lineHeight: 1.35 }}>
                  {st.desc}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Voice prompt hint & Next Step Action */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 10,
        paddingTop: 12,
        borderTop: '1px solid var(--border-subtle)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.78rem', color: 'var(--text-muted)' }}>
          <Volume2 size={14} color="var(--accent-primary)" />
          <span>Say <strong>"{wakeWord}, next step"</strong> or <strong>"{wakeWord}, ho gaya"</strong></span>
        </div>

        <button
          type="button"
          className="btn-confirm"
          onClick={handleNextStep}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            fontSize: '0.84rem',
            padding: '6px 14px',
            borderRadius: 'var(--radius-sm)',
            fontWeight: 700,
          }}
        >
          <span>{currentStep < guide.steps.length ? 'Next Step' : 'Done ✓'}</span>
          <ArrowRight size={14} />
        </button>
      </div>
    </div>
  );
}
