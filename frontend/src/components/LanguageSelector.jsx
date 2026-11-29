import { Sparkles } from 'lucide-react';
import { LANDING_LANGUAGES } from '../lib/landingTranslations';

export default function LanguageSelector({
  currentLang = 'en',
  onSelectLanguage,
  title = 'Choose Preferred Language (Speak or Tap):',
}) {
  return (
    <div className="global-preferred-lang-bar" style={{
      width: '100%',
      background: '#1b1914',
      borderBottom: '1.5px solid #2e2b23',
      padding: '8px 16px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: 10,
      boxShadow: '0 2px 10px rgba(0,0,0,0.25)',
      position: 'relative',
      zIndex: 20,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 5,
          background: '#f5b800',
          color: '#1b1914',
          padding: '3px 7px',
          borderRadius: 6,
          fontSize: '0.72rem',
          fontWeight: 800,
          letterSpacing: '0.04em',
        }}>
          <Sparkles size={12} />
          <span>LANGUAGE</span>
        </div>
        <span style={{ color: '#e5e7eb', fontSize: '0.84rem', fontWeight: 600 }}>
          {title}
        </span>
      </div>

      {/* Horizontal Language Selector Chips */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        overflowX: 'auto',
        maxWidth: '100%',
        padding: '2px 0',
      }}>
        {LANDING_LANGUAGES.map((l) => {
          const isActive = currentLang === l.id;
          return (
            <button
              key={l.id}
              type="button"
              onClick={() => onSelectLanguage?.(l)}
              style={{
                padding: '4px 10px',
                borderRadius: 20,
                fontSize: '0.78rem',
                fontWeight: isActive ? 800 : 600,
                background: isActive ? '#f5b800' : '#28251e',
                color: isActive ? '#1b1914' : '#e5e7eb',
                border: `1px solid ${isActive ? '#f5b800' : '#3d382f'}`,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                whiteSpace: 'nowrap',
                transition: 'all 0.15s ease',
              }}
              title={`Switch to ${l.label} (${l.sub})`}
            >
              <span>{l.label}</span>
              <span style={{ fontSize: '0.68rem', opacity: isActive ? 0.9 : 0.65 }}>
                ({l.sub})
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
