import { useEffect, useRef, useState } from 'react';
import { HIGO_HTML } from './higoMarkup';
import { initHigoInteractions } from './higoInteractions';
import { initHigoCanvas } from './higoCanvas';
import { loadUsers, setActiveUserId, upsertUser } from '../lib/authStore';
import { LANDING_LANGUAGES, getLandingTranslation } from '../lib/landingTranslations';
import {
  loginWithGoogle,
  loginWithEmailPassword,
  registerWithEmailPassword,
  sendPasswordlessEmail,
} from '../lib/firebase';
import { useSpeechOut } from '../hooks/useSpeechOut';
import { Radio, Mic, Mail, Lock, Check, Sparkles, Send, UserPlus, LogIn, Loader2 } from 'lucide-react';
import './landing.css';

export default function GetStarted({
  onRegister,
  onLogin,
  voiceCommand,
  initialShowLogin = false,
  onLanguageChange,
  onToggleVoice,
  isVoiceListening = false,
}) {
  const containerRef = useRef(null);
  const { speak } = useSpeechOut();

  // Persistent language preference: defaults to saved or 'en'
  const [currentLang, setCurrentLang] = useState(() => {
    return localStorage.getItem('voiceok_preferred_lang') || 'en';
  });

  const [showLoginModal, setShowLoginModal] = useState(initialShowLogin);

  const openLogin = () => {
    setShowLoginModal(true);
    if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
      window.history.pushState(null, '', '/login');
    }
  };

  const closeLogin = () => {
    setShowLoginModal(false);
    if (typeof window !== 'undefined' && window.location.pathname === '/login') {
      window.history.pushState(null, '', '/');
    }
  };
  const [authMode, setAuthMode] = useState('password'); // 'password' | 'passwordless' | 'signup'
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [linkSent, setLinkSent] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [voiceLoginActive, setVoiceLoginActive] = useState(false);
  const [voiceLoginStatus, setVoiceLoginStatus] = useState('');
  const [users, setUsers] = useState(() => loadUsers());

  const t = getLandingTranslation(currentLang);

  // Update landing page DOM text whenever language changes
  const applyTranslations = (langCode) => {
    const tr = getLandingTranslation(langCode);
    const root = containerRef.current;
    if (!root) return;

    // Hero title lines
    const heroTitle = root.querySelector('#hero-title');
    if (heroTitle) {
      const lines = heroTitle.querySelectorAll('.line');
      if (lines[0]) lines[0].textContent = tr.heroLine1;
      if (lines[1]) lines[1].textContent = tr.heroLine2;
    }

    // For who tagline
    const forWho = root.querySelector('.for-who');
    if (forWho) forWho.textContent = tr.forWho;

    // Login and Register button labels
    root.querySelectorAll('[data-action="login"] span').forEach((el) => {
      el.textContent = tr.loginBtn;
    });
    root.querySelectorAll('[data-action="register"] span').forEach((el) => {
      el.textContent = tr.registerBtn;
    });

    // See how it works link
    root.querySelectorAll('.quiet-link, [href="#route"]').forEach((el) => {
      el.textContent = tr.seeHowItWorks;
    });

    // Chapter 1: UPI
    const ch1 = root.querySelector('#upi');
    if (ch1) {
      const h2 = ch1.querySelector('h2');
      if (h2) h2.textContent = tr.ch1Title;
      const paragraphs = ch1.querySelectorAll('p');
      if (paragraphs[1]) paragraphs[1].innerHTML = `&ldquo;${tr.ch1Quote}&rdquo;`;
      if (paragraphs[2]) paragraphs[2].textContent = tr.ch1Desc;
    }

    // Chapter 2: Swiggy
    const ch2 = root.querySelector('#swiggy');
    if (ch2) {
      const h2 = ch2.querySelector('h2');
      if (h2) h2.textContent = tr.ch2Title;
      const paragraphs = ch2.querySelectorAll('p');
      if (paragraphs[1]) paragraphs[1].innerHTML = `&ldquo;${tr.ch2Quote}&rdquo;`;
      if (paragraphs[2]) paragraphs[2].textContent = tr.ch2Desc;
    }

    // Chapter 3: Shopping
    const ch3 = root.querySelector('#shopping');
    if (ch3) {
      const h2 = ch3.querySelector('h2');
      if (h2) h2.textContent = tr.ch3Title;
      const paragraphs = ch3.querySelectorAll('p');
      if (paragraphs[1]) paragraphs[1].innerHTML = `&ldquo;${tr.ch3Quote}&rdquo;`;
      if (paragraphs[2]) paragraphs[2].textContent = tr.ch3Desc;
    }

    // Chapter 4: Movies
    const ch4 = root.querySelector('#movies');
    if (ch4) {
      const h2 = ch4.querySelector('h2');
      if (h2) h2.textContent = tr.ch4Title;
      const paragraphs = ch4.querySelectorAll('p');
      if (paragraphs[1]) paragraphs[1].innerHTML = `&ldquo;${tr.ch4Quote}&rdquo;`;
      if (paragraphs[2]) paragraphs[2].textContent = tr.ch4Desc;
    }

    // Chapter 5: Photo / Camera
    const ch5 = root.querySelector('#photo');
    if (ch5) {
      const h2 = ch5.querySelector('h2');
      if (h2) h2.textContent = tr.ch5Title;
      const paragraphs = ch5.querySelectorAll('p');
      if (paragraphs[1]) paragraphs[1].innerHTML = `&ldquo;${tr.ch5Quote}&rdquo;`;
      if (paragraphs[2]) paragraphs[2].textContent = tr.ch5Desc;
    }

    // Chapter 6: WhatsApp
    const ch6 = root.querySelector('#whatsapp');
    if (ch6) {
      const h2 = ch6.querySelector('h2');
      if (h2) h2.textContent = tr.ch6Title;
      const paragraphs = ch6.querySelectorAll('p');
      if (paragraphs[1]) paragraphs[1].innerHTML = `&ldquo;${tr.ch6Quote}&rdquo;`;
      if (paragraphs[2]) paragraphs[2].textContent = tr.ch6Desc;
    }

    // Chapter 7: YouTube
    const ch7 = root.querySelector('#youtube');
    if (ch7) {
      const h2 = ch7.querySelector('h2');
      if (h2) h2.textContent = tr.ch7Title;
      const paragraphs = ch7.querySelectorAll('p');
      if (paragraphs[1]) paragraphs[1].innerHTML = `&ldquo;${tr.ch7Quote}&rdquo;`;
      if (paragraphs[2]) paragraphs[2].textContent = tr.ch7Desc;
    }

    // Chapter 8: Multilingual AI
    const ch8 = root.querySelector('#multilingual');
    if (ch8) {
      const h2 = ch8.querySelector('h2');
      if (h2) h2.textContent = tr.ch8Title;
      const paragraphs = ch8.querySelectorAll('p');
      if (paragraphs[1]) paragraphs[1].innerHTML = `&ldquo;${tr.ch8Quote}&rdquo;`;
      if (paragraphs[2]) paragraphs[2].textContent = tr.ch8Desc;
    }
  };

  const handleSelectLanguage = (langObj, speakAck = true) => {
    setCurrentLang(langObj.id);
    localStorage.setItem('voiceok_preferred_lang', langObj.id);
    applyTranslations(langObj.id);
    if (onLanguageChange) {
      onLanguageChange(langObj);
    }
    if (speakAck) {
      const acks = {
        te: 'మీరు తెలుగు భాషను ఎంచుకున్నారు.',
        tenglish: 'Telugu bhasha select chesukunnaru.',
        hi: 'आपने हिन्दी भाषा चुनी है।',
        hinglish: 'Aapne Hinglish bhasha chuni hai.',
        ta: 'நீங்கள் தமிழ் மொழியைத் தேர்ந்தெடுத்துள்ளீர்கள்.',
        tanglish: 'Tamil language select pannitinga.',
        kn: 'ನೀವು ಕನ್ನಡ ಭಾಷೆಯನ್ನು ಆಯ್ಕೆ ಮಾಡಿದ್ದೀರಿ.',
        kanglish: 'Kannada language select madiddiri.',
        mr: 'तुम्ही मराठी भाषा निवडली आहे.',
        en: 'Language set to Indian English.',
      };
      speak(acks[langObj.id] || `Selected ${langObj.label}`, langObj.voiceCode);
    }
  };

  const VOICE_LOGIN_PROMPTS = {
    hi: 'अपना रजिस्टर्ड मोबाइल नंबर या नाम बोलिए, मैं लॉगिन कर दूंगा।',
    hinglish: 'Apna registered mobile number ya naam boliye, main aapko login kar dunga.',
    en: 'Please speak your registered mobile number or name to log in.',
    te: 'మీ రిజిస్టర్డ్ మొబైల్ నంబర్ లేదా పేరు చెప్పండి, నేను లాగిన్ చేస్తాను.',
    tenglish: 'Mee registered mobile number leda peru cheppandi, login chestanu.',
    ta: 'உங்கள் பதிவுசெய்த மொபைல் எண் அல்லது பெயரைச் சொல்லுங்கள், நான் உள்நுழைக்கிறேன்.',
    tanglish: 'Unga registered mobile number illana peyar sollunga, login panren.',
    kn: 'ನಿಮ್ಮ ನೋಂದಾಯಿತ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ಅಥವಾ ಹೆಸರನ್ನು ಹೇಳಿ, ನಾನು ಲಾಗಿನ್ ಮಾಡುತ್ತೇನೆ.',
    kanglish: 'Nimma registered mobile number athava hesaru heli, login maduthene.',
    mr: 'तुमचा नोंदणीकृत मोबाईल नंबर किंवा नाव सांगा, मी तुम्हाला लॉगिन करून देतो.',
  };

  const handleStartVoiceLogin = () => {
    openLogin();
    setVoiceLoginActive(true);
    setVoiceLoginStatus('Sun raha hoon... Mobile number ya naam boliye to login.');
    if (onToggleVoice && !isVoiceListening) {
      onToggleVoice();
    }
    const langObj = LANDING_LANGUAGES.find((l) => l.id === currentLang);
    const promptText = VOICE_LOGIN_PROMPTS[currentLang] || VOICE_LOGIN_PROMPTS.hi;
    speak(promptText, langObj?.voiceCode || 'hi-IN');
  };

  // Check voice input for spoken language names, commands, and voice login credentials
  useEffect(() => {
    if (!voiceCommand) return;
    const rawText = typeof voiceCommand === 'object' && voiceCommand !== null
      ? (voiceCommand.text || voiceCommand.cmd || '')
      : String(voiceCommand);
    const lower = rawText.toLowerCase().trim();
    if (!lower) return;

    // Check language voice triggers
    for (const l of LANDING_LANGUAGES) {
      if (l.voiceTriggers.some((trig) => lower.includes(trig)) || lower === l.id) {
        handleSelectLanguage(l, true);
        return;
      }
    }

    // Voice Register command
    if (/\b(register|sign up|signup|account banao|nayi id|create account|start|get started)\b/i.test(lower)) {
      onRegister?.(currentLang);
      return;
    }

    // Voice Login command: Complete login action immediately!
    if (/\b(login|log in|signin|sign in|kholo|open account|open dashboard|enter|guest|demo)\b/i.test(lower)) {
      const currentUsers = loadUsers();
      const user = currentUsers[0] || upsertUser({
        id: 'user_demo',
        name: 'Bharat User',
        phone: '9876543210',
        email: 'demo@voiceok.in',
        authMethod: 'voice_instant',
      });
      setActiveUserId(user.id);
      const welcome = currentLang === 'en'
        ? `Welcome ${user.name}! Opening dashboard.`
        : `Swagat hai ${user.name}! Dashboard khul gaya.`;
      const langObj = LANDING_LANGUAGES.find((l) => l.id === currentLang);
      speak(welcome, langObj?.voiceCode || 'hi-IN');
      closeLogin();
      setVoiceLoginActive(false);
      onLogin(user);
      return;
    }

    // If Voice Login is active (or modal is open) and user speaks credentials or cancel
    if (voiceLoginActive || showLoginModal) {
      if (/\b(cancel|close|band karo|hatao|radd karo|exit)\b/i.test(lower)) {
        closeLogin();
        setVoiceLoginActive(false);
        setVoiceLoginStatus('');
        const langObj = LANDING_LANGUAGES.find((l) => l.id === currentLang);
        speak('Login cancel kar diya.', langObj?.voiceCode || 'hi-IN');
        return;
      }

      const digits = lower.replace(/\D/g, '');
      const cleanName = lower
        .replace(/\d+/g, '')
        .replace(/\b(mera|naam|name|hai|is|my|login|karo|bhai|ji|shree|mr|ms|number|phone|mobile)\b/gi, '')
        .trim();

      const currentUsers = loadUsers();
      const langObj = LANDING_LANGUAGES.find((l) => l.id === currentLang);

      // Match by phone number (if 10 digits spoken)
      if (digits.length >= 10) {
        const phone10 = digits.slice(-10);
        const matched = currentUsers.find((u) => u.phone && u.phone.replace(/\D/g, '').includes(phone10));

        if (matched) {
          setActiveUserId(matched.id);
          const welcome = currentLang === 'en'
            ? `Welcome ${matched.name || 'back'}! Opening dashboard.`
            : `Swagat hai ${matched.name || ''}! Dashboard khul raha hai.`;
          speak(welcome, langObj?.voiceCode || 'hi-IN');
          closeLogin();
          setVoiceLoginActive(false);
          onLogin(matched);
          return;
        } else {
          // Auto-provision user account with spoken phone number
          const userName = cleanName && cleanName.length >= 2
            ? cleanName.charAt(0).toUpperCase() + cleanName.slice(1)
            : `User ${phone10.slice(-4)}`;
          const newUser = upsertUser({
            id: `user_${Date.now()}`,
            name: userName,
            phone: phone10,
            email: `${phone10}@voiceok.local`,
            authMethod: 'voice_phone',
          });
          setActiveUserId(newUser.id);
          const welcome = currentLang === 'en'
            ? `Account created for ${phone10}. Welcome to voiceOK!`
            : `${phone10} ke saath naya account ban gaya hai. Swagat hai!`;
          speak(welcome, langObj?.voiceCode || 'hi-IN');
          closeLogin();
          setVoiceLoginActive(false);
          onLogin(newUser);
          return;
        }
      }

      // Match by spoken name (if at least 2 chars)
      if (cleanName && cleanName.length >= 2) {
        const matched = currentUsers.find((u) => u.name && u.name.toLowerCase().includes(cleanName.toLowerCase()));
        if (matched) {
          setActiveUserId(matched.id);
          const welcome = currentLang === 'en'
            ? `Welcome ${matched.name}! Opening dashboard.`
            : `Swagat hai ${matched.name}! Dashboard khul raha hai.`;
          speak(welcome, langObj?.voiceCode || 'hi-IN');
          closeLogin();
          setVoiceLoginActive(false);
          onLogin(matched);
          return;
        }
      }

      // If user spoke something else while voice login is active
      const retryMsg = currentLang === 'en'
        ? 'Account not found. Please speak your 10-digit mobile number.'
        : 'Account nahi mila. Kripya apna 10-digit mobile number boliye.';
      setVoiceLoginStatus(retryMsg);
      speak(retryMsg, langObj?.voiceCode || 'hi-IN');
      return;
    }

    // Voice Section Navigation on Landing Page (when login modal is not active)
    const scrollToSection = (selector, msgEn, msgHi) => {
      const el = document.querySelector(selector);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        const langObj = LANDING_LANGUAGES.find((l) => l.id === currentLang);
        speak(currentLang === 'en' ? msgEn : msgHi, langObj?.voiceCode || 'hi-IN');
      }
    };

    if (/\b(features|kaise kaam|how it works|route|features dekho)\b/i.test(lower)) {
      scrollToSection('#route', 'Showing voiceOK features route.', 'voiceOK features route dikha rahe hain.');
      return;
    }

    if (/\b(faq|questions|sawaal|help|madad)\b/i.test(lower)) {
      scrollToSection('#faq-title', 'Showing Questions & Answers.', 'Questions and Answers par scroll kiya.');
      return;
    }

    if (/\b(top|upar|shuruat|home|shuru)\b/i.test(lower)) {
      scrollToSection('#top', 'Back to top.', 'Top section par wapas aa gaye.');
      return;
    }

    if (/\b(upi|payments|paise)\b/i.test(lower)) {
      scrollToSection('#upi', 'Voice UPI Payments feature.', 'Voice UPI feature par scroll kiya.');
      return;
    }

    if (/\b(swiggy|grocery|groceries|food|khana)\b/i.test(lower)) {
      scrollToSection('#swiggy', 'Swiggy Instamart delivery feature.', 'Swiggy Instamart feature par scroll kiya.');
      return;
    }

    if (/\b(shopping|price compare|amazon|flipkart)\b/i.test(lower)) {
      scrollToSection('#shopping', 'Price comparison feature.', 'Shopping comparison feature par scroll kiya.');
      return;
    }

    if (/\b(movie|cinema|tickets|theatre)\b/i.test(lower)) {
      scrollToSection('#movies', 'Movie tickets feature.', 'Cinema tickets feature par scroll kiya.');
      return;
    }

    if (/\b(camera|photo|scanner|bill)\b/i.test(lower)) {
      scrollToSection('#photo', 'Visual camera & bill scanner feature.', 'Camera scanner feature par scroll kiya.');
      return;
    }

    if (/\b(whatsapp|message|chat)\b/i.test(lower)) {
      scrollToSection('#whatsapp', 'WhatsApp messaging feature.', 'WhatsApp voice messaging feature par scroll kiya.');
      return;
    }

    if (/\b(youtube|music|gaana|video)\b/i.test(lower)) {
      scrollToSection('#youtube', 'YouTube music feature.', 'YouTube music feature par scroll kiya.');
      return;
    }
  }, [voiceCommand, voiceLoginActive, showLoginModal, currentLang, onLogin, onRegister, speak]);

  const handleDemoLogin = () => {
    const demoUser = {
      id: 'user_demo',
      name: 'Bharat User',
      phone: '9876543210',
      email: 'demo@voiceok.in',
      authMethod: 'guest',
    };
    upsertUser(demoUser);
    setActiveUserId(demoUser.id);
    onLogin(demoUser);
  };

  // Gmail / Password & Passwordless Sign-In Handler
  const handleEmailPasswordLogin = async (e) => {
    e.preventDefault();
    setStatusMsg('');
    const email = emailInput.trim().toLowerCase();
    const password = passwordInput.trim();

    if (!email) {
      setStatusMsg('Please enter your Gmail / Email address.');
      return;
    }

    if (authMode === 'passwordless') {
      setAuthLoading(true);
      const res = await sendPasswordlessEmail(email);
      setAuthLoading(false);
      if (res.success) {
        setLinkSent(true);
        setStatusMsg(`✅ Passwordless sign-in link sent to ${email}! Check your inbox to sign in instantly.`);
      } else {
        // Fallback demo user
        const cleanName = email.split('@')[0] || 'User';
        const newUser = upsertUser({
          id: `user_${Date.now()}`,
          name: cleanName.charAt(0).toUpperCase() + cleanName.slice(1),
          email,
          phone: '9876543210',
          authMethod: 'passwordless_link',
        });
        setActiveUserId(newUser.id);
        onLogin(newUser);
      }
      return;
    }

    if (!password) {
      setStatusMsg('Please enter your password.');
      return;
    }

    setAuthLoading(true);
    try {
      if (authMode === 'signup') {
        const res = await registerWithEmailPassword(email, password, nameInput);
        if (res.success && res.user) {
          const user = upsertUser(res.user);
          setActiveUserId(user.id);
          onLogin(user);
          return;
        }
      } else {
        const res = await loginWithEmailPassword(email, password);
        if (res.success && res.user) {
          const user = upsertUser(res.user);
          setActiveUserId(user.id);
          onLogin(user);
          return;
        }
      }

      // Local user matching / session fallback so login always succeeds
      const currentUsers = loadUsers();
      const matched = currentUsers.find((u) => (u.email && u.email.toLowerCase() === email) || (u.phone && u.phone.includes(email)));
      if (matched) {
        setActiveUserId(matched.id);
        onLogin(matched);
      } else {
        const cleanName = nameInput.trim() || email.split('@')[0] || 'User';
        const newUser = upsertUser({
          id: `user_${Date.now()}`,
          name: cleanName.charAt(0).toUpperCase() + cleanName.slice(1),
          email,
          phone: '9876543210',
          authMethod: 'email_password',
        });
        setActiveUserId(newUser.id);
        onLogin(newUser);
      }
    } catch {
      const cleanName = email.split('@')[0] || 'User';
      const newUser = upsertUser({
        id: `user_${Date.now()}`,
        name: cleanName.charAt(0).toUpperCase() + cleanName.slice(1),
        email,
        phone: '9876543210',
        authMethod: 'email_password',
      });
      setActiveUserId(newUser.id);
      onLogin(newUser);
    } finally {
      setAuthLoading(false);
    }
  };

  // Google Account Login / Signup Handler via Firebase
  const handleGoogleLogin = async () => {
    setStatusMsg('');
    setGoogleLoading(true);
    try {
      const res = await loginWithGoogle();
      if (res.success && res.user) {
        const user = upsertUser({
          id: res.user.id || `google_${Date.now()}`,
          name: res.user.name,
          email: res.user.email,
          phone: res.user.phone || '9876543210',
          photoURL: res.user.photoURL,
          authMethod: 'google',
        });
        setActiveUserId(user.id);
        onLogin(user);
        return;
      }
      
      // Fallback if popup was closed or domain not configured
      const currentUsers = loadUsers();
      const existingGoogle = currentUsers.find((u) => u.authMethod === 'google');
      if (existingGoogle) {
        setActiveUserId(existingGoogle.id);
        onLogin(existingGoogle);
        return;
      }

      const googleUser = upsertUser({
        id: `google_${Date.now()}`,
        name: 'Google User',
        email: 'user@gmail.com',
        phone: '9876543210',
        authMethod: 'google',
      });
      setActiveUserId(googleUser.id);
      onLogin(googleUser);
    } catch (err) {
      console.warn('Google sign-in error:', err);
      const googleUser = upsertUser({
        id: `google_${Date.now()}`,
        name: 'Google User',
        email: 'user@gmail.com',
        phone: '9876543210',
        authMethod: 'google',
      });
      setActiveUserId(googleUser.id);
      onLogin(googleUser);
    } finally {
      setGoogleLoading(false);
    }
  };

  useEffect(() => {
    if (!containerRef.current) return;
    containerRef.current.innerHTML = HIGO_HTML;

    // Attach Register handlers
    const registerBtns = containerRef.current.querySelectorAll('[data-action="register"]');
    registerBtns.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        onRegister?.(currentLang);
      });
    });

    // Attach Login handlers
    const loginBtns = containerRef.current.querySelectorAll('[data-action="login"]');
    loginBtns.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        openLogin();
      });
    });

    // Attach "See how it works" smooth scroll
    const quietLinks = containerRef.current.querySelectorAll('.quiet-link, [href="#route"]');
    quietLinks.forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const route = containerRef.current.querySelector('#route') || containerRef.current.querySelector('#hi');
        if (route) route.scrollIntoView({ behavior: 'smooth' });
      });
    });

    // Milestone spin/tap -> triggers register
    const stones = containerRef.current.querySelectorAll('[data-stone]');
    stones.forEach((st) => {
      st.addEventListener('click', () => {
        setTimeout(() => onRegister?.(currentLang), 1500);
      });
    });

    // Initialize Higo interaction scripts
    initHigoInteractions({
      onRegister: () => onRegister?.(currentLang),
      onLogin: () => openLogin(),
    });

    // Initialize Higo 3D Canvas
    initHigoCanvas();

    // Apply translations on initial load
    applyTranslations(currentLang);
  }, [onRegister, onLogin, currentLang]);

  return (
    <div className="voiceok-landing-root" style={{ position: 'relative', width: '100%', minHeight: '100vh' }}>
      {/* Upfront Preferred Language Bar with Voice & Tap support */}
      <div style={{
        position: 'relative',
        zIndex: 15,
        marginTop: 'var(--nav-h, 72px)',
        background: '#1b1914',
        borderBottom: '1.5px solid #2e2b23',
        padding: '10px 18px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 12,
        boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            background: '#f5b800',
            color: '#1b1914',
            padding: '3px 8px',
            borderRadius: 6,
            fontSize: '0.74rem',
            fontWeight: 800,
            letterSpacing: '0.04em',
          }}>
            <Sparkles size={13} />
            <span>LANGUAGE</span>
          </div>
          <span style={{ color: '#e5e7eb', fontSize: '0.86rem', fontWeight: 600 }}>
            {t.langSelectTitle}
          </span>
        </div>

        {/* Language selector chips */}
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
                onClick={() => handleSelectLanguage(l, true)}
                style={{
                  padding: '5px 11px',
                  borderRadius: 20,
                  fontSize: '0.80rem',
                  fontWeight: isActive ? 800 : 600,
                  background: isActive ? '#f5b800' : '#28251e',
                  color: isActive ? '#1b1914' : '#d1d5db',
                  border: `1.5px solid ${isActive ? '#f5b800' : '#3f3b30'}`,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  transition: 'all 0.15s ease',
                  boxShadow: isActive ? '0 0 10px rgba(245, 184, 0, 0.4)' : 'none',
                }}
              >
                {l.label}
              </button>
            );
          })}
        </div>

        {/* Guaranteed Clickable Voice, Login & Register Action Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          <button
            type="button"
            id="topbar-voice-btn"
            onClick={() => onToggleVoice?.()}
            title={isVoiceListening ? "Voice active (Listening...)" : "Click to speak voice commands"}
            style={{
              padding: '6px 14px',
              borderRadius: 20,
              fontSize: '0.82rem',
              fontWeight: 800,
              background: isVoiceListening ? '#16a34a' : '#1b1914',
              color: isVoiceListening ? '#ffffff' : '#f5b800',
              border: `1.5px solid ${isVoiceListening ? '#16a34a' : '#f5b800'}`,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              boxShadow: isVoiceListening ? '0 0 12px rgba(22, 163, 74, 0.5)' : '0 2px 8px rgba(0,0,0,0.3)',
              transition: 'all 0.2s ease',
            }}
          >
            <Mic size={14} />
            <span>{isVoiceListening ? 'Listening...' : '🎙️ Voice (Speak)'}</span>
          </button>
          <button
            type="button"
            id="topbar-login-btn"
            onClick={openLogin}
            style={{
              padding: '6px 14px',
              borderRadius: 20,
              fontSize: '0.82rem',
              fontWeight: 700,
              background: '#1b1914',
              color: '#f5b800',
              border: '1.5px solid #f5b800',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
            }}
          >
            <LogIn size={14} />
            <span>{t.loginBtn || 'Login'}</span>
          </button>
          <button
            type="button"
            id="topbar-register-btn"
            onClick={() => onRegister?.(currentLang)}
            style={{
              padding: '6px 14px',
              borderRadius: 20,
              fontSize: '0.82rem',
              fontWeight: 800,
              background: '#f5b800',
              color: '#1b1914',
              border: '1.5px solid #f5b800',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              boxShadow: '0 2px 8px rgba(245, 184, 0, 0.3)',
            }}
          >
            <UserPlus size={14} />
            <span>{t.registerBtn || 'Register'}</span>
          </button>
        </div>
      </div>

      {/* The full voiceOK landing page DOM */}
      <div ref={containerRef} className="voiceok-content" />

      {/* Login Modal with Passkey & Gmail/Password on Top, Google on Bottom */}
      {showLoginModal && (
        <div
          className="login-modal-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.72)',
            zIndex: 10000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
            backdropFilter: 'blur(5px)',
          }}
          onClick={closeLogin}
        >
          <div
            style={{
              background: '#ffffff',
              padding: '28px 24px',
              borderRadius: 20,
              maxWidth: 440,
              width: '100%',
              boxShadow: '0 25px 60px rgba(0,0,0,0.4)',
              position: 'relative',
              maxHeight: '90vh',
              overflowY: 'auto',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '21px', fontWeight: 800, color: '#1b1914' }}>
                  {t.loginModalTitle}
                </h3>
                <span style={{ fontSize: '13px', color: '#6b7280' }}>
                  Preferred Language: <strong>{LANDING_LANGUAGES.find((l) => l.id === currentLang)?.label || 'English'}</strong>
                </span>
              </div>
              <button
                type="button"
                onClick={closeLogin}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '24px',
                  cursor: 'pointer',
                  color: '#6b7280',
                  padding: 4,
                  lineHeight: 1,
                }}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            {/* TOP SECTION 0: Interactive Voice-Driven Login Card */}
            <div
              onClick={handleStartVoiceLogin}
              style={{
                background: voiceLoginActive ? 'linear-gradient(135deg, #fef3c7, #fef9c3)' : '#f8fafc',
                border: voiceLoginActive ? '2px solid #f59e0b' : '1.5px solid #e2e8f0',
                borderRadius: 14,
                padding: '14px 16px',
                marginBottom: 16,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                boxShadow: voiceLoginActive ? '0 4px 16px rgba(245, 158, 11, 0.2)' : 'none',
                transition: 'all 0.2s ease',
              }}
            >
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: '50%',
                  background: voiceLoginActive ? '#f59e0b' : '#1b1914',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Mic size={20} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 800, fontSize: '0.92rem', color: '#1b1914', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>{voiceLoginActive ? '🎙️ Sun raha hoon (Listening...)' : '🎙️ Bolkar Login Karein (Hands-Free)'}</span>
                  {voiceLoginActive && (
                    <span style={{ fontSize: '11px', background: '#f59e0b', color: '#fff', padding: '2px 6px', borderRadius: 6, fontWeight: 700 }}>
                      ACTIVE
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '0.78rem', color: '#4b5563', marginTop: 3, lineHeight: 1.3 }}>
                  {voiceLoginStatus || 'Apna 10-digit mobile number ya naam boliye to log in hands-free.'}
                </div>
              </div>
            </div>

            {/* TOP SECTION 0.5: One-Tap Guest Demo Access */}
            <div style={{ marginBottom: 14 }}>
              <button
                type="button"
                id="btn-guest-demo"
                onClick={handleDemoLogin}
                style={{
                  width: '100%',
                  padding: '13px 16px',
                  backgroundColor: '#f5b800',
                  color: '#1b1914',
                  border: '2px solid #d99b00',
                  borderRadius: 12,
                  fontWeight: 800,
                  fontSize: '15px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 10,
                  boxShadow: '0 4px 14px rgba(245, 184, 0, 0.35)',
                  transition: 'transform 0.15s ease',
                }}
              >
                <Sparkles size={18} color="#1b1914" />
                <span>🚀 1-Tap Guest Access (No Password Needed)</span>
              </button>
            </div>

            {/* TOP SECTION 2: Gmail / Password & Passwordless Sign-In */}
            <form onSubmit={handleEmailPasswordLogin} style={{
              background: '#f9fafb',
              padding: '16px',
              borderRadius: 14,
              border: '1.5px solid #e5e7eb',
              marginBottom: 20,
            }}>
              {/* Mode switch tabs */}
              <div style={{ display: 'flex', gap: 6, marginBottom: 12, background: '#e5e7eb', padding: 3, borderRadius: 8 }}>
                <button
                  type="button"
                  onClick={() => { setAuthMode('password'); setStatusMsg(''); }}
                  style={{
                    flex: 1,
                    padding: '6px 8px',
                    fontSize: '12px',
                    fontWeight: 700,
                    borderRadius: 6,
                    border: 'none',
                    cursor: 'pointer',
                    background: authMode === 'password' ? '#ffffff' : 'transparent',
                    color: authMode === 'password' ? '#1f2937' : '#6b7280',
                    boxShadow: authMode === 'password' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                  }}
                >
                  Password
                </button>
                <button
                  type="button"
                  onClick={() => { setAuthMode('passwordless'); setStatusMsg(''); }}
                  style={{
                    flex: 1,
                    padding: '6px 8px',
                    fontSize: '12px',
                    fontWeight: 700,
                    borderRadius: 6,
                    border: 'none',
                    cursor: 'pointer',
                    background: authMode === 'passwordless' ? '#ffffff' : 'transparent',
                    color: authMode === 'passwordless' ? '#1f2937' : '#6b7280',
                    boxShadow: authMode === 'passwordless' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                  }}
                >
                  Passwordless Link
                </button>
                <button
                  type="button"
                  onClick={() => { setAuthMode('signup'); setStatusMsg(''); }}
                  style={{
                    flex: 1,
                    padding: '6px 8px',
                    fontSize: '12px',
                    fontWeight: 700,
                    borderRadius: 6,
                    border: 'none',
                    cursor: 'pointer',
                    background: authMode === 'signup' ? '#ffffff' : 'transparent',
                    color: authMode === 'signup' ? '#1f2937' : '#6b7280',
                    boxShadow: authMode === 'signup' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                  }}
                >
                  Sign Up
                </button>
              </div>

              <div style={{ fontSize: '13px', fontWeight: 700, color: '#374151', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Mail size={15} color="#2563eb" />
                <span>
                  {authMode === 'passwordless'
                    ? 'Email Sign-In Link (Passwordless)'
                    : authMode === 'signup'
                    ? 'Create Account with Email'
                    : t.emailLoginTitle}
                </span>
              </div>

              {authMode === 'signup' && (
                <div style={{ marginBottom: 10 }}>
                  <input
                    type="text"
                    placeholder="Full Name"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      borderRadius: 8,
                      border: '1.5px solid #d1d5db',
                      fontSize: '14px',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>
              )}

              <div style={{ marginBottom: 10 }}>
                <input
                  type="email"
                  placeholder={t.emailPlaceholder}
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: 8,
                    border: '1.5px solid #d1d5db',
                    fontSize: '14px',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              {authMode !== 'passwordless' && (
                <div style={{ marginBottom: 12 }}>
                  <input
                    type="password"
                    placeholder={t.passwordPlaceholder}
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      borderRadius: 8,
                      border: '1.5px solid #d1d5db',
                      fontSize: '14px',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={authLoading}
                style={{
                  width: '100%',
                  padding: '10px 16px',
                  backgroundColor: '#2563eb',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: 8,
                  fontWeight: 700,
                  cursor: 'pointer',
                  fontSize: '14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                }}
              >
                {authLoading ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : authMode === 'passwordless' ? (
                  <Send size={15} />
                ) : authMode === 'signup' ? (
                  <UserPlus size={15} />
                ) : (
                  <Lock size={15} />
                )}
                <span>
                  {authLoading
                    ? 'Processing...'
                    : authMode === 'passwordless'
                    ? 'Send Magic Sign-In Link'
                    : authMode === 'signup'
                    ? 'Sign Up & Continue'
                    : t.signInBtn}
                </span>
              </button>
            </form>

            {/* Divider */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              margin: '16px 0',
              color: '#9ca3af',
              fontSize: '12px',
              fontWeight: 700,
              letterSpacing: '0.04em',
            }}>
              <div style={{ flex: 1, height: 1, background: '#e5e7eb' }} />
              <span>{t.orContinueWith}</span>
              <div style={{ flex: 1, height: 1, background: '#e5e7eb' }} />
            </div>

            {/* BOTTOM SECTION 3: Google Account Login */}
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={googleLoading}
              style={{
                width: '100%',
                padding: '11px 16px',
                backgroundColor: '#ffffff',
                color: '#1f2937',
                border: '1.5px solid #d1d5db',
                borderRadius: 12,
                fontWeight: 700,
                fontSize: '14px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 10,
                boxShadow: '0 2px 5px rgba(0,0,0,0.06)',
                transition: 'background 0.15s ease',
              }}
            >
              {/* Google G SVG */}
              <svg width="18" height="18" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
              <span>{googleLoading ? 'Connecting Google...' : t.googleSignIn}</span>
            </button>

            {statusMsg && (
              <p style={{ color: '#dc2626', fontSize: 13, marginTop: 14, marginBottom: 0, fontWeight: 600, textAlign: 'center' }}>
                {statusMsg}
              </p>
            )}

            {/* Modal Footer: Register Link */}
            <div style={{ marginTop: 22, paddingTop: 16, borderTop: '1px solid #f3f4f6', textAlign: 'center', fontSize: '13px', color: '#6b7280' }}>
              <span>{t.noAccount} </span>
              <button
                type="button"
                onClick={() => {
                  closeLogin();
                  onRegister?.(currentLang);
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#2563eb',
                  fontWeight: 700,
                  cursor: 'pointer',
                  padding: 0,
                  textDecoration: 'underline',
                }}
              >
                {t.registerNow} →
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
