import { useMemo, useState, useEffect } from 'react';
import { ArrowUpRight, ShieldCheck, QrCode } from 'lucide-react';
import QRCode from 'qrcode';
import {
  extractBaseHandle,
  buildVpa,
  generateUpiUris,
  UPI_APP_CONFIGS,
} from '../lib/upiHelpers';

export default function UpiLink({ contact, amount }) {
  const baseHandle = useMemo(() => extractBaseHandle(contact), [contact]);
  const [showQr, setShowQr] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');

  // 1. Google Pay: uses @okaxis
  const gpayConfig = UPI_APP_CONFIGS.find((a) => a.id === 'gpay');
  const gpayVpa = useMemo(() => buildVpa(baseHandle, '@okaxis'), [baseHandle]);
  const gpayUris = useMemo(() => {
    return generateUpiUris({
      vpa: gpayVpa,
      name: contact?.name,
      amount,
      appConfig: gpayConfig,
    });
  }, [gpayVpa, contact?.name, amount, gpayConfig]);

  // 2. PhonePe: uses @ybl
  const phonepeConfig = UPI_APP_CONFIGS.find((a) => a.id === 'phonepe');
  const phonepeVpa = useMemo(() => buildVpa(baseHandle, '@ybl'), [baseHandle]);
  const phonepeUris = useMemo(() => {
    return generateUpiUris({
      vpa: phonepeVpa,
      name: contact?.name,
      amount,
      appConfig: phonepeConfig,
    });
  }, [phonepeVpa, contact?.name, amount, phonepeConfig]);

  // 3. Paytm: uses @paytm
  const paytmConfig = UPI_APP_CONFIGS.find((a) => a.id === 'paytm');
  const paytmVpa = useMemo(() => buildVpa(baseHandle, '@paytm'), [baseHandle]);
  const paytmUris = useMemo(() => {
    return generateUpiUris({
      vpa: paytmVpa,
      name: contact?.name,
      amount,
      appConfig: paytmConfig,
    });
  }, [paytmVpa, contact?.name, amount, paytmConfig]);

  // 4. BHIM / Standard UPI: uses @upi
  const bhimConfig = UPI_APP_CONFIGS.find((a) => a.id === 'bhim');
  const bhimVpa = useMemo(() => buildVpa(baseHandle, '@upi'), [baseHandle]);
  const bhimUris = useMemo(() => {
    return generateUpiUris({
      vpa: bhimVpa,
      name: contact?.name,
      amount,
      appConfig: bhimConfig,
    });
  }, [bhimVpa, contact?.name, amount, bhimConfig]);

  // Universal link & QR code
  const universalUri = useMemo(() => {
    return `upi://pay?pa=${encodeURIComponent(gpayVpa)}&pn=${encodeURIComponent(contact?.name || 'Payee')}&am=${encodeURIComponent(amount)}&cu=INR`;
  }, [gpayVpa, contact?.name, amount]);

  // Generate QR Code if requested
  useEffect(() => {
    if (showQr) {
      QRCode.toDataURL(universalUri, { width: 200, margin: 1 })
        .then((url) => setQrDataUrl(url))
        .catch((err) => console.warn('QR error:', err));
    }
  }, [showQr, universalUri]);

  return (
    <div className="upi-card" style={{
      background: 'var(--surface-overlay, #ffffff)',
      border: '1.5px solid var(--border-subtle, #dcd3c1)',
      borderRadius: 'var(--radius-lg, 16px)',
      padding: '16px 18px',
      boxShadow: 'var(--shadow-md, 0 4px 14px rgba(0,0,0,0.06))',
      maxWidth: 480,
      margin: '10px 0',
    }}>
      {/* Payee Info & Amount Header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 10,
        paddingBottom: 12,
        borderBottom: '1px solid var(--border-subtle, #f0eae1)',
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-primary, #1b1914)' }}>
              {contact?.name || 'Contact'}
            </span>
            <span style={{
              fontSize: '0.7rem',
              fontWeight: 700,
              padding: '2px 7px',
              borderRadius: 'var(--radius-full, 9999px)',
              background: 'var(--confirm-bg, #dcfce7)',
              color: 'var(--confirm, #15803d)',
            }}>
              Verified Payee
            </span>
          </div>
          <span style={{
            fontSize: '0.8rem',
            fontFamily: 'monospace',
            color: 'var(--text-muted, #71695c)',
            display: 'block',
            marginTop: 2,
          }}>
            {contact?.phone ? `+91 ${contact.phone}` : gpayVpa}
          </span>
        </div>

        <div style={{ textAlign: 'right' }}>
          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted, #71695c)', display: 'block', fontWeight: 600 }}>
            AMOUNT TO PAY
          </span>
          <span style={{ fontSize: '1.4rem', fontWeight: 900, color: 'var(--confirm, #15803d)', letterSpacing: '-0.02em' }}>
            ₹{amount}
          </span>
        </div>
      </div>

      {/* Side-by-side Square Box Buttons (Only Icons, No Text) */}
      <div style={{ marginTop: 14 }}>
        <span style={{
          fontSize: '0.72rem',
          fontWeight: 700,
          color: 'var(--text-muted, #71695c)',
          textTransform: 'uppercase',
          letterSpacing: '0.04em',
          display: 'block',
          marginBottom: 10,
          textAlign: 'center',
        }}>
          Select UPI App to Pay ₹{amount}
        </span>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 10,
        }}>
          {/* 1. Google Pay (Square Box) */}
          <a
            href={gpayUris.primaryUri}
            title={`Pay ₹${amount} with Google Pay (${gpayVpa})`}
            aria-label="Google Pay"
            className="upi-square-btn upi-square-gpay"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              height: 72,
              borderRadius: 'var(--radius-md, 14px)',
              background: '#ffffff',
              border: '2px solid #dadce0',
              boxShadow: 'var(--shadow-sm, 0 2px 8px rgba(0,0,0,0.06))',
              transition: 'transform 0.15s ease, box-shadow 0.15s ease',
              cursor: 'pointer',
              textDecoration: 'none',
            }}
          >
            <svg width="34" height="34" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.65v3.03h3.88c2.27-2.09 3.66-5.17 3.66-9.12z" />
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.03c-1.07.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.24v3.13C3.26 21.36 7.33 24 12 24z" />
              <path fill="#FBBC05" d="M5.28 14.29c-.25-.72-.38-1.49-.38-2.29s.13-1.57.38-2.29V6.57H1.24C.45 8.14 0 9.99 0 12s.45 3.86 1.24 5.43l4.04-3.14z" />
              <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.24 6.57l4.04 3.14c.95-2.83 3.6-4.96 6.72-4.96z" />
            </svg>
          </a>

          {/* 2. PhonePe (Square Box) */}
          <a
            href={phonepeUris.primaryUri}
            title={`Pay ₹${amount} with PhonePe (${phonepeVpa})`}
            aria-label="PhonePe"
            className="upi-square-btn upi-square-phonepe"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              height: 72,
              borderRadius: 'var(--radius-md, 14px)',
              background: '#5f259f',
              border: '2px solid #5f259f',
              boxShadow: '0 2px 8px rgba(95,37,159,0.22)',
              transition: 'transform 0.15s ease, box-shadow 0.15s ease',
              cursor: 'pointer',
              textDecoration: 'none',
            }}
          >
            <div style={{
              width: 42,
              height: 42,
              borderRadius: '50%',
              background: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <span style={{
                fontSize: '1.65rem',
                fontWeight: 900,
                color: '#5f259f',
                lineHeight: 1,
                fontFamily: 'system-ui, -apple-system, sans-serif',
              }}>
                पे
              </span>
            </div>
          </a>

          {/* 3. Paytm (Square Box) */}
          <a
            href={paytmUris.primaryUri}
            title={`Pay ₹${amount} with Paytm (${paytmVpa})`}
            aria-label="Paytm"
            className="upi-square-btn upi-square-paytm"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              height: 72,
              borderRadius: 'var(--radius-md, 14px)',
              background: '#002970',
              border: '2px solid #002970',
              boxShadow: '0 2px 8px rgba(0,41,112,0.22)',
              transition: 'transform 0.15s ease, box-shadow 0.15s ease',
              cursor: 'pointer',
              textDecoration: 'none',
            }}
          >
            <span style={{
              fontSize: '1.28rem',
              fontWeight: 900,
              color: '#00baf2',
              letterSpacing: '-0.02em',
              fontFamily: 'system-ui, -apple-system, sans-serif',
            }}>
              Paytm
            </span>
          </a>

          {/* 4. BHIM / Any UPI App (Square Box for @upi) */}
          <a
            href={bhimUris.primaryUri}
            title={`Pay ₹${amount} with BHIM / Any UPI App (${bhimVpa})`}
            aria-label="BHIM / Any UPI App"
            className="upi-square-btn upi-square-bhim"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              height: 72,
              borderRadius: 'var(--radius-md, 14px)',
              background: '#00843d',
              border: '2px solid #00843d',
              boxShadow: '0 2px 8px rgba(0,132,61,0.22)',
              transition: 'transform 0.15s ease, box-shadow 0.15s ease',
              cursor: 'pointer',
              textDecoration: 'none',
              gap: 2,
            }}
          >
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 900,
              fontSize: '1.2rem',
              color: '#ffffff',
              letterSpacing: '0.04em',
              fontFamily: 'system-ui, -apple-system, sans-serif',
            }}>
              UPI
            </div>
            <span style={{
              fontSize: '0.62rem',
              fontWeight: 700,
              color: '#e6f7ec',
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
            }}>
              @upi
            </span>
          </a>
        </div>
      </div>

      {/* Auxiliary Link & QR Code */}
      <div style={{
        marginTop: 12,
        paddingTop: 10,
        borderTop: '1px solid var(--border-subtle, #f0eae1)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 8,
      }}>
        <a
          href={universalUri}
          style={{
            fontSize: '0.76rem',
            fontWeight: 700,
            color: 'var(--text-muted, #71695c)',
            textDecoration: 'none',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
          }}
        >
          <span>Other UPI Apps</span>
          <ArrowUpRight size={13} />
        </a>

        <button
          type="button"
          onClick={() => setShowQr(!showQr)}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            fontSize: '0.76rem',
            fontWeight: 700,
            color: 'var(--accent-text, #b45309)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            padding: 0,
          }}
        >
          <QrCode size={13} />
          <span>{showQr ? 'Hide QR' : 'Show QR Code'}</span>
        </button>
      </div>

      {/* QR Code expansion */}
      {showQr && qrDataUrl && (
        <div style={{
          marginTop: 10,
          padding: 12,
          background: '#ffffff',
          borderRadius: 'var(--radius-md, 12px)',
          border: '1px solid var(--border-subtle, #dcd3c1)',
          textAlign: 'center',
        }}>
          <img src={qrDataUrl} alt="UPI QR Code" style={{ width: 160, height: 160, margin: '0 auto', display: 'block' }} />
          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted, #71695c)', marginTop: 4, display: 'block' }}>
            Scan to pay ₹{amount}
          </span>
        </div>
      )}

      {/* Safety Note */}
      <p className="privacy-note" style={{
        margin: '10px 0 0 0',
        display: 'flex',
        alignItems: 'center',
        gap: 5,
        fontSize: '0.74rem',
        color: 'var(--text-muted, #71695c)',
        lineHeight: 1.35,
      }}>
        <ShieldCheck size={13} color="var(--confirm, #15803d)" style={{ flexShrink: 0 }} />
        <span>VoiceOK kabhi PIN nahi maangta. PIN aap khud UPI app mein daalte hain.</span>
      </p>
    </div>
  );
}
