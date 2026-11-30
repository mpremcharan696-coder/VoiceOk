import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { driver } from 'driver.js';
import 'driver.js/dist/driver.css';
import {
  Radio,
  Plus,
  Settings,
  LogOut,
  MessageSquare,
  Mic,
  Camera,
  X,
  Square,
  ArrowLeft,
  LayoutGrid,
  Trash2,
  Compass,
} from 'lucide-react';
import BrowserNotice from './components/BrowserNotice';
import CaptionBar from './components/CaptionBar';
import ConfirmModal from './components/ConfirmModal';
import ContactPicker from './components/ContactPicker';
import GetStarted from './components/GetStarted';
import IntentPanel from './components/IntentPanel';
import MicButton from './components/MicButton';
import OnboardingFlow from './components/OnboardingFlow';
import PersonalizationModal from './components/PersonalizationModal';
import TranscriptPanel from './components/TranscriptPanel';
import UpiLink from './components/UpiLink';
import TasksHub, { TASK_DEFINITIONS } from './components/TasksHub';
import LanguageSelector from './components/LanguageSelector';
import { LANDING_LANGUAGES } from './lib/landingTranslations';
import { getUiStrings } from './lib/uiTranslations';
import ThinkingStatus from './components/chat/ThinkingStatus';
import ChatComposer from './components/chat/ChatComposer';
import ChatMessage from './components/chat/ChatMessage';
import { cleanSwiggyQuery, getSwiggySearchUrl, isSwiggyRestaurantFood, resolveSwiggyOrderUrl } from './lib/groceryCleaner';
import { useBackend, getBackendUrl } from './hooks/useBackend';
import { useSpeechIn } from './hooks/useSpeechIn';
import { useSpeechOut } from './hooks/useSpeechOut';
import { getActiveUser, setActiveUserId, upsertUser } from './lib/authStore';
import { completePasswordlessSignIn } from './lib/firebase';
import { getTourSteps, getGuidanceRedirectText, getWelcomeVoiceSpeech, getVoiceButtonBanner } from './lib/i18n';
import { getAssistantReply } from './lib/assistantReplies';
import { findContacts } from './lib/intentMatcher';
import {
  extractPhoneMemory,
  findMemoryContacts,
  findMemoryPhone,
  loadHistory,
  loadMemories,
  loadMemorySummary,
  loadSettings,
  mergeContacts,
  saveHistory,
  saveMemories,
  saveMemorySummary,
  saveSettings,
} from './lib/memoryStore';
import { MOCK_CONTACTS } from './lib/mockContacts';
import { safetyCheck } from './lib/safetyRules';
import { detectWakeWord, getWakeAcknowledgment } from './lib/wakeWord';

export default function App() {
  const [activeUser, setActiveUser] = useState(getActiveUser);
  const [authView, setAuthView] = useState('get_started'); // 'get_started' | 'onboarding'
  const [justRegistered, setJustRegistered] = useState(false);
  const [selectedLangId, setSelectedLangId] = useState(() => localStorage.getItem('voiceok_preferred_lang') || 'en');

  const userId = activeUser?.id;
  const { caption, speak } = useSpeechOut();
  const { understand } = useBackend();

  const getInitialPath = () => {
    if (typeof window === 'undefined') return '/';
    return (window.location.pathname.toLowerCase().replace(/\/$/, '') || '/');
  };

  const [currentPath, setCurrentPath] = useState(getInitialPath);

  const [mode, setMode] = useState('voice'); // Default to Voice Chat Mode
  const [activeTaskId, setActiveTaskId] = useState(() => {
    if (typeof window !== 'undefined') {
      const p = window.location.pathname.toLowerCase().replace(/\/$/, '') || '/';
      if (p === '/dashboard' || p === '/hub') return null;
    }
    return 'all';
  });
  const [settings, setSettings] = useState(() => loadSettings(userId));
  const [messages, setMessages] = useState(() => loadHistory(userId));
  const [memories, setMemories] = useState(() => loadMemories(userId));
  const [memorySummary, setMemorySummary] = useState(() => loadMemorySummary(userId));
  const [showPersonalization, setShowPersonalization] = useState(false);
  const lastSpokenReplyRef = useRef('');

  // Helper to format 10-digit phone number as space-separated digits so TTS reads it digit-by-digit
  const formatPhoneDigits = (ph) => {
    const raw = String(ph || '').replace(/\D/g, '').slice(-10);
    return raw.length >= 7 ? raw.split('').join(' ') : ph;
  };

  // Synchronize route and handle browser forward/back buttons
  useEffect(() => {
    const handlePopState = () => {
      const p = getInitialPath();
      setCurrentPath(p);
      if (p === '/dashboard' || p === '/hub') {
        setActiveTaskId(null);
      } else if (p === '/tasks' || p === '/chat') {
        setActiveTaskId('all');
      } else if (p === '/login') {
        if (!activeUser) setAuthView('get_started');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [activeUser]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const initial = getInitialPath();

    if (!activeUser) {
      if (authView === 'onboarding') {
        if (window.location.pathname !== '/register') {
          window.history.replaceState(null, '', '/register');
        }
      } else {
        const target = initial === '/login' ? '/login' : '/';
        if (window.location.pathname !== target) {
          window.history.replaceState(null, '', target);
        }
      }
    } else {
      if (activeTaskId === null) {
        if (window.location.pathname !== '/dashboard') {
          window.history.replaceState(null, '', '/dashboard');
        }
      } else {
        if (window.location.pathname !== '/tasks' && window.location.pathname !== '/dashboard') {
          window.history.replaceState(null, '', '/tasks');
        }
      }
    }
  }, [activeUser, authView, activeTaskId]);

  const handleGlobalSelectLanguage = useCallback((langObj) => {
    if (!langObj?.id) return;
    const langId = langObj.id;
    setSelectedLangId(langId);
    localStorage.setItem('voiceok_preferred_lang', langId);

    const voiceCode = langObj.voiceCode || 'hi-IN';
    const nextSettings = {
      ...settings,
      uiLang: langId,
      lang: voiceCode,
    };
    setSettings(nextSettings);
    if (userId) {
      saveSettings(nextSettings, userId);
    }

    const acks = {
      hi: 'आपने हिन्दी भाषा चुनी है।',
      hinglish: 'Aapne Hinglish bhasha chuni hai.',
      te: 'మీరు తెలుగు భాషను ఎంచుకున్నారు.',
      tenglish: 'Telugu language select chesaru.',
      ta: 'நீங்கள் தமிழ் மொழியைத் தேர்ந்தெடுத்துள்ளீர்கள்.',
      tanglish: 'Tamil language select pannitinga.',
      kn: 'ನೀವು ಕನ್ನಡ ಭಾಷೆಯನ್ನು ಆಯ್ಕೆ ಮಾಡಿದ್ದೀರಿ.',
      kanglish: 'Kannada language select madiddiri.',
      mr: 'तुम्ही मराठी भाषा निवडली आहे.',
      en: 'Language set to Indian English.',
    };
    speak(acks[langId] || `Selected ${langObj.label}`, voiceCode);
  }, [settings, userId, speak]);

  // Spoken onboarding/welcome: clearly announce the Big Voice Button on load/login
  const welcomedRef = useRef(false);
  useEffect(() => {
    if (activeUser && !welcomedRef.current) {
      welcomedRef.current = true;
      const speechMsg = getWelcomeVoiceSpeech(settings.uiLang || 'hinglish');
      const timer = setTimeout(() => {
        speak(speechMsg, settings.lang || 'hi-IN');
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [activeUser, settings.uiLang, settings.lang, speak]);

  // Always-listening Wake Word State:
  // Assistant listens in background, but only awakens and triggers action when {settings.wakeWord} is spoken
  const [isAwake, setIsAwake] = useState(false);
  const wakeTimeoutRef = useRef(null);

  const activateAwakeWindow = useCallback((durationMs = 12000) => {
    setIsAwake(true);
    if (wakeTimeoutRef.current) {
      clearTimeout(wakeTimeoutRef.current);
    }
    wakeTimeoutRef.current = setTimeout(() => {
      setIsAwake(false);
      wakeTimeoutRef.current = null;
    }, durationMs);
  }, []);

  const [processing, setProcessing] = useState(false);
  const [processingMode, setProcessingMode] = useState('text'); // 'text' | 'image'
  const [lastIntent, setLastIntent] = useState(null);
  const [failCount, setFailCount] = useState(0);

  const [pickerContacts, setPickerContacts] = useState(null);
  const [awaitingPhoneFor, setAwaitingPhoneFor] = useState(null); // { contact, amount }
  const [pendingUpi, setPendingUpi] = useState(null);
  const [readyUpi, setReadyUpi] = useState(null);
  const [actionLink, setActionLink] = useState(null);
  const [attachedImage, setAttachedImage] = useState(null);
  const [cameraOpen, setCameraOpen] = useState(false);

  const chatEndRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const fileInputRef = useRef(null);
  const abortControllerRef = useRef(null);

  useEffect(() => {
    completePasswordlessSignIn().then((user) => {
      if (user) {
        const u = upsertUser(user);
        setActiveUser(u);
      }
    });
  }, []);

  useEffect(() => {
    if (!userId) return;
    setSettings(loadSettings(userId));
    setMessages(loadHistory(userId));
    setMemories(loadMemories(userId));
    setMemorySummary(loadMemorySummary(userId));
  }, [userId]);

  useEffect(() => { if (userId) saveHistory(messages, userId); }, [messages, userId]);
  useEffect(() => { if (userId) saveMemories(memories, userId); }, [memories, userId]);
  useEffect(() => { if (userId) saveMemorySummary(memorySummary, userId); }, [memorySummary, userId]);
  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, processing]);

  const startTour = useCallback(() => {
    if (activeTaskId === null) {
      setActiveTaskId('all');
    }
    setTimeout(() => {
      const steps = getTourSteps(settings.uiLang);
      if (!steps.length) return;
      const tour = driver({
        showProgress: true,
        animate: true,
        onHighlightStarted: (_el, step) => {
          if (step?.popover?.description) speak(step.popover.description, settings.lang);
        },
        steps,
        onDestroyed: () => setJustRegistered(false),
      });
      tour.drive();
    }, 150);
  }, [activeTaskId, settings.uiLang, settings.lang, speak]);

  useEffect(() => {
    window.__startTour = startTour;
    return () => {
      delete window.__startTour;
    };
  }, [startTour]);

  useEffect(() => {
    if (!activeUser || !justRegistered) return;
    const timer = setTimeout(() => startTour(), 400);
    return () => clearTimeout(timer);
  }, [activeUser, justRegistered, startTour]);

  const taskMessageCounts = useMemo(() => {
    const counts = {};
    for (const m of messages) {
      if (m.taskId) {
        counts[m.taskId] = (counts[m.taskId] || 0) + 1;
      }
    }
    return counts;
  }, [messages]);

  const clearCurrentTaskHistory = useCallback(() => {
    if (!activeTaskId || activeTaskId === 'all') {
      setMessages([]);
      if (userId) saveHistory([], userId);
      setMemorySummary('');
      if (userId) saveMemorySummary('', userId);
    } else {
      setMessages((prev) => {
        const remaining = prev.filter((m) => m.taskId !== activeTaskId);
        if (userId) saveHistory(remaining, userId);
        return remaining;
      });
    }
  }, [activeTaskId, userId]);

  const addMessage = useCallback((role, text, extra = {}) => {
    const id = extra.id || Date.now() + Math.random();
    const assignedTaskId = extra.taskId || activeTaskId || 'general';
    setMessages((prev) => [
      ...prev,
      {
        id,
        role,
        text,
        taskId: assignedTaskId,
        ...extra,
      },
    ]);
    return id;
  }, [activeTaskId]);

  const reply = useCallback((text, extra = {}) => {
    const assignedTaskId = extra.taskId || activeTaskId || 'general';
    addMessage('assistant', text, {
      taskId: assignedTaskId,
      ...extra,
    });
    lastSpokenReplyRef.current = text;
    speak(text, settings.lang);
  }, [addMessage, speak, settings.lang, activeTaskId]);

  const handleStop = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setProcessing(false);
  }, []);

  const closeCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  }, []);

  const openCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) videoRef.current.srcObject = stream;
      }, 50);
    } catch {
      reply(getAssistantReply('cameraError', settings.uiLang));
    }
  }, [reply, settings.uiLang]);

  const capturePhoto = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
    setAttachedImage(canvas.toDataURL('image/jpeg', 0.85));
    closeCamera();
  }, [closeCamera]);

  const upsertMemory = useCallback((label, phone) => {
    setMemories((prev) => {
      const filtered = prev.filter((m) => m.label.toLowerCase() !== label.toLowerCase());
      return [...filtered, { id: Date.now().toString(), label, phone }];
    });
  }, []);

  const resetFlow = useCallback(() => {
    setPickerContacts(null);
    setPendingUpi(null);
    setReadyUpi(null);
    setActionLink(null);
    setAwaitingPhoneFor(null);
  }, []);

  const handleUpiFlow = useCallback((contact, amount, taskId = 'upi') => {
    const safety = safetyCheck(amount);
    if (!safety.allowed) {
      reply(safety.message, { taskId });
      return;
    }
    const mem = findMemoryPhone(contact.name, memories);
    const mock = MOCK_CONTACTS.find((c) => c.name.toLowerCase() === (contact.name || '').toLowerCase());
    const phone = mem?.phone || contact.phone || mock?.phone;
    const upi = mem ? `${mem.phone}@upi` : (contact.upi || mock?.upi || (phone ? `${phone}@upi` : null));

    if (!phone && !upi) {
      setAwaitingPhoneFor({ contact, amount });
      reply(getAssistantReply('contactPhoneMissing', settings.uiLang, { name: contact.name }), { taskId });
      return;
    }
    const enrichedContact = { ...contact, phone: phone || '', upi };
    if (safety.level === 'warn') {
      reply(safety.message, { taskId });
    } else {
      reply(getAssistantReply('confirmPayment', settings.uiLang, { name: enrichedContact.name, phoneOrUpi: formatPhoneDigits(phone || upi), amount }), { taskId });
    }
    setPendingUpi({ contact: enrichedContact, amount, warning: safety.message });
  }, [memories, reply, settings.uiLang]);

  const processText = useCallback(async (rawText) => {
    const text = (rawText || '').trim();
    if (!text && !attachedImage) return;
    activateAwakeWindow(12000);

    if (attachedImage) {
      const img = attachedImage;
      const trimmedText = text.trim();
      setAttachedImage(null);
      const userDisplayPrompt = trimmedText || 'Photo attached';
      addMessage('user', userDisplayPrompt, { image: img });
      setProcessing(true);
      setProcessingMode('image');
      const controller = new AbortController();
      abortControllerRef.current = controller;
      try {
        const backendUrl = getBackendUrl();

        // 1. Differentiate SEND / SHARE intent vs EXPLICIT ANALYSIS / QUESTION intent
        const isSendShare = /\b(bhejo|bhej|send|share|forward|whatsapp|post|daal do|pahunchao)\b/i.test(trimmedText);
        const isExplicitAnalysis = /\b(kya hai|samjhao|padho|check karo|analyze|describe|dekho|kiska bill|draft|padh ke batao|batao kya likha|what is|explain|caption)\b/i.test(trimmedText);

        let answer = '';
        let mediaCaption = ''; // Cloudinary caption: ONLY set if user explicitly asked for a caption/draft

        // Only call vision model if user explicitly asked to analyze or draft a caption
        if (isExplicitAnalysis && !isSendShare) {
          const r = await fetch(`${backendUrl}/ask-image`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              image_base64: img,
              question: trimmedText || 'Is photo mein kya hai?',
              lang: settings.lang,
              assistant_name: (settings.wakeWord && settings.wakeWord.toLowerCase() !== 'dost') ? settings.wakeWord : 'voiceOK',
            }),
          });
          const data = await r.json();
          answer = data.answer || 'Photo dekh liya.';
          if (/\b(caption)\b/i.test(trimmedText)) {
            mediaCaption = answer;
          }
        }

        // 2. Upload to Cloudinary / media service (NO unsolicited AI caption!)
        let mediaData = null;
        try {
          const upRes = await fetch(`${backendUrl}/upload-media`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              image_base64: img,
              caption: mediaCaption, // Clean: no unwanted text commentary
            }),
          });
          if (upRes.ok) {
            mediaData = await upRes.json();
          }
        } catch (uploadErr) {
          console.warn('Upload media error:', uploadErr);
        }

        // 3. Guidance Redirect instruction: "Click on this — you will go here, then I will guide you"
        let replyText = '';
        const guidance = getGuidanceRedirectText('WhatsApp', settings.uiLang);

        if (isSendShare) {
          // Identify recipient if mentioned (e.g. "electricity wale", "mummy", "Ramesh")
          let recipient = 'WhatsApp';
          const matchKo = trimmedText.match(/([a-zA-Z\u0900-\u097F]+)\s+(?:wale\s+)?ko\s+(?:bhejo|send|share)/i);
          if (matchKo && matchKo[1]) {
            recipient = matchKo[1];
          }
          replyText = `${getAssistantReply('photoShareReady', settings.uiLang, { recipient })} ${guidance}`;
        } else if (isExplicitAnalysis) {
          replyText = answer;
        } else {
          // User uploaded a photo without specific text
          replyText = `${getAssistantReply('photoReady', settings.uiLang)} ${guidance}`;
        }

        reply(replyText, {
          whatsappMediaUrl: mediaData?.whatsapp_url,
          mediaUrl: mediaData?.media_url,
          image: img,
          copilot: {
            taskType: 'whatsapp',
            targetUrl: mediaData?.whatsapp_url,
            targetLabel: 'Open WhatsApp & Send Photo →',
          },
          taskId: activeTaskId || 'whatsapp',
        });
      } catch (err) {
        if (err.name !== 'AbortError') {
          reply(getAssistantReply('photoProcessError', settings.uiLang));
        }
      } finally {
        setProcessing(false);
        abortControllerRef.current = null;
      }
      return;
    }

    const effectiveWake = (settings.wakeWord && settings.wakeWord.toLowerCase() !== 'dost') ? settings.wakeWord : 'voiceok';
    const wake = effectiveWake.toLowerCase();
    if (text.toLowerCase().includes(wake) && mode !== 'voice') {
      setMode('voice');
      const wid = Date.now() + Math.random();
      const tid = activeTaskId || 'general';
      addMessage('user', text, { id: wid, taskId: tid });
      reply(getAssistantReply('wakeGreeting', settings.uiLang, { name: effectiveWake }), { taskId: tid });
      return;
    }

    const userMsgId = Date.now() + Math.random();
    const initialTaskId = activeTaskId || 'general';
    addMessage('user', text, { id: userMsgId, taskId: initialTaskId });

    // Handle explicit user request to repeat the previous assistant reply once
    if (/\b(repeat|repeat again|dobara bolo|phir se bolo|phirse bolo|ek baar phir|malli cheppu|thirumba sollu|innomme heli|puna sanga)\b/i.test(text.trim())) {
      if (lastSpokenReplyRef.current) {
        speak(lastSpokenReplyRef.current, settings.lang);
        addMessage('assistant', `(Repeat): ${lastSpokenReplyRef.current}`, { taskId: initialTaskId });
      } else {
        reply(getAssistantReply('repeatPrompt', settings.uiLang), { taskId: initialTaskId });
      }
      return;
    }

    // 0. Handle ContactPicker voice/text disambiguation before calling understand
    if (pickerContacts) {
      const lower = text.toLowerCase();
      if (/\b(nahi|na|ruko|cancel)\b/.test(lower)) {
        setPickerContacts(null);
        reply(getAssistantReply('paymentCancelled', settings.uiLang), { taskId: 'upi' });
        return;
      }
      const matched = pickerContacts.list.find(
        (c) => lower.includes(c.name.toLowerCase()) || (c.phone && lower.includes(c.phone))
      );
      if (matched) {
        const amt = pickerContacts.amount;
        setPickerContacts(null);
        handleUpiFlow(matched, amt, 'upi');
        return;
      }
      reply(getAssistantReply('selectValidContactOrCancel', settings.uiLang), { taskId: 'upi' });
      return;
    }

    // 1. Check if waiting for a phone number before payment
    if (awaitingPhoneFor) {
      const extracted = extractPhoneMemory(text);
      if (extracted?.phone) {
        const label = awaitingPhoneFor.contact.name;
        upsertMemory(label, extracted.phone);
        const enriched = { ...awaitingPhoneFor.contact, phone: extracted.phone, upi: `${extracted.phone}@upi` };
        const amt = awaitingPhoneFor.amount;
        setAwaitingPhoneFor(null);
        reply(getAssistantReply('phoneSavedNowPay', settings.uiLang, { label, phone: formatPhoneDigits(extracted.phone), amount: amt }), { taskId: 'upi' });
        setPendingUpi({ contact: enriched, amount: amt, warning: '' });
        return;
      }
      reply(getAssistantReply('enterValidPhone', settings.uiLang), { taskId: 'upi' });
      return;
    }

    // 2. Check if user is teaching a phone number to memory
    const memExtract = extractPhoneMemory(text);
    if (memExtract?.phone && memExtract?.label) {
      upsertMemory(memExtract.label, memExtract.phone);
      reply(getAssistantReply('phoneSaved', settings.uiLang, { label: memExtract.label, phone: formatPhoneDigits(memExtract.phone) }), { taskId: initialTaskId });
      return;
    }

    // 3. Pending UPI confirmation
    if (pendingUpi) {
      const lower = text.toLowerCase();
      if (/\b(haan|ha|yes|ok|karo|bhejo)\b/.test(lower)) {
        const upiData = { contact: pendingUpi.contact, amount: pendingUpi.amount };
        setReadyUpi(upiData);
        setPendingUpi(null);
        const guidance = getGuidanceRedirectText('UPI App', settings.uiLang);
        reply(`${getAssistantReply('paymentReady', settings.uiLang)} ${guidance}`, { upi: upiData, taskId: 'upi' });
        return;
      }
      if (/\b(nahi|na|ruko|cancel)\b/.test(lower)) {
        setPendingUpi(null);
        reply(getAssistantReply('paymentCancelled', settings.uiLang), { taskId: 'upi' });
        return;
      }
    }

    setProcessing(true);
    setProcessingMode('text');
    const contextualHistory = activeTaskId && activeTaskId !== 'all'
      ? messages.filter((m) => m.taskId === activeTaskId).slice(-8)
      : messages.slice(-8);

    const res = await understand(text, settings.lang, {
      history: contextualHistory,
      memorySummary,
      assistantName: (settings.wakeWord && settings.wakeWord.toLowerCase() !== 'dost') ? settings.wakeWord : 'voiceOK',
      uiLang: settings.uiLang || 'hinglish',
    });
    setProcessing(false);
    setLastIntent(res);
    if (res?.memory_summary) {
      setMemorySummary(res.memory_summary);
    }

    if (!res || res.confidence < 0.6 || res.intent === 'unknown') {
      setFailCount((c) => c + 1);
      reply(getAssistantReply('notUnderstood', settings.uiLang), { taskId: initialTaskId });
      return;
    }

    setFailCount(0);
    resetFlow();

    // Determine target task for this exchange
    const TASK_INTENTS = ['shopping', 'grocery', 'movie', 'upi', 'youtube', 'whatsapp'];
    let targetTaskId = initialTaskId;
    if (TASK_INTENTS.includes(res.intent)) {
      targetTaskId = res.intent;
    } else if (res.intent === 'search' || res.intent === 'chat') {
      targetTaskId = activeTaskId || 'general';
    }

    // If the intent belongs to a different task than initialTaskId, migrate the user message & switch views
    if (targetTaskId !== initialTaskId) {
      setMessages((prev) =>
        prev.map((m) => (m.id === userMsgId ? { ...m, taskId: targetTaskId } : m))
      );
    }
    if (activeTaskId !== targetTaskId) {
      setActiveTaskId(targetTaskId);
    }

    if (res.intent === 'chat' && res.reply) {
      reply(res.reply, { intent: 'chat', taskId: targetTaskId });
      return;
    }

    if (res.intent === 'upi') {
      const memMatches = res.contact ? findMemoryContacts(res.contact, memories) : [];
      if (memMatches.length > 1) {
        const mapped = memMatches.map((m) => ({ id: m.id, name: m.label, phone: m.phone, upi: `${m.phone}@upi` }));
        reply(getAssistantReply('chooseContact', settings.uiLang, { n1: mapped[0].name, n2: mapped[1].name }), { intent: 'upi', taskId: targetTaskId });
        setPickerContacts({ list: mapped, amount: res.amount });
        return;
      }
      const matches = res.contacts?.length ? res.contacts : findContacts(text);
      if (matches.length > 1) {
        reply(getAssistantReply('chooseContact', settings.uiLang, { n1: matches[0].name, n2: matches[1].name }), { intent: 'upi', taskId: targetTaskId });
        setPickerContacts({ list: matches, amount: res.amount });
        return;
      }
      const contact = matches[0] || { id: 'custom', name: res.contact || 'Ramesh' };
      handleUpiFlow(contact, res.amount, targetTaskId);
    } else if (res.intent === 'whatsapp') {
      const contactName = res.contact || (res.contacts && res.contacts[0]?.name) || 'Contact';
      const mem = findMemoryPhone(contactName, memories);
      const mock = MOCK_CONTACTS.find((c) => c.name.toLowerCase() === contactName.toLowerCase());
      const phone = mem?.phone || mock?.phone;
      if (!phone) {
        reply(getAssistantReply('contactPhoneMissing', settings.uiLang, { name: contactName }), { intent: 'whatsapp', taskId: targetTaskId });
        return;
      }
      const url = `https://wa.me/91${phone}?text=${encodeURIComponent(res.query || text)}`;
      const link = { label: `WhatsApp ${mem?.label || contactName}`, url, destination: 'WhatsApp' };
      setActionLink(link);
      const guidance = getGuidanceRedirectText('WhatsApp', settings.uiLang);
      const defaultWaReply = getAssistantReply('whatsappReady', settings.uiLang, { name: mem?.label || contactName, phone: formatPhoneDigits(phone) });
      reply(res.reply ? `${res.reply} ${guidance}` : `${defaultWaReply} ${guidance}`, {
        link,
        copilot: { taskType: 'whatsapp', targetUrl: url, targetLabel: `Open WhatsApp Chat →` },
        intent: 'whatsapp',
        taskId: targetTaskId,
      });
    } else if (res.intent === 'youtube') {
      const q = res.query || text;
      const isMusic = /\b(music|gana|gaana|gaane|jana|song|songs|bhajan|bhajans|suna|sunao)\b/i.test(text);
      const url = isMusic
        ? `https://music.youtube.com/search?q=${encodeURIComponent(q)}`
        : `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
      const dest = isMusic ? 'YouTube Music' : 'YouTube';
      const link = { label: isMusic ? 'Play on YouTube Music' : 'Open YouTube', url, destination: dest };
      setActionLink(link);
      const guidance = getGuidanceRedirectText(dest, settings.uiLang);
      const defaultYtReply = getAssistantReply('youtubeReady', settings.uiLang, { dest });
      reply(res.reply ? `${res.reply} ${guidance}` : `${defaultYtReply} ${guidance}`, {
        link,
        copilot: { taskType: 'youtube', targetUrl: url, targetLabel: `Open ${dest} & Play →` },
        intent: 'youtube',
        taskId: targetTaskId,
      });
    } else if (res.intent === 'search') {
      reply(res.reply || getAssistantReply('searchNoInfo', settings.uiLang), { intent: 'search', taskId: targetTaskId });
    } else if (res.intent === 'shopping') {
      const topPlatform = res.shopping_data?.platforms?.[0];
      const targetUrl = topPlatform?.url || 'https://www.flipkart.com';
      const dest = topPlatform?.name || 'Deal Store';
      const guidance = getGuidanceRedirectText(dest, settings.uiLang);
      const defaultShopReply = getAssistantReply('shoppingReady', settings.uiLang);
      reply(res.reply ? `${res.reply} ${guidance}` : `${defaultShopReply} ${guidance}`, {
        shopping: res.shopping_data,
        intent: 'shopping',
        copilot: { taskType: 'shopping', targetUrl, targetLabel: `Proceed to ${dest} →` },
        taskId: targetTaskId,
      });
    } else if (res.intent === 'grocery') {
      const cleanProd = cleanSwiggyQuery(res.query || text);
      const isFood = isSwiggyRestaurantFood(cleanProd);
      const targetUrl = resolveSwiggyOrderUrl(res.grocery_data?.order_url, cleanProd);
      const providerLabel = isFood ? 'Swiggy Food' : (res.grocery_data?.provider || 'Swiggy Instamart');
      const guidance = getGuidanceRedirectText(providerLabel, settings.uiLang);
      const defaultGrocReply = getAssistantReply('grocerySearched', settings.uiLang, { provider: providerLabel, item: cleanProd });
      const voiceSpeech = res.reply || defaultGrocReply;
      const displayName = cleanProd.replace(/\b\w/g, (c) => c.toUpperCase()) || (isFood ? 'Food' : 'Groceries');

      const resolvedGroceryData = res.grocery_data ? {
        ...res.grocery_data,
        provider: providerLabel,
        order_url: targetUrl,
        items: (res.grocery_data.items || []).map((it) => ({
          ...it,
          name: (isFood && (it.name?.toLowerCase().includes('order') || !it.name)) ? displayName : it.name,
          url: resolveSwiggyOrderUrl(it.url, it.search_query || it.name || cleanProd),
        })),
      } : {
        provider: providerLabel,
        items: [
          {
            name: displayName,
            price: 'Open Swiggy to see prices',
            url: targetUrl,
            source: 'Open Swiggy to see prices',
          },
        ],
        total: '',
        order_url: targetUrl,
        is_demo: true,
      };

      reply(`${voiceSpeech} ${guidance}`, {
        grocery: resolvedGroceryData,
        intent: 'grocery',
        copilot: { taskType: 'grocery', targetUrl, targetLabel: `Open ${providerLabel} →` },
        taskId: targetTaskId,
      });
    } else if (res.intent === 'movie') {
      const targetUrl = res.movie_data?.booking_url || 'https://in.bookmyshow.com';
      const guidance = getGuidanceRedirectText('BookMyShow', settings.uiLang);
      const defaultMovieReply = getAssistantReply('movieReady', settings.uiLang);
      reply(res.reply ? `${res.reply} ${guidance}` : `${defaultMovieReply} ${guidance}`, {
        movie: res.movie_data,
        intent: 'movie',
        copilot: { taskType: 'movie', targetUrl, targetLabel: 'Open BookMyShow →' },
        taskId: targetTaskId,
      });
    } else if (res.intent === 'reminder') {
      reply(getAssistantReply('medicineReminderSet', settings.uiLang), { taskId: targetTaskId });
      if ('wakeLock' in navigator) navigator.wakeLock.request('screen').catch(() => {});
      setTimeout(() => reply(getAssistantReply('didYouTakeMedicine', settings.uiLang), { taskId: targetTaskId }), 10000);
    }
  }, [
    attachedImage, settings, mode, awaitingPhoneFor, pendingUpi, understand,
    memories, addMessage, reply, upsertMemory, resetFlow, handleUpiFlow, activeTaskId, messages,
  ]);

  const [landingVoiceCommand, setLandingVoiceCommand] = useState('');

  const handleGlobalVoiceResult = useCallback((spokenText) => {
    if (!spokenText) return;
    const lower = spokenText.toLowerCase().trim();

    // 1. Landing Page Voice Commands (when not logged in)
    if (!activeUser) {
      if (authView === 'onboarding') return;

      const wakeRes = detectWakeWord(spokenText, settings.wakeWord);
      const effectiveText = (wakeRes.detected && wakeRes.command ? wakeRes.command : spokenText).toLowerCase().trim();

      // Check language voice triggers
      const matchedLang = LANDING_LANGUAGES.find((l) =>
        l.voiceTriggers.some((trig) => effectiveText.includes(trig)) || effectiveText === l.id
      );
      if (matchedLang) {
        handleGlobalSelectLanguage(matchedLang);
        return;
      }

      // Voice Register command
      if (/\b(register|sign up|signup|create account|nayi id|shuru karo|start|account banao|khata banao)\b/i.test(effectiveText)) {
        setAuthView('onboarding');
        const ack = settings.uiLang === 'en' ? 'Starting registration.' : 'Registration shuru kar rahe hain.';
        speak(ack, settings.lang || 'hi-IN');
        return;
      }

      // Voice Login command: "login", "log in", "signin", "login karo", "kholo", "guest login", "demo login"
      if (/\b(login|log in|signin|sign in|kholo|open account|open dashboard|enter|dashboard|guest|demo|shuru)\b/i.test(effectiveText)) {
        const users = loadUsers();
        const user = users[0] || upsertUser({
          id: 'user_demo',
          name: 'Bharat User',
          phone: '9876543210',
          email: 'demo@voiceok.in',
          authMethod: 'voice_instant',
        });
        setActiveUserId(user.id);
        setActiveUser(user);
        setJustRegistered(false);
        const welcome = getAssistantReply('welcomeDashboard', settings.uiLang, { name: user.name });
        speak(welcome, settings.lang || 'hi-IN');
        return;
      }

      // 10-digit mobile number spoken
      const digits = effectiveText.replace(/\D/g, '');
      if (digits.length >= 10) {
        const phone10 = digits.slice(-10);
        const users = loadUsers();
        let user = users.find((u) => u.phone && u.phone.includes(phone10));
        if (!user) {
          user = upsertUser({
            id: `user_${Date.now()}`,
            name: `User ${phone10.slice(-4)}`,
            phone: phone10,
            email: `${phone10}@voiceok.local`,
            authMethod: 'voice_phone',
          });
        }
        setActiveUserId(user.id);
        setActiveUser(user);
        setJustRegistered(false);
        const welcome = getAssistantReply('welcomeDashboard', settings.uiLang, { name: user.name });
        speak(welcome, settings.lang || 'hi-IN');
        return;
      }

      // Spoken name login
      const cleanName = effectiveText
        .replace(/\d+/g, '')
        .replace(/\b(mera|naam|name|hai|is|my|login|karo|bhai|ji|shree|mr|ms|number|phone|mobile|please)\b/gi, '')
        .trim();
      if (cleanName && cleanName.length >= 2) {
        const users = loadUsers();
        const matched = users.find((u) => u.name && u.name.toLowerCase().includes(cleanName.toLowerCase()));
        if (matched) {
          setActiveUserId(matched.id);
          setActiveUser(matched);
          setJustRegistered(false);
          const welcome = getAssistantReply('welcomeDashboard', settings.uiLang, { name: matched.name });
          speak(welcome, settings.lang || 'hi-IN');
          return;
        }
      }

      activateAwakeWindow(25000);
      setLandingVoiceCommand({ cmd: 'text', text: effectiveText, ts: Date.now() });
      return;
    }

    // 2. Logged-in: Direct speech execution from the Voice Button (NO keyword like "Dost" needed!)
    // Clean any optional wake word if spoken, but it is 100% optional
    const wakeResult = detectWakeWord(spokenText, settings.wakeWord);
    const cleanCommand = (wakeResult.detected && wakeResult.command ? wakeResult.command : spokenText).trim();
    const cmdLower = cleanCommand.toLowerCase();

    // 2.1 Modal Control: If Camera is Open
    if (cameraOpen) {
      if (/\b(capture|click|photo lo|khincho|snap|shoot|take photo|photo theeyi|padam edu|photo thegi|photo ghya)\b/i.test(cmdLower)) {
        capturePhoto();
        speak('Photo capture kar li gayi hai.', settings.lang);
        return;
      }
      if (/\b(close|cancel|band karo|hatao|back|peeche|mooyu|moodu|muchu|band kara|vaddu|vendaam|beda|nako)\b/i.test(cmdLower)) {
        closeCamera();
        speak('Camera band kar diya.', settings.lang);
        return;
      }
    }

    // 2.2 Modal Control: If Personalization / Memory Modal is Open
    if (showPersonalization) {
      if (/\b(close|cancel|band karo|hatao|back|peeche|theek hai|done|mooyu|moodu|muchu|band kara|sare|sari|haudu|ho)\b/i.test(cmdLower)) {
        setShowPersonalization(false);
        speak('Settings band kar diya.', settings.lang);
        return;
      }
    }

    // 2.3 Modal Control: If Pending UPI Payment Confirmation is Open
    if (pendingUpi) {
      if (/\b(haan|ha|yes|ok|confirm|bhejo|pay karo|proceed|send|avunu|sare|aam|sari|haudu|ho|pampu|anuppu|kaluhisu|pathva)\b/i.test(cmdLower)) {
        const upiData = { contact: pendingUpi.contact, amount: pendingUpi.amount };
        setReadyUpi(upiData);
        setPendingUpi(null);
        const guidance = getGuidanceRedirectText('UPI App', settings.uiLang);
        reply(`Theek hai, payment button taiyaar hai. ${guidance}`, { upi: upiData, taskId: 'upi' });
        return;
      }
      if (/\b(nahi|no|cancel|radd karo|band karo|mat bhejo|stop|vaddu|kadu|vendaam|beda|nako)\b/i.test(cmdLower)) {
        setPendingUpi(null);
        reply('Payment cancel kar diya gaya.', { taskId: 'upi' });
        return;
      }
    }

    // 2.4 Remove Attached Photo
    if (/\b(remove image|delete photo|photo hatao|image hatao|cancel photo|photo theeyi)\b/i.test(cmdLower)) {
      setAttachedImage(null);
      speak('Attached photo hata di gayi.', settings.lang);
      return;
    }

    // 2.5 Voice Action: Logout
    if (/\b(logout|log out|sign out|signout|bahar jao|exit account|vidudala)\b/i.test(cmdLower)) {
      setActiveUserId(null);
      setActiveUser(null);
      setAuthView('get_started');
      speak('Aap logout ho gaye hain.', settings.lang);
      return;
    }

    // 2.6 Voice Action: Reset Flow / New Chat
    if (/\b(new chat|reset chat|naya chat|reset flow|naya conversation|clear chat|kotha chat|pudhiya chat|hosa chat|naveen chat)\b/i.test(cmdLower)) {
      resetFlow();
      speak('Naya conversation shuru kiya gaya.', settings.lang);
      return;
    }

    // 2.7 Voice Navigation: Return to Tasks Hub / Home
    if (/\b(home|tasks hub|tasks menu|menu|ghar|main menu|hub|go back|peeche|piche|back jao|dashboard|inti|illu|veedu|mane)\b/i.test(cmdLower)) {
      setActiveTaskId(null);
      setShowPersonalization(false);
      setCameraOpen(false);
      speak(settings.uiLang === 'en' ? 'Back to Tasks Hub.' : 'Tasks Hub par aa gaye hain.', settings.lang);
      return;
    }

    // 2.8 Voice Navigation: Switch to Specific Tasks
    // General Chat & AI Assistant
    if (/^(open |go to )?(general|general chat|ai|ai chat|general section|chitchat)( kholo| jao| open cheyyi| open pannu| open maadi| ughada)?$/i.test(cmdLower)) {
      setActiveTaskId('general');
      speak(settings.uiLang === 'en' ? 'Opened General Chat.' : 'General Chat khol diya hai. Aap kuch bhi poochh sakte hain.', settings.lang);
      return;
    }

    // Shopping & Price Comparison
    if (/^(open |go to )?(shopping|price comparison|compare deals|kharidari|shopping section|deals section)( kholo| jao| open cheyyi| open pannu| open maadi| ughada)?$/i.test(cmdLower)) {
      setActiveTaskId('shopping');
      speak(settings.uiLang === 'en' ? 'Opened Shopping & Price Comparison.' : 'Price comparison section khol diya hai. Kaunsa product search karna hai?', settings.lang);
      return;
    }

    // Swiggy Grocery & Food Delivery
    if (/^(open |go to )?(swiggy|grocery|groceries|food|khana|ration|swiggy section|grocery section)( kholo| jao| open cheyyi| open pannu| open maadi| ughada)?$/i.test(cmdLower)) {
      setActiveTaskId('grocery');
      speak(settings.uiLang === 'en' ? 'Opened Swiggy Instamart.' : 'Swiggy Instamart section khol diya hai. Kya mangwana hai?', settings.lang);
      return;
    }

    // Movie Tickets & Showtimes
    if (/^(open |go to )?(movie|movies|cinema|tickets|theatre|film|movie section|cinema section)( kholo| jao| open cheyyi| open pannu| open maadi| ughada)?$/i.test(cmdLower)) {
      setActiveTaskId('movie');
      speak(settings.uiLang === 'en' ? 'Opened Movie Tickets.' : 'Movie tickets section khol diya hai. Kaunsi movie dekhni hai?', settings.lang);
      return;
    }

    // Hands-Free UPI Payments
    if (/^(open |go to )?(upi|upi payments|payment|paise bhejo|transfer|upi section)( kholo| jao| open cheyyi| open pannu| open maadi| ughada)?$/i.test(cmdLower)) {
      setActiveTaskId('upi');
      speak(settings.uiLang === 'en' ? 'Opened UPI Payments.' : 'UPI Payments section khol diya hai. Kisko paise bhejne hain?', settings.lang);
      return;
    }

    // YouTube Music & Entertainment
    if (/^(open |go to )?(youtube|music|gaana|songs|video|youtube section)( kholo| jao| open cheyyi| open pannu| open maadi| ughada)?$/i.test(cmdLower)) {
      setActiveTaskId('youtube');
      speak(settings.uiLang === 'en' ? 'Opened YouTube Music.' : 'YouTube Music section khol diya hai. Kaunsa gaana sunna hai?', settings.lang);
      return;
    }

    // WhatsApp Messaging
    if (/^(open |go to )?(whatsapp|message|messaging|chat|whatsapp section)( kholo| jao| open cheyyi| open pannu| open maadi| ughada)?$/i.test(cmdLower)) {
      setActiveTaskId('whatsapp');
      speak(settings.uiLang === 'en' ? 'Opened WhatsApp Messaging.' : 'WhatsApp messaging section khol diya hai. Kisko message bhejna hai?', settings.lang);
      return;
    }

    // All Tasks Combined Chat
    if (/^(open |go to )?(all tasks|all chat|combined chat|sab tasks|pura chat)( kholo| jao| open cheyyi| open pannu| open maadi| ughada)?$/i.test(cmdLower)) {
      setActiveTaskId('all');
      speak(settings.uiLang === 'en' ? 'Opened All Tasks Chat.' : 'All Tasks Chat khol diya hai.', settings.lang);
      return;
    }

    // Open Camera by Voice
    if (/^(open |go to )?(camera|photo|scanner|bill scan|scanner section)( kholo| jao| open cheyyi| open pannu| open maadi| ughada)?$/i.test(cmdLower)) {
      openCamera();
      speak(settings.uiLang === 'en' ? 'Camera opened. Say capture to take a photo.' : "Camera khol diya hai. 'Capture' ya 'Photo lo' boliye.", settings.lang);
      return;
    }

    // Voice Action: Change Settings / Open Personalization
    if (/\b(setting|settings|personalization|memory|bhasha|language|contacts dekhna)\b/i.test(cmdLower)) {
      setShowPersonalization(true);
      speak('Personalization settings khol diya hai. Yahan se aap bhasha aur contacts badal sakte hain.', settings.lang);
      return;
    }

    // Voice Action: Close modals
    if (/\b(close settings|close modal|band karo|hatao)\b/i.test(cmdLower)) {
      setShowPersonalization(false);
      setCameraOpen(false);
      setPickerContacts(null);
      setPendingUpi(null);
      speak('Band kar diya.', settings.lang);
      return;
    }

    // 2.9 Spoken Language Switch
    if (/\b(switch to english|english mein bolo|english lo chepu|english lo cheppu|englishil pesu|english bhasha|speak in english|english please)\b/i.test(cmdLower)) {
      setSettings((prev) => {
        const next = { ...prev, lang: 'en-IN', uiLang: 'en' };
        saveSettings(next, userId);
        localStorage.setItem('voiceok_preferred_lang', 'en');
        return next;
      });
      speak('Language switched to Indian English.', 'en-IN');
      return;
    }
    if (/\b(switch to hindi|hindi mein bolo|hindi lo chepu|hindi bhasha|speak in hindi)\b/i.test(cmdLower)) {
      setSettings((prev) => {
        const next = { ...prev, lang: 'hi-IN', uiLang: 'hi' };
        saveSettings(next, userId);
        localStorage.setItem('voiceok_preferred_lang', 'hi');
        return next;
      });
      speak('Ab main Hindi mein baat karunga.', 'hi-IN');
      return;
    }
    if (/\b(switch to hinglish|hinglish mein bolo|hinglish bhasha)\b/i.test(cmdLower)) {
      setSettings((prev) => {
        const next = { ...prev, lang: 'hi-IN', uiLang: 'hinglish' };
        saveSettings(next, userId);
        localStorage.setItem('voiceok_preferred_lang', 'hinglish');
        return next;
      });
      speak('Haan, ab Hinglish mein baat karenge.', 'hi-IN');
      return;
    }
    if (/\b(switch to telugu|telugu lo matladu|telugu lo chepu|telugu lo cheppu|telugu mein bolo|telugu bhasha|speak in telugu)\b/i.test(cmdLower)) {
      setSettings((prev) => {
        const next = { ...prev, lang: 'te-IN', uiLang: 'te' };
        saveSettings(next, userId);
        localStorage.setItem('voiceok_preferred_lang', 'te');
        return next;
      });
      speak('ఇప్పుడు నేను తెలుగులో మాట్లాడతాను.', 'te-IN');
      return;
    }
    if (/\b(switch to tenglish|tenglish lo matladu|tenglish)\b/i.test(cmdLower)) {
      setSettings((prev) => {
        const next = { ...prev, lang: 'te-IN', uiLang: 'tenglish' };
        saveSettings(next, userId);
        localStorage.setItem('voiceok_preferred_lang', 'tenglish');
        return next;
      });
      speak('Ippudu nenu Tenglish lo matladutanu.', 'te-IN');
      return;
    }
    if (/\b(switch to tamil|tamilil pesu|tamilil sollu|tamil mein bolo|tamil bhasha|speak in tamil)\b/i.test(cmdLower)) {
      setSettings((prev) => {
        const next = { ...prev, lang: 'ta-IN', uiLang: 'ta' };
        saveSettings(next, userId);
        localStorage.setItem('voiceok_preferred_lang', 'ta');
        return next;
      });
      speak('இப்போது நான் தமிழில் பேசுவேன்.', 'ta-IN');
      return;
    }
    if (/\b(switch to tanglish|tanglish-la pesu|tanglish)\b/i.test(cmdLower)) {
      setSettings((prev) => {
        const next = { ...prev, lang: 'ta-IN', uiLang: 'tanglish' };
        saveSettings(next, userId);
        localStorage.setItem('voiceok_preferred_lang', 'tanglish');
        return next;
      });
      speak('Ippo naan Tanglish-la pesuren.', 'ta-IN');
      return;
    }
    if (/\b(switch to kannada|kannadadalli mathadi|kannada mein bolo|kannada bhasha|speak in kannada)\b/i.test(cmdLower)) {
      setSettings((prev) => {
        const next = { ...prev, lang: 'kn-IN', uiLang: 'kn' };
        saveSettings(next, userId);
        localStorage.setItem('voiceok_preferred_lang', 'kn');
        return next;
      });
      speak('ಈಗ ನಾನು ಕನ್ನಡದಲ್ಲಿ ಮಾತನಾಡುತ್ತೇನೆ.', 'kn-IN');
      return;
    }
    if (/\b(switch to kanglish|kanglish-nalli mathadi|kanglish)\b/i.test(cmdLower)) {
      setSettings((prev) => {
        const next = { ...prev, lang: 'kn-IN', uiLang: 'kanglish' };
        saveSettings(next, userId);
        localStorage.setItem('voiceok_preferred_lang', 'kanglish');
        return next;
      });
      speak('Eega naanu Kanglish nalli mathaduthene.', 'kn-IN');
      return;
    }
    if (/\b(switch to marathi|marathit bola|marathi mein bolo|marathi bhasha|speak in marathi)\b/i.test(cmdLower)) {
      setSettings((prev) => {
        const next = { ...prev, lang: 'mr-IN', uiLang: 'mr' };
        saveSettings(next, userId);
        localStorage.setItem('voiceok_preferred_lang', 'mr');
        return next;
      });
      speak('आता मी मराठीत बोलेन.', 'mr-IN');
      return;
    }

    // If user only said the name (e.g. "Dost") without any task
    if (wakeResult.detected && !wakeResult.command) {
      const ack = getWakeAcknowledgment(settings.wakeWord, settings.uiLang);
      speak(ack, settings.lang);
      return;
    }

    // Execute task directly without keyword!
    processText(cleanCommand);
  }, [
    activeUser, authView, isAwake, mode, settings.wakeWord, settings.lang, settings.uiLang,
    speak, resetFlow, processText, activateAwakeWindow, cameraOpen, closeCamera, capturePhoto,
    openCamera, showPersonalization, pendingUpi, attachedImage, userId, reply
  ]);

  const { supported, listening, transcript, error, start, stop } = useSpeechIn({
    lang: settings.lang || 'hi-IN',
    onResult: handleGlobalVoiceResult,
    alwaysListen: isAwake,
  });

  const micState = processing ? 'processing' : listening ? 'listening' : 'idle';

  const wakeWordName = (settings.wakeWord && settings.wakeWord.toLowerCase() !== 'dost')
    ? settings.wakeWord
    : 'voiceOK';

  const voicePillLabel = !listening
    ? 'Voice Muted (Tap to Listen)'
    : isAwake
    ? (transcript ? `"${transcript}"` : `✨ ${wakeWordName} Awake (Listening...)`)
    : (transcript ? `👂 Heard: "${transcript}"` : `👂 Listening for "${wakeWordName}"`);

  const voicePillDotClass = `voice-pill-dot ${listening ? (isAwake ? 'active' : 'passive') : ''}`;

  const handleToggleVoicePill = useCallback(() => {
    if (listening || isAwake) {
      stop();
      setIsAwake(false);
    } else {
      activateAwakeWindow(25000);
      start();
    }
  }, [listening, isAwake, stop, start, activateAwakeWindow]);

  if (!activeUser) {
    if (authView === 'onboarding') {
      return (
        <OnboardingFlow
          initialLangId={selectedLangId}
          onBack={() => setAuthView('get_started')}
          onComplete={(user) => {
            setActiveUser(user);
            setJustRegistered(true);
          }}
        />
      );
    }
    return (
      <>
        <GetStarted
          initialShowLogin={currentPath === '/login'}
          onLanguageChange={handleGlobalSelectLanguage}
          onRegister={(langId) => {
            if (langId) setSelectedLangId(langId);
            setAuthView('onboarding');
          }}
          onLogin={(user) => {
            setJustRegistered(false);
            setActiveUser(user);
          }}
          voiceCommand={landingVoiceCommand}
          onToggleVoice={handleToggleVoicePill}
          isVoiceListening={listening}
        />
        {/* Floating Hands-Free Voice Status Pill on Landing Page */}
        <button
          type="button"
          className="global-voice-pill"
          onClick={handleToggleVoicePill}
          title={listening ? "Listening... Tap to stop" : "Tap to activate voice"}
          style={{
            cursor: 'pointer',
            border: listening ? '1.5px solid #16a34a' : '1.5px solid var(--accent-primary)',
            background: listening ? 'var(--confirm-bg, #f0fdf4)' : 'var(--bg-surface)',
          }}
        >
          <div className={voicePillDotClass} />
          <span>{voicePillLabel}</span>
          <div className="voice-pill-toggle">
            {listening ? <Square size={12} fill="currentColor" /> : <Mic size={14} />}
          </div>
        </button>
      </>
    );
  }

  // 1. Task Hub Launcher View (When user is logged in and no specific task is opened)
  if (activeTaskId === null) {
    return (
      <div className="tasks-hub-screen" style={{ minHeight: '100vh', background: 'var(--bg-canvas)' }}>
        <TasksHub
          userName={activeUser.name || 'User'}
          currentLang={settings.uiLang || selectedLangId}
          onSelectLanguage={handleGlobalSelectLanguage}
          onSelectTask={(taskId, initialPrompt) => {
            setActiveTaskId(taskId);
            if (initialPrompt) {
              setTimeout(() => processText(initialPrompt), 120);
            }
          }}
          onOpenSettings={() => setShowPersonalization(true)}
          onLogout={() => {
            setActiveUserId(null);
            setActiveUser(null);
            setAuthView('get_started');
          }}
          listening={listening}
          isAwake={isAwake}
          wakeWord={settings.wakeWord}
          onToggleVoice={handleToggleVoicePill}
          onOpenVoiceMode={() => {
            setActiveTaskId('all');
            setMode('voice');
            activateAwakeWindow(20000);
            if (!listening) start();
            speak(`Haan, main sun raha hoon. Boliye!`, settings.lang);
          }}
          onStartTour={startTour}
          taskMessageCounts={taskMessageCounts}
        />

        {showPersonalization && (
          <PersonalizationModal
            settings={settings}
            memories={memories}
            memorySummary={memorySummary}
            onSaveSettings={(next) => { setSettings(next); saveSettings(next, userId); }}
            onImportContacts={(incoming) => setMemories((prev) => mergeContacts(prev, incoming))}
            onDeleteMemory={(id) => setMemories((prev) => prev.filter((m) => m.id !== id))}
            onClearHistory={() => { setMessages([]); saveHistory([], userId); setMemorySummary(''); saveMemorySummary('', userId); }}
            onClose={() => setShowPersonalization(false)}
            onStartTour={startTour}
          />
        )}

        {/* Floating Hands-Free Voice Status Pill on Tasks Hub */}
        <button
          type="button"
          className="global-voice-pill"
          onClick={handleToggleVoicePill}
          title={listening ? "Listening... Tap to stop" : "Tap to speak in Tasks Hub"}
          style={{
            cursor: 'pointer',
            border: listening ? '1.5px solid #16a34a' : '1.5px solid var(--accent-primary)',
            background: listening ? 'var(--confirm-bg, #f0fdf4)' : 'var(--bg-surface)',
          }}
        >
          <div className={voicePillDotClass} />
          <span>{voicePillLabel}</span>
          <div className="voice-pill-toggle">
            {listening ? <Square size={12} fill="currentColor" /> : <Mic size={14} />}
          </div>
        </button>
      </div>
    );
  }

  const currentTask = TASK_DEFINITIONS.find((t) => t.id === activeTaskId);
  const displayedMessages = activeTaskId === 'all'
    ? messages
    : messages.filter((m) => m.taskId === activeTaskId);
  const ui = getUiStrings(settings.uiLang || selectedLangId || 'en');

  return (
    <div className="voiceok-app-shell">
      {/* Hidden File Input for Image Attachment */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => setAttachedImage(reader.result);
          reader.readAsDataURL(file);
          e.target.value = '';
        }}
      />

      {/* Modern Warm Stone Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <h2>
            <Radio size={20} color="var(--accent-primary)" />
            {settings.wakeWord && settings.wakeWord.toLowerCase() !== 'dost'
              ? (settings.wakeWord.toLowerCase() === 'voiceok' ? 'voiceOK' : settings.wakeWord)
              : 'voiceOK'}
          </h2>
          <button
            id="tour-hub"
            type="button"
            className="sidebar-new-btn"
            onClick={() => setActiveTaskId(null)}
            title={ui.sidebar?.hubBtn || 'Hub'}
          >
            <LayoutGrid size={14} /> {ui.sidebar?.hubBtn || 'Hub'}
          </button>
        </div>

        {/* Task Switcher Section in Sidebar */}
        <div id="tour-categories" className="sidebar-section">
          <p className="sidebar-title">{ui.sidebar?.categoriesTitle || 'Task Categories'}</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {TASK_DEFINITIONS.map((task) => {
              const Icon = task.icon;
              const isActive = activeTaskId === task.id;
              const count = taskMessageCounts[task.id] || 0;
              const taskUi = ui.hub?.tasks?.[task.id] || {};
              const taskName = taskUi.name || task.name || task.title;
              const taskTitle = taskUi.title || task.title;
              return (
                <button
                  key={task.id}
                  type="button"
                  className={`sidebar-task-btn ${isActive ? 'active' : ''}`}
                  onClick={() => setActiveTaskId(task.id)}
                  title={taskTitle}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '8px 10px',
                    borderRadius: 'var(--radius-sm)',
                    background: isActive ? 'var(--accent-primary)' : 'transparent',
                    border: `1px solid ${isActive ? 'var(--accent-border)' : 'transparent'}`,
                    color: isActive ? '#1b1914' : '#fbf9f4',
                    fontWeight: isActive ? 700 : 500,
                    fontSize: '0.84rem',
                    textAlign: 'left',
                    cursor: 'pointer',
                    width: '100%',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <Icon size={16} color={isActive ? '#1b1914' : task.iconColor} />
                  <span style={{
                    flex: 1,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    color: isActive ? '#1b1914' : '#fbf9f4',
                    fontSize: '0.84rem',
                    fontWeight: isActive ? 700 : 500,
                  }}>
                    {taskName}
                  </span>
                  {count > 0 && (
                    <span style={{
                      fontSize: '0.68rem',
                      fontWeight: 700,
                      padding: '1px 6px',
                      borderRadius: 'var(--radius-full)',
                      background: isActive ? '#1b1914' : 'rgba(255, 255, 255, 0.15)',
                      color: isActive ? '#f5b800' : '#fbf9f4',
                      border: '1px solid var(--border-subtle)',
                    }}>
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="sidebar-section">
          <p className="sidebar-title">{ui.sidebar?.savedMemory || 'Saved Contacts'} ({memories.length})</p>
          {memories.length === 0 ? (
            <div style={{ fontSize: '0.82rem', color: '#8a8273', padding: '6px 4px' }}>
              {ui.sidebar?.noSavedContacts || 'No saved contacts yet.'}
            </div>
          ) : (
            memories.slice(0, 6).map((m) => (
              <div key={m.id} className="sidebar-item">
                <span style={{ fontWeight: 600 }}>{m.label}</span>
                <span style={{ fontSize: '0.8rem', opacity: 0.8 }}>{m.phone}</span>
              </div>
            ))
          )}
        </div>

        <div className="sidebar-footer">
          <button id="tour-personalization" type="button" className="btn-primary" onClick={() => setShowPersonalization(true)}>
            <Settings size={16} /> {ui.sidebar?.personalizationBtn || 'Personalization & Memory'}
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={startTour}
            style={{ width: '100%', marginBottom: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: '0.84rem' }}
            title={ui.sidebar?.tourBtn || 'Guided Tour'}
          >
            <Compass size={14} /> {ui.sidebar?.tourBtn || 'Guided Tour'}
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              setActiveUserId(null);
              setActiveUser(null);
              setAuthView('get_started');
            }}
          >
            <LogOut size={16} /> {ui.sidebar?.logoutBtn || 'Logout'} ({activeUser.name})
          </button>
        </div>
      </aside>

      {/* Main Chat Interface for the Selected Task */}
      <div className="chat-main">
        {/* Preferred Language Bar across Top of Chat Workspace */}
        <LanguageSelector
          currentLang={settings.uiLang || selectedLangId}
          onSelectLanguage={handleGlobalSelectLanguage}
        />

        <BrowserNotice />
        {error === 'denied' && (
          <div className="banner banner-error">Mic permission denied. Please allow microphone access in your browser address bar.</div>
        )}
        {error === 'network' && (
          <div className="banner banner-warn">Speech service network issue. Please check your internet or type your message in the box below.</div>
        )}
        {error === 'insecure' && (
          <div className="banner banner-warn">Microphone requires a secure origin. When using Docker, open <strong>http://localhost:3000</strong> instead of an IP address.</div>
        )}
        {error === 'no-mic' && (
          <div className="banner banner-warn">No microphone detected. Please plug in a microphone or type below.</div>
        )}

        <header className="chat-topbar" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setActiveTaskId(null)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 12px', fontSize: '0.82rem' }}
              title={ui.chat?.allTasks || 'All Tasks'}
            >
              <ArrowLeft size={15} />
              <span>{ui.chat?.allTasks || 'All Tasks'}</span>
            </button>

            <button
              type="button"
              id="topbar-tour-btn"
              className="btn-secondary"
              onClick={startTour}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 11px', fontSize: '0.82rem' }}
              title={ui.chat?.tour || 'Tour'}
            >
              <Compass size={14} />
              <span>{ui.chat?.tour || 'Tour'}</span>
            </button>

            {currentTask && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontWeight: 700, fontSize: '0.98rem', color: 'var(--text-primary)' }}>
                  {ui.hub?.tasks?.[currentTask.id]?.title || currentTask.title}
                </span>
                <span style={{
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: 'var(--radius-full)',
                  background: currentTask.badgeBg,
                  color: currentTask.badgeColor,
                  border: `1px solid ${currentTask.badgeColor}33`,
                }}>
                  {ui.hub?.tasks?.[currentTask.id]?.badge || currentTask.badge}
                </span>
              </div>
            )}

            {displayedMessages.length > 0 && (
              <button
                type="button"
                className="btn-secondary"
                onClick={clearCurrentTaskHistory}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '5px 10px',
                  fontSize: '0.76rem',
                  color: 'var(--text-muted)',
                  borderRadius: 'var(--radius-sm)',
                }}
                title={activeTaskId === 'all' ? (ui.chat?.clearAllHistory || 'Clear All History') : (ui.chat?.clearHistory || 'Clear History')}
              >
                <Trash2 size={13} />
                <span>{activeTaskId === 'all' ? (ui.chat?.clearAllHistory || 'Clear All History') : (ui.chat?.clearHistory || 'Clear History')}</span>
              </button>
            )}
          </div>

          {/* Voice Assistant Status Pill */}
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 7,
            padding: '5px 14px',
            borderRadius: 'var(--radius-full, 9999px)',
            background: listening ? 'var(--accent-subtle, #fef9c3)' : 'var(--bg-canvas, #f4efe6)',
            border: `1.5px solid ${listening ? 'var(--accent-border, #fde047)' : 'var(--border-subtle, #dcd3c1)'}`,
            fontSize: '0.78rem',
            fontWeight: 700,
            color: listening ? '#854d0e' : 'var(--text-primary, #1b1914)',
            boxShadow: 'var(--shadow-xs)',
          }}>
            <Radio size={13} color={listening ? '#ef4444' : 'var(--text-muted)'} className={listening ? 'animate-pulse' : ''} />
            <span>{listening ? (ui.chat?.listening || 'Listening to you...') : (ui.chat?.voiceReady || 'Voice Assistant Ready')}</span>
          </div>

          {/* Quick Task Switcher Pills */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, overflowX: 'auto', maxWidth: 440, padding: '2px 0' }}>
            {TASK_DEFINITIONS.map((t) => {
              const pillName = ui.hub?.tasks?.[t.id]?.name || t.title.split(' ')[0];
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTaskId(t.id)}
                  style={{
                    fontSize: '0.74rem',
                    fontWeight: 600,
                    padding: '4px 9px',
                    borderRadius: 'var(--radius-full)',
                    background: activeTaskId === t.id ? 'var(--accent-primary)' : 'var(--bg-surface)',
                    color: activeTaskId === t.id ? 'var(--accent-foreground)' : 'var(--text-muted)',
                    border: `1px solid ${activeTaskId === t.id ? 'var(--accent-border)' : 'var(--border-subtle)'}`,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {pillName}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setActiveTaskId('all')}
              style={{
                fontSize: '0.74rem',
                fontWeight: 600,
                padding: '4px 9px',
                borderRadius: 'var(--radius-full)',
                background: activeTaskId === 'all' ? 'var(--accent-primary)' : 'var(--bg-surface)',
                color: activeTaskId === 'all' ? 'var(--accent-foreground)' : 'var(--text-muted)',
                border: '1px solid var(--border-subtle)',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {ui.chat?.allTasks || 'All'}
            </button>
          </div>
        </header>

        <main className="chat-thread">
          {displayedMessages.length === 0 ? (
            <div className="empty-chat" style={{ maxWidth: 520, margin: '30px auto', textAlign: 'center' }}>
              {currentTask ? (
                <>
                  <div style={{
                    width: 56,
                    height: 56,
                    borderRadius: 'var(--radius-md)',
                    background: currentTask.iconBg,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 16,
                  }}>
                    <currentTask.icon size={28} color={currentTask.iconColor} />
                  </div>
                  <h2 style={{ fontSize: '1.3rem', fontWeight: 700, margin: '0 0 8px 0' }}>
                    {ui.hub?.tasks?.[currentTask.id]?.title || currentTask.title}
                  </h2>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: 20 }}>
                    {ui.hub?.tasks?.[currentTask.id]?.desc || currentTask.description}
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center' }}>
                    <span style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--text-subtle)' }}>
                      {(ui.chat?.suggestionsTitle || 'SUGGESTED COMMANDS').toUpperCase()} (Tap Voice Button & Speak):
                    </span>
                    {currentTask.prompts.map((prompt, pIdx) => (
                      <button
                        key={pIdx}
                        type="button"
                        onClick={() => processText(prompt)}
                        style={{
                          fontSize: '0.82rem',
                          padding: '8px 16px',
                          borderRadius: 'var(--radius-full)',
                          background: 'var(--surface-overlay)',
                          border: '1px solid var(--border-subtle)',
                          color: 'var(--text-primary)',
                          cursor: 'pointer',
                          boxShadow: 'var(--shadow-sm)',
                        }}
                      >
                        "{prompt}"
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <div>
                  <h2 style={{ fontSize: '1.3rem', fontWeight: 800, margin: '0 0 6px 0', color: 'var(--text-primary)' }}>
                    {getVoiceButtonBanner(settings.uiLang).title}
                  </h2>
                  <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: 20 }}>
                    {getVoiceButtonBanner(settings.uiLang).desc}
                  </p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
                    {['Settings kholo', 'Swiggy se doodh mangwa do', 'iPhone 15 compare karo', 'Pushpa 2 ticket book karo', 'Ramesh ko 500 bhejo'].map((cmd, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => processText(cmd)}
                        style={{
                          fontSize: '0.8rem',
                          padding: '6px 14px',
                          borderRadius: 'var(--radius-full)',
                          background: 'var(--surface-overlay)',
                          border: '1px solid var(--border-subtle)',
                          color: 'var(--text-primary)',
                          cursor: 'pointer',
                        }}
                      >
                        "{cmd}"
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            displayedMessages.map((m) => (
              <ChatMessage key={m.id} message={m} wakeWord={settings.wakeWord && settings.wakeWord.toLowerCase() !== 'dost' ? settings.wakeWord : 'voiceOK'} />
            ))
          )}

          {readyUpi && <UpiLink contact={readyUpi.contact} amount={readyUpi.amount} onReset={resetFlow} />}
          {actionLink && (
            <div className="upi-card" style={{ marginTop: 14 }}>
              <a href={actionLink.url} target="_blank" rel="noreferrer" className="btn-primary">{actionLink.label}</a>
            </div>
          )}

          {/* ObsidianUI Animated Thinking Bar */}
          {processing && (
            <ThinkingStatus
              message={processingMode === 'image' ? 'Analyzing image...' : 'Thinking...'}
              isImage={processingMode === 'image'}
            />
          )}

          <div ref={chatEndRef} />
        </main>

        {caption && (
          <div style={{ padding: '0 20px 6px 20px' }}>
            <CaptionBar text={caption} />
          </div>
        )}

        {/* Task Contextual Prompt Chips Bar (Above Composer) */}
        {currentTask && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            overflowX: 'auto',
            padding: '6px 20px',
            borderTop: '1px solid var(--border-subtle)',
            background: 'var(--bg-canvas)',
          }}>
            <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
              QUICK PROMPTS:
            </span>
            {currentTask.prompts.map((p, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => processText(p)}
                style={{
                  fontSize: '0.75rem',
                  padding: '3px 10px',
                  borderRadius: 'var(--radius-full)',
                  background: 'var(--surface-overlay)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-primary)',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                {p}
              </button>
            ))}
          </div>
        )}

        {/* Unified Composer Box with Left Camera, Middle Square Voice Button, Right Attachments */}
        <ChatComposer
          onSubmit={processText}
          onStop={handleStop}
          processing={processing}
          attachedImage={attachedImage}
          onRemoveImage={() => setAttachedImage(null)}
          onAttachClick={() => fileInputRef.current?.click()}
          onCameraClick={openCamera}
          listening={listening}
          onMicClick={() => {
            if (listening) {
              stop();
              setIsAwake(false);
            } else {
              activateAwakeWindow(30000);
              start();
            }
          }}
          micSupported={supported}
          transcript={transcript}
        />
      </div>

      {/* Right Side Panel: Transcript & Intent */}
      <aside className="side-panel">
        <TranscriptPanel items={displayedMessages.filter((m) => m.role === 'user').map((m) => m.text).slice(-10)} />
        <IntentPanel intent={lastIntent} />
      </aside>

      {/* Interactive Flow Modals */}
      {pickerContacts && (
        <ContactPicker
          contacts={pickerContacts.list}
          onSelect={(c) => {
            const amt = pickerContacts.amount;
            setPickerContacts(null);
            handleUpiFlow(c, amt);
          }}
          onCancel={() => setPickerContacts(null)}
        />
      )}

      {pendingUpi && (
        <ConfirmModal
          contactName={pendingUpi.contact.name}
          amount={pendingUpi.amount}
          warning={pendingUpi.warning}
          onConfirm={() => {
            const upiData = { contact: pendingUpi.contact, amount: pendingUpi.amount };
            setReadyUpi(upiData);
            setPendingUpi(null);
            reply(getAssistantReply('paymentReady', settings.uiLang), { upi: upiData });
          }}
          onCancel={() => {
            setPendingUpi(null);
            reply(getAssistantReply('paymentCancelled', settings.uiLang));
          }}
        />
      )}

      {cameraOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Camera size={20} color="var(--accent-primary)" />
                Camera
              </h2>
              <button
                type="button"
                className="toolbar-icon-btn"
                onClick={closeCamera}
                title="Close camera"
              >
                <X size={18} />
              </button>
            </div>
            <video ref={videoRef} autoPlay playsInline style={{ width: '100%', borderRadius: 12, border: '1px solid var(--border-subtle)' }} />
            <div className="modal-actions-row" style={{ justifyContent: 'center', marginTop: 16 }}>
              <button type="button" className="btn-confirm" onClick={capturePhoto}>
                <Camera size={16} /> Capture Photo
              </button>
              <button type="button" className="btn-cancel" onClick={closeCamera}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {showPersonalization && (
        <PersonalizationModal
          settings={settings}
          memories={memories}
          memorySummary={memorySummary}
          onSaveSettings={(next) => { setSettings(next); saveSettings(next, userId); }}
          onImportContacts={(incoming) => setMemories((prev) => mergeContacts(prev, incoming))}
          onDeleteMemory={(id) => setMemories((prev) => prev.filter((m) => m.id !== id))}
          onClearHistory={() => { setMessages([]); saveHistory([], userId); setMemorySummary(''); saveMemorySummary('', userId); }}
          onClose={() => setShowPersonalization(false)}
          onStartTour={startTour}
        />
      )}
    </div>
  );
}
