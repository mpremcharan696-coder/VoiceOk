import { useRef, useState } from 'react';
import { Settings, X, Users, Trash2, Save, FileText, Compass } from 'lucide-react';
import { parseContactsText } from '../lib/memoryStore';
import { getUiStrings } from '../lib/uiTranslations';
import { getBackendUrl } from '../hooks/useBackend';

export default function PersonalizationModal({
  settings,
  memories,
  memorySummary,
  onSaveSettings,
  onImportContacts,
  onDeleteMemory,
  onClearHistory,
  onClose,
  onStartTour,
}) {
  const [wakeWord, setWakeWord] = useState(
    settings.wakeWord && settings.wakeWord.toLowerCase() !== 'dost' ? settings.wakeWord : 'voiceok'
  );
  const [lang, setLang] = useState(settings.lang || 'hi-IN');
  const [uiLang, setUiLang] = useState(settings.uiLang || 'hinglish');
  const [backendUrl, setBackendUrl] = useState(() => {
    const saved = localStorage.getItem('voiceok_backend_url');
    if (saved && saved.trim() && saved.trim() !== 'voiceok-backend') return saved.trim();
    return getBackendUrl();
  });
  const fileRef = useRef(null);
  const ui = getUiStrings(uiLang).modal;

  const handleImportClick = async () => {
    if ('contacts' in navigator && 'select' in navigator.contacts) {
      try {
        const picked = await navigator.contacts.select(['name', 'tel'], { multiple: true });
        const mapped = picked
          .map((c) => ({ label: c.name?.[0] || '', phone: c.tel?.[0] || '' }))
          .filter((c) => c.label && c.phone);
        if (mapped.length) onImportContacts(mapped);
        return;
      } catch {
        // Fall through to file picker
      }
    }
    fileRef.current?.click();
  };

  const handleSave = (e) => {
    e.preventDefault();
    const cleanUrl = backendUrl.trim();
    if (cleanUrl && cleanUrl !== 'voiceok-backend') {
      const formatted = /^https?:\/\//i.test(cleanUrl) ? cleanUrl : `https://${cleanUrl}`;
      localStorage.setItem('voiceok_backend_url', formatted);
    } else {
      localStorage.removeItem('voiceok_backend_url');
    }
    localStorage.setItem('voiceok_preferred_lang', uiLang);
    onSaveSettings({
      wakeWord: (wakeWord.trim().toLowerCase() !== 'dost' ? wakeWord.trim().toLowerCase() : 'voiceok') || 'voiceok',
      lang,
      uiLang,
    });
    onClose();
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card modal-wide">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Settings size={20} color="var(--accent-primary)" />
            {ui.title}
          </h2>
          <button
            type="button"
            className="toolbar-icon-btn"
            onClick={onClose}
            title={ui.cancelBtn}
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSave} className="settings-form">
          <label>
            <span>{ui.wakeWordLabel}</span>
            <input
              type="text"
              value={wakeWord}
              onChange={(e) => setWakeWord(e.target.value)}
              placeholder="e.g. voiceok"
            />
          </label>
          <label>
            <span>{ui.uiLangLabel}</span>
            <select value={uiLang} onChange={(e) => setUiLang(e.target.value)}>
              <option value="hinglish">Hinglish (Hindi-English)</option>
              <option value="hi">Hindi (हिन्दी)</option>
              <option value="tenglish">English-Telugu (Tenglish)</option>
              <option value="te">Telugu (తెలుగు)</option>
              <option value="en">English (India)</option>
              <option value="tanglish">English-Tamil (Tanglish)</option>
              <option value="ta">Tamil (தமிழ்)</option>
              <option value="kanglish">English-Kannada (Kanglish)</option>
              <option value="kn">Kannada (ಕನ್ನಡ)</option>
              <option value="mr">Marathi (मराठी)</option>
            </select>
          </label>
          <label>
            <span>{ui.voiceLangLabel}</span>
            <select value={lang} onChange={(e) => setLang(e.target.value)}>
              <option value="hi-IN">Hindi / Hinglish (hi-IN)</option>
              <option value="en-IN">English India (en-IN)</option>
              <option value="kn-IN">Kannada (kn-IN)</option>
              <option value="te-IN">Telugu (te-IN)</option>
              <option value="ta-IN">Tamil (ta-IN)</option>
              <option value="mr-IN">Marathi (mr-IN)</option>
            </select>
          </label>
          <label>
            <span>{ui.backendUrlLabel}</span>
            <input
              type="text"
              value={backendUrl}
              onChange={(e) => setBackendUrl(e.target.value)}
              placeholder="e.g. https://voiceok-backend.onrender.com or http://localhost:8000"
            />
          </label>
          <div className="modal-actions-row">
            <button type="submit" className="btn-primary">
              <Save size={16} /> {ui.saveBtn}
            </button>
            <button type="button" className="btn-secondary" onClick={onClose}>
              {ui.cancelBtn}
            </button>
          </div>
        </form>

        <hr className="divider" />
        <h3 style={{ margin: '0 0 6px', fontSize: '1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
          <FileText size={16} color="var(--accent-primary)" /> {ui.memorySummaryTitle}
        </h3>
        <p className="muted" style={{ fontSize: '0.88rem', margin: 0 }}>
          {memorySummary || ui.noSummary}
        </p>

        <hr className="divider" />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Users size={16} color="var(--accent-primary)" /> {ui.savedContactsTitle} ({memories.length})
          </h3>
          <button type="button" className="btn-secondary" style={{ padding: '6px 12px', fontSize: '0.85rem' }} onClick={handleImportClick}>
            {ui.importBtn}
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
                if (parsed.length) onImportContacts(parsed);
              };
              reader.readAsText(file);
              e.target.value = '';
            }}
          />
        </div>
        {memories.length === 0 ? (
          <p className="muted" style={{ fontSize: '0.88rem' }}>{ui.noContacts}</p>
        ) : (
          <ul className="memory-list">
            {memories.map((m) => (
              <li key={m.id}>
                <span><strong>{m.label}</strong>: {m.phone}</span>
                <button
                  type="button"
                  className="btn-link"
                  style={{ color: 'var(--danger)', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                  onClick={() => onDeleteMemory(m.id)}
                  title="Remove memory"
                >
                  <Trash2 size={13} />
                </button>
              </li>
            ))}
          </ul>
        )}

        <hr className="divider" />
        <button
          type="button"
          id="btn-take-tour"
          className="btn-secondary"
          style={{ width: '100%', marginBottom: 10, fontSize: '0.9rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
          onClick={() => {
            onClose();
            if (onStartTour) onStartTour();
          }}
        >
          <Compass size={15} /> {ui.takeTourBtn}
        </button>
        <button type="button" className="btn-cancel" style={{ width: '100%', fontSize: '0.9rem' }} onClick={onClearHistory}>
          <Trash2 size={15} /> {ui.clearChatBtn}
        </button>
      </div>
    </div>
  );
}
