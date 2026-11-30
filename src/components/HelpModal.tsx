import { useEffect, useState } from 'react';
import {
  X,
  ShieldCheck,
  Mic,
  Volume2,
  Globe,
  Activity,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Square,
  Cloud,
} from 'lucide-react';
import type { SpokenLanguageCode } from '../types/lokai';
import type { SpeechAssistantState } from '../hooks/useSpeechAssistant';
import { DISCLAIMER_TEXT } from '../utils/languages';
import { getSpokenDiagnosticSample } from '../utils/spokenTranslations';

interface HelpModalProps {
  speech: SpeechAssistantState;
  selectedLanguage: SpokenLanguageCode;
  initialSection?: 'guide' | 'diagnostics';
  onClose: () => void;
}

export function HelpModal({
  speech,
  selectedLanguage,
  initialSection = 'guide',
  onClose,
}: HelpModalProps) {
  const [section, setSection] = useState<'guide' | 'diagnostics'>(initialSection);
  const { diagnostics } = speech;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        speech.stopSpeaking();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, speech]);

  const handleTestVoice = (lang: SpokenLanguageCode) => {
    const audioId = `diag-${lang}`;
    if (
      (speech.isSpeaking || speech.isSynthesizing) &&
      speech.activeAudioId === audioId
    ) {
      speech.stopSpeaking();
      return;
    }
    speech.speak(getSpokenDiagnosticSample(lang), lang, audioId);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0E1D38]/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-modal-title"
    >
      <div className="w-full max-w-2xl bg-white border border-[#D8CFC1] rounded-3xl shadow-xl overflow-hidden my-auto">
        {/* Header */}
        <div className="px-6 py-5 bg-[#FAF8F4] border-b border-[#E2DACB] flex items-center justify-between gap-4">
          <div>
            <h2
              id="help-modal-title"
              className="font-display text-2xl font-semibold text-[#0E1D38]"
            >
              Help & Voice Diagnostics
            </h2>
            <p className="text-xs sm:text-sm text-[#475569] mt-0.5">
              Voice usage guidance, privacy rules, and live browser/cloud speech checks.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              speech.stopSpeaking();
              onClose();
            }}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[#475569] hover:text-[#0E1D38] hover:bg-[#EFEAE0] cursor-pointer shrink-0"
            aria-label="Close help"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Clean Two-Tab Switch */}
        <div className="px-6 pt-4 bg-white border-b border-[#EFEAE0]">
          <div
            role="tablist"
            aria-label="Help sections"
            className="inline-flex items-center gap-1 p-1 bg-[#F3EFE7] rounded-xl mb-4"
          >
            <button
              type="button"
              role="tab"
              aria-selected={section === 'guide'}
              onClick={() => setSection('guide')}
              className={`min-h-[40px] px-4 py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                section === 'guide'
                  ? 'bg-white text-[#0E1D38] shadow-2xs'
                  : 'text-[#475569] hover:text-[#0E1D38]'
              }`}
            >
              How to Use LokAI
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={section === 'diagnostics'}
              onClick={() => setSection('diagnostics')}
              className={`min-h-[40px] px-4 py-2 inline-flex items-center gap-1.5 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                section === 'diagnostics'
                  ? 'bg-white text-[#0E1D38] shadow-2xs'
                  : 'text-[#475569] hover:text-[#0E1D38]'
              }`}
            >
              <Activity className="w-4 h-4 text-[#0F6A5C]" aria-hidden="true" />
              Voice Diagnostics
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 max-h-[72vh] overflow-y-auto">
          {section === 'guide' ? (
            <div className="space-y-5 text-sm sm:text-base text-[#334155]">
              <div className="flex items-start gap-3">
                <Globe className="w-5 h-5 text-[#0F6A5C] shrink-0 mt-1" aria-hidden="true" />
                <div>
                  <h3 className="font-semibold text-[#0E1D38]">
                    English Screen, Your Language in Audio
                  </h3>
                  <p className="mt-1 text-sm">
                    Select Telugu, Hindi, Tamil, Marathi, or English (Indian English) in the top bar. All visible website text always stays in clear English, while LokAI listens and speaks in your chosen language.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mic className="w-5 h-5 text-[#D95D1E] shrink-0 mt-1" aria-hidden="true" />
                <div>
                  <h3 className="font-semibold text-[#0E1D38]">
                    Speak Naturally or Mix with English
                  </h3>
                  <p className="mt-1 text-sm">
                    Tap the microphone button and speak naturally, or type anytime. Mixed-language sentences work seamlessly:
                  </p>
                  <ul className="mt-1.5 list-disc pl-5 text-xs sm:text-sm space-y-1 text-[#475569]">
                    <li>Telglish: “Naaku pension scheme kavali. Nenu 65 years.”</li>
                    <li>Hinglish: “Mujhe pension scheme ke liye apply karna hai.”</li>
                    <li>Tanglish: “Enakku pension scheme venum.”</li>
                    <li>Marathi-English: “Mala pension scheme baddal mahiti pahije.”</li>
                  </ul>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Volume2 className="w-5 h-5 text-[#0F6A5C] shrink-0 mt-1" aria-hidden="true" />
                <div>
                  <h3 className="font-semibold text-[#0E1D38]">
                    Multilingual Audio Provider Routing
                  </h3>
                  <p className="mt-1 text-sm">
                    LokAI first checks if your browser has an installed voice for your chosen language. When a browser lacks Telugu, Tamil, or Marathi voices, LokAI routes speech synthesis through its secure backend Gemini TTS service (when configured). In zero-key demo mode without local voices, LokAI never switches languages silently — it keeps full English text visible and shows a clear notice.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 bg-[#FAF8F4] border border-[#E2DACB] rounded-2xl p-4">
                <ShieldCheck className="w-5 h-5 text-[#0F6A5C] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h3 className="font-semibold text-[#0E1D38] text-sm">
                    Privacy Protection
                  </h3>
                  <p className="mt-1 text-xs sm:text-sm text-[#475569]">
                    LokAI never asks for full Aadhaar numbers, OTPs, passwords, or bank account numbers. {DISCLAIMER_TEXT}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {/* System Speech Capability Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-[#FAF8F4] border border-[#E2DACB] rounded-2xl p-4">
                  <p className="text-xs font-medium text-[#475569]">
                    Speech Recognition API
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#0E1D38] flex items-center gap-1.5">
                    {diagnostics.recognitionApiSupported ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-[#0F6A5C]" aria-hidden="true" />
                        Supported
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-4 h-4 text-[#B45309]" aria-hidden="true" />
                        Unavailable (Type mode)
                      </>
                    )}
                  </p>
                </div>

                <div className="bg-[#FAF8F4] border border-[#E2DACB] rounded-2xl p-4">
                  <p className="text-xs font-medium text-[#475569]">
                    Browser Voices Detected
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#0E1D38] tabular-nums">
                    {diagnostics.totalBrowserVoices} installed
                  </p>
                </div>

                <div className="bg-[#FAF8F4] border border-[#E2DACB] rounded-2xl p-4">
                  <p className="text-xs font-medium text-[#475569]">
                    Backend Multilingual TTS
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#0E1D38] flex items-center gap-1.5">
                    {diagnostics.backendTtsAvailable ? (
                      <>
                        <Cloud className="w-4 h-4 text-[#0F6A5C]" aria-hidden="true" />
                        Gemini TTS Active
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-4 h-4 text-[#B45309]" aria-hidden="true" />
                        Zero-Key Demo Mode
                      </>
                    )}
                  </p>
                </div>
              </div>

              {speech.voiceUnavailableNotice && (
                <div
                  role="status"
                  className="flex items-start gap-2 bg-[#FFF7ED] border border-[#FDBA74] text-[#9A3412] rounded-xl px-4 py-3 text-xs sm:text-sm"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{speech.voiceUnavailableNotice}</span>
                </div>
              )}

              {/* Per-Language Diagnostics Table & Live Audio Test */}
              <div className="border border-[#E2DACB] rounded-2xl overflow-hidden">
                <div className="px-4 py-3 bg-[#FAF8F4] border-b border-[#E2DACB]">
                  <h3 className="text-sm font-semibold text-[#0E1D38]">
                    Supported Spoken Languages — Live Capability & Audio Test
                  </h3>
                  <p className="text-xs text-[#475569] mt-0.5">
                    Tap “Test Voice” on any language to verify real spoken output on this device.
                  </p>
                </div>

                <div className="divide-y divide-[#EFEAE0]">
                  {diagnostics.languages.map((lang) => {
                    const testAudioId = `diag-${lang.code}`;
                    const isTestingThis =
                      (speech.isSpeaking || speech.isSynthesizing) &&
                      speech.activeAudioId === testAudioId;
                    const isSynthesizingThis =
                      speech.isSynthesizing && speech.activeAudioId === testAudioId;
                    const isCurrent = lang.code === selectedLanguage;

                    return (
                      <div
                        key={lang.code}
                        className={`px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                          isCurrent ? 'bg-[#FAF8F4]/70' : 'bg-white'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-semibold text-[#0E1D38]">
                              {lang.label}
                            </span>
                            <span className="font-mono text-xs text-[#64748B]">
                              {lang.recognitionLocale}
                            </span>
                            {isCurrent && (
                              <span className="text-xs font-semibold text-[#0F6A5C]">
                                · Currently selected
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#475569] mt-1">
                            {lang.capabilitySummary}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleTestVoice(lang.code)}
                            disabled={lang.effectiveProvider === 'unavailable'}
                            className={`min-h-[40px] px-3.5 py-1.5 inline-flex items-center gap-1.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                              isTestingThis
                                ? 'bg-[#B93815] text-white'
                                : 'bg-[#F3EFE7] text-[#0E1D38] hover:bg-[#E7E0D3]'
                            }`}
                          >
                            {isSynthesizingThis ? (
                              <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                                Synthesizing…
                              </>
                            ) : isTestingThis ? (
                              <>
                                <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                                Stop
                              </>
                            ) : (
                              <>
                                <Volume2 className="w-3.5 h-3.5 text-[#0F6A5C]" aria-hidden="true" />
                                Test Voice
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <p className="text-xs text-[#64748B]">
                Note: Speech recognition uses the browser’s Web Speech API (`SpeechRecognition`) with locale codes `te-IN`, `hi-IN`, `ta-IN`, `mr-IN`, and `en-IN` (best supported on Chrome and Edge). When local OS TTS voices are missing, LokAI automatically uses its backend Gemini TTS provider whenever `GEMINI_API_KEY` is configured on the server.
              </p>
            </div>
          )}

          <div className="flex justify-end pt-5 mt-5 border-t border-[#EFEAE0]">
            <button
              type="button"
              onClick={() => {
                speech.stopSpeaking();
                onClose();
              }}
              className="min-h-[44px] px-5 py-2 text-sm font-semibold text-white bg-[#0E1D38] hover:bg-[#192D54] rounded-xl cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
