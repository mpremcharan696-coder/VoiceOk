import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Finds the most natural voice for the target language (Telugu, Tamil, Kannada, Hindi, English).
 */
function getBestVoice(voices, targetLang, text) {
  if (!voices || voices.length === 0) return null;

  const cleanLang = (targetLang || 'hi-IN').toLowerCase().replace('_', '-');
  const txt = text || '';

  // 1. Detect Telugu (Script \u0C00-\u0C7F or lang starts with 'te')
  if (/[\u0C00-\u0C7F]/.test(txt) || cleanLang.startsWith('te')) {
    const teluguVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith('te') || /telugu/i.test(v.name)) ||
      voices.find((v) => /google/i.test(v.name) && /te/i.test(v.lang));
    if (teluguVoice) return teluguVoice;
  }

  // 2. Detect Tamil (Script \u0B80-\u0BFF or lang starts with 'ta')
  if (/[\u0B80-\u0BFF]/.test(txt) || cleanLang.startsWith('ta')) {
    const tamilVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith('ta') || /tamil/i.test(v.name)) ||
      voices.find((v) => /google/i.test(v.name) && /ta/i.test(v.lang));
    if (tamilVoice) return tamilVoice;
  }

  // 3. Detect Kannada (Script \u0C80-\u0CFF or lang starts with 'kn')
  if (/[\u0C80-\u0CFF]/.test(txt) || cleanLang.startsWith('kn')) {
    const kannadaVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith('kn') || /kannada/i.test(v.name)) ||
      voices.find((v) => /google/i.test(v.name) && /kn/i.test(v.lang));
    if (kannadaVoice) return kannadaVoice;
  }

  // 4. Detect Hindi / Devanagari (Script \u0900-\u097F or lang starts with 'hi')
  if (/[\u0900-\u097F]/.test(txt) || cleanLang.startsWith('hi')) {
    const hindiVoice =
      voices.find((v) => /google/i.test(v.name) && (v.lang.toLowerCase().startsWith('hi') || /hindi|हिन्दी/i.test(v.name))) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('hi') || /hindi|हिन्दी/i.test(v.name));
    if (hindiVoice) return hindiVoice;
  }

  // 5. If Romanized Indian language (Hinglish / English India), Indian English voice speaks Indian words fluidly
  const indianEnglishVoice =
    voices.find((v) => /google/i.test(v.name) && (v.lang.toLowerCase() === 'en-in' || /india/i.test(v.name))) ||
    voices.find((v) => v.lang.toLowerCase() === 'en-in' || /india/i.test(v.name));
  if (indianEnglishVoice) return indianEnglishVoice;

  // 6. Exact language match
  const exactMatch =
    voices.find((v) => /google/i.test(v.name) && v.lang.toLowerCase().replace('_', '-') === cleanLang) ||
    voices.find((v) => v.lang.toLowerCase().replace('_', '-') === cleanLang);
  if (exactMatch) return exactMatch;

  // 7. Fallback to default voice
  return voices.find((v) => v.default) || voices[0] || null;
}

/**
 * Formats any 10-digit phone number in the speech text into space-separated individual digits
 * so the Speech Synthesis engine reads each digit individually (e.g. "9 8 7 6 5 4 3 2 1 0")
 * instead of saying "nine billion eight hundred seventy six million...".
 */
function formatPhoneNumbersForSpeech(text) {
  if (!text) return '';
  return text.replace(/(?:\+?91[\s-]?)?([6-9]\d{9})\b/g, (_match, digits) => {
    return digits.split('').join(' ');
  });
}

export function useSpeechOut() {
  const [caption, setCaption] = useState('');
  const timerRef = useRef(null);
  const voicesRef = useRef([]);
  const activeUtteranceRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    const loadVoices = () => {
      const v = window.speechSynthesis.getVoices();
      if (v && v.length > 0) {
        voicesRef.current = v;
      }
    };

    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;

    return () => {
      if (window.speechSynthesis) {
        window.speechSynthesis.onvoiceschanged = null;
      }
    };
  }, []);

  const speak = useCallback((text, lang = 'hi-IN') => {
    if (!text) return;
    setCaption(text);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setCaption(''), 6000);

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        window.__isAssistantSpeaking = true;

        let availableVoices = voicesRef.current;
        if (!availableVoices || availableVoices.length === 0) {
          availableVoices = window.speechSynthesis.getVoices();
          voicesRef.current = availableVoices;
        }

        const speechFormattedText = formatPhoneNumbersForSpeech(text);
        const chosenVoice = getBestVoice(availableVoices, lang, speechFormattedText);

        const utter = new SpeechSynthesisUtterance(speechFormattedText);
        if (chosenVoice) {
          utter.voice = chosenVoice;
          utter.lang = chosenVoice.lang || lang;
        } else {
          utter.lang = lang;
        }

        utter.rate = 0.95;
        utter.pitch = 1.0;

        activeUtteranceRef.current = utter;
        utter.onend = () => {
          activeUtteranceRef.current = null;
          // Cooldown ensures speaker sound has fully stopped before mic un-mutes
          setTimeout(() => {
            if (typeof window !== 'undefined') {
              window.__isAssistantSpeaking = false;
            }
          }, 800);
        };
        utter.onerror = () => {
          activeUtteranceRef.current = null;
          if (typeof window !== 'undefined') {
            window.__isAssistantSpeaking = false;
          }
        };

        setTimeout(() => {
          window.speechSynthesis.speak(utter);
        }, 30);
      } catch (err) {
        console.warn('SpeechSynthesis error:', err);
        if (typeof window !== 'undefined') {
          window.__isAssistantSpeaking = false;
        }
      }
    }
  }, []);

  return { caption, speak };
}
