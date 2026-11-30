import { useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import {
  Mic,
  MicOff,
  Send,
  ArrowRight,
  AlertCircle,
  HeartPulse,
  Landmark,
  Sprout,
  Home,
  GraduationCap,
  Briefcase,
  ShieldCheck,
  Activity,
} from 'lucide-react';
import type { SchemeCategory, SpokenLanguageCode } from '../types/lokai';
import {
  CATEGORY_CARDS,
  getLanguageOption,
  HOME_GREETING,
  HOME_HEADLINE,
  HOME_SUBTITLE,
} from '../utils/languages';
import type { SpeechAssistantState } from '../hooks/useSpeechAssistant';
import { AudioControlGroup, VoiceWaveform } from './AudioControls';

interface VoiceHomeHeroProps {
  language: SpokenLanguageCode;
  schemeCount: number;
  speech: SpeechAssistantState;
  onStartConversation: (message: string) => void;
  onMicToggle: () => void;
  onListenGreeting: () => void;
  onExploreAllSchemes: () => void;
  onOpenDiagnostics: () => void;
}

function CategoryTileIcon({ category }: { category: SchemeCategory }) {
  switch (category) {
    case 'healthcare':
      return <HeartPulse className="w-5 h-5 text-[#D95D1E]" aria-hidden="true" />;
    case 'pension':
      return <Landmark className="w-5 h-5 text-[#0F6A5C]" aria-hidden="true" />;
    case 'farming':
      return <Sprout className="w-5 h-5 text-[#157347]" aria-hidden="true" />;
    case 'housing':
      return <Home className="w-5 h-5 text-[#9A3412]" aria-hidden="true" />;
    case 'education':
      return <GraduationCap className="w-5 h-5 text-[#1E3A8A]" aria-hidden="true" />;
    case 'livelihood':
      return <Briefcase className="w-5 h-5 text-[#7C4A03]" aria-hidden="true" />;
  }
}

export function VoiceHomeHero({
  language,
  schemeCount,
  speech,
  onStartConversation,
  onMicToggle,
  onListenGreeting,
  onExploreAllSchemes,
  onOpenDiagnostics,
}: VoiceHomeHeroProps) {
  const [textInput, setTextInput] = useState('');
  const langOption = getLanguageOption(language);
  const effectiveProvider = speech.getEffectiveProviderForLanguage(language);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = textInput.trim();
    if (!trimmed) return;
    setTextInput('');
    onStartConversation(trimmed);
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-16 space-y-12"
    >
      {/* Hero Split: Editorial Welcome (Left) + Voice Assistant Centerpiece (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        {/* Left: Brand Headline, Clear Explanation & Audio Greeting */}
        <div className="lg:col-span-6 flex flex-col justify-between bg-white border border-[#E2DACB] rounded-3xl p-6 sm:p-9 shadow-xs">
          <div>
            <p className="text-xs sm:text-sm font-semibold text-[#0F6A5C] tracking-wide">
              Civic Welfare Navigator · {schemeCount} Verified Central & AP Schemes
            </p>
            <h1 className="mt-3 font-display text-3xl sm:text-5xl font-semibold text-[#0E1D38] leading-[1.1] tracking-tight">
              {HOME_HEADLINE}
            </h1>
            <p className="mt-4 text-base sm:text-lg text-[#334155] leading-relaxed">
              {HOME_SUBTITLE}
            </p>
          </div>

          {/* Welcoming Greeting Card with Full Audio Controls */}
          <div className="mt-8 pt-6 border-t border-[#EFEAE0] space-y-4">
            <p className="text-sm sm:text-base text-[#0E1D38] leading-relaxed">
              “{HOME_GREETING}”
            </p>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <AudioControlGroup
                speech={speech}
                audioId="welcome-greeting"
                onListen={onListenGreeting}
                languageLabel={langOption.shortLabel}
              />

              <span className="inline-flex items-center gap-1.5 text-xs text-[#475569]">
                <ShieldCheck className="w-4 h-4 text-[#0F6A5C]" aria-hidden="true" />
                No Aadhaar number or OTP required
              </span>
            </div>
          </div>
        </div>

        {/* Right: Dominant Voice Assistant Centerpiece */}
        <div className="lg:col-span-6 flex flex-col justify-between bg-white border border-[#E2DACB] rounded-3xl p-6 sm:p-9 shadow-xs text-center">
          <div>
            <p className="text-xs sm:text-sm font-medium text-[#475569]">
              Selected Spoken Language:{' '}
              <strong className="text-[#0F6A5C]">{langOption.label}</strong>
            </p>
            <p className="mt-1 text-xs sm:text-sm text-[#64748B]">
              {langOption.voiceHint}
            </p>
          </div>

          {/* Microphone Focal Stage */}
          <div className="my-7 flex flex-col items-center">
            <div className="relative flex items-center justify-center">
              {speech.isListening && (
                <>
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full bg-[#D95D1E]/25 animate-mic-ripple pointer-events-none"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full bg-[#D95D1E]/18 animate-mic-ripple-delayed pointer-events-none"
                  />
                </>
              )}
              <button
                type="button"
                onClick={onMicToggle}
                aria-pressed={speech.isListening}
                aria-label={
                  speech.isListening
                    ? 'Stop voice listening'
                    : `Tap microphone to speak in ${langOption.shortLabel}`
                }
                className={`relative z-10 w-24 h-24 sm:w-28 sm:h-28 rounded-full flex items-center justify-center text-white shadow-md transition-transform active:scale-95 cursor-pointer ${
                  speech.isListening
                    ? 'bg-[#B93815] ring-4 ring-[#D95D1E]/30'
                    : 'bg-[#D95D1E] hover:bg-[#BE4E16]'
                }`}
              >
                {speech.isListening ? (
                  <MicOff className="w-10 h-10" aria-hidden="true" />
                ) : (
                  <Mic className="w-10 h-10" aria-hidden="true" />
                )}
              </button>
            </div>

            {/* Live State + Subtle Waveform */}
            <div className="mt-4 flex items-center justify-center gap-2.5">
              {(speech.isListening || (speech.isSpeaking && !speech.isPaused)) && (
                <VoiceWaveform
                  active={true}
                  tone={speech.isListening ? 'saffron' : 'teal'}
                />
              )}
              <p className="text-lg font-semibold text-[#0E1D38]">
                {speech.isListening
                  ? `Listening in ${langOption.shortLabel}…`
                  : speech.isSynthesizing
                    ? `Preparing ${langOption.shortLabel} audio…`
                    : speech.isSpeaking
                      ? speech.isPaused
                        ? 'Audio paused'
                        : `Speaking in ${langOption.shortLabel}…`
                      : 'Tap and tell me what you need.'}
              </p>
            </div>

            {/* Live Recognized Speech Preview */}
            {speech.interimTranscript && (
              <div
                className="mt-4 w-full bg-[#FAF8F4] border border-[#D8CFC1] rounded-2xl px-4 py-3 text-sm sm:text-base text-[#0E1D38]"
                aria-live="polite"
              >
                <span className="text-xs font-medium text-[#475569] block mb-0.5">
                  Recognized speech:
                </span>
                “{speech.interimTranscript}”
              </div>
            )}

            {/* Honest Browser / Voice Availability Guidance */}
            {!speech.recognitionSupported && (
              <p className="mt-3 text-xs sm:text-sm text-[#7C4A03] max-w-md">
                Voice input is unavailable in this browser. Type your request below — mixed-language typing works seamlessly.
              </p>
            )}

            {speech.voicesLoaded && effectiveProvider === 'unavailable' && (
              <div
                role="status"
                className="mt-3 text-xs sm:text-sm text-[#9A3412] bg-[#FFF7ED] border border-[#FDBA74] rounded-xl px-4 py-3 max-w-md text-left space-y-1.5"
              >
                <p>
                  {langOption.shortLabel} voice is not installed on this browser, and cloud multilingual speech is inactive in zero-key demo mode. Full English guidance remains visible on screen.
                </p>
                <button
                  type="button"
                  onClick={onOpenDiagnostics}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0E1D38] underline cursor-pointer"
                >
                  <Activity className="w-3.5 h-3.5 text-[#0F6A5C]" aria-hidden="true" />
                  Inspect Voice Diagnostics
                </button>
              </div>
            )}

            {(speech.speechError || speech.voiceUnavailableNotice) && (
              <div
                role="alert"
                className="mt-3 w-full flex items-start gap-2 text-left bg-[#FFF7ED] border border-[#FDBA74] text-[#9A3412] rounded-xl px-4 py-3 text-xs sm:text-sm"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{speech.speechError ?? speech.voiceUnavailableNotice}</span>
              </div>
            )}
          </div>

          {/* Always-Available Text Fallback Input */}
          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
            <label htmlFor="home-text-input" className="sr-only">
              Type your request in English or mixed regional language
            </label>
            <input
              id="home-text-input"
              type="text"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder={`Type in English or ${langOption.shortLabel}-English...`}
              className="flex-1 min-h-[50px] px-4 py-3 text-base text-[#0E1D38] bg-[#FAF8F4] border border-[#D8CFC1] rounded-xl placeholder:text-[#64748B] focus:bg-white"
            />
            <button
              type="submit"
              disabled={!textInput.trim()}
              className="min-h-[50px] px-6 py-3 inline-flex items-center justify-center gap-2 text-base font-semibold text-white bg-[#0E1D38] rounded-xl hover:bg-[#192D54] disabled:opacity-45 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              Send
            </button>
          </form>
        </div>
      </div>

      {/* 6 Balanced Category Cards (3x2 grid) covering all 22 Central & AP Schemes */}
      <div>
        <div className="flex flex-wrap items-end justify-between gap-2 mb-5">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#0E1D38]">
              Explore by Benefit Category
            </h2>
            <p className="text-sm text-[#475569] mt-1">
              Select a welfare category to start a guided eligibility check across Central and Andhra Pradesh schemes.
            </p>
          </div>
          <button
            type="button"
            onClick={onExploreAllSchemes}
            className="min-h-[44px] px-3 py-2 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F6A5C] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Browse all {schemeCount} schemes
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {CATEGORY_CARDS.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => onStartConversation(card.starterPrompt)}
              className="text-left bg-white border border-[#E2DACB] rounded-2xl p-5 sm:p-6 hover:border-[#0F6A5C] hover:shadow-xs transition-all flex flex-col justify-between group cursor-pointer"
            >
              <div>
                <div className="w-11 h-11 rounded-xl bg-[#F3EFE7] flex items-center justify-center mb-4">
                  <CategoryTileIcon category={card.id} />
                </div>
                <h3 className="text-lg font-semibold text-[#0E1D38] group-hover:text-[#0F6A5C] transition-colors">
                  {card.title}
                </h3>
                <p className="mt-1.5 text-sm text-[#475569] leading-relaxed">
                  {card.description}
                </p>
              </div>
              <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F6A5C]">
                Start guided check
                <ArrowRight
                  className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform"
                  aria-hidden="true"
                />
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Example Voice Requests Tailored to Selected Spoken Language */}
      <div className="pt-8 border-t border-[#E2DACB]">
        <p className="text-sm font-semibold text-[#0E1D38] mb-3.5">
          Try a sample request for {langOption.shortLabel} (tap any prompt)
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {langOption.samplePrompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => onStartConversation(prompt)}
              className="min-h-[54px] text-left bg-[#F3EFE7] hover:bg-[#E7E0D3] text-[#0E1D38] rounded-2xl px-4 py-3.5 text-sm font-medium transition-colors flex items-center justify-between gap-3 cursor-pointer"
            >
              <span className="leading-snug">“{prompt}”</span>
              <ArrowRight className="w-4 h-4 text-[#0F6A5C] shrink-0" aria-hidden="true" />
            </button>
          ))}
        </div>
      </div>
    </motion.section>
  );
}
