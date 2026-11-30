import { useCallback, useEffect, useRef, useState } from 'react';

export function useSpeechIn({ lang = 'hi-IN', onResult, onSilence, alwaysListen = true } = {}) {
  const SpeechRecognition = typeof window !== 'undefined'
    ? window.SpeechRecognition || window.webkitSpeechRecognition
    : null;

  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState(null); // 'unsupported' | 'denied' | 'network' | 'no-mic' | 'insecure'
  const recognitionRef = useRef(null);
  const silenceTimerRef = useRef(null);
  const latestTranscriptRef = useRef('');
  const shouldListenRef = useRef(alwaysListen);
  const restartTimerRef = useRef(null);
  const onResultRef = useRef(onResult);
  const langRef = useRef(lang);
  const hasPermissionRef = useRef(false);
  const isStartingRef = useRef(false);
  const isRunningRef = useRef(false);

  onResultRef.current = onResult;
  langRef.current = lang;
  shouldListenRef.current = alwaysListen;

  const supported = Boolean(SpeechRecognition);

  const clearSilenceTimer = () => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  };

  const clearRestartTimer = () => {
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
  };

  const stop = useCallback(() => {
    shouldListenRef.current = false;
    isStartingRef.current = false;
    isRunningRef.current = false;
    clearSilenceTimer();
    clearRestartTimer();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {}
    }
    setListening(false);
  }, []);

  const start = useCallback(async () => {
    // Check if secure context for Web Speech API (localhost, 127.0.0.1, or HTTPS)
    if (typeof window !== 'undefined') {
      const isSecure = window.isSecureContext ||
        window.location.hostname === 'localhost' ||
        window.location.hostname === '127.0.0.1' ||
        window.location.protocol === 'https:';
      if (!isSecure) {
        setError('insecure');
        setListening(false);
        return;
      }
    }

    if (!SpeechRecognition) {
      setError('unsupported');
      return;
    }

    // Guard against re-entrant calls when already active or starting
    if (isRunningRef.current || isStartingRef.current) {
      return;
    }

    shouldListenRef.current = true;
    isStartingRef.current = true;

    // Check if assistant is currently speaking to avoid self-listening loop
    if (typeof window !== 'undefined' && window.speechSynthesis && window.speechSynthesis.speaking) {
      isStartingRef.current = false;
      clearRestartTimer();
      restartTimerRef.current = setTimeout(() => {
        if (shouldListenRef.current) start();
      }, 500);
      return;
    }

    // Pre-flight mic permission prompt via getUserMedia if not yet verified
    if (!hasPermissionRef.current && typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        hasPermissionRef.current = true;
        // Stop the temp test tracks immediately so SpeechRecognition has full exclusive mic access
        stream.getTracks().forEach((t) => t.stop());
      } catch (err) {
        isStartingRef.current = false;
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          setError('denied');
          shouldListenRef.current = false;
          setListening(false);
          return;
        }
        if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
          setError('no-mic');
          shouldListenRef.current = false;
          setListening(false);
          return;
        }
      }
    }

    setError(null);
    setTranscript('');
    latestTranscriptRef.current = '';

    let rec;
    try {
      rec = new SpeechRecognition();
    } catch {
      isStartingRef.current = false;
      setError('unsupported');
      return;
    }

    rec.lang = langRef.current || 'hi-IN';
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    recognitionRef.current = rec;

    rec.onstart = () => {
      isStartingRef.current = false;
      isRunningRef.current = true;
      setListening(true);
      setError(null);
    };

    rec.onresult = (event) => {
      // Discard input if assistant is currently speaking through speakers to prevent loop
      if (typeof window !== 'undefined' && (window.__isAssistantSpeaking || (window.speechSynthesis && window.speechSynthesis.speaking))) {
        return;
      }

      clearSilenceTimer();
      const current = Array.from(event.results)
        .map((r) => r[0].transcript)
        .join(' ')
        .trim();

      if (current) {
        latestTranscriptRef.current = current;
        setTranscript(current);

        // Turn off voice button after 4 seconds of silence and send the message
        silenceTimerRef.current = setTimeout(() => {
          const textToSend = latestTranscriptRef.current.trim();
          if (textToSend) {
            latestTranscriptRef.current = '';
            setTranscript('');
            stop();
            onResultRef.current?.(textToSend);
          }
        }, 4000);
      }
    };

    rec.onerror = (event) => {
      clearSilenceTimer();
      console.warn('SpeechRecognition error:', event.error);
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setError('denied');
        shouldListenRef.current = false;
        isRunningRef.current = false;
        isStartingRef.current = false;
        setListening(false);
      } else if (event.error === 'network') {
        setError('network');
        isRunningRef.current = false;
        isStartingRef.current = false;
        setListening(false);
      } else if (event.error === 'audio-capture') {
        setError('no-mic');
        isRunningRef.current = false;
        isStartingRef.current = false;
        setListening(false);
      } else if (event.error === 'no-speech' || event.error === 'aborted') {
        // Benign silence or restart
      }
    };

    rec.onend = () => {
      isRunningRef.current = false;
      isStartingRef.current = false;
      clearSilenceTimer();

      const finalVal = latestTranscriptRef.current.trim();
      if (finalVal) {
        latestTranscriptRef.current = '';
        setTranscript('');
        onResultRef.current?.(finalVal);
      }

      if (shouldListenRef.current && alwaysListen) {
        clearRestartTimer();
        restartTimerRef.current = setTimeout(() => {
          if (shouldListenRef.current && alwaysListen) {
            try {
              rec.lang = langRef.current || 'hi-IN';
              rec.start();
              isRunningRef.current = true;
            } catch {
              try {
                const nextRec = new SpeechRecognition();
                nextRec.lang = langRef.current || 'hi-IN';
                nextRec.continuous = true;
                nextRec.interimResults = true;
                nextRec.maxAlternatives = 1;
                nextRec.onstart = rec.onstart;
                nextRec.onresult = rec.onresult;
                nextRec.onerror = rec.onerror;
                nextRec.onend = rec.onend;
                recognitionRef.current = nextRec;
                nextRec.start();
                isRunningRef.current = true;
              } catch {}
            }
          }
        }, 300);
      } else {
        shouldListenRef.current = false;
        setListening(false);
      }
    };

    try {
      rec.start();
    } catch (err) {
      isStartingRef.current = false;
      isRunningRef.current = false;
      if (shouldListenRef.current && alwaysListen) {
        clearRestartTimer();
        restartTimerRef.current = setTimeout(() => {
          if (shouldListenRef.current && alwaysListen) start();
        }, 500);
      }
    }
  }, [SpeechRecognition, alwaysListen]);

  useEffect(() => {
    const prevLang = langRef.current;
    langRef.current = lang;
    if (recognitionRef.current && prevLang !== lang) {
      try {
        recognitionRef.current.lang = lang || 'hi-IN';
      } catch {}
      // If recognition is actively running, abort cleanly so onend restarts with the new language
      if (isRunningRef.current && !latestTranscriptRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {}
      }
    }
  }, [lang]);

  // Handle alwaysListen lifecycle changes cleanly
  useEffect(() => {
    if (!supported) return;

    if (alwaysListen && !isRunningRef.current && !isStartingRef.current) {
      shouldListenRef.current = true;
      start();
    } else if (!alwaysListen && isRunningRef.current) {
      stop();
    }
  }, [alwaysListen, supported, start, stop]);

  useEffect(() => {
    return () => {
      clearSilenceTimer();
      clearRestartTimer();
      if (recognitionRef.current) {
        try { recognitionRef.current.abort(); } catch {}
      }
    };
  }, []);

  return { supported, listening, transcript, error, start, stop };
}
