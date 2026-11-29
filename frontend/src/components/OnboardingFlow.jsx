import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Camera, MapPin, Users, Check, Mic, Square, Radio, ShoppingCart, Key, Sparkles, ShieldCheck } from 'lucide-react';
import { useSpeechIn } from '../hooks/useSpeechIn';
import { useSpeechOut } from '../hooks/useSpeechOut';
import { registerPasskey, upsertUser } from '../lib/authStore';
import { mergeContacts, parseContactsText, saveMemories, saveSettings } from '../lib/memoryStore';

export const ONBOARDING_LANG_OPTIONS = [
  { id: 'hi', label: 'Hindi (हिन्दी)', lang: 'hi-IN', uiLang: 'hi' },
  { id: 'hinglish', label: 'Hinglish (Hindi-English)', lang: 'hi-IN', uiLang: 'hinglish' },
  { id: 'te', label: 'Telugu (తెలుగు)', lang: 'te-IN', uiLang: 'te' },
  { id: 'tenglish', label: 'English-Telugu (Tenglish)', lang: 'te-IN', uiLang: 'tenglish' },
  { id: 'en', label: 'English (India)', lang: 'en-IN', uiLang: 'en' },
  { id: 'ta', label: 'Tamil (தமிழ்)', lang: 'ta-IN', uiLang: 'ta' },
  { id: 'tanglish', label: 'English-Tamil (Tanglish)', lang: 'ta-IN', uiLang: 'tanglish' },
  { id: 'kn', label: 'Kannada (ಕನ್ನಡ)', lang: 'kn-IN', uiLang: 'kn' },
  { id: 'kanglish', label: 'English-Kannada (Kanglish)', lang: 'kn-IN', uiLang: 'kanglish' },
  { id: 'mr', label: 'Marathi (मराठी)', lang: 'mr-IN', uiLang: 'mr' },
];

export default function OnboardingFlow({ onComplete, onBack, initialLangId = 'en' }) {
  const { speak } = useSpeechOut();

  // Find language already selected upfront so we DON'T ask again
  const savedLangId = typeof window !== 'undefined' ? localStorage.getItem('voiceok_preferred_lang') : null;
  const effectiveLangId = savedLangId || initialLangId || 'en';
  const matchedLang = ONBOARDING_LANG_OPTIONS.find((l) => l.id === effectiveLangId) || ONBOARDING_LANG_OPTIONS[4];

  // 4 Steps: 1 = Account Details, 2 = Swiggy Connect, 3 = Import Contacts, 4 = Review Profile
  const [step, setStep] = useState(1);
  const [selectedLang, setSelectedLang] = useState(matchedLang);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [wakeWord, setWakeWord] = useState('voiceok');
  const [swiggyConnected, setSwiggyConnected] = useState(false);
  const [importedContacts, setImportedContacts] = useState([]);
  const fileRef = useRef(null);

  // Spoken prompts tailored to step
  useEffect(() => {
    if (step === 1) {
      speak('Apna naam aur details batayein, ya likhein.', selectedLang.lang);
    } else if (step === 2) {
      speak('Swiggy account connect karein ya Skip bolein.', selectedLang.lang);
    } else if (step === 3) {
      speak('Contacts import karein ya Skip bolein.', selectedLang.lang);
    } else if (step === 4) {
      speak('Profile review karein aur Finish bolein.', selectedLang.lang);
    }
  }, [step, selectedLang, speak]);

  const handleConnectSwiggy = () => {
    setSwiggyConnected(true);
    speak('Swiggy account successfully connected with Swiggy MCP.', selectedLang.lang);
    setTimeout(() => setStep(3), 1000);
  };

  const handleAddSampleContacts = () => {
    const samples = [
      { label: 'Mummy', phone: '9876500001' },
      { label: 'Papa', phone: '9876500002' },
      { label: 'Ramesh', phone: '9876500003' },
      { label: 'Priya', phone: '9876500004' },
      { label: 'Pooja', phone: '9876500005' },
    ];
    setImportedContacts((prev) => mergeContacts(prev, samples));
    speak('5 favorite contacts added.', selectedLang.lang);
  };

  const handleNativeImport = async () => {
    if ('contacts' in navigator && 'select' in navigator.contacts) {
      try {
        const picked = await navigator.contacts.select(['name', 'tel'], { multiple: true });
        const mapped = picked.map((c) => ({ label: c.name?.[0] || '', phone: c.tel?.[0] || '' })).filter((c) => c.label && c.phone);
        if (mapped.length > 0) {
          setImportedContacts((prev) => mergeContacts(prev, mapped));
          speak(`${mapped.length} contacts import ho gaye.`, selectedLang.lang);
          return;
        }
      } catch {}
    }
    fileRef.current?.click();
  };

  const finishRegistration = async () => {
    const cleanPhone = phone.replace(/\D/g, '').slice(-10) || '9876543210';
    const cleanName = name.trim() || 'User';
    const cleanEmail = email.trim().toLowerCase() || `${cleanName.toLowerCase().replace(/\s+/g, '')}@gmail.com`;
    const userId = `user_${cleanPhone}`;

    const auth = await registerPasskey(userId, cleanName);

    const user = upsertUser({
      id: userId,
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      authMethod: auth.method,
      credentialId: auth.credentialId,
      swiggyConnected,
    });

    saveSettings(
      { wakeWord: wakeWord.trim().toLowerCase() || 'voiceok', lang: selectedLang.lang, uiLang: selectedLang.uiLang },
      user.id
    );

    if (importedContacts.length > 0) {
      saveMemories(importedContacts, user.id);
    }

    speak(`Welcome ${cleanName}! Launching your voiceOK dashboard.`, selectedLang.lang);
    onComplete(user);
  };

  const handleVoiceResult = (text) => {
    if (!text) return;
    const lower = text.toLowerCase();

    // Multilingual Navigation: Back
    if (/\b(back|peeche|wapas|piche|venakki|venuka|pinnal|hindhe|hinde|maage|mage)\b/.test(lower)) {
      if (step > 1) setStep((s) => s - 1);
      else onBack?.();
      return;
    }

    if (step === 1) {
      if (/\b(next|aage|continue|done|taruvatha|munduku|aduthu|mundhe|munde|pudhe)\b/.test(lower)) {
        if (name.trim() || phone.trim() || email.trim()) setStep(2);
        return;
      }
      const digits = text.replace(/\D/g, '');
      if (digits.length >= 9) setPhone(digits.slice(-10));
      const clean = text.replace(/\d+/g, '').replace(/\b(mera|naam|name|hai|is|my|naa|peru|ennoda|peyar|nanna|hesaru|maazhe|naav)\b/gi, '').trim();
      if (clean && clean.length >= 2) setName(clean);
    } else if (step === 2) {
      if (/\b(connect|swiggy|haan|yes|avunu|sare|aam|sari|haudu|ho)\b/.test(lower)) {
        handleConnectSwiggy();
      } else if (/\b(skip|next|aage|chodo|vaddu|vendaam|beda|nako)\b/.test(lower)) {
        setStep(3);
      }
    } else if (step === 3) {
      if (/\b(contacts|import|add)\b/.test(lower)) {
        handleAddSampleContacts();
      } else if (/\b(skip|next|aage|continue|vaddu|vendaam|beda|nako)\b/.test(lower)) {
        setStep(4);
      }
    } else if (step === 4) {
      if (/\b(finish|done|confirm|start|shuru|launch|poorthi|mudinthathu|mugiyithu|sampurna)\b/.test(lower)) {
        finishRegistration();
      }
    }
  };

  const { listening, transcript, start } = useSpeechIn({
    lang: selectedLang.lang,
    onResult: handleVoiceResult,
    alwaysListen: true,
  });

  return (
    <div className="onboarding-shell">
      <div className="onboarding-card" style={{ maxWidth: 520, borderRadius: 24, padding: '32px 28px' }}>
        {/* Navigation header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <button
            type="button"
            className="btn-link"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '0.9rem' }}
            onClick={() => (step > 1 ? setStep(step - 1) : onBack())}
          >
            <ArrowLeft size={16} /> Back
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {listening ? (
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                fontSize: '0.74rem',
                fontWeight: 700,
                color: 'var(--confirm)',
                background: 'var(--confirm-bg)',
                padding: '3px 8px',
                borderRadius: 'var(--radius-full)',
                border: '1px solid var(--confirm-border)',
              }}>
                <Radio size={12} className="animate-pulse" /> Voice Active
              </span>
            ) : (
              <button
                type="button"
                className="btn-link"
                style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}
                onClick={start}
              >
                Enable Voice
              </button>
            )}
            <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-muted)' }}>
              Step {step} of 4
            </span>
          </div>
        </div>

        {/* Live speech feedback pill */}
        {listening && transcript && (
          <div style={{
            background: 'var(--accent-subtle)',
            border: '1px solid var(--accent-border)',
            borderRadius: 'var(--radius-md)',
            padding: '8px 12px',
            marginBottom: 18,
            fontSize: '0.86rem',
            color: 'var(--text-primary)',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}>
            <Mic size={15} color="var(--accent-primary)" />
            <span>"{transcript}"</span>
          </div>
        )}

        {/* STEP 1: Account Details (Language is already chosen, not re-asked!) */}
        {step === 1 && (
          <div className="settings-form">
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              background: '#fef3c7',
              border: '1px solid #fde68a',
              color: '#92400e',
              padding: '4px 10px',
              borderRadius: 20,
              fontSize: '0.78rem',
              fontWeight: 700,
              marginBottom: 12,
            }}>
              <Check size={14} />
              <span>Language: {selectedLang.label}</span>
            </div>

            <h1 style={{ fontSize: '1.5rem', fontWeight: 800, margin: '0 0 6px 0' }}>
              Create Your Account
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', margin: '0 0 20px 0' }}>
              Enter your details to create your voiceOK profile (or speak: <em>"Mera naam Rahul hai"</em>).
            </p>

            <label>
              <span>Full Name</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Rahul Sharma"
                required
              />
            </label>

            <label>
              <span>Gmail / Email</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. rahul@gmail.com"
                required
              />
            </label>

            <label>
              <span>WhatsApp Phone Number</span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 9876543210"
                required
              />
            </label>

            <label>
              <span>Password (or Passkey will be used)</span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a password"
              />
            </label>

            <button
              type="button"
              className="btn-primary"
              style={{ width: '100%', marginTop: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
              disabled={!name.trim() && !email.trim() && !phone.trim()}
              onClick={() => setStep(2)}
            >
              <span>Next: Connect Swiggy</span>
              <ArrowRight size={16} />
            </button>
          </div>
        )}

        {/* STEP 2: Connect Swiggy Account with Skip Option */}
        {step === 2 && (
          <div style={{ textAlign: 'center', padding: '10px 0' }}>
            <div style={{
              width: 64,
              height: 64,
              borderRadius: '50%',
              background: '#fff7ed',
              border: '2px solid #ffedd5',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 16,
            }}>
              <ShoppingCart size={32} color="#fc8019" />
            </div>

            <h1 style={{ fontSize: '1.5rem', fontWeight: 800, margin: '0 0 8px 0' }}>
              Connect Swiggy Account
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.5, marginBottom: 24, maxWidth: 420, margin: '0 auto 24px' }}>
              Connect your Swiggy account to order groceries, restaurant food, and book cinema tickets hands-free using Swiggy MCP integration.
            </p>

            <div style={{
              background: swiggyConnected ? '#f0fdf4' : '#fff7ed',
              border: `1.5px solid ${swiggyConnected ? '#86efac' : '#fed7aa'}`,
              borderRadius: 14,
              padding: '16px',
              marginBottom: 24,
            }}>
              <div style={{ fontWeight: 700, fontSize: '0.94rem', color: swiggyConnected ? '#15803d' : '#ea580c', marginBottom: 4 }}>
                {swiggyConnected ? '✓ Swiggy Account Connected (MCP Active)' : 'Swiggy MCP Connection'}
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                {swiggyConnected
                  ? 'Your voice orders will directly sync with Swiggy Instamart.'
                  : 'Fast 10-15 minute grocery deliveries and cinema tickets enabled.'}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {!swiggyConnected ? (
                <button
                  type="button"
                  onClick={handleConnectSwiggy}
                  style={{
                    width: '100%',
                    padding: '12px 18px',
                    backgroundColor: '#fc8019',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: 12,
                    fontWeight: 700,
                    fontSize: '15px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    boxShadow: '0 4px 14px rgba(252, 128, 25, 0.3)',
                  }}
                >
                  <ShoppingCart size={18} />
                  <span>Connect Swiggy Account (MCP)</span>
                </button>
              ) : (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => setStep(3)}
                  style={{ width: '100%' }}
                >
                  Continue to Contacts <ArrowRight size={16} />
                </button>
              )}

              <button
                type="button"
                className="btn-secondary"
                onClick={() => setStep(3)}
                style={{ width: '100%', padding: '11px', color: 'var(--text-muted)' }}
              >
                Skip for now →
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Import Contacts with Skip Option */}
        {step === 3 && (
          <div>
            <div style={{ textAlign: 'center', marginBottom: 20 }}>
              <div style={{
                width: 60,
                height: 60,
                borderRadius: '50%',
                background: '#dbeafe',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 14,
              }}>
                <Users size={30} color="#2563eb" />
              </div>
              <h1 style={{ fontSize: '1.5rem', fontWeight: 800, margin: '0 0 6px 0' }}>
                Import Your Contacts
              </h1>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', margin: 0 }}>
                Save contacts for 1-click voice UPI transfers and hands-free WhatsApp messaging.
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 24 }}>
              <button
                type="button"
                className="btn-secondary"
                style={{ padding: '12px 16px', justifyContent: 'flex-start', gap: 12, borderRadius: 12 }}
                onClick={handleNativeImport}
              >
                <Users size={20} color="#2563eb" />
                <div style={{ textAlign: 'left' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>Import from Device Contacts</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Sync phonebook contacts to voice memory</div>
                </div>
              </button>

              <button
                type="button"
                className="btn-secondary"
                style={{ padding: '12px 16px', justifyContent: 'flex-start', gap: 12, borderRadius: 12 }}
                onClick={handleAddSampleContacts}
              >
                <Sparkles size={20} color="#f5b800" />
                <div style={{ textAlign: 'left' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>Add Quick Contacts (Mummy, Papa, Ramesh...)</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Preload favorite family & friends for payments</div>
                </div>
              </button>

              <input
                ref={fileRef}
                type="file"
                accept=".vcf,.csv"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    const parsed = parseContactsText(String(reader.result || ''));
                    if (parsed.length) setImportedContacts((prev) => mergeContacts(prev, parsed));
                  };
                  reader.readAsText(file);
                  e.target.value = '';
                }}
              />
            </div>

            {importedContacts.length > 0 && (
              <div style={{
                background: '#f0fdf4',
                border: '1px solid #86efac',
                color: '#15803d',
                padding: '10px 14px',
                borderRadius: 10,
                fontSize: '0.86rem',
                fontWeight: 600,
                marginBottom: 20,
              }}>
                ✓ {importedContacts.length} contacts ready in memory.
              </div>
            )}

            <div style={{ display: 'flex', gap: 10 }}>
              <button
                type="button"
                className="btn-secondary"
                style={{ flex: 1, padding: '11px' }}
                onClick={() => setStep(4)}
              >
                Skip for now
              </button>
              <button
                type="button"
                className="btn-primary"
                style={{ flex: 1.5, padding: '11px' }}
                onClick={() => setStep(4)}
              >
                Review Profile <ArrowRight size={16} />
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: Profile Details Review */}
        {step === 4 && (
          <div>
            <div style={{ textAlign: 'center', marginBottom: 20 }}>
              <div style={{
                width: 60,
                height: 60,
                borderRadius: '50%',
                background: '#dcfce7',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 12,
              }}>
                <ShieldCheck size={32} color="#15803d" />
              </div>
              <h1 style={{ fontSize: '1.5rem', fontWeight: 800, margin: '0 0 6px 0' }}>
                Review Your Profile
              </h1>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', margin: 0 }}>
                Please review your details before launching the voice commerce dashboard.
              </p>
            </div>

            {/* Profile Review Card */}
            <div style={{
              background: 'var(--surface-overlay)',
              border: '1.5px solid var(--border-subtle)',
              borderRadius: 16,
              padding: '18px 20px',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
              marginBottom: 24,
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>Name</span>
                <span style={{ fontWeight: 700, fontSize: '0.96rem' }}>{name.trim() || 'Rahul Sharma'}</span>
              </div>
              <div style={{ height: 1, background: 'var(--border-subtle)' }} />

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>Gmail / Email</span>
                <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{email.trim() || 'user@gmail.com'}</span>
              </div>
              <div style={{ height: 1, background: 'var(--border-subtle)' }} />

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>WhatsApp Number</span>
                <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{phone.trim() || '9876543210'}</span>
              </div>
              <div style={{ height: 1, background: 'var(--border-subtle)' }} />

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>Preferred Language</span>
                <span style={{ fontWeight: 700, color: 'var(--accent-primary)', fontSize: '0.92rem' }}>
                  {selectedLang.label}
                </span>
              </div>
              <div style={{ height: 1, background: 'var(--border-subtle)' }} />

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>Swiggy Account (MCP)</span>
                <span style={{
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  padding: '2px 8px',
                  borderRadius: 20,
                  background: swiggyConnected ? '#dcfce7' : '#f3f4f6',
                  color: swiggyConnected ? '#15803d' : '#6b7280',
                }}>
                  {swiggyConnected ? '✓ Connected' : 'Skipped (Can connect anytime)'}
                </span>
              </div>
              <div style={{ height: 1, background: 'var(--border-subtle)' }} />

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>Contacts Ready</span>
                <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                  {importedContacts.length > 0 ? `${importedContacts.length} contacts saved` : 'None (Can add anytime)'}
                </span>
              </div>
              <div style={{ height: 1, background: 'var(--border-subtle)' }} />

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>Voice Wake Word</span>
                <span style={{ fontWeight: 700, fontSize: '0.92rem' }}>"{wakeWord.toUpperCase()}"</span>
              </div>
            </div>

            <button
              type="button"
              className="btn-primary"
              style={{
                width: '100%',
                padding: '13px 20px',
                fontSize: '1rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
              }}
              onClick={finishRegistration}
            >
              <Check size={18} />
              <span>Confirm & Launch Dashboard</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
