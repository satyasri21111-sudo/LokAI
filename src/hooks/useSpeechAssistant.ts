import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  ActiveAudioProvider,
  SpeechDiagnosticsReport,
  SpokenLanguageCode,
} from '../types/lokai';
import { getLanguageShortLabel } from '../utils/languages';
import {
  BackendGeminiTTSProvider,
  BrowserSpeechSynthesisProvider,
  buildSpeechDiagnosticsReport,
  matchBrowserVoice,
} from '../services/speechProviders';

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [altIndex: number]: {
        transcript: string;
      };
    };
  };
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
}

interface SpeechRecognitionInstanceLike extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstanceLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export interface SpeechAssistantState {
  recognitionSupported: boolean;
  synthesisSupported: boolean;
  voicesLoaded: boolean;
  backendTtsAvailable: boolean;
  activeAudioProvider: ActiveAudioProvider | null;
  isListening: boolean;
  isSynthesizing: boolean;
  isSpeaking: boolean;
  isPaused: boolean;
  activeAudioId: string | null;
  interimTranscript: string;
  lastTranscript: string;
  speechError: string | null;
  voiceUnavailableNotice: string | null;
  fallbackSpokenScript: { text: string; language: SpokenLanguageCode } | null;
  autoSpeakReplies: boolean;
  setAutoSpeakReplies: (enabled: boolean) => void;
  getEffectiveProviderForLanguage: (lang: SpokenLanguageCode) => ActiveAudioProvider;
  isLanguageVoiceAvailable: (lang: SpokenLanguageCode) => boolean;
  diagnostics: SpeechDiagnosticsReport;
  startListening: (
    locale: SpokenLanguageCode,
    onFinalTranscript: (transcript: string) => void
  ) => void;
  stopListening: () => void;
  speak: (text: string, locale: SpokenLanguageCode, audioId?: string) => void;
  pauseSpeaking: () => void;
  resumeSpeaking: () => void;
  repeatSpeaking: () => void;
  stopSpeaking: () => void;
  clearError: () => void;
}

export function useSpeechAssistant(options?: {
  backendTtsAvailable?: boolean;
  backendTtsProvider?: 'gemini' | 'none';
}): SpeechAssistantState {
  const backendTtsAvailable = Boolean(options?.backendTtsAvailable);
  const backendTtsProvider = options?.backendTtsProvider ?? 'none';

  const recognitionSupported = Boolean(getSpeechRecognitionCtor());
  const browserSynthesisSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;
  const synthesisSupported = browserSynthesisSupported || backendTtsAvailable;

  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voicesLoaded, setVoicesLoaded] = useState(false);

  const [isListening, setIsListening] = useState(false);
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [activeAudioId, setActiveAudioId] = useState<string | null>(null);
  const [activeAudioProvider, setActiveAudioProvider] =
    useState<ActiveAudioProvider | null>(null);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [lastTranscript, setLastTranscript] = useState('');
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [voiceUnavailableNotice, setVoiceUnavailableNotice] = useState<string | null>(
    null
  );
  const [fallbackSpokenScript, setFallbackSpokenScript] = useState<{
    text: string;
    language: SpokenLanguageCode;
  } | null>(null);
  const [autoSpeakReplies, setAutoSpeakReplies] = useState(true);

  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  voicesRef.current = voices;

  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);
  const finalHandledRef = useRef(false);
  const speakRequestIdRef = useRef(0);
  const lastSpokenRef = useRef<{
    text: string;
    locale: SpokenLanguageCode;
    audioId?: string;
  } | null>(null);

  const browserProviderRef = useRef<BrowserSpeechSynthesisProvider | null>(null);
  const backendProviderRef = useRef<BackendGeminiTTSProvider | null>(null);
  const activeProviderRef = useRef<'browser' | 'backend_gemini' | null>(null);

  if (!browserProviderRef.current) {
    browserProviderRef.current = new BrowserSpeechSynthesisProvider(() => {
      if (voicesRef.current.length > 0) return voicesRef.current;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        return window.speechSynthesis.getVoices();
      }
      return [];
    });
  }
  if (!backendProviderRef.current) {
    backendProviderRef.current = new BackendGeminiTTSProvider();
  }

  // Load and monitor browser TTS voices (Chrome/Edge populate asynchronously)
  useEffect(() => {
    if (!browserSynthesisSupported) {
      setVoicesLoaded(true);
      return;
    }

    const loadVoices = () => {
      const list = window.speechSynthesis.getVoices();
      setVoices(list);
      if (list.length > 0) {
        setVoicesLoaded(true);
      }
    };

    loadVoices();
    const timer = window.setTimeout(() => {
      loadVoices();
      setVoicesLoaded(true);
    }, 650);

    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    return () => {
      window.clearTimeout(timer);
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
    };
  }, [browserSynthesisSupported]);

  const getEffectiveProviderForLanguage = useCallback(
    (lang: SpokenLanguageCode): ActiveAudioProvider => {
      const currentVoices =
        voices.length > 0
          ? voices
          : browserSynthesisSupported
            ? window.speechSynthesis.getVoices()
            : [];
      const hasLocalVoice = Boolean(matchBrowserVoice(currentVoices, lang));
      if (hasLocalVoice) return 'browser';
      if (backendTtsAvailable) return 'backend_gemini';
      return 'unavailable';
    },
    [backendTtsAvailable, browserSynthesisSupported, voices]
  );

  const isLanguageVoiceAvailable = useCallback(
    (lang: SpokenLanguageCode): boolean => {
      if (backendTtsAvailable) return true;
      if (!browserSynthesisSupported) return false;
      const currentVoices =
        voices.length > 0 ? voices : window.speechSynthesis.getVoices();
      if (currentVoices.length === 0) {
        return !voicesLoaded;
      }
      return Boolean(matchBrowserVoice(currentVoices, lang));
    },
    [backendTtsAvailable, browserSynthesisSupported, voices, voicesLoaded]
  );

  const diagnostics = useMemo(
    () =>
      buildSpeechDiagnosticsReport({
        recognitionApiSupported: recognitionSupported,
        browserSynthesisApiSupported: browserSynthesisSupported,
        voices,
        backendTtsAvailable,
        backendTtsProvider,
      }),
    [
      recognitionSupported,
      browserSynthesisSupported,
      voices,
      backendTtsAvailable,
      backendTtsProvider,
    ]
  );

  const stopSpeaking = useCallback(() => {
    speakRequestIdRef.current += 1;
    browserProviderRef.current?.stop();
    backendProviderRef.current?.stop();
    activeProviderRef.current = null;
    setIsSynthesizing(false);
    setIsSpeaking(false);
    setIsPaused(false);
    setActiveAudioId(null);
    setActiveAudioProvider(null);
  }, []);

  const pauseSpeaking = useCallback(() => {
    if (activeProviderRef.current === 'backend_gemini') {
      backendProviderRef.current?.pause();
      setIsPaused(true);
    } else if (activeProviderRef.current === 'browser') {
      browserProviderRef.current?.pause();
      setIsPaused(true);
    }
  }, []);

  const resumeSpeaking = useCallback(() => {
    if (activeProviderRef.current === 'backend_gemini') {
      backendProviderRef.current?.resume();
      setIsPaused(false);
    } else if (activeProviderRef.current === 'browser') {
      browserProviderRef.current?.resume();
      setIsPaused(false);
    }
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
    }
    setIsListening(false);
  }, []);

  const speak = useCallback(
    (text: string, locale: SpokenLanguageCode, audioId?: string): void => {
      setVoiceUnavailableNotice(null);
      setFallbackSpokenScript(null);
      const clean = text.trim();
      if (!clean) return;

      stopSpeaking();
      const requestId = ++speakRequestIdRef.current;
      lastSpokenRef.current = { text: clean, locale, audioId };

      const currentVoices =
        voices.length > 0
          ? voices
          : browserSynthesisSupported
            ? window.speechSynthesis.getVoices()
            : [];
      const matchedBrowserVoice = browserSynthesisSupported
        ? matchBrowserVoice(currentVoices, locale)
        : null;

      const callbacks = {
        onStart: () => {
          if (speakRequestIdRef.current !== requestId) return;
          setIsSynthesizing(false);
          setIsSpeaking(true);
          setIsPaused(false);
          setActiveAudioId(audioId ?? null);
        },
        onPause: () => {
          if (speakRequestIdRef.current !== requestId) return;
          setIsPaused(true);
        },
        onResume: () => {
          if (speakRequestIdRef.current !== requestId) return;
          setIsPaused(false);
        },
        onEnd: () => {
          if (speakRequestIdRef.current !== requestId) return;
          setIsSynthesizing(false);
          setIsSpeaking(false);
          setIsPaused(false);
          setActiveAudioId(null);
          activeProviderRef.current = null;
        },
        onError: (reason: string) => {
          if (speakRequestIdRef.current !== requestId) return;
          setIsSynthesizing(false);
          setIsSpeaking(false);
          setIsPaused(false);
          setActiveAudioId(null);
          activeProviderRef.current = null;
          setVoiceUnavailableNotice(reason);
          setFallbackSpokenScript({ text: clean, language: locale });
        },
      };

      // Route 1: Matching local browser voice exists -> play immediately
      if (matchedBrowserVoice && browserProviderRef.current) {
        activeProviderRef.current = 'browser';
        setActiveAudioProvider('browser');
        void browserProviderRef.current.speak(clean, locale, callbacks);
        return;
      }

      // Route 2: Browser lacks voice (common for Telugu, Tamil, Marathi) -> Backend Gemini TTS
      if (backendTtsAvailable && backendProviderRef.current) {
        activeProviderRef.current = 'backend_gemini';
        setActiveAudioProvider('backend_gemini');
        setIsSynthesizing(true);
        setActiveAudioId(audioId ?? null);

        void backendProviderRef.current.speak(clean, locale, callbacks).catch((err) => {
          if (speakRequestIdRef.current !== requestId) return;
          const langName = getLanguageShortLabel(locale);
          const detail = err instanceof Error ? err.message : 'Service unavailable';
          setIsSynthesizing(false);
          setIsSpeaking(false);
          setIsPaused(false);
          setActiveAudioId(null);
          activeProviderRef.current = null;
          setActiveAudioProvider('unavailable');
          setVoiceUnavailableNotice(
            `Could not synthesize ${langName} audio right now (${detail}). Full English guidance remains visible on screen.`
          );
          setFallbackSpokenScript({ text: clean, language: locale });
        });
        return;
      }

      // Route 3: Neither browser voice nor backend TTS configured (zero-key demo mode)
      // NEVER silently fall back to English or another language!
      const langName = getLanguageShortLabel(locale);
      setActiveAudioProvider('unavailable');
      setVoiceUnavailableNotice(
        `${langName} voice is not installed on this browser, and cloud multilingual speech is inactive in zero-key demo mode. LokAI will not switch to another language unexpectedly — full English guidance remains on screen, and you can inspect installed voices in Help -> Voice Diagnostics.`
      );
      setFallbackSpokenScript({ text: clean, language: locale });
    },
    [backendTtsAvailable, browserSynthesisSupported, stopSpeaking, voices]
  );

  const repeatSpeaking = useCallback(() => {
    const last = lastSpokenRef.current;
    if (!last) return;
    speak(last.text, last.locale, last.audioId);
  }, [speak]);

  const startListening = useCallback(
    (
      locale: SpokenLanguageCode,
      onFinalTranscript: (transcript: string) => void
    ) => {
      setSpeechError(null);
      const Ctor = getSpeechRecognitionCtor();
      if (!Ctor) {
        setSpeechError(
          'Browser voice recognition is not supported here. Please type your request below — Chrome or Edge on desktop and Android supports Indian regional speech recognition.'
        );
        return;
      }

      stopSpeaking();

      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore abort error
        }
      }

      const recognition = new Ctor();
      recognition.lang = locale;
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      finalHandledRef.current = false;

      let accumulatedFinal = '';

      recognition.onstart = () => {
        setIsListening(true);
        setInterimTranscript('');
      };

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const res = event.results[i];
          const text = res[0]?.transcript ?? '';
          if (res.isFinal) {
            accumulatedFinal += `${text} `;
          } else {
            interim += text;
          }
        }
        const combined = `${accumulatedFinal}${interim}`.trim();
        setInterimTranscript(combined);

        if (accumulatedFinal.trim() && !finalHandledRef.current) {
          finalHandledRef.current = true;
          const clean = accumulatedFinal.trim();
          setLastTranscript(clean);
          setInterimTranscript('');
          onFinalTranscript(clean);
        }
      };

      recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
        setIsListening(false);
        const langName = getLanguageShortLabel(locale);
        switch (event.error) {
          case 'not-allowed':
          case 'service-not-allowed':
            setSpeechError(
              'Microphone permission was denied. Allow microphone access in your browser address bar, or type your request below.'
            );
            break;
          case 'no-speech':
            setSpeechError(
              'No speech was detected. Tap the microphone and speak clearly, or type your message below.'
            );
            break;
          case 'language-not-supported':
            setSpeechError(
              `${langName} speech recognition is not supported by this browser engine. Type in English or mixed ${langName}-English below.`
            );
            break;
          case 'audio-capture':
            setSpeechError(
              'No microphone was detected on this device. You can type your request below.'
            );
            break;
          case 'network':
            setSpeechError(
              'Browser speech recognition encountered a network error. Please try again or type your request below.'
            );
            break;
          case 'aborted':
            break;
          default:
            setSpeechError(
              'Voice capture could not complete clearly. Please try again or type your message below.'
            );
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        if (!finalHandledRef.current && accumulatedFinal.trim()) {
          finalHandledRef.current = true;
          const clean = accumulatedFinal.trim();
          setLastTranscript(clean);
          setInterimTranscript('');
          onFinalTranscript(clean);
        }
      };

      recognitionRef.current = recognition;
      try {
        recognition.start();
      } catch {
        setIsListening(false);
        setSpeechError(
          'Could not start microphone right now. Please try again or type your request.'
        );
      }
    },
    [stopSpeaking]
  );

  useEffect(() => {
    const backendProvider = backendProviderRef.current;
    const browserProvider = browserProviderRef.current;
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore
        }
      }
      browserProvider?.stop();
      backendProvider?.dispose();
    };
  }, []);

  return {
    recognitionSupported,
    synthesisSupported,
    voicesLoaded,
    backendTtsAvailable,
    activeAudioProvider,
    isListening,
    isSynthesizing,
    isSpeaking,
    isPaused,
    activeAudioId,
    interimTranscript,
    lastTranscript,
    speechError,
    voiceUnavailableNotice,
    fallbackSpokenScript,
    autoSpeakReplies,
    setAutoSpeakReplies,
    getEffectiveProviderForLanguage,
    isLanguageVoiceAvailable,
    diagnostics,
    startListening,
    stopListening,
    speak,
    pauseSpeaking,
    resumeSpeaking,
    repeatSpeaking,
    stopSpeaking,
    clearError: () => {
      setSpeechError(null);
      setVoiceUnavailableNotice(null);
      setFallbackSpokenScript(null);
    },
  };
}
