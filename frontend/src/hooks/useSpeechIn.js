import { useCallback, useEffect, useRef, useState } from 'react';

export function useSpeechIn({ lang = 'hi-IN', onResult, onSilence, alwaysListen = true } = {}) {
  const SpeechRecognition = typeof window !== 'undefined'
    ? window.SpeechRecognition || window.webkitSpeechRecognition
    : null;

  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState(null); // 'unsupported' | 'denied' | 'error'
  const recognitionRef = useRef(null);
  const silenceTimerRef = useRef(null);
  const latestTranscriptRef = useRef('');
  const hasDispatchedRef = useRef(false);
  const shouldListenRef = useRef(alwaysListen);
  const restartTimerRef = useRef(null);
  const onResultRef = useRef(onResult);
  const langRef = useRef(lang);
  const hasPermissionRef = useRef(false);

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
    if (!SpeechRecognition) {
      setError('unsupported');
      return;
    }

    shouldListenRef.current = true;

    // Check if assistant is currently speaking to avoid self-listening loop
    if (typeof window !== 'undefined' && window.speechSynthesis && window.speechSynthesis.speaking) {
      clearRestartTimer();
      restartTimerRef.current = setTimeout(() => {
        if (shouldListenRef.current) start();
      }, 500);
      return;
    }

    // Stop previous instance cleanly
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {}
    }

    setError(null);
    setTranscript('');
    latestTranscriptRef.current = '';

    let rec;
    try {
      rec = new SpeechRecognition();
    } catch {
      setError('unsupported');
      return;
    }

    rec.lang = langRef.current || 'hi-IN';
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    recognitionRef.current = rec;

    rec.onstart = () => {
      setListening(true);
      setError(null);
    };

    rec.onresult = (event) => {
      // Ignore if speech synthesis is currently playing through speakers
      if (typeof window !== 'undefined' && window.speechSynthesis && window.speechSynthesis.speaking) {
        return;
      }

      clearSilenceTimer();
      const current = Array.from(event.results)
        .map((r) => r[0].transcript)
        .join(' ')
        .trim();

      latestTranscriptRef.current = current;
      setTranscript(current);

      const isFinal = event.results[event.results.length - 1]?.isFinal;
      if (isFinal && current && !latestTranscriptRef.current.dispatched) {
        latestTranscriptRef.current.dispatched = true;
        const textToDispatch = current;
        latestTranscriptRef.current = '';
        setTranscript('');
        onResultRef.current?.(textToDispatch);
        if (!alwaysListen) {
          shouldListenRef.current = false;
          try { rec.stop(); } catch {}
          setListening(false);
        }
      }
    };

    rec.onerror = (event) => {
      clearSilenceTimer();
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setError('denied');
        shouldListenRef.current = false;
        setListening(false);
      } else if (event.error === 'no-speech' || event.error === 'aborted') {
        // Benign silence or restart; do not toggle listening off to prevent UI flickering
      } else {
        console.warn('SpeechRecognition error:', event.error);
      }
    };

    rec.onend = () => {
      clearSilenceTimer();

      // If user finished an utterance that wasn't dispatched yet, send it now
      const finalVal = latestTranscriptRef.current.trim();
      if (finalVal) {
        latestTranscriptRef.current = '';
        setTranscript('');
        onResultRef.current?.(finalVal);
      }

      // Automatically restart ONLY if alwaysListen continuous mode is enabled
      if (shouldListenRef.current && alwaysListen) {
        clearRestartTimer();
        restartTimerRef.current = setTimeout(() => {
          if (shouldListenRef.current && alwaysListen) {
            try {
              rec.start();
            } catch {
              // Instance already started or needs refresh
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
              } catch {}
            }
          }
        }, 200);
      } else {
        shouldListenRef.current = false;
        setListening(false);
      }
    };

    try {
      rec.start();
      setListening(true);
    } catch (err) {
      if (shouldListenRef.current) {
        clearRestartTimer();
        restartTimerRef.current = setTimeout(() => {
          if (shouldListenRef.current) start();
        }, 500);
      }
    }
  }, [SpeechRecognition]);

  // Auto-start on mount / first user interaction
  useEffect(() => {
    if (!supported) return;

    if (alwaysListen) {
      shouldListenRef.current = true;
      start();

      const enableOnGesture = () => {
        if (shouldListenRef.current) {
          start();
        }
      };

      window.addEventListener('click', enableOnGesture, { once: true });
      window.addEventListener('keydown', enableOnGesture, { once: true });
      return () => {
        window.removeEventListener('click', enableOnGesture);
        window.removeEventListener('keydown', enableOnGesture);
      };
    }
  }, [alwaysListen, supported, start]);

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
