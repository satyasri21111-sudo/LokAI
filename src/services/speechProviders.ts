import type {
  ActiveAudioProvider,
  LanguageVoiceDiagnostic,
  SpeechDiagnosticsReport,
  SpokenLanguageCode,
} from '../types/lokai';
import { SUPPORTED_LANGUAGES } from '../utils/languages';
import { lokaiService } from './lokaiService';

export interface PlaybackCallbacks {
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onEnd: () => void;
  onError: (reason: string) => void;
}

export interface SpeechSynthesisProvider {
  readonly kind: ActiveAudioProvider;
  speak: (
    text: string,
    locale: SpokenLanguageCode,
    callbacks: PlaybackCallbacks
  ) => Promise<void>;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  dispose?: () => void;
}

const LANGUAGE_NAME_PATTERNS: Record<SpokenLanguageCode, RegExp> = {
  'en-IN': /\b(indian|india|en-in|rishi|veena|heera|neerja|prabhat)\b/i,
  'te-IN': /(telugu|తెలుగు|shruti|mohan|chitra)/i,
  'hi-IN': /(hindi|हिन्दी|हिंदी|swara|madhur|lekha|kalpana|hemant)/i,
  'ta-IN': /(tamil|தமிழ்|pallavi|valluvar|vani)/i,
  'mr-IN': /(marathi|मराठी|aarohi|manohar)/i,
};

function normalizeLangTag(tag: string): string {
  return tag.trim().toLowerCase().replace(/_/g, '-');
}

/**
 * Inspects browser SpeechSynthesis voices using normalized BCP-47 tags and
 * regional voice name hints. Never returns an English voice when Telugu,
 * Hindi, Tamil, or Marathi is requested.
 */
export function matchBrowserVoice(
  voices: SpeechSynthesisVoice[],
  locale: SpokenLanguageCode
): SpeechSynthesisVoice | null {
  if (!voices || voices.length === 0) return null;

  const targetFull = normalizeLangTag(locale);
  const targetBase = targetFull.split('-')[0];
  const namePattern = LANGUAGE_NAME_PATTERNS[locale];

  let bestVoice: SpeechSynthesisVoice | null = null;
  let bestScore = -1;

  for (const voice of voices) {
    const vLang = normalizeLangTag(voice.lang || '');
    const vBase = vLang.split('-')[0];
    const vName = voice.name || '';

    let score = 0;

    if (vLang === targetFull) {
      score += 100;
    } else if (vBase === targetBase) {
      // Exact base language (e.g., "te", "ta", "mr", "hi", or "en-GB" for English)
      score += targetBase === 'en' ? 60 : 85;
    } else if (targetBase !== 'en' && namePattern.test(vName)) {
      // Some OS/browser builds label regional voices with generic lang tags
      score += 70;
    } else {
      continue;
    }

    // Prefer Indian English voice over generic en-US/en-GB when en-IN is requested
    if (targetBase === 'en' && (vLang === 'en-in' || namePattern.test(vName))) {
      score += 35;
    }

    // Prefer high-clarity Google / Microsoft neural / natural voices
    if (/(google|microsoft|natural|neural|online)/i.test(vName)) {
      score += 12;
    }

    if (score > bestScore) {
      bestScore = score;
      bestVoice = voice;
    }
  }

  return bestVoice;
}

/**
 * Provider 1: Browser Web Speech Synthesis (zero-key, uses installed OS/browser voices).
 */
export class BrowserSpeechSynthesisProvider implements SpeechSynthesisProvider {
  readonly kind: ActiveAudioProvider = 'browser';

  private getVoices: () => SpeechSynthesisVoice[];

  constructor(getVoices: () => SpeechSynthesisVoice[]) {
    this.getVoices = getVoices;
  }

  async speak(
    text: string,
    locale: SpokenLanguageCode,
    callbacks: PlaybackCallbacks
  ): Promise<void> {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      callbacks.onError('Browser speech synthesis is not supported.');
      return;
    }

    const voices = this.getVoices();
    const matched = matchBrowserVoice(voices, locale);
    if (!matched) {
      callbacks.onError(`No local browser voice installed for ${locale}.`);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = matched;
    utterance.lang = matched.lang || locale;
    utterance.rate = 0.94;
    utterance.pitch = 1;

    utterance.onstart = () => callbacks.onStart();
    utterance.onpause = () => callbacks.onPause();
    utterance.onresume = () => callbacks.onResume();
    utterance.onend = () => callbacks.onEnd();
    utterance.onerror = (ev) => {
      if (ev.error === 'interrupted' || ev.error === 'canceled') {
        callbacks.onEnd();
        return;
      }
      callbacks.onError(`Browser audio playback error (${ev.error || 'unknown'}).`);
    };

    window.speechSynthesis.speak(utterance);
  }

  pause(): void {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
          window.speechSynthesis.pause();
        }
      } catch {
        // Ignore pause errors on platforms without pause support
      }
    }
  }

  resume(): void {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }
      } catch {
        // Ignore resume errors
      }
    }
  }

  stop(): void {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore cancel errors
      }
    }
  }
}

function base64ToBlobUrl(base64: string, mimeType: string): string {
  const binary = window.atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType || 'audio/wav' });
  return URL.createObjectURL(blob);
}

/**
 * Provider 2: Backend Multilingual TTS via Express `/api/speech/synthesize`
 * (powered securely on the server by Gemini TTS `gemini-3.8-flash-lite-tts`).
 * Used automatically when browser voices are unavailable (especially Telugu,
 * Tamil, and Marathi on desktop browsers).
 */
export class BackendGeminiTTSProvider implements SpeechSynthesisProvider {
  readonly kind: ActiveAudioProvider = 'backend_gemini';

  private audioEl: HTMLAudioElement | null = null;
  private abortController: AbortController | null = null;
  private cache = new Map<string, string>();
  private readonly maxCacheEntries = 30;

  private getCacheKey(locale: SpokenLanguageCode, text: string): string {
    return `${locale}::${text}`;
  }

  private putInCache(key: string, objectUrl: string): void {
    if (this.cache.has(key)) {
      this.cache.delete(key);
    } else if (this.cache.size >= this.maxCacheEntries) {
      const oldestKey = this.cache.keys().next().value;
      if (oldestKey) {
        const oldUrl = this.cache.get(oldestKey);
        if (oldUrl) URL.revokeObjectURL(oldUrl);
        this.cache.delete(oldestKey);
      }
    }
    this.cache.set(key, objectUrl);
  }

  async speak(
    text: string,
    locale: SpokenLanguageCode,
    callbacks: PlaybackCallbacks
  ): Promise<void> {
    this.stop();

    const cacheKey = this.getCacheKey(locale, text);
    let objectUrl = this.cache.get(cacheKey);

    if (!objectUrl) {
      const controller = new AbortController();
      this.abortController = controller;

      const response = await lokaiService.synthesizeSpeech(text, locale);
      if (controller.signal.aborted) {
        return;
      }

      objectUrl = base64ToBlobUrl(response.audioBase64, response.mimeType);
      this.putInCache(cacheKey, objectUrl);
    }

    const audio = new Audio(objectUrl);
    this.audioEl = audio;

    audio.onplay = () => callbacks.onStart();
    audio.onpause = () => {
      if (!audio.ended && audio.currentTime > 0 && audio.currentTime < audio.duration) {
        callbacks.onPause();
      }
    };
    audio.onended = () => {
      if (this.audioEl === audio) {
        this.audioEl = null;
      }
      callbacks.onEnd();
    };
    audio.onerror = () => {
      if (this.audioEl === audio) {
        this.audioEl = null;
      }
      callbacks.onError('Could not play synthesized audio in this browser.');
    };

    try {
      await audio.play();
    } catch {
      this.audioEl = null;
      callbacks.onError(
        'Browser blocked automatic audio playback. Tap the Listen button to play audio.'
      );
    }
  }

  pause(): void {
    if (this.audioEl && !this.audioEl.paused) {
      this.audioEl.pause();
    }
  }

  resume(): void {
    if (this.audioEl && this.audioEl.paused) {
      void this.audioEl.play();
    }
  }

  stop(): void {
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
    if (this.audioEl) {
      try {
        this.audioEl.onplay = null;
        this.audioEl.onpause = null;
        this.audioEl.onended = null;
        this.audioEl.onerror = null;
        this.audioEl.pause();
        this.audioEl.currentTime = 0;
      } catch {
        // Ignore teardown errors
      }
      this.audioEl = null;
    }
  }

  dispose(): void {
    this.stop();
    for (const url of this.cache.values()) {
      URL.revokeObjectURL(url);
    }
    this.cache.clear();
  }
}

export function buildSpeechDiagnosticsReport(params: {
  recognitionApiSupported: boolean;
  browserSynthesisApiSupported: boolean;
  voices: SpeechSynthesisVoice[];
  backendTtsAvailable: boolean;
  backendTtsProvider: 'gemini' | 'none';
}): SpeechDiagnosticsReport {
  const languages: LanguageVoiceDiagnostic[] = SUPPORTED_LANGUAGES.map((opt) => {
    const matched = params.browserSynthesisApiSupported
      ? matchBrowserVoice(params.voices, opt.code)
      : null;

    let effectiveProvider: ActiveAudioProvider = 'unavailable';
    let capabilitySummary = '';

    if (matched) {
      effectiveProvider = 'browser';
      capabilitySummary = `Local browser voice ready (${matched.name})`;
    } else if (params.backendTtsAvailable) {
      effectiveProvider = 'backend_gemini';
      capabilitySummary =
        'Backend Gemini multilingual TTS active (auto-fallback for missing browser voice)';
    } else {
      effectiveProvider = 'unavailable';
      capabilitySummary =
        'No local voice on this browser & backend TTS inactive (zero-key demo mode)';
    }

    return {
      code: opt.code,
      label: opt.label,
      shortLabel: opt.shortLabel,
      recognitionLocale: opt.speechLocale,
      browserVoiceFound: Boolean(matched),
      browserVoiceName: matched?.name ?? null,
      browserVoiceLang: matched?.lang ?? null,
      backendTtsAvailable: params.backendTtsAvailable,
      effectiveProvider,
      capabilitySummary,
    };
  });

  return {
    recognitionApiSupported: params.recognitionApiSupported,
    browserSynthesisApiSupported: params.browserSynthesisApiSupported,
    totalBrowserVoices: params.voices.length,
    backendTtsAvailable: params.backendTtsAvailable,
    backendTtsProvider: params.backendTtsProvider,
    languages,
  };
}
