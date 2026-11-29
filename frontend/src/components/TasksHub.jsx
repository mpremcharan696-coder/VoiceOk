import {
  ShoppingBag,
  ShoppingCart,
  Film,
  Send,
  Music,
  MessageSquareText,
  Sparkles,
  ArrowRight,
  Radio,
  Mic,
  Settings,
  LogOut,
  ChevronRight,
  Compass,
} from 'lucide-react';
import LanguageSelector from './LanguageSelector';

export const TASK_DEFINITIONS = [
  {
    id: 'shopping',
    name: 'Shopping',
    title: 'Shopping & Price Comparison',
    badge: 'Best Deals',
    badgeColor: '#2563eb',
    badgeBg: '#eff6ff',
    icon: ShoppingBag,
    iconColor: '#2563eb',
    iconBg: '#dbeafe',
    description: 'Compare live prices across Amazon, Flipkart, Croma, with product photos & lowest-deal badges.',
    prompts: [
      'iPhone 15 best price compare karo',
      'Buy running shoes under ₹2000',
      'Compare wireless earbuds price',
    ],
  },
  {
    id: 'grocery',
    name: 'Grocery (Swiggy)',
    title: 'Grocery & Food (Swiggy)',
    badge: '10-15 Min Delivery (MCP)',
    badgeColor: '#ea580c',
    badgeBg: '#fff7ed',
    icon: ShoppingCart,
    iconColor: '#fc8019',
    iconBg: '#ffedd5',
    description: 'Order fresh milk, bread, eggs, groceries & restaurant food via Swiggy Instamart quick commerce.',
    prompts: [
      'Order milk, bread and eggs on Swiggy',
      '1 litre milk aur brown bread mangwa do',
      'Swiggy se sabzi order cheyyi',
    ],
  },
  {
    id: 'movie',
    name: 'Movie Tickets',
    title: 'Movie Tickets & Showtimes',
    badge: 'BookMyShow & Scenes',
    badgeColor: '#dc2626',
    badgeBg: '#fef2f2',
    icon: Film,
    iconColor: '#e50914',
    iconBg: '#fee2e2',
    description: 'Check movie showtimes, PVR & INOX multiplex schedules, seat availability, and book tickets.',
    prompts: [
      'Pushpa 2 movie tickets book karna hai',
      'Check today cinema showtimes',
      'Book IMAX movie tickets',
    ],
  },
  {
    id: 'upi',
    name: 'UPI Payments',
    title: 'Hands-Free UPI Payments',
    badge: 'Instant & Safe',
    badgeColor: '#16a34a',
    badgeBg: '#f0fdf4',
    icon: Send,
    iconColor: '#15803d',
    iconBg: '#dcfce7',
    description: 'Transfer money by voice to your saved contacts or phone numbers with 1-click confirmation.',
    prompts: [
      'Ramesh ko 500 bhejo',
      'Pooja ko 200 transfer karo',
      'Pay 1000 to electricity bill',
    ],
  },
  {
    id: 'youtube',
    name: 'YouTube Music',
    title: 'Music & Videos (YouTube)',
    badge: 'YouTube Music',
    badgeColor: '#ef4444',
    badgeBg: '#fef2f2',
    icon: Music,
    iconColor: '#ef4444',
    iconBg: '#fee2e2',
    description: 'Play any song, devotional bhajans, trending videos, and playlists on YouTube & YouTube Music.',
    prompts: [
      'Play latest Telugu hit songs',
      'Arijit Singh ke gaane sunao',
      'Morning calm flute music',
    ],
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp',
    title: 'WhatsApp Messaging',
    badge: 'Voice Dictation',
    badgeColor: '#059669',
    badgeBg: '#ecfdf5',
    icon: MessageSquareText,
    iconColor: '#10b981',
    iconBg: '#d1fae5',
    description: 'Dictate messages and open WhatsApp chat with any saved contact hands-free.',
    prompts: [
      'WhatsApp Ramesh that I am reaching soon',
      'Mummy ko WhatsApp message bhejo',
    ],
  },
  {
    id: 'general',
    name: 'AI & Search',
    title: 'Multilingual AI & Search',
    badge: 'Telugu • Hindi • English',
    badgeColor: '#d97706',
    badgeBg: '#fef3c7',
    icon: Sparkles,
    iconColor: '#f5b800',
    iconBg: '#fef9c3',
    description: 'Ask questions, get web search answers, latest news, weather, or speak in any Indic language.',
    prompts: [
      'eroju latest ai news chepu',
      'telugu lo chepu',
      'Aaj ka mausam kaisa hai?',
    ],
  },
];

export default function TasksHub({
  userName = 'User',
  currentLang = 'en',
  onSelectLanguage,
  onSelectTask,
  onOpenSettings,
  onLogout,
  onStartTour,
  listening,
  isAwake = false,
  wakeWord = 'voiceOK',
  onToggleVoice,
  onOpenVoiceMode,
  taskMessageCounts = {},
}) {
  const capName = wakeWord.charAt(0).toUpperCase() + wakeWord.slice(1);

  const GREETINGS = {
    hi: `नमस्ते, ${userName}! आज आप क्या करना चाहेंगे?`,
    hinglish: `Namaste, ${userName}! Aaj aap kya karna chahenge?`,
    te: `నమస్కారం, ${userName}! ఈరోజు మీరు ఏమి చేయాలనుకుంటున్నారు?`,
    tenglish: `Namaskaram, ${userName}! Eeroju meeru em cheddam anukuntunnaru?`,
    ta: `வணக்கம், ${userName}! இன்று நீங்கள் என்ன செய்ய விரும்புகிறீர்கள்?`,
    tanglish: `Vanakkam, ${userName}! Innaiku enna pannanum?`,
    kn: `ನಮಸ್ಕಾರ, ${userName}! ಇಂದು ನೀವು ಏನು ಮಾಡಲು ಬಯಸುತ್ತೀರಿ?`,
    kanglish: `Namaskara, ${userName}! Eedina neevu enu madabeku?`,
    mr: `नमस्कार, ${userName}! आज तुम्हाला काय करायचे आहे?`,
    en: `Namaste, ${userName}! What would you like to do?`,
  };
  const greetingText = GREETINGS[currentLang] || GREETINGS.en;
  return (
    <>
      <LanguageSelector currentLang={currentLang} onSelectLanguage={onSelectLanguage} />
      <div className="tasks-hub-container" style={{
        maxWidth: 1140,
        margin: '0 auto',
        padding: '24px 24px 60px 24px',
      }}>
      {/* Header bar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 16,
        marginBottom: 28,
        paddingBottom: 20,
        borderBottom: '1px solid var(--border-subtle)',
      }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <span style={{
              background: 'var(--accent-primary)',
              color: 'var(--accent-foreground)',
              padding: '2px 8px',
              borderRadius: 'var(--radius-full)',
              fontSize: '0.72rem',
              fontWeight: 700,
              letterSpacing: '0.05em',
            }}>
              VOICEOK 2.0
            </span>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Always-Listening Hands-Free Indian Commerce Hub
            </span>
          </div>
          <h1 style={{
            fontSize: '1.85rem',
            fontWeight: 700,
            color: 'var(--text-primary)',
            margin: 0,
            lineHeight: 1.25,
          }}>
            {greetingText}
          </h1>
          <p style={{ margin: '6px 0 0 0', color: 'var(--text-muted)', fontSize: '0.95rem' }}>
            Choose a task category below, or simply say <strong>"{capName}"</strong> out loud anytime.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {onStartTour && (
            <button
              type="button"
              id="hub-tour-btn"
              className="btn-secondary"
              onClick={onStartTour}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.88rem' }}
              title="Take Interactive Tour"
            >
              <Compass size={16} />
              <span>Take Tour</span>
            </button>
          )}
          <button
            type="button"
            className="btn-secondary"
            onClick={onOpenSettings}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.88rem' }}
          >
            <Settings size={16} />
            <span>Settings</span>
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={onLogout}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.88rem' }}
          >
            <LogOut size={16} />
            <span>Logout</span>
          </button>
        </div>
      </div>

      {/* Prominent Voice Mode & Tap-to-Speak Banner */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 16,
        padding: '18px 24px',
        background: 'var(--surface-overlay)',
        border: '2px solid var(--accent-primary)',
        borderRadius: 'var(--radius-lg)',
        boxShadow: 'var(--shadow-sm)',
        marginBottom: 32,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{
            width: 50,
            height: 50,
            borderRadius: '50%',
            background: 'var(--accent-subtle)',
            border: '2px solid var(--accent-primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <Mic size={24} color="var(--accent-primary)" />
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: '1.02rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <span>🎙️ Voice Chat Mode Ready</span>
              <span style={{ fontSize: '0.72rem', background: '#dcfce7', color: '#15803d', padding: '2px 8px', borderRadius: 12, fontWeight: 700 }}>
                No Keyword Needed
              </span>
            </div>
            <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: 2 }}>
              Tap the big Voice Button anytime to speak — no wake keyword required. Speak shopping, payments, Swiggy, or "settings kholo"!
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {onOpenVoiceMode && (
            <button
              type="button"
              onClick={onOpenVoiceMode}
              className="btn-primary"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                fontSize: '0.92rem',
                padding: '10px 20px',
                background: 'var(--accent-primary)',
                color: 'var(--accent-foreground)',
                border: 'none',
                fontWeight: 800,
                boxShadow: 'var(--shadow-sm)',
              }}
              title="Open Voice Chat with Big Voice Button"
            >
              <Mic size={18} />
              <span>Open Voice Chat (Boliye)</span>
            </button>
          )}
        </div>
      </div>

      {/* Grid of Task Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
        gap: 16,
      }}>
        {TASK_DEFINITIONS.map((task) => {
          const Icon = task.icon;
          return (
            <div
              key={task.id}
              className="task-hub-card"
              style={{
                background: 'var(--surface-overlay)',
                border: '1.5px solid var(--border-subtle)',
                borderRadius: 'var(--radius-lg)',
                padding: '18px 20px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                boxShadow: 'var(--shadow-xs)',
                transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                cursor: 'pointer',
              }}
              onClick={() => onSelectTask(task.id)}
            >
              <div>
                {/* Icon & Badge Header */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                  <div style={{
                    width: 44,
                    height: 44,
                    borderRadius: 'var(--radius-md)',
                    background: task.iconBg,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                    <Icon size={22} color={task.iconColor} />
                  </div>
                  <span style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    padding: '3px 9px',
                    borderRadius: 'var(--radius-full)',
                    background: task.badgeBg,
                    color: task.badgeColor,
                    border: `1px solid ${task.badgeColor}33`,
                  }}>
                    {task.badge}
                  </span>
                </div>

                {/* Title & Description */}
                <h3 style={{
                  fontSize: '1.08rem',
                  fontWeight: 700,
                  color: 'var(--text-primary)',
                  margin: '0 0 6px 0',
                }}>
                  {task.title}
                </h3>
                <p style={{
                  fontSize: '0.84rem',
                  color: 'var(--text-muted)',
                  margin: '0 0 12px 0',
                  lineHeight: 1.45,
                }}>
                  {task.description}
                </p>
              </div>

              {/* Action Button */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingTop: 12,
                borderTop: '1px solid var(--border-subtle)',
                marginTop: 8,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: '0.82rem', fontWeight: 600, color: task.iconColor }}>
                    Open {task.title.split(' ')[0]} Chat
                  </span>
                  {taskMessageCounts?.[task.id] > 0 && (
                    <span style={{
                      fontSize: '0.70rem',
                      fontWeight: 700,
                      padding: '1px 7px',
                      borderRadius: 'var(--radius-full)',
                      background: 'var(--accent-subtle)',
                      color: 'var(--accent-foreground)',
                      border: '1px solid var(--accent-border)',
                    }}>
                      {taskMessageCounts[task.id]} {taskMessageCounts[task.id] === 1 ? 'msg' : 'msgs'}
                    </span>
                  )}
                </div>
                <div style={{
                  width: 28,
                  height: 28,
                  borderRadius: '50%',
                  background: task.iconBg,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  <ChevronRight size={16} color={task.iconColor} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
    </>
  );
}
